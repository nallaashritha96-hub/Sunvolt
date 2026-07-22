import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import Layout from '../components/Layout';
import api from '../api/client';
import type { Customer, FollowUp, Challan } from '../types';

const statusColor: Record<string, string> = {
  LEAD: 'badge-warning',
  ACTIVE: 'badge-success',
  INACTIVE: 'badge-neutral',
  DRAFT: 'badge-neutral',
  CONFIRMED: 'badge-success',
  CANCELLED: 'badge-danger',
};

interface CustomerWithRelations extends Customer {
  followUps: FollowUp[];
  challans: Challan[];
}

export default function CustomerDetail() {
  const { id } = useParams();
  const [customer, setCustomer] = useState<CustomerWithRelations | null>(null);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [posting, setPosting] = useState(false);

  function load() {
    api.get(`/customers/${id}`).then((res) => setCustomer(res.data));
  }

  useEffect(() => {
    load();
  }, [id]);

  async function addFollowUp(e: FormEvent) {
    e.preventDefault();
    if (!note.trim()) return;
    setPosting(true);
    setError('');
    try {
      await api.post(`/customers/${id}/follow-ups`, { note });
      setNote('');
      load();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Could not add follow-up.');
    } finally {
      setPosting(false);
    }
  }

  if (!customer) {
    return (
      <Layout>
        <p className="muted">Loading…</p>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="page-header">
        <div>
          <h1>{customer.name}</h1>
          <p>{customer.businessName || 'Individual customer'}</p>
        </div>
        <Link to={`/customers/${customer.id}/edit`} className="btn">Edit</Link>
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <div className="form-row">
          <div>
            <div className="muted" style={{ fontSize: 12 }}>Mobile</div>
            <div>{customer.mobile}</div>
          </div>
          <div>
            <div className="muted" style={{ fontSize: 12 }}>Email</div>
            <div>{customer.email || '—'}</div>
          </div>
        </div>
        <div className="form-row" style={{ marginTop: 12 }}>
          <div>
            <div className="muted" style={{ fontSize: 12 }}>GST number</div>
            <div>{customer.gstNumber || '—'}</div>
          </div>
          <div>
            <div className="muted" style={{ fontSize: 12 }}>Type</div>
            <div>{customer.customerType}</div>
          </div>
        </div>
        <div className="form-row" style={{ marginTop: 12 }}>
          <div>
            <div className="muted" style={{ fontSize: 12 }}>Status</div>
            <div><span className={`badge ${statusColor[customer.status]}`}>{customer.status}</span></div>
          </div>
          <div>
            <div className="muted" style={{ fontSize: 12 }}>Address</div>
            <div>{customer.address || '—'}</div>
          </div>
        </div>
        {customer.notes && (
          <div style={{ marginTop: 12 }}>
            <div className="muted" style={{ fontSize: 12 }}>Notes</div>
            <div>{customer.notes}</div>
          </div>
        )}
      </div>

      <div className="section-title">Follow-ups</div>
      <div className="card" style={{ marginBottom: 20 }}>
        <form onSubmit={addFollowUp} className="pill-row" style={{ marginBottom: 14 }}>
          <input
            type="text"
            placeholder="Add a follow-up note…"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            style={{ flex: 1, padding: '8px 10px', border: '1px solid var(--border)', borderRadius: 6 }}
          />
          <button className="btn btn-primary btn-sm" disabled={posting}>Add</button>
        </form>
        {error && <p className="error-text">{error}</p>}
        {customer.followUps.length === 0 && <p className="muted">No follow-ups yet.</p>}
        {customer.followUps.map((f) => (
          <div key={f.id} style={{ padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
            <div>{f.note}</div>
            <div className="muted" style={{ fontSize: 12 }}>
              {new Date(f.followUpAt).toLocaleString()} {f.createdBy ? `· ${f.createdBy.name}` : ''}
            </div>
          </div>
        ))}
      </div>

      <div className="section-title">Sales challans</div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Challan #</th>
              <th>Items</th>
              <th>Qty</th>
              <th>Status</th>
              <th>Date</th>
            </tr>
          </thead>
          <tbody>
            {customer.challans.length === 0 && (
              <tr><td colSpan={5} className="muted" style={{ textAlign: 'center' }}>No challans yet.</td></tr>
            )}
            {customer.challans.map((ch) => (
              <tr key={ch.id}>
                <td>{ch.challanNumber}</td>
                <td className="muted">{ch.items?.length ?? '—'} items</td>
                <td>{ch.totalQuantity}</td>
                <td><span className={`badge ${statusColor[ch.status]}`}>{ch.status}</span></td>
                <td className="muted">{new Date(ch.createdAt).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Layout>
  );
}
