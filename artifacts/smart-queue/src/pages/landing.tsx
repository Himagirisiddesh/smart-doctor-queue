import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { useLogout, getGetMeQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowRight, Activity, Clock, ShieldCheck, HeartPulse } from "lucide-react";

export default function LandingPage() {
  const { user, isAuthenticated } = useAuth();
  const queryClient = useQueryClient();
  const logout = useLogout();
  const [, setLocation] = useLocation();

  const handleLogout = () => {
    logout.mutate(undefined, {
      onSuccess: () => {
        queryClient.setQueryData(getGetMeQueryKey(), null);
        setLocation("/");
      }
    });
  };

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto flex h-16 items-center justify-between px-4 md:px-6">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
              <HeartPulse className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="font-display text-xl font-bold tracking-tight text-foreground">
              SmartQ
            </span>
          </div>
          <nav className="hidden md:flex items-center gap-6">
            <a href="#features" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">Features</a>
            <a href="#how-it-works" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">How it works</a>
            <a href="#testimonials" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">Testimonials</a>
          </nav>
          <div className="flex items-center gap-4">
            {isAuthenticated && user ? (
              <div className="flex items-center gap-4">
                <Link href={`/${user.role}/dashboard`}>
                  <Button variant="outline" className="hidden sm:flex">Dashboard</Button>
                </Link>
                <Button onClick={handleLogout} variant="ghost">Logout</Button>
              </div>
            ) : (
              <>
                <Link href="/login">
                  <Button variant="ghost" className="hidden sm:flex">Log in</Button>
                </Link>
                <Link href="/register">
                  <Button>Get Started</Button>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden bg-background pt-24 pb-32 lg:pt-36 lg:pb-40">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-primary/10 via-background to-background pointer-events-none" />
          <div className="container mx-auto px-4 md:px-6 text-center relative z-10">
            <div className="mx-auto max-w-3xl space-y-8">
              <h1 className="text-5xl md:text-6xl lg:text-7xl font-bold tracking-tighter text-foreground leading-[1.1]">
                The waiting room, <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-teal-500">reimagined.</span>
              </h1>
              <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
                Transform the anxiety of the hospital corridor into a clear, controlled experience. 
                Live queue tracking, precise estimations, and seamless booking for modern clinics.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
                <Link href={isAuthenticated ? `/${user?.role}/dashboard` : "/register"}>
                  <Button size="lg" className="h-14 px-8 text-base w-full sm:w-auto">
                    {isAuthenticated ? "Go to Dashboard" : "Start your journey"}
                    <ArrowRight className="ml-2 h-5 w-5" />
                  </Button>
                </Link>
                {!isAuthenticated && (
                  <Link href="/login">
                    <Button size="lg" variant="outline" className="h-14 px-8 text-base w-full sm:w-auto">
                      Log in to existing account
                    </Button>
                  </Link>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section id="features" className="py-24 bg-muted/30">
          <div className="container mx-auto px-4 md:px-6">
            <div className="text-center mb-16">
              <h2 className="text-3xl md:text-4xl font-bold mb-4">Precision in every detail</h2>
              <p className="text-muted-foreground max-w-2xl mx-auto text-lg">Designed for the clinical environment, optimizing the flow of care.</p>
            </div>
            <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
              <div className="bg-card p-8 rounded-2xl border shadow-sm hover:shadow-md transition-shadow">
                <div className="h-12 w-12 bg-primary/10 rounded-xl flex items-center justify-center mb-6 text-primary">
                  <Activity className="h-6 w-6" />
                </div>
                <h3 className="text-xl font-bold mb-3">Live Tracking</h3>
                <p className="text-muted-foreground leading-relaxed">
                  Real-time token updates and precise wait estimations. Patients know exactly when they'll be seen.
                </p>
              </div>
              <div className="bg-card p-8 rounded-2xl border shadow-sm hover:shadow-md transition-shadow">
                <div className="h-12 w-12 bg-primary/10 rounded-xl flex items-center justify-center mb-6 text-primary">
                  <Clock className="h-6 w-6" />
                </div>
                <h3 className="text-xl font-bold mb-3">Smart Scheduling</h3>
                <p className="text-muted-foreground leading-relaxed">
                  Dynamic time slots that adapt to doctor availability and average consultation lengths.
                </p>
              </div>
              <div className="bg-card p-8 rounded-2xl border shadow-sm hover:shadow-md transition-shadow">
                <div className="h-12 w-12 bg-primary/10 rounded-xl flex items-center justify-center mb-6 text-primary">
                  <ShieldCheck className="h-6 w-6" />
                </div>
                <h3 className="text-xl font-bold mb-3">Clinical Control</h3>
                <p className="text-muted-foreground leading-relaxed">
                  Doctors manage their queue effortlessly with one-tap status updates and delay broadcasting.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t py-12 bg-background">
        <div className="container mx-auto px-4 md:px-6 text-center text-muted-foreground">
          <div className="flex justify-center items-center gap-2 mb-4">
            <HeartPulse className="h-5 w-5 text-primary" />
            <span className="font-display text-lg font-bold text-foreground">SmartQ</span>
          </div>
          <p className="text-sm">© {new Date().getFullYear()} Smart Doctor Queue. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
