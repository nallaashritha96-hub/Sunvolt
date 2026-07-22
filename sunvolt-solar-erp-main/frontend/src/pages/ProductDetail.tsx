import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { useParams } from 'react-router-dom';
import Layout from '../components/Layout';
import api from '../api/client';
import type { Product, StockMovement } from '../types';

interface ProductWithMovements extends Product {
  movements: StockMovement[];
}

export default function ProductDetail() {
  const { id } = useParams();
  const [product, setProduct] = useState<ProductWithMovements | null>(null);
  const [movementType, setMovementType] = useState<'IN' | 'OUT'>('IN');
  const [quantity, setQuantity] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  function load() {
    api.get(`/products/${id}`).then((res) => setProduct(res.data));
  }

  useEffect(() => {
    load();
  }, [id]);

  async function recordMovement(e: FormEvent) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await api.post(`/products/${id}/stock-movements`, {
        movementType,
        quantity: parseInt(quantity, 10),
        reason,
      });
      setQuantity('');
      setReason('');
      load();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Could not record stock movement.');
    } finally {
      setSaving(false);
    }
  }

  if (!product) {
    return (
      <Layout>
        <p className="muted">Loading…</p>
      </Layout>
    );
  }

  const low = product.currentStock <= product.minStockAlertQty;

  return (
    <Layout>
      <div className="page-header">
        <div>
          <h1>{product.name}</h1>
          <p>SKU: {product.sku} {product.category ? `· ${product.category}` : ''}</p>
        </div>
      </div>

      <div className="stat-grid">
        <div className="stat-card">
          <div className="label">Current stock</div>
          <div className="value" style={{ color: low ? 'var(--danger)' : undefined }}>{product.currentStock}</div>
        </div>
        <div className="stat-card">
          <div className="label">Min alert qty</div>
          <div className="value">{product.minStockAlertQty}</div>
        </div>
        <div className="stat-card">
          <div className="label">Unit price</div>
          <div className="value">₹{Number(product.unitPrice).toLocaleString('en-IN')}</div>
        </div>
        <div className="stat-card">
          <div className="label">Location</div>
          <div className="value" style={{ fontSize: 16 }}>{product.location || '—'}</div>
        </div>
      </div>

      <div className="section-title" style={{ marginTop: 0 }}>Record stock movement</div>
      <div className="card" style={{ marginBottom: 20, maxWidth: 640 }}>
        <form onSubmit={recordMovement}>
          <div className="form-row">
            <div className="form-group">
              <label>Movement type</label>
              <select value={movementType} onChange={(e) => setMovementType(e.target.value as 'IN' | 'OUT')}>
                <option value="IN">Stock IN</option>
                <option value="OUT">Stock OUT</option>
              </select>
            </div>
            <div className="form-group">
              <label>Quantity</label>
              <input type="number" min="1" value={quantity} onChange={(e) => setQuantity(e.target.value)} required />
            </div>
          </div>
          <div className="form-group">
            <label>Reason</label>
            <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Purchase received, Damaged stock, Manual correction" required />
          </div>
          {error && <p className="error-text">{error}</p>}
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Recording…' : 'Record movement'}
          </button>
        </form>
      </div>

      <div className="section-title">Movement history</div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Type</th>
              <th>Quantity</th>
              <th>Reason</th>
              <th>By</th>
              <th>Date</th>
            </tr>
          </thead>
          <tbody>
            {product.movements.length === 0 && (
              <tr><td colSpan={5} className="muted" style={{ textAlign: 'center' }}>No movements recorded yet.</td></tr>
            )}
            {product.movements.map((m) => (
              <tr key={m.id}>
                <td><span className={`badge ${m.movementType === 'IN' ? 'badge-success' : 'badge-danger'}`}>{m.movementType}</span></td>
                <td>{m.quantity}</td>
                <td className="muted">{m.reason}</td>
                <td className="muted">{m.createdBy?.name || '—'}</td>
                <td className="muted">{new Date(m.createdAt).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Layout>
  );
}
