import React, { useState } from 'react';
import {
  CheckCircle2,
  Cpu,
  Gift,
  Phone,
  Mail,
  ShieldCheck,
  Clock,
  ChevronDown,
  ChevronUp,
  Sparkles,
  User,
  MapPin,
  Calendar,
  Tag,
  History
} from 'lucide-react';

export default function SolvedCaseDetails({
  match,
  currentUser,
  registeredUsers = [],
  userRewards = [],
  onOpenBreakdown
}) {
  const [showTimeline, setShowTimeline] = useState(false);

  if (!match) return null;

  const isAdmin = currentUser?.role === 'admin';
  const currentUsn = currentUser?.usn ? currentUser.usn.toUpperCase() : '';

  const lostItem = match.lostItem || {};
  const foundItem = match.foundItem || {};
  const lostUsn = (lostItem.reportedByUsn || lostItem.usn || '').toUpperCase();
  const foundUsn = (foundItem.foundByUsn || foundItem.usn || '').toUpperCase();
  const isLostOwner = Boolean(currentUsn && lostUsn && currentUsn === lostUsn);
  const isFounder = Boolean(currentUsn && foundUsn && currentUsn === foundUsn);

  const lostUser = registeredUsers.find((u) => lostUsn && u.usn?.toUpperCase() === lostUsn);
  const foundUser = registeredUsers.find((u) => foundUsn && u.usn?.toUpperCase() === foundUsn);

  const lostPhone = lostItem.contactPhone || lostItem.phone || lostUser?.phone || '';
  const lostEmail = lostItem.contactEmail || lostItem.email || lostUser?.email || '';
  const lostDept = lostItem.department || lostUser?.department || '';

  const foundPhone = foundItem.contactPhone || foundItem.phone || foundUser?.phone || '';
  const foundEmail = foundItem.contactEmail || foundItem.email || foundUser?.email || '';
  const foundDept = foundItem.department || foundUser?.department || '';

  const confidence = match.confidenceScore ?? match.similarityPercentage ?? 0;
  const hasImageScore = match.imageScore !== null && match.imageScore !== undefined;
  const hasLocationScore = match.locationScore !== null && match.locationScore !== undefined;
  const metrics = match.imageMetrics || match.breakdown?.imageMetrics || null;
  const weights = match.weightsUsed || match.breakdown?.weightsUsed || {
    image: hasImageScore ? 55 : 0,
    description: hasImageScore ? 30 : 70,
    location: hasLocationScore ? (hasImageScore ? 15 : 30) : 0
  };

  const reward =
    match.rewardIssued ||
    userRewards.find((r) => r.matchId === match.matchId) ||
    null;

  const canSeeFullLostContact = isAdmin || isLostOwner;
  const canSeeFullFoundContact = isAdmin || isFounder;
  const canSeeVoucherCode = isAdmin || isFounder;

  const evalTime = match.evaluationTimestamp
    ? new Date(match.evaluationTimestamp).toLocaleString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      })
    : 'Recorded';

  const history = Array.isArray(match.actionHistory) ? match.actionHistory : [];

  return (
    <div
      className="card"
      style={{
        borderLeft: '5px solid #16a34a',
        backgroundColor: '#ffffff',
        padding: '1.5rem',
        boxShadow: 'var(--shadow-sm)'
      }}
    >
      {/* Top Official Resolution Banner */}
      <div
        style={{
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
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#15803d', fontWeight: '800', fontSize: '0.9rem' }}>
          <CheckCircle2 size={18} /> CASE OFFICIALLY SOLVED & ASSET RETRIEVED
        </div>
        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
          <span className="badge badge-success" style={{ fontWeight: '700' }}>
            Admin Verified & Approved ✓
          </span>
          {(isLostOwner || isFounder) && (
            <span className="badge badge-info" style={{ fontWeight: '700' }}>
              {isLostOwner ? 'Your Lost Item' : 'Your Found Item'}
            </span>
          )}
        </div>
      </div>

      {/* Header Row: Match ID, Report IDs, Confidence */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.15rem', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{ padding: '0.55rem', backgroundColor: '#dcfce7', color: '#16a34a', borderRadius: '8px' }}>
            <Cpu size={22} />
          </div>
          <div>
            <h3 style={{ fontSize: '1.15rem', fontWeight: '800', margin: 0 }}>
              Case ID: {match.matchId}
            </h3>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
              Lost ID: <strong>{match.lostReportId || lostItem.id || 'N/A'}</strong> • Found ID: <strong>{match.foundReportId || foundItem.id || 'N/A'}</strong> • Resolved: <strong>{match.resolutionDate || match.approvalDate || 'Recorded'}</strong>
            </div>
          </div>
        </div>

        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: '1.45rem', fontWeight: '800', color: '#15803d', lineHeight: 1.1 }}>
            {confidence}% Match
          </div>
          <div className="progress-bar-container" style={{ width: '140px', height: '6px', marginTop: '0.35rem', marginLeft: 'auto' }}>
            <div className="progress-bar-fill progress-high" style={{ width: `${confidence}%`, backgroundColor: '#16a34a' }} />
          </div>
          <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
            Weights: {weights.image > 0 ? `Img ${weights.image}% · ` : ''}Desc {weights.description}%{weights.location > 0 ? ` · Loc ${weights.location}%` : ''}
          </div>
        </div>
      </div>

      {/* Complete Side-by-Side Item & User Details */}
      <div className="grid-2" style={{ backgroundColor: '#f8fafc', padding: '1.15rem', borderRadius: '8px', marginBottom: '1rem', border: '1px solid var(--border-color)', gap: '1rem' }}>
        {/* Lost Item Side */}
        <div style={{ display: 'flex', gap: '0.85rem', alignItems: 'flex-start' }}>
          {lostItem.imageUrl ? (
            <img src={lostItem.imageUrl} alt={lostItem.itemName || lostItem.name} className="item-thumbnail" />
          ) : (
            <div className="item-thumbnail" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#e2e8f0', fontSize: '0.7rem', color: '#64748b' }}>No Photo</div>
          )}
          <div style={{ flex: 1, fontSize: '0.82rem', display: 'flex', flexDirection: 'column', gap: '0.22rem' }}>
            <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center', flexWrap: 'wrap' }}>
              <span className="badge badge-warning" style={{ fontSize: '0.68rem' }}>Lost Report</span>
              {lostItem.category && (
                <span className="badge badge-info" style={{ fontSize: '0.68rem' }}>
                  <Tag size={10} /> {lostItem.category}
                </span>
              )}
            </div>
            <h4 style={{ fontSize: '0.96rem', fontWeight: '700', margin: '0.15rem 0 0.1rem 0' }}>
              {lostItem.itemName || lostItem.name || 'Lost Item'}
            </h4>
            <div style={{ color: 'var(--text-muted)' }}>
              <MapPin size={12} style={{ display: 'inline', marginRight: '3px' }} />
              <strong>Location:</strong> {lostItem.location || 'Campus Zone'}
            </div>
            <div style={{ color: 'var(--text-muted)' }}>
              <Calendar size={12} style={{ display: 'inline', marginRight: '3px' }} />
              <strong>Reported:</strong> {lostItem.timeReceived || lostItem.date || 'N/A'}
            </div>
            <div style={{ padding: '0.4rem 0.55rem', backgroundColor: '#fff', borderRadius: '6px', border: '1px solid #e2e8f0', color: '#334155', marginTop: '0.15rem' }}>
              <strong>Description:</strong> "{lostItem.description || 'N/A'}"
            </div>
            {canSeeFullLostContact && (
              <div style={{ marginTop: '0.25rem', padding: '0.4rem 0.55rem', backgroundColor: '#fffbeb', borderRadius: '6px', border: '1px solid #fde68a', fontSize: '0.78rem' }}>
                <div><User size={11} style={{ display: 'inline', marginRight: '3px' }} /><strong>Owner:</strong> {lostItem.reportedBy || lostUser?.name || 'Student'} ({lostUsn || 'N/A'}){lostDept ? ` • ${lostDept}` : ''}</div>
                {lostPhone && <div><Phone size={11} style={{ display: 'inline', marginRight: '3px', color: '#16a34a' }} /><a href={`tel:${lostPhone}`} style={{ color: '#16a34a', fontWeight: '600', textDecoration: 'none' }}>{lostPhone}</a></div>}
                {lostEmail && <div><Mail size={11} style={{ display: 'inline', marginRight: '3px', color: '#2563eb' }} /><a href={`mailto:${lostEmail}`} style={{ color: '#2563eb', textDecoration: 'none' }}>{lostEmail}</a></div>}
              </div>
            )}
          </div>
        </div>

        {/* Found Item Side */}
        <div style={{ display: 'flex', gap: '0.85rem', borderLeft: '1px solid var(--border-color)', paddingLeft: '1rem', alignItems: 'flex-start' }}>
          {foundItem.imageUrl ? (
            <img src={foundItem.imageUrl} alt={foundItem.itemName || foundItem.name} className="item-thumbnail" />
          ) : (
            <div className="item-thumbnail" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#e2e8f0', fontSize: '0.7rem', color: '#64748b' }}>No Photo</div>
          )}
          <div style={{ flex: 1, fontSize: '0.82rem', display: 'flex', flexDirection: 'column', gap: '0.22rem' }}>
            <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center', flexWrap: 'wrap' }}>
              <span className="badge badge-info" style={{ fontSize: '0.68rem' }}>Found Report</span>
              {foundItem.category && (
                <span className="badge badge-success" style={{ fontSize: '0.68rem' }}>
                  <Tag size={10} /> {foundItem.category}
                </span>
              )}
            </div>
            <h4 style={{ fontSize: '0.96rem', fontWeight: '700', margin: '0.15rem 0 0.1rem 0' }}>
              {foundItem.itemName || foundItem.name || 'Found Item'}
            </h4>
            <div style={{ color: 'var(--text-muted)' }}>
              <MapPin size={12} style={{ display: 'inline', marginRight: '3px' }} />
              <strong>Location:</strong> {foundItem.location || 'Campus Zone'}
            </div>
            <div style={{ color: 'var(--text-muted)' }}>
              <Calendar size={12} style={{ display: 'inline', marginRight: '3px' }} />
              <strong>Handover:</strong> {foundItem.timeReceived || foundItem.date || 'N/A'}
            </div>
            <div style={{ padding: '0.4rem 0.55rem', backgroundColor: '#fff', borderRadius: '6px', border: '1px solid #e2e8f0', color: '#334155', marginTop: '0.15rem' }}>
              <strong>Description:</strong> "{foundItem.description || 'N/A'}"
            </div>
            {canSeeFullFoundContact && (
              <div style={{ marginTop: '0.25rem', padding: '0.4rem 0.55rem', backgroundColor: '#ecfdf5', borderRadius: '6px', border: '1px solid #a7f3d0', fontSize: '0.78rem' }}>
                <div><User size={11} style={{ display: 'inline', marginRight: '3px' }} /><strong>Found By:</strong> {foundItem.foundBy || foundUser?.name || 'Student'} ({foundUsn || 'N/A'}){foundDept ? ` • ${foundDept}` : ''}</div>
                {foundPhone && <div><Phone size={11} style={{ display: 'inline', marginRight: '3px', color: '#16a34a' }} /><a href={`tel:${foundPhone}`} style={{ color: '#16a34a', fontWeight: '600', textDecoration: 'none' }}>{foundPhone}</a></div>}
                {foundEmail && <div><Mail size={11} style={{ display: 'inline', marginRight: '3px', color: '#2563eb' }} /><a href={`mailto:${foundEmail}`} style={{ color: '#2563eb', textDecoration: 'none' }}>{foundEmail}</a></div>}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Individual AI Scores + Pixel CV Sub-Metrics */}
      <div style={{ padding: '0.85rem 1rem', backgroundColor: '#f1f5f9', borderRadius: '8px', marginBottom: '1rem', border: '1px solid #e2e8f0' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', fontSize: '0.8rem' }}>
            <span style={{ background: '#fff', padding: '0.2rem 0.55rem', borderRadius: '5px', border: '1px solid #cbd5e1' }}>
              📸 Image: <strong style={{ color: '#7c3aed' }}>{hasImageScore ? `${match.imageScore}%` : 'N/A'}</strong>
            </span>
            <span style={{ background: '#fff', padding: '0.2rem 0.55rem', borderRadius: '5px', border: '1px solid #cbd5e1' }}>
              📝 Description: <strong style={{ color: '#15803d' }}>{match.descriptionScore ?? 0}%</strong>
            </span>
            <span style={{ background: '#fff', padding: '0.2rem 0.55rem', borderRadius: '5px', border: '1px solid #cbd5e1' }}>
              📍 Location: <strong style={{ color: '#b45309' }}>{hasLocationScore ? `${match.locationScore}%` : 'N/A'}</strong>
            </span>
          </div>
          <span style={{ fontSize: '0.78rem', fontWeight: '700', color: '#15803d' }}>
            ✓ Criteria Met: {match.satisfiedCriteria?.join(' + ') || 'Verified'}
          </span>
        </div>
        {metrics && metrics.hashSimilarity !== undefined && (
          <div style={{ marginTop: '0.55rem', display: 'flex', flexWrap: 'wrap', gap: '0.4rem', fontSize: '0.72rem', color: '#475569' }}>
            <span style={{ fontWeight: '700' }}>Pixel CV:</span>
            <span style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '4px', padding: '0.1rem 0.4rem' }}>Hash: <strong>{metrics.hashSimilarity}%</strong></span>
            <span style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '4px', padding: '0.1rem 0.4rem' }}>Layout NCC: <strong>{metrics.luminanceNCC}%</strong></span>
            <span style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '4px', padding: '0.1rem 0.4rem' }}>Edges: <strong>{metrics.edgeSimilarity}%</strong></span>
            {metrics.interiorDetail !== undefined && (
              <span style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '4px', padding: '0.1rem 0.4rem' }}>Interior: <strong>{metrics.interiorDetail}%</strong></span>
            )}
            <span style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '4px', padding: '0.1rem 0.4rem' }}>Color Layout: <strong>{metrics.colorLayout}%</strong></span>
            <span style={{ background: '#fff', border: '1px solid #e2e8f0', borderRadius: '4px', padding: '0.1rem 0.4rem' }}>Color Hist: <strong>{metrics.colorHistogram}%</strong></span>
          </div>
        )}
      </div>

      {/* Resolution Metadata & Reward Summary */}
      <div className="grid-3" style={{ gap: '0.75rem', marginBottom: '1rem', fontSize: '0.8rem' }}>
        <div style={{ padding: '0.65rem 0.8rem', backgroundColor: '#eff6ff', borderRadius: '6px', border: '1px solid #bfdbfe' }}>
          <div style={{ fontWeight: '700', color: '#1e40af', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
            <ShieldCheck size={14} /> Verification
          </div>
          <div style={{ color: '#1e3a8a', marginTop: '0.2rem' }}>{match.verifiedBy || 'Campus Admin'}</div>
          <div style={{ color: '#64748b', fontSize: '0.73rem' }}>{match.verificationDate || 'Verified'}</div>
        </div>

        <div style={{ padding: '0.65rem 0.8rem', backgroundColor: '#f0fdf4', borderRadius: '6px', border: '1px solid #bbf7d0' }}>
          <div style={{ fontWeight: '700', color: '#166534', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
            <CheckCircle2 size={14} /> Final Approval
          </div>
          <div style={{ color: '#14532d', marginTop: '0.2rem' }}>{match.approvedBy || 'Administration'}</div>
          <div style={{ color: '#64748b', fontSize: '0.73rem' }}>{match.approvalDate || match.resolutionDate || 'Solved'}</div>
        </div>

        <div style={{ padding: '0.65rem 0.8rem', backgroundColor: '#fefce8', borderRadius: '6px', border: '1px solid #fef08a' }}>
          <div style={{ fontWeight: '700', color: '#854d0e', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
            <Gift size={14} /> Good Samaritan Reward
          </div>
          {reward ? (
            <>
              <div style={{ color: '#713f12', marginTop: '0.2rem' }}>{reward.title} ({reward.discount})</div>
              <div style={{ color: '#64748b', fontSize: '0.73rem' }}>
                {canSeeVoucherCode ? <>Code: <strong>{reward.code}</strong></> : `Issued on ${reward.date || match.resolutionDate || 'resolution'}`}
              </div>
            </>
          ) : (
            <div style={{ color: '#64748b', marginTop: '0.2rem' }}>Issued on case closure</div>
          )}
        </div>
      </div>

      {/* Footer Actions: Evaluation Time, Timeline Toggle & Breakdown Modal */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.65rem' }}>
        <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
          <Clock size={13} /> Evaluated: {evalTime}
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          {history.length > 0 && (
            <button
              type="button"
              onClick={() => setShowTimeline((prev) => !prev)}
              className="btn btn-secondary btn-sm"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}
            >
              <History size={13} /> {showTimeline ? 'Hide Timeline' : `Case Timeline (${history.length})`}
              {showTimeline ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
            </button>
          )}
          {onOpenBreakdown && (
            <button
              type="button"
              onClick={() => onOpenBreakdown(match)}
              className="btn btn-outline-primary btn-sm"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', borderColor: '#38bdf8', color: '#0284c7' }}
            >
              <Sparkles size={14} /> View Score Breakdown
            </button>
          )}
        </div>
      </div>

      {/* Expandable Full Action History Timeline */}
      {showTimeline && history.length > 0 && (
        <div style={{ marginTop: '1rem', paddingTop: '0.85rem', borderTop: '1px dashed var(--border-color)' }}>
          <h4 style={{ fontSize: '0.85rem', fontWeight: '700', color: '#334155', marginBottom: '0.55rem' }}>
            Complete Case Action History
          </h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
            {history.map((act, idx) => (
              <div key={idx} style={{ padding: '0.5rem 0.7rem', backgroundColor: '#f8fafc', borderRadius: '6px', border: '1px solid #e2e8f0', fontSize: '0.8rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.3rem' }}>
                  <strong style={{ color: '#0f172a' }}>{act.action}</strong>
                  <span style={{ color: '#64748b', fontSize: '0.73rem' }}>
                    {act.by ? `${act.by} • ` : ''}
                    {act.timestamp ? new Date(act.timestamp).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : ''}
                  </span>
                </div>
                <div style={{ color: '#475569', marginTop: '0.15rem' }}>{act.note || act.reason || 'Event logged'}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
