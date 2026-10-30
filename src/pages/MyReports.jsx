import React from 'react';
import { Link } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import ObjectiveBadge from '../components/ObjectiveBadge';
import Table from '../components/Table';
import { Eye, PlusCircle } from 'lucide-react';
export default function MyReports({ setIsLoggedIn, lostItems = [], foundItems = [] }) {
  const combinedReports = [
    ...lostItems.map(item => ({ ...item, reportType: 'Lost' })),
    ...foundItems.map(item => ({ ...item, reportType: 'Found' }))
  ];

  const columns = [
    { header: "Report ID", accessor: "id" },
    { 
      header: "Type", 
      accessor: "reportType",
      render: (row) => (
        <span className={`badge ${row.reportType === 'Lost' ? 'badge-warning' : 'badge-info'}`}>
          {row.reportType}
        </span>
      )
    },
    { header: "Item Name", accessor: "itemName" },
    { header: "Category", accessor: "category" },
    { header: "Location", accessor: "location" },
    { header: "Date", accessor: "date" },
    {
      header: "Status",
      accessor: "status",
      render: (row) => <span className="badge badge-success">{row.status}</span>
    },
    {
      header: "Action",
      render: (row) => (
        <Link to="/ai-match" className="btn btn-outline-primary btn-sm">
          <Eye size={14} /> AI Matches
        </Link>
      )
    }
  ];

  return (
    <div className="dashboard-layout">
      <Sidebar mode="student" setIsLoggedIn={setIsLoggedIn} />

      <main className="dashboard-content">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <ObjectiveBadge objectiveNumber={1} />
            <h1 className="page-title">My Reports History</h1>
            <p className="page-subtitle">Track status and AI match score progress of your reported items</p>
          </div>

          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <Link to="/report-lost" className="btn btn-outline-primary btn-sm">
              <PlusCircle size={15} /> Report Lost
            </Link>
            <Link to="/report-found" className="btn btn-primary btn-sm">
              <PlusCircle size={15} /> Report Found
            </Link>
          </div>
        </div>

        <div className="card">
          <Table columns={columns} data={combinedReports} />
        </div>
      </main>
    </div>
  );
}
