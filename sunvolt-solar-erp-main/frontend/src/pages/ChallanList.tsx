import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Layout from '../components/Layout';
import api from '../api/client';
import type { Challan, Paginated } from '../types';

const statusColor: Record<string, string> = {
  DRAFT: 'badge-neutral',
  CONFIRMED: 'badge-success',
  CANCELLED: 'badge-danger',
};

export default function ChallanList() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [result, setResult] = useState<Paginated<Challan> | null>(null);
  const [status, setStatus] = useState(searchParams.get('status') || '');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');

  function load() {
    setLoading(true);
    const params: Record<string, string> = {};
    if (status) params.status = status;
    api
      .get('/challans', { params })
      .then((res) => setResult(res.data))
      .catch(() => setError('Could not load challans.'))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  async function confirmChallan(id: string) {
    setActionError('');
    try {
      await api.patch(`/challans/${id}/confirm`);
      load();
    } catch (err: any) {
      setActionError(err.response?.data?.error || 'Could not confirm challan.');
    }
  }

  async function cancelChallan(id: string) {
    setActionError('');
    try {
      await api.patch(`/challans/${id}/cancel`);
      load();
    } catch (err: any) {
      setActionError(err.response?.data?.error || 'Could not cancel challan.');
    }
  }

  return (
    <Layout>
      <div className="page-header">
        <div>
          <h1>Sales challans</h1>
          <p>Create, confirm, and track outgoing stock challans.</p>
        </div>
        <Link to="/challans/new" className="btn btn-primary">+ New challan</Link>
      </div>

      <div className="toolbar">
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setSearchParams(e.target.value ? { status: e.target.value } : {});
          }}
        >
          <option value="">All statuses</option>
          <option value="DRAFT">Draft</option>
          <option value="CONFIRMED">Confirmed</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
      </div>

      {error && <p className="error-text">{error}</p>}
      {actionError && <p className="error-text">{actionError}</p>}
      {loading && <p className="muted">Loading…</p>}

      {!loading && result && result.data.length === 0 && (
        <div className="empty-state">No challans found.</div>
      )}

      {!loading && result && result.data.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Challan #</th>
                <th>Customer</th>
                <th>Qty</th>
                <th>Status</th>
                <th>Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {result.data.map((ch) => (
                <tr key={ch.id}>
                  <td>{ch.challanNumber}</td>
                  <td>{ch.customer?.name || '—'}</td>
                  <td>{ch.totalQuantity}</td>
                  <td><span className={`badge ${statusColor[ch.status]}`}>{ch.status}</span></td>
                  <td className="muted">{new Date(ch.createdAt).toLocaleDateString()}</td>
                  <td>
                    {ch.status === 'DRAFT' && (
                      <div className="pill-row">
                        <button className="btn btn-sm btn-primary" onClick={() => confirmChallan(ch.id)}>Confirm</button>
                        <button className="btn btn-sm btn-danger" onClick={() => cancelChallan(ch.id)}>Cancel</button>
                      </div>
                    )}
                    {ch.status === 'CONFIRMED' && (
                      <button className="btn btn-sm btn-danger" onClick={() => cancelChallan(ch.id)}>Cancel</button>
                    )}
                    {ch.status === 'CANCELLED' && <span className="muted">—</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Layout>
  );
}
