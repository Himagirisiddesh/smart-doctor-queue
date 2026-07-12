import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, usersTable, doctorsTable } from "@workspace/db";
import { UpdateProfileBody } from "@workspace/api-zod";
import { requireAuth } from "../middlewares/auth";
import type { Doctor } from "@workspace/db";

const router: IRouter = Router();

router.get("/profile", requireAuth, async (req, res): Promise<void> => {
  const user = (req as any).user;

  let doctorProfile: Doctor | null = null;
  if (user.role === "doctor") {
    const [d] = await db.select().from(doctorsTable).where(eq(doctorsTable.userId, user.id));
    doctorProfile = d ?? null;
  }

  const { passwordHash: _, ...safeUser } = user;

  res.json({
    ...safeUser,
    phone: safeUser.phone ?? null,
    medicalHistory: safeUser.medicalHistory ?? null,
    createdAt: safeUser.createdAt.toISOString(),
    doctorProfile: doctorProfile
      ? {
          id: doctorProfile.id,
          userId: doctorProfile.userId,
          name: user.name,
          email: user.email,
          specialization: doctorProfile.specialization,
          bio: doctorProfile.bio ?? null,
          photoUrl: doctorProfile.photoUrl ?? null,
          avgConsultationTime: doctorProfile.avgConsultationTime,
          rating: doctorProfile.rating,
          reviewCount: doctorProfile.reviewCount,
          isAvailableToday: true,
          currentQueueLength: 0,
          delayMinutes: 0,
          createdAt: doctorProfile.createdAt.toISOString(),
        }
      : undefined,
  });
});

router.patch("/profile", requireAuth, async (req, res): Promise<void> => {
  const user = (req as any).user;
  const parsed = UpdateProfileBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const { name, phone, medicalHistory, specialization, bio, photoUrl, avgConsultationTime } = parsed.data;

  // Update user fields
  const userUpdate: Record<string, unknown> = {};
  if (name !== undefined) userUpdate.name = name;
  if (phone !== undefined) userUpdate.phone = phone;
  if (medicalHistory !== undefined) userUpdate.medicalHistory = medicalHistory;

  if (Object.keys(userUpdate).length > 0) {
    await db.update(usersTable).set(userUpdate).where(eq(usersTable.id, user.id));
  }

  // Update doctor fields if doctor
  if (user.role === "doctor") {
    const doctorUpdate: Record<string, unknown> = {};
    if (specialization !== undefined) doctorUpdate.specialization = specialization;
    if (bio !== undefined) doctorUpdate.bio = bio;
    if (photoUrl !== undefined) doctorUpdate.photoUrl = photoUrl;
    if (avgConsultationTime !== undefined) doctorUpdate.avgConsultationTime = avgConsultationTime;

    if (Object.keys(doctorUpdate).length > 0) {
      await db.update(doctorsTable).set(doctorUpdate).where(eq(doctorsTable.userId, user.id));
    }
  }

  const [updatedUser] = await db.select().from(usersTable).where(eq(usersTable.id, user.id));
  let doctorProfile: Doctor | null = null;
  if (updatedUser.role === "doctor") {
    const [d] = await db.select().from(doctorsTable).where(eq(doctorsTable.userId, user.id));
    doctorProfile = d ?? null;
  }

  const { passwordHash: _, ...safeUser } = updatedUser;
  res.json({
    ...safeUser,
    phone: safeUser.phone ?? null,
    medicalHistory: safeUser.medicalHistory ?? null,
    createdAt: safeUser.createdAt.toISOString(),
    doctorProfile: doctorProfile
      ? {
          id: doctorProfile.id,
          userId: doctorProfile.userId,
          name: updatedUser.name,
          email: updatedUser.email,
          specialization: doctorProfile.specialization,
          bio: doctorProfile.bio ?? null,
          photoUrl: doctorProfile.photoUrl ?? null,
          avgConsultationTime: doctorProfile.avgConsultationTime,
          rating: doctorProfile.rating,
          reviewCount: doctorProfile.reviewCount,
          isAvailableToday: true,
          currentQueueLength: 0,
          delayMinutes: 0,
          createdAt: doctorProfile.createdAt.toISOString(),
        }
      : undefined,
  });
});

export default router;
