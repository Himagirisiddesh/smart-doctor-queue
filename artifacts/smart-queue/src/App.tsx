import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Route, Switch, Router as WouterRouter } from 'wouter';
import { ProtectedRoute } from '@/components/protected-route';

// Pages
import NotFound from '@/pages/not-found';
import LandingPage from '@/pages/landing';
import LoginPage from '@/pages/login';
import RegisterPage from '@/pages/register';

// Patient Pages
import PatientDashboard from '@/pages/patient/dashboard';
import PatientAppointments from '@/pages/patient/appointments';
import PatientBook from '@/pages/patient/book';
import PatientQueue from '@/pages/patient/queue';
import PatientNotifications from '@/pages/patient/notifications';
import PatientProfile from '@/pages/patient/profile';

// Doctor Pages
import DoctorDashboard from '@/pages/doctor/dashboard';
import DoctorAppointments from '@/pages/doctor/appointments';
import DoctorAvailability from '@/pages/doctor/availability';
import DoctorProfile from '@/pages/doctor/profile';

// Admin Pages
import AdminDashboard from '@/pages/admin/dashboard';
import AdminDoctors from '@/pages/admin/doctors';
import AdminAppointments from '@/pages/admin/appointments';
import AdminUsers from '@/pages/admin/users';

// Public Doctor Page
import PublicDoctorProfile from '@/pages/doctors/profile';

const queryClient = new QueryClient();

function Router() {
  return (
    <Switch>
      <Route path="/" component={LandingPage} />
      <Route path="/login" component={LoginPage} />
      <Route path="/register" component={RegisterPage} />
      
      <Route path="/doctors/:doctorId" component={PublicDoctorProfile} />

      {/* Patient Routes */}
      <Route path="/patient/dashboard">
        <ProtectedRoute allowedRoles={["patient"]}><PatientDashboard /></ProtectedRoute>
      </Route>
      <Route path="/patient/appointments">
        <ProtectedRoute allowedRoles={["patient"]}><PatientAppointments /></ProtectedRoute>
      </Route>
      <Route path="/patient/book">
        <ProtectedRoute allowedRoles={["patient"]}><PatientBook /></ProtectedRoute>
      </Route>
      <Route path="/patient/queue/:doctorId">
        <ProtectedRoute allowedRoles={["patient"]}><PatientQueue /></ProtectedRoute>
      </Route>
      <Route path="/patient/notifications">
        <ProtectedRoute allowedRoles={["patient"]}><PatientNotifications /></ProtectedRoute>
      </Route>
      <Route path="/patient/profile">
        <ProtectedRoute allowedRoles={["patient"]}><PatientProfile /></ProtectedRoute>
      </Route>

      {/* Doctor Routes */}
      <Route path="/doctor/dashboard">
        <ProtectedRoute allowedRoles={["doctor"]}><DoctorDashboard /></ProtectedRoute>
      </Route>
      <Route path="/doctor/appointments">
        <ProtectedRoute allowedRoles={["doctor"]}><DoctorAppointments /></ProtectedRoute>
      </Route>
      <Route path="/doctor/availability">
        <ProtectedRoute allowedRoles={["doctor"]}><DoctorAvailability /></ProtectedRoute>
      </Route>
      <Route path="/doctor/profile">
        <ProtectedRoute allowedRoles={["doctor"]}><DoctorProfile /></ProtectedRoute>
      </Route>

      {/* Admin Routes */}
      <Route path="/admin/dashboard">
        <ProtectedRoute allowedRoles={["admin"]}><AdminDashboard /></ProtectedRoute>
      </Route>
      <Route path="/admin/doctors">
        <ProtectedRoute allowedRoles={["admin"]}><AdminDoctors /></ProtectedRoute>
      </Route>
      <Route path="/admin/appointments">
        <ProtectedRoute allowedRoles={["admin"]}><AdminAppointments /></ProtectedRoute>
      </Route>
      <Route path="/admin/users">
        <ProtectedRoute allowedRoles={["admin"]}><AdminUsers /></ProtectedRoute>
      </Route>

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
