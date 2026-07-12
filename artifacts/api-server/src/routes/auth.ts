import { Router, type IRouter } from "express";
import bcrypt from "bcryptjs";
import {
  RegisterBody,
  LoginBody,
  RegisterResponse,
  LoginResponse,
  GetMeResponse,
  LogoutResponse,
} from "@workspace/api-zod";
import { db, usersTable, doctorsTable, queueTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router: IRouter = Router();

router.post("/auth/register", async (req, res): Promise<void> => {
  const parsed = RegisterBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { name, email, password, phone } = parsed.data;
  // Force role to patient; admin/doctor accounts must be provisioned server-side
  const role = "patient" as const;

  const existing = await db.select().from(usersTable).where(eq(usersTable.email, email));
  if (existing.length > 0) {
    res.status(400).json({ error: "Email already in use" });
    return;
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const [user] = await db
    .insert(usersTable)
    .values({ name, email, passwordHash, role: role as "patient" | "doctor" | "admin", phone: phone ?? null })
    .returning();

  (req.session as any).userId = user.id;

  const { passwordHash: _, ...safeUser } = user;
  res.status(201).json(
    RegisterResponse.parse({
      user: { ...safeUser, phone: safeUser.phone ?? null, createdAt: safeUser.createdAt.toISOString() },
      message: "Registered successfully",
    })
  );
});

router.post("/auth/login", async (req, res): Promise<void> => {
  const parsed = LoginBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { email, password } = parsed.data;

  const [user] = await db.select().from(usersTable).where(eq(usersTable.email, email));
  if (!user) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }

  (req.session as any).userId = user.id;

  const { passwordHash: _, ...safeUser } = user;
  res.json(
    LoginResponse.parse({
      user: { ...safeUser, phone: safeUser.phone ?? null, createdAt: safeUser.createdAt.toISOString() },
      message: "Logged in successfully",
    })
  );
});

router.post("/auth/logout", async (req, res): Promise<void> => {
  req.session.destroy(() => {
    res.json(LogoutResponse.parse({ message: "Logged out" }));
  });
});

router.get("/auth/me", async (req, res): Promise<void> => {
  const userId = (req.session as any).userId;
  if (!userId) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
  if (!user) {
    res.status(401).json({ error: "User not found" });
    return;
  }

  const { passwordHash: _, ...safeUser } = user;
  res.json(GetMeResponse.parse({ ...safeUser, phone: safeUser.phone ?? null, createdAt: safeUser.createdAt.toISOString() }));
});

export default router;
