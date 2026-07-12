import { Link } from "wouter";
import { SidebarLayout } from "@/layouts/sidebar-layout";
import { LayoutDashboard, CalendarDays, Clock, User, Activity, AlertCircle } from "lucide-react";
import { useGetDoctorQueue, useUpdateQueue, useUpdateAppointmentStatus, getGetDoctorQueueQueryKey, AppointmentStatusUpdateStatus, useGetProfile, getGetProfileQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";
import { Input } from "@/components/ui/input";

const navItems = [
  { icon: LayoutDashboard, label: "Queue Dashboard", href: "/doctor/dashboard" },
  { icon: CalendarDays, label: "All Appointments", href: "/doctor/appointments" },
  { icon: Clock, label: "Availability", href: "/doctor/availability" },
  { icon: User, label: "Profile", href: "/doctor/profile" },
];

export default function DoctorDashboard() {
  return (
    <SidebarLayout items={navItems} basePath="doctor">
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-display font-bold tracking-tight">Queue Management</h1>
          <p className="text-muted-foreground mt-2">Manage today's patient flow and wait times.</p>
        </div>
        
        {/* We need doctor queue logic here */}
        <DoctorQueueView />
      </div>
    </SidebarLayout>
  );
}

function DoctorQueueView() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [delayInput, setDelayInput] = useState("");

  const { data: profile, isLoading: isProfileLoading } = useGetProfile({
    query: {
      queryKey: getGetProfileQueryKey(),
      retry: false,
    },
  });
  const doctorId = profile?.doctorProfile?.id ?? 0;

  const { data: queue, isLoading } = useGetDoctorQueue(doctorId, {
    query: { enabled: !!doctorId, refetchInterval: 10000, queryKey: getGetDoctorQueueQueryKey(doctorId) }
  });

  const updateQueue = useUpdateQueue();
  const updateStatus = useUpdateAppointmentStatus();

  const handleCallNext = () => {
    if (!queue) return;
    updateQueue.mutate({ doctorId, data: { currentToken: queue.currentToken + 1 } }, {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetDoctorQueueQueryKey(doctorId) })
    });
  };

  const handleSetDelay = () => {
    const mins = parseInt(delayInput);
    if (isNaN(mins)) return;
    updateQueue.mutate({ doctorId, data: { delayMinutes: mins } }, {
      onSuccess: () => {
        toast({ title: "Delay updated", description: `Queue delayed by ${mins} minutes.` });
        setDelayInput("");
        queryClient.invalidateQueries({ queryKey: getGetDoctorQueueQueryKey(doctorId) });
      }
    });
  };

  const handleStatusUpdate = (appId: number, status: AppointmentStatusUpdateStatus) => {
    updateStatus.mutate({ appointmentId: appId, data: { status } }, {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetDoctorQueueQueryKey(doctorId) })
    });
  };

  if (isProfileLoading || isLoading) return <div className="py-12 text-center">Loading queue...</div>;
  if (!doctorId) return <div className="py-12 text-center border border-dashed rounded-lg">Doctor profile not found.</div>;
  if (!queue) return <div className="py-12 text-center border border-dashed rounded-lg">No active queue for today.</div>;

  const activeAppointments = queue.appointments.filter(a =>
    ['confirmed', 'scheduled', 'delayed', 'in_progress'].includes(a.status as string)
  );
  const today = new Date().toISOString().split("T")[0];
  const currentApp =
    activeAppointments.find(a => a.date === today && a.status === 'in_progress') ??
    activeAppointments.find(a => a.date === today && a.tokenNumber === queue.currentToken);
  const nowServingToken = currentApp?.tokenNumber ?? queue.currentToken;

  return (
    <div className="space-y-6">
      {/* Top Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="bg-primary/5 border-primary/20">
          <CardContent className="p-6">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">Now Serving</p>
                <div className="text-5xl font-mono font-bold text-primary">#{nowServingToken}</div>
              </div>
              <Button onClick={handleCallNext} disabled={updateQueue.isPending}>Call Next</Button>
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6">
            <p className="text-sm font-medium text-muted-foreground mb-1">Total in Queue</p>
            <div className="text-4xl font-mono font-bold">{queue.totalInQueue}</div>
          </CardContent>
        </Card>

        <Card className={queue.isRunningLate ? "bg-destructive/5 border-destructive/20" : ""}>
          <CardContent className="p-6">
            <p className="text-sm font-medium text-muted-foreground mb-2">Delay Status</p>
            <div className="flex gap-2">
              <Input 
                placeholder="Minutes" 
                className="w-20 font-mono" 
                value={delayInput} 
                onChange={e => setDelayInput(e.target.value)} 
              />
              <Button variant={queue.isRunningLate ? "destructive" : "secondary"} onClick={handleSetDelay} disabled={updateQueue.isPending}>
                {queue.delayMinutes > 0 ? `Running ${queue.delayMinutes}m late` : "Set Delay"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-4">
          <h2 className="text-xl font-bold tracking-tight">Queue List</h2>
          {activeAppointments.map(app => (
            <Card key={app.id} className={app.id === currentApp?.id ? "border-primary shadow-sm ring-1 ring-primary/20" : ""}>
              <CardContent className="p-4 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className={`text-2xl font-mono font-bold w-12 text-center ${app.tokenNumber === queue.currentToken ? 'text-primary' : 'text-muted-foreground'}`}>
                    #{app.tokenNumber}
                  </div>
                  <div>
                    <p className="font-bold text-lg">{app.patientName}</p>
                    <p className="text-sm text-muted-foreground">{app.date} - Slot: {app.timeSlot}</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  {['confirmed', 'scheduled', 'delayed'].includes(app.status as string) && (
                    <Button size="sm" variant="outline" onClick={() => handleStatusUpdate(app.id, 'in_progress')}>
                      Start
                    </Button>
                  )}
                  {app.status === 'in_progress' && (
                    <Button size="sm" className="bg-green-600 hover:bg-green-700 text-white" onClick={() => handleStatusUpdate(app.id, 'done')}>
                      Mark Done
                    </Button>
                  )}
                  <Button size="sm" variant="ghost" className="text-muted-foreground hover:text-destructive" onClick={() => handleStatusUpdate(app.id, 'no_show')}>
                    No Show
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
          {activeAppointments.length === 0 && (
            <div className="py-12 text-center border rounded-lg bg-card text-muted-foreground">
              No more scheduled appointments in the queue.
            </div>
          )}
        </div>

        <div className="space-y-4">
          <h2 className="text-xl font-bold tracking-tight">Currently Serving</h2>
          {currentApp ? (
            <Card className="bg-primary/5 border-primary/20">
              <CardHeader>
                <CardTitle className="text-2xl text-primary">{currentApp.patientName}</CardTitle>
                <CardDescription>Token #{currentApp.tokenNumber} • {currentApp.timeSlot}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <Button className="w-full bg-green-600 hover:bg-green-700" onClick={() => handleStatusUpdate(currentApp.id, 'done')}>
                    Complete Consultation
                  </Button>
                  <Button variant="outline" className="w-full text-destructive hover:bg-destructive/10" onClick={() => handleStatusUpdate(currentApp.id, 'no_show')}>
                    Patient No-Show
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent className="p-8 text-center text-muted-foreground">
                <Activity className="h-12 w-12 mx-auto mb-4 opacity-20" />
                Select a patient or call next to begin.
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
