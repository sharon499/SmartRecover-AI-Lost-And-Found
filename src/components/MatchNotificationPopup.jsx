import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles, ArrowRight, X, Cpu } from 'lucide-react';

export default function MatchNotificationPopup({ match, onClose }) {
  const navigate = useNavigate();

  if (!match) return null;

  const isSolved = match.solved || String(match.status || '').toLowerCase().includes('solved');
  const isFinder = match.userRole === 'found';
  const score = match.confidenceScore ?? match.similarityPercentage ?? 0;
  const itemName = isFinder
    ? (match.foundItem?.itemName || match.foundItem?.name || match.itemName || 'Your Found Item')
    : (match.lostItem?.itemName || match.lostItem?.name || match.itemName || 'Your Lost Item');
  const otherLocation = isFinder ? match.lostItem?.location : match.foundItem?.location;
  const extraCount = match.extraMatchCount || 0;

  const handleReviewMatch = () => {
    onClose();
    navigate(isSolved ? '/ai-match' : '/my-activities');
  };

  return (
    <div className="match-popup-backdrop">
      <div className="match-popup-card">
        <div className="match-popup-header">
          <div className="match-pulse-badge">
            <Sparkles size={14} style={{ color: '#2563eb' }} />
            <span>{isSolved ? 'Matched Case Solved!' : 'AI Match Found for Your Item!'}</span>
          </div>
          <button
            onClick={onClose}
            className="close-btn"
            style={{ fontSize: '1.2rem', padding: '0.2rem' }}
            aria-label="Close match notification"
          >
            <X size={18} />
          </button>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
          <div style={{ padding: '0.5rem', backgroundColor: isSolved ? '#dcfce7' : 'var(--primary-light)', borderRadius: '8px', color: isSolved ? '#16a34a' : 'var(--primary-color)' }}>
            <Cpu size={20} />
          </div>
          <div>
            <h4 style={{ fontSize: '0.95rem', fontWeight: '700', color: 'var(--text-main)', marginBottom: '0.25rem' }}>
              {score}% Match Confidence — {match.status || 'Potential Match'}
            </h4>
            <p style={{ fontSize: '0.825rem', color: 'var(--text-muted)', lineHeight: '1.45', margin: 0 }}>
              {isFinder ? (
                <>
                  Your reported found item <strong>"{itemName}"</strong> matched a lost-item complaint
                  {otherLocation ? <> from <strong>{otherLocation}</strong></> : null}.
                  {isSolved ? ' Case has been marked Solved!' : ' Campus Admin is reviewing the match.'}
                </>
              ) : (
                <>
                  Good news! Your lost item <strong>"{itemName}"</strong> matched a found item report
                  {otherLocation ? <> at <strong>{otherLocation}</strong></> : null}.
                  {isSolved ? ' Case has been marked Solved!' : ' Awaiting Admin verification & handover.'}
                </>
              )}
              {extraCount > 0 && (
                <span style={{ display: 'block', marginTop: '0.25rem', fontWeight: '600', color: 'var(--primary-color)' }}>
                  + {extraCount} more matched {extraCount === 1 ? 'report' : 'reports'} in your account
                </span>
              )}
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.75rem' }}>
          <button onClick={handleReviewMatch} className="btn btn-primary btn-sm" style={{ flex: 1 }}>
            {isSolved ? 'View Solved Match' : 'View My Activities'} <ArrowRight size={14} />
          </button>
          <button onClick={onClose} className="btn btn-secondary btn-sm">
            Dismiss
          </button>
        </div>
      </div>
    </div>
  );
}
