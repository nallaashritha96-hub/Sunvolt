import { useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import api from '../api/client';

export default function ProductForm() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '',
    sku: '',
    category: '',
    unitPrice: '',
    currentStock: '0',
    minStockAlertQty: '5',
    location: '',
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  function update<K extends keyof typeof form>(key: K, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const res = await api.post('/products', {
        ...form,
        unitPrice: parseFloat(form.unitPrice),
        currentStock: parseInt(form.currentStock, 10),
        minStockAlertQty: parseInt(form.minStockAlertQty, 10),
      });
      navigate(`/products/${res.data.id}`);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Could not save product.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Layout>
      <div className="page-header">
        <div>
          <h1>New product</h1>
          <p>Add a product to the catalog and set opening stock.</p>
        </div>
      </div>

      <div className="card" style={{ maxWidth: 640 }}>
        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label>Product name *</label>
              <input value={form.name} onChange={(e) => update('name', e.target.value)} required />
            </div>
            <div className="form-group">
              <label>SKU / code *</label>
              <input value={form.sku} onChange={(e) => update('sku', e.target.value)} required />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Category</label>
              <input value={form.category} onChange={(e) => update('category', e.target.value)} />
            </div>
            <div className="form-group">
              <label>Unit price (₹) *</label>
              <input type="number" step="0.01" min="0" value={form.unitPrice} onChange={(e) => update('unitPrice', e.target.value)} required />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Opening stock</label>
              <input type="number" min="0" value={form.currentStock} onChange={(e) => update('currentStock', e.target.value)} />
            </div>
            <div className="form-group">
              <label>Minimum stock alert qty</label>
              <input type="number" min="0" value={form.minStockAlertQty} onChange={(e) => update('minStockAlertQty', e.target.value)} />
            </div>
          </div>

          <div className="form-group">
            <label>Location / warehouse</label>
            <input value={form.location} onChange={(e) => update('location', e.target.value)} />
          </div>

          {error && <p className="error-text">{error}</p>}

          <div className="pill-row">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving…' : 'Add product'}
            </button>
            <button type="button" className="btn" onClick={() => navigate(-1)}>Cancel</button>
          </div>
        </form>
      </div>
    </Layout>
  );
}
