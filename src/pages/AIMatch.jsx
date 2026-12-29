import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import { 
  Cpu, 
  CheckCircle2, 
  X, 
  ShieldCheck, 
  FileQuestion, 
  FileCheck,
  Check,
  Clock,
  Sparkles,
  MapPin,
  Calendar,
  Gift
} from 'lucide-react';
import { CASE_STATUS } from '../services/caseService';

export default function AIMatch({ 
  currentUser, 
  onLogout, 
  aiMatches = [], 
  registeredUsers = [],
  userRewards = [],
  onVerifyMatch,
  onRejectMatch,
  onApproveAndReward,
  onMarkItemSolved 
}) {
  const [selectedMatch, setSelectedMatch] = useState(null);
  const [activeTab, setActiveTab] = useState('solved'); // 'solved' | 'pending'

  const getProgressColor = (percentage) => {
    if (percentage >= 85) return 'progress-high';
    if (percentage >= 70) return 'progress-medium';
    return 'progress-low';
  };

  const getSolvedTimestamp = (m) => {
    if (!m) return 0;
    const history = Array.isArray(m.actionHistory) ? m.actionHistory : [];
    const lastAction = [...history].reverse().find((a) => a?.action === 'APPROVED_AND_REWARDED' || a?.timestamp);
    return new Date(lastAction?.timestamp || m.resolutionDate || m.approvalDate || m.evaluationTimestamp || 0).getTime();
  };

  // STRICT REQUIREMENT: Display ALL officially solved cases sorted newest-first!
  const isMatchSolved = (m) => {
    if (!m) return false;
    if (m.solved === true || m.status === CASE_STATUS.SOLVED) return true;
    const ms = String(m.status || '').toLowerCase();
    const ls = String(m.lostItem?.status || '').toLowerCase();
    const fs = String(m.foundItem?.status || '').toLowerCase();
    return (
      ms.includes('solved') || ms.includes('retrieved') || ms.includes('handed over') ||
      m.lostItem?.solved === true || ls.includes('solved') || ls.includes('retrieved') ||
      m.foundItem?.solved === true || fs.includes('solved') || fs.includes('handed over')
    );
  };

  const solvedMatches = aiMatches
    .filter(isMatchSolved)
    .sort((a, b) => getSolvedTimestamp(b) - getSolvedTimestamp(a));

  const pendingMatches = aiMatches.filter(m => !isMatchSolved(m) && m.status !== CASE_STATUS.REJECTED);

  // Default displayed matches are ONLY officially solved cases
  let displayedMatches = solvedMatches;
  if (currentUser?.role === 'admin' && activeTab === 'pending') {
    displayedMatches = pendingMatches;
  }

  // Generalized location helper to protect privacy
  const generalizeLocation = (loc) => {
    if (!loc) return 'Campus Zone';
    const firstPart = loc.split('-')[0].split(',')[0].trim();
    return firstPart.includes('Zone') || firstPart.includes('Complex') ? firstPart : `${firstPart} Vicinity`;
  };

  return (
    <div className="dashboard-layout">
      <Sidebar mode={currentUser?.role || 'student'} onLogout={onLogout} />

      <main className="dashboard-content">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h1 className="page-title">AI Matching Engine & Solved Cases</h1>
            <p className="page-subtitle">
              Officially resolved campus cases with verified similarity confidence and multi-factor breakdown.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '0.75rem' }}>
            {currentUser?.role === 'admin' ? (
              <Link to="/admin" className="btn btn-primary btn-sm">
                <ShieldCheck size={15} /> Go to Admin Dashboard
              </Link>
            ) : (
              <>
                <Link to="/report-lost" className="btn btn-outline-primary btn-sm">
                  <FileQuestion size={15} /> Report Lost Item
                </Link>
                <Link to="/report-found" className="btn btn-primary btn-sm">
                  <FileCheck size={15} /> Report Found Item
                </Link>
              </>
            )}
          </div>
        </div>

        {/* Navigation Tabs (Admin can toggle between Solved & Pending; Regular users see Solved only) */}
        {currentUser?.role === 'admin' ? (
          <div className="tab-navigation" style={{ marginBottom: '1.5rem' }}>
            <button
              onClick={() => setActiveTab('solved')}
              className={`tab-btn ${activeTab === 'solved' ? 'active' : ''}`}
            >
              <CheckCircle2 size={15} style={{ color: '#16a34a' }} /> Solved Cases (Public Showcase) <span className="tab-counter">{solvedMatches.length}</span>
            </button>
            <button
              onClick={() => setActiveTab('pending')}
              className={`tab-btn ${activeTab === 'pending' ? 'active' : ''}`}
            >
              <Clock size={15} style={{ color: '#d97706' }} /> Pending Admin Action ({pendingMatches.length})
            </button>
          </div>
        ) : (
          solvedMatches.length > 0 && (
            <div style={{ marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#15803d', fontWeight: '700', fontSize: '0.95rem' }}>
              <CheckCircle2 size={18} /> Showing {solvedMatches.length} Officially Approved & Retrieved Campus Cases
            </div>
          )
        )}

        {/* Empty State when no cases are available for current view */}
        {displayedMatches.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: '3.5rem 1.5rem', maxWidth: '680px', margin: '2rem auto' }}>
            <div style={{ 
              width: '64px', 
              height: '64px', 
              borderRadius: '50%', 
              backgroundColor: '#f0fdf4', 
              color: '#16a34a', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center',
              margin: '0 auto 1.25rem auto'
            }}>
              <CheckCircle2 size={32} />
            </div>
            <h2 style={{ fontSize: '1.4rem', fontWeight: '800', marginBottom: '0.5rem', color: 'var(--text-main)' }}>
              {activeTab === 'pending' && currentUser?.role === 'admin' ? 'No Pending Matches Awaiting Action' : 'No Solved Cases in AI Matching Yet'}
            </h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.925rem', lineHeight: '1.6', marginBottom: '1.75rem' }}>
              {activeTab === 'pending' && currentUser?.role === 'admin' 
                ? 'All AI detected matches have been reviewed or marked as solved by the Admin team.' 
                : 'Cases appear in the public AI Matching showcase with their matching percentage and View Score breakdown only after Campus Administration marks the case as Solved.'}
            </p>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', flexWrap: 'wrap' }}>
              {currentUser?.role === 'admin' ? (
                <Link to="/admin" className="btn btn-primary">
                  <ShieldCheck size={16} /> Open Admin Review Panel
                </Link>
              ) : (
                <>
                  <Link to="/report-lost" className="btn btn-primary">
                    <FileQuestion size={16} /> Report a Lost Item
                  </Link>
                  <Link to="/report-found" className="btn btn-secondary">
                    <FileCheck size={16} /> Report a Found Item
                  </Link>
                </>
              )}
            </div>
          </div>
        ) : (
          /* AI Matches List */
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            {displayedMatches.map((match) => {
              const isCaseSolved = isMatchSolved(match);

              const confidence = match.confidenceScore ?? match.similarityPercentage ?? 0;
              const resolutionDate = match.resolutionDate || match.approvalDate || 'Recently Solved';

              return (
                <div 
                  key={match.matchId} 
                  className="card" 
                  style={{ 
                    borderLeft: isCaseSolved ? '5px solid #16a34a' : '5px solid #8b5cf6',
                    backgroundColor: isCaseSolved ? '#fcfdfd' : '#ffffff',
                    padding: '1.5rem'
                  }}
                >
                  {/* Top Status Banner */}
                  {isCaseSolved ? (
                    <div style={{ 
                      backgroundColor: '#f0fdf4', 
                      border: '1px solid #bbf7d0', 
                      padding: '0.65rem 1rem', 
                      borderRadius: '8px', 
                      marginBottom: '1.25rem', 
                      display: 'flex', 
                      alignItems: 'center', 
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: '0.5rem'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#16a34a', fontWeight: '800', fontSize: '0.925rem' }}>
                        <CheckCircle2 size={18} /> CASE OFFICIALLY SOLVED & ASSET RETRIEVED
                      </div>
                      <span className="badge badge-success" style={{ fontWeight: '700' }}>
                        Admin Verified & Authorized ✓
                      </span>
                    </div>
                  ) : (
                    <div style={{ 
                      backgroundColor: '#fffbeb', 
                      border: '1px solid #fde68a', 
                      padding: '0.65rem 1rem', 
                      borderRadius: '8px', 
                      marginBottom: '1.25rem', 
                      display: 'flex', 
                      alignItems: 'center', 
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: '0.5rem'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#b45309', fontWeight: '700', fontSize: '0.875rem' }}>
                        <Clock size={16} /> Status: {match.status || 'Potential Match'} — Awaiting Admin Final Approval
                      </div>
                      <span className="badge badge-warning">Admin Verification Stage</span>
                    </div>
                  )}

                  {/* Header Row: Match ID, Confidence */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <div style={{ padding: '0.5rem', backgroundColor: isCaseSolved ? '#dcfce7' : '#f3e8ff', color: isCaseSolved ? '#16a34a' : '#8b5cf6', borderRadius: '8px' }}>
                        <Cpu size={22} />
                      </div>
                      <div>
                        <h3 style={{ fontSize: '1.15rem', fontWeight: '800', margin: 0 }}>Case ID: {match.matchId}</h3>
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          {isCaseSolved ? `Resolved on ${resolutionDate} by Campus Administration` : 'Multi-Factor Similarity Computed'}
                        </span>
                      </div>
                    </div>

                    <div style={{ textAlign: 'right' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span style={{ fontSize: '1.45rem', fontWeight: '800', color: confidence >= 80 ? 'var(--success-color)' : '#d97706' }}>
                          {confidence}% Match
                        </span>
                        <span className={`badge ${isCaseSolved ? 'badge-success' : 'badge-warning'}`}>
                          {isCaseSolved ? 'Solved' : 'In Review'}
                        </span>
                      </div>
                      <div className="progress-bar-container" style={{ width: '130px', height: '6px' }}>
                        <div className={`progress-bar-fill ${getProgressColor(confidence)}`} style={{ width: `${confidence}%` }}></div>
                      </div>
                    </div>
                  </div>

                  {/* Privacy-Protected Side-by-Side Comparison Box */}
                  <div className="grid-2" style={{ backgroundColor: '#f8fafc', padding: '1.15rem', borderRadius: '8px', marginBottom: '1.25rem', border: '1px solid var(--border-color)' }}>
                    {/* Lost Asset */}
                    <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start' }}>
                      {match.lostItem?.imageUrl ? (
                        <img src={match.lostItem.imageUrl} alt="Lost Asset" className="item-thumbnail" />
                      ) : (
                        <div className="item-thumbnail" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#e2e8f0', fontSize: '0.7rem', color: '#64748b' }}>No Photo</div>
                      )}
                      <div style={{ flex: 1, fontSize: '0.85rem' }}>
                        <span className="badge badge-warning" style={{ fontSize: '0.7rem', marginBottom: '0.25rem' }}>Lost Report</span>
                        <h4 style={{ fontSize: '1rem', fontWeight: '700', marginBottom: '0.2rem' }}>{match.lostItem?.itemName || match.lostItem?.name}</h4>
                        <p style={{ color: 'var(--text-muted)', margin: '0 0 0.2rem 0' }}>📍 Area: {generalizeLocation(match.lostItem?.location)}</p>
                        <p style={{ color: 'var(--text-muted)', margin: '0 0 0.4rem 0' }}>📅 Date: {match.lostItem?.date}</p>
                        {match.lostItem?.description && (
                          <div style={{ padding: '0.4rem 0.6rem', backgroundColor: '#ffffff', borderRadius: '6px', border: '1px solid #e2e8f0', color: '#334155' }}>
                            <strong>Description:</strong> "{match.lostItem.description}"
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Found Asset */}
                    <div style={{ display: 'flex', gap: '1rem', borderLeft: '1px solid var(--border-color)', paddingLeft: '1rem', alignItems: 'flex-start' }}>
                      {match.foundItem?.imageUrl ? (
                        <img src={match.foundItem.imageUrl} alt="Found Asset" className="item-thumbnail" />
                      ) : (
                        <div className="item-thumbnail" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#e2e8f0', fontSize: '0.7rem', color: '#64748b' }}>No Photo</div>
                      )}
                      <div style={{ flex: 1, fontSize: '0.85rem' }}>
                        <span className="badge badge-info" style={{ fontSize: '0.7rem', marginBottom: '0.25rem' }}>Found Asset</span>
                        <h4 style={{ fontSize: '1rem', fontWeight: '700', marginBottom: '0.2rem' }}>{match.foundItem?.itemName || match.foundItem?.name}</h4>
                        <p style={{ color: 'var(--text-muted)', margin: '0 0 0.2rem 0' }}>📍 Area: {generalizeLocation(match.foundItem?.location)}</p>
                        <p style={{ color: 'var(--text-muted)', margin: '0 0 0.4rem 0' }}>📅 Handover Date: {match.foundItem?.date}</p>
                        {match.foundItem?.description && (
                          <div style={{ padding: '0.4rem 0.6rem', backgroundColor: '#ffffff', borderRadius: '6px', border: '1px solid #e2e8f0', color: '#334155' }}>
                            <strong>Description:</strong> "{match.foundItem.description}"
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Action Row */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
                    <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                      <span className="badge badge-success" style={{ backgroundColor: '#f0fdf4', color: '#16a34a', borderColor: '#bbf7d0', fontSize: '0.75rem' }}>
                        ✓ {match.satisfiedCriteria?.join(' + ') || 'Multi-Factor Criteria Verified'}
                      </span>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        Verified by: <strong>{match.verifiedBy || 'Campus Security & Administration'}</strong>
                      </span>
                    </div>

                    <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                      <button 
                        onClick={() => setSelectedMatch(match)}
                        className="btn btn-outline-primary btn-sm"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', borderColor: '#38bdf8', color: '#0284c7' }}
                      >
                        <Sparkles size={14} /> View Score Breakdown
                      </button>

                      {/* Admin controls if in pending tab */}
                      {currentUser?.role === 'admin' && !isCaseSolved && (
                        match.status === CASE_STATUS.PENDING_APPROVAL ? (
                          <button 
                            onClick={() => onApproveAndReward && onApproveAndReward(match.matchId)}
                            className="btn btn-success btn-sm"
                            style={{ backgroundColor: '#15803d', borderColor: '#166534', fontWeight: '700' }}
                          >
                            <Gift size={13} /> Approve & Reward
                          </button>
                        ) : (
                          <button 
                            onClick={() => onVerifyMatch && onVerifyMatch(match.matchId)}
                            className="btn btn-primary btn-sm"
                            style={{ backgroundColor: '#2563eb', borderColor: '#1d4ed8' }}
                          >
                            <ShieldCheck size={13} /> Verify Match
                          </button>
                        )
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* View Score Breakdown Modal */}
        {selectedMatch && (
          <div className="modal-overlay" onClick={() => setSelectedMatch(null)}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '580px' }}>
              <div className="modal-header">
                <h3 className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Sparkles size={20} style={{ color: '#0284c7' }} /> AI Similarity Score Breakdown: {selectedMatch.matchId}
                </h3>
                <button className="close-btn" onClick={() => setSelectedMatch(null)}><X size={20} /></button>
              </div>

              <div style={{ marginBottom: '1.25rem', textAlign: 'center', padding: '1.25rem', backgroundColor: '#f0fdf4', borderRadius: '8px', border: '1px solid #bbf7d0' }}>
                <span style={{ fontSize: '0.85rem', color: '#166534', fontWeight: '600' }}>Overall AI Confidence Score</span>
                <div style={{ fontSize: '2.5rem', fontWeight: '800', color: '#15803d', margin: '0.25rem 0' }}>
                  {selectedMatch.confidenceScore ?? selectedMatch.similarityPercentage ?? 0}%
                </div>
                <span className="badge badge-success" style={{ fontWeight: '700' }}>
                  Status: {selectedMatch.status || 'Solved'}
                </span>
                <div style={{ fontSize: '0.76rem', color: '#166534', marginTop: '0.4rem' }}>
                  Lost ID: <strong>{selectedMatch.lostReportId || selectedMatch.lostItem?.id || 'N/A'}</strong> • Found ID: <strong>{selectedMatch.foundReportId || selectedMatch.foundItem?.id || 'N/A'}</strong>
                </div>
              </div>

              {/* 3 Pillars Breakdown */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1.25rem' }}>
                {/* 1. Image */}
                <div style={{ padding: '0.75rem', backgroundColor: '#f8fafc', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <strong>📸 Priority 1: Image Similarity ({selectedMatch.weightsUsed?.image ?? (selectedMatch.imageScore !== null && selectedMatch.imageScore !== undefined ? 55 : 0)}% Weight)</strong>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        {selectedMatch.breakdown?.imageMethod || 'Pixel CV: 256-bit dHash/vHash + Luma NCC + Sobel Edge + HSV Color'}
                      </div>
                    </div>
                    <span style={{ fontWeight: '800', fontSize: '1rem', color: '#7c3aed' }}>
                      {selectedMatch.imageScore !== null && selectedMatch.imageScore !== undefined ? `${selectedMatch.imageScore}%` : (selectedMatch.breakdown?.imageScore || 'N/A (No Photo)')}
                    </span>
                  </div>
                  {(selectedMatch.imageMetrics || selectedMatch.breakdown?.imageMetrics)?.hashSimilarity !== undefined && (
                    <div style={{ marginTop: '0.5rem', display: 'flex', flexWrap: 'wrap', gap: '0.4rem', fontSize: '0.72rem', color: '#475569' }}>
                      <span style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '4px', padding: '0.1rem 0.4rem' }}>
                        Hash: <strong>{(selectedMatch.imageMetrics || selectedMatch.breakdown.imageMetrics).hashSimilarity}%</strong>
                      </span>
                      <span style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '4px', padding: '0.1rem 0.4rem' }}>
                        Layout NCC: <strong>{(selectedMatch.imageMetrics || selectedMatch.breakdown.imageMetrics).luminanceNCC}%</strong>
                      </span>
                      <span style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '4px', padding: '0.1rem 0.4rem' }}>
                        Edges: <strong>{(selectedMatch.imageMetrics || selectedMatch.breakdown.imageMetrics).edgeSimilarity}%</strong>
                      </span>
                      {(selectedMatch.imageMetrics || selectedMatch.breakdown.imageMetrics).interiorDetail !== undefined && (
                        <span style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '4px', padding: '0.1rem 0.4rem' }}>
                          Interior: <strong>{(selectedMatch.imageMetrics || selectedMatch.breakdown.imageMetrics).interiorDetail}%</strong>
                        </span>
                      )}
                      <span style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '4px', padding: '0.1rem 0.4rem' }}>
                        Color Layout: <strong>{(selectedMatch.imageMetrics || selectedMatch.breakdown.imageMetrics).colorLayout}%</strong>
                      </span>
                      <span style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '4px', padding: '0.1rem 0.4rem' }}>
                        Color Hist: <strong>{(selectedMatch.imageMetrics || selectedMatch.breakdown.imageMetrics).colorHistogram}%</strong>
                      </span>
                    </div>
                  )}
                </div>

                {/* 2. Description */}
                <div style={{ padding: '0.75rem', backgroundColor: '#f8fafc', borderRadius: '6px', border: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <strong>📝 Priority 2: Description NLP Similarity ({selectedMatch.weightsUsed?.description ?? (selectedMatch.imageScore !== null && selectedMatch.imageScore !== undefined ? 30 : 70)}% Weight)</strong>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Brand, model, color, distinctive marks, cosine & bigram similarity</div>
                  </div>
                  <span style={{ fontWeight: '800', fontSize: '1rem', color: '#15803d' }}>
                    {selectedMatch.descriptionScore ?? 0}%
                  </span>
                </div>

                {/* 3. Location */}
                <div style={{ padding: '0.75rem', backgroundColor: '#f8fafc', borderRadius: '6px', border: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <strong>📍 Priority 3: Campus Location Proximity ({selectedMatch.weightsUsed?.location ?? (selectedMatch.locationScore !== null && selectedMatch.locationScore !== undefined ? (selectedMatch.imageScore !== null && selectedMatch.imageScore !== undefined ? 15 : 30) : 0)}% Weight)</strong>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Contextual campus venue proximity matrix</div>
                  </div>
                  <span style={{ fontWeight: '800', fontSize: '1rem', color: '#b45309' }}>
                    {selectedMatch.locationScore !== null && selectedMatch.locationScore !== undefined ? `${selectedMatch.locationScore}%` : 'N/A (Unspecified)'}
                  </span>
                </div>
              </div>

              <div style={{ padding: '0.75rem', backgroundColor: '#eff6ff', borderRadius: '6px', border: '1px solid #bfdbfe', fontSize: '0.8rem', color: '#1e40af', marginBottom: '0.9rem' }}>
                <strong>Independent Criteria Met:</strong> {selectedMatch.satisfiedCriteria?.join(' + ') || 'Verified'}
              </div>

              {/* Full Resolution, Verification & Reward Details */}
              {(() => {
                const isAdmin = currentUser?.role === 'admin';
                const currentUsn = currentUser?.usn ? currentUser.usn.toUpperCase() : '';
                const lostUsn = (selectedMatch.lostItem?.reportedByUsn || selectedMatch.lostItem?.usn || '').toUpperCase();
                const foundUsn = (selectedMatch.foundItem?.foundByUsn || selectedMatch.foundItem?.usn || '').toUpperCase();
                const lostUser = registeredUsers.find((u) => lostUsn && u.usn?.toUpperCase() === lostUsn);
                const foundUser = registeredUsers.find((u) => foundUsn && u.usn?.toUpperCase() === foundUsn);
                const reward = selectedMatch.rewardIssued || userRewards.find((r) => r.matchId === selectedMatch.matchId) || null;
                const canSeeVoucherCode = isAdmin || (currentUsn && foundUsn && currentUsn === foundUsn);
                const history = Array.isArray(selectedMatch.actionHistory) ? selectedMatch.actionHistory : [];

                return (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1.15rem', fontSize: '0.8rem' }}>
                    <div className="grid-2" style={{ gap: '0.6rem' }}>
                      <div style={{ padding: '0.65rem', backgroundColor: '#f8fafc', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
                        <div style={{ fontWeight: '700', color: '#334155', marginBottom: '0.2rem' }}>Lost Report Summary</div>
                        <div><strong>Category:</strong> {selectedMatch.lostItem?.category || 'General'}</div>
                        <div><strong>Location:</strong> {isAdmin || currentUsn === lostUsn ? (selectedMatch.lostItem?.location || 'Campus') : generalizeLocation(selectedMatch.lostItem?.location)}</div>
                        <div><strong>Date:</strong> {selectedMatch.lostItem?.timeReceived || selectedMatch.lostItem?.date || 'N/A'}</div>
                        {(isAdmin || currentUsn === lostUsn) && (
                          <div style={{ marginTop: '0.2rem', color: '#92400e' }}>
                            <strong>Owner:</strong> {selectedMatch.lostItem?.reportedBy || lostUser?.name || 'Student'} ({lostUsn || 'N/A'})
                            {isAdmin && (selectedMatch.lostItem?.contactPhone || lostUser?.phone) ? ` • ${selectedMatch.lostItem?.contactPhone || lostUser?.phone}` : ''}
                          </div>
                        )}
                      </div>
                      <div style={{ padding: '0.65rem', backgroundColor: '#f8fafc', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
                        <div style={{ fontWeight: '700', color: '#334155', marginBottom: '0.2rem' }}>Found Report Summary</div>
                        <div><strong>Category:</strong> {selectedMatch.foundItem?.category || 'General'}</div>
                        <div><strong>Location:</strong> {isAdmin || currentUsn === foundUsn ? (selectedMatch.foundItem?.location || 'Campus') : generalizeLocation(selectedMatch.foundItem?.location)}</div>
                        <div><strong>Handover:</strong> {selectedMatch.foundItem?.timeReceived || selectedMatch.foundItem?.date || 'N/A'}</div>
                        {(isAdmin || currentUsn === foundUsn) && (
                          <div style={{ marginTop: '0.2rem', color: '#065f46' }}>
                            <strong>Found By:</strong> {selectedMatch.foundItem?.foundBy || foundUser?.name || 'Student'} ({foundUsn || 'N/A'})
                            {isAdmin && (selectedMatch.foundItem?.contactPhone || foundUser?.phone) ? ` • ${selectedMatch.foundItem?.contactPhone || foundUser?.phone}` : ''}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="grid-2" style={{ gap: '0.6rem' }}>
                      <div style={{ padding: '0.65rem', backgroundColor: '#f0fdf4', borderRadius: '6px', border: '1px solid #bbf7d0' }}>
                        <div><strong>Verified By:</strong> {selectedMatch.verifiedBy || 'Campus Security & Admin'}</div>
                        <div><strong>Verification Date:</strong> {selectedMatch.verificationDate || 'Verified'}</div>
                        <div><strong>Approved By:</strong> {selectedMatch.approvedBy || 'Campus Administration'}</div>
                        <div><strong>Resolution Date:</strong> {selectedMatch.resolutionDate || selectedMatch.approvalDate || 'Solved'}</div>
                      </div>
                      <div style={{ padding: '0.65rem', backgroundColor: '#fefce8', borderRadius: '6px', border: '1px solid #fef08a' }}>
                        <div style={{ fontWeight: '700', color: '#854d0e', marginBottom: '0.15rem' }}>🎁 Good Samaritan Reward</div>
                        {reward ? (
                          <>
                            <div>{reward.title} ({reward.discount})</div>
                            <div>{canSeeVoucherCode ? <>Code: <strong>{reward.code}</strong></> : `Issued on ${reward.date || selectedMatch.resolutionDate || 'resolution'}`}</div>
                          </>
                        ) : (
                          <div style={{ color: '#64748b' }}>Issued upon official approval</div>
                        )}
                      </div>
                    </div>

                    {history.length > 0 && (
                      <div style={{ padding: '0.65rem', backgroundColor: '#f8fafc', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
                        <div style={{ fontWeight: '700', color: '#334155', marginBottom: '0.35rem' }}>Case Timeline ({history.length})</div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', maxHeight: '150px', overflowY: 'auto' }}>
                          {history.map((act, idx) => (
                            <div key={idx} style={{ padding: '0.35rem 0.5rem', backgroundColor: '#ffffff', borderRadius: '4px', border: '1px solid #e2e8f0', fontSize: '0.75rem' }}>
                              <strong>{act.action}</strong>
                              {act.by ? ` • ${act.by}` : ''}
                              {act.timestamp ? ` (${new Date(act.timestamp).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })})` : ''}
                              <div style={{ color: '#475569' }}>{act.note || act.reason || ''}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                <button onClick={() => setSelectedMatch(null)} className="btn btn-secondary btn-sm">
                  Close Breakdown
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
