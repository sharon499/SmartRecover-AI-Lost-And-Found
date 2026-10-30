import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles, ArrowRight, X, AlertCircle, Cpu } from 'lucide-react';

export default function MatchNotificationPopup({ match, onClose }) {
  const navigate = useNavigate();

  if (!match) return null;

  const handleReviewMatch = () => {
    onClose();
    navigate('/ai-match');
  };

  return (
    <div className="match-popup-backdrop">
      <div className="match-popup-card">
        <div className="match-popup-header">
          <div className="match-pulse-badge">
            <Sparkles size={14} style={{ color: '#2563eb' }} />
            <span>AI Match Detected!</span>
          </div>
          <button 
            onClick={onClose} 
            className="close-btn" 
            style={{ fontSize: '1.2rem', padding: '0.2rem' }}
          >
            <X size={18} />
          </button>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
          <div style={{ padding: '0.5rem', backgroundColor: 'var(--primary-light)', borderRadius: '8px', color: 'var(--primary-color)' }}>
            <Cpu size={20} />
          </div>
          <div>
            <h4 style={{ fontSize: '0.95rem', fontWeight: '700', color: 'var(--text-main)', marginBottom: '0.25rem' }}>
              Potential Match Found ({match.similarityPercentage || 94}% Similarity)
            </h4>
            <p style={{ fontSize: '0.825rem', color: 'var(--text-muted)', lineHeight: '1.4' }}>
              Lost report <strong>"{match.lostItem?.name || match.itemName || 'HP Laptop Backpack'}"</strong> has been matched with a found item report!
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.75rem' }}>
          <button onClick={handleReviewMatch} className="btn btn-primary btn-sm" style={{ flex: 1 }}>
            View AI Match & Claim <ArrowRight size={14} />
          </button>
          <button onClick={onClose} className="btn btn-secondary btn-sm">
            Dismiss
          </button>
        </div>
      </div>
    </div>
  );
}
