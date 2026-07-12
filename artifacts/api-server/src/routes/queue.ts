import { Router, type IRouter } from "express";
import { asc, eq, and, gte } from "drizzle-orm";
import {
  db,
  usersTable,
  doctorsTable,
  appointmentsTable,
  queueTable,
} from "@workspace/db";
import {
  GetDoctorQueueParams,
  UpdateQueueParams,
  UpdateQueueBody,
  GetMyQueuePositionParams,
} from "@workspace/api-zod";
import { requireAuth } from "../middlewares/auth";

const router: IRouter = Router();
const activeQueueStatuses = new Set(["confirmed", "scheduled", "delayed", "in_progress"]);

router.get("/queue/:doctorId", async (req, res): Promise<void> => {
  const p = GetDoctorQueueParams.safeParse(req.params);
  if (!p.success) { res.status(400).json({ error: "Invalid doctor ID" }); return; }

  const { doctorId } = p.data;

  const [doctor] = await db
    .select()
    .from(doctorsTable)
    .innerJoin(usersTable, eq(doctorsTable.userId, usersTable.id))
    .where(eq(doctorsTable.id, doctorId));

  if (!doctor) { res.status(404).json({ error: "Doctor not found" }); return; }

  const [q] = await db.select().from(queueTable).where(eq(queueTable.doctorId, doctorId));
  const currentToken = q?.currentToken ?? 0;
  const delayMinutes = q?.delayMinutes ?? 0;

  const today = new Date().toISOString().split("T")[0];
  const upcomingAppts = await db
    .select()
    .from(appointmentsTable)
    .where(
      and(
        eq(appointmentsTable.doctorId, doctorId),
        gte(appointmentsTable.date, today)
      )
    )
    .orderBy(asc(appointmentsTable.date), asc(appointmentsTable.tokenNumber));

  // Build appointment list with patient names
  const apptResults = await Promise.all(
    upcomingAppts.map(async (appt) => {
      const [patient] = await db.select().from(usersTable).where(eq(usersTable.id, appt.patientId));
      const ahead = Math.max(0, appt.tokenNumber - currentToken - 1);
      const estimatedWaitMinutes = ahead * doctor.doctors.avgConsultationTime + delayMinutes;
      return {
        id: appt.id,
        patientId: appt.patientId,
        doctorId: appt.doctorId,
        patientName: patient?.name ?? "Unknown",
        doctorName: doctor.users.name,
        specialization: doctor.doctors.specialization,
        date: appt.date,
        timeSlot: appt.timeSlot,
        status: appt.status,
        tokenNumber: appt.tokenNumber,
        estimatedWaitMinutes,
        createdAt: appt.createdAt.toISOString(),
      };
    })
  );

  const pending = apptResults.filter((a) => activeQueueStatuses.has(a.status));

  res.json({
    doctorId,
    doctorName: doctor.users.name,
    specialization: doctor.doctors.specialization,
    currentToken,
    totalInQueue: pending.length,
    delayMinutes,
    avgConsultationTime: doctor.doctors.avgConsultationTime,
    isRunningLate: delayMinutes > 0,
    appointments: apptResults,
    updatedAt: q?.updatedAt.toISOString() ?? new Date().toISOString(),
  });
});

router.patch("/queue/:doctorId", requireAuth, async (req, res): Promise<void> => {
  const p = UpdateQueueParams.safeParse(req.params);
  if (!p.success) { res.status(400).json({ error: "Invalid doctor ID" }); return; }

  const parsed = UpdateQueueBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const { doctorId } = p.data;

  // Only the owning doctor or admin may update queue state
  const user = req.user!;
  if (user.role === "patient") { res.status(403).json({ error: "Forbidden" }); return; }
  if (user.role === "doctor") {
    const [doctorRecord] = await db.select().from(doctorsTable).where(eq(doctorsTable.userId, user.id));
    if (!doctorRecord || doctorRecord.id !== doctorId) {
      res.status(403).json({ error: "Forbidden: not your queue" }); return;
    }
  }

  const updateData: Record<string, unknown> = { updatedAt: new Date() };
  if (parsed.data.currentToken !== undefined) updateData.currentToken = parsed.data.currentToken;
  if (parsed.data.delayMinutes !== undefined) updateData.delayMinutes = parsed.data.delayMinutes;

  // Upsert queue
  const existing = await db.select().from(queueTable).where(eq(queueTable.doctorId, doctorId));
  if (existing.length === 0) {
    await db.insert(queueTable).values({ doctorId, currentToken: parsed.data.currentToken ?? 0, delayMinutes: parsed.data.delayMinutes ?? 0 });
  } else {
    await db.update(queueTable).set(updateData).where(eq(queueTable.doctorId, doctorId));
  }

  // Return fresh queue status by calling the same logic
  const [doctor] = await db
    .select()
    .from(doctorsTable)
    .innerJoin(usersTable, eq(doctorsTable.userId, usersTable.id))
    .where(eq(doctorsTable.id, doctorId));

  const [q] = await db.select().from(queueTable).where(eq(queueTable.doctorId, doctorId));
  const currentToken = q?.currentToken ?? 0;
  const delayMinutes = q?.delayMinutes ?? 0;
  const today = new Date().toISOString().split("T")[0];
  const upcomingAppts = await db
    .select()
    .from(appointmentsTable)
    .where(and(eq(appointmentsTable.doctorId, doctorId), gte(appointmentsTable.date, today)))
    .orderBy(asc(appointmentsTable.date), asc(appointmentsTable.tokenNumber));

  const apptResults = await Promise.all(
    upcomingAppts.map(async (appt) => {
      const [patient] = await db.select().from(usersTable).where(eq(usersTable.id, appt.patientId));
      const ahead = Math.max(0, appt.tokenNumber - currentToken - 1);
      return {
        id: appt.id,
        patientId: appt.patientId,
        doctorId: appt.doctorId,
        patientName: patient?.name ?? "Unknown",
        doctorName: doctor?.users.name ?? "",
        specialization: doctor?.doctors.specialization ?? "",
        date: appt.date,
        timeSlot: appt.timeSlot,
        status: appt.status,
        tokenNumber: appt.tokenNumber,
        estimatedWaitMinutes: ahead * (doctor?.doctors.avgConsultationTime ?? 15) + delayMinutes,
        createdAt: appt.createdAt.toISOString(),
      };
    })
  );

  const pending = apptResults.filter((a) => activeQueueStatuses.has(a.status));

  res.json({
    doctorId,
    doctorName: doctor?.users.name ?? "",
    specialization: doctor?.doctors.specialization ?? "",
    currentToken,
    totalInQueue: pending.length,
    delayMinutes,
    avgConsultationTime: doctor?.doctors.avgConsultationTime ?? 15,
    isRunningLate: delayMinutes > 0,
    appointments: apptResults,
    updatedAt: q?.updatedAt.toISOString() ?? new Date().toISOString(),
  });
});

router.get("/queue/:doctorId/my-position", requireAuth, async (req, res): Promise<void> => {
  const p = GetMyQueuePositionParams.safeParse(req.params);
  if (!p.success) { res.status(400).json({ error: "Invalid doctor ID" }); return; }

  const { doctorId } = p.data;
  const user = (req as any).user;
  const today = new Date().toISOString().split("T")[0];

  const [appt] = await db
    .select()
    .from(appointmentsTable)
    .where(
      and(
        eq(appointmentsTable.patientId, user.id),
        eq(appointmentsTable.doctorId, doctorId),
        eq(appointmentsTable.date, today)
      )
    );

  if (!appt) {
    res.status(404).json({ error: "No appointment found for today" });
    return;
  }

  const [q] = await db.select().from(queueTable).where(eq(queueTable.doctorId, doctorId));
  const [doctor] = await db.select().from(doctorsTable).where(eq(doctorsTable.id, doctorId));

  const currentToken = q?.currentToken ?? 0;
  const delayMinutes = q?.delayMinutes ?? 0;
  const positionAhead = Math.max(0, appt.tokenNumber - currentToken - 1);
  const estimatedWaitMinutes = positionAhead * (doctor?.avgConsultationTime ?? 15) + delayMinutes;

  res.json({
    tokenNumber: appt.tokenNumber,
    currentToken,
    positionAhead,
    estimatedWaitMinutes,
    delayMinutes,
    isRunningLate: delayMinutes > 0,
    status: appt.status,
  });
});

export default router;
