import React, { useState } from 'react';
import { Gift, Sparkles, Check, Copy, X, Award } from 'lucide-react';

export default function ScratchCardModal({ coupon, onClose, onClaim }) {
  const [isScratched, setIsScratched] = useState(false);
  const [copied, setCopied] = useState(false);

  const defaultCoupon = coupon || {
    id: `CPN-${Math.floor(1000 + Math.random() * 9000)}`,
    code: 'CAMPUS-HERO-FREE-MEAL',
    title: 'Campus Canteen Good Samaritan Meal Voucher',
    discount: '100% OFF (₹150 Value)',
    description: 'Thank you for reporting a found item and keeping our campus honest & safe!',
    validity: 'Valid for 30 days at Main Campus Canteen'
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(defaultCoupon.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleReveal = () => {
    setIsScratched(true);
    if (onClaim) onClaim({ ...defaultCoupon, isScratched: true });
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" style={{ maxWidth: '520px', padding: '1.5rem', background: '#0f172a' }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid #334155', paddingBottom: '0.75rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#fbbf24' }}>
            <Award size={22} />
            <h3 style={{ fontSize: '1.15rem', fontWeight: '700', color: '#ffffff', margin: 0 }}>
              Campus Contributor Reward!
            </h3>
          </div>
          <button className="close-btn" style={{ color: '#94a3b8' }} onClick={onClose}><X size={20} /></button>
        </div>

        <div className="scratch-card-box">
          <div style={{ marginBottom: '1.25rem' }}>
            <span className="badge badge-warning" style={{ marginBottom: '0.5rem', padding: '0.3rem 0.75rem' }}>
              🎁 Exclusive for Found Item Reporters
            </span>
            <h2 style={{ fontSize: '1.35rem', fontWeight: '800', color: '#ffffff', marginBottom: '0.35rem' }}>
              You Earned a Scratch Card!
            </h2>
            <p style={{ color: '#94a3b8', fontSize: '0.85rem' }}>
              Thank you for turning in a found item. Scratch the card below to reveal your campus reward coupon!
            </p>
          </div>

          {!isScratched ? (
            <div className="scratch-foil" onClick={handleReveal}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem' }}>
                <Sparkles size={36} style={{ color: '#fbbf24', animation: 'spin 3s linear infinite' }} />
                <h3 style={{ color: '#1e293b', fontWeight: '800', fontSize: '1.15rem', textTransform: 'uppercase' }}>
                  Click to Scratch & Reveal
                </h3>
                <p style={{ color: '#334155', fontSize: '0.8rem', fontWeight: '600' }}>
                  Tap anywhere on this card
                </p>
              </div>
            </div>
          ) : (
            <div className="scratch-revealed">
              <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '0.5rem' }}>
                <Gift size={32} style={{ color: '#b45309' }} />
              </div>
              <h3 style={{ fontSize: '1.1rem', fontWeight: '800', color: '#78350f', marginBottom: '0.25rem' }}>
                {defaultCoupon.title}
              </h3>
              <p style={{ fontSize: '0.85rem', color: '#92400e', fontWeight: '600', marginBottom: '0.5rem' }}>
                {defaultCoupon.discount}
              </p>

              <div className="coupon-code-pill">
                <span>{defaultCoupon.code}</span>
                <button 
                  onClick={handleCopy} 
                  className="btn btn-sm btn-secondary" 
                  style={{ padding: '0.2rem 0.5rem', fontSize: '0.75rem' }}
                  title="Copy Coupon Code"
                >
                  {copied ? <Check size={14} style={{ color: 'green' }} /> : <Copy size={14} />}
                </button>
              </div>

              <p style={{ fontSize: '0.75rem', color: '#78350f', marginTop: '0.25rem' }}>
                {defaultCoupon.validity}
              </p>
            </div>
          )}

          <div style={{ marginTop: '1.5rem', display: 'flex', gap: '0.75rem' }}>
            {isScratched && (
              <button onClick={handleCopy} className="btn btn-primary btn-sm" style={{ flex: 1 }}>
                {copied ? 'Coupon Code Copied!' : 'Copy Code'}
              </button>
            )}
            <button onClick={onClose} className="btn btn-secondary btn-sm" style={{ flex: isScratched ? 0.7 : 1 }}>
              {isScratched ? 'Done & Close' : 'Close'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
