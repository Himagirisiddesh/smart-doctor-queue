import bcrypt from "bcryptjs";
import { db, usersTable, doctorsTable, doctorAvailabilityTable, appointmentsTable, queueTable, notificationsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

async function seed() {
  console.log("Seeding database...");

  // Create admin user
  const adminHash = await bcrypt.hash("admin123", 10);
  const [admin] = await db
    .insert(usersTable)
    .values({ name: "Admin", email: "admin@smartqueue.com", passwordHash: adminHash, role: "admin" })
    .onConflictDoNothing()
    .returning();
  console.log("Admin created:", admin?.email);

  // Create patient users
  const patientHash = await bcrypt.hash("patient123", 10);
  const patients = [
    { name: "Alice Johnson", email: "alice@example.com" },
    { name: "Bob Smith", email: "bob@example.com" },
    { name: "Carol Davis", email: "carol@example.com" },
  ];
  const createdPatients = [];
  for (const p of patients) {
    const [u] = await db
      .insert(usersTable)
      .values({ name: p.name, email: p.email, passwordHash: patientHash, role: "patient", phone: "+1-555-000-0001" })
      .onConflictDoNothing()
      .returning();
    if (u) createdPatients.push(u);
    console.log("Patient:", u?.email ?? "already exists");
  }

  // Create doctor users
  const doctorHash = await bcrypt.hash("doctor123", 10);
  const doctorData = [
    { name: "Dr. Sarah Chen", email: "sarah@smartqueue.com", specialization: "Cardiology", avgConsultationTime: 20, bio: "Board-certified cardiologist with 15 years of experience in heart disease prevention and treatment.", rating: 4.8, reviewCount: 124 },
    { name: "Dr. Michael Torres", email: "michael@smartqueue.com", specialization: "General Practice", avgConsultationTime: 15, bio: "Family physician focused on preventive care and patient education.", rating: 4.6, reviewCount: 89 },
    { name: "Dr. Priya Patel", email: "priya@smartqueue.com", specialization: "Pediatrics", avgConsultationTime: 15, bio: "Dedicated to providing compassionate care for children from birth through adolescence.", rating: 4.9, reviewCount: 201 },
    { name: "Dr. James Wilson", email: "james@smartqueue.com", specialization: "Orthopedics", avgConsultationTime: 25, bio: "Specialist in joint replacement and sports medicine injuries.", rating: 4.5, reviewCount: 67 },
    { name: "Dr. Emma Rodriguez", email: "emma@smartqueue.com", specialization: "Dermatology", avgConsultationTime: 20, bio: "Expert in medical and cosmetic dermatology with a focus on skin cancer prevention.", rating: 4.7, reviewCount: 156 },
  ];

  const createdDoctors: any[] = [];
  for (const d of doctorData) {
    const [u] = await db
      .insert(usersTable)
      .values({ name: d.name, email: d.email, passwordHash: doctorHash, role: "doctor", phone: "+1-555-100-0001" })
      .onConflictDoNothing()
      .returning();

    if (u) {
      const [doc] = await db
        .insert(doctorsTable)
        .values({
          userId: u.id,
          specialization: d.specialization,
          bio: d.bio,
          avgConsultationTime: d.avgConsultationTime,
          rating: d.rating,
          reviewCount: d.reviewCount,
        })
        .onConflictDoNothing()
        .returning();

      if (doc) {
        createdDoctors.push({ user: u, doctor: doc });
        // Add to queue
        await db.insert(queueTable).values({ doctorId: doc.id, currentToken: 0, delayMinutes: 0 }).onConflictDoNothing();

        // Add availability: Mon-Fri 09:00-17:00
        for (let dow = 1; dow <= 5; dow++) {
          await db
            .insert(doctorAvailabilityTable)
            .values({ doctorId: doc.id, dayOfWeek: dow, startTime: "09:00", endTime: "17:00" })
            .onConflictDoNothing();
        }
        console.log("Doctor:", u.email);
      }
    }
  }

  // Seed some appointments for today and recent dates if we have patients and doctors
  if (createdPatients.length > 0 && createdDoctors.length > 0) {
    const today = new Date().toISOString().split("T")[0];
    const [drSarah] = createdDoctors;

    // Create queue state for first doctor with some progress
    await db.update(queueTable).set({ currentToken: 2, delayMinutes: 0 }).where(eq(queueTable.doctorId, drSarah.doctor.id));

    const apptData = [
      { patientId: createdPatients[0].id, tokenNumber: 1, timeSlot: "09:00", status: "done" },
      { patientId: createdPatients[0].id, tokenNumber: 2, timeSlot: "09:20", status: "done" },
      { patientId: createdPatients[1]?.id ?? createdPatients[0].id, tokenNumber: 3, timeSlot: "09:40", status: "in_progress" },
      { patientId: createdPatients[2]?.id ?? createdPatients[0].id, tokenNumber: 4, timeSlot: "10:00", status: "scheduled" },
      { patientId: createdPatients[0].id, tokenNumber: 5, timeSlot: "10:20", status: "scheduled" },
    ];

    for (const a of apptData) {
      await db
        .insert(appointmentsTable)
        .values({
          patientId: a.patientId,
          doctorId: drSarah.doctor.id,
          date: today,
          timeSlot: a.timeSlot,
          status: a.status as any,
          tokenNumber: a.tokenNumber,
        })
        .onConflictDoNothing();
    }

    // Add notifications for first patient
    await db.insert(notificationsTable).values([
      { userId: createdPatients[0].id, message: "Your appointment is confirmed for today at 09:00", type: "appointment_booked", isRead: false },
      { userId: createdPatients[0].id, message: "Reminder: Your appointment with Dr. Sarah Chen is in 30 minutes", type: "appointment_reminder", isRead: true },
    ]).onConflictDoNothing();

    console.log("Appointments seeded for today");
  }

  console.log("Seeding complete!");
}

seed().catch(console.error).finally(() => process.exit());
