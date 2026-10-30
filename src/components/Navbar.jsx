import React from 'react';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import { 
  Search, 
  Home, 
  LayoutDashboard, 
  Cpu, 
  ShieldCheck, 
  Info, 
  LogIn, 
  UserPlus, 
  LogOut, 
  ListOrdered, 
  User 
} from 'lucide-react';

export default function Navbar({ currentUser, onLogout }) {
  const navigate = useNavigate();
  const isLoggedIn = !!currentUser;
  const isAdmin = currentUser?.role === 'admin';

  const handleLogoutClick = () => {
    if (onLogout) onLogout();
    navigate('/login');
  };

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to={isLoggedIn ? (isAdmin ? "/admin" : "/dashboard") : "/login"} className="brand-logo">
          <Search size={24} className="brand-icon" style={{ color: '#3b82f6' }} />
          <span>SmartRecover</span>
          <span className="brand-tag">AI</span>
        </Link>

        <nav>
          <ul className="nav-links">
            <li>
              <NavLink to="/home" className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}>
                <Home size={16} /> Home
              </NavLink>
            </li>

            {isLoggedIn && !isAdmin && (
              <>
                <li>
                  <NavLink to="/dashboard" className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}>
                    <LayoutDashboard size={16} /> Dashboard
                  </NavLink>
                </li>
                <li>
                  <NavLink to="/my-activities" className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}>
                    <ListOrdered size={16} /> My Activities
                  </NavLink>
                </li>
              </>
            )}

            <li>
              <NavLink to="/ai-match" className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}>
                <Cpu size={16} /> AI Matches
              </NavLink>
            </li>

            {/* Admin Panel strictly visible ONLY to logged-in Admin */}
            {isLoggedIn && isAdmin && (
              <li>
                <NavLink to="/admin" className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}>
                  <ShieldCheck size={16} /> Admin Panel
                </NavLink>
              </li>
            )}

            <li>
              <NavLink to="/about" className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}>
                <Info size={16} /> About
              </NavLink>
            </li>
          </ul>
        </nav>

        <div className="nav-actions">
          {isLoggedIn ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
              <div className="user-profile-badge">
                <div className="user-avatar-circle">
                  {currentUser.name ? currentUser.name.charAt(0) : 'U'}
                </div>
                <div className="user-details-text">
                  <span className="user-name-text">{currentUser.name}</span>
                  <span className="user-role-text">{currentUser.usn || currentUser.role}</span>
                </div>
              </div>

              <button onClick={handleLogoutClick} className="btn btn-secondary btn-sm" title="Logout of Account">
                <LogOut size={14} /> Logout
              </button>
            </div>
          ) : (
            <>
              <Link to="/login" className="btn btn-outline-primary btn-sm">
                <LogIn size={15} /> Login
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm">
                <UserPlus size={15} /> Register
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
