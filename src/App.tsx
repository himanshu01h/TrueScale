import { AuthProvider, useAuth } from './context/AuthContext';
import { AboutPage } from './pages/AboutPage';
import { AdminDashboard } from './pages/AdminDashboard';
import { GatcDashboard } from './pages/GatcDashboard';
import { HomePage } from './pages/HomePage';
import { LmoDashboard } from './pages/LmoDashboard';
import { LoginPage } from './pages/LoginPage';
import { SignupPage } from './pages/SignupPage';
import { StakeholderRegisterPage } from './pages/StakeholderRegisterPage';
import { TechnicalDocsPage } from './pages/TechnicalDocsPage';
import { TrackApplicationPage } from './pages/TrackApplicationPage';
import { UserDashboard } from './pages/UserDashboard';
import { VerifyCertificatePage } from './pages/VerifyCertificatePage';

function PortalRouter() {
  const { view } = useAuth();

  switch (view) {
    case 'about':
      return <AboutPage />;
    case 'login':
      return <LoginPage />;
    case 'signup':
      return <SignupPage />;
    case 'stakeholder-register':
      return <StakeholderRegisterPage />;
    case 'track':
      return <TrackApplicationPage />;
    case 'verify':
      return <VerifyCertificatePage />;
    case 'docs':
      return <TechnicalDocsPage />;
    case 'dashboard-user':
      return <UserDashboard />;
    case 'dashboard-lmo':
      return <LmoDashboard />;
    case 'dashboard-gatc':
      return <GatcDashboard />;
    case 'dashboard-admin':
      return <AdminDashboard />;
    case 'home':
    default:
      return <HomePage />;
  }
}

export default function App() {
  return (
    <AuthProvider>
      <PortalRouter />
    </AuthProvider>
  );
}
