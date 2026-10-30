import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { UserPlus, Check, AlertCircle } from 'lucide-react';
import ObjectiveBadge from '../components/ObjectiveBadge';

export default function Register({ onRegister, registeredUsers = [] }) {
  const [formData, setFormData] = useState({
    fullName: '',
    usn: '',
    department: 'Computer Science',
    email: '',
    phone: '',
    password: ''
  });
  const [errorMessage, setErrorMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setErrorMessage('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setErrorMessage('');

    const cleanUsn = formData.usn.trim().toUpperCase();
    const cleanEmail = formData.email.trim().toLowerCase();

    // Check duplicate USN
    const existingUser = registeredUsers.find(
      u => u.usn.toUpperCase() === cleanUsn || u.email.toLowerCase() === cleanEmail
    );

    if (existingUser) {
      setErrorMessage(`An account with USN "${cleanUsn}" or Email "${cleanEmail}" is already registered. Please login instead.`);
      return;
    }

    if (formData.password.length < 4) {
      setErrorMessage('Password must be at least 4 characters long.');
      return;
    }

    const newUser = {
      id: `USR-${Math.floor(100 + Math.random() * 900)}`,
      name: formData.fullName.trim(),
      usn: cleanUsn,
      department: formData.department,
      email: cleanEmail,
      phone: formData.phone.trim(),
      password: formData.password,
      role: 'student',
      dateJoined: new Date().toISOString().split('T')[0]
    };

    if (onRegister) onRegister(newUser);
    setSubmitted(true);

    setTimeout(() => {
      navigate('/dashboard');
    }, 1200);
  };

  return (
    <div style={{ padding: '3rem 0', minHeight: 'calc(100vh - 140px)', backgroundColor: 'var(--bg-light)' }}>
      <div className="container" style={{ maxWidth: '540px' }}>
        <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
          <ObjectiveBadge text="Student Registration for Ownership Claims" />
          <h2 style={{ fontSize: '1.75rem', fontWeight: '700' }}>Student Registration</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            Register your verified University Identity for seamless Lost & Found tracking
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

          {submitted ? (
            <div style={{ textAlign: 'center', padding: '2rem 1rem' }}>
              <div style={{ 
                width: '60px', 
                height: '60px', 
                backgroundColor: 'var(--success-bg)', 
                color: 'var(--success-color)', 
                borderRadius: '50%', 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center',
                margin: '0 auto 1rem auto'
              }}>
                <Check size={32} />
              </div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: '700', marginBottom: '0.5rem' }}>
                Account Created Successfully!
              </h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                Logging you in as <strong>{formData.fullName} ({formData.usn.toUpperCase()})</strong>...
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <div className="grid-2" style={{ gap: '0.75rem' }}>
                <div className="form-group">
                  <label className="form-label">Full Name *</label>
                  <input
                    type="text"
                    name="fullName"
                    className="form-control"
                    placeholder="e.g. Rahul Verma"
                    value={formData.fullName}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">USN (University Seat No.) *</label>
                  <input
                    type="text"
                    name="usn"
                    className="form-control"
                    placeholder="e.g. 1ENG21CS084"
                    value={formData.usn}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              <div className="grid-2" style={{ gap: '0.75rem' }}>
                <div className="form-group">
                  <label className="form-label">Department *</label>
                  <select
                    name="department"
                    className="form-select"
                    value={formData.department}
                    onChange={handleChange}
                  >
                    <option value="Computer Science">Computer Science & Engg</option>
                    <option value="Information Science">Information Science & Engg</option>
                    <option value="Electronics & Comm">Electronics & Comm Engg</option>
                    <option value="Mechanical Engg">Mechanical Engg</option>
                    <option value="Civil Engg">Civil Engg</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Contact Phone *</label>
                  <input
                    type="tel"
                    name="phone"
                    className="form-control"
                    placeholder="+91 98765 43210"
                    value={formData.phone}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Student Email ID *</label>
                <input
                  type="email"
                  name="email"
                  className="form-control"
                  placeholder="student@engg.edu"
                  value={formData.email}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Password *</label>
                <input
                  type="password"
                  name="password"
                  className="form-control"
                  placeholder="Create password (min 4 chars)"
                  value={formData.password}
                  onChange={handleChange}
                  required
                />
              </div>

              <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '0.5rem' }}>
                <UserPlus size={18} /> Register Student Account
              </button>
            </form>
          )}

          <div style={{ marginTop: '1.25rem', textAlign: 'center', fontSize: '0.875rem', color: 'var(--text-muted)' }}>
            Already registered? <Link to="/login" style={{ color: 'var(--primary-color)', fontWeight: '600' }}>Login here</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
