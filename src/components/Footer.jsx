import React from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-inner">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#ffffff', fontWeight: '700' }}>
            <Search size={20} style={{ color: '#3b82f6' }} />
            <span>SmartRecover: AI-Based Campus Asset Recovery & Verification System</span>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '1.5rem', fontSize: '0.875rem' }}>
          <Link to="/" style={{ color: '#94a3b8' }}>Home</Link>
          <Link to="/about" style={{ color: '#94a3b8' }}>About Project</Link>
          <Link to="/ai-match" style={{ color: '#94a3b8' }}>AI Matching Engine</Link>
          <Link to="/admin" style={{ color: '#94a3b8' }}>Admin Dashboard</Link>
        </div>

        <div style={{ fontSize: '0.8rem', textAlign: 'right' }}>
          <p>© 2026 Engineering Project Team</p>
          <p style={{ color: '#64748b' }}>Developed with React.js & Vite</p>
        </div>
      </div>
    </footer>
  );
}
