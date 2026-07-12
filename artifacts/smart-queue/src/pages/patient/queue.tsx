import { useParams } from "wouter";
import { SidebarLayout } from "@/layouts/sidebar-layout";
import { LayoutDashboard, CalendarDays, Search, Bell, User, Clock, AlertCircle } from "lucide-react";
import { useGetDoctorQueue, useGetMyQueuePosition, getGetDoctorQueueQueryKey, getGetMyQueuePositionQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";

const navItems = [
  { icon: LayoutDashboard, label: "Dashboard", href: "/patient/dashboard" },
  { icon: Search, label: "Book Appointment", href: "/patient/book" },
  { icon: CalendarDays, label: "My Appointments", href: "/patient/appointments" },
  { icon: Bell, label: "Notifications", href: "/patient/notifications" },
  { icon: User, label: "Profile", href: "/patient/profile" },
];

export default function PatientQueue() {
  const { doctorId } = useParams();
  const id = Number(doctorId);

  const { data: queue, isLoading: isLoadingQueue } = useGetDoctorQueue(id, {
    query: { refetchInterval: 10000, queryKey: getGetDoctorQueueQueryKey(id) }
  });

  const { data: position, isLoading: isLoadingPos } = useGetMyQueuePosition(id, {
    query: { refetchInterval: 10000, enabled: !!id, queryKey: getGetMyQueuePositionQueryKey(id) }
  });

  const isLoading = isLoadingQueue || isLoadingPos;

  if (isLoading && !queue && !position) {
    return (
      <SidebarLayout items={navItems} basePath="patient">
        <div className="flex h-64 items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      </SidebarLayout>
    );
  }

  if (!queue || !position) {
    return (
      <SidebarLayout items={navItems} basePath="patient">
        <div className="text-center py-16 border rounded-lg bg-card">
          <h3 className="text-lg font-medium">Queue Not Found</h3>
          <p className="text-muted-foreground">We couldn't find your position in this queue.</p>
        </div>
      </SidebarLayout>
    );
  }

  const progressPercent = position.positionAhead === 0 
    ? 100 
    : Math.max(5, 100 - (position.positionAhead / (queue.totalInQueue || 1) * 100));

  return (
    <SidebarLayout items={navItems} basePath="patient">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-display font-bold tracking-tight">Live Tracker</h1>
            <p className="text-muted-foreground mt-1">Dr. {queue.doctorName} • {queue.specialization}</p>
          </div>
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 text-primary text-sm font-medium border border-primary/20">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
            </span>
            LIVE
          </div>
        </div>

        {queue.isRunningLate && (
          <div className="bg-destructive/10 border border-destructive/20 text-destructive-foreground px-4 py-3 rounded-lg flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-destructive">Doctor is running late</p>
              <p className="text-sm text-destructive/80 mt-1">
                The doctor is currently delayed by approximately {queue.delayMinutes} minutes. This delay is factored into your estimated wait time.
              </p>
            </div>
          </div>
        )}

        <div className="grid gap-6 md:grid-cols-2">
          {/* Your Token */}
          <Card className="md:col-span-2 overflow-hidden border-primary/20 shadow-md">
            <div className="absolute top-0 left-0 w-1 h-full bg-primary" />
            <CardContent className="p-8">
              <div className="flex flex-col md:flex-row items-center justify-between gap-8">
                <div className="text-center md:text-left space-y-2 flex-1">
                  <p className="text-sm font-medium text-muted-foreground uppercase tracking-widest">Your Token</p>
                  <div className="text-6xl font-mono font-bold text-foreground">
                    #{position.tokenNumber}
                  </div>
                  {position.positionAhead === 0 ? (
                    <Badge className="bg-green-500 hover:bg-green-600 text-white border-transparent text-sm py-1 px-3">
                      It's your turn!
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="text-sm py-1 px-3">
                      {position.positionAhead} {position.positionAhead === 1 ? 'person' : 'people'} ahead of you
                    </Badge>
                  )}
                </div>

                <div className="w-px h-24 bg-border hidden md:block" />

                <div className="text-center md:text-right space-y-2 flex-1">
                  <p className="text-sm font-medium text-muted-foreground uppercase tracking-widest">Estimated Wait</p>
                  <div className="text-5xl font-display font-light text-foreground flex items-baseline justify-center md:justify-end gap-2">
                    {position.estimatedWaitMinutes} <span className="text-2xl text-muted-foreground">min</span>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Based on avg. {queue.avgConsultationTime}min / patient
                  </p>
                </div>
              </div>

              <div className="mt-8">
                <div className="flex justify-between text-sm font-medium mb-2">
                  <span>Current Serving: #{queue.currentToken}</span>
                  <span>Your Turn: #{position.tokenNumber}</span>
                </div>
                <Progress value={progressPercent} className="h-3" />
              </div>
            </CardContent>
          </Card>

          {/* Current Status */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-widest">Now Serving</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-4xl font-mono font-bold text-primary">#{queue.currentToken}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-widest">Queue Length</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-4xl font-mono font-bold">{queue.totalInQueue} <span className="text-xl text-muted-foreground font-sans font-normal">patients</span></div>
            </CardContent>
          </Card>
        </div>
      </div>
    </SidebarLayout>
  );
}
