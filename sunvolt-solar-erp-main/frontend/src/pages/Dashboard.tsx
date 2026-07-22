import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../components/Layout';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

interface Summary {
  totalCustomers: number;
  leadCustomers: number;
  totalProducts: number;
  lowStockProducts: number;
  draftChallans: number;
  confirmedChallans: number;
}

export default function Dashboard() {
  const { user } = useAuth();
  const [summary, setSummary] = useState<Summary | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/dashboard/summary')
      .then((res) => setSummary(res.data))
      .catch(() => setError('Could not load dashboard summary.'));
  }, []);

  return (
    <Layout>
      <div className="page-header">
        <div>
          <h1>Welcome back, {user?.name?.split(' ')[0]}</h1>
          <p>Here's what's happening across the operation today.</p>
        </div>
      </div>

      {error && <p className="error-text">{error}</p>}

      {summary && (
        <div className="stat-grid">
          <Link to="/customers" className="stat-card link-plain">
            <div className="label">Total customers</div>
            <div className="value">{summary.totalCustomers}</div>
          </Link>
          <Link to="/customers?status=LEAD" className="stat-card link-plain">
            <div className="label">Leads to follow up</div>
            <div className="value">{summary.leadCustomers}</div>
          </Link>
          <Link to="/products" className="stat-card link-plain">
            <div className="label">Total products</div>
            <div className="value">{summary.totalProducts}</div>
          </Link>
          <Link to="/products?lowStock=true" className="stat-card link-plain">
            <div className="label">Low stock alerts</div>
            <div className="value" style={{ color: summary.lowStockProducts > 0 ? 'var(--danger)' : undefined }}>
              {summary.lowStockProducts}
            </div>
          </Link>
          <Link to="/challans?status=DRAFT" className="stat-card link-plain">
            <div className="label">Draft challans</div>
            <div className="value">{summary.draftChallans}</div>
          </Link>
          <Link to="/challans?status=CONFIRMED" className="stat-card link-plain">
            <div className="label">Confirmed challans</div>
            <div className="value">{summary.confirmedChallans}</div>
          </Link>
        </div>
      )}

      <div className="card">
        <div className="section-title" style={{ marginTop: 0 }}>Quick actions</div>
        <div className="pill-row">
          <Link to="/customers/new" className="btn btn-primary">+ New customer</Link>
          <Link to="/products/new" className="btn">+ New product</Link>
          <Link to="/challans/new" className="btn">+ New sales challan</Link>
        </div>
      </div>
    </Layout>
  );
}
