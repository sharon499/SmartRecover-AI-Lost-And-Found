import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  FileQuestion, 
  FileCheck, 
  ListOrdered, 
  Cpu, 
  ShieldCheck, 
  LogOut 
} from 'lucide-react';

export default function Sidebar({ mode = 'student', onLogout }) {
  const navigate = useNavigate();

  const handleLogoutClick = () => {
    if (onLogout) onLogout();
    navigate('/login');
  };

  return (
    <aside className="sidebar">
      <div className="sidebar-title">
        {mode === 'admin' ? 'Admin Management' : 'Student Navigation'}
      </div>
      
      <ul className="sidebar-menu">
        {mode === 'admin' ? (
          <>
            <li className="sidebar-item">
              <NavLink to="/admin" className={({ isActive }) => isActive ? "active" : ""}>
                <ShieldCheck size={18} /> Admin Dashboard
              </NavLink>
            </li>
            <li className="sidebar-item">
              <NavLink to="/ai-match" className={({ isActive }) => isActive ? "active" : ""}>
                <Cpu size={18} /> AI Match Engine
              </NavLink>
            </li>
          </>
        ) : (
          <>
            <li className="sidebar-item">
              <NavLink to="/dashboard" className={({ isActive }) => isActive ? "active" : ""}>
                <LayoutDashboard size={18} /> Dashboard Overview
              </NavLink>
            </li>
            <li className="sidebar-item">
              <NavLink to="/report-lost" className={({ isActive }) => isActive ? "active" : ""}>
                <FileQuestion size={18} /> Report Lost Item
              </NavLink>
            </li>
            <li className="sidebar-item">
              <NavLink to="/report-found" className={({ isActive }) => isActive ? "active" : ""}>
                <FileCheck size={18} /> Report Found Item
              </NavLink>
            </li>
            <li className="sidebar-item">
              <NavLink to="/my-activities" className={({ isActive }) => isActive ? "active" : ""}>
                <ListOrdered size={18} /> My Activities
              </NavLink>
            </li>
            <li className="sidebar-item">
              <NavLink to="/ai-match" className={({ isActive }) => isActive ? "active" : ""}>
                <Cpu size={18} /> AI Match Results
              </NavLink>
            </li>
          </>
        )}

        <li className="sidebar-item" style={{ marginTop: 'auto', paddingTop: '1.5rem' }}>
          <button onClick={handleLogoutClick} className="btn-logout" style={{ color: '#dc2626' }}>
            <LogOut size={18} /> Logout
          </button>
        </li>
      </ul>
    </aside>
  );
}
