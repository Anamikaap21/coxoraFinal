import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useAdminAuth } from '../context/AdminAuthContext';
import { PageLoader } from '../components/common/UI';

export function ProtectedPublicRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) return <PageLoader label="Verifying session..." />;
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }
  return children;
}

export function ProtectedAdminRoute({ children }) {
  const { isAdminAuthenticated, loading } = useAdminAuth();

  // Never flash protected admin content while checking session
  if (loading) return <PageLoader label="Verifying administrator access..." />;
  if (!isAdminAuthenticated) {
    return <Navigate to="/admin" replace />;
  }
  return children;
}
