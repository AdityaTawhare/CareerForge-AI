import { Navigate, useLocation } from 'react-router-dom';
import { useAuthStore, type AuthState } from '../../stores/authStore';
import { ROUTES } from '../../lib/constants';

interface ProtectedRouteProps {
  children: React.ReactNode;
  /** Required role. If omitted, only checks authentication. */
  role?: 'student' | 'mentor' | 'admin';
  /** If true, redirects authenticated users away (for login/signup pages). */
  guestOnly?: boolean;
}

/**
 * ProtectedRoute
 * - Authenticated + onboarded users → render children
 * - Authenticated + NOT onboarded → redirect to /onboarding
 * - Unauthenticated → redirect to /login (with return URL)
 * - guestOnly + authenticated → redirect to /app/dashboard
 */
export const ProtectedRoute = ({ children, role, guestOnly = false }: ProtectedRouteProps) => {
  const user = useAuthStore((s: AuthState) => s.user);
  const location = useLocation();

  // If still loading from persisted state, render nothing briefly
  if (user === undefined) return null;

  // Guest-only pages (login, signup): redirect authenticated users away
  if (guestOnly && user) {
    return <Navigate to={ROUTES.DASHBOARD} replace />;
  }

  // Not authenticated
  if (!guestOnly && !user) {
    return <Navigate to={ROUTES.LOGIN} state={{ from: location }} replace />;
  }

  // Role check
  if (role && user && user.role !== role && user.role !== 'admin') {
    return <Navigate to={ROUTES.DASHBOARD} replace />;
  }

  // Not onboarded — redirect to onboarding wizard
  if (user && !user.isOnboarded && location.pathname !== ROUTES.ONBOARDING) {
    return <Navigate to={ROUTES.ONBOARDING} replace />;
  }

  return <>{children}</>;
};
