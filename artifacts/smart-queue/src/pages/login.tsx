import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useLogin, getGetMeQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { HeartPulse, Loader2, User, Stethoscope, ShieldCheck } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";

const loginSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

const roles = [
  { id: "patient", label: "Patient", icon: User, color: "text-teal-500", bg: "bg-teal-500/10", border: "border-teal-500", shadow: "shadow-teal-500/20", hint: "patient@example.com" },
  { id: "doctor", label: "Doctor", icon: Stethoscope, color: "text-blue-500", bg: "bg-blue-500/10", border: "border-blue-500", shadow: "shadow-blue-500/20", hint: "doctor@example.com" },
  { id: "admin", label: "Admin", icon: ShieldCheck, color: "text-purple-500", bg: "bg-purple-500/10", border: "border-purple-500", shadow: "shadow-purple-500/20", hint: "admin@example.com" }
] as const;

export default function LoginPage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const loginMutation = useLogin();
  
  const [selectedRole, setSelectedRole] = useState<"patient" | "doctor" | "admin" | null>(null);

  const form = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = (values: z.infer<typeof loginSchema>) => {
    loginMutation.mutate(
      { data: values },
      {
        onSuccess: (res) => {
          queryClient.setQueryData(getGetMeQueryKey(), res.user);
          toast({ title: "Welcome back", description: "Successfully logged in." });
          setLocation(`/${res.user.role}/dashboard`);
        },
        onError: (err) => {
          toast({
            variant: "destructive",
            title: "Login failed",
            description: (err.data as { error?: string })?.error || err.message || "Please check your credentials and try again.",
          });
        },
      }
    );
  };

  const activeRoleConfig = roles.find(r => r.id === selectedRole);

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-background">
      <div className="flex-1 flex items-center justify-center p-8">
        <motion.div 
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className="w-full max-w-md space-y-8"
        >
          <div className="text-center">
            <Link href="/" className="inline-flex items-center gap-2 mb-8 hover:opacity-80 transition-opacity">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary">
                <HeartPulse className="h-6 w-6 text-primary-foreground" />
              </div>
              <span className="font-display text-2xl font-bold tracking-tight text-foreground">
                SmartQ
              </span>
            </Link>
            <h1 className="text-3xl font-bold tracking-tight">Welcome back</h1>
            <p className="text-muted-foreground mt-2">Choose your role to continue</p>
          </div>

          <div className="grid grid-cols-3 gap-4">
            {roles.map((role, i) => {
              const Icon = role.icon;
              const isSelected = selectedRole === role.id;
              return (
                <motion.button
                  key={role.id}
                  type="button"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.1, duration: 0.4 }}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setSelectedRole(role.id)}
                  className={cn(
                    "relative flex flex-col items-center justify-center p-4 rounded-xl border-2 transition-all duration-300",
                    isSelected 
                      ? `${role.border} ${role.bg} shadow-lg ${role.shadow} scale-[1.04]` 
                      : "border-border hover:border-muted-foreground/30 bg-card hover:bg-muted/50"
                  )}
                >
                  <Icon className={cn("h-8 w-8 mb-2", isSelected ? role.color : "text-muted-foreground")} />
                  <span className={cn("text-sm font-medium", isSelected ? role.color : "text-foreground")}>
                    {role.label}
                  </span>
                </motion.button>
              );
            })}
          </div>

          <AnimatePresence mode="wait">
            {selectedRole ? (
              <motion.div
                key="form"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.3 }}
                className="overflow-hidden"
              >
                <div className="text-center mb-6 text-sm font-medium">
                  Logging in as <span className={activeRoleConfig?.color}>{activeRoleConfig?.label}</span>
                </div>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                    <FormField
                      control={form.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Email</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder={activeRoleConfig?.hint || "you@example.com"} 
                              type="email" 
                              disabled={loginMutation.isPending} 
                              {...field} 
                            />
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
                          <div className="flex items-center justify-between">
                            <FormLabel>Password</FormLabel>
                          </div>
                          <FormControl>
                            <Input placeholder="••••••••" type="password" disabled={loginMutation.isPending} {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <Button type="submit" className="w-full h-12 text-base" disabled={loginMutation.isPending}>
                      {loginMutation.isPending ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : null}
                      Log in
                    </Button>
                  </form>
                </Form>
              </motion.div>
            ) : null}
          </AnimatePresence>

          <div className="text-center text-sm text-muted-foreground">
            Don't have an account?{" "}
            <Link href="/register" className="font-medium text-primary hover:underline">
              Register here
            </Link>
          </div>
        </motion.div>
      </div>
      <div className="hidden md:flex flex-1 bg-primary/5 border-l items-center justify-center p-12 relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-primary/10 via-transparent to-transparent" />
        <div className="relative z-10 max-w-lg text-center space-y-6">
          <h2 className="text-3xl font-display font-bold text-foreground">A calmer waiting experience.</h2>
          <p className="text-lg text-muted-foreground">
            Whether you're managing a busy clinic or waiting for your appointment, SmartQ brings clarity and control to your day.
          </p>
        </div>
      </div>
    </div>
  );
}
