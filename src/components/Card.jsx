import React from 'react';
import { Calendar, MapPin, Tag, CheckCircle2, Sparkles, Check } from 'lucide-react';

export function StatCard({ label, value, icon, color = 'blue' }) {
  return (
    <div className="card stat-card">
      <div className={`stat-icon ${color}`}>
        {icon}
      </div>
      <div>
        <div className="stat-value">{value}</div>
        <div className="stat-label">{label}</div>
      </div>
    </div>
  );
}

export function ItemCard({ item, type = 'lost', onAction }) {
  const isSolved = item.solved || 
    (item.status && (
      item.status.includes('Solved') || 
      item.status.includes('Retrieved') || 
      item.status.includes('Handed Over')
    ));

  // Extract percentage if present in item.matchPercentage or item.status
  const matchPct = item.matchPercentage || (typeof item.status === 'string' && item.status.match(/(\d+)%/)?.[1]);

  return (
    <div 
      className="card" 
      style={{ 
        display: 'flex', 
        flexDirection: 'column', 
        height: '100%',
        borderLeft: isSolved ? '4px solid #16a34a' : '1px solid var(--border-color)',
        backgroundColor: isSolved ? '#fcfdfd' : '#ffffff',
        position: 'relative'
      }}
    >
      {isSolved && (
        <div style={{
          backgroundColor: '#f0fdf4',
          color: '#16a34a',
          fontSize: '0.75rem',
          fontWeight: '800',
          padding: '0.3rem 0.6rem',
          borderRadius: '4px',
          marginBottom: '0.75rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.35rem',
          border: '1px solid #bbf7d0'
        }}>
          <CheckCircle2 size={13} /> CASE SOLVED & ASSET RETRIEVED
        </div>
      )}

      {item.imageUrl ? (
        <img 
          src={item.imageUrl} 
          alt={item.itemName} 
          className="item-thumbnail-lg" 
          style={{ marginBottom: '1rem', objectFit: 'cover' }}
        />
      ) : (
        <div style={{ 
          height: '140px', 
          backgroundColor: 'var(--bg-subtle)', 
          borderRadius: 'var(--radius-md)', 
          display: 'flex', 
          flexDirection: 'column', 
          alignItems: 'center', 
          justifyContent: 'center', 
          marginBottom: '1rem',
          border: '1px dashed var(--border-color)',
          color: 'var(--text-muted)'
        }}>
          <Tag size={24} style={{ marginBottom: '0.4rem', opacity: 0.6 }} />
          <span style={{ fontSize: '0.75rem', fontWeight: '600' }}>No Photo Attached</span>
        </div>
      )}
      
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem', flexWrap: 'wrap', gap: '0.35rem' }}>
        <h4 style={{ fontSize: '1.05rem', fontWeight: '700', color: 'var(--text-main)', flex: 1 }}>
          {item.itemName}
        </h4>
        <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
          <span className={`badge ${type === 'lost' ? 'badge-warning' : 'badge-info'}`}>
            {type === 'lost' ? 'Lost' : 'Found'}
          </span>
          {isSolved && (
            <span className="badge badge-success" style={{ fontSize: '0.7rem' }}>
              <Check size={11} style={{ marginRight: '2px' }} /> Solved
            </span>
          )}
        </div>
      </div>

      {/* Dynamic Match Percentage based on description comparison */}
      {matchPct && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.4rem',
          backgroundColor: '#eff6ff',
          color: '#1d4ed8',
          padding: '0.3rem 0.6rem',
          borderRadius: '6px',
          fontSize: '0.785rem',
          fontWeight: '700',
          marginBottom: '0.75rem',
          border: '1px solid #bfdbfe'
        }}>
          <Sparkles size={13} style={{ color: '#2563eb' }} />
          <span>AI Match: {matchPct}% Similarity (Description & Details)</span>
        </div>
      )}

      <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginBottom: '0.75rem', flex: 1 }}>
        {item.description}
      </p>

      {/* Solution note if solved */}
      {item.solutionNote && (
        <div style={{
          fontSize: '0.785rem',
          color: '#166534',
          backgroundColor: '#f0fdf4',
          border: '1px solid #dcfce7',
          padding: '0.45rem 0.65rem',
          borderRadius: '6px',
          marginBottom: '0.85rem'
        }}>
          <strong>Resolution:</strong> {item.solutionNote}
        </div>
      )}

      <div style={{ fontSize: '0.825rem', color: 'var(--text-muted)', display: 'flex', flexDirection: 'column', gap: '0.35rem', marginBottom: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <Tag size={14} /> <strong>Category:</strong> {item.category}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <MapPin size={14} /> <strong>Location:</strong> {item.location}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <Calendar size={14} /> <strong>Date:</strong> {item.date}
        </div>
      </div>

      {onAction && (
        <button onClick={() => onAction(item)} className="btn btn-outline-primary btn-sm" style={{ width: '100%' }}>
          View Details
        </button>
      )}
    </div>
  );
}
