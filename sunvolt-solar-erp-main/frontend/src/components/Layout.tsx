import { NavLink, useNavigate } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useAuth } from '../context/AuthContext';

export default function Layout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sidebar-brand">SunVolt Solar</div>
        <nav className="sidebar-nav">
          <NavLink to="/" end className={({ isActive }) => (isActive ? 'active' : '')}>
            Dashboard
          </NavLink>
          <NavLink to="/customers" className={({ isActive }) => (isActive ? 'active' : '')}>
            Customers
          </NavLink>
          <NavLink to="/products" className={({ isActive }) => (isActive ? 'active' : '')}>
            Products & Stock
          </NavLink>
          <NavLink to="/challans" className={({ isActive }) => (isActive ? 'active' : '')}>
            Sales Challans
          </NavLink>
        </nav>
        <div className="sidebar-footer">
          <div style={{ marginBottom: 6 }}>
            {user?.name} <span style={{ opacity: 0.7 }}>· {user?.role}</span>
          </div>
          <button
            onClick={handleLogout}
            style={{ color: '#fff', background: 'none', border: 'none', padding: 0, fontSize: 12.5, textDecoration: 'underline', cursor: 'pointer' }}
          >
            Log out
          </button>
        </div>
      </aside>
      <main className="main-content">{children}</main>
    </div>
  );
}
