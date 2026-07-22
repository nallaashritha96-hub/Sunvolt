import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import api from '../api/client';
import type { Customer, Product } from '../types';

interface LineItem {
  productId: string;
  quantity: string;
}

export default function ChallanForm() {
  const navigate = useNavigate();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [customerId, setCustomerId] = useState('');
  const [items, setItems] = useState<LineItem[]>([{ productId: '', quantity: '1' }]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/customers', { params: { limit: 100 } }).then((res) => setCustomers(res.data.data));
    api.get('/products', { params: { limit: 200 } }).then((res) => setProducts(res.data.data));
  }, []);

  function updateItem(index: number, field: keyof LineItem, value: string) {
    setItems((prev) => prev.map((it, i) => (i === index ? { ...it, [field]: value } : it)));
  }

  function addItem() {
    setItems((prev) => [...prev, { productId: '', quantity: '1' }]);
  }

  function removeItem(index: number) {
    setItems((prev) => prev.filter((_, i) => i !== index));
  }

  function productStock(productId: string) {
    return products.find((p) => p.id === productId)?.currentStock;
  }

  async function handleSubmit(e: FormEvent, status: 'DRAFT' | 'CONFIRMED') {
    e.preventDefault();
    setError('');

    if (!customerId) {
      setError('Please select a customer.');
      return;
    }
    const validItems = items.filter((it) => it.productId && parseInt(it.quantity, 10) > 0);
    if (validItems.length === 0) {
      setError('Add at least one product with a quantity.');
      return;
    }

    setSaving(true);
    try {
      const res = await api.post('/challans', {
        customerId,
        status,
        items: validItems.map((it) => ({ productId: it.productId, quantity: parseInt(it.quantity, 10) })),
      });
      navigate(`/challans`);
      void res;
    } catch (err: any) {
      setError(err.response?.data?.error || 'Could not create challan.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Layout>
      <div className="page-header">
        <div>
          <h1>New sales challan</h1>
          <p>Select a customer, add products, then save as draft or confirm to dispatch stock.</p>
        </div>
      </div>

      <div className="card" style={{ maxWidth: 720 }}>
        <form>
          <div className="form-group">
            <label>Customer *</label>
            <select value={customerId} onChange={(e) => setCustomerId(e.target.value)} required>
              <option value="">Select a customer…</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>{c.name} {c.businessName ? `(${c.businessName})` : ''}</option>
              ))}
            </select>
          </div>

          <div className="section-title">Products</div>
          {items.map((item, idx) => {
            const stock = productStock(item.productId);
            const qty = parseInt(item.quantity, 10) || 0;
            const insufficient = stock !== undefined && qty > stock;
            return (
              <div key={idx} className="item-row">
                <select value={item.productId} onChange={(e) => updateItem(idx, 'productId', e.target.value)}>
                  <option value="">Select product…</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>{p.name} ({p.sku}) — stock: {p.currentStock}</option>
                  ))}
                </select>
                <input
                  type="number"
                  min="1"
                  value={item.quantity}
                  onChange={(e) => updateItem(idx, 'quantity', e.target.value)}
                  style={{ padding: '8px 10px', border: '1px solid var(--border)', borderRadius: 6 }}
                />
                <div className="muted" style={{ fontSize: 12.5 }}>
                  {insufficient && <span style={{ color: 'var(--danger)' }}>Exceeds stock ({stock})</span>}
                </div>
                <button type="button" className="btn btn-sm" onClick={() => removeItem(idx)} disabled={items.length === 1}>Remove</button>
              </div>
            );
          })}
          <button type="button" className="btn btn-sm" style={{ marginTop: 10 }} onClick={addItem}>+ Add product line</button>

          {error && <p className="error-text">{error}</p>}

          <div className="pill-row" style={{ marginTop: 20 }}>
            <button type="button" className="btn" onClick={(e) => handleSubmit(e as any, 'DRAFT')} disabled={saving}>
              {saving ? 'Saving…' : 'Save as draft'}
            </button>
            <button type="button" className="btn btn-primary" onClick={(e) => handleSubmit(e as any, 'CONFIRMED')} disabled={saving}>
              {saving ? 'Saving…' : 'Save & confirm (reduces stock)'}
            </button>
            <button type="button" className="btn" onClick={() => navigate(-1)}>Cancel</button>
          </div>
        </form>
      </div>
    </Layout>
  );
}
