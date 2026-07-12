import { SidebarLayout } from "@/layouts/sidebar-layout";
import { LayoutDashboard, Users, CalendarDays, Stethoscope, Trash2, Plus, Star, Clock, Loader2 } from "lucide-react";
import { useGetDoctors, useDeleteDoctor, useAdminCreateDoctor, getGetDoctorsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useState } from "react";
import { motion } from "framer-motion";

const navItems = [
  { icon: LayoutDashboard, label: "Analytics", href: "/admin/dashboard" },
  { icon: Stethoscope, label: "Doctors", href: "/admin/doctors" },
  { icon: CalendarDays, label: "Appointments", href: "/admin/appointments" },
  { icon: Users, label: "Users", href: "/admin/users" },
];

const doctorSchema = z.object({
  name: z.string().min(2, "Name is required"),
  email: z.string().email("Invalid email"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  specialization: z.string().min(2, "Specialization is required"),
  bio: z.string().optional(),
  avgConsultationTime: z.coerce.number().min(5, "Minimum 5 minutes"),
  phone: z.string().optional(),
});

type DoctorFormValues = z.infer<typeof doctorSchema>;

export default function AdminDoctors() {
  const { data: doctors, isLoading } = useGetDoctors();
  const deleteMutation = useDeleteDoctor();
  const createMutation = useAdminCreateDoctor();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);

  const form = useForm<DoctorFormValues>({
    resolver: zodResolver(doctorSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      specialization: "",
      bio: "",
      avgConsultationTime: 15,
      phone: "",
    },
  });

  const handleDelete = (id: number) => {
    if (confirm("Are you sure you want to remove this doctor?")) {
      deleteMutation.mutate({ doctorId: id }, {
        onSuccess: () => {
          toast({ title: "Doctor removed" });
          queryClient.invalidateQueries({ queryKey: getGetDoctorsQueryKey() });
        },
        onError: () => {
          toast({ variant: "destructive", title: "Failed to remove doctor" });
        }
      });
    }
  };

  const onSubmit = (values: DoctorFormValues) => {
    createMutation.mutate({ data: values }, {
      onSuccess: () => {
        toast({ title: "Doctor added successfully" });
        queryClient.invalidateQueries({ queryKey: getGetDoctorsQueryKey() });
        setOpen(false);
        form.reset();
      },
      onError: (err) => {
        toast({ variant: "destructive", title: "Failed to add doctor", description: err.message });
      }
    });
  };

  return (
    <SidebarLayout items={navItems} basePath="admin">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-display font-bold tracking-tight">Manage Doctors</h1>
            <p className="text-muted-foreground mt-1">View and manage all registered doctors.</p>
          </div>
          
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" /> Add Doctor
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
              <DialogHeader>
                <DialogTitle>Add New Doctor</DialogTitle>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="name"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Full Name</FormLabel>
                          <FormControl>
                            <Input placeholder="John Doe" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="specialization"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Specialization</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="General Practitioner">General Practitioner</SelectItem>
                              <SelectItem value="Cardiologist">Cardiologist</SelectItem>
                              <SelectItem value="Dermatologist">Dermatologist</SelectItem>
                              <SelectItem value="Pediatrician">Pediatrician</SelectItem>
                              <SelectItem value="Orthopedist">Orthopedist</SelectItem>
                              <SelectItem value="Neurologist">Neurologist</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Email</FormLabel>
                          <FormControl>
                            <Input type="email" placeholder="doctor@example.com" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="password"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Temporary Password</FormLabel>
                          <FormControl>
                            <Input type="password" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="phone"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Phone Number</FormLabel>
                          <FormControl>
                            <Input placeholder="+1..." {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="avgConsultationTime"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Avg Time (mins)</FormLabel>
                          <FormControl>
                            <Input type="number" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <FormField
                    control={form.control}
                    name="bio"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Bio</FormLabel>
                        <FormControl>
                          <Textarea placeholder="Brief background..." className="resize-none h-20" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <DialogFooter className="pt-4">
                    <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                    <Button type="submit" disabled={createMutation.isPending}>
                      {createMutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                      Create Doctor
                    </Button>
                  </DialogFooter>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>

        {isLoading ? (
          <div className="h-64 flex items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {doctors?.map((doc, i) => (
              <motion.div
                key={doc.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05, duration: 0.3 }}
              >
                <Card className="overflow-hidden group hover:shadow-md transition-all">
                  <div className="h-24 bg-gradient-to-r from-blue-500/20 to-purple-500/20 w-full relative">
                    <div className="absolute top-4 right-4">
                      <Button 
                        variant="destructive" 
                        size="icon" 
                        className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity" 
                        onClick={() => handleDelete(doc.id)} 
                        disabled={deleteMutation.isPending}
                        title="Remove doctor"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  <CardContent className="px-6 pb-6 pt-0">
                    <div className="flex min-w-0 items-start gap-4 -mt-10">
                      <Avatar className="h-20 w-20 shrink-0 border-4 border-card bg-muted shadow-sm">
                        <AvatarImage src={doc.photoUrl || undefined} />
                        <AvatarFallback className="text-xl font-bold">{doc.name.substring(0,2).toUpperCase()}</AvatarFallback>
                      </Avatar>

                      <div className="min-w-0 flex-1 pt-12">
                        <h3 className="truncate text-lg font-bold leading-tight">Dr. {doc.name}</h3>
                        <Badge variant="secondary" className="mt-2 max-w-full truncate font-normal bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300">
                          {doc.specialization}
                        </Badge>
                      </div>
                    </div>

                    <div className="mt-6 flex flex-wrap items-center gap-4 text-sm">
                      <div className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-500 rounded-full font-medium">
                        <Star className="h-4 w-4 fill-amber-500 stroke-amber-500" />
                        <span>{doc.rating.toFixed(1)}</span>
                        <span className="text-amber-700/60 dark:text-amber-500/60">({doc.reviewCount})</span>
                      </div>
                      <div className="flex items-center gap-1.5 px-3 py-1.5 bg-muted rounded-full font-medium text-muted-foreground">
                        <Clock className="h-4 w-4" />
                        <span>{doc.avgConsultationTime}m</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </SidebarLayout>
  );
}
