import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import Table from '../components/Table';
import ScratchCardModal from '../components/ScratchCardModal';
import SolvedCaseDetails from '../components/SolvedCaseDetails';
import { 
  FileQuestion, 
  FileCheck, 
  ShieldCheck, 
  Gift, 
  Eye, 
  PlusCircle, 
  Sparkles, 
  Copy, 
  Check, 
  Award,
  Clock,
  CheckCircle2
} from 'lucide-react';

export default function MyActivities({ 
  currentUser, 
  onLogout, 
  lostItems = [], 
  foundItems = [], 
  claims = [], 
  aiMatches = [],
  registeredUsers = [],
  userRewards = [] 
}) {
  const [activeTab, setActiveTab] = useState('lost');
  const [activeCoupon, setActiveCoupon] = useState(null);
  const [copiedCode, setCopiedCode] = useState('');

  const currentUsn = currentUser?.usn ? currentUser.usn.toUpperCase() : '';

  // Strict user-level data isolation
  const myLostItems = lostItems.filter(i => 
    (i.reportedByUsn && i.reportedByUsn.toUpperCase() === currentUsn) || 
    (i.usn && i.usn.toUpperCase() === currentUsn)
  );

  const myFoundItems = foundItems.filter(i => 
    (i.foundByUsn && i.foundByUsn.toUpperCase() === currentUsn) || 
    (i.usn && i.usn.toUpperCase() === currentUsn)
  );

  const myClaims = claims.filter(c => 
    c.usn && c.usn.toUpperCase() === currentUsn
  );

  const myRewards = userRewards.filter(r => 
    (r.awardedToUsn && r.awardedToUsn.toUpperCase() === currentUsn) ||
    (r.usn && r.usn.toUpperCase() === currentUsn)
  );

  const mySolvedMatches = aiMatches.filter(m => {
    const isSolved = m.solved === true || String(m.status || '').toLowerCase().includes('solved');
    if (!isSolved) return false;
    const lostUsn = (m.lostItem?.reportedByUsn || m.lostItem?.usn || '').toUpperCase();
    const foundUsn = (m.foundItem?.foundByUsn || m.foundItem?.usn || '').toUpperCase();
    return currentUsn && (lostUsn === currentUsn || foundUsn === currentUsn);
  });

  const handleCopyCode = (code) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(''), 2000);
  };

  const lostColumns = [
    { header: "Report ID", accessor: "id" },
    { 
      header: "Photo", 
      render: (row) => (
        row.imageUrl ? (
          <img 
            src={row.imageUrl} 
            alt={row.itemName} 
            style={{ width: '40px', height: '40px', objectFit: 'cover', borderRadius: '6px', border: '1px solid var(--border-color)' }} 
          />
        ) : <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>No Photo</span>
      )
    },
    { header: "Item Name", accessor: "itemName" },
    { header: "Category", accessor: "category" },
    { header: "Date Lost", accessor: "date" },
    { header: "Location", accessor: "location" },
    {
      header: "Status & AI Match",
      accessor: "status",
      render: (row) => {
        const s = String(row.status || '').toLowerCase();
        const isSolved = row.solved === true || s.includes('solved') || s.includes('retrieved') || s.includes('handed over');
        const isMatched = s.includes("matched");
        const isPending = s.includes("pending");
        const isSearching = s.includes("searching");

        let badgeClass = "badge-info";
        if (isSolved || isMatched) badgeClass = "badge-success";
        if (isPending) badgeClass = "badge-warning";

        return (
          <span 
            className={`badge ${badgeClass}`}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
          >
            {isPending && !isSolved && <Clock size={12} />}
            {isSearching && !isSolved && <span>🔍</span>}
            {(isSolved || isMatched) && <span>✓</span>}
            {row.status}
          </span>
        );
      }
    },
    {
      header: "Action",
      render: (row) => {
        const s = String(row.status || '').toLowerCase();
        const isSolved = row.solved === true || s.includes('solved') || s.includes('retrieved') || s.includes('handed over');
        if (isSolved) {
          return (
            <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => setActiveTab('solved')}
                className="btn btn-success btn-sm"
                style={{ padding: '0.25rem 0.6rem', fontSize: '0.8rem', backgroundColor: '#15803d', borderColor: '#166534' }}
              >
                <CheckCircle2 size={13} /> View Details
              </button>
              <Link to="/ai-match" className="btn btn-outline-primary btn-sm" style={{ padding: '0.25rem 0.6rem', fontSize: '0.8rem' }}>
                <Eye size={13} /> AI Matches
              </Link>
            </div>
          );
        }
        if (s.includes("matched")) {
          return (
            <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
              <Link 
                to={`/claim-verification?itemDetails=${encodeURIComponent(row.itemName + ' (Report ID: ' + row.id + ')')}`} 
                className="btn btn-primary btn-sm" 
                style={{ padding: '0.25rem 0.6rem', fontSize: '0.8rem' }}
              >
                <ShieldCheck size={13} /> Claim Item
              </Link>
              <Link to="/ai-match" className="btn btn-outline-primary btn-sm" style={{ padding: '0.25rem 0.6rem', fontSize: '0.8rem' }}>
                <Eye size={13} /> Match Info
              </Link>
            </div>
          );
        }
        return (
          <span style={{ fontSize: '0.825rem', color: 'var(--text-muted)' }}>
            {s.includes("pending") ? "Awaiting Admin Review" : "Scanning database..."}
          </span>
        );
      }
    }
  ];

  const foundColumns = [
    { header: "Report ID", accessor: "id" },
    { 
      header: "Photo", 
      render: (row) => (
        row.imageUrl ? (
          <img 
            src={row.imageUrl} 
            alt={row.itemName} 
            style={{ width: '40px', height: '40px', objectFit: 'cover', borderRadius: '6px', border: '1px solid var(--border-color)' }} 
          />
        ) : <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>No Photo</span>
      )
    },
    { header: "Item Name", accessor: "itemName" },
    { header: "Category", accessor: "category" },
    { header: "Date Found", accessor: "date" },
    { header: "Location Found", accessor: "location" },
    {
      header: "Admin Verification",
      accessor: "status",
      render: (row) => {
        const s = String(row.status || '').toLowerCase();
        const isSolved = row.solved === true || s.includes('solved') || s.includes('handed over');
        const isApproved = row.adminApproved || isSolved;
        return (
          <span className={`badge ${isApproved ? 'badge-success' : 'badge-warning'}`}>
            {isSolved ? "✓ Case Solved & Handed Over" : isApproved ? "Approved by Admin ✓" : "Pending Admin Review"}
          </span>
        );
      }
    },
    {
      header: "Reward Status",
      render: (row) => {
        const s = String(row.status || '').toLowerCase();
        const hasReward = row.adminApproved || row.rewardClaimed || row.solved || s.includes('solved') || s.includes('handed over');
        return hasReward ? (
          <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <button 
              onClick={() => setActiveTab('rewards')} 
              className="badge badge-warning" 
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', cursor: 'pointer', border: 'none', padding: '0.3rem 0.6rem' }}
            >
              <Gift size={13} /> Reward Unlocked
            </button>
            {(row.solved || s.includes('solved')) && (
              <button
                type="button"
                onClick={() => setActiveTab('solved')}
                className="btn btn-outline-primary btn-sm"
                style={{ padding: '0.18rem 0.5rem', fontSize: '0.72rem' }}
              >
                View Solved Details
              </button>
            )}
          </div>
        ) : (
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            Unlocks on Admin Approval
          </span>
        );
      }
    }
  ];

  const claimColumns = [
    { header: "Claim ID", accessor: "claimId" },
    { header: "Item Details", accessor: "itemDetails" },
    { header: "Student USN", accessor: "usn" },
    { header: "Date Submitted", accessor: "dateSubmitted" },
    {
      header: "Status",
      accessor: "status",
      render: (row) => {
        let badgeClass = "badge-warning";
        if (row.status && row.status.includes("Approved")) badgeClass = "badge-success";
        if (row.status && row.status.includes("Rejected")) badgeClass = "badge-danger";
        return <span className={`badge ${badgeClass}`}>{row.status}</span>;
      }
    },
    {
      header: "Verification",
      render: (row) => (
        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
          {row.status && row.status.includes("Approved") ? "Verified by Campus Admin" : "Pending Staff Review"}
        </span>
      )
    }
  ];

  return (
    <div className="dashboard-layout">
      <Sidebar mode={currentUser?.role || 'student'} onLogout={onLogout} />

      <main className="dashboard-content">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h1 className="page-title">My Activities & Reports</h1>
            <p className="page-subtitle">
              Viewing personal reports & rewards for <strong>{currentUser?.name} ({currentUser?.usn})</strong>
            </p>
          </div>

          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <Link to="/report-lost" className="btn btn-outline-primary btn-sm">
              <PlusCircle size={15} /> Report Lost Item
            </Link>
            <Link to="/report-found" className="btn btn-primary btn-sm">
              <PlusCircle size={15} /> Report Found Item
            </Link>
          </div>
        </div>

        {/* Activity Tabs */}
        <div className="tab-navigation">
          <button 
            className={`tab-btn ${activeTab === 'lost' ? 'active' : ''}`}
            onClick={() => setActiveTab('lost')}
          >
            <FileQuestion size={18} />
            <span>My Lost Reports</span>
            <span className="tab-counter">{myLostItems.length}</span>
          </button>

          <button 
            className={`tab-btn ${activeTab === 'found' ? 'active' : ''}`}
            onClick={() => setActiveTab('found')}
          >
            <FileCheck size={18} />
            <span>My Found Reports</span>
            <span className="tab-counter">{myFoundItems.length}</span>
          </button>

          <button 
            className={`tab-btn ${activeTab === 'claims' ? 'active' : ''}`}
            onClick={() => setActiveTab('claims')}
          >
            <ShieldCheck size={18} />
            <span>My Claims</span>
            <span className="tab-counter">{myClaims.length}</span>
          </button>

          <button 
            className={`tab-btn ${activeTab === 'solved' ? 'active' : ''}`}
            onClick={() => setActiveTab('solved')}
          >
            <CheckCircle2 size={18} style={{ color: '#16a34a' }} />
            <span>Solved Cases</span>
            <span className="tab-counter" style={{ backgroundColor: '#dcfce7', color: '#15803d' }}>
              {mySolvedMatches.length}
            </span>
          </button>

          <button 
            className={`tab-btn ${activeTab === 'rewards' ? 'active' : ''}`}
            onClick={() => setActiveTab('rewards')}
          >
            <Gift size={18} style={{ color: '#d97706' }} />
            <span>My Reward Scratch Cards</span>
            <span className="tab-counter" style={{ backgroundColor: '#fef3c7', color: '#b45309' }}>
              {myRewards.length}
            </span>
          </button>
        </div>

        {/* Tab Content 1: Lost Items */}
        {activeTab === 'lost' && (
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ fontSize: '1.15rem', fontWeight: '700' }}>Lost Items Reported by You ({myLostItems.length})</h3>
              <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                When an item is found and verified by Admin, match status updates automatically
              </span>
            </div>
            <Table columns={lostColumns} data={myLostItems} emptyMessage="You have not reported any lost items yet." />
          </div>
        )}

        {/* Tab Content 2: Found Items */}
        {activeTab === 'found' && (
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <div>
                <h3 style={{ fontSize: '1.15rem', fontWeight: '700' }}>Found Items Reported by You ({myFoundItems.length})</h3>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                  Once Admin verifies the handed-over item, your scratch card reward will be unlocked.
                </p>
              </div>
              <Link to="/report-found" className="btn btn-primary btn-sm">
                <PlusCircle size={15} /> Report Found Item
              </Link>
            </div>
            <Table columns={foundColumns} data={myFoundItems} emptyMessage="You have not reported any found items yet." />
          </div>
        )}

        {/* Tab Content 3: Claims */}
        {activeTab === 'claims' && (
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ fontSize: '1.15rem', fontWeight: '700' }}>Your Submitted Ownership Claims ({myClaims.length})</h3>
              <Link to="/claim-verification" className="btn btn-outline-primary btn-sm">
                Submit New Claim
              </Link>
            </div>
            <Table columns={claimColumns} data={myClaims} emptyMessage="You have not submitted any ownership claims." />
          </div>
        )}

        {/* Tab Content 3b: Solved Cases (Full Details) */}
        {activeTab === 'solved' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {mySolvedMatches.length === 0 ? (
              <div className="card" style={{ textAlign: 'center', padding: '3rem 1rem' }}>
                <CheckCircle2 size={40} style={{ color: '#16a34a', margin: '0 auto 1rem auto' }} />
                <h3 style={{ fontSize: '1.2rem', fontWeight: '700', marginBottom: '0.5rem' }}>No Solved Cases Yet</h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                  Once your matched lost or found report is verified and approved by Admin, all details and the full timeline will appear here.
                </p>
              </div>
            ) : (
              mySolvedMatches.map((match) => (
                <SolvedCaseDetails
                  key={match.matchId}
                  match={match}
                  currentUser={currentUser}
                  registeredUsers={registeredUsers}
                  userRewards={userRewards}
                />
              ))
            )}
          </div>
        )}

        {/* Tab Content 4: Rewards & Scratch Cards (Filtered for Current Student) */}
        {activeTab === 'rewards' && (
          <div>
            <div className="card" style={{ marginBottom: '1.5rem', backgroundColor: '#fefce8', borderColor: '#fef08a' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <div style={{ padding: '0.75rem', backgroundColor: '#fef08a', color: '#854d0e', borderRadius: '12px' }}>
                  <Award size={32} />
                </div>
                <div>
                  <h3 style={{ fontSize: '1.15rem', fontWeight: '700', color: '#713f12' }}>
                    Campus Contributor Scratch Card Reward Program
                  </h3>
                  <p style={{ fontSize: '0.875rem', color: '#854d0e' }}>
                    Coupons are officially issued by Campus Security / Admin after verifying found items you turned in.
                  </p>
                </div>
              </div>
            </div>

            {myRewards.length === 0 ? (
              <div className="card" style={{ textAlign: 'center', padding: '3rem 1rem' }}>
                <Gift size={40} style={{ color: '#d97706', margin: '0 auto 1rem auto' }} />
                <h3 style={{ fontSize: '1.2rem', fontWeight: '700', marginBottom: '0.5rem' }}>No Rewards Unlocked Yet</h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
                  Report any found item you discover on campus. Once Admin verifies it, you will receive a Good Samaritan scratch card reward!
                </p>
                <Link to="/report-found" className="btn btn-primary btn-sm">
                  Report a Found Item
                </Link>
              </div>
            ) : (
              <div className="grid-3">
                {myRewards.map((reward) => (
                  <div key={reward.id} className="card" style={{ borderTop: '4px solid #f59e0b', display: 'flex', flexDirection: 'column', height: '100%' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                      <span className="badge badge-warning">
                        <Gift size={13} /> {reward.discount}
                      </span>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{reward.date}</span>
                    </div>

                    <h4 style={{ fontSize: '1.05rem', fontWeight: '700', marginBottom: '0.35rem' }}>
                      {reward.title}
                    </h4>
                    <p style={{ fontSize: '0.825rem', color: 'var(--text-muted)', marginBottom: '1rem', flex: 1 }}>
                      Awarded for reporting: <strong>{reward.itemReported || "Campus Item"}</strong>
                    </p>

                    <div className="coupon-code-pill" style={{ justifyContent: 'space-between', width: '100%' }}>
                      <span style={{ fontSize: '1rem' }}>{reward.code}</span>
                      <button 
                        onClick={() => handleCopyCode(reward.code)} 
                        className="btn btn-sm btn-secondary"
                        style={{ padding: '0.2rem 0.5rem', fontSize: '0.75rem' }}
                      >
                        {copiedCode === reward.code ? <Check size={14} style={{ color: 'green' }} /> : <Copy size={14} />}
                      </button>
                    </div>

                    <button 
                      onClick={() => setActiveCoupon(reward)} 
                      className="btn btn-outline-primary btn-sm"
                      style={{ marginTop: '0.75rem', width: '100%' }}
                    >
                      <Sparkles size={14} /> Open Scratch Card
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Scratch Card Modal Preview */}
        {activeCoupon && (
          <ScratchCardModal 
            coupon={activeCoupon} 
            onClose={() => setActiveCoupon(null)} 
          />
        )}
      </main>
    </div>
  );
}
