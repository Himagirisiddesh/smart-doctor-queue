import { SidebarLayout } from "@/layouts/sidebar-layout";
import { LayoutDashboard, Users, CalendarDays, Stethoscope } from "lucide-react";
import { useGetAdminUsers } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";

const navItems = [
  { icon: LayoutDashboard, label: "Analytics", href: "/admin/dashboard" },
  { icon: Stethoscope, label: "Doctors", href: "/admin/doctors" },
  { icon: CalendarDays, label: "Appointments", href: "/admin/appointments" },
  { icon: Users, label: "Users", href: "/admin/users" },
];

export default function AdminUsers() {
  const { data: users, isLoading } = useGetAdminUsers();

  return (
    <SidebarLayout items={navItems} basePath="admin">
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-display font-bold tracking-tight">System Users</h1>
          <p className="text-muted-foreground mt-1">All registered users in the platform.</p>
        </div>

        <Card>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="py-12 text-center text-muted-foreground">Loading...</div>
            ) : (
              <div className="relative w-full overflow-auto">
                <table className="w-full caption-bottom text-sm">
                  <thead className="[&_tr]:border-b bg-muted/50">
                    <tr className="border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted">
                      <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Name</th>
                      <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Email</th>
                      <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Role</th>
                      <th className="h-12 px-4 text-left align-middle font-medium text-muted-foreground">Joined</th>
                    </tr>
                  </thead>
                  <tbody className="[&_tr:last-child]:border-0">
                    {users?.map(user => (
                      <tr key={user.id} className="border-b transition-colors hover:bg-muted/50">
                        <td className="p-4 align-middle font-medium">{user.name}</td>
                        <td className="p-4 align-middle text-muted-foreground">{user.email}</td>
                        <td className="p-4 align-middle">
                          <Badge variant={user.role === 'admin' ? 'default' : user.role === 'doctor' ? 'secondary' : 'outline'}>
                            {user.role}
                          </Badge>
                        </td>
                        <td className="p-4 align-middle text-muted-foreground">
                          {format(new Date(user.createdAt), "MMM d, yyyy")}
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
