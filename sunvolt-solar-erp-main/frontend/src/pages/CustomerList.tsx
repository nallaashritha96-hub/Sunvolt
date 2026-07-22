import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Layout from '../components/Layout';
import api from '../api/client';
import type { Customer, Paginated } from '../types';

const statusColor: Record<string, string> = {
  LEAD: 'badge-warning',
  ACTIVE: 'badge-success',
  INACTIVE: 'badge-neutral',
};

export default function CustomerList() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [result, setResult] = useState<Paginated<Customer> | null>(null);
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [status, setStatus] = useState(searchParams.get('status') || '');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    const params: Record<string, string> = {};
    if (search) params.search = search;
    if (status) params.status = status;

    api
      .get('/customers', { params })
      .then((res) => setResult(res.data))
      .catch(() => setError('Could not load customers.'))
      .finally(() => setLoading(false));
  }, [search, status]);

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSearchParams(status ? { search, status } : { search });
  }

  return (
    <Layout>
      <div className="page-header">
        <div>
          <h1>Customers</h1>
          <p>Manage leads, active accounts, and follow-ups.</p>
        </div>
        <Link to="/customers/new" className="btn btn-primary">+ New customer</Link>
      </div>

      <form className="toolbar" onSubmit={handleSearchSubmit}>
        <input
          type="text"
          placeholder="Search name, mobile, email, business…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ minWidth: 280 }}
        />
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setSearchParams(e.target.value ? { search, status: e.target.value } : { search });
          }}
        >
          <option value="">All statuses</option>
          <option value="LEAD">Lead</option>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
        </select>
        <button type="submit" className="btn btn-sm">Search</button>
      </form>

      {error && <p className="error-text">{error}</p>}
      {loading && <p className="muted">Loading…</p>}

      {!loading && result && result.data.length === 0 && (
        <div className="empty-state">No customers found. Try adjusting your search, or add a new customer.</div>
      )}

      {!loading && result && result.data.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Business</th>
                <th>Mobile</th>
                <th>Type</th>
                <th>Status</th>
                <th>Follow-up</th>
              </tr>
            </thead>
            <tbody>
              {result.data.map((c) => (
                <tr key={c.id}>
                  <td><Link to={`/customers/${c.id}`}>{c.name}</Link></td>
                  <td className="muted">{c.businessName || '—'}</td>
                  <td>{c.mobile}</td>
                  <td className="muted">{c.customerType}</td>
                  <td><span className={`badge ${statusColor[c.status]}`}>{c.status}</span></td>
                  <td className="muted">{c.followUpDate ? new Date(c.followUpDate).toLocaleDateString() : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Layout>
  );
}
