import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import ObjectiveBadge from '../components/ObjectiveBadge';
import { ShieldCheck, Upload, CheckCircle2, FileText, X } from 'lucide-react';

export default function ClaimVerification({ currentUser, onLogout, onAddClaim }) {
  const navigate = useNavigate();
  const location = useLocation();

  // Parse itemDetails from URL query if user clicked "Claim Item" on a match
  const searchParams = new URLSearchParams(location.search);
  const initialItemDetails = searchParams.get('itemDetails') || '';

  const [formData, setFormData] = useState({
    studentName: currentUser?.name || '',
    usn: currentUser?.usn || '',
    email: currentUser?.email || '',
    phone: currentUser?.phone || '',
    itemDetails: initialItemDetails,
    proofDescription: '',
    idCardFile: null
  });

  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (currentUser) {
      setFormData(prev => ({
        ...prev,
        studentName: currentUser.name || prev.studentName,
        usn: currentUser.usn || prev.usn,
        email: currentUser.email || prev.email,
        phone: currentUser.phone || prev.phone
      }));
    }
  }, [currentUser]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleFileChange = (e) => {
    const file = e.target.files && e.target.files[0];
    if (file) {
      setFormData(prev => ({
        ...prev,
        idCardFile: file.name
      }));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const now = new Date();
    const formattedTime = now.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric' 
    }) + ' ' + now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const newClaim = {
      claimId: `CLM-${Math.floor(500 + Math.random() * 400)}`,
      studentName: formData.studentName || currentUser?.name || 'Student',
      usn: (formData.usn || currentUser?.usn || 'STUDENT').toUpperCase(),
      email: formData.email || currentUser?.email || 'student@campus.edu',
      phone: formData.phone || currentUser?.phone || '+91 98765 43210',
      itemDetails: formData.itemDetails,
      proofDescription: formData.proofDescription,
      idCardUploaded: true,
      idCardFileName: formData.idCardFile || 'Verified_Student_ID.pdf',
      dateSubmitted: now.toISOString().split('T')[0],
      timeReceived: formattedTime,
      status: 'Pending Verification',
      solutionNote: 'Claim submitted. Awaiting Admin ID verification & physical handover authorization.'
    };

    if (onAddClaim) onAddClaim(newClaim);
    setSubmitted(true);

    setTimeout(() => {
      navigate('/my-activities');
    }, 1500);
  };

  return (
    <div className="dashboard-layout">
      <Sidebar mode={currentUser?.role || 'student'} onLogout={onLogout} />

      <main className="dashboard-content">
        <div className="container" style={{ maxWidth: '750px', margin: '0' }}>
          <ObjectiveBadge objectiveNumber={3} />
          <h1 className="page-title">Claim Verification Form</h1>
          <p className="page-subtitle" style={{ marginBottom: '1.5rem' }}>
            Objective 3: Verify rightful ownership before item retrieval and official handover by Campus Security.
          </p>

          <div className="card">
            {submitted ? (
              <div style={{ textAlign: 'center', padding: '3rem 1rem' }}>
                <div style={{ 
                  width: '64px', 
                  height: '64px', 
                  backgroundColor: 'var(--success-bg)', 
                  color: 'var(--success-color)', 
                  borderRadius: '50%', 
                  display: 'flex', 
                  alignItems: 'center', 
                  justifyContent: 'center',
                  margin: '0 auto 1.25rem auto'
                }}>
                  <CheckCircle2 size={36} />
                </div>
                <h3 style={{ fontSize: '1.35rem', fontWeight: '800', marginBottom: '0.5rem' }}>
                  Ownership Claim Submitted Successfully!
                </h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.925rem', marginBottom: '1.5rem', lineHeight: '1.5' }}>
                  Your claim details and uploaded ID card proof have been forwarded to the Admin Panel. Once verified by Campus Security, your item will be released for pickup.
                </p>
                <button onClick={() => navigate('/my-activities')} className="btn btn-primary">
                  View My Claims
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit}>
                <div className="grid-2" style={{ gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Student Name *</label>
                    <input
                      type="text"
                      name="studentName"
                      className="form-control"
                      value={formData.studentName}
                      onChange={handleChange}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">University Seat Number (USN) *</label>
                    <input
                      type="text"
                      name="usn"
                      className="form-control"
                      value={formData.usn}
                      onChange={handleChange}
                      required
                    />
                  </div>
                </div>

                <div className="grid-2" style={{ gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Contact Phone *</label>
                    <input
                      type="tel"
                      name="phone"
                      className="form-control"
                      value={formData.phone}
                      onChange={handleChange}
                      placeholder="+91 98765 43210"
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Email Address *</label>
                    <input
                      type="email"
                      name="email"
                      className="form-control"
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="student@engg.edu"
                      required
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Item Details Being Claimed *</label>
                  <input
                    type="text"
                    name="itemDetails"
                    className="form-control"
                    placeholder="e.g. Blue HP Laptop Backpack (Found at Library)"
                    value={formData.itemDetails}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Ownership Proof & Unique Identifiers *</label>
                  <textarea
                    name="proofDescription"
                    rows="3"
                    className="form-control"
                    placeholder="Provide details only the real owner would know (e.g. serial number, specific contents inside, wallpaper, unique scratches, purchase receipt)..."
                    value={formData.proofDescription}
                    onChange={handleChange}
                    required
                  ></textarea>
                </div>

                {/* File Upload for ID Card Proof */}
                <div className="form-group">
                  <label className="form-label">Upload College ID Card (Proof of Identity) *</label>
                  <label 
                    htmlFor="id-card-proof-file"
                    className="file-upload-box" 
                    style={{ display: 'block', cursor: 'pointer', position: 'relative' }}
                  >
                    <Upload size={28} style={{ color: 'var(--primary-color)', marginBottom: '0.5rem' }} />
                    <p style={{ fontWeight: '600', fontSize: '0.9rem', color: 'var(--text-main)', marginBottom: '0.2rem' }}>
                      {formData.idCardFile ? `✓ Selected File: ${formData.idCardFile}` : 'Click here to upload Student ID Card (PDF / PNG / JPG)'}
                    </p>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      Required by Campus Security to authorize item handover
                    </span>
                    <input
                      id="id-card-proof-file"
                      type="file"
                      accept="image/*,application/pdf"
                      style={{ display: 'none' }}
                      onChange={handleFileChange}
                    />
                  </label>
                </div>

                <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
                  <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                    <ShieldCheck size={18} /> Submit Claim for Admin Verification
                  </button>
                  <button type="button" onClick={() => navigate(-1)} className="btn btn-secondary">
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
