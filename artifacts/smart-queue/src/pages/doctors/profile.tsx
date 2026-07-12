import { useParams, Link } from "wouter";
import { useGetDoctor, getGetDoctorQueryKey } from "@workspace/api-client-react";
import { HeartPulse, Star, Clock, Calendar as CalendarIcon, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/hooks/use-auth";

export default function PublicDoctorProfile() {
  const { doctorId } = useParams();
  const id = Number(doctorId);
  const { data: doctor, isLoading } = useGetDoctor(id, { query: { enabled: !!id, queryKey: getGetDoctorQueryKey(id) } });
  const { isAuthenticated, user } = useAuth();

  if (isLoading) return <div className="min-h-screen flex items-center justify-center"><div className="animate-spin h-8 w-8 border-b-2 border-primary rounded-full"></div></div>;
  if (!doctor) return <div className="min-h-screen flex items-center justify-center text-muted-foreground">Doctor not found</div>;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto flex h-16 items-center px-4">
          <Link href="/" className="flex items-center gap-2 mr-6 hover:opacity-80 transition-opacity">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
              <HeartPulse className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="font-display text-xl font-bold tracking-tight">SmartQ</span>
          </Link>
          <div className="flex-1" />
          {isAuthenticated && user ? (
            <Link href={`/${user.role}/dashboard`}>
              <Button variant="outline">Back to Dashboard</Button>
            </Link>
          ) : (
            <Link href="/login"><Button variant="outline">Log in</Button></Link>
          )}
        </div>
      </header>

      <main className="flex-1 container mx-auto px-4 py-12 max-w-4xl">
        <Link href={isAuthenticated && user?.role === 'patient' ? "/patient/book" : "/"} className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-8">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to search
        </Link>

        <div className="grid md:grid-cols-3 gap-8">
          <div className="md:col-span-1 space-y-6">
            <Card>
              <CardContent className="p-6 text-center">
                <Avatar className="h-32 w-32 mx-auto border-4 border-background shadow-xl mb-4">
                  <AvatarImage src={doctor.photoUrl || undefined} />
                  <AvatarFallback className="text-4xl">{doctor.name.substring(0, 2).toUpperCase()}</AvatarFallback>
                </Avatar>
                <h1 className="text-2xl font-bold">Dr. {doctor.name}</h1>
                <p className="text-muted-foreground">{doctor.specialization}</p>
                
                <div className="flex justify-center items-center mt-4 gap-4 text-sm">
                  <div className="flex flex-col items-center">
                    <div className="flex items-center text-amber-500 font-bold text-lg">
                      <Star className="h-5 w-5 fill-current mr-1" />
                      {doctor.rating.toFixed(1)}
                    </div>
                    <span className="text-muted-foreground">{doctor.reviewCount} Reviews</span>
                  </div>
                </div>

                <div className="mt-6 pt-6 border-t">
                  <Link href={isAuthenticated && user?.role === 'patient' ? "/patient/book" : "/login"}>
                    <Button className="w-full h-12" size="lg">Book Appointment</Button>
                  </Link>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium uppercase tracking-wider text-muted-foreground">Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 text-sm">
                <div className="flex items-start gap-3 text-muted-foreground">
                  <Clock className="h-5 w-5 shrink-0 text-foreground" />
                  <div>
                    <span className="font-medium text-foreground block">Consultation Time</span>
                    Avg. {doctor.avgConsultationTime} minutes
                  </div>
                </div>
                <div className="flex items-start gap-3 text-muted-foreground">
                  <CalendarIcon className="h-5 w-5 shrink-0 text-foreground" />
                  <div>
                    <span className="font-medium text-foreground block">Availability</span>
                    {doctor.isAvailableToday ? <span className="text-green-600">Available Today</span> : <span>Next available soon</span>}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="md:col-span-2 space-y-8">
            <section>
              <h2 className="text-2xl font-bold mb-4">About Dr. {doctor.name}</h2>
              <div className="prose prose-slate dark:prose-invert">
                <p className="text-lg leading-relaxed text-muted-foreground">
                  {doctor.bio || `Dr. ${doctor.name} is a dedicated ${doctor.specialization} committed to providing exceptional care. With extensive experience in the field, Dr. ${doctor.name} takes a patient-centered approach to diagnosis and treatment.`}
                </p>
              </div>
            </section>

            <section>
              <h2 className="text-2xl font-bold mb-4">Current Queue Status</h2>
              <Card className="bg-primary/5 border-primary/20">
                <CardContent className="p-6">
                  <div className="flex flex-col md:flex-row items-center gap-6 justify-between text-center md:text-left">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground uppercase tracking-widest mb-1">Total Waiting</p>
                      <div className="text-4xl font-mono font-bold">{doctor.currentQueueLength} <span className="text-xl font-sans font-normal text-muted-foreground">patients</span></div>
                    </div>
                    {doctor.delayMinutes > 0 && (
                      <Badge variant="destructive" className="px-4 py-2 text-sm">
                        Running {doctor.delayMinutes}m late
                      </Badge>
                    )}
                  </div>
                </CardContent>
              </Card>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
