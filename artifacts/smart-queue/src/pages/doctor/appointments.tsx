import { useState } from "react";
import { SidebarLayout } from "@/layouts/sidebar-layout";
import { LayoutDashboard, CalendarDays, Clock, User, Calendar as CalendarIcon, Check, X, Loader2 } from "lucide-react";
import { useGetAppointments, getGetAppointmentsQueryKey, useRespondToAppointment } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { motion, AnimatePresence } from "framer-motion";

const navItems = [
  { icon: LayoutDashboard, label: "Queue Dashboard", href: "/doctor/dashboard" },
  { icon: CalendarDays, label: "All Appointments", href: "/doctor/appointments" },
  { icon: Clock, label: "Availability", href: "/doctor/availability" },
  { icon: User, label: "Profile", href: "/doctor/profile" },
];

const statusColors: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-800",
  confirmed: "bg-teal-100 text-teal-800 border-teal-200 dark:bg-teal-900/30 dark:text-teal-300 dark:border-teal-800",
  rejected: "bg-red-100 text-red-800 border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:border-red-800",
  done: "bg-green-100 text-green-800 border-green-200 dark:bg-green-900/30 dark:text-green-300 dark:border-green-800",
  scheduled: "bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800",
  in_progress: "bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-800",
  cancelled: "bg-red-100 text-red-800 border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:border-red-800",
  no_show: "bg-slate-100 text-slate-800 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
  delayed: "bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-900/30 dark:text-orange-300 dark:border-orange-800",
};

export default function DoctorAppointments() {
  const [statusFilter, setStatusFilter] = useState<string>("pending");
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const { data: appointments, isLoading } = useGetAppointments({
    status: statusFilter === "all" ? undefined : statusFilter
  });

  const respondMutation = useRespondToAppointment();

  const handleResponse = (id: number, action: 'confirm' | 'reject') => {
    respondMutation.mutate(
      { appointmentId: id, data: { action } },
      {
        onSuccess: () => {
          toast({ title: `Appointment ${action === 'confirm' ? 'confirmed' : 'declined'} successfully.` });
          queryClient.invalidateQueries({ queryKey: getGetAppointmentsQueryKey() });
        },
        onError: () => {
          toast({ variant: "destructive", title: "Failed to update appointment." });
        }
      }
    );
  };

  return (
    <SidebarLayout items={navItems} basePath="doctor">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-display font-bold tracking-tight">All Appointments</h1>
            <p className="text-muted-foreground mt-2">View your appointment history and manage requests.</p>
          </div>
          <div className="w-full sm:w-48">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="pending">Pending Requests</SelectItem>
                <SelectItem value="confirmed">Confirmed</SelectItem>
                <SelectItem value="scheduled">Scheduled</SelectItem>
                <SelectItem value="in_progress">In Progress</SelectItem>
                <SelectItem value="done">Completed</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {isLoading ? (
          <div className="h-64 flex items-center justify-center text-muted-foreground border rounded-lg bg-card">
            <Loader2 className="h-8 w-8 animate-spin" />
          </div>
        ) : appointments && appointments.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <AnimatePresence mode="popLayout">
              {appointments.map((app, i) => (
                <motion.div
                  key={app.id}
                  layout
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ delay: i * 0.05, duration: 0.2 }}
                >
                  <Card className="h-full flex flex-col">
                    <CardHeader className="pb-2">
                      <div className="flex justify-between items-start mb-2">
                        <Badge variant="outline" className={statusColors[app.status] || statusColors.scheduled}>
                          {app.status.replace('_', ' ').toUpperCase()}
                        </Badge>
                        <div className="text-sm font-medium">#{app.tokenNumber}</div>
                      </div>
                      <CardTitle>{app.patientName}</CardTitle>
                    </CardHeader>
                    <CardContent className="flex-1">
                      <div className="text-sm text-muted-foreground flex items-center gap-2 mb-1">
                        <CalendarIcon className="h-4 w-4" /> {format(new Date(app.date), "MMM d, yyyy")}
                      </div>
                      <div className="text-sm text-muted-foreground flex items-center gap-2">
                        <Clock className="h-4 w-4" /> {app.timeSlot}
                      </div>
                    </CardContent>
                    
                    {app.status === 'pending' && (
                      <CardFooter className="pt-0 flex gap-2">
                        <Button 
                          variant="outline" 
                          className="flex-1 border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700 dark:border-red-900/30 dark:hover:bg-red-900/20"
                          onClick={() => handleResponse(app.id, 'reject')}
                          disabled={respondMutation.isPending}
                        >
                          <X className="mr-1 h-4 w-4" /> Decline
                        </Button>
                        <Button 
                          className="flex-1 bg-green-600 hover:bg-green-700 text-white"
                          onClick={() => handleResponse(app.id, 'confirm')}
                          disabled={respondMutation.isPending}
                        >
                          <Check className="mr-1 h-4 w-4" /> Confirm
                        </Button>
                      </CardFooter>
                    )}
                  </Card>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        ) : (
          <div className="text-center py-16 border rounded-lg bg-card text-muted-foreground">
            No {statusFilter !== 'all' ? statusFilter : ''} appointments found.
          </div>
        )}
      </div>
    </SidebarLayout>
  );
}
