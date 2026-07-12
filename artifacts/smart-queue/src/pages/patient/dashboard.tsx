import { Link } from "wouter";
import { SidebarLayout } from "@/layouts/sidebar-layout";
import { LayoutDashboard, CalendarDays, Search, Bell, User } from "lucide-react";
import { useGetAppointments } from "@workspace/api-client-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { format, isToday } from "date-fns";

const navItems = [
  { icon: LayoutDashboard, label: "Dashboard", href: "/patient/dashboard" },
  { icon: Search, label: "Book Appointment", href: "/patient/book" },
  { icon: CalendarDays, label: "My Appointments", href: "/patient/appointments" },
  { icon: Bell, label: "Notifications", href: "/patient/notifications" },
  { icon: User, label: "Profile", href: "/patient/profile" },
];

export default function PatientDashboard() {
  const { data: upcoming, isLoading } = useGetAppointments({ status: "scheduled" });

  const todayAppointments = upcoming?.filter(app => isToday(new Date(app.date))) || [];

  return (
    <SidebarLayout items={navItems} basePath="patient">
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-display font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground mt-2">Welcome back. Here is your upcoming schedule.</p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {/* Today's Queue Card */}
          <Card className="border-primary/20 bg-primary/5 shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-primary animate-pulse" />
                Live Queue Status
              </CardTitle>
              <CardDescription>Appointments scheduled for today</CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="h-24 flex items-center justify-center text-muted-foreground">Loading...</div>
              ) : todayAppointments.length > 0 ? (
                <div className="space-y-4">
                  {todayAppointments.map(app => (
                    <div key={app.id} className="bg-background rounded-lg p-4 border flex items-center justify-between shadow-sm">
                      <div>
                        <p className="font-medium">Dr. {app.doctorName}</p>
                        <p className="text-sm text-muted-foreground">{app.specialization} • {app.timeSlot}</p>
                      </div>
                      <Link href={`/patient/queue/${app.doctorId}`}>
                        <Button variant="secondary" size="sm">View Queue</Button>
                      </Link>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-6 text-muted-foreground">
                  No appointments scheduled for today.
                </div>
              )}
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
              <CardDescription>What would you like to do?</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Link href="/patient/book" className="block">
                <Button className="w-full h-12 justify-start text-left" variant="outline">
                  <Search className="mr-3 h-5 w-5 text-primary" />
                  <div>
                    <div className="font-medium text-foreground">Find a Doctor</div>
                    <div className="text-xs text-muted-foreground">Search by specialization or name</div>
                  </div>
                </Button>
              </Link>
              <Link href="/patient/appointments" className="block">
                <Button className="w-full h-12 justify-start text-left" variant="outline">
                  <CalendarDays className="mr-3 h-5 w-5 text-primary" />
                  <div>
                    <div className="font-medium text-foreground">View History</div>
                    <div className="text-xs text-muted-foreground">See past and upcoming appointments</div>
                  </div>
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>

        {/* Upcoming Appointments list */}
        <div>
          <h2 className="text-xl font-bold tracking-tight mb-4">Upcoming Appointments</h2>
          {isLoading ? (
            <div className="h-32 flex items-center justify-center text-muted-foreground border rounded-lg bg-card">Loading...</div>
          ) : upcoming && upcoming.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {upcoming.map(app => (
                <Card key={app.id}>
                  <CardHeader className="pb-3">
                    <div className="flex justify-between items-start">
                      <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20">Token: {app.tokenNumber}</Badge>
                      <Badge variant="secondary">{format(new Date(app.date), "MMM d, yyyy")}</Badge>
                    </div>
                    <CardTitle className="mt-2 text-lg">Dr. {app.doctorName}</CardTitle>
                    <CardDescription>{app.specialization}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="text-sm font-mono bg-muted p-2 rounded-md inline-block">
                      {app.timeSlot}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 text-muted-foreground border rounded-lg bg-card">
              You have no upcoming appointments.
              <div className="mt-4">
                <Link href="/patient/book">
                  <Button>Book an Appointment</Button>
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </SidebarLayout>
  );
}
