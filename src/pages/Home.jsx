import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  Cpu, 
  ShieldCheck, 
  FilePlus, 
  ArrowRight, 
  CheckCircle2, 
  ListOrdered,
  Sparkles,
  Gift,
  Clock,
  Layers,
  Award,
  FileQuestion,
  FileCheck,
  AlertTriangle,
  Megaphone,
  MapPin,
  Calendar,
  User,
  Tag,
  HandHelping
} from 'lucide-react';
import ObjectiveBadge from '../components/ObjectiveBadge';
import { projectDetails } from '../data/dummyData';

export default function Home({ currentUser, lostItems = [], foundItems = [], aiMatches = [] }) {
  const isLoggedIn = !!currentUser;
  const isAdmin = currentUser?.role === 'admin';

  const [adFilter, setAdFilter] = useState('ALL'); // 'ALL' | 'LOST' | 'FOUND'

  // Helper to determine if any case is officially marked as solved or retrieved
  const isCaseSolved = (item) => {
    if (!item) return false;
    if (item.solved === true) return true;
    const s = (item.status || '').toLowerCase();
    return (
      s.includes('solved') || 
      s.includes('retrieved') || 
      s.includes('handed over') || 
      s.includes('case solved') || 
      s.includes('closed')
    );
  };

  // 1. ACTIVE UNSOLVED LOST ITEMS
  // Displayed in advertisement board; removed automatically once case is solved/retrieved!
  const unsolvedLost = lostItems
    .filter(item => !isCaseSolved(item))
    .map(item => ({ ...item, caseType: 'lost' }));

  // 2. ACTIVE UNSOLVED FOUND ITEMS
  // Displayed in advertisement board; removed automatically once case is handed over/solved!
  const unsolvedFound = foundItems
    .filter(item => !isCaseSolved(item))
    .map(item => ({ ...item, caseType: 'found' }));

  // 3. ALL UNSOLVED CASES (Sorted newest first)
  const allUnsolvedCases = [...unsolvedLost, ...unsolvedFound].sort((a, b) => {
    const timeA = new Date(a.date || a.timeReceived || 0).getTime();
    const timeB = new Date(b.date || b.timeReceived || 0).getTime();
    return timeB - timeA;
  });

  // Filtered advertisements according to tab selection
  const displayedAds = adFilter === 'LOST' 
    ? unsolvedLost 
    : adFilter === 'FOUND' 
      ? unsolvedFound 
      : allUnsolvedCases;

  // Active genuine unsolved match for radar display (if any active matching candidate exists)
  const activeMatch = aiMatches.find(m => !m.solved && !isCaseSolved(m)) || null;

  const totalReportsCount = lostItems.length + foundItems.length;

  return (
    <div style={{ backgroundColor: 'var(--bg-light)' }}>
      {/* ===================================================================
          1. ANIMATED HERO SECTION
          =================================================================== */}
      <section className="animated-hero-section">
        {/* Ambient Glowing Orbs */}
        <div className="hero-glow-orb-1" />
        <div className="hero-glow-orb-2" />
        <div className="hero-grid-pattern" />

        <div className="container" style={{ position: 'relative', zIndex: 10 }}>
          <div className="grid-2" style={{ alignItems: 'center', gap: '3rem' }}>
            
            {/* Left Column: Hero Copy & Actions */}
            <div>
              <div className="hero-live-badge">
                <span className="live-indicator-dot" />
                <span>AI Neural Recovery 2.0 • Live Campus Engine</span>
              </div>

              <h1 className="hero-shimmer-title">
                SmartRecover: AI-Based Campus Asset Recovery & Verification System
              </h1>

              <p className="hero-lead-text">
                Autonomous asset recovery platform advertising missing belongings across campus, pairing lost items with found reports through multi-parameter visual & description similarity, and closing cases upon verified owner retrieval.
              </p>

              {/* Real Performance Metrics based on user data */}
              <div className="hero-stats-strip">
                <div className="hero-stat-chip">
                  <Megaphone size={16} style={{ color: '#f59e0b' }} />
                  <span><strong>{allUnsolvedCases.length}</strong> Unsolved Advertisements</span>
                </div>
                <div className="hero-stat-chip">
                  <Sparkles size={16} style={{ color: '#fbbf24' }} />
                  <span><strong>{unsolvedLost.length}</strong> Lost Belongings</span>
                </div>
                <div className="hero-stat-chip">
                  <FileCheck size={16} style={{ color: '#34d399' }} />
                  <span><strong>{unsolvedFound.length}</strong> Found Items</span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="hero-cta-group">
                {isLoggedIn ? (
                  isAdmin ? (
                    <>
                      <Link to="/admin" className="btn-hero-primary">
                        <ShieldCheck size={18} /> Open Admin Panel <ArrowRight size={18} />
                      </Link>
                      <Link to="/ai-match" className="btn-hero-secondary">
                        <Cpu size={18} /> View AI Matches
                      </Link>
                    </>
                  ) : (
                    <>
                      <Link to="/dashboard" className="btn-hero-primary">
                        Open Student Dashboard <ArrowRight size={18} />
                      </Link>
                      <Link to="/my-activities" className="btn-hero-secondary">
                        <ListOrdered size={18} /> My Activities & Reports
                      </Link>
                    </>
                  )
                ) : (
                  <>
                    <Link to="/report-lost" className="btn-hero-primary">
                      <FilePlus size={18} /> Report Lost Item (Advertise)
                    </Link>
                    <Link to="/report-found" className="btn-hero-secondary">
                      <Gift size={18} style={{ color: '#fbbf24' }} /> Report Found Item
                    </Link>
                  </>
                )}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', color: '#94a3b8', fontSize: '0.825rem' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <CheckCircle2 size={15} style={{ color: '#22c55e' }} /> Public Campus Broadcast
                </span>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <CheckCircle2 size={15} style={{ color: '#22c55e' }} /> Auto-Removal on Retrieval
                </span>
              </div>
            </div>

            {/* Right Column: Live AI Engine Display (Shows Real Matches or Live Ready Radar) */}
            <div>
              <div className="ai-radar-card">
                <div className="ai-radar-header">
                  <div>
                    <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: '#94a3b8', fontWeight: '700', letterSpacing: '0.05em' }}>
                      Automated AI Matching Engine
                    </div>
                    <div style={{ fontSize: '1.1rem', fontWeight: '800', color: '#ffffff' }}>
                      {activeMatch ? `Active Match: ${activeMatch.lostItem?.itemName || activeMatch.lostItem?.name || 'Asset'}` : 'Neural Similarity Ready'}
                    </div>
                  </div>
                  <div className="radar-status-badge">
                    <span className="radar-sweep-icon">⚡</span>
                    <span>{activeMatch ? `${activeMatch.confidenceScore || activeMatch.similarityPercentage}% Match` : 'Active'}</span>
                  </div>
                </div>

                {activeMatch ? (
                  /* Shows Real Active Match */
                  <div>
                    <div className="scanner-viewport">
                      <div className="scanner-laser-line" />
                      <div className="scanner-pair-grid">
                        <div className="scanner-item-box">
                          <span className="badge badge-warning" style={{ fontSize: '0.65rem', padding: '0.15rem 0.45rem', marginBottom: '0.4rem' }}>
                            Lost Report
                          </span>
                          {activeMatch.lostItem?.imageUrl ? (
                            <img src={activeMatch.lostItem.imageUrl} alt={activeMatch.lostItem?.itemName || activeMatch.lostItem?.name} />
                          ) : (
                            <div style={{ height: '85px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#334155', borderRadius: '8px', fontSize: '0.75rem' }}>No Photo</div>
                          )}
                          <div style={{ fontSize: '0.775rem', fontWeight: '700', color: '#f8fafc', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {activeMatch.lostItem?.itemName || activeMatch.lostItem?.name}
                          </div>
                          <div style={{ fontSize: '0.7rem', color: '#94a3b8', marginTop: '2px' }}>
                            📍 {activeMatch.lostItem?.location || 'Campus'}
                          </div>
                        </div>

                        <div className="scanner-divider-badge">
                          AI
                        </div>

                        <div className="scanner-item-box">
                          <span className="badge badge-info" style={{ fontSize: '0.65rem', padding: '0.15rem 0.45rem', marginBottom: '0.4rem' }}>
                            Found Item
                          </span>
                          {activeMatch.foundItem?.imageUrl ? (
                            <img src={activeMatch.foundItem.imageUrl} alt={activeMatch.foundItem?.itemName || activeMatch.foundItem?.name} />
                          ) : (
                            <div style={{ height: '85px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#334155', borderRadius: '8px', fontSize: '0.75rem' }}>No Photo</div>
                          )}
                          <div style={{ fontSize: '0.775rem', fontWeight: '700', color: '#f8fafc', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {activeMatch.foundItem?.itemName || activeMatch.foundItem?.name}
                          </div>
                          <div style={{ fontSize: '0.7rem', color: '#94a3b8', marginTop: '2px' }}>
                            📍 {activeMatch.foundItem?.location || 'Campus'}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="radar-confidence-meter">
                      <div className="confidence-header-row">
                        <span className="confidence-label">Calculated Similarity Score:</span>
                        <span className="confidence-value">{activeMatch.confidenceScore || activeMatch.similarityPercentage}% Match</span>
                      </div>
                      <div className="progress-bar-container" style={{ height: '8px', background: 'rgba(255,255,255,0.1)' }}>
                        <div 
                          className="progress-bar-fill progress-high" 
                          style={{ width: `${activeMatch.confidenceScore || activeMatch.similarityPercentage}%`, background: 'linear-gradient(90deg, #38bdf8 0%, #34d399 100%)' }} 
                        />
                      </div>
                      <div style={{ marginTop: '0.5rem', fontSize: '0.75rem', color: '#94a3b8' }}>
                        Calculated from owner's description, photos & location proximity.
                      </div>
                    </div>

                    <div style={{ marginTop: '1rem', textAlign: 'center' }}>
                      <Link to="/ai-match" className="btn btn-outline-primary btn-sm" style={{ width: '100%', borderColor: 'rgba(56, 189, 248, 0.4)', color: '#38bdf8' }}>
                        <Cpu size={14} /> Open Match Engine & View Breakdown <ArrowRight size={14} />
                      </Link>
                    </div>
                  </div>
                ) : (
                  /* Clean Live Monitor when no matches exist yet */
                  <div>
                    <div className="scanner-viewport" style={{ padding: '2rem 1rem', textAlign: 'center' }}>
                      <div className="scanner-laser-line" />
                      <div style={{ width: '56px', height: '56px', borderRadius: '50%', background: 'rgba(56, 189, 248, 0.15)', color: '#38bdf8', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem auto' }}>
                        <Cpu size={30} />
                      </div>
                      <h4 style={{ fontSize: '1rem', fontWeight: '700', color: '#f8fafc', marginBottom: '0.35rem' }}>
                        Neural Similarity Engine Ready
                      </h4>
                      <p style={{ fontSize: '0.8rem', color: '#94a3b8', maxWidth: '300px', margin: '0 auto' }}>
                        When a lost item and a found item with corresponding details are entered, AI automatically scores and pairs them.
                      </p>
                    </div>

                    <div className="radar-confidence-meter">
                      <div className="confidence-header-row">
                        <span className="confidence-label">Active Unsolved Campus Reports:</span>
                        <span className="confidence-value">{allUnsolvedCases.length} Cases</span>
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.5rem', marginTop: '0.75rem', textAlign: 'center' }}>
                        <div style={{ background: 'rgba(255,255,255,0.04)', padding: '0.5rem', borderRadius: '6px' }}>
                          <div style={{ fontSize: '0.7rem', color: '#94a3b8' }}>Unsolved Lost Items</div>
                          <div style={{ fontSize: '1.1rem', fontWeight: '800', color: '#fbbf24' }}>{unsolvedLost.length}</div>
                        </div>
                        <div style={{ background: 'rgba(255,255,255,0.04)', padding: '0.5rem', borderRadius: '6px' }}>
                          <div style={{ fontSize: '0.7rem', color: '#94a3b8' }}>Unclaimed Found Items</div>
                          <div style={{ fontSize: '1.1rem', fontWeight: '800', color: '#38bdf8' }}>{unsolvedFound.length}</div>
                        </div>
                      </div>
                    </div>

                    <div style={{ marginTop: '1rem', display: 'flex', gap: '0.5rem' }}>
                      {isAdmin ? (
                        <Link to="/admin" className="btn btn-primary btn-sm" style={{ flex: 1 }}>
                          <ShieldCheck size={14} style={{ marginRight: '4px' }} /> Go to Admin Panel
                        </Link>
                      ) : (
                        <>
                          <Link to="/report-lost" className="btn btn-outline-primary btn-sm" style={{ flex: 1, borderColor: 'rgba(56, 189, 248, 0.4)', color: '#38bdf8' }}>
                            Report Lost
                          </Link>
                          <Link to="/report-found" className="btn btn-primary btn-sm" style={{ flex: 1 }}>
                            Report Found
                          </Link>
                        </>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* ===================================================================
          2. CAMPUS BROADCAST: ALL UNSOLVED CASES ADVERTISEMENT BULLETIN
             Displays all active, unsolved lost and found cases for all campus users.
             AUTOMATICALLY REMOVED as soon as the case is solved/retrieved!
          =================================================================== */}
      <section style={{ padding: '3.5rem 0', backgroundColor: '#ffffff', borderBottom: '1px solid var(--border-color)' }}>
        <div className="container">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', padding: '0.35rem 0.85rem', backgroundColor: '#fef3c7', color: '#92400e', borderRadius: '9999px', fontSize: '0.8rem', fontWeight: '700', marginBottom: '0.5rem', border: '1px solid #fde68a' }}>
                <Megaphone size={14} /> Active Campus Advertisement Board
              </div>
              <h2 style={{ fontSize: '2rem', fontWeight: '800', color: 'var(--text-main)' }}>
                📢 Unsolved Cases Advertisements ({displayedAds.length})
              </h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem' }}>
                Public live broadcast of all unsolved lost & found cases. Once a case is verified and retrieved by its owner, it is immediately removed from this board.
              </p>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
              {isAdmin ? (
                <Link to="/admin" className="btn btn-primary" style={{ backgroundColor: '#2563eb', borderColor: '#1d4ed8' }}>
                  <ShieldCheck size={16} /> Admin Complaints Hub
                </Link>
              ) : (
                <>
                  <Link to="/report-lost" className="btn btn-primary" style={{ backgroundColor: '#d97706', borderColor: '#b45309' }}>
                    <FilePlus size={16} /> Advertise Lost Item
                  </Link>
                  <Link to="/report-found" className="btn btn-secondary" style={{ backgroundColor: '#059669', borderColor: '#047857', color: '#ffffff' }}>
                    <Gift size={16} /> Report Found Item
                  </Link>
                </>
              )}
            </div>
          </div>

          {/* Quick Filter Tabs: All Unsolved Cases, Lost Items, Found Items */}
          <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.75rem', flexWrap: 'wrap' }}>
            <button
              onClick={() => setAdFilter('ALL')}
              className={`btn btn-sm ${adFilter === 'ALL' ? 'btn-primary' : 'btn-secondary'}`}
              style={{
                borderRadius: '20px',
                fontWeight: '700',
                backgroundColor: adFilter === 'ALL' ? 'var(--primary-color)' : '#f1f5f9',
                color: adFilter === 'ALL' ? '#ffffff' : '#475569',
                border: '1px solid',
                borderColor: adFilter === 'ALL' ? 'var(--primary-color)' : '#cbd5e1',
                cursor: 'pointer'
              }}
            >
              All Unsolved Cases ({allUnsolvedCases.length})
            </button>
            <button
              onClick={() => setAdFilter('LOST')}
              className={`btn btn-sm ${adFilter === 'LOST' ? 'btn-primary' : 'btn-secondary'}`}
              style={{
                borderRadius: '20px',
                fontWeight: '700',
                backgroundColor: adFilter === 'LOST' ? '#d97706' : '#f1f5f9',
                color: adFilter === 'LOST' ? '#ffffff' : '#475569',
                border: '1px solid',
                borderColor: adFilter === 'LOST' ? '#d97706' : '#cbd5e1',
                cursor: 'pointer'
              }}
            >
              ⚠️ Lost Belongings ({unsolvedLost.length})
            </button>
            <button
              onClick={() => setAdFilter('FOUND')}
              className={`btn btn-sm ${adFilter === 'FOUND' ? 'btn-primary' : 'btn-secondary'}`}
              style={{
                borderRadius: '20px',
                fontWeight: '700',
                backgroundColor: adFilter === 'FOUND' ? '#059669' : '#f1f5f9',
                color: adFilter === 'FOUND' ? '#ffffff' : '#475569',
                border: '1px solid',
                borderColor: adFilter === 'FOUND' ? '#059669' : '#cbd5e1',
                cursor: 'pointer'
              }}
            >
              🟢 Found Belongings ({unsolvedFound.length})
            </button>
          </div>

          {displayedAds.length > 0 ? (
            <div className="grid-3" style={{ gap: '1.5rem' }}>
              {displayedAds.map(item => {
                const isLost = item.caseType === 'lost';
                return (
                  <div 
                    key={`${item.caseType}-${item.id}`} 
                    className="card" 
                    style={{ 
                      border: `2px solid ${isLost ? '#f59e0b' : '#10b981'}`, 
                      borderRadius: '14px', 
                      display: 'flex', 
                      flexDirection: 'column',
                      position: 'relative',
                      overflow: 'hidden',
                      boxShadow: isLost 
                        ? '0 10px 20px -5px rgba(245, 158, 11, 0.15)' 
                        : '0 10px 20px -5px rgba(16, 185, 129, 0.15)'
                    }}
                  >
                    <div style={{ position: 'absolute', top: '10px', right: '10px', zIndex: 5 }}>
                      <span className={`badge ${isLost ? 'badge-warning' : 'badge-success'}`} style={{ fontWeight: '800', letterSpacing: '0.04em' }}>
                        {isLost ? '⚠️ LOST & WANTED' : '🟢 FOUND ON CAMPUS'}
                      </span>
                    </div>

                    {item.imageUrl ? (
                      <img 
                        src={item.imageUrl} 
                        alt={item.itemName} 
                        style={{ width: '100%', height: '170px', objectFit: 'cover', borderRadius: '10px', marginBottom: '1rem' }} 
                      />
                    ) : (
                      <div style={{ 
                        height: '140px', 
                        backgroundColor: isLost ? '#fffbeb' : '#f0fdf4', 
                        borderRadius: '10px', 
                        display: 'flex', 
                        flexDirection: 'column', 
                        alignItems: 'center', 
                        justifyContent: 'center', 
                        marginBottom: '1rem',
                        border: `1px dashed ${isLost ? '#fde68a' : '#bbf7d0'}`,
                        color: isLost ? '#b45309' : '#15803d'
                      }}>
                        <Tag size={26} style={{ marginBottom: '0.35rem', opacity: 0.7 }} />
                        <span style={{ fontSize: '0.8rem', fontWeight: '700' }}>No Photo Provided</span>
                      </div>
                    )}

                    <h3 style={{ fontSize: '1.15rem', fontWeight: '800', color: 'var(--text-main)', marginBottom: '0.35rem' }}>
                      {item.itemName}
                    </h3>

                    <div style={{ display: 'flex', gap: '0.4rem', marginBottom: '0.75rem', flexWrap: 'wrap' }}>
                      <span className="badge badge-info" style={{ fontSize: '0.75rem' }}>
                        {item.category}
                      </span>
                      <span className={`badge ${isLost ? 'badge-warning' : 'badge-success'}`} style={{ fontSize: '0.75rem' }}>
                        {item.status || (isLost ? 'Active Search' : 'In Campus Custody')}
                      </span>
                    </div>

                    <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginBottom: '1rem', lineHeight: '1.5', flex: 1 }}>
                      "{item.description}"
                    </p>

                    <div style={{ fontSize: '0.825rem', color: 'var(--text-muted)', display: 'flex', flexDirection: 'column', gap: '0.4rem', marginBottom: '1.25rem', background: '#f8fafc', padding: '0.75rem', borderRadius: '8px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: isLost ? '#b45309' : '#047857', fontWeight: '600' }}>
                        <MapPin size={14} /> <strong>{isLost ? 'Lost At:' : 'Found At:'}</strong> {item.location}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <Calendar size={14} /> <strong>Date:</strong> {item.date}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <User size={14} /> <strong>{isLost ? 'Owner:' : 'Reported By:'}</strong> {isLost ? item.reportedBy : (item.foundBy || 'Campus Security')} {isLost ? `(${item.reportedByUsn || item.usn || 'Student'})` : (item.foundByUsn || item.usn ? `(${item.foundByUsn || item.usn})` : '')}
                      </div>
                    </div>

                    {/* Direct Action for Campus Users */}
                    {isAdmin ? (
                      <Link 
                        to="/admin"
                        className="btn btn-primary"
                        style={{ backgroundColor: '#2563eb', borderColor: '#1d4ed8', width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', fontWeight: '700' }}
                      >
                        <ShieldCheck size={16} /> Admin Governance Review
                      </Link>
                    ) : isLost ? (
                      <Link 
                        to={`/report-found?prefillItem=${encodeURIComponent(item.itemName)}&prefillCat=${encodeURIComponent(item.category)}&prefillLoc=${encodeURIComponent(item.location)}&prefillDesc=${encodeURIComponent(item.description)}`}
                        className="btn btn-primary"
                        style={{ backgroundColor: '#15803d', borderColor: '#166534', width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', fontWeight: '700' }}
                        title="Click if you found this item to submit a report and notify the owner"
                      >
                        <HandHelping size={16} /> I Found This Item! (Turn In)
                      </Link>
                    ) : (
                      <Link 
                        to={`/claim-verification?itemDetails=${encodeURIComponent(item.itemName + (item.description ? ' - ' + item.description : ''))}`}
                        className="btn btn-primary"
                        style={{ backgroundColor: '#2563eb', borderColor: '#1d4ed8', width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', fontWeight: '700' }}
                        title="Click if this is your item to submit an ownership claim"
                      >
                        <ShieldCheck size={16} /> This is Mine! (Claim Item)
                      </Link>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="card" style={{ textAlign: 'center', padding: '3rem 1.5rem', maxWidth: '600px', margin: '0 auto', backgroundColor: '#f0fdf4', borderColor: '#bbf7d0' }}>
              <div style={{ width: '56px', height: '56px', borderRadius: '50%', background: '#dcfce7', color: '#16a34a', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem auto' }}>
                <CheckCircle2 size={32} />
              </div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: '800', color: '#14532d', marginBottom: '0.5rem' }}>
                No Active Unsolved Cases!
              </h3>
              <p style={{ color: '#166534', fontSize: '0.9rem', marginBottom: '1.25rem' }}>
                All campus lost and found cases have been successfully resolved, verified, and retrieved by their rightful owners. If you have lost or found an item on campus, post an advertisement now!
              </p>
              {isAdmin ? (
                <Link to="/admin" className="btn btn-primary btn-sm">
                  <ShieldCheck size={16} /> Open Admin Dashboard
                </Link>
              ) : (
                <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap' }}>
                  <Link to="/report-lost" className="btn btn-primary btn-sm">
                    <FilePlus size={16} /> Post Lost Item Alert
                  </Link>
                  <Link to="/report-found" className="btn btn-secondary btn-sm" style={{ backgroundColor: '#059669', borderColor: '#047857', color: '#ffffff' }}>
                    <Gift size={16} /> Report Found Item
                  </Link>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* ===================================================================
          3. 4-STEP RECOVERY PIPELINE
          =================================================================== */}
      <section style={{ padding: '3.5rem 0', backgroundColor: '#ffffff' }}>
        <div className="container">
          <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
            <ObjectiveBadge text="Automated Asset Lifecycle" />
            <h2 style={{ fontSize: '2.15rem', fontWeight: '800', letterSpacing: '-0.02em', color: 'var(--text-main)', marginBottom: '0.65rem' }}>
              How SmartRecover Recovers Your Assets
            </h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '1rem', maxWidth: '650px', margin: '0 auto' }}>
              From initial photo reporting to automated neural similarity evaluation and secure USN identity claim handover.
            </p>
          </div>

          <div className="grid-4" style={{ gap: '1.5rem' }}>
            <div className="pipeline-step-card">
              <span className="step-card-number">01</span>
              <div className="step-card-icon" style={{ backgroundColor: '#eff6ff', color: '#2563eb' }}>
                <FilePlus size={26} />
              </div>
              <h3 style={{ fontSize: '1.15rem', fontWeight: '700', marginBottom: '0.5rem', color: 'var(--text-main)' }}>
                1. Report & Advertise
              </h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', lineHeight: '1.5', flex: 1 }}>
                Lost items immediately broadcast to the campus bulletin until verified and retrieved.
              </p>
              {isAdmin ? (
                <Link to="/admin" style={{ marginTop: '1rem', fontSize: '0.8rem', fontWeight: '700', color: '#2563eb', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                  Admin Hub <ArrowRight size={13} />
                </Link>
              ) : (
                <Link to="/report-lost" style={{ marginTop: '1rem', fontSize: '0.8rem', fontWeight: '700', color: '#2563eb', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                  Report Item <ArrowRight size={13} />
                </Link>
              )}
            </div>

            <div className="pipeline-step-card">
              <span className="step-card-number">02</span>
              <div className="step-card-icon" style={{ backgroundColor: '#f0fdf4', color: '#16a34a' }}>
                <Cpu size={26} />
              </div>
              <h3 style={{ fontSize: '1.15rem', fontWeight: '700', marginBottom: '0.5rem', color: 'var(--text-main)' }}>
                2. AI Similarity Scoring
              </h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', lineHeight: '1.5', flex: 1 }}>
                Algorithms calculate match percentage from owner details, founder descriptions, and photos.
              </p>
              <Link to="/ai-match" style={{ marginTop: '1rem', fontSize: '0.8rem', fontWeight: '700', color: '#16a34a', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                View Matches <ArrowRight size={13} />
              </Link>
            </div>

            <div className="pipeline-step-card">
              <span className="step-card-number">03</span>
              <div className="step-card-icon" style={{ backgroundColor: '#fef3c7', color: '#d97706' }}>
                <Gift size={26} />
              </div>
              <h3 style={{ fontSize: '1.15rem', fontWeight: '700', marginBottom: '0.5rem', color: 'var(--text-main)' }}>
                3. Reward to Founder
              </h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', lineHeight: '1.5', flex: 1 }}>
                Campus Admin verifies turned-in items. Founders immediately receive a 3-second scratch card reward!
              </p>
              <Link to="/my-activities" style={{ marginTop: '1rem', fontSize: '0.8rem', fontWeight: '700', color: '#d97706', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                Check Activities <ArrowRight size={13} />
              </Link>
            </div>

            <div className="pipeline-step-card">
              <span className="step-card-number">04</span>
              <div className="step-card-icon" style={{ backgroundColor: '#f3e8ff', color: '#9333ea' }}>
                <ShieldCheck size={26} />
              </div>
              <h3 style={{ fontSize: '1.15rem', fontWeight: '700', marginBottom: '0.5rem', color: 'var(--text-main)' }}>
                4. Safe Retrieval & Close
              </h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', lineHeight: '1.5', flex: 1 }}>
                Owner verifies identity. Once retrieved, the advertisement is automatically removed from the Home page!
              </p>
              <Link to="/claim-verification" style={{ marginTop: '1rem', fontSize: '0.8rem', fontWeight: '700', color: '#9333ea', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                Submit Claim <ArrowRight size={13} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================================
          4. GOOD SAMARITAN REWARD SHOWCASE
          =================================================================== */}
      <section style={{ padding: '4rem 0', backgroundColor: '#ffffff' }}>
        <div className="container">
          <div className="good-samaritan-banner">
            <div className="grid-2" style={{ alignItems: 'center', gap: '2.5rem' }}>
              <div>
                <span className="badge badge-warning" style={{ marginBottom: '1rem', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Award size={14} /> Campus Contributor Reward Program
                </span>
                <h2 style={{ fontSize: '2rem', fontWeight: '800', lineHeight: '1.25', marginBottom: '1rem', color: '#ffffff' }}>
                  Turn In Found Items. Unlock Good Samaritan Scratch Cards!
                </h2>
                <p style={{ color: '#cbd5e1', fontSize: '0.95rem', lineHeight: '1.6', marginBottom: '1.75rem' }}>
                  Every student who discovers and reports a lost item receives an official digital scratch card with canteen & stationery discount vouchers upon Admin verification at the Security Desk.
                </p>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem' }}>
                  {isAdmin ? (
                    <Link to="/admin" className="btn btn-primary btn-lg" style={{ backgroundColor: '#f59e0b', borderColor: '#d97706', color: '#78350f', fontWeight: '700' }}>
                      <ShieldCheck size={18} style={{ marginRight: '6px' }} /> Open Admin Complaints & Rewards Hub
                    </Link>
                  ) : (
                    <>
                      <Link to="/report-found" className="btn btn-primary btn-lg" style={{ backgroundColor: '#f59e0b', borderColor: '#d97706', color: '#78350f', fontWeight: '700' }}>
                        <Gift size={18} /> Report Found Item Now
                      </Link>
                      <Link to="/my-activities" className="btn btn-secondary btn-lg" style={{ background: 'rgba(255,255,255,0.1)', color: '#ffffff', borderColor: 'rgba(255,255,255,0.2)' }}>
                        View My Rewards
                      </Link>
                    </>
                  )}
                </div>
              </div>

              <div>
                <div style={{ background: 'rgba(255,255,255,0.06)', borderRadius: '16px', padding: '1.75rem', border: '1px solid rgba(255,255,255,0.15)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
                    <div style={{ padding: '0.6rem', background: '#f59e0b', borderRadius: '10px', color: '#78350f' }}>
                      <Gift size={24} />
                    </div>
                    <div>
                      <h4 style={{ fontSize: '1.05rem', fontWeight: '700', color: '#ffffff' }}>Campus Partner Vouchers</h4>
                      <p style={{ fontSize: '0.8rem', color: '#cbd5e1' }}>Automatically issued to founders</p>
                    </div>
                  </div>
                  <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '0.65rem', color: '#e2e8f0', fontSize: '0.875rem' }}>
                    <li style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <CheckCircle2 size={16} style={{ color: '#34d399' }} /> 100% Free Hot Beverage & Snack (Campus Canteen)
                    </li>
                    <li style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <CheckCircle2 size={16} style={{ color: '#34d399' }} /> 15% OFF Spiral Binding & Stationery (Co-Op Store)
                    </li>
                    <li style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <CheckCircle2 size={16} style={{ color: '#34d399' }} /> Verified Campus Contributor Badge on Student Profile
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================================
          7. CORE OBJECTIVES
          =================================================================== */}
      <section style={{ padding: '4rem 0', backgroundColor: 'var(--bg-light)' }}>
        <div className="container">
          <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
            <ObjectiveBadge objectiveNumber={4} />
            <h2 style={{ fontSize: '2rem', fontWeight: '800', color: 'var(--text-main)', marginBottom: '0.5rem' }}>
              System Architecture & Core Objectives
            </h2>
            <p style={{ color: 'var(--text-muted)' }}>
              Automated multi-parameter matching, advertisement bulletin, and secure verification.
            </p>
          </div>

          <div className="grid-2" style={{ gap: '1.5rem' }}>
            {projectDetails.objectives.map((obj) => (
              <div key={obj.id} className="card" style={{ display: 'flex', gap: '1.25rem', borderLeft: '4px solid var(--primary-color)' }}>
                <div style={{ 
                  width: '50px', 
                  height: '50px', 
                  borderRadius: '12px', 
                  backgroundColor: 'var(--primary-light)', 
                  color: 'var(--primary-color)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}>
                  {obj.id === 1 && <FilePlus size={26} />}
                  {obj.id === 2 && <Cpu size={26} />}
                  {obj.id === 3 && <CheckCircle2 size={26} />}
                  {obj.id === 4 && <ShieldCheck size={26} />}
                </div>
                <div>
                  <div style={{ fontSize: '0.75rem', fontWeight: '800', textTransform: 'uppercase', color: 'var(--primary-color)', marginBottom: '0.25rem' }}>
                    Objective 0{obj.id}
                  </div>
                  <h3 style={{ fontSize: '1.15rem', fontWeight: '700', marginBottom: '0.5rem', color: 'var(--text-main)' }}>
                    {obj.title.split(': ')[1] || obj.title}
                  </h3>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', lineHeight: '1.5' }}>
                    {obj.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
