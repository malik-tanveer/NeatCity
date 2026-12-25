import { useEffect, useState } from 'react';
import { Link, Navigate, Route, Routes, useNavigate, useParams } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from './auth/AuthProvider';
import { AppShell } from './components/AppShell';
import { LoadingState, Toast } from './components/ui';
import { ROLE_DASHBOARD_PATH, ROLE_TO_SLUG, type ApiRole } from './lib/domain';

// Public Website Pages
import { HomePage } from './pages/public/HomePage';
import { AboutPage } from './pages/public/AboutPage';
import { HierarchyPage } from './pages/public/HierarchyPage';
import { HowItWorksPage } from './pages/public/HowItWorksPage';
import { DistrictsPage } from './pages/public/DistrictsPage';
import { FeaturesPage } from './pages/public/FeaturesPage';
import { TeamPage } from './pages/public/TeamPage';
import { HelpPage } from './pages/public/HelpPage';
import { PrivacyPage, TermsPage } from './pages/public/LegalPages';
import { ContactPage } from './pages/public/ContactPage';
import { AcceptInvitePage, ForgotPasswordPage, LoginPage, RegisterPage } from './pages/public/AuthPages';

// Private /app Role Dashboards & Views
import { AdminDashboard } from './pages/app/AdminDashboard';
import { TeamLeaderDashboard } from './pages/app/TeamLeaderDashboard';
import { StaffDashboard } from './pages/app/StaffDashboard';
import { CitizenDashboard } from './pages/app/CitizenDashboard';
import { ComplaintDetailPage, ComplaintFormPage, ComplaintsListPage } from './pages/app/ComplaintsViews';
import { TasksPage } from './pages/app/TasksViews';
import { PersonalAssistantPage } from './pages/app/PersonalAssistantPage';
import { AnalyticsPage, MapPage } from './pages/app/MapAnalyticsViews';
import { AccountRequestsPage, InvitationsPage, PeoplePage } from './pages/app/PeopleInvitesViews';
import {
  AdminSystemSettingsPage,
  AuditInboxPage,
  NotificationsPage,
  ProfileSettingsPage,
  WasteDetectionPage,
} from './pages/app/SystemViews';

function RoleIndexRedirect() {
  const auth = useAuth();
  if (auth.loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f6f8f7]">
        <LoadingState label="Checking NeatCity session…" />
      </div>
    );
  }
  if (!auth.profile) return <Navigate to="/login" replace />;
  return <Navigate to={auth.profile.public_code ? `/app/u/${auth.profile.public_code}` : ROLE_DASHBOARD_PATH[auth.profile.role]} replace />;
}

function UserHomeRoute({ selectedDistrict, setSelectedDistrict, onNotify }: { selectedDistrict: string; setSelectedDistrict: (district: string) => void; onNotify: (message: string) => void }) {
  const auth = useAuth();
  const { code = '' } = useParams();
  if (auth.loading) return <div className="flex min-h-screen items-center justify-center bg-[#f6f8f7]"><LoadingState label="Loading your NeatCity account…" /></div>;
  if (!auth.profile) return <Navigate to="/login" replace />;
  if (!auth.profile.public_code) return <Navigate to={ROLE_DASHBOARD_PATH[auth.profile.role]} replace />;
  if (code !== auth.profile.public_code) return <Navigate to={`/app/u/${auth.profile.public_code}`} replace />;

  return (
    <ProtectedRoleLayout allowedRole={auth.profile.role} selectedDistrict={selectedDistrict} setSelectedDistrict={setSelectedDistrict}>
      {(user) => {
        if (user.role === 'admin') return <AdminDashboard user={user} district={selectedDistrict} />;
        if (user.role === 'team_leader') return <TeamLeaderDashboard user={user} />;
        if (user.role === 'staff') return <StaffDashboard user={user} />;
        return <CitizenDashboard user={user} />;
      }}
    </ProtectedRoleLayout>
  );
}

function ProtectedRoleLayout({
  allowedRole,
  selectedDistrict,
  setSelectedDistrict,
  children,
}: {
  allowedRole: ApiRole;
  selectedDistrict: string;
  setSelectedDistrict: (d: string) => void;
  children: (user: NonNullable<ReturnType<typeof useAuth>['profile']>) => React.ReactNode;
}) {
  const auth = useAuth();
  const navigate = useNavigate();

  if (auth.loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f6f8f7]">
        <LoadingState label="Loading your NeatCity workspace…" />
      </div>
    );
  }
  if (!auth.profile) {
    return <Navigate to="/login" replace />;
  }
  if (auth.profile.role !== allowedRole) {
    return <Navigate to={ROLE_DASHBOARD_PATH[auth.profile.role]} replace />;
  }

  return (
    <AppShell
      user={auth.profile}
      selectedDistrict={selectedDistrict}
      onDistrictChange={setSelectedDistrict}
      onLogout={() => {
        void auth.signOutUser().then(() => navigate('/login'));
      }}
    >
      {children(auth.profile)}
    </AppShell>
  );
}

function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#f6f8f7] px-4 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-navy-900 text-emerald-400">
        <ShieldAlert className="h-7 w-7" />
      </div>
      <h1 className="mt-5 font-display text-3xl font-extrabold text-navy-900">Page not found</h1>
      <p className="mt-2 max-w-sm text-sm text-slate-600">
        The page you requested does not exist or may have moved inside the new NeatCity /app portal.
      </p>
      <div className="mt-6 flex gap-3">
        <Link to="/" className="nc-btn-primary">Back to Home</Link>
        <Link to="/login" className="nc-btn-outline">Sign In</Link>
      </div>
    </div>
  );
}

export default function App() {
  const auth = useAuth();
  const [selectedDistrict, setSelectedDistrict] = useState('All districts');
  const [toast, setToast] = useState('');

  useEffect(() => {
    if (auth.profile && auth.profile.role !== 'admin' && auth.profile.district) {
      setSelectedDistrict(auth.profile.district);
    }
  }, [auth.profile]);

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(''), 3200);
  };

  return (
    <>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/hierarchy" element={<HierarchyPage />} />
        <Route path="/how-it-works" element={<HowItWorksPage />} />
        <Route path="/districts" element={<DistrictsPage />} />
        <Route path="/features" element={<FeaturesPage />} />
        <Route path="/team" element={<TeamPage />} />
        <Route path="/help" element={<HelpPage />} />
        <Route path="/faqs" element={<HelpPage faqsOnly />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/terms" element={<TermsPage />} />
        <Route path="/contact" element={<ContactPage />} />

        {/* Friendly redirects for legacy public slugs */}
        <Route path="/who-we-are" element={<Navigate to="/team" replace />} />
        <Route path="/what-we-do" element={<Navigate to="/how-it-works" replace />} />
        <Route path="/mission-vision" element={<Navigate to="/about" replace />} />

        {/* Authentication & Secure Invitation Setup */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/accept-invite" element={<AcceptInvitePage />} />

        {/* ================= PRIVATE APPLICATION (/app) ================= */}
        <Route path="/app" element={<RoleIndexRedirect />} />
        <Route path="/app/u/:code" element={<UserHomeRoute selectedDistrict={selectedDistrict} setSelectedDistrict={setSelectedDistrict} onNotify={notify} />} />

        {/* Admin Portal */}
        <Route
          path="/app/admin"
          element={<Navigate to="/app/admin/dashboard" replace />}
        />
        <Route
          path="/app/admin/dashboard"
          element={
            <ProtectedRoleLayout allowedRole="admin" selectedDistrict={selectedDistrict} setSelectedDistrict={setSelectedDistrict}>
              {(u) => <AdminDashboard user={u} district={selectedDistrict} />}
            </ProtectedRoleLayout>
          }
        />
        <Route
          path="/app/admin/complaints"
          element={
            <ProtectedRoleLayout allowedRole="admin" selectedDistrict={selectedDistrict} setSelectedDistrict={setSelectedDistrict}>
              {(u) => <ComplaintsListPage user={u} selectedDistrict={selectedDistrict} />}
            </ProtectedRoleLayout>
          }
        />
        <Route
          path="/app/admin/complaints/new"
          element={
            <ProtectedRoleLayout allowedRole="admin" selectedDistrict={selectedDistrict} setSelectedDistrict={setSelectedDistrict}>
              {(u) => <ComplaintFormPage user={u} onNotify={notify} />}
            </ProtectedRoleLayout>
          }
        />
        <Route
          path="/app/admin/complaints/:id"
          element={
            <ProtectedRoleLayout allowedRole="admin" selectedDistrict={selectedDistrict} setSelectedDistrict={setSelectedDistrict}>
              {(u) => <ComplaintDetailPage user={u} onNotify={notify} />}
            </ProtectedRoleLayout>
          }
        />
        <Route
          path="/app/admin/tasks"
          element={
            <ProtectedRoleLayout allowedRole="admin" selectedDistrict={selectedDistrict} setSelectedDistrict={setSelectedDistrict}>
              {(u) => <TasksPage user={u} selectedDistrict={selectedDistrict} onNotify={notify} />}
            </ProtectedRoleLayout>
          }
        />
        <Route
          path="/app/admin/map"
          element={
            <ProtectedRoleLayout allowedRole="admin" selectedDistrict={selectedDistrict} setSelectedDistrict={setSelectedDistrict}>
              {(u) => <MapPage user={u} selectedDistrict={selectedDistrict} />}
            </ProtectedRoleLayout>
          }
        />
        <Route
          path="/app/admin/analytics"
          element={
            <ProtectedRoleLayout allowedRole="admin" selectedDistrict={selectedDistrict} setSelectedDistrict={setSelectedDistrict}>
              {(u) => <AnalyticsPage user={u} selectedDistrict={selectedDistrict} />}
            </ProtectedRoleLayout>
          }
        />
        <Route
          path="/app/admin/people"
          element={
            <ProtectedRoleLayout allowedRole="admin" selectedDistrict={selectedDistrict} setSelectedDistrict={setSelectedDistrict}>
              {(u) => <PeoplePage user={u} selectedDistrict={selectedDistrict} onNotify={notify} />}
            </ProtectedRoleLayout>
          }
        />
        <Route
          path="/app/admin/invitations"
          element={
            <ProtectedRoleLayout allowedRole="admin" selectedDistrict={selectedDistrict} setSelectedDistrict={setSelectedDistrict}>
              {(u) => <InvitationsPage user={u} onNotify={notify} />}
            </ProtectedRoleLayout>
          }
        />
        <Route
          path="/app/admin/requests"
          element={
            <ProtectedRoleLayout allowedRole="admin" selectedDistrict={selectedDistrict} setSelectedDistrict={setSelectedDistrict}>
              {(u) => <AccountRequestsPage user={u} onNotify={notify} />}
            </ProtectedRoleLayout>
          }
        />
        <Route
          path="/app/admin/audit"
          element={
            <ProtectedRoleLayout allowedRole="admin" selectedDistrict={selectedDistrict} setSelectedDistrict={setSelectedDistrict}>
              {(u) => <AuditInboxPage user={u} />}
            </ProtectedRoleLayout>
          }
        />
        <Route
          path="/app/admin/system"
          element={
            <ProtectedRoleLayout allowedRole="admin" selectedDistrict={selectedDistrict} setSelectedDistrict={setSelectedDistrict}>
              {(u) => <AdminSystemSettingsPage user={u} onNotify={notify} />}
            </ProtectedRoleLayout>
          }
        />
        <Route
          path="/app/admin/detection"
          element={
            <ProtectedRoleLayout allowedRole="admin" selectedDistrict={selectedDistrict} setSelectedDistrict={setSelectedDistrict}>
              {(u) => <WasteDetectionPage user={u} />}
            </ProtectedRoleLayout>
          }
        />
        <Route
          path="/app/admin/notifications"
          element={
            <ProtectedRoleLayout allowedRole="admin" selectedDistrict={selectedDistrict} setSelectedDistrict={setSelectedDistrict}>
              {(u) => <NotificationsPage user={u} onNotify={notify} />}
            </ProtectedRoleLayout>
          }
        />
        <Route
          path="/app/admin/settings"
          element={
            <ProtectedRoleLayout allowedRole="admin" selectedDistrict={selectedDistrict} setSelectedDistrict={setSelectedDistrict}>
              {(u) => <ProfileSettingsPage user={u} onNotify={notify} />}
            </ProtectedRoleLayout>
          }
        />

        {/* Team Leader Portal */}
        <Route path="/app/team-leader" element={<Navigate to="/app/team-leader/dashboard" replace />} />
        <Route
          path="/app/team-leader/dashboard"
          element={
            <ProtectedRoleLayout allowedRole="team_leader" selectedDistrict={selectedDistrict} setSelectedDistrict={setSelectedDistrict}>
              {(u) => <TeamLeaderDashboard user={u} />}
            </ProtectedRoleLayout>
          }
        />
        <Route
          path="/app/team-leader/complaints"
          element={
            <ProtectedRoleLayout allowedRole="team_leader" selectedDistrict={selectedDistrict} setSelectedDistrict={setSelectedDistrict}>
              {(u) => <ComplaintsListPage user={u} selectedDistrict={selectedDistrict} />}
            </ProtectedRoleLayout>
          }
        />
        <Route
          path="/app/team-leader/complaints/:id"
          element={
            <ProtectedRoleLayout allowedRole="team_leader" selectedDistrict={selectedDistrict} setSelectedDistrict={setSelectedDistrict}>
              {(u) => <ComplaintDetailPage user={u} onNotify={notify} />}
            </ProtectedRoleLayout>
          }
        />
        <Route
          path="/app/team-leader/tasks"
          element={
            <ProtectedRoleLayout allowedRole="team_leader" selectedDistrict={selectedDistrict} setSelectedDistrict={setSelectedDistrict}>
              {(u) => <TasksPage user={u} selectedDistrict={selectedDistrict} onNotify={notify} />}
            </ProtectedRoleLayout>
          }
        />
        <Route
          path="/app/team-leader/map"
          element={
            <ProtectedRoleLayout allowedRole="team_leader" selectedDistrict={selectedDistrict} setSelectedDistrict={setSelectedDistrict}>
              {(u) => <MapPage user={u} selectedDistrict={selectedDistrict} />}
            </ProtectedRoleLayout>
          }
        />
        <Route
          path="/app/team-leader/analytics"
          element={
            <ProtectedRoleLayout allowedRole="team_leader" selectedDistrict={selectedDistrict} setSelectedDistrict={setSelectedDistrict}>
              {(u) => <AnalyticsPage user={u} selectedDistrict={selectedDistrict} />}
            </ProtectedRoleLayout>
          }
        />
        <Route
          path="/app/team-leader/people"
          element={
            <ProtectedRoleLayout allowedRole="team_leader" selectedDistrict={selectedDistrict} setSelectedDistrict={setSelectedDistrict}>
              {(u) => <PeoplePage user={u} selectedDistrict={selectedDistrict} onNotify={notify} />}
            </ProtectedRoleLayout>
          }
        />
        <Route
          path="/app/team-leader/invitations"
          element={
            <ProtectedRoleLayout allowedRole="team_leader" selectedDistrict={selectedDistrict} setSelectedDistrict={setSelectedDistrict}>
              {(u) => <InvitationsPage user={u} onNotify={notify} />}
            </ProtectedRoleLayout>
          }
        />
        <Route
          path="/app/team-leader/detection"
          element={
            <ProtectedRoleLayout allowedRole="team_leader" selectedDistrict={selectedDistrict} setSelectedDistrict={setSelectedDistrict}>
              {(u) => <WasteDetectionPage user={u} />}
            </ProtectedRoleLayout>
          }
        />
        <Route
          path="/app/team-leader/notifications"
          element={
            <ProtectedRoleLayout allowedRole="team_leader" selectedDistrict={selectedDistrict} setSelectedDistrict={setSelectedDistrict}>
              {(u) => <NotificationsPage user={u} onNotify={notify} />}
            </ProtectedRoleLayout>
          }
        />
        <Route
          path="/app/team-leader/settings"
          element={
            <ProtectedRoleLayout allowedRole="team_leader" selectedDistrict={selectedDistrict} setSelectedDistrict={setSelectedDistrict}>
              {(u) => <ProfileSettingsPage user={u} onNotify={notify} />}
            </ProtectedRoleLayout>
          }
        />

        {/* Staff / Field Worker Portal */}
        <Route path="/app/staff" element={<Navigate to="/app/staff/dashboard" replace />} />
        <Route
          path="/app/staff/dashboard"
          element={
            <ProtectedRoleLayout allowedRole="staff" selectedDistrict={selectedDistrict} setSelectedDistrict={setSelectedDistrict}>
              {(u) => <StaffDashboard user={u} />}
            </ProtectedRoleLayout>
          }
        />
        <Route
          path="/app/staff/tasks"
          element={
            <ProtectedRoleLayout allowedRole="staff" selectedDistrict={selectedDistrict} setSelectedDistrict={setSelectedDistrict}>
              {(u) => <TasksPage user={u} selectedDistrict={selectedDistrict} onNotify={notify} />}
            </ProtectedRoleLayout>
          }
        />
        <Route
          path="/app/staff/detection"
          element={
            <ProtectedRoleLayout allowedRole="staff" selectedDistrict={selectedDistrict} setSelectedDistrict={setSelectedDistrict}>
              {(u) => <WasteDetectionPage user={u} />}
            </ProtectedRoleLayout>
          }
        />
        <Route
          path="/app/staff/notifications"
          element={
            <ProtectedRoleLayout allowedRole="staff" selectedDistrict={selectedDistrict} setSelectedDistrict={setSelectedDistrict}>
              {(u) => <NotificationsPage user={u} onNotify={notify} />}
            </ProtectedRoleLayout>
          }
        />
        <Route
          path="/app/staff/settings"
          element={
            <ProtectedRoleLayout allowedRole="staff" selectedDistrict={selectedDistrict} setSelectedDistrict={setSelectedDistrict}>
              {(u) => <ProfileSettingsPage user={u} onNotify={notify} />}
            </ProtectedRoleLayout>
          }
        />

        {/* Citizen Portal */}
        <Route path="/app/citizen" element={<Navigate to="/app/citizen/dashboard" replace />} />
        <Route
          path="/app/citizen/dashboard"
          element={
            <ProtectedRoleLayout allowedRole="citizen" selectedDistrict={selectedDistrict} setSelectedDistrict={setSelectedDistrict}>
              {(u) => <CitizenDashboard user={u} />}
            </ProtectedRoleLayout>
          }
        />
        <Route
          path="/app/citizen/complaints"
          element={
            <ProtectedRoleLayout allowedRole="citizen" selectedDistrict={selectedDistrict} setSelectedDistrict={setSelectedDistrict}>
              {(u) => <ComplaintsListPage user={u} selectedDistrict={selectedDistrict} />}
            </ProtectedRoleLayout>
          }
        />
        <Route
          path="/app/citizen/complaints/new"
          element={
            <ProtectedRoleLayout allowedRole="citizen" selectedDistrict={selectedDistrict} setSelectedDistrict={setSelectedDistrict}>
              {(u) => <ComplaintFormPage user={u} onNotify={notify} />}
            </ProtectedRoleLayout>
          }
        />
        <Route
          path="/app/citizen/complaints/:id"
          element={
            <ProtectedRoleLayout allowedRole="citizen" selectedDistrict={selectedDistrict} setSelectedDistrict={setSelectedDistrict}>
              {(u) => <ComplaintDetailPage user={u} onNotify={notify} />}
            </ProtectedRoleLayout>
          }
        />
        <Route
          path="/app/citizen/map"
          element={
            <ProtectedRoleLayout allowedRole="citizen" selectedDistrict={selectedDistrict} setSelectedDistrict={setSelectedDistrict}>
              {(u) => <MapPage user={u} selectedDistrict={selectedDistrict} />}
            </ProtectedRoleLayout>
          }
        />
        <Route
          path="/app/citizen/detection"
          element={
            <ProtectedRoleLayout allowedRole="citizen" selectedDistrict={selectedDistrict} setSelectedDistrict={setSelectedDistrict}>
              {(u) => <WasteDetectionPage user={u} />}
            </ProtectedRoleLayout>
          }
        />
        <Route
          path="/app/citizen/assistant"
          element={
            <ProtectedRoleLayout allowedRole="citizen" selectedDistrict={selectedDistrict} setSelectedDistrict={setSelectedDistrict}>
              {(u) => <PersonalAssistantPage user={u} />}
            </ProtectedRoleLayout>
          }
        />
        <Route
          path="/app/citizen/notifications"
          element={
            <ProtectedRoleLayout allowedRole="citizen" selectedDistrict={selectedDistrict} setSelectedDistrict={setSelectedDistrict}>
              {(u) => <NotificationsPage user={u} onNotify={notify} />}
            </ProtectedRoleLayout>
          }
        />
        <Route
          path="/app/citizen/settings"
          element={
            <ProtectedRoleLayout allowedRole="citizen" selectedDistrict={selectedDistrict} setSelectedDistrict={setSelectedDistrict}>
              {(u) => <ProfileSettingsPage user={u} onNotify={notify} />}
            </ProtectedRoleLayout>
          }
        />

        {/* Legacy role base redirects */}
        {Object.entries(ROLE_TO_SLUG).map(([roleKey, slug]) => (
          <Route
            key={roleKey}
            path={`/${slug}/*`}
            element={<Navigate to={`/app/${slug}/dashboard`} replace />}
          />
        ))}

        {/* Catch-all */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      <Toast message={toast} />
    </>
  );
}
