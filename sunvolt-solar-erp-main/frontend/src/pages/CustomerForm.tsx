import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Layout from '../components/Layout';
import api from '../api/client';

export default function CustomerForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    mobile: '',
    email: '',
    businessName: '',
    gstNumber: '',
    customerType: 'RETAIL',
    address: '',
    status: 'LEAD',
    followUpDate: '',
    notes: '',
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isEdit) {
      api.get(`/customers/${id}`).then((res) => {
        const c = res.data;
        setForm({
          name: c.name || '',
          mobile: c.mobile || '',
          email: c.email || '',
          businessName: c.businessName || '',
          gstNumber: c.gstNumber || '',
          customerType: c.customerType || 'RETAIL',
          address: c.address || '',
          status: c.status || 'LEAD',
          followUpDate: c.followUpDate ? c.followUpDate.slice(0, 10) : '',
          notes: c.notes || '',
        });
      });
    }
  }, [id, isEdit]);

  function update<K extends keyof typeof form>(key: K, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      if (isEdit) {
        await api.put(`/customers/${id}`, form);
        navigate(`/customers/${id}`);
      } else {
        const res = await api.post('/customers', form);
        navigate(`/customers/${res.data.id}`);
      }
    } catch (err: any) {
      setError(err.response?.data?.error || 'Could not save customer.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Layout>
      <div className="page-header">
        <div>
          <h1>{isEdit ? 'Edit customer' : 'New customer'}</h1>
          <p>{isEdit ? 'Update customer details.' : 'Add a new lead or account.'}</p>
        </div>
      </div>

      <div className="card" style={{ maxWidth: 640 }}>
        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label>Name *</label>
              <input value={form.name} onChange={(e) => update('name', e.target.value)} required />
            </div>
            <div className="form-group">
              <label>Mobile number *</label>
              <input value={form.mobile} onChange={(e) => update('mobile', e.target.value)} required />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Email</label>
              <input type="email" value={form.email} onChange={(e) => update('email', e.target.value)} />
            </div>
            <div className="form-group">
              <label>Business name</label>
              <input value={form.businessName} onChange={(e) => update('businessName', e.target.value)} />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>GST number</label>
              <input value={form.gstNumber} onChange={(e) => update('gstNumber', e.target.value)} />
            </div>
            <div className="form-group">
              <label>Customer type</label>
              <select value={form.customerType} onChange={(e) => update('customerType', e.target.value)}>
                <option value="RETAIL">Retail</option>
                <option value="WHOLESALE">Wholesale</option>
                <option value="DISTRIBUTOR">Distributor</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label>Address</label>
            <input value={form.address} onChange={(e) => update('address', e.target.value)} />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Status</label>
              <select value={form.status} onChange={(e) => update('status', e.target.value)}>
                <option value="LEAD">Lead</option>
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
              </select>
            </div>
            <div className="form-group">
              <label>Follow-up date</label>
              <input type="date" value={form.followUpDate} onChange={(e) => update('followUpDate', e.target.value)} />
            </div>
          </div>

          <div className="form-group">
            <label>Notes</label>
            <textarea rows={3} value={form.notes} onChange={(e) => update('notes', e.target.value)} />
          </div>

          {error && <p className="error-text">{error}</p>}

          <div className="pill-row">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Add customer'}
            </button>
            <button type="button" className="btn" onClick={() => navigate(-1)}>Cancel</button>
          </div>
        </form>
      </div>
    </Layout>
  );
}
