import { SidebarLayout } from "@/layouts/sidebar-layout";
import { LayoutDashboard, CalendarDays, Search, Bell, User, CheckCheck, Inbox } from "lucide-react";
import { useGetNotifications, useMarkNotificationRead, useMarkAllNotificationsRead, getGetNotificationsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import { Button } from "@/components/ui/button";

const navItems = [
  { icon: LayoutDashboard, label: "Dashboard", href: "/patient/dashboard" },
  { icon: Search, label: "Book Appointment", href: "/patient/book" },
  { icon: CalendarDays, label: "My Appointments", href: "/patient/appointments" },
  { icon: Bell, label: "Notifications", href: "/patient/notifications" },
  { icon: User, label: "Profile", href: "/patient/profile" },
];

export default function PatientNotifications() {
  const queryClient = useQueryClient();
  const { data: notifications, isLoading } = useGetNotifications();
  
  const readMutation = useMarkNotificationRead();
  const readAllMutation = useMarkAllNotificationsRead();

  const handleMarkRead = (id: number) => {
    readMutation.mutate({ notificationId: id }, {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetNotificationsQueryKey() })
    });
  };

  const handleMarkAllRead = () => {
    readAllMutation.mutate(undefined, {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetNotificationsQueryKey() })
    });
  };

  const unreadCount = notifications?.filter(n => !n.isRead).length || 0;

  return (
    <SidebarLayout items={navItems} basePath="patient">
      <div className="space-y-6 max-w-3xl mx-auto">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-display font-bold tracking-tight">Notifications</h1>
            <p className="text-muted-foreground mt-1">Stay updated on your appointments and queue status.</p>
          </div>
          {unreadCount > 0 && (
            <Button variant="outline" size="sm" onClick={handleMarkAllRead} disabled={readAllMutation.isPending}>
              <CheckCheck className="mr-2 h-4 w-4" />
              Mark all as read
            </Button>
          )}
        </div>

        <div className="space-y-3">
          {isLoading ? (
            <div className="py-8 text-center text-muted-foreground">Loading notifications...</div>
          ) : notifications && notifications.length > 0 ? (
            notifications.map(notification => (
              <div 
                key={notification.id} 
                className={`p-4 rounded-xl border flex items-start gap-4 transition-colors ${
                  notification.isRead ? 'bg-card opacity-70' : 'bg-primary/5 border-primary/20 shadow-sm'
                }`}
              >
                <div className={`mt-1 h-2 w-2 rounded-full shrink-0 ${notification.isRead ? 'bg-transparent' : 'bg-primary animate-pulse'}`} />
                <div className="flex-1">
                  <p className={`text-sm ${notification.isRead ? 'text-muted-foreground' : 'font-medium text-foreground'}`}>
                    {notification.message}
                  </p>
                  <p className="text-xs text-muted-foreground mt-2">
                    {formatDistanceToNow(new Date(notification.createdAt), { addSuffix: true })}
                  </p>
                </div>
                {!notification.isRead && (
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="h-8 shrink-0 text-xs" 
                    onClick={() => handleMarkRead(notification.id)}
                    disabled={readMutation.isPending}
                  >
                    Mark read
                  </Button>
                )}
              </div>
            ))
          ) : (
            <div className="text-center py-24 border border-dashed rounded-xl">
              <div className="mx-auto w-12 h-12 bg-muted rounded-full flex items-center justify-center mb-4">
                <Inbox className="h-6 w-6 text-muted-foreground" />
              </div>
              <h3 className="font-medium">All caught up!</h3>
              <p className="text-sm text-muted-foreground mt-1">You have no new notifications.</p>
            </div>
          )}
        </div>
      </div>
    </SidebarLayout>
  );
}
