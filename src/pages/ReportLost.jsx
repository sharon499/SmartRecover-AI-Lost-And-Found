import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import { FileQuestion, Upload, CheckCircle2, Clock, X, Phone, Mail, ShieldAlert, ShieldCheck } from 'lucide-react';
import { extractImageSignatureFromUrl, compressImageForStorage } from '../utils/imageMatcher';

export default function ReportLost({ 
  currentUser, 
  onLogout, 
  onAddLostItem, 
  foundItems = []
}) {
  // ADMIN ACCESS GUARD: Administrators are not allowed to submit lost item reports
  if (currentUser?.role === 'admin') {
    return (
      <div className="dashboard-layout">
        <Sidebar mode="admin" onLogout={onLogout} />
        <main className="dashboard-content">
          <div className="card" style={{ maxWidth: '640px', margin: '3.5rem auto', textAlign: 'center', padding: '3.5rem 2rem', boxShadow: 'var(--shadow-lg)' }}>
            <div style={{ 
              width: '68px', 
              height: '68px', 
              borderRadius: '50%', 
              backgroundColor: '#fef3c7', 
              color: '#d97706', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center', 
              margin: '0 auto 1.5rem auto' 
            }}>
              <ShieldAlert size={38} />
            </div>
            <h2 style={{ fontSize: '1.5rem', fontWeight: '800', marginBottom: '0.75rem', color: 'var(--text-main)' }}>
              Admin Account Restricted from Reporting
            </h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', lineHeight: '1.6', marginBottom: '2rem' }}>
              Administrators are not permitted to submit Lost Item reports. The administrative account is designated strictly for reviewing student complaints, auditing AI matches, verifying ownership claims, and authorizing asset handovers.
            </p>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem' }}>
              <Link to="/admin" className="btn btn-primary">
                <ShieldCheck size={18} /> Go to Admin Dashboard
              </Link>
              <Link to="/ai-match" className="btn btn-secondary">
                View AI Matches
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const [formData, setFormData] = useState({
    itemName: '',
    category: 'Electronics',
    description: '',
    date: new Date().toISOString().split('T')[0],
    location: '',
    reportedBy: currentUser?.name || '',
    reportedByUsn: currentUser?.usn || '',
    usn: currentUser?.usn || '',
    contactPhone: currentUser?.phone || '',
    contactEmail: currentUser?.email || '',
    department: currentUser?.department || 'Engineering',
    imageFile: null,
    imagePreview: null,
    imageSignature: null
  });

  const [submitted, setSubmitted] = useState(false);
  const [analyzingImage, setAnalyzingImage] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleImageChange = (e) => {
    const file = e.target.files && e.target.files[0];
    if (file) {
      setAnalyzingImage(true);
      const reader = new FileReader();
      reader.onloadend = async () => {
        const dataUrl = reader.result;
        const signature = await extractImageSignatureFromUrl(dataUrl);
        const storedImage = await compressImageForStorage(dataUrl);
        setFormData(prev => ({
          ...prev,
          imageFile: file.name,
          imagePreview: storedImage,
          imageSignature: signature
        }));
        setAnalyzingImage(false);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveImage = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setFormData(prev => ({
      ...prev,
      imageFile: null,
      imagePreview: null,
      imageSignature: null
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (currentUser?.role === 'admin') return;
    const itemId = `LOST-${Math.floor(100 + Math.random() * 900)}`;
    const finalImageUrl = formData.imagePreview || null;
    let finalImageSignature = formData.imageSignature || null;
    if (finalImageUrl && !finalImageSignature) {
      finalImageSignature = await extractImageSignatureFromUrl(finalImageUrl);
    }
    const now = new Date();
    const formattedTime = now.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric' 
    }) + ' ' + now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const newItem = {
      id: itemId,
      itemName: formData.itemName,
      category: formData.category,
      description: formData.description,
      date: formData.date,
      timeReceived: formattedTime,
      location: formData.location,
      reportedBy: currentUser?.name || formData.reportedBy || 'Student',
      reportedByUsn: (currentUser?.usn || formData.reportedByUsn || 'STUDENT').toUpperCase(),
      usn: (currentUser?.usn || formData.usn || 'STUDENT').toUpperCase(),
      contactPhone: formData.contactPhone || currentUser?.phone || '',
      contactEmail: formData.contactEmail || currentUser?.email || '',
      department: formData.department || currentUser?.department || 'Engineering',
      status: 'Pending Admin Verification',
      adminApproved: false,
      solutionNote: 'Complaint / report received and queued for Admin verification.',
      imageUrl: finalImageUrl,
      imageSignature: finalImageSignature
    };

    if (onAddLostItem) onAddLostItem(newItem);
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
          <h1 className="page-title">Report Lost Item / File Complaint</h1>
          <p className="page-subtitle" style={{ marginBottom: '1.5rem' }}>
            Submit details, contact information, and photo of your lost item for Admin review, live tracking, and AI matching.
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
                <h3 style={{ fontSize: '1.35rem', fontWeight: '700', marginBottom: '0.5rem' }}>
                  Lost Report Submitted to Admin Panel!
                </h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.925rem', marginBottom: '1.25rem' }}>
                  Your contact information and report have been forwarded to the Admin Complaint & Resolution Hub.
                </p>

                <button onClick={() => navigate('/my-activities')} className="btn btn-primary">
                  View in My Activities
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit}>
                <div className="grid-2" style={{ gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Item Name *</label>
                    <input
                      type="text"
                      name="itemName"
                      className="form-control"
                      placeholder="e.g. HP Blue Laptop Backpack"
                      value={formData.itemName}
                      onChange={handleChange}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Category *</label>
                    <select
                      name="category"
                      className="form-select"
                      value={formData.category}
                      onChange={handleChange}
                    >
                      <option value="Electronics">Electronics (Laptop, Phone, Earbuds)</option>
                      <option value="Bags & Luggage">Bags & Luggage</option>
                      <option value="Academic Supplies">Academic Supplies (Books, Calc)</option>
                      <option value="Personal Belongings">Personal Belongings (Watch, Wallet)</option>
                      <option value="Documents & IDs">Documents & College ID</option>
                    </select>
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Description & Key Identifiers *</label>
                  <textarea
                    name="description"
                    rows="3"
                    className="form-control"
                    placeholder="Mention color, brand, scratches, contents inside, or unique marks..."
                    value={formData.description}
                    onChange={handleChange}
                    required
                  ></textarea>
                </div>

                <div className="grid-2" style={{ gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Date Lost *</label>
                    <input
                      type="date"
                      name="date"
                      className="form-control"
                      value={formData.date}
                      onChange={handleChange}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Last Known Location *</label>
                    <input
                      type="text"
                      name="location"
                      className="form-control"
                      placeholder="e.g. Main Library 2nd Floor"
                      value={formData.location}
                      onChange={handleChange}
                      required
                    />
                  </div>
                </div>

                {/* Contact Information for Admin Direct Communication */}
                <div className="grid-2" style={{ gap: '1rem' }}>
                  <div className="form-group">
                    <label className="form-label">Contact Phone Number *</label>
                    <input
                      type="tel"
                      name="contactPhone"
                      className="form-control"
                      placeholder="+91 98765 43210"
                      value={formData.contactPhone}
                      onChange={handleChange}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Student Email Address *</label>
                    <input
                      type="email"
                      name="contactEmail"
                      className="form-control"
                      placeholder="student@engg.edu"
                      value={formData.contactEmail}
                      onChange={handleChange}
                      required
                    />
                  </div>
                </div>

                {/* Picture Upload Area with Instant Thumbnail Preview */}
                <div className="form-group">
                  <label className="form-label">Upload Picture of Item (Optional)</label>
                  <label 
                    htmlFor="lost-item-image-file" 
                    className="file-upload-box"
                    style={{ display: 'block', cursor: 'pointer', position: 'relative' }}
                  >
                    {formData.imagePreview ? (
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.75rem' }}>
                        <img 
                          src={formData.imagePreview} 
                          alt="Uploaded Preview" 
                          style={{ maxHeight: '160px', maxWidth: '100%', borderRadius: '8px', objectFit: 'contain', border: '1px solid var(--border-color)' }} 
                        />
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', justifyContent: 'center' }}>
                          <span style={{ fontSize: '0.875rem', fontWeight: '600', color: 'var(--success-color)' }}>
                            {analyzingImage ? '⏳ Analyzing pixel features...' : `✓ ${formData.imageFile}${formData.imageSignature ? ' (Visual fingerprint ready)' : ''}`}
                          </span>
                          <button 
                            type="button" 
                            className="btn btn-sm btn-secondary"
                            onClick={handleRemoveImage}
                            style={{ padding: '0.2rem 0.6rem', fontSize: '0.75rem', color: '#dc2626' }}
                          >
                            <X size={14} /> Remove Image
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <Upload size={28} style={{ color: 'var(--primary-color)', marginBottom: '0.5rem' }} />
                        <p style={{ fontWeight: '600', fontSize: '0.9rem', color: 'var(--text-main)', marginBottom: '0.2rem' }}>
                          Click here to select and upload a picture from your device
                        </p>
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          Supports PNG, JPG, JPEG, GIF, WEBP
                        </span>
                      </>
                    )}
                    <input
                      id="lost-item-image-file"
                      type="file"
                      accept="image/*"
                      style={{ display: 'none' }}
                      onChange={handleImageChange}
                    />
                  </label>
                </div>

                <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
                  <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                    <FileQuestion size={18} /> Submit Lost Report / Complaint
                  </button>
                  <button type="button" onClick={() => navigate('/dashboard')} className="btn btn-secondary">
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
