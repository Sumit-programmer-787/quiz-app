import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import './NavBar.css';

export default function NavBar() {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <header className="nav-bar">
      <div className="nav-bar__inner">
        <NavLink to="/" className="nav-bar__brand">
          Quiz<span>Sprint</span>
        </NavLink>

        {user && (
          <nav className="nav-bar__links">
            <NavLink to="/" end className={({ isActive }) => (isActive ? 'nav-bar__link is-active' : 'nav-bar__link')}>
              Browse
            </NavLink>
            {isAdmin && (
              <NavLink to="/admin" className={({ isActive }) => (isActive ? 'nav-bar__link is-active' : 'nav-bar__link')}>
                Admin
              </NavLink>
            )}
          </nav>
        )}

        {user && (
          <div className="nav-bar__account">
            <span className="nav-bar__name">{user.displayName}</span>
            <button type="button" className="button button-ghost" onClick={handleLogout}>
              Log out
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
