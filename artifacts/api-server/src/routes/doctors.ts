import { Router, type IRouter } from "express";
import { eq, and, ilike, gte } from "drizzle-orm";
import {
  db,
  usersTable,
  doctorsTable,
  doctorAvailabilityTable,
  appointmentsTable,
  queueTable,
} from "@workspace/db";
import {
  GetDoctorsQueryParams,
  GetDoctorParams,
  GetDoctorTimeSlotsParams,
  GetDoctorAvailabilityParams,
  SetDoctorAvailabilityParams,
  SetDoctorAvailabilityBody,
  UpdateDoctorParams,
  UpdateDoctorBody,
  DeleteDoctorParams,
  CreateDoctorBody,
} from "@workspace/api-zod";
import { requireAuth } from "../middlewares/auth";

const router: IRouter = Router();

async function buildDoctorProfile(doctor: any, user: any) {
  const today = new Date().toISOString().split("T")[0];
  const todayDow = new Date().getDay();

  // Get queue info
  const [q] = await db.select().from(queueTable).where(eq(queueTable.doctorId, doctor.id));
  const currentToken = q?.currentToken ?? 0;
  const delayMinutes = q?.delayMinutes ?? 0;

  // Count today's queue
  const todayQueue = await db
    .select()
    .from(appointmentsTable)
    .where(
      and(
        eq(appointmentsTable.doctorId, doctor.id),
        eq(appointmentsTable.date, today)
      )
    );
  const pending = todayQueue.filter(
    (a) => a.status === "confirmed" || a.status === "pending" || a.status === "delayed" || a.status === "in_progress"
  );

  // Check availability today
  const avail = await db
    .select()
    .from(doctorAvailabilityTable)
    .where(
      and(
        eq(doctorAvailabilityTable.doctorId, doctor.id),
        eq(doctorAvailabilityTable.dayOfWeek, todayDow)
      )
    );

  return {
    id: doctor.id,
    userId: doctor.userId,
    name: user.name,
    email: user.email,
    specialization: doctor.specialization,
    bio: doctor.bio ?? null,
    photoUrl: doctor.photoUrl ?? null,
    avgConsultationTime: doctor.avgConsultationTime,
    rating: doctor.rating,
    reviewCount: doctor.reviewCount,
    isAvailableToday: avail.length > 0,
    currentQueueLength: pending.length,
    delayMinutes,
    createdAt: doctor.createdAt.toISOString(),
  };
}

router.get("/doctors", async (req, res): Promise<void> => {
  const qp = GetDoctorsQueryParams.safeParse(req.query);
  const params = qp.success ? qp.data : {};

  const allDoctors = await db
    .select()
    .from(doctorsTable)
    .innerJoin(usersTable, eq(doctorsTable.userId, usersTable.id));

  let results = allDoctors;

  if (params.specialization) {
    results = results.filter((r) =>
      r.doctors.specialization.toLowerCase().includes(params.specialization!.toLowerCase())
    );
  }
  if (params.search) {
    const s = params.search.toLowerCase();
    results = results.filter(
      (r) =>
        r.users.name.toLowerCase().includes(s) ||
        r.doctors.specialization.toLowerCase().includes(s)
    );
  }
  if (params.minRating !== undefined) {
    results = results.filter((r) => r.doctors.rating >= params.minRating!);
  }

  const profiles = await Promise.all(
    results.map((r) => buildDoctorProfile(r.doctors, r.users))
  );

  if (params.available !== undefined) {
    const filtered = profiles.filter((p) => p.isAvailableToday === params.available);
    res.json(filtered);
    return;
  }

  res.json(profiles);
});

router.post("/doctors", requireAuth, async (req, res): Promise<void> => {
  const user = (req as any).user;
  if (user.role !== "admin") {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const parsed = CreateDoctorBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { userId, specialization, avgConsultationTime, bio, photoUrl } = parsed.data;

  const [doctor] = await db
    .insert(doctorsTable)
    .values({ userId, specialization, avgConsultationTime, bio: bio ?? null, photoUrl: photoUrl ?? null })
    .returning();

  await db.insert(queueTable).values({ doctorId: doctor.id, currentToken: 0, delayMinutes: 0 });

  const [targetUser] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
  const profile = await buildDoctorProfile(doctor, targetUser);
  res.status(201).json(profile);
});

router.get("/doctors/:doctorId", async (req, res): Promise<void> => {
  const p = GetDoctorParams.safeParse(req.params);
  if (!p.success) { res.status(400).json({ error: "Invalid doctor ID" }); return; }

  const [row] = await db
    .select()
    .from(doctorsTable)
    .innerJoin(usersTable, eq(doctorsTable.userId, usersTable.id))
    .where(eq(doctorsTable.id, p.data.doctorId));

  if (!row) { res.status(404).json({ error: "Doctor not found" }); return; }

  const profile = await buildDoctorProfile(row.doctors, row.users);
  res.json(profile);
});

router.patch("/doctors/:doctorId", requireAuth, async (req, res): Promise<void> => {
  const p = UpdateDoctorParams.safeParse(req.params);
  if (!p.success) { res.status(400).json({ error: "Invalid doctor ID" }); return; }

  const parsed = UpdateDoctorBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const user = (req as any).user;

  // Check that the user is the doctor or admin
  const [doctor] = await db.select().from(doctorsTable).where(eq(doctorsTable.id, p.data.doctorId));
  if (!doctor) { res.status(404).json({ error: "Doctor not found" }); return; }

  if (user.role !== "admin" && doctor.userId !== user.id) {
    res.status(403).json({ error: "Forbidden" }); return;
  }

  const updateData: Record<string, unknown> = {};
  if (parsed.data.specialization !== undefined) updateData.specialization = parsed.data.specialization;
  if (parsed.data.bio !== undefined) updateData.bio = parsed.data.bio;
  if (parsed.data.photoUrl !== undefined) updateData.photoUrl = parsed.data.photoUrl;
  if (parsed.data.avgConsultationTime !== undefined) updateData.avgConsultationTime = parsed.data.avgConsultationTime;

  const [updated] = await db
    .update(doctorsTable)
    .set(updateData)
    .where(eq(doctorsTable.id, p.data.doctorId))
    .returning();

  const [targetUser] = await db.select().from(usersTable).where(eq(usersTable.id, updated.userId));
  const profile = await buildDoctorProfile(updated, targetUser);
  res.json(profile);
});

router.delete("/doctors/:doctorId", requireAuth, async (req, res): Promise<void> => {
  const p = DeleteDoctorParams.safeParse(req.params);
  if (!p.success) { res.status(400).json({ error: "Invalid doctor ID" }); return; }

  const user = (req as any).user;
  if (user.role !== "admin") { res.status(403).json({ error: "Forbidden" }); return; }

  await db.delete(doctorsTable).where(eq(doctorsTable.id, p.data.doctorId));
  res.json({ message: "Doctor deleted" });
});

router.get("/doctors/:doctorId/availability", async (req, res): Promise<void> => {
  const p = GetDoctorAvailabilityParams.safeParse(req.params);
  if (!p.success) { res.status(400).json({ error: "Invalid doctor ID" }); return; }

  const slots = await db
    .select()
    .from(doctorAvailabilityTable)
    .where(eq(doctorAvailabilityTable.doctorId, p.data.doctorId));

  res.json(slots);
});

router.put("/doctors/:doctorId/availability", requireAuth, async (req, res): Promise<void> => {
  const p = SetDoctorAvailabilityParams.safeParse(req.params);
  if (!p.success) { res.status(400).json({ error: "Invalid doctor ID" }); return; }

  const parsed = SetDoctorAvailabilityBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  // Only the owning doctor or admin may update availability
  const user = req.user!;
  if (user.role === "patient") { res.status(403).json({ error: "Forbidden" }); return; }
  if (user.role === "doctor") {
    const [doctorRecord] = await db.select().from(doctorsTable).where(eq(doctorsTable.userId, user.id));
    if (!doctorRecord || doctorRecord.id !== p.data.doctorId) {
      res.status(403).json({ error: "Forbidden: not your schedule" }); return;
    }
  }

  // Delete existing
  await db.delete(doctorAvailabilityTable).where(eq(doctorAvailabilityTable.doctorId, p.data.doctorId));

  // Insert new slots
  if (parsed.data.slots.length > 0) {
    await db.insert(doctorAvailabilityTable).values(
      parsed.data.slots.map((s) => ({
        doctorId: p.data.doctorId,
        dayOfWeek: s.dayOfWeek,
        startTime: s.startTime,
        endTime: s.endTime,
      }))
    );
  }

  const slots = await db
    .select()
    .from(doctorAvailabilityTable)
    .where(eq(doctorAvailabilityTable.doctorId, p.data.doctorId));

  res.json(slots);
});

router.get("/doctors/:doctorId/time-slots/:date", async (req, res): Promise<void> => {
  const p = GetDoctorTimeSlotsParams.safeParse(req.params);
  if (!p.success) { res.status(400).json({ error: "Invalid params" }); return; }

  const { doctorId, date } = p.data;

  // Get availability for day of week
  const dayOfWeek = new Date(date + "T00:00:00").getDay();
  const [avail] = await db
    .select()
    .from(doctorAvailabilityTable)
    .where(
      and(
        eq(doctorAvailabilityTable.doctorId, doctorId),
        eq(doctorAvailabilityTable.dayOfWeek, dayOfWeek)
      )
    );

  if (!avail) {
    res.json([]);
    return;
  }

  // Get doctor consultation time
  const [doctor] = await db.select().from(doctorsTable).where(eq(doctorsTable.id, doctorId));
  const slotDuration = doctor?.avgConsultationTime ?? 15;

  // Generate time slots
  const slots: string[] = [];
  const [startH, startM] = avail.startTime.split(":").map(Number);
  const [endH, endM] = avail.endTime.split(":").map(Number);
  let current = startH * 60 + startM;
  const end = endH * 60 + endM;

  while (current + slotDuration <= end) {
    const h = Math.floor(current / 60).toString().padStart(2, "0");
    const m = (current % 60).toString().padStart(2, "0");
    slots.push(`${h}:${m}`);
    current += slotDuration;
  }

  // Filter out booked slots
  const booked = await db
    .select()
    .from(appointmentsTable)
    .where(
      and(
        eq(appointmentsTable.doctorId, doctorId),
        eq(appointmentsTable.date, date)
      )
    );
  const bookedSlots = new Set(
    booked
      .filter((a) => a.status !== "cancelled")
      .map((a) => a.timeSlot)
  );

  res.json(slots.filter((s) => !bookedSlots.has(s)));
});

export default router;
