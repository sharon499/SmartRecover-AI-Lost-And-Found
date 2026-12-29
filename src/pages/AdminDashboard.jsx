import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import { StatCard } from '../components/Card';
import Table from '../components/Table';
import SolvedCaseDetails from '../components/SolvedCaseDetails';
import { 
  FileQuestion, 
  FileCheck, 
  Clock, 
  CheckCircle2, 
  ShieldCheck, 
  Check, 
  X, 
  FileText, 
  ShieldAlert, 
  Eye, 
  Calendar, 
  MapPin, 
  User, 
  Phone, 
  Mail, 
  Gift, 
  Users, 
  Cpu, 
  Sparkles, 
  Award, 
  MessageSquare, 
  Edit3, 
  ExternalLink, 
  PhoneCall, 
  Send, 
  Trash2,
  XCircle,
  HelpCircle,
  Filter,
  ArrowUpDown,
  AlertTriangle,
  Info,
  Database,
  Download,
  Upload,
  History
} from 'lucide-react';
import { CASE_STATUS } from '../services/caseService';

export default function AdminDashboard({ 
  currentUser, 
  onLogout, 
  lostItems = [], 
  foundItems = [], 
  claims = [], 
  registeredUsers = [], 
  userRewards = [], 
  aiMatches = [], 
  unmatchedReports = [],
  auditLog = [],
  dbStats = { engine: 'IndexedDB (Free Built-In Database)', dbName: 'SmartRecoverDB v1', connected: false, counts: {} },
  onExportBackup,
  onImportBackup,
  onApproveFoundItem, 
  onApproveLostItem, 
  onUpdateClaimStatus, 
  onUpdateSolutionNote, 
  onVerifyMatch,
  onRejectMatch,
  onRequestMoreInfo,
  onApproveAndReward,
  onMarkItemSolved, 
  onClearAllCases 
}) {
  const [selectedItem, setSelectedItem] = useState(null);
  const [adminTab, setAdminTab] = useState('ai_matches');
  const [editingSolutionItem, setEditingSolutionItem] = useState(null);
  const [solutionInput, setSolutionInput] = useState('');

  // Queue filtering and sorting
  const [queueFilter, setQueueFilter] = useState('ALL');
  const [queueSort, setQueueSort] = useState('CONFIDENCE');

  // Modals for Rejection & Request More Info
  const [rejectModalMatch, setRejectModalMatch] = useState(null);
  const [rejectReason, setRejectReason] = useState('Physical appearance / color finish differs upon inspection');
  const [infoModalMatch, setInfoModalMatch] = useState(null);
  const [infoInquiry, setInfoInquiry] = useState('Please provide serial number, purchase receipt, or distinctive markings.');
  const [userInfoModal, setUserInfoModal] = useState(null);

  // Build complete reporter details for the AI Matching Queue Info button
  const openUserInfoModal = (match, side) => {
    const isLost = side === 'lost';
    const item = isLost ? match.lostItem : match.foundItem;
    const rawName = isLost ? (item?.reportedBy || item?.studentName) : (item?.foundBy || item?.studentName);
    const rawUsn = (isLost ? (item?.reportedByUsn || item?.usn) : (item?.foundByUsn || item?.usn)) || '';
    const regUser = registeredUsers.find(
      (u) => rawUsn && u.usn && u.usn.toUpperCase() === rawUsn.toUpperCase()
    );

    setUserInfoModal({
      roleLabel: isLost ? 'Lost Item Reporter' : 'Found Item Reporter',
      isLost,
      matchId: match.matchId,
      reportId: item?.id || (isLost ? match.lostReportId : match.foundReportId) || 'N/A',
      name: rawName || regUser?.name || 'Student',
      usn: rawUsn ? rawUsn.toUpperCase() : (regUser?.usn || 'N/A'),
      phone: item?.contactPhone || item?.phone || regUser?.phone || '',
      email: item?.contactEmail || item?.email || regUser?.email || '',
      department: item?.department || regUser?.department || 'Not specified',
      itemName: item?.itemName || item?.name || 'N/A',
      location: item?.location || 'Not specified',
      date: item?.date || 'N/A',
      timeReceived: item?.timeReceived || '',
      status: item?.status || match.status || 'Active'
    });
  };

  // Role Protection Check: If not admin, show restricted view
  if (currentUser && currentUser.role !== 'admin') {
    return (
      <div className="dashboard-layout">
        <Sidebar mode="student" onLogout={onLogout} />
        <main className="dashboard-content">
          <div className="card" style={{ maxWidth: '600px', margin: '3rem auto', textAlign: 'center', padding: '3rem 2rem' }}>
            <ShieldAlert size={48} style={{ color: 'var(--danger-color)', margin: '0 auto 1rem auto' }} />
            <h2 style={{ fontSize: '1.5rem', fontWeight: '800', marginBottom: '0.5rem' }}>Access Restricted</h2>
            <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem' }}>
              The Admin Panel is strictly reserved for authorized campus administrative staff and campus security.
            </p>
            <Link to="/dashboard" className="btn btn-primary">
              Return to Student Dashboard
            </Link>
          </div>
        </main>
      </div>
    );
  }

  // Pending counts
  const potentialMatches = aiMatches.filter(m => m.status === CASE_STATUS.POTENTIAL_MATCH || (!m.status && !m.solved));
  const underVerifMatches = aiMatches.filter(m => m.status === CASE_STATUS.UNDER_VERIFICATION);
  const pendingApprovalMatches = aiMatches.filter(m => m.status === CASE_STATUS.PENDING_APPROVAL);
  const solvedMatches = aiMatches.filter(m => m.status === CASE_STATUS.SOLVED || m.solved);
  const rejectedMatches = aiMatches.filter(m => m.status === CASE_STATUS.REJECTED);

  const pendingFoundItems = foundItems.filter(i => !i.adminApproved);
  const pendingLostItems = lostItems.filter(i => !i.adminApproved);
  const pendingClaims = claims.filter(c => c.status && c.status.includes("Pending"));
  const approvedClaims = claims.filter(c => c.status && c.status.includes("Approved"));

  // Build unified Complaints & Solutions master dataset
  const unifiedComplaints = [
    ...lostItems.map(item => ({
      ...item,
      reportType: 'Lost Item Complaint',
      typeBadgeClass: 'badge-warning',
      studentName: item.reportedBy || 'Student',
      studentUsn: item.reportedByUsn || item.usn || 'N/A',
      phone: item.contactPhone || '+91 98765 43210',
      email: item.contactEmail || `${(item.reportedByUsn || item.usn || 'student').toLowerCase()}@student.engg.edu`,
      receivedAt: item.timeReceived || `${item.date} 10:00 AM`,
      solution: item.solutionNote || (item.status && item.status.includes("Matched") 
        ? `AI Match Found (${item.status}). Ready for student verification.` 
        : 'Scanning campus database for matches.')
    })),
    ...foundItems.map(item => ({
      ...item,
      reportType: 'Found Item Turned-In',
      typeBadgeClass: 'badge-info',
      studentName: item.foundBy || 'Student',
      studentUsn: item.foundByUsn || item.usn || 'N/A',
      phone: item.contactPhone || '+91 98765 43210',
      email: item.contactEmail || `${(item.foundByUsn || item.usn || 'student').toLowerCase()}@student.engg.edu`,
      receivedAt: item.timeReceived || `${item.date} 11:30 AM`,
      solution: item.solutionNote || (item.adminApproved 
        ? 'Verified & Handed over to Campus Security. Reward Scratch Card granted.' 
        : 'Pending physical item handover at Security Desk.')
    })),
    ...claims.map(claim => ({
      ...claim,
      id: claim.claimId,
      itemName: claim.itemDetails,
      reportType: 'Ownership Claim Dispute',
      typeBadgeClass: 'badge-success',
      studentName: claim.studentName,
      studentUsn: claim.usn,
      phone: claim.phone || '+91 98765 43210',
      email: claim.email || `${claim.usn.toLowerCase()}@student.engg.edu`,
      receivedAt: claim.timeReceived || `${claim.dateSubmitted} 02:00 PM`,
      solution: claim.solutionNote || (claim.status && claim.status.includes("Approved") 
        ? 'Claim approved. Physical asset released to verified owner.' 
        : 'Reviewing student ID card proof and serial identifiers.')
    }))
  ];

  // Filter & Sort AI Matches Queue
  const filteredMatches = aiMatches.filter(m => {
    if (queueFilter === 'ALL') return true;
    if (queueFilter === 'POTENTIAL') return m.status === CASE_STATUS.POTENTIAL_MATCH || (!m.status && !m.solved);
    if (queueFilter === 'UNDER_VERIFICATION') return m.status === CASE_STATUS.UNDER_VERIFICATION;
    if (queueFilter === 'PENDING_APPROVAL') return m.status === CASE_STATUS.PENDING_APPROVAL;
    if (queueFilter === 'SOLVED') return m.status === CASE_STATUS.SOLVED || m.solved;
    if (queueFilter === 'REJECTED') return m.status === CASE_STATUS.REJECTED;
    return true;
  });

  filteredMatches.sort((a, b) => {
    if (queueSort === 'CONFIDENCE') {
      return (b.confidenceScore || b.similarityPercentage || 0) - (a.confidenceScore || a.similarityPercentage || 0);
    }
    if (queueSort === 'CRITERIA') {
      return (b.satisfiedCriteria?.length || 0) - (a.satisfiedCriteria?.length || 0);
    }
    return new Date(b.evaluationTimestamp || 0) - new Date(a.evaluationTimestamp || 0);
  });

  const handleSaveSolution = (e) => {
    e.preventDefault();
    if (!editingSolutionItem) return;
    if (onUpdateSolutionNote) {
      onUpdateSolutionNote(editingSolutionItem.id, solutionInput);
    }
    setEditingSolutionItem(null);
    setSolutionInput('');
  };

  const handleConfirmReject = () => {
    if (!rejectModalMatch) return;
    if (onRejectMatch) {
      onRejectMatch(rejectModalMatch.matchId, rejectReason);
    }
    setRejectModalMatch(null);
  };

  const handleConfirmInfoRequest = () => {
    if (!infoModalMatch) return;
    if (onRequestMoreInfo) {
      onRequestMoreInfo(infoModalMatch.matchId, infoInquiry);
    }
    setInfoModalMatch(null);
  };

  // Helper to format criteria badge
  const renderCriteriaBadges = (criteria = []) => {
    if (!criteria || criteria.length === 0) {
      return <span className="badge badge-warning">0 Criteria Met</span>;
    }
    return criteria.map(c => {
      let bg = '#eff6ff';
      let color = '#2563eb';
      if (c.includes('Image')) { bg = '#f5f3ff'; color = '#7c3aed'; }
      if (c.includes('Description')) { bg = '#f0fdf4'; color = '#15803d'; }
      if (c.includes('Location')) { bg = '#fffbeb'; color = '#b45309'; }

      return (
        <span 
          key={c} 
          style={{ 
            fontSize: '0.725rem', 
            fontWeight: '700', 
            padding: '0.2rem 0.55rem', 
            borderRadius: '12px', 
            backgroundColor: bg, 
            color: color,
            display: 'inline-flex',
            alignItems: 'center',
            gap: '3px'
          }}
        >
          ✓ {c}
        </span>
      );
    });
  };

  // Helper for status badge
  const renderStatusBadge = (status, solved) => {
    if (solved || status === CASE_STATUS.SOLVED) {
      return <span className="badge badge-success">✓ Solved</span>;
    }
    if (status === CASE_STATUS.PENDING_APPROVAL) {
      return <span className="badge badge-info" style={{ backgroundColor: '#dbeafe', color: '#1e40af' }}>Pending Approval</span>;
    }
    if (status === CASE_STATUS.UNDER_VERIFICATION) {
      return <span className="badge badge-warning" style={{ backgroundColor: '#fef3c7', color: '#b45309' }}>Under Verification</span>;
    }
    if (status === CASE_STATUS.REJECTED) {
      return <span className="badge badge-danger" style={{ backgroundColor: '#fee2e2', color: '#b91c1c' }}>Rejected</span>;
    }
    return <span className="badge badge-primary" style={{ backgroundColor: '#f3e8ff', color: '#7c3aed' }}>Potential Match</span>;
  };

  return (
    <div className="dashboard-layout">
      <Sidebar mode="admin" onLogout={onLogout} />

      <main className="dashboard-content">
        {/* Header with Title and Reset Button */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.75rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h1 className="page-title">Admin Governance & AI Matching Center</h1>
            <p className="page-subtitle">
              Central administrative hub for multi-factor AI match auditing, side-by-side reverification, and final case authorization.
            </p>
          </div>
          {onClearAllCases && (
            <button
              onClick={() => {
                if (window.confirm("Are you sure you want to remove all registered cases and start fresh? All lost items, found items, AI matches, and claims will be wiped clean.")) {
                  onClearAllCases();
                }
              }}
              className="btn btn-outline-danger btn-sm"
              style={{ 
                display: 'flex', 
                alignItems: 'center', 
                gap: '0.4rem', 
                borderColor: '#ef4444', 
                color: '#dc2626', 
                backgroundColor: '#fef2f2', 
                fontWeight: '600',
                padding: '0.55rem 0.9rem',
                borderRadius: '8px',
                cursor: 'pointer'
              }}
              title="Remove all registered cases and start fresh from zero cases"
            >
              <Trash2 size={15} /> Clear All Cases (Start Fresh)
            </button>
          )}
        </div>

        {/* Live Admin Metric Cards */}
        <div className="grid-4" style={{ marginBottom: '2rem' }}>
          <StatCard label="Potential Matches Identified" value={potentialMatches.length} icon={<Cpu />} color="purple" />
          <StatCard label="Awaiting Final Approval" value={pendingApprovalMatches.length} icon={<ShieldCheck />} color="blue" />
          <StatCard label="Solved & Retrieved Cases" value={solvedMatches.length} icon={<CheckCircle2 />} color="green" />
          <StatCard label="Total Campus Inquiries" value={unifiedComplaints.length} icon={<MessageSquare />} color="amber" />
        </div>

        {/* Navigation Tabs for Admin Sections */}
        <div className="tab-navigation">
          <button 
            className={`tab-btn ${adminTab === 'ai_matches' ? 'active' : ''}`}
            onClick={() => setAdminTab('ai_matches')}
          >
            <Cpu size={18} style={{ color: '#8b5cf6' }} />
            <span>AI Matches Queue</span>
            {potentialMatches.length > 0 && (
              <span className="tab-counter" style={{ backgroundColor: '#8b5cf6', color: '#fff' }}>
                {potentialMatches.length}
              </span>
            )}
          </button>

          <button 
            className={`tab-btn ${adminTab === 'complaints_hub' ? 'active' : ''}`}
            onClick={() => setAdminTab('complaints_hub')}
          >
            <MessageSquare size={18} style={{ color: '#2563eb' }} />
            <span>Complaint & Solution Hub (Reverification)</span>
            {(potentialMatches.length + underVerifMatches.length) > 0 && (
              <span className="tab-counter" style={{ backgroundColor: '#2563eb', color: '#fff' }}>
                {potentialMatches.length + underVerifMatches.length}
              </span>
            )}
          </button>

          <button 
            className={`tab-btn ${adminTab === 'approvals' ? 'active' : ''}`}
            onClick={() => setAdminTab('approvals')}
          >
            <ShieldCheck size={18} style={{ color: '#16a34a' }} />
            <span>Pending Approvals Queue</span>
            {pendingApprovalMatches.length > 0 && (
              <span className="tab-counter" style={{ backgroundColor: '#16a34a', color: '#fff' }}>
                {pendingApprovalMatches.length}
              </span>
            )}
          </button>

          <button 
            className={`tab-btn ${adminTab === 'students' ? 'active' : ''}`}
            onClick={() => setAdminTab('students')}
          >
            <Users size={18} />
            <span>Students Directory ({registeredUsers.length})</span>
          </button>

          <button 
            className={`tab-btn ${adminTab === 'rewards' ? 'active' : ''}`}
            onClick={() => setAdminTab('rewards')}
          >
            <Award size={18} />
            <span>Issued Rewards ({userRewards.length})</span>
          </button>

          <button 
            className={`tab-btn ${adminTab === 'database_history' ? 'active' : ''}`}
            onClick={() => setAdminTab('database_history')}
          >
            <Database size={18} style={{ color: '#0284c7' }} />
            <span>Solved Records & Database</span>
            {solvedMatches.length > 0 && (
              <span className="tab-counter" style={{ backgroundColor: '#dcfce7', color: '#15803d' }}>
                {solvedMatches.length}
              </span>
            )}
          </button>
        </div>

        {/* ===================================================================
            TAB 1: AI MATCHING QUEUE (RANKED POTENTIAL MATCHES & MATCH NOT FOUND)
            =================================================================== */}
        {adminTab === 'ai_matches' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            {/* Control Bar: Filter Pills & Sorting */}
            <div className="card" style={{ borderTop: '4px solid #8b5cf6', padding: '1.25rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                <div>
                  <h3 style={{ fontSize: '1.2rem', fontWeight: '800', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                    <Cpu size={22} style={{ color: '#8b5cf6' }} />
                    AI Matching Queue — Ranked Potential Matches ({filteredMatches.length})
                  </h3>
                  <p style={{ fontSize: '0.825rem', color: 'var(--text-muted)' }}>
                    Evaluated using Image (50%), Description (35%), and Location (15%). Matches qualify strictly when meeting $\ge 2$ independent criteria.
                  </p>
                </div>

                {/* Sort selector */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <ArrowUpDown size={15} style={{ color: 'var(--text-muted)' }} />
                  <span style={{ fontSize: '0.8rem', fontWeight: '600' }}>Sort by:</span>
                  <select 
                    value={queueSort} 
                    onChange={(e) => setQueueSort(e.target.value)}
                    style={{ padding: '0.4rem 0.6rem', borderRadius: '6px', border: '1px solid var(--border-color)', fontSize: '0.825rem' }}
                  >
                    <option value="CONFIDENCE">Match Confidence (High to Low)</option>
                    <option value="CRITERIA">Criteria Satisfied (Most First)</option>
                    <option value="DATE">Evaluation Date (Newest)</option>
                  </select>
                </div>
              </div>

              {/* Filter Pills */}
              <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem', flexWrap: 'wrap' }}>
                <button 
                  onClick={() => setQueueFilter('ALL')} 
                  className={`btn btn-sm ${queueFilter === 'ALL' ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ fontSize: '0.785rem', padding: '0.3rem 0.7rem' }}
                >
                  All Matches ({aiMatches.length})
                </button>
                <button 
                  onClick={() => setQueueFilter('POTENTIAL')} 
                  className={`btn btn-sm ${queueFilter === 'POTENTIAL' ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ fontSize: '0.785rem', padding: '0.3rem 0.7rem' }}
                >
                  Potential Matches ({potentialMatches.length})
                </button>
                <button 
                  onClick={() => setQueueFilter('UNDER_VERIFICATION')} 
                  className={`btn btn-sm ${queueFilter === 'UNDER_VERIFICATION' ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ fontSize: '0.785rem', padding: '0.3rem 0.7rem' }}
                >
                  Under Verification ({underVerifMatches.length})
                </button>
                <button 
                  onClick={() => setQueueFilter('PENDING_APPROVAL')} 
                  className={`btn btn-sm ${queueFilter === 'PENDING_APPROVAL' ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ fontSize: '0.785rem', padding: '0.3rem 0.7rem' }}
                >
                  Pending Approval ({pendingApprovalMatches.length})
                </button>
                <button 
                  onClick={() => setQueueFilter('SOLVED')} 
                  className={`btn btn-sm ${queueFilter === 'SOLVED' ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ fontSize: '0.785rem', padding: '0.3rem 0.7rem' }}
                >
                  Solved ({solvedMatches.length})
                </button>
                <button 
                  onClick={() => setQueueFilter('REJECTED')} 
                  className={`btn btn-sm ${queueFilter === 'REJECTED' ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ fontSize: '0.785rem', padding: '0.3rem 0.7rem' }}
                >
                  Rejected ({rejectedMatches.length})
                </button>
                <button 
                  onClick={() => setQueueFilter('UNMATCHED')} 
                  className={`btn btn-sm ${queueFilter === 'UNMATCHED' ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ fontSize: '0.785rem', padding: '0.3rem 0.7rem', borderColor: '#f59e0b', color: queueFilter === 'UNMATCHED' ? '#fff' : '#b45309' }}
                >
                  Match Not Found ({unmatchedReports.length})
                </button>
              </div>
            </div>

            {/* UNMATCHED REPORTS VIEW */}
            {queueFilter === 'UNMATCHED' ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {unmatchedReports.length === 0 ? (
                  <div className="card" style={{ textAlign: 'center', padding: '3rem 1.5rem' }}>
                    <CheckCircle2 size={36} style={{ color: '#16a34a', margin: '0 auto 0.75rem auto' }} />
                    <h3 style={{ fontSize: '1.2rem', fontWeight: '700' }}>No Unmatched Reports</h3>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                      All current reports either have matching candidates or no reports are logged yet.
                    </p>
                  </div>
                ) : (
                  unmatchedReports.map((report) => (
                    <div 
                      key={report.reportId} 
                      className="card"
                      style={{ borderLeft: '5px solid #f59e0b', backgroundColor: '#fffbeb', padding: '1.25rem' }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <AlertTriangle size={18} style={{ color: '#d97706' }} />
                          <strong style={{ fontSize: '1rem', color: '#92400e' }}>{report.reportId} — {report.item?.itemName}</strong>
                          <span className="badge badge-warning" style={{ backgroundColor: '#fef3c7', color: '#b45309', fontWeight: '700' }}>
                            Status: Match Not Found
                          </span>
                        </div>
                        <span style={{ fontSize: '0.8rem', color: '#b45309' }}>
                          {report.type} • {report.item?.date}
                        </span>
                      </div>

                      <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
                        {report.item?.imageUrl ? (
                          <img src={report.item.imageUrl} alt={report.item.itemName} className="item-thumbnail" style={{ width: '60px', height: '60px' }} />
                        ) : (
                          <div className="item-thumbnail" style={{ width: '60px', height: '60px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#fde68a', fontSize: '0.65rem', color: '#92400e' }}>No Photo</div>
                        )}
                        <div style={{ flex: 1, fontSize: '0.85rem' }}>
                          <p style={{ color: '#78350f', marginBottom: '0.25rem' }}><strong>Description:</strong> "{report.item?.description}"</p>
                          <p style={{ color: '#78350f', marginBottom: '0.25rem' }}><strong>Location:</strong> {report.item?.location}</p>
                          <p style={{ color: '#92400e', marginTop: '0.4rem', fontStyle: 'italic' }}>
                            🔍 <strong>AI Evaluation Note:</strong> {report.reason}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            ) : (
              /* MATCH CARDS LIST */
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                {filteredMatches.length === 0 ? (
                  <div className="card" style={{ textAlign: 'center', padding: '3rem 1.5rem', maxWidth: '650px', margin: '1rem auto' }}>
                    <CheckCircle2 size={36} style={{ color: '#16a34a', margin: '0 auto 0.75rem auto' }} />
                    <h3 style={{ fontSize: '1.25rem', fontWeight: '800', marginBottom: '0.4rem' }}>
                      No Matches Under Selected Filter
                    </h3>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                      No candidate matches match the current filter criteria ({queueFilter}).
                    </p>
                  </div>
                ) : (
                  filteredMatches.map((match) => {
                    const confidence = match.confidenceScore ?? match.similarityPercentage ?? 0;
                    const evalTime = match.evaluationTimestamp 
                      ? new Date(match.evaluationTimestamp).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) 
                      : 'Recent';

                    return (
                      <div 
                        key={match.matchId} 
                        className="card"
                        style={{ 
                          borderLeft: `5px solid ${match.status === CASE_STATUS.SOLVED || match.solved ? '#16a34a' : match.status === CASE_STATUS.REJECTED ? '#dc2626' : '#8b5cf6'}`,
                          backgroundColor: '#ffffff',
                          padding: '1.5rem',
                          boxShadow: 'var(--shadow-sm)'
                        }}
                      >
                        {/* Header Row: IDs, Confidence, Status */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                            <div style={{ padding: '0.5rem', backgroundColor: '#f3e8ff', color: '#8b5cf6', borderRadius: '8px' }}>
                              <Cpu size={22} />
                            </div>
                            <div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <h4 style={{ fontSize: '1.1rem', fontWeight: '800', margin: 0 }}>Match ID: {match.matchId}</h4>
                                {renderStatusBadge(match.status, match.solved)}
                              </div>
                              <span style={{ fontSize: '0.785rem', color: 'var(--text-muted)' }}>
                                Lost: <strong>{match.lostReportId || match.lostItem?.id}</strong> • Found: <strong>{match.foundReportId || match.foundItem?.id}</strong> • Evaluated: {evalTime}
                              </span>
                            </div>
                          </div>

                          <div style={{ textAlign: 'right' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                              <span style={{ fontSize: '1.45rem', fontWeight: '800', color: confidence >= 80 ? 'var(--success-color)' : '#d97706' }}>
                                {confidence}% Confidence
                              </span>
                            </div>
                            <div className="progress-bar-container" style={{ width: '130px', height: '6px' }}>
                              <div 
                                className="progress-bar-fill progress-high" 
                                style={{ width: `${confidence}%`, backgroundColor: confidence >= 80 ? '#16a34a' : '#d97706' }}
                              />
                            </div>
                          </div>
                        </div>

                        {/* Side-by-Side Comparison Box */}
                        <div className="grid-2" style={{ backgroundColor: '#f8fafc', border: '1px solid var(--border-color)', padding: '1.15rem', borderRadius: '8px', marginBottom: '1.15rem' }}>
                          {/* Lost Item Details */}
                          <div style={{ display: 'flex', gap: '0.85rem', alignItems: 'flex-start' }}>
                            {match.lostItem?.imageUrl ? (
                              <img src={match.lostItem.imageUrl} alt={match.lostItem.name} className="item-thumbnail" />
                            ) : (
                              <div className="item-thumbnail" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#e2e8f0', fontSize: '0.7rem', color: '#64748b' }}>No Photo</div>
                            )}
                            <div style={{ flex: 1, fontSize: '0.825rem' }}>
                              <span className="badge badge-warning" style={{ fontSize: '0.7rem', marginBottom: '0.25rem' }}>Reported Lost</span>
                              <h4 style={{ fontSize: '0.95rem', fontWeight: '700', marginBottom: '0.2rem' }}>{match.lostItem?.itemName || match.lostItem?.name}</h4>
                              <p style={{ color: 'var(--text-muted)', margin: '0 0 0.2rem 0' }}>📍 {match.lostItem?.location}</p>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap', margin: '0 0 0.4rem 0' }}>
                                <span style={{ color: 'var(--text-muted)' }}>
                                  👤 <strong>{match.lostItem?.reportedBy || 'Student'}</strong>
                                </span>
                                <button
                                  type="button"
                                  onClick={() => openUserInfoModal(match, 'lost')}
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '0.2rem',
                                    padding: '0.12rem 0.45rem',
                                    fontSize: '0.7rem',
                                    fontWeight: '700',
                                    color: '#1d4ed8',
                                    backgroundColor: '#eff6ff',
                                    border: '1px solid #bfdbfe',
                                    borderRadius: '9999px',
                                    cursor: 'pointer'
                                  }}
                                  title="View lost item reporter details"
                                >
                                  <Info size={11} /> Info
                                </button>
                              </div>
                              <div style={{ padding: '0.4rem 0.6rem', backgroundColor: '#ffffff', borderRadius: '6px', border: '1px solid #e2e8f0', color: '#334155' }}>
                                <strong>Description:</strong> "{match.lostItem?.description || 'N/A'}"
                              </div>
                            </div>
                          </div>

                          {/* Found Item Details */}
                          <div style={{ display: 'flex', gap: '0.85rem', borderLeft: '1px solid var(--border-color)', paddingLeft: '0.85rem', alignItems: 'flex-start' }}>
                            {match.foundItem?.imageUrl ? (
                              <img src={match.foundItem.imageUrl} alt={match.foundItem.name} className="item-thumbnail" />
                            ) : (
                              <div className="item-thumbnail" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#e2e8f0', fontSize: '0.7rem', color: '#64748b' }}>No Photo</div>
                            )}
                            <div style={{ flex: 1, fontSize: '0.825rem' }}>
                              <span className="badge badge-info" style={{ fontSize: '0.7rem', marginBottom: '0.25rem' }}>Reported Found</span>
                              <h4 style={{ fontSize: '0.95rem', fontWeight: '700', marginBottom: '0.2rem' }}>{match.foundItem?.itemName || match.foundItem?.name}</h4>
                              <p style={{ color: 'var(--text-muted)', margin: '0 0 0.2rem 0' }}>📍 {match.foundItem?.location}</p>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap', margin: '0 0 0.4rem 0' }}>
                                <span style={{ color: 'var(--text-muted)' }}>
                                  👤 <strong>{match.foundItem?.foundBy || 'Student'}</strong>
                                </span>
                                <button
                                  type="button"
                                  onClick={() => openUserInfoModal(match, 'found')}
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '0.2rem',
                                    padding: '0.12rem 0.45rem',
                                    fontSize: '0.7rem',
                                    fontWeight: '700',
                                    color: '#047857',
                                    backgroundColor: '#ecfdf5',
                                    border: '1px solid #a7f3d0',
                                    borderRadius: '9999px',
                                    cursor: 'pointer'
                                  }}
                                  title="View found item reporter details"
                                >
                                  <Info size={11} /> Info
                                </button>
                              </div>
                              <div style={{ padding: '0.4rem 0.6rem', backgroundColor: '#ffffff', borderRadius: '6px', border: '1px solid #e2e8f0', color: '#334155' }}>
                                <strong>Description:</strong> "{match.foundItem?.description || 'N/A'}"
                              </div>
                            </div>
                          </div>

                          {/* AI Scores & Criteria Breakdown Bar */}
                          <div style={{ gridColumn: 'span 2', marginTop: '0.5rem', paddingTop: '0.65rem', borderTop: '1px dashed var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.65rem' }}>
                            <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
                              <span style={{ fontSize: '0.785rem', fontWeight: '700', color: '#475569' }}>Calculated Scores:</span>
                              <span style={{ fontSize: '0.785rem', padding: '0.15rem 0.5rem', borderRadius: '4px', backgroundColor: '#f1f5f9' }}>
                                📸 Image: <strong>{match.imageScore !== null && match.imageScore !== undefined ? `${match.imageScore}%` : 'N/A'}</strong>
                              </span>
                              <span style={{ fontSize: '0.785rem', padding: '0.15rem 0.5rem', borderRadius: '4px', backgroundColor: '#f1f5f9' }}>
                                📝 Description: <strong>{match.descriptionScore ?? 0}%</strong>
                              </span>
                              <span style={{ fontSize: '0.785rem', padding: '0.15rem 0.5rem', borderRadius: '4px', backgroundColor: '#f1f5f9' }}>
                                📍 Location: <strong>{match.locationScore !== null && match.locationScore !== undefined ? `${match.locationScore}%` : 'N/A'}</strong>
                              </span>
                            </div>

                            <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
                              <span style={{ fontSize: '0.785rem', fontWeight: '700', color: '#475569' }}>Criteria Met:</span>
                              {renderCriteriaBadges(match.satisfiedCriteria)}
                            </div>
                          </div>
                        </div>

                        {/* Card Action Footer */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
                          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                            {match.status === CASE_STATUS.SOLVED || match.solved ? (
                              <span style={{ color: '#16a34a', fontWeight: '700' }}>✓ Case officially Solved and displayed on public AI Matching page</span>
                            ) : match.status === CASE_STATUS.REJECTED ? (
                              <span style={{ color: '#dc2626', fontWeight: '700' }}>✕ Rejected by Admin: {match.rejectionReason}</span>
                            ) : match.status === CASE_STATUS.PENDING_APPROVAL ? (
                              <span style={{ color: '#2563eb', fontWeight: '700' }}>Verified by {match.verifiedBy}. Ready for final authorization.</span>
                            ) : (
                              <span>Awaiting Administrator Reverification in Complaint Hub</span>
                            )}
                          </div>

                          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                            <button 
                              onClick={() => setSelectedItem({ ...match, type: 'AI Match Inspection' })}
                              className="btn btn-secondary btn-sm"
                            >
                              <Eye size={13} style={{ marginRight: '3px' }} /> Inspect Details
                            </button>

                            {/* Potential Match Actions */}
                            {(match.status === CASE_STATUS.POTENTIAL_MATCH || (!match.status && !match.solved)) && (
                              <>
                                <button 
                                  onClick={() => setRejectModalMatch(match)}
                                  className="btn btn-outline-danger btn-sm"
                                  style={{ borderColor: '#ef4444', color: '#dc2626' }}
                                >
                                  <XCircle size={13} /> Reject
                                </button>
                                <button 
                                  onClick={() => {
                                    if (onVerifyMatch) onVerifyMatch(match.matchId);
                                    setAdminTab('approvals');
                                  }}
                                  className="btn btn-primary btn-sm"
                                  style={{ backgroundColor: '#2563eb', borderColor: '#1d4ed8' }}
                                >
                                  <ShieldCheck size={13} /> Verify Match
                                </button>
                              </>
                            )}

                            {/* Pending Approval Action */}
                            {match.status === CASE_STATUS.PENDING_APPROVAL && (
                              <button 
                                onClick={() => {
                                  if (onApproveAndReward) onApproveAndReward(match.matchId);
                                }}
                                className="btn btn-success btn-sm"
                                style={{ backgroundColor: '#15803d', borderColor: '#166534', fontWeight: '700' }}
                              >
                                <Gift size={13} /> Approve & Reward
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>
        )}

        {/* ===================================================================
            TAB 2: COMPLAINT AND SOLUTION HUB (ADMIN REVERIFICATION)
            =================================================================== */}
        {adminTab === 'complaints_hub' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>
            {/* Section A: Potential Matches Awaiting Admin Reverification */}
            <div className="card" style={{ borderTop: '4px solid #2563eb', padding: '1.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
                <div>
                  <h3 style={{ fontSize: '1.25rem', fontWeight: '800', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <ShieldCheck size={22} style={{ color: '#2563eb' }} />
                    Complaint & Solution Hub — Side-by-Side Admin Reverification ({potentialMatches.length + underVerifMatches.length})
                  </h3>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                    Carefully review user descriptions, photos, and location evidence before confirming match validity.
                  </p>
                </div>
                <span className="badge badge-info">
                  {potentialMatches.length} Pending Reverification
                </span>
              </div>

              {potentialMatches.length === 0 && underVerifMatches.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '2.5rem 1rem', backgroundColor: '#f8fafc', borderRadius: '8px' }}>
                  <CheckCircle2 size={32} style={{ color: '#16a34a', margin: '0 auto 0.5rem auto' }} />
                  <h4 style={{ fontSize: '1.1rem', fontWeight: '700' }}>All Candidate Matches Reviewed</h4>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                    There are no potential matches awaiting administrator verification right now.
                  </p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                  {[...potentialMatches, ...underVerifMatches].map((match) => (
                    <div 
                      key={match.matchId}
                      style={{ border: '1px solid #cbd5e1', borderRadius: '8px', padding: '1.25rem', backgroundColor: '#ffffff' }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                        <div>
                          <strong style={{ fontSize: '1.05rem', color: '#1e293b' }}>Match ID: {match.matchId}</strong>
                          <span style={{ marginLeft: '8px', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                            Confidence: <strong>{match.confidenceScore || match.similarityPercentage}%</strong>
                          </span>
                        </div>
                        <div style={{ display: 'flex', gap: '0.4rem' }}>
                          {renderCriteriaBadges(match.satisfiedCriteria)}
                        </div>
                      </div>

                      {/* Side-by-side Evidence Box */}
                      <div className="grid-2" style={{ gap: '1rem', backgroundColor: '#f8fafc', padding: '1rem', borderRadius: '8px', marginBottom: '1rem' }}>
                        <div>
                          <span className="badge badge-warning" style={{ fontSize: '0.7rem' }}>Lost Report Details</span>
                          <h4 style={{ fontSize: '0.95rem', fontWeight: '700', marginTop: '0.35rem' }}>{match.lostItem?.itemName || match.lostItem?.name}</h4>
                          {match.lostItem?.imageUrl && (
                            <img src={match.lostItem.imageUrl} alt="Lost" style={{ width: '100%', maxHeight: '160px', objectFit: 'cover', borderRadius: '6px', margin: '0.5rem 0' }} />
                          )}
                          <p style={{ fontSize: '0.825rem', color: 'var(--text-muted)', margin: '0.2rem 0' }}>📍 Location: {match.lostItem?.location}</p>
                          <p style={{ fontSize: '0.825rem', color: 'var(--text-muted)', margin: '0.2rem 0' }}>👤 Reported By: {match.lostItem?.reportedBy} ({match.lostItem?.reportedByUsn || match.lostItem?.usn})</p>
                          <div style={{ marginTop: '0.4rem', padding: '0.5rem', backgroundColor: '#fff', borderRadius: '6px', border: '1px solid #e2e8f0', fontSize: '0.8rem' }}>
                            <strong>Description:</strong> "{match.lostItem?.description}"
                          </div>
                        </div>

                        <div style={{ borderLeft: '1px solid #e2e8f0', paddingLeft: '1rem' }}>
                          <span className="badge badge-info" style={{ fontSize: '0.7rem' }}>Found Report Details</span>
                          <h4 style={{ fontSize: '0.95rem', fontWeight: '700', marginTop: '0.35rem' }}>{match.foundItem?.itemName || match.foundItem?.name}</h4>
                          {match.foundItem?.imageUrl && (
                            <img src={match.foundItem.imageUrl} alt="Found" style={{ width: '100%', maxHeight: '160px', objectFit: 'cover', borderRadius: '6px', margin: '0.5rem 0' }} />
                          )}
                          <p style={{ fontSize: '0.825rem', color: 'var(--text-muted)', margin: '0.2rem 0' }}>📍 Location: {match.foundItem?.location}</p>
                          <p style={{ fontSize: '0.825rem', color: 'var(--text-muted)', margin: '0.2rem 0' }}>👤 Found By: {match.foundItem?.foundBy} ({match.foundItem?.foundByUsn || match.foundItem?.usn})</p>
                          <div style={{ marginTop: '0.4rem', padding: '0.5rem', backgroundColor: '#fff', borderRadius: '6px', border: '1px solid #e2e8f0', fontSize: '0.8rem' }}>
                            <strong>Description:</strong> "{match.foundItem?.description}"
                          </div>
                        </div>
                      </div>

                      {/* Admin Decision Actions */}
                      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
                        <button 
                          onClick={() => setInfoModalMatch(match)}
                          className="btn btn-secondary btn-sm"
                        >
                          <HelpCircle size={14} /> Request More Information
                        </button>

                        <button 
                          onClick={() => setRejectModalMatch(match)}
                          className="btn btn-outline-danger btn-sm"
                          style={{ borderColor: '#ef4444', color: '#dc2626' }}
                        >
                          <XCircle size={14} /> Reject Match
                        </button>

                        <button 
                          onClick={() => {
                            if (onVerifyMatch) onVerifyMatch(match.matchId);
                            setAdminTab('approvals');
                          }}
                          className="btn btn-primary btn-sm"
                          style={{ backgroundColor: '#2563eb', borderColor: '#1d4ed8', fontWeight: '700' }}
                        >
                          <CheckCircle2 size={14} /> Verify Match & Move to Pending Approval
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Section B: Master Complaints & Solutions Hub Table */}
            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
                <div>
                  <h3 style={{ fontSize: '1.15rem', fontWeight: '800' }}>All Student Inquiries & Direct Contacts</h3>
                  <p style={{ fontSize: '0.825rem', color: 'var(--text-muted)' }}>
                    Direct logs of student phone numbers, email addresses, and case solutions.
                  </p>
                </div>
                <span className="badge badge-info">{unifiedComplaints.length} Total Records</span>
              </div>
              <Table 
                columns={[
                  { header: "Record ID", accessor: "id" },
                  { 
                    header: "Type", 
                    accessor: "reportType",
                    render: (row) => <span className={`badge ${row.typeBadgeClass}`}>{row.reportType}</span>
                  },
                  { header: "Asset Title", accessor: "itemName" },
                  { header: "Student Name", render: (row) => <strong>{row.studentName}</strong> },
                  { header: "Student USN", accessor: "studentUsn" },
                  { 
                    header: "Phone Number", 
                    render: (row) => (
                      <a href={`tel:${row.phone}`} style={{ color: '#16a34a', fontWeight: '600', textDecoration: 'none', fontSize: '0.85rem' }}>
                        <Phone size={13} style={{ display: 'inline', marginRight: '3px' }} />{row.phone}
                      </a>
                    )
                  },
                  { 
                    header: "Solution Note", 
                    render: (row) => (
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        {row.solutionNote || row.solution || 'Active'}
                      </span>
                    )
                  }
                ]} 
                data={unifiedComplaints} 
                emptyMessage="No complaints or inquiries logged yet." 
              />
            </div>
          </div>
        )}

        {/* ===================================================================
            TAB 3: PENDING APPROVAL QUEUE (FINAL APPROVE & REWARD WORKFLOW)
            =================================================================== */}
        {adminTab === 'approvals' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            {/* Verified Matches Awaiting Final Approval & Reward */}
            <div className="card" style={{ borderTop: '4px solid #16a34a', padding: '1.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
                <div>
                  <h3 style={{ fontSize: '1.25rem', fontWeight: '800', color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <ShieldCheck size={22} style={{ color: '#16a34a' }} />
                    Verified Cases Awaiting Final Approval & Reward ({pendingApprovalMatches.length})
                  </h3>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                    These cases have passed administrator reverification. Clicking "Approve & Reward" marks the case as Solved, issues the Good Samaritan reward voucher, and publishes it to the public AI Matching showcase.
                  </p>
                </div>
                <span className="badge badge-success">
                  {pendingApprovalMatches.length} Ready for Final Approval
                </span>
              </div>

              {pendingApprovalMatches.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '3rem 1.5rem', backgroundColor: '#f8fafc', borderRadius: '8px' }}>
                  <CheckCircle2 size={36} style={{ color: '#16a34a', margin: '0 auto 0.75rem auto' }} />
                  <h4 style={{ fontSize: '1.15rem', fontWeight: '700' }}>No Verified Cases Awaiting Approval</h4>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                    Cases will appear here once an administrator reverifies a potential match in the Complaint & Solution Hub.
                  </p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                  {pendingApprovalMatches.map((match) => (
                    <div 
                      key={match.matchId}
                      style={{ border: '2px solid #bbf7d0', borderRadius: '8px', padding: '1.25rem', backgroundColor: '#f0fdf4' }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                        <div>
                          <strong style={{ fontSize: '1.05rem', color: '#14532d' }}>Case ID: {match.matchId}</strong>
                          <span className="badge badge-info" style={{ marginLeft: '8px' }}>Verified by {match.verifiedBy || 'Admin'}</span>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <span style={{ fontSize: '1.1rem', fontWeight: '800', color: '#15803d' }}>
                            {match.confidenceScore || match.similarityPercentage}% Match Confidence
                          </span>
                        </div>
                      </div>

                      <div className="grid-2" style={{ gap: '1rem', backgroundColor: '#ffffff', padding: '1rem', borderRadius: '8px', marginBottom: '1rem', border: '1px solid #dcfce7' }}>
                        <div>
                          <span className="badge badge-warning" style={{ fontSize: '0.7rem' }}>Lost Item</span>
                          <h4 style={{ fontSize: '0.95rem', fontWeight: '700', marginTop: '0.25rem' }}>{match.lostItem?.itemName || match.lostItem?.name}</h4>
                          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Owner: {match.lostItem?.reportedBy}</p>
                          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Location: {match.lostItem?.location}</p>
                        </div>
                        <div style={{ borderLeft: '1px solid #e2e8f0', paddingLeft: '1rem' }}>
                          <span className="badge badge-info" style={{ fontSize: '0.7rem' }}>Found Item</span>
                          <h4 style={{ fontSize: '0.95rem', fontWeight: '700', marginTop: '0.25rem' }}>{match.foundItem?.itemName || match.foundItem?.name}</h4>
                          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Found By: {match.foundItem?.foundBy}</p>
                          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Location: {match.foundItem?.location}</p>
                        </div>
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
                        <span style={{ fontSize: '0.8rem', color: '#166534' }}>
                          ✓ Ready for official closure, retrieval release, and founder voucher dispatch.
                        </span>

                        <button 
                          onClick={() => {
                            if (onApproveAndReward) onApproveAndReward(match.matchId);
                          }}
                          className="btn btn-success"
                          style={{ backgroundColor: '#15803d', borderColor: '#166534', fontWeight: '800', padding: '0.55rem 1.25rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}
                        >
                          <Gift size={16} /> Approve & Reward
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Other Pending Queues (Claims & Raw Reports) */}
            <div className="grid-2" style={{ gap: '1.5rem' }}>
              {/* Pending Found Reports */}
              <div className="card">
                <h4 style={{ fontSize: '1rem', fontWeight: '700', marginBottom: '0.75rem' }}>
                  Raw Found Reports Awaiting Desk Handover ({pendingFoundItems.length})
                </h4>
                {pendingFoundItems.length === 0 ? (
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>No pending found reports.</p>
                ) : (
                  pendingFoundItems.map(item => (
                    <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid #f1f5f9' }}>
                      <div>
                        <strong>{item.itemName}</strong>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{item.location} • {item.foundBy}</div>
                      </div>
                      <button 
                        onClick={() => onApproveFoundItem && onApproveFoundItem(item)}
                        className="btn btn-primary btn-sm"
                        style={{ fontSize: '0.75rem' }}
                      >
                        Accept Deposit
                      </button>
                    </div>
                  ))
                )}
              </div>

              {/* Pending Lost Complaints */}
              <div className="card">
                <h4 style={{ fontSize: '1rem', fontWeight: '700', marginBottom: '0.75rem' }}>
                  Raw Lost Complaints ({pendingLostItems.length})
                </h4>
                {pendingLostItems.length === 0 ? (
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>No pending lost complaints.</p>
                ) : (
                  pendingLostItems.map(item => (
                    <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid #f1f5f9' }}>
                      <div>
                        <strong>{item.itemName}</strong>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{item.location} • {item.reportedBy}</div>
                      </div>
                      <button 
                        onClick={() => onApproveLostItem && onApproveLostItem(item)}
                        className="btn btn-secondary btn-sm"
                        style={{ fontSize: '0.75rem' }}
                      >
                        Approve Report
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* ===================================================================
            TAB 4: REGISTERED STUDENTS DIRECTORY
            =================================================================== */}
        {adminTab === 'students' && (
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <div>
                <h3 style={{ fontSize: '1.2rem', fontWeight: '700' }}>Campus Student & Staff Directory</h3>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                  All accounts registered on SmartRecover with verified USNs, direct phone numbers, and emails.
                </p>
              </div>
              <span className="badge badge-info">{registeredUsers.length} Users</span>
            </div>
            <Table 
              columns={[
                { header: "User ID", accessor: "id" },
                { header: "Full Name", render: (row) => <strong>{row.name}</strong> },
                { header: "USN / Staff ID", accessor: "usn" },
                { header: "Department", accessor: "department" },
                { 
                  header: "Email", 
                  render: (row) => (
                    <a href={`mailto:${row.email}`} style={{ color: '#2563eb', textDecoration: 'none' }}>
                      <Mail size={13} style={{ display: 'inline', marginRight: '3px' }} />{row.email}
                    </a>
                  )
                },
                { 
                  header: "Phone", 
                  render: (row) => (
                    <a href={`tel:${row.phone}`} style={{ color: '#16a34a', textDecoration: 'none' }}>
                      <Phone size={13} style={{ display: 'inline', marginRight: '3px' }} />{row.phone}
                    </a>
                  )
                },
                { header: "Role", render: (row) => <span className={`badge ${row.role === 'admin' ? 'badge-info' : 'badge-warning'}`}>{row.role}</span> }
              ]} 
              data={registeredUsers} 
            />
          </div>
        )}

        {/* ===================================================================
            TAB 5: REWARDS LEDGER
            =================================================================== */}
        {adminTab === 'rewards' && (
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <div>
                <h3 style={{ fontSize: '1.2rem', fontWeight: '700' }}>Campus Contributor Rewards & Voucher Audit</h3>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                  Good Samaritan scratch cards granted to students upon Admin verification and retrieval.
                </p>
              </div>
              <span className="badge badge-warning">{userRewards.length} Vouchers Issued</span>
            </div>
            <Table 
              columns={[
                { header: "Reward ID", accessor: "id" },
                { header: "Coupon Code", render: (row) => <code style={{ fontWeight: '700', color: '#b45309' }}>{row.code}</code> },
                { header: "Voucher Title", accessor: "title" },
                { header: "Discount Value", accessor: "discount" },
                { header: "Issued to Student USN", render: (row) => <strong>{row.awardedToUsn || row.usn}</strong> },
                { header: "For Item Turned In", render: (row) => row.itemReported || 'Campus Asset' },
                { header: "Issue Date", accessor: "date" }
              ]} 
              data={userRewards} 
              emptyMessage="No reward coupons issued yet." 
            />
          </div>
        )}

        {/* ===================================================================
            TAB 6: SOLVED RECORDS, AUDIT HISTORY & FREE DATABASE (INDEXEDDB)
            =================================================================== */}
        {adminTab === 'database_history' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            {/* Database Status & Backup Panel */}
            <div className="card" style={{ borderTop: '4px solid #0284c7' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.25rem' }}>
                <div>
                  <h3 style={{ fontSize: '1.2rem', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0 }}>
                    <Database size={20} style={{ color: '#0284c7' }} />
                    {dbStats.engine || 'IndexedDB (Free Built-In Database)'}
                  </h3>
                  <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                    Database: <strong>{dbStats.dbName || 'SmartRecoverDB v1'}</strong> • Status:{' '}
                    <span style={{ color: dbStats.connected ? '#16a34a' : '#d97706', fontWeight: '700' }}>
                      {dbStats.connected ? '● Connected & Recording Everything' : '● localStorage Fallback'}
                    </span>
                  </p>
                </div>

                <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
                  {onExportBackup && (
                    <button
                      type="button"
                      onClick={() => onExportBackup()}
                      className="btn btn-primary btn-sm"
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
                    >
                      <Download size={14} /> Export DB Backup (.json)
                    </button>
                  )}
                  {onImportBackup && (
                    <label
                      className="btn btn-secondary btn-sm"
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', cursor: 'pointer', margin: 0 }}
                    >
                      <Upload size={14} /> Restore Backup
                      <input
                        type="file"
                        accept=".json,application/json"
                        style={{ display: 'none' }}
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          try {
                            await onImportBackup(file);
                            alert('Database backup restored successfully.');
                          } catch (err) {
                            alert(`Backup restore failed: ${err.message}`);
                          } finally {
                            e.target.value = '';
                          }
                        }}
                      />
                    </label>
                  )}
                </div>
              </div>

              <div className="grid-4" style={{ gap: '0.75rem' }}>
                {[
                  { label: 'Users Table', count: dbStats.counts?.users ?? registeredUsers.length },
                  { label: 'Lost Items Table', count: dbStats.counts?.lost_items ?? lostItems.length },
                  { label: 'Found Items Table', count: dbStats.counts?.found_items ?? foundItems.length },
                  { label: 'AI Matches Table', count: dbStats.counts?.ai_matches ?? aiMatches.length },
                  { label: 'Solved Cases', count: solvedMatches.length },
                  { label: 'Claims Table', count: dbStats.counts?.claims ?? claims.length },
                  { label: 'Rewards Table', count: dbStats.counts?.rewards ?? userRewards.length },
                  { label: 'Audit Log Entries', count: dbStats.counts?.audit_log ?? auditLog.length }
                ].map((stat) => (
                  <div key={stat.label} style={{ padding: '0.75rem', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: '700', textTransform: 'uppercase' }}>{stat.label}</div>
                    <div style={{ fontSize: '1.35rem', fontWeight: '800', color: '#0f172a', marginTop: '0.15rem' }}>{stat.count}</div>
                  </div>
                ))}
              </div>
              <p style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: '0.85rem', marginBottom: 0 }}>
                All records and photos persist locally inside your browser&apos;s free <strong>IndexedDB</strong> storage (hundreds of MB capacity). For multi-device cloud syncing, a free PostgreSQL schema is ready at <code>supabase/schema.sql</code>.
              </p>
            </div>

            {/* Full Solved Cases Archive */}
            <div>
              <h3 style={{ fontSize: '1.2rem', fontWeight: '800', color: '#15803d', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.85rem' }}>
                <CheckCircle2 size={20} /> Complete Solved Cases Archive ({solvedMatches.length})
              </h3>
              {solvedMatches.length === 0 ? (
                <div className="card" style={{ textAlign: 'center', padding: '2.5rem 1.5rem' }}>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', margin: 0 }}>
                    No solved cases recorded yet. Once you approve a verified match, every detail, score, contact record, reward voucher, and timeline event will be permanently archived here.
                  </p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                  {solvedMatches.map((match) => (
                    <SolvedCaseDetails
                      key={match.matchId}
                      match={match}
                      currentUser={currentUser}
                      registeredUsers={registeredUsers}
                      userRewards={userRewards}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* System Audit Log Table */}
            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                <div>
                  <h3 style={{ fontSize: '1.15rem', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '0.45rem', margin: 0 }}>
                    <History size={18} style={{ color: '#475569' }} /> Complete System Audit Log
                  </h3>
                  <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
                    Permanent timestamped record of every report, verification, rejection, approval, reward, and backup action.
                  </p>
                </div>
                <span className="badge badge-info">{auditLog.length} Events</span>
              </div>
              <Table
                columns={[
                  { header: 'Timestamp', render: (row) => <span style={{ fontSize: '0.78rem', whiteSpace: 'nowrap' }}>{row.displayTime || row.timestamp}</span> },
                  { header: 'Event', render: (row) => <span className="badge badge-primary" style={{ fontSize: '0.7rem' }}>{row.action}</span> },
                  { header: 'Target ID', render: (row) => <strong style={{ fontSize: '0.8rem' }}>{row.targetId || '—'}</strong> },
                  { header: 'Actor', render: (row) => <span style={{ fontSize: '0.82rem' }}>{row.actor}</span> },
                  { header: 'Details', render: (row) => <span style={{ fontSize: '0.8rem', color: '#334155' }}>{row.details}</span> }
                ]}
                data={auditLog}
                emptyMessage="No audit log entries recorded yet. Submit a report or take an admin action to start recording."
              />
            </div>
          </div>
        )}

        {/* ===================================================================
            MODAL 1: REJECT MATCH MODAL (WITH REASON SELECTION & AUDIT)
            =================================================================== */}
        {rejectModalMatch && (
          <div className="modal-overlay" onClick={() => setRejectModalMatch(null)}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '500px' }}>
              <div className="modal-header">
                <h3 className="modal-title" style={{ color: '#dc2626', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <XCircle size={20} /> Reject Potential Match ({rejectModalMatch.matchId})
                </h3>
                <button className="close-btn" onClick={() => setRejectModalMatch(null)}><X size={20} /></button>
              </div>

              <div style={{ marginBottom: '1rem', padding: '0.75rem', backgroundColor: '#fef2f2', borderRadius: '6px', fontSize: '0.85rem', color: '#991b1b' }}>
                Rejecting this candidate will terminate the workflow for this pair and prevent the pair from reappearing as a potential match unless reports are updated.
              </div>

              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <label className="form-label" style={{ fontWeight: '700', marginBottom: '0.35rem' }}>Select or Specify Rejection Reason *</label>
                <select 
                  className="form-control"
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  style={{ marginBottom: '0.75rem' }}
                >
                  <option value="Physical appearance / color finish differs upon inspection">Physical appearance / color finish differs upon inspection</option>
                  <option value="Model / Brand / Serial identifier mismatch">Model / Brand / Serial identifier mismatch</option>
                  <option value="Confirmed with reporter that this is an unrelated object">Confirmed with reporter that this is an unrelated object</option>
                  <option value="False visual similarity (different physical asset)">False visual similarity (different physical asset)</option>
                  <option value="Custom">Other (Custom explanation below)</option>
                </select>

                <textarea 
                  rows="3"
                  className="form-control"
                  placeholder="Additional notes for rejection audit..."
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
                <button onClick={() => setRejectModalMatch(null)} className="btn btn-secondary btn-sm">
                  Cancel
                </button>
                <button 
                  onClick={handleConfirmReject} 
                  className="btn btn-danger btn-sm"
                  style={{ backgroundColor: '#dc2626', borderColor: '#b91c1c' }}
                >
                  Confirm Rejection
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ===================================================================
            MODAL 2: REQUEST MORE INFORMATION MODAL
            =================================================================== */}
        {infoModalMatch && (
          <div className="modal-overlay" onClick={() => setInfoModalMatch(null)}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '500px' }}>
              <div className="modal-header">
                <h3 className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <HelpCircle size={20} style={{ color: '#2563eb' }} /> Request More Information ({infoModalMatch.matchId})
                </h3>
                <button className="close-btn" onClick={() => setInfoModalMatch(null)}><X size={20} /></button>
              </div>

              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
                Ask the student for clarifying proof (e.g. serial numbers, sticker placements, screen contents) before verifying this match.
              </p>

              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <label className="form-label" style={{ fontWeight: '700', marginBottom: '0.35rem' }}>Inquiry Message to User *</label>
                <textarea 
                  rows="4"
                  className="form-control"
                  value={infoInquiry}
                  onChange={(e) => setInfoInquiry(e.target.value)}
                  placeholder="Enter inquiry instructions for the user..."
                  required
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
                <button onClick={() => setInfoModalMatch(null)} className="btn btn-secondary btn-sm">
                  Cancel
                </button>
                <button 
                  onClick={handleConfirmInfoRequest} 
                  className="btn btn-primary btn-sm"
                >
                  Send Inquiry & Set Under Verification
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ===================================================================
            MODAL 3: FULL USER & COMPLAINT DOSSIER MODAL
            =================================================================== */}
        {selectedItem && (
          <div className="modal-overlay" onClick={() => setSelectedItem(null)}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h3 className="modal-title">
                  Full Dossier: {selectedItem.itemName || selectedItem.itemDetails || selectedItem.id || selectedItem.matchId}
                </h3>
                <button className="close-btn" onClick={() => setSelectedItem(null)}><X size={20} /></button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {selectedItem.imageUrl && (
                  <img 
                    src={selectedItem.imageUrl} 
                    alt={selectedItem.itemName} 
                    style={{ width: '100%', maxHeight: '200px', objectFit: 'cover', borderRadius: '8px', border: '1px solid var(--border-color)' }} 
                  />
                )}

                {/* Direct Student Contact Dossier Card */}
                <div style={{ padding: '0.85rem', backgroundColor: '#eff6ff', borderRadius: '8px', border: '1px solid #bfdbfe', fontSize: '0.85rem' }}>
                  <h4 style={{ fontSize: '0.9rem', fontWeight: '700', color: '#1e40af', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                    <User size={15} /> Student Contact Information
                  </h4>
                  <div className="grid-2" style={{ gap: '0.5rem' }}>
                    <div>
                      <span style={{ fontSize: '0.75rem', color: '#1e3a8a' }}>Student Name & USN:</span>
                      <p style={{ fontWeight: '700', color: '#1e3a8a', margin: 0 }}>
                        {selectedItem.studentName || selectedItem.reportedBy || selectedItem.foundBy || 'Student'} ({selectedItem.studentUsn || selectedItem.reportedByUsn || selectedItem.foundByUsn || selectedItem.usn || 'N/A'})
                      </p>
                    </div>
                    <div>
                      <span style={{ fontSize: '0.75rem', color: '#1e3a8a' }}>Phone Number:</span>
                      <p style={{ margin: 0 }}>
                        <a href={`tel:${selectedItem.phone || selectedItem.contactPhone}`} style={{ color: '#16a34a', fontWeight: '700', textDecoration: 'none' }}>
                          📞 {selectedItem.phone || selectedItem.contactPhone || '+91 98765 43210'}
                        </a>
                      </p>
                    </div>
                  </div>
                </div>

                {/* Audit trail if available */}
                {selectedItem.actionHistory && selectedItem.actionHistory.length > 0 && (
                  <div style={{ padding: '0.85rem', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '0.8rem' }}>
                    <h4 style={{ fontSize: '0.85rem', fontWeight: '700', color: '#334155', marginBottom: '0.5rem' }}>Case Action History</h4>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                      {selectedItem.actionHistory.map((act, idx) => (
                        <div key={idx} style={{ padding: '0.35rem 0.5rem', backgroundColor: '#fff', borderRadius: '4px', border: '1px solid #e2e8f0' }}>
                          <strong>{act.action}</strong> • <span style={{ color: 'var(--text-muted)' }}>{act.note || act.reason || 'Action executed'}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div style={{ marginTop: '1.25rem', display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                <button onClick={() => setSelectedItem(null)} className="btn btn-secondary btn-sm">
                  Close Dossier
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ===================================================================
            MODAL 4: REPORTER USER INFO POPUP (AI MATCHING QUEUE)
            =================================================================== */}
        {userInfoModal && (
          <div className="modal-overlay" onClick={() => setUserInfoModal(null)}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '460px' }}>
              <div className="modal-header">
                <h3 className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <User size={18} style={{ color: userInfoModal.isLost ? '#d97706' : '#059669' }} />
                  {userInfoModal.roleLabel} Details
                </h3>
                <button className="close-btn" onClick={() => setUserInfoModal(null)}><X size={20} /></button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem', fontSize: '0.875rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.4rem' }}>
                  <span className={`badge ${userInfoModal.isLost ? 'badge-warning' : 'badge-success'}`}>
                    {userInfoModal.roleLabel}
                  </span>
                  <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    Match: <strong>{userInfoModal.matchId}</strong> • Report: <strong>{userInfoModal.reportId}</strong>
                  </span>
                </div>

                <div style={{ padding: '0.9rem', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                  <div>
                    <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: '700' }}>Full Name</span>
                    <div style={{ fontWeight: '700', color: 'var(--text-main)' }}>{userInfoModal.name}</div>
                  </div>
                  <div className="grid-2" style={{ gap: '0.6rem' }}>
                    <div>
                      <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: '700' }}>USN</span>
                      <div style={{ fontWeight: '600', color: 'var(--primary-color)' }}>{userInfoModal.usn}</div>
                    </div>
                    <div>
                      <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: '700' }}>Department</span>
                      <div style={{ fontWeight: '600' }}>{userInfoModal.department}</div>
                    </div>
                  </div>
                  <div>
                    <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: '700' }}>Phone Number</span>
                    <div>
                      {userInfoModal.phone ? (
                        <a href={`tel:${userInfoModal.phone}`} style={{ color: '#16a34a', fontWeight: '700', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                          <Phone size={13} /> {userInfoModal.phone}
                        </a>
                      ) : (
                        <span style={{ color: 'var(--text-muted)' }}>Not provided</span>
                      )}
                    </div>
                  </div>
                  <div>
                    <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: '700' }}>Email Address</span>
                    <div>
                      {userInfoModal.email ? (
                        <a href={`mailto:${userInfoModal.email}`} style={{ color: '#2563eb', fontWeight: '600', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                          <Mail size={13} /> {userInfoModal.email}
                        </a>
                      ) : (
                        <span style={{ color: 'var(--text-muted)' }}>Not provided</span>
                      )}
                    </div>
                  </div>
                </div>

                <div style={{ padding: '0.75rem', backgroundColor: '#eff6ff', borderRadius: '8px', border: '1px solid #bfdbfe', fontSize: '0.82rem', color: '#1e3a8a' }}>
                  <div><strong>Item:</strong> {userInfoModal.itemName}</div>
                  <div><strong>Location:</strong> {userInfoModal.location}</div>
                  <div><strong>Date:</strong> {userInfoModal.timeReceived || userInfoModal.date}</div>
                </div>
              </div>

              <div style={{ marginTop: '1.15rem', display: 'flex', justifyContent: 'flex-end' }}>
                <button onClick={() => setUserInfoModal(null)} className="btn btn-secondary btn-sm">
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
