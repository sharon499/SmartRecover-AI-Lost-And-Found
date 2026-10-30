import React, { useEffect, useState } from 'react';
import { Gift, CheckCircle2, X, Sparkles, AlertCircle } from 'lucide-react';

export default function AutoVanishingToast({ notification, onClose, onOpenReward }) {
  const [progress, setProgress] = useState(100);

  useEffect(() => {
    if (!notification) return;

    // 3000ms duration with progress bar interval
    const duration = 3000;
    const intervalTime = 50;
    const step = (intervalTime / duration) * 100;

    const timer = setTimeout(() => {
      onClose();
    }, duration);

    const progressInterval = setInterval(() => {
      setProgress((prev) => Math.max(0, prev - step));
    }, intervalTime);

    return () => {
      clearTimeout(timer);
      clearInterval(progressInterval);
    };
  }, [notification, onClose]);

  if (!notification) return null;

  return (
    <div 
      className="match-popup-backdrop" 
      style={{ zIndex: 1000, maxWidth: '420px', bottom: '2rem', right: '2rem' }}
    >
      <div 
        className="match-popup-card" 
        style={{ 
          border: '2px solid #f59e0b', 
          backgroundColor: '#ffffff',
          boxShadow: '0 20px 25px -5px rgba(245, 158, 11, 0.25), 0 10px 10px -5px rgba(0, 0, 0, 0.1)',
          padding: '1.25rem 1.25rem 1rem 1.25rem',
          position: 'relative',
          overflow: 'hidden'
        }}
      >
        {/* Progress Bar that runs out in 3 seconds */}
        <div 
          style={{ 
            position: 'absolute', 
            top: 0, 
            left: 0, 
            height: '4px', 
            backgroundColor: '#f59e0b', 
            width: `${progress}%`, 
            transition: 'width 0.05s linear' 
          }} 
        />

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.65rem' }}>
          <span className="badge badge-warning" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', padding: '0.3rem 0.65rem' }}>
            <Gift size={14} /> {notification.title || "Admin Approval & Reward Unlocked!"}
          </span>
          <button 
            onClick={onClose} 
            className="close-btn" 
            style={{ fontSize: '1.1rem', color: '#64748b', padding: '0.2rem' }}
          >
            <X size={16} />
          </button>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
          <div style={{ 
            padding: '0.6rem', 
            backgroundColor: '#fef3c7', 
            color: '#b45309', 
            borderRadius: '10px', 
            flexShrink: 0 
          }}>
            <Sparkles size={22} />
          </div>
          <div>
            <h4 style={{ fontSize: '0.975rem', fontWeight: '700', color: 'var(--text-main)', marginBottom: '0.25rem' }}>
              {notification.headline || "Reward Scratch Card Issued!"}
            </h4>
            <p style={{ fontSize: '0.825rem', color: 'var(--text-muted)', lineHeight: '1.4' }}>
              {notification.message || "Admin verified your reported found item and issued a Good Samaritan Scratch Card!"}
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.5rem', paddingTop: '0.5rem', borderTop: '1px solid #f1f5f9' }}>
          <span style={{ fontSize: '0.725rem', color: '#94a3b8' }}>
            Auto-closing in 3s...
          </span>
          {notification.coupon && onOpenReward ? (
            <button 
              onClick={() => {
                onClose();
                onOpenReward(notification.coupon);
              }} 
              className="btn btn-primary btn-sm"
              style={{ backgroundColor: '#d97706', borderColor: '#b45309', padding: '0.3rem 0.75rem', fontSize: '0.8rem' }}
            >
              <Gift size={13} /> Scratch Now
            </button>
          ) : (
            <button 
              onClick={onClose} 
              className="btn btn-secondary btn-sm"
              style={{ padding: '0.3rem 0.75rem', fontSize: '0.8rem' }}
            >
              Dismiss
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
