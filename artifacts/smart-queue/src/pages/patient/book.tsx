import { useState } from "react";
import { useLocation } from "wouter";
import { SidebarLayout } from "@/layouts/sidebar-layout";
import { LayoutDashboard, CalendarDays, Search, Bell, User, Star, Clock } from "lucide-react";
import { 
  useGetDoctors, 
  useGetDoctorTimeSlots, 
  getGetDoctorTimeSlotsQueryKey,
  useCreateAppointment,
  getGetAppointmentsQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Calendar } from "@/components/ui/calendar";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const navItems = [
  { icon: LayoutDashboard, label: "Dashboard", href: "/patient/dashboard" },
  { icon: Search, label: "Book Appointment", href: "/patient/book" },
  { icon: CalendarDays, label: "My Appointments", href: "/patient/appointments" },
  { icon: Bell, label: "Notifications", href: "/patient/notifications" },
  { icon: User, label: "Profile", href: "/patient/profile" },
];

export default function PatientBook() {
  const [search, setSearch] = useState("");
  const [selectedDoctorId, setSelectedDoctorId] = useState<number | null>(null);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  const [selectedTimeSlot, setSelectedTimeSlot] = useState<string | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();

  const { data: doctors, isLoading: isLoadingDoctors } = useGetDoctors({ search });
  
  const formattedDate = selectedDate ? format(selectedDate, "yyyy-MM-dd") : undefined;
  
  const { data: timeSlots, isLoading: isLoadingSlots } = useGetDoctorTimeSlots(
    selectedDoctorId || 0,
    formattedDate || "",
    { query: { enabled: !!selectedDoctorId && !!formattedDate, queryKey: getGetDoctorTimeSlotsQueryKey(selectedDoctorId || 0, formattedDate || "") } }
  );

  const createMutation = useCreateAppointment();

  const handleBook = () => {
    if (!selectedDoctorId || !formattedDate || !selectedTimeSlot) return;

    createMutation.mutate({
      data: {
        doctorId: selectedDoctorId,
        date: formattedDate,
        timeSlot: selectedTimeSlot
      }
    }, {
      onSuccess: () => {
        toast({ title: "Appointment Booked Successfully!" });
        queryClient.invalidateQueries({ queryKey: getGetAppointmentsQueryKey() });
        setIsDialogOpen(false);
        setLocation("/patient/appointments");
      },
      onError: (err) => {
        toast({ variant: "destructive", title: "Failed to book", description: "This slot might no longer be available." });
      }
    });
  };

  const selectedDoctor = doctors?.find(d => d.id === selectedDoctorId);

  return (
    <SidebarLayout items={navItems} basePath="patient">
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-display font-bold tracking-tight">Find a Doctor</h1>
          <p className="text-muted-foreground mt-2">Search and book your next appointment.</p>
        </div>

        <div className="flex gap-4 mb-8">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <Input 
              placeholder="Search by name or specialization..." 
              className="pl-10 h-12"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {isLoadingDoctors ? (
            <div className="col-span-full py-12 text-center text-muted-foreground">Loading doctors...</div>
          ) : doctors && doctors.length > 0 ? (
            doctors.map(doctor => (
              <Card key={doctor.id} className="flex flex-col">
                <CardHeader className="flex flex-row gap-4 items-start pb-2">
                  <Avatar className="h-14 w-14 border">
                    <AvatarImage src={doctor.photoUrl || undefined} />
                    <AvatarFallback>{doctor.name.substring(0, 2).toUpperCase()}</AvatarFallback>
                  </Avatar>
                  <div>
                    <CardTitle className="text-lg">Dr. {doctor.name}</CardTitle>
                    <CardDescription>{doctor.specialization}</CardDescription>
                  </div>
                </CardHeader>
                <CardContent className="flex-1">
                  <div className="flex items-center gap-4 text-sm mt-2">
                    <div className="flex items-center text-amber-500">
                      <Star className="h-4 w-4 fill-current mr-1" />
                      <span className="font-medium text-foreground">{doctor.rating.toFixed(1)}</span>
                      <span className="text-muted-foreground ml-1">({doctor.reviewCount})</span>
                    </div>
                    <div className="flex items-center text-muted-foreground">
                      <Clock className="h-4 w-4 mr-1" />
                      {doctor.avgConsultationTime} min avg
                    </div>
                  </div>
                  {doctor.isAvailableToday ? (
                    <Badge variant="outline" className="mt-4 bg-green-50 text-green-700 border-green-200">Available Today</Badge>
                  ) : (
                    <Badge variant="outline" className="mt-4">Next available soon</Badge>
                  )}
                </CardContent>
                <CardFooter>
                  <Button 
                    className="w-full" 
                    onClick={() => {
                      setSelectedDoctorId(doctor.id);
                      setSelectedTimeSlot(null);
                      setIsDialogOpen(true);
                    }}
                  >
                    Select & Book
                  </Button>
                </CardFooter>
              </Card>
            ))
          ) : (
            <div className="col-span-full py-12 text-center text-muted-foreground">No doctors found matching your search.</div>
          )}
        </div>
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-3xl flex flex-col md:flex-row gap-0 p-0 overflow-hidden">
          <div className="p-6 bg-muted/30 md:w-1/3 border-r">
            <DialogHeader className="text-left mb-6">
              <DialogTitle>Book Appointment</DialogTitle>
              <DialogDescription>Select a date and time slot.</DialogDescription>
            </DialogHeader>
            
            {selectedDoctor && (
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <Avatar className="h-10 w-10">
                    <AvatarImage src={selectedDoctor.photoUrl || undefined} />
                    <AvatarFallback>{selectedDoctor.name.substring(0, 2).toUpperCase()}</AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-medium text-sm">Dr. {selectedDoctor.name}</p>
                    <p className="text-xs text-muted-foreground">{selectedDoctor.specialization}</p>
                  </div>
                </div>
              </div>
            )}

            <div className="mt-8 bg-card border rounded-lg p-2 flex justify-center">
              <Calendar
                mode="single"
                selected={selectedDate}
                onSelect={setSelectedDate}
                disabled={(date) => date < new Date(new Date().setHours(0,0,0,0))}
                className="pointer-events-auto"
              />
            </div>
          </div>
          
          <div className="p-6 md:w-2/3 flex flex-col">
            <h3 className="font-medium mb-4">Available time slots</h3>
            <div className="flex-1 overflow-y-auto pr-2">
              {isLoadingSlots ? (
                <div className="py-8 text-center text-sm text-muted-foreground">Loading slots...</div>
              ) : timeSlots && timeSlots.length > 0 ? (
                <div className="grid grid-cols-3 gap-2">
                  {timeSlots.map(slot => (
                    <Button
                      key={slot}
                      variant={selectedTimeSlot === slot ? "default" : "outline"}
                      className="font-mono text-sm h-10"
                      onClick={() => setSelectedTimeSlot(slot)}
                    >
                      {slot}
                    </Button>
                  ))}
                </div>
              ) : (
                <div className="py-12 text-center text-muted-foreground border border-dashed rounded-lg">
                  No slots available on this date.
                </div>
              )}
            </div>
            
            <DialogFooter className="mt-6 pt-4 border-t border-border/50">
              <Button variant="outline" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
              <Button 
                onClick={handleBook} 
                disabled={!selectedTimeSlot || createMutation.isPending}
              >
                {createMutation.isPending ? "Booking..." : "Confirm Booking"}
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>
    </SidebarLayout>
  );
}
