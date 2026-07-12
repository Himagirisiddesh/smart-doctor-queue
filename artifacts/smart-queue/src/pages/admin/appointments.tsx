import { useState } from "react";
import { SidebarLayout } from "@/layouts/sidebar-layout";
import { LayoutDashboard, Users, CalendarDays, Stethoscope } from "lucide-react";
import { useGetAdminAppointments } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { format } from "date-fns";

const navItems = [
  { icon: LayoutDashboard, label: "Analytics", href: "/admin/dashboard" },
  { icon: Stethoscope, label: "Doctors", href: "/admin/doctors" },
  { icon: CalendarDays, label: "Appointments", href: "/admin/appointments" },
  { icon: Users, label: "Users", href: "/admin/users" },
];

const statusColors: Record<string, string> = {
  scheduled: "bg-blue-100 text-blue-800",
  in_progress: "bg-amber-100 text-amber-800",
  done: "bg-green-100 text-green-800",
  cancelled: "bg-red-100 text-red-800",
  no_show: "bg-slate-100 text-slate-800",
  delayed: "bg-orange-100 text-orange-800",
};

export default function AdminAppointments() {
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const { data: appointments, isLoading } = useGetAdminAppointments({
    status: statusFilter === "all" ? undefined : statusFilter
  });

  return (
    <SidebarLayout items={navItems} basePath="admin">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-display font-bold tracking-tight">All Appointments</h1>
            <p className="text-muted-foreground mt-1">System-wide view of all appointments.</p>
          </div>
          <div className="w-full sm:w-48">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger>
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="scheduled">Scheduled</SelectItem>
                <SelectItem value="in_progress">In Progress</SelectItem>
                <SelectItem value="done">Completed</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
                <SelectItem value="no_show">No Show</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="py-12 text-center text-muted-foreground">Loading...</div>
            ) : (
              <div className="relative w-full overflow-auto">
                <table className="w-full caption-bottom text-sm">
                  <thead className="[&_tr]:border-b bg-muted/50">
                    <tr className="border-b transition-colors hover:bg-muted/50">
                      <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Patient</th>
                      <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Doctor</th>
                      <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Date & Time</th>
                      <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Token</th>
                      <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Status</th>
                    </tr>
                  </thead>
                  <tbody className="[&_tr:last-child]:border-0">
                    {appointments?.map(app => (
                      <tr key={app.id} className="border-b transition-colors hover:bg-muted/50">
                        <td className="p-4 align-middle font-medium">{app.patientName}</td>
                        <td className="p-4 align-middle">Dr. {app.doctorName}</td>
                        <td className="p-4 align-middle text-muted-foreground">
                          {format(new Date(app.date), "MMM d, yyyy")} <br/> {app.timeSlot}
                        </td>
                        <td className="p-4 align-middle">
                          <span className="font-mono text-primary">#{app.tokenNumber}</span>
                        </td>
                        <td className="p-4 align-middle">
                          <Badge variant="outline" className={`border-transparent ${statusColors[app.status]}`}>
                            {app.status.replace('_', ' ').toUpperCase()}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </SidebarLayout>
  );
}
