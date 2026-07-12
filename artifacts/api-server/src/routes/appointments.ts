import { Router, type IRouter } from "express";
import { eq, and, desc, gte } from "drizzle-orm";
import {
  db,
  usersTable,
  doctorsTable,
  appointmentsTable,
  notificationsTable,
  queueTable,
} from "@workspace/db";
import {
  GetAppointmentsQueryParams,
  GetAppointmentParams,
  CreateAppointmentBody,
  UpdateAppointmentStatusParams,
  UpdateAppointmentStatusBody,
  CancelAppointmentParams,
  RespondToAppointmentParams,
  RespondToAppointmentBody,
} from "@workspace/api-zod";
import { requireAuth } from "../middlewares/auth";

const router: IRouter = Router();

async function buildAppointment(appt: any) {
  const [patient] = await db.select().from(usersTable).where(eq(usersTable.id, appt.patientId));
  const [doctorRow] = await db.select().from(doctorsTable).where(eq(doctorsTable.id, appt.doctorId));
  const [doctorUser] = await db.select().from(usersTable).where(eq(usersTable.id, doctorRow?.userId ?? 0));

  const [q] = await db.select().from(queueTable).where(eq(queueTable.doctorId, appt.doctorId));
  const currentToken = q?.currentToken ?? 0;
  const ahead = Math.max(0, appt.tokenNumber - currentToken - 1);
  const estimatedWaitMinutes = ahead * (doctorRow?.avgConsultationTime ?? 15) + (q?.delayMinutes ?? 0);

  return {
    id: appt.id,
    patientId: appt.patientId,
    doctorId: appt.doctorId,
    patientName: patient?.name ?? "Unknown",
    doctorName: doctorUser?.name ?? "Unknown",
    specialization: doctorRow?.specialization ?? "",
    date: appt.date,
    timeSlot: appt.timeSlot,
    status: appt.status,
    tokenNumber: appt.tokenNumber,
    estimatedWaitMinutes,
    createdAt: appt.createdAt.toISOString(),
  };
}

router.get("/appointments", requireAuth, async (req, res): Promise<void> => {
  const user = (req as any).user;
  const qp = GetAppointmentsQueryParams.safeParse(req.query);
  const params = qp.success ? qp.data : {};

  const conditions: any[] = [];

  if (user.role === "patient") {
    conditions.push(eq(appointmentsTable.patientId, user.id));
  } else if (user.role === "doctor") {
    const [doctor] = await db.select().from(doctorsTable).where(eq(doctorsTable.userId, user.id));
    if (doctor) conditions.push(eq(appointmentsTable.doctorId, doctor.id));
  }

  if (params.status) conditions.push(eq(appointmentsTable.status, params.status as any));
  if (params.date) conditions.push(eq(appointmentsTable.date, params.date));
  if (params.doctorId) conditions.push(eq(appointmentsTable.doctorId, params.doctorId));

  // upcoming filter: date >= today
  if ((params as any).upcoming === true || (params as any).upcoming === "true") {
    const today = new Date().toISOString().split("T")[0];
    conditions.push(gte(appointmentsTable.date, today));
  }

  const appts = conditions.length > 0
    ? await db.select().from(appointmentsTable).where(and(...conditions)).orderBy(desc(appointmentsTable.createdAt))
    : await db.select().from(appointmentsTable).orderBy(desc(appointmentsTable.createdAt));

  const results = await Promise.all(appts.map(buildAppointment));
  res.json(results);
});

router.post("/appointments", requireAuth, async (req, res): Promise<void> => {
  const user = (req as any).user;
  if (user.role !== "patient") {
    res.status(403).json({ error: "Only patients can book appointments" });
    return;
  }

  const parsed = CreateAppointmentBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const { doctorId, date, timeSlot } = parsed.data;

  // Check slot conflict (ignore rejected/cancelled)
  const existing = await db.select().from(appointmentsTable).where(
    and(eq(appointmentsTable.doctorId, doctorId), eq(appointmentsTable.date, date), eq(appointmentsTable.timeSlot, timeSlot))
  );
  const active = existing.filter((a) => !["cancelled", "rejected"].includes(a.status));
  if (active.length > 0) {
    res.status(409).json({ error: "This time slot is already booked" });
    return;
  }

  const todayAppts = await db.select().from(appointmentsTable).where(
    and(eq(appointmentsTable.doctorId, doctorId), eq(appointmentsTable.date, date))
  );
  const tokenNumber = todayAppts.filter((a) => !["cancelled", "rejected"].includes(a.status)).length + 1;

  const [appt] = await db.insert(appointmentsTable).values({
    patientId: user.id,
    doctorId,
    date,
    timeSlot,
    tokenNumber,
    status: "pending",
  }).returning();

  // Notify patient their request is pending
  await db.insert(notificationsTable).values({
    userId: user.id,
    message: `Your appointment request for ${date} at ${timeSlot} has been sent. Waiting for doctor confirmation.`,
    type: "appointment_booked",
    isRead: false,
  });

  // Notify doctor of new pending request
  const [doctorRow] = await db.select().from(doctorsTable).where(eq(doctorsTable.id, doctorId));
  if (doctorRow) {
    await db.insert(notificationsTable).values({
      userId: doctorRow.userId,
      message: `New appointment request from ${user.name} for ${date} at ${timeSlot}.`,
      type: "appointment_booked",
      isRead: false,
    });
  }

  const result = await buildAppointment(appt);
  res.status(201).json(result);
});

// Doctor responds to a pending appointment (confirm or reject)
router.post("/appointments/:appointmentId/respond", requireAuth, async (req, res): Promise<void> => {
  const p = RespondToAppointmentParams.safeParse(req.params);
  if (!p.success) { res.status(400).json({ error: "Invalid appointment ID" }); return; }

  const parsed = RespondToAppointmentBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const user = req.user!;
  if (user.role !== "doctor" && user.role !== "admin") {
    res.status(403).json({ error: "Only doctors or admins can respond to appointments" });
    return;
  }

  const [existing] = await db.select().from(appointmentsTable).where(eq(appointmentsTable.id, p.data.appointmentId));
  if (!existing) { res.status(404).json({ error: "Appointment not found" }); return; }

  // Doctors can only respond to their own appointments
  if (user.role === "doctor") {
    const [doctorRecord] = await db.select().from(doctorsTable).where(eq(doctorsTable.userId, user.id));
    if (!doctorRecord || existing.doctorId !== doctorRecord.id) {
      res.status(403).json({ error: "Forbidden: not your appointment" }); return;
    }
  }

  if (existing.status !== "pending") {
    res.status(400).json({ error: `Cannot respond to an appointment with status '${existing.status}'` });
    return;
  }

  const newStatus = parsed.data.action === "confirm" ? "confirmed" : "rejected";
  const [appt] = await db.update(appointmentsTable)
    .set({ status: newStatus as any })
    .where(eq(appointmentsTable.id, p.data.appointmentId))
    .returning();

  // Notify patient
  const notificationType = parsed.data.action === "confirm" ? "appointment_confirmed" : "appointment_rejected";
  const reasonNote = parsed.data.reason ? ` Reason: ${parsed.data.reason}` : "";
  const message = parsed.data.action === "confirm"
    ? `Your appointment on ${appt.date} at ${appt.timeSlot} has been confirmed by the doctor.`
    : `Your appointment request on ${appt.date} at ${appt.timeSlot} was declined.${reasonNote}`;

  await db.insert(notificationsTable).values({
    userId: appt.patientId,
    message,
    type: notificationType as any,
    isRead: false,
  });

  const result = await buildAppointment(appt);
  res.json(result);
});

router.get("/appointments/:appointmentId", requireAuth, async (req, res): Promise<void> => {
  const p = GetAppointmentParams.safeParse(req.params);
  if (!p.success) { res.status(400).json({ error: "Invalid appointment ID" }); return; }

  const [appt] = await db.select().from(appointmentsTable).where(eq(appointmentsTable.id, p.data.appointmentId));
  if (!appt) { res.status(404).json({ error: "Appointment not found" }); return; }

  const user = req.user!;
  const [doctorRecord] = user.role === "doctor"
    ? await db.select().from(doctorsTable).where(eq(doctorsTable.userId, user.id))
    : [];
  const isOwner = user.role === "admin"
    || appt.patientId === user.id
    || (doctorRecord && appt.doctorId === doctorRecord.id);
  if (!isOwner) { res.status(403).json({ error: "Forbidden" }); return; }

  const result = await buildAppointment(appt);
  res.json(result);
});

router.patch("/appointments/:appointmentId", requireAuth, async (req, res): Promise<void> => {
  const p = UpdateAppointmentStatusParams.safeParse(req.params);
  if (!p.success) { res.status(400).json({ error: "Invalid appointment ID" }); return; }

  const parsed = UpdateAppointmentStatusBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const user = req.user!;
  if (user.role === "patient") { res.status(403).json({ error: "Patients cannot update appointment status" }); return; }

  const [existing] = await db.select().from(appointmentsTable).where(eq(appointmentsTable.id, p.data.appointmentId));
  if (!existing) { res.status(404).json({ error: "Appointment not found" }); return; }

  if (user.role === "doctor") {
    const [doctorRecord] = await db.select().from(doctorsTable).where(eq(doctorsTable.userId, user.id));
    if (!doctorRecord || existing.doctorId !== doctorRecord.id) {
      res.status(403).json({ error: "Forbidden: not your appointment" }); return;
    }
  }

  const [appt] = await db.update(appointmentsTable)
    .set({ status: parsed.data.status as any })
    .where(eq(appointmentsTable.id, p.data.appointmentId))
    .returning();

  if (!appt) { res.status(404).json({ error: "Appointment not found" }); return; }

  if (parsed.data.status === "in_progress") {
    const existingQueue = await db.select().from(queueTable).where(eq(queueTable.doctorId, appt.doctorId));
    if (existingQueue.length === 0) {
      await db.insert(queueTable).values({
        doctorId: appt.doctorId,
        currentToken: appt.tokenNumber,
        delayMinutes: 0,
      });
    } else {
      await db
        .update(queueTable)
        .set({ currentToken: appt.tokenNumber, updatedAt: new Date() })
        .where(eq(queueTable.doctorId, appt.doctorId));
    }
  }

  const msgs: Record<string, string> = {
    in_progress: "The doctor is ready to see you — please proceed to the consultation room.",
    done: "Your appointment has been completed. Thank you!",
    delayed: "Your appointment has been delayed. Please check the updated wait time.",
  };
  if (msgs[parsed.data.status]) {
    await db.insert(notificationsTable).values({
      userId: appt.patientId,
      message: msgs[parsed.data.status],
      type: "queue_update",
      isRead: false,
    });
  }

  const result = await buildAppointment(appt);
  res.json(result);
});

router.delete("/appointments/:appointmentId", requireAuth, async (req, res): Promise<void> => {
  const p = CancelAppointmentParams.safeParse(req.params);
  if (!p.success) { res.status(400).json({ error: "Invalid appointment ID" }); return; }

  const user = req.user!;
  const [existing] = await db.select().from(appointmentsTable).where(eq(appointmentsTable.id, p.data.appointmentId));
  if (!existing) { res.status(404).json({ error: "Appointment not found" }); return; }
  if (user.role !== "admin" && existing.patientId !== user.id) {
    res.status(403).json({ error: "Forbidden" }); return;
  }

  const [appt] = await db.update(appointmentsTable)
    .set({ status: "cancelled" })
    .where(eq(appointmentsTable.id, p.data.appointmentId))
    .returning();

  if (!appt) { res.status(404).json({ error: "Appointment not found" }); return; }

  await db.insert(notificationsTable).values({
    userId: appt.patientId,
    message: `Your appointment on ${appt.date} at ${appt.timeSlot} has been cancelled.`,
    type: "appointment_cancelled",
    isRead: false,
  });

  res.json({ message: "Appointment cancelled" });
});

export default router;
