import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import { StatCard } from '../components/Card';
import Table from '../components/Table';
import SolvedCaseDetails from '../components/SolvedCaseDetails';
import { 
  FileQuestion, 
  FileCheck, 
  ListOrdered, 
  Cpu, 
  Gift, 
  Eye, 
  CheckCircle2, 
  Sparkles,
  Clock,
  Info 
} from 'lucide-react';
import { checkItemsMatch } from '../utils/aiMatcher';

export default function StudentDashboard({ 
  currentUser, 
  onLogout, 
  lostItems = [], 
  foundItems = [], 
  aiMatches = [],
  registeredUsers = [],
  userRewards = [],
  onTriggerMatchAlert 
}) {
  const [scanMessage, setScanMessage] = useState(null);
  const currentUsn = currentUser?.usn ? currentUser.usn.toUpperCase() : '';

  // Filter strictly for this student
  const myLostItems = lostItems.filter(i => 
    (i.reportedByUsn && i.reportedByUsn.toUpperCase() === currentUsn) || 
    (i.usn && i.usn.toUpperCase() === currentUsn)
  );

  const myFoundItems = foundItems.filter(i => 
    (i.foundByUsn && i.foundByUsn.toUpperCase() === currentUsn) || 
    (i.usn && i.usn.toUpperCase() === currentUsn)
  );

  const myRewards = userRewards.filter(r => 
    (r.awardedToUsn && r.awardedToUsn.toUpperCase() === currentUsn) ||
    (r.usn && r.usn.toUpperCase() === currentUsn)
  );

  // Solved cases involving this student (lost owner or found reporter)
  const mySolvedMatches = aiMatches.filter(m => {
    const isSolved = m.solved === true || String(m.status || '').toLowerCase().includes('solved');
    if (!isSolved) return false;
    const lostUsn = (m.lostItem?.reportedByUsn || m.lostItem?.usn || '').toUpperCase();
    const foundUsn = (m.foundItem?.foundByUsn || m.foundItem?.usn || '').toUpperCase();
    return currentUsn && (lostUsn === currentUsn || foundUsn === currentUsn);
  });

  const studentRecentReports = myLostItems.slice(0, 4);

  // Real functional scan on actual reported items
  const handleScanMatches = () => {
    setScanMessage(null);

    if (myLostItems.length === 0) {
      setScanMessage({
        type: 'info',
        text: 'You have not reported any lost items yet. Please report a lost item first to run AI scanning.'
      });
      return;
    }

    const approvedFound = foundItems.filter(f => f.adminApproved);
    let matchFound = false;

    for (const lost of myLostItems) {
      for (const found of approvedFound) {
        const result = checkItemsMatch(lost, found);
        if (result && result.isMatch) {
          matchFound = true;
          if (onTriggerMatchAlert) {
            onTriggerMatchAlert({
              matchId: `AIM-${Math.floor(900 + Math.random() * 99)}`,
              lostItem: lost,
              foundItem: found,
              similarityPercentage: result.similarityPercentage,
              itemName: lost.itemName
            });
          }
          break;
        }
      }
      if (matchFound) break;
    }

    if (!matchFound) {
      setScanMessage({
        type: 'info',
        text: `AI Scan complete across ${approvedFound.length} campus found items: No matching found items yet. System is in continuous scanning mode.`
      });
    }
  };

  const columns = [
    { header: "Report ID", accessor: "id" },
    { 
      header: "Photo", 
      render: (row) => (
        row.imageUrl ? (
          <img 
            src={row.imageUrl} 
            alt={row.itemName} 
            style={{ width: '36px', height: '36px', objectFit: 'cover', borderRadius: '6px', border: '1px solid var(--border-color)' }} 
          />
        ) : <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>No Photo</span>
      )
    },
    { header: "Item Name", accessor: "itemName" },
    { header: "Category", accessor: "category" },
    { header: "Date Lost", accessor: "date" },
    { header: "Location", accessor: "location" },
    {
      header: "Status",
      accessor: "status",
      render: (row) => {
        const s = String(row.status || '').toLowerCase();
        const isSolved = row.solved === true || s.includes('solved') || s.includes('retrieved') || s.includes('handed over');
        const isMatched = s.includes("matched");
        const isPending = s.includes("pending");
        let badgeClass = "badge-info";
        if (isSolved || isMatched) badgeClass = "badge-success";
        if (isPending && !isSolved) badgeClass = "badge-warning";
        return (
          <span className={`badge ${badgeClass}`}>
            {isPending && !isSolved && <Clock size={12} style={{ marginRight: '4px' }} />}
            {(isSolved || isMatched) && '✓ '}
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
        if (isSolved || s.includes("matched")) {
          return (
            <Link to="/ai-match" className={isSolved ? "btn btn-success btn-sm" : "btn btn-outline-primary btn-sm"} style={isSolved ? { backgroundColor: '#15803d', borderColor: '#166534' } : undefined}>
              <Eye size={14} /> {isSolved ? 'View Solved' : 'Matches'}
            </Link>
          );
        }
        return (
          <Link to="/my-activities" className="btn btn-secondary btn-sm">
            Track Log
          </Link>
        );
      }
    }
  ];

  return (
    <div className="dashboard-layout">
      <Sidebar mode="student" onLogout={onLogout} />

      <main className="dashboard-content">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '2rem' }}>
          <div>
            <h1 className="page-title">Student Dashboard</h1>
            <p className="page-subtitle">
              Welcome, <strong>{currentUser?.name || 'Student'}</strong> ({currentUser?.usn}) — {currentUser?.department || 'Engineering'}
            </p>
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            <button onClick={handleScanMatches} className="btn btn-outline-primary" title="Trigger AI Match Check on your reports">
              <Sparkles size={16} /> Scan AI Matches
            </button>
            <Link to="/report-lost" className="btn btn-outline-primary">
              <FileQuestion size={18} /> Report Lost Item
            </Link>
            <Link to="/report-found" className="btn btn-primary">
              <FileCheck size={18} /> Report Found Item
            </Link>
          </div>
        </div>

        {scanMessage && (
          <div style={{ 
            padding: '0.75rem 1rem', 
            backgroundColor: '#eff6ff', 
            color: '#1e40af', 
            borderRadius: '8px', 
            border: '1px solid #bfdbfe',
            marginBottom: '1.5rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem' }}>
              <Info size={18} />
              <span>{scanMessage.text}</span>
            </div>
            <button onClick={() => setScanMessage(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#1e40af' }}>
              ✕
            </button>
          </div>
        )}

        {/* Dashboard Quick Navigation Cards (Real counts) */}
        <div className="grid-4" style={{ marginBottom: '2rem' }}>
          <Link to="/report-lost" style={{ textDecoration: 'none' }}>
            <StatCard label="My Lost Reports" value={`${myLostItems.length} Logged`} icon={<FileQuestion />} color="amber" />
          </Link>
          <Link to="/report-found" style={{ textDecoration: 'none' }}>
            <StatCard label="My Found Reports" value={`${myFoundItems.length} Turned In`} icon={<FileCheck />} color="teal" />
          </Link>
          <Link to="/my-activities" style={{ textDecoration: 'none' }}>
            <StatCard label="My Activities" value={`${myLostItems.length + myFoundItems.length} Total`} icon={<ListOrdered />} color="blue" />
          </Link>
          <Link to="/ai-match" style={{ textDecoration: 'none' }}>
            <StatCard label="My Solved Cases" value={`${mySolvedMatches.length} Resolved`} icon={<CheckCircle2 />} color="green" />
          </Link>
        </div>

        {/* Good Samaritan Reward Callout (Displayed ONLY if student has actual earned rewards) */}
        {myRewards.length > 0 && (
          <div className="card" style={{ marginBottom: '2rem', backgroundColor: '#fefce8', borderColor: '#fef08a' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <Gift size={28} style={{ color: '#d97706' }} />
                <div>
                  <h4 style={{ fontSize: '1.05rem', fontWeight: '700', color: '#713f12' }}>
                    You Have {myRewards.length} Good Samaritan Reward Scratch Card(s)!
                  </h4>
                  <p style={{ fontSize: '0.85rem', color: '#854d0e' }}>
                    Issued by Campus Admin for verified items you turned in.
                  </p>
                </div>
              </div>
              <Link to="/my-activities" className="btn btn-primary btn-sm" style={{ backgroundColor: '#d97706', borderColor: '#b45309' }}>
                View & Scratch Rewards
              </Link>
            </div>
          </div>
        )}

        {/* Action Panel */}
        <div className="card" style={{ marginBottom: '2rem', backgroundColor: '#eff6ff', borderColor: '#bfdbfe' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: '700', color: '#1e40af', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <CheckCircle2 size={20} /> Quick Actions & Navigation
          </h3>
          <p style={{ fontSize: '0.9rem', color: '#1e3a8a', marginBottom: '1rem' }}>
            Submit reports, track administrative verification, and review AI similarity matches.
          </p>
          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
            <Link to="/report-lost" className="btn btn-primary btn-sm">1. Report Lost Item</Link>
            <Link to="/report-found" className="btn btn-secondary btn-sm">2. Report Found Item</Link>
            <Link to="/my-activities" className="btn btn-primary btn-sm">3. My Activities & Reports</Link>
            <Link to="/ai-match" className="btn btn-secondary btn-sm">4. Check AI Matches</Link>
          </div>
        </div>

        {/* Recent Student Reports Table */}
        <div className="card" style={{ marginBottom: mySolvedMatches.length > 0 ? '2rem' : 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h3 style={{ fontSize: '1.15rem', fontWeight: '700' }}>Your Reported Lost Items ({myLostItems.length})</h3>
            <Link to="/my-activities" className="btn btn-secondary btn-sm">View Full Activity History</Link>
          </div>
          <Table columns={columns} data={studentRecentReports} emptyMessage="You have not reported any lost items yet. Click 'Report Lost Item' above to file your first report." />
        </div>

        {/* Full Solved Case Details for this Student */}
        {mySolvedMatches.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
              <h3 style={{ fontSize: '1.2rem', fontWeight: '800', color: '#15803d', display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0 }}>
                <CheckCircle2 size={20} /> Your Solved Cases & Full Resolution Details ({mySolvedMatches.length})
              </h3>
              <Link to="/ai-match" className="btn btn-secondary btn-sm">Open AI Matching Page</Link>
            </div>
            {mySolvedMatches.map((match) => (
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
      </main>
    </div>
  );
}
