import { pgTable, serial, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { doctorsTable } from "./doctors";

export const queueTable = pgTable("queue", {
  id: serial("id").primaryKey(),
  doctorId: integer("doctor_id").notNull().unique().references(() => doctorsTable.id, { onDelete: "cascade" }),
  currentToken: integer("current_token").notNull().default(0),
  delayMinutes: integer("delay_minutes").notNull().default(0),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertQueueSchema = createInsertSchema(queueTable).omit({ id: true });
export type InsertQueue = z.infer<typeof insertQueueSchema>;
export type Queue = typeof queueTable.$inferSelect;
