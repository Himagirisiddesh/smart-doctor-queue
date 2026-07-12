import { useState, useEffect } from "react";
import { SidebarLayout } from "@/layouts/sidebar-layout";
import { LayoutDashboard, CalendarDays, Clock, User, Save, Loader2, Plus, Trash2 } from "lucide-react";
import { useGetDoctorAvailability, useSetDoctorAvailability, getGetDoctorAvailabilityQueryKey } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";

const navItems = [
  { icon: LayoutDashboard, label: "Queue Dashboard", href: "/doctor/dashboard" },
  { icon: CalendarDays, label: "All Appointments", href: "/doctor/appointments" },
  { icon: Clock, label: "Availability", href: "/doctor/availability" },
  { icon: User, label: "Profile", href: "/doctor/profile" },
];

const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

type TimeRange = { startTime: string; endTime: string };
type SlotState = { active: boolean; ranges: TimeRange[] };

export default function DoctorAvailability() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const doctorId = user?.id || 0; 

  const { data: availability, isLoading } = useGetDoctorAvailability(doctorId, {
    query: { enabled: !!doctorId, queryKey: getGetDoctorAvailabilityQueryKey(doctorId) }
  });

  const setMutation = useSetDoctorAvailability();

  const [slots, setSlots] = useState<Record<number, SlotState>>(
    days.reduce((acc, _, i) => ({ ...acc, [i]: { active: false, ranges: [{ startTime: "09:00", endTime: "17:00" }] } }), {})
  );

  useEffect(() => {
    if (availability) {
      const newSlots = days.reduce((acc, _, i) => ({ ...acc, [i]: { active: false, ranges: [] } }), {} as Record<number, SlotState>);
      
      availability.forEach(a => {
        newSlots[a.dayOfWeek].active = true;
        newSlots[a.dayOfWeek].ranges.push({
          startTime: a.startTime.substring(0, 5),
          endTime: a.endTime.substring(0, 5)
        });
      });

      // Provide a default empty range for inactive days
      Object.keys(newSlots).forEach(key => {
        const k = parseInt(key);
        if (newSlots[k].ranges.length === 0) {
          newSlots[k].ranges.push({ startTime: "09:00", endTime: "17:00" });
        } else {
          // Sort ranges by start time
          newSlots[k].ranges.sort((a, b) => a.startTime.localeCompare(b.startTime));
        }
      });

      setSlots(newSlots);
    }
  }, [availability]);

  const handleSave = () => {
    const formattedSlots: { dayOfWeek: number; startTime: string; endTime: string }[] = [];
    
    Object.entries(slots).forEach(([dayStr, state]) => {
      if (state.active) {
        state.ranges.forEach(range => {
          if (range.startTime && range.endTime) {
            formattedSlots.push({
              dayOfWeek: parseInt(dayStr),
              startTime: range.startTime.length === 5 ? `${range.startTime}:00` : range.startTime,
              endTime: range.endTime.length === 5 ? `${range.endTime}:00` : range.endTime
            });
          }
        });
      }
    });

    setMutation.mutate({ doctorId, data: { slots: formattedSlots } }, {
      onSuccess: () => {
        toast({ title: "Availability updated successfully" });
        queryClient.invalidateQueries({ queryKey: getGetDoctorAvailabilityQueryKey(doctorId) });
      },
      onError: (err) => {
        toast({ variant: "destructive", title: "Failed to update availability", description: err.message });
      }
    });
  };

  const addRange = (dayIndex: number) => {
    setSlots(s => {
      const dayState = { ...s[dayIndex] };
      const lastRange = dayState.ranges[dayState.ranges.length - 1];
      // Try to create a sensible default for the new range
      let newStart = "13:00";
      let newEnd = "17:00";
      if (lastRange) {
        // e.g., if last range ends at 12:00, start next at 13:00
        const endHour = parseInt(lastRange.endTime.split(":")[0]);
        if (!isNaN(endHour) && endHour < 23) {
          newStart = `${(endHour + 1).toString().padStart(2, "0")}:00`;
          newEnd = `${Math.min(endHour + 5, 23).toString().padStart(2, "0")}:00`;
        }
      }
      dayState.ranges = [...dayState.ranges, { startTime: newStart, endTime: newEnd }];
      return { ...s, [dayIndex]: dayState };
    });
  };

  const updateRange = (dayIndex: number, rangeIndex: number, field: "startTime" | "endTime", value: string) => {
    setSlots(s => {
      const dayState = { ...s[dayIndex] };
      dayState.ranges = [...dayState.ranges];
      dayState.ranges[rangeIndex] = { ...dayState.ranges[rangeIndex], [field]: value };
      return { ...s, [dayIndex]: dayState };
    });
  };

  const removeRange = (dayIndex: number, rangeIndex: number) => {
    setSlots(s => {
      const dayState = { ...s[dayIndex] };
      dayState.ranges = dayState.ranges.filter((_, i) => i !== rangeIndex);
      return { ...s, [dayIndex]: dayState };
    });
  };

  const toggleDay = (dayIndex: number, active: boolean) => {
    setSlots(s => ({ ...s, [dayIndex]: { ...s[dayIndex], active } }));
  };

  if (isLoading) {
    return (
      <SidebarLayout items={navItems} basePath="doctor">
        <div className="h-[60vh] flex items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </SidebarLayout>
    );
  }

  return (
    <SidebarLayout items={navItems} basePath="doctor">
      <div className="space-y-6 max-w-3xl mx-auto">
        <div>
          <h1 className="text-3xl font-display font-bold tracking-tight">Weekly Schedule</h1>
          <p className="text-muted-foreground mt-1">Set your regular working hours and breaks.</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Working Hours</CardTitle>
            <CardDescription>Select the days you work and add multiple time ranges to account for breaks.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {days.map((day, i) => (
              <div key={i} className={`flex flex-col sm:flex-row sm:items-start gap-4 p-4 rounded-lg border transition-colors ${slots[i]?.active ? 'bg-card' : 'bg-muted/30'}`}>
                <div className="flex items-center sm:pt-2">
                  <label className="flex items-center gap-3 w-32 cursor-pointer">
                    <input 
                      type="checkbox" 
                      className="h-4 w-4 rounded border-primary text-primary focus:ring-primary"
                      checked={slots[i]?.active || false}
                      onChange={(e) => toggleDay(i, e.target.checked)}
                    />
                    <span className={`font-medium ${slots[i]?.active ? 'text-foreground' : 'text-muted-foreground'}`}>{day}</span>
                  </label>
                </div>
                
                <div className="flex-1 flex flex-col gap-2">
                  {slots[i]?.active ? (
                    <AnimatePresence>
                      {slots[i].ranges.map((range, rangeIndex) => (
                        <motion.div 
                          key={rangeIndex}
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.2 }}
                          className="flex items-center gap-2 overflow-hidden"
                        >
                          <Input 
                            type="time" 
                            value={range.startTime} 
                            onChange={(e) => updateRange(i, rangeIndex, "startTime", e.target.value)}
                            className="w-32 h-9"
                          />
                          <span className="text-muted-foreground text-sm">to</span>
                          <Input 
                            type="time" 
                            value={range.endTime} 
                            onChange={(e) => updateRange(i, rangeIndex, "endTime", e.target.value)}
                            className="w-32 h-9"
                          />
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-9 w-9 text-muted-foreground hover:text-destructive"
                            onClick={() => removeRange(i, rangeIndex)}
                            disabled={slots[i].ranges.length <= 1}
                            title="Remove time block"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </motion.div>
                      ))}
                      <motion.div layout>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-primary hover:text-primary hover:bg-primary/10 mt-1 h-8"
                          onClick={() => addRange(i)}
                        >
                          <Plus className="h-4 w-4 mr-1" /> Add break
                        </Button>
                      </motion.div>
                    </AnimatePresence>
                  ) : (
                    <div className="text-sm text-muted-foreground sm:pt-2">Not available</div>
                  )}
                </div>
              </div>
            ))}

            <div className="pt-6 border-t mt-6 flex justify-end">
              <Button onClick={handleSave} disabled={setMutation.isPending}>
                {setMutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                Save Schedule
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </SidebarLayout>
  );
}
