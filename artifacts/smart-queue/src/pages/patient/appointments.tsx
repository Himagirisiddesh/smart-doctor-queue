import { useState } from "react";
import { SidebarLayout } from "@/layouts/sidebar-layout";
import { LayoutDashboard, CalendarDays, Search, Bell, User, Clock, Loader2, AlertCircle } from "lucide-react";
import { 
  useGetAppointments, 
  useCancelAppointment, 
  getGetAppointmentsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { motion, AnimatePresence } from "framer-motion";

const navItems = [
  { icon: LayoutDashboard, label: "Dashboard", href: "/patient/dashboard" },
  { icon: Search, label: "Book Appointment", href: "/patient/book" },
  { icon: CalendarDays, label: "My Appointments", href: "/patient/appointments" },
  { icon: Bell, label: "Notifications", href: "/patient/notifications" },
  { icon: User, label: "Profile", href: "/patient/profile" },
];

const statusColors: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-800",
  confirmed: "bg-teal-100 text-teal-800 border-teal-200 dark:bg-teal-900/30 dark:text-teal-300 dark:border-teal-800",
  rejected: "bg-red-100 text-red-800 border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:border-red-800",
  scheduled: "bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800",
  in_progress: "bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-800",
  done: "bg-green-100 text-green-800 border-green-200 dark:bg-green-900/30 dark:text-green-300 dark:border-green-800",
  cancelled: "bg-slate-100 text-slate-800 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
  no_show: "bg-slate-100 text-slate-800 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
  delayed: "bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-900/30 dark:text-orange-300 dark:border-orange-800",
};

export default function PatientAppointments() {
  const [activeTab, setActiveTab] = useState<string>("upcoming");
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const { data: appointments, isLoading } = useGetAppointments({
    upcoming: activeTab === "upcoming" ? true : undefined
  });
  
  // Filter client-side just in case for history tab, although typically API handles it or returns all if not upcoming
  const displayedAppointments = appointments?.filter(app => {
    if (activeTab === "upcoming") {
      return ["pending", "confirmed", "scheduled", "delayed"].includes(app.status);
    } else {
      return !["pending", "confirmed", "scheduled", "delayed"].includes(app.status);
    }
  }) || [];

  const pendingAppointments = displayedAppointments.filter(a => a.status === 'pending');
  const otherAppointments = displayedAppointments.filter(a => a.status !== 'pending');

  const cancelMutation = useCancelAppointment();

  const handleCancel = (id: number) => {
    if (confirm("Are you sure you want to cancel this appointment?")) {
      cancelMutation.mutate({ appointmentId: id }, {
        onSuccess: () => {
          toast({ title: "Appointment cancelled" });
          queryClient.invalidateQueries({ queryKey: getGetAppointmentsQueryKey() });
        },
        onError: () => {
          toast({ variant: "destructive", title: "Failed to cancel appointment" });
        }
      });
    }
  };

  const renderAppointmentCard = (app: any, index: number) => (
    <motion.div
      key={app.id}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05, duration: 0.3 }}
    >
      <Card className="overflow-hidden h-full flex flex-col">
        <CardHeader className="bg-muted/30 pb-4">
          <div className="flex justify-between items-start mb-2">
            <Badge variant="outline" className={statusColors[app.status] || statusColors.scheduled}>
              {app.status.replace('_', ' ').toUpperCase()}
            </Badge>
            <span className="text-sm font-medium text-muted-foreground">
              {format(new Date(app.date), "MMMM d, yyyy")}
            </span>
          </div>
          <CardTitle>Dr. {app.doctorName}</CardTitle>
          <CardDescription>{app.specialization}</CardDescription>
        </CardHeader>
        <CardContent className="p-4 bg-card flex-1 flex flex-col justify-between">
          <div className="flex items-center gap-4 mb-4">
            <div className="text-center px-4 py-2 bg-muted rounded-md flex-1">
              <div className="text-xs text-muted-foreground uppercase tracking-wider mb-1 flex items-center justify-center gap-1">
                <Clock className="w-3 h-3" /> Time
              </div>
              <div className="font-mono font-medium">{app.timeSlot}</div>
            </div>
            <div className="text-center px-4 py-2 bg-muted rounded-md flex-1">
              <div className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Token</div>
              <div className="font-mono font-medium text-primary">#{app.tokenNumber}</div>
            </div>
          </div>
          <div className="flex justify-end">
            {(app.status === "scheduled" || app.status === "pending" || app.status === "confirmed") && (
              <Button 
                variant="destructive" 
                size="sm" 
                onClick={() => handleCancel(app.id)}
                disabled={cancelMutation.isPending}
              >
                Cancel
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );

  return (
    <SidebarLayout items={navItems} basePath="patient">
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-display font-bold tracking-tight">Appointments</h1>
          <p className="text-muted-foreground mt-2">View and manage your appointment history.</p>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="mb-6">
            <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
            <TabsTrigger value="history">History</TabsTrigger>
          </TabsList>

          <AnimatePresence mode="wait">
            {isLoading ? (
              <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="h-64 flex items-center justify-center text-muted-foreground border rounded-lg bg-card">
                <Loader2 className="h-8 w-8 animate-spin" />
              </motion.div>
            ) : (
              <motion.div key={activeTab} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }} transition={{ duration: 0.2 }}>
                
                {activeTab === "upcoming" && pendingAppointments.length > 0 && (
                  <div className="mb-8">
                    <div className="flex items-center gap-2 mb-4 text-amber-600 dark:text-amber-500">
                      <span className="relative flex h-3 w-3">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-3 w-3 bg-amber-500"></span>
                      </span>
                      <h2 className="text-lg font-semibold flex items-center gap-2">
                        Pending Confirmation
                      </h2>
                    </div>
                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                      {pendingAppointments.map((app, i) => renderAppointmentCard(app, i))}
                    </div>
                  </div>
                )}

                {activeTab === "upcoming" && otherAppointments.length > 0 && (
                  <div>
                    {pendingAppointments.length > 0 && <h2 className="text-lg font-semibold mb-4 mt-8">Confirmed & Scheduled</h2>}
                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                      {otherAppointments.map((app, i) => renderAppointmentCard(app, pendingAppointments.length + i))}
                    </div>
                  </div>
                )}

                {activeTab === "history" && displayedAppointments.length > 0 && (
                  <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {displayedAppointments.map((app, i) => renderAppointmentCard(app, i))}
                  </div>
                )}

                {displayedAppointments.length === 0 && (
                  <div className="text-center py-16 border rounded-lg bg-card">
                    <div className="mx-auto w-12 h-12 bg-muted rounded-full flex items-center justify-center mb-4">
                      <CalendarDays className="h-6 w-6 text-muted-foreground" />
                    </div>
                    <h3 className="text-lg font-medium">No appointments found</h3>
                    <p className="text-muted-foreground mt-1 mb-6">
                      {activeTab === "upcoming" ? "You have no upcoming appointments." : "Your appointment history is empty."}
                    </p>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </Tabs>
      </div>
    </SidebarLayout>
  );
}
