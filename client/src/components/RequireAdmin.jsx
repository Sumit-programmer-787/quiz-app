import { Outlet, Link } from 'react-router-dom';
import { useAuth } from '../context/useAuth';

export default function RequireAdmin() {
  const { isAdmin } = useAuth();

  if (!isAdmin) {
    return (
      <div className="page-container">
        <div className="empty-state">
          <h2>This area is for administrators</h2>
          <p>Your account doesn't have admin access. If that seems wrong, check with whoever manages this app.</p>
          <Link to="/" className="button button-secondary">
            Back to quizzes
          </Link>
        </div>
      </div>
    );
  }

  return <Outlet />;
}
