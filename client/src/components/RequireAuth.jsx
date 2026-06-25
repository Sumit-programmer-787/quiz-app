import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import LoadingState from './LoadingState';
import NavBar from './NavBar';

export default function RequireAuth() {
  const { authStatus } = useAuth();
  const location = useLocation();

  if (authStatus === 'checking') {
    return <LoadingState label="Checking your session…" />;
  }

  if (authStatus !== 'authenticated') {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return (
    <div className="app-shell">
      <NavBar />
      <Outlet />
    </div>
  );
}
