import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { LogIn, UserCheck, Shield, AlertCircle } from 'lucide-react';
import ObjectiveBadge from '../components/ObjectiveBadge';

export default function Login({ onLogin, registeredUsers = [] }) {
  const [usn, setUsn] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('student');
  const [errorMessage, setErrorMessage] = useState('');
  const navigate = useNavigate();

  const handleRoleChange = (newRole) => {
    setRole(newRole);
    setErrorMessage('');
    if (newRole === 'admin') {
      setUsn('ADM-101');
      setPassword('admin123');
    } else {
      setUsn('');
      setPassword('');
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setErrorMessage('');

    const cleanUsn = usn.trim().toUpperCase();
    const cleanPass = password.trim();

    // Authenticate against registered users list
    const foundUser = registeredUsers.find(u => 
      u.usn.toUpperCase() === cleanUsn && 
      u.password === cleanPass && 
      (u.role === role || (role === 'admin' && u.role === 'admin'))
    );

    if (!foundUser) {
      setErrorMessage(
        role === 'admin'
          ? "Invalid Admin Employee ID or Password. Default Admin credentials: ADM-101 / admin123"
          : "Invalid USN or Password. Please check your credentials or register a new student account."
      );
      return;
    }

    if (onLogin) onLogin(foundUser);

    if (foundUser.role === 'admin') {
      navigate('/admin');
    } else {
      navigate('/dashboard');
    }
  };

  return (
    <div style={{ padding: '3.5rem 0', minHeight: 'calc(100vh - 140px)', backgroundColor: 'var(--bg-light)' }}>
      <div className="container" style={{ maxWidth: '480px' }}>
        <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
          <ObjectiveBadge text="Student & Staff Authentication Gateway" />
          <h2 style={{ fontSize: '1.75rem', fontWeight: '800' }}>Portal Login</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            Enter your credentials to access your SmartRecover account
          </p>
        </div>

        <div className="card">
          {errorMessage && (
            <div style={{ 
              padding: '0.75rem 1rem', 
              backgroundColor: 'var(--danger-bg)', 
              color: 'var(--danger-color)', 
              borderRadius: '8px', 
              fontSize: '0.875rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              marginBottom: '1.25rem',
              border: '1px solid #fca5a5'
            }}>
              <AlertCircle size={18} style={{ flexShrink: 0 }} />
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Select Account Role</label>
              <div style={{ display: 'flex', gap: '1rem', marginBottom: '0.5rem' }}>
                <button
                  type="button"
                  className={`btn ${role === 'student' ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ flex: 1 }}
                  onClick={() => handleRoleChange('student')}
                >
                  <UserCheck size={16} /> Student
                </button>
                <button
                  type="button"
                  className={`btn ${role === 'admin' ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ flex: 1 }}
                  onClick={() => handleRoleChange('admin')}
                >
                  <Shield size={16} /> Admin / Staff
                </button>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">{role === 'admin' ? 'Employee ID' : 'University Seat Number (USN)'} *</label>
              <input
                type="text"
                className="form-control"
                placeholder={role === 'admin' ? 'e.g. ADM-101' : 'Enter your registered USN'}
                value={usn}
                onChange={(e) => { setUsn(e.target.value); setErrorMessage(''); }}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Password *</label>
              <input
                type="password"
                className="form-control"
                placeholder="Enter password"
                value={password}
                onChange={(e) => { setPassword(e.target.value); setErrorMessage(''); }}
                required
              />
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '0.5rem' }}>
              <LogIn size={18} /> Login to {role === 'admin' ? 'Admin Panel' : 'Dashboard'}
            </button>
          </form>

          <div style={{ marginTop: '1.5rem', textAlign: 'center', fontSize: '0.875rem', color: 'var(--text-muted)' }}>
            New student on campus? <Link to="/register" style={{ color: 'var(--primary-color)', fontWeight: '600' }}>Register Student USN</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
