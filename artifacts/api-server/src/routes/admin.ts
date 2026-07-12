import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import bcrypt from "bcryptjs";
import {
  db,
  usersTable,
  doctorsTable,
  appointmentsTable,
  queueTable,
  notificationsTable,
} from "@workspace/db";
import {
  GetAnalyticsQueryParams,
  GetAdminUsersQueryParams,
  GetAdminAppointmentsQueryParams,
  AdminCreateDoctorBody,
} from "@workspace/api-zod";
import { requireAuth } from "../middlewares/auth";

const router: IRouter = Router();

function adminOnly(req: any, res: any, next: any) {
  const user = req.user;
  if (!user || user.role !== "admin") {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  next();
}

function avgConsultation(doctors: any[]) {
  if (doctors.length === 0) return 15;
  return doctors.reduce((sum, d) => sum + d.avgConsultationTime, 0) / doctors.length;
}

router.get("/admin/analytics", requireAuth, adminOnly, async (req, res): Promise<void> => {
  const qp = GetAnalyticsQueryParams.safeParse(req.query);
  const params = qp.success ? qp.data : {};

  const allAppts = await db.select().from(appointmentsTable);
  const filteredAppts = allAppts.filter((a) => {
    if (params.startDate && a.date < params.startDate) return false;
    if (params.endDate && a.date > params.endDate) return false;
    return true;
  });

  const totalDoctors = (await db.select().from(doctorsTable)).length;
  const allUsers = await db.select().from(usersTable);
  const totalPatients = allUsers.filter((u) => u.role === "patient").length;

  const statusCounts: Record<string, number> = {};
  for (const appt of filteredAppts) {
    statusCounts[appt.status] = (statusCounts[appt.status] ?? 0) + 1;
  }

  const dayMap: Record<string, number> = {};
  for (const appt of filteredAppts) {
    dayMap[appt.date] = (dayMap[appt.date] ?? 0) + 1;
  }
  const bookingsPerDay = Object.entries(dayMap)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, count]) => ({ date, count }));

  const totalAppts = filteredAppts.length;
  const noShows = filteredAppts.filter((a) => a.status === "no_show").length;
  const noShowRate = totalAppts > 0 ? noShows / totalAppts : 0;

  const allDoctors = await db.select().from(doctorsTable);
  const allQueues = await db.select().from(queueTable);
  let totalWait = 0;
  let waitCount = 0;
  for (const d of allDoctors) {
    const q = allQueues.find((qu) => qu.doctorId === d.id);
    if (q && q.currentToken > 0) {
      totalWait += d.avgConsultationTime * q.currentToken;
      waitCount++;
    }
  }
  const avgWaitTime = waitCount > 0 ? totalWait / waitCount : avgConsultation(allDoctors);

  const specMap: Record<string, number> = {};
  for (const appt of filteredAppts) {
    const doctor = allDoctors.find((d) => d.id === appt.doctorId);
    if (doctor) specMap[doctor.specialization] = (specMap[doctor.specialization] ?? 0) + 1;
  }
  const topSpecializations = Object.entries(specMap)
    .sort(([, a], [, b]) => b - a).slice(0, 5)
    .map(([specialization, count]) => ({ specialization, count }));

  res.json({
    totalAppointments: filteredAppts.length,
    totalDoctors,
    totalPatients,
    appointmentsByStatus: statusCounts,
    bookingsPerDay,
    noShowRate: Math.round(noShowRate * 100) / 100,
    avgWaitTime: Math.round(avgWaitTime),
    topSpecializations,
  });
});

router.get("/admin/users", requireAuth, adminOnly, async (req, res): Promise<void> => {
  const qp = GetAdminUsersQueryParams.safeParse(req.query);
  const params = qp.success ? qp.data : {};

  let users = await db.select().from(usersTable);
  if (params.role) users = users.filter((u) => u.role === params.role);

  res.json(users.map(({ passwordHash: _, ...u }) => ({
    ...u, phone: u.phone ?? null, createdAt: u.createdAt.toISOString(),
  })));
});

router.get("/admin/appointments", requireAuth, adminOnly, async (req, res): Promise<void> => {
  const qp = GetAdminAppointmentsQueryParams.safeParse(req.query);
  const params = qp.success ? qp.data : {};

  let appts = await db.select().from(appointmentsTable).orderBy(desc(appointmentsTable.createdAt));
  if (params.date) appts = appts.filter((a) => a.date === params.date);
  if (params.status) appts = appts.filter((a) => a.status === params.status);

  const allUsers = await db.select().from(usersTable);
  const allDoctors = await db.select().from(doctorsTable);

  const results = appts.map((appt) => {
    const patient = allUsers.find((u) => u.id === appt.patientId);
    const doctor = allDoctors.find((d) => d.id === appt.doctorId);
    const doctorUser = allUsers.find((u) => u.id === doctor?.userId);
    return {
      id: appt.id,
      patientId: appt.patientId,
      doctorId: appt.doctorId,
      patientName: patient?.name ?? "Unknown",
      doctorName: doctorUser?.name ?? "Unknown",
      specialization: doctor?.specialization ?? "",
      date: appt.date,
      timeSlot: appt.timeSlot,
      status: appt.status,
      tokenNumber: appt.tokenNumber,
      estimatedWaitMinutes: null,
      createdAt: appt.createdAt.toISOString(),
    };
  });

  res.json(results);
});

// Admin creates a new doctor (user + doctor profile + queue)
router.post("/admin/doctors", requireAuth, adminOnly, async (req, res): Promise<void> => {
  const parsed = AdminCreateDoctorBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const { name, email, password, specialization, bio, avgConsultationTime, phone, photoUrl } = parsed.data;

  // Check email uniqueness
  const [existing] = await db.select().from(usersTable).where(eq(usersTable.email, email));
  if (existing) { res.status(409).json({ error: "Email already registered" }); return; }

  const passwordHash = await bcrypt.hash(password, 10);
  const [user] = await db.insert(usersTable).values({
    name, email, passwordHash, role: "doctor", phone: phone ?? null,
  }).returning();

  const [doctor] = await db.insert(doctorsTable).values({
    userId: user.id,
    specialization,
    bio: bio ?? null,
    avgConsultationTime: avgConsultationTime ?? 15,
    photoUrl: photoUrl ?? null,
    rating: 0,
    reviewCount: 0,
  }).returning();

  await db.insert(queueTable).values({ doctorId: doctor.id, currentToken: 0, delayMinutes: 0 });

  res.status(201).json({
    id: doctor.id,
    userId: user.id,
    name: user.name,
    email: user.email,
    specialization: doctor.specialization,
    bio: doctor.bio,
    photoUrl: doctor.photoUrl,
    avgConsultationTime: doctor.avgConsultationTime,
    rating: doctor.rating,
    reviewCount: doctor.reviewCount,
    isAvailableToday: false,
    currentQueueLength: 0,
    delayMinutes: 0,
    createdAt: user.createdAt.toISOString(),
  });
});

export default router;
