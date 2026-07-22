import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Layout from '../components/Layout';
import api from '../api/client';
import type { Product, Paginated } from '../types';

export default function ProductList() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [result, setResult] = useState<Paginated<Product> | null>(null);
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [lowStock, setLowStock] = useState(searchParams.get('lowStock') === 'true');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    const params: Record<string, string> = {};
    if (search) params.search = search;
    if (lowStock) params.lowStock = 'true';

    api
      .get('/products', { params })
      .then((res) => setResult(res.data))
      .catch(() => setError('Could not load products.'))
      .finally(() => setLoading(false));
  }, [search, lowStock]);

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSearchParams(lowStock ? { search, lowStock: 'true' } : { search });
  }

  return (
    <Layout>
      <div className="page-header">
        <div>
          <h1>Products & stock</h1>
          <p>Track inventory levels and movement history.</p>
        </div>
        <Link to="/products/new" className="btn btn-primary">+ New product</Link>
      </div>

      <form className="toolbar" onSubmit={handleSearchSubmit}>
        <input
          type="text"
          placeholder="Search name, SKU, category…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ minWidth: 280 }}
        />
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13.5 }}>
          <input
            type="checkbox"
            checked={lowStock}
            onChange={(e) => {
              setLowStock(e.target.checked);
              setSearchParams(e.target.checked ? { search, lowStock: 'true' } : { search });
            }}
          />
          Low stock only
        </label>
        <button type="submit" className="btn btn-sm">Search</button>
      </form>

      {error && <p className="error-text">{error}</p>}
      {loading && <p className="muted">Loading…</p>}

      {!loading && result && result.data.length === 0 && (
        <div className="empty-state">No products found.</div>
      )}

      {!loading && result && result.data.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Product</th>
                <th>SKU</th>
                <th>Category</th>
                <th>Unit price</th>
                <th>Stock</th>
                <th>Location</th>
              </tr>
            </thead>
            <tbody>
              {result.data.map((p) => {
                const low = p.currentStock <= p.minStockAlertQty;
                return (
                  <tr key={p.id}>
                    <td><Link to={`/products/${p.id}`}>{p.name}</Link></td>
                    <td className="muted">{p.sku}</td>
                    <td className="muted">{p.category || '—'}</td>
                    <td>₹{Number(p.unitPrice).toLocaleString('en-IN')}</td>
                    <td>
                      {p.currentStock}
                      {low && <span className="badge badge-danger" style={{ marginLeft: 8 }}>Low</span>}
                    </td>
                    <td className="muted">{p.location || '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Layout>
  );
}
