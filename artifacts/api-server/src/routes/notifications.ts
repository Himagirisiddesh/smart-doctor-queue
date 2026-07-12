import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db, notificationsTable } from "@workspace/db";
import {
  MarkNotificationReadParams,
} from "@workspace/api-zod";
import { requireAuth } from "../middlewares/auth";

const router: IRouter = Router();

router.get("/notifications", requireAuth, async (req, res): Promise<void> => {
  const user = (req as any).user;

  const notifications = await db
    .select()
    .from(notificationsTable)
    .where(eq(notificationsTable.userId, user.id));

  res.json(
    notifications.map((n) => ({
      ...n,
      createdAt: n.createdAt.toISOString(),
    }))
  );
});

router.patch("/notifications/:notificationId/read", requireAuth, async (req, res): Promise<void> => {
  const p = MarkNotificationReadParams.safeParse(req.params);
  if (!p.success) { res.status(400).json({ error: "Invalid notification ID" }); return; }

  const user = (req as any).user;

  const [n] = await db
    .update(notificationsTable)
    .set({ isRead: true })
    .where(
      and(
        eq(notificationsTable.id, p.data.notificationId),
        eq(notificationsTable.userId, user.id)
      )
    )
    .returning();

  if (!n) { res.status(404).json({ error: "Notification not found" }); return; }

  res.json({ ...n, createdAt: n.createdAt.toISOString() });
});

router.post("/notifications/mark-all-read", requireAuth, async (req, res): Promise<void> => {
  const user = (req as any).user;

  await db
    .update(notificationsTable)
    .set({ isRead: true })
    .where(eq(notificationsTable.userId, user.id));

  res.json({ message: "All notifications marked as read" });
});

export default router;
