// src/pages/admin/AdminOrdersPage.tsx
import { useEffect, useState, useCallback } from 'react';
import {
  getAdminOrders,
  approveOrder,
  deliverOrder,
  logout as apiLogout,
  getProviders,
  createPackage,
  deletePackage,
} from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import type { Provider } from '../../types';
import Swal from 'sweetalert2';
import logo from '../../assets/login.png';

// ── Types ───────────────────────────────────────────────────────────────
interface AdminOrder {
  id: number;
  recipient_phone: string;
  amount: number;
  paystack_reference: string;
  paystack_status: string;
  status: 'pending' | 'approved' | 'delivered' | 'failed';
  admin_note: string | null;
  created_at: string;
  approved_at: string | null;
  delivered_at: string | null;
  user: { id: number; phone: string; email: string };
  package: {
    size: string;
    duration: string;
    price: number;
    provider: { name: string; color: string; text_color: string };
  };
}

// ── Status config ────────────────────────────────────────────────────────
const STATUS = {
  pending:   { label: 'Pending',   bg: 'rgba(245,158,11,0.12)', color: '#fbbf24', dot: '#f59e0b' },
  approved:  { label: 'Approved',  bg: 'rgba(99,102,241,0.12)', color: '#818cf8', dot: '#6366f1' },
  delivered: { label: 'Delivered', bg: 'rgba(16,185,129,0.12)', color: '#34d399', dot: '#10b981' },
  failed:    { label: 'Failed',    bg: 'rgba(239,68,68,0.12)',  color: '#f87171', dot: '#ef4444' },
} as const;

function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS[status as keyof typeof STATUS] ?? STATUS.pending;
  return (
    <span style={{
      background: cfg.bg, color: cfg.color,
      padding: '3px 10px', borderRadius: 99, fontSize: 11,
      fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 5,
      fontFamily: 'var(--font-display)',
    }}>
      <span style={{ width: 6, height: 6, borderRadius: '50%', background: cfg.dot, display: 'inline-block' }} />
      {cfg.label}
    </span>
  );
}

// ── Main ─────────────────────────────────────────────────────────────────
export default function AdminOrdersPage() {
  const { logout } = useAuth();

  const [orders, setOrders]     = useState<AdminOrder[]>([]);
  const [providers, setProviders] = useState<Provider[]>([]);
  const [loading, setLoading]   = useState(true);
  const [selected, setSelected] = useState<AdminOrder | null>(null);
  const [busy, setBusy]         = useState(false);
  const [filter, setFilter]     = useState('all');
  const [search, setSearch]     = useState('');


  const [activeTab, setActiveTab] = useState<'orders' | 'packages'>('orders');
  const [activeNetworkId, setActiveNetworkId] = useState<number | null>(null);

  // ── Load ─────────────────────────────────────────────────────────────
  const loadOrders = useCallback(() => {
    getAdminOrders()
      .then(res => {
        const data = res.data.data ?? res.data;
        const oArr = Array.isArray(data) ? data : [];
        setOrders(oArr.map((o: any) => o.package?.provider?.name?.toLowerCase().includes('airtel') ? { ...o, package: { ...o.package, provider: { ...o.package.provider, color: '#2563eb' } } } : o));

      })
      .catch(() => {})
      .finally(() => setLoading(false));

    getProviders()
      .then(res => {
        const data = res.data.data ?? res.data;
        const pArr = Array.isArray(data) ? data : [];
        setProviders(pArr.map((p: any) => p.name.toLowerCase().includes('airtel') ? { ...p, color: '#2563eb' } : p));
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadOrders();
    const interval = setInterval(loadOrders, 30000);
    return () => clearInterval(interval);
  }, [loadOrders]);

  // ── Logout ────────────────────────────────────────────────────────────
  async function handleLogout() {
    const result = await Swal.fire({
      title: 'Sign out?',
      text: 'You will need to log in again.',
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      confirmButtonText: 'Sign out',
    });
    if (result.isConfirmed) {
      await apiLogout().catch(() => {});
      logout();
    }
  }

  // ── Add Package ───────────────────────────────────────────────────────
  async function handleAddPackage() {
    if (providers.length === 0) {
      Swal.fire({ icon: 'error', title: 'Oops', text: 'No network providers available.' });
      return;
    }
    const providerOptions = providers.map(p => `<option value="${p.id}">${p.name}</option>`).join('');
    
    const result = await Swal.fire({
      title: 'Add New Package',
      html: `
        <div style="text-align:left; font-size:13px; font-family: var(--font-body); color: #0f172a;">
          <label style="display:block; margin-bottom: 6px; font-weight: 600;">Network Provider</label>
          <select id="swal-pkg-provider" style="width: 100%; margin-bottom: 14px; padding: 10px; border-radius: 8px; border: 1px solid #cbd5e1; outline: none; font-family: inherit; background: #fff; color: #0f172a;">
            ${providerOptions}
          </select>
          <label style="display:block; margin-bottom: 6px; font-weight: 600;">Package Size (e.g. 10GB)</label>
          <input id="swal-pkg-size" type="text" placeholder="10GB..." style="width: 100%; margin-bottom: 14px; padding: 10px; border-radius: 8px; border: 1px solid #cbd5e1; outline: none; font-family: inherit; background: #fff; color: #0f172a;"/>
          <label style="display:block; margin-bottom: 6px; font-weight: 600;">Duration (e.g. 30 Days)</label>
          <input id="swal-pkg-duration" type="text" placeholder="30 Days..." style="width: 100%; margin-bottom: 14px; padding: 10px; border-radius: 8px; border: 1px solid #cbd5e1; outline: none; font-family: inherit; background: #fff; color: #0f172a;"/>
          <label style="display:block; margin-bottom: 6px; font-weight: 600;">Price (GH₵)</label>
          <input id="swal-pkg-price" type="number" step="0.01" placeholder="150.00" style="width: 100%; margin-bottom: 14px; padding: 10px; border-radius: 8px; border: 1px solid #cbd5e1; outline: none; font-family: inherit; background: #fff; color: #0f172a;"/>
        </div>
      `,
      background: '#ffffff',
      color: '#0f172a',
      showCancelButton: true,
      confirmButtonText: 'Save Package',
      confirmButtonColor: '#2563eb',
      preConfirm: () => {
        const provider_id = (document.getElementById('swal-pkg-provider') as HTMLSelectElement)?.value;
        const size = (document.getElementById('swal-pkg-size') as HTMLInputElement)?.value;
        const duration = (document.getElementById('swal-pkg-duration') as HTMLInputElement)?.value;
        const price = (document.getElementById('swal-pkg-price') as HTMLInputElement)?.value;
        if (!provider_id || !size || !duration || !price) {
          Swal.showValidationMessage('Please fill all fields');
          return false;
        }
        return { provider_id: Number(provider_id), size, duration, price: Number(price) };
      }
    });

    if (result.isConfirmed) {
      setBusy(true);
      try {
        await createPackage(result.value);
        Swal.fire({ icon: 'success', title: 'Package Added!', text: 'Successfully registered new package.' });
        loadOrders();
      } catch (err: any) {
        Swal.fire({ icon: 'error', title: 'Error', text: err.response?.data?.message || 'Could not save package. Ensure the backend endpoint exists.' });
      } finally {
        setBusy(false);
      }
    }
  }

  // ── Approve ───────────────────────────────────────────────────────────
  async function handleApprove(order: AdminOrder) {
    const result = await Swal.fire({
      title: 'Approve Order',
      html: `
        <div style="text-align:left;font-size:13px;">
          <div style="background:#f8fafc;border-radius:10px;padding:14px;margin-bottom:14px;border:1px solid #e2e8f0;">
            <div style="color:#64748b;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:1px;margin-bottom:10px;">Order Details</div>
            <div style="display:flex;justify-content:space-between;margin-bottom:6px;">
              <span style="color:#64748b;">Recipient</span>
              <span style="color:#0f172a;font-weight:600;">${order.recipient_phone}</span>
            </div>
            <div style="display:flex;justify-content:space-between;margin-bottom:6px;">
              <span style="color:#64748b;">Package</span>
              <span style="color:#0f172a;font-weight:600;">${order.package.provider.name} ${order.package.size}</span>
            </div>
            <div style="display:flex;justify-content:space-between;margin-bottom:6px;">
              <span style="color:#64748b;">Amount</span>
              <span style="color:#10b981;font-weight:700;">GH₵${parseFloat(String(order.amount)).toFixed(2)}</span>
            </div>
            <div style="display:flex;justify-content:space-between;">
              <span style="color:#64748b;">Ref</span>
              <code style="font-size:10px;color:#6366f1;">${order.paystack_reference}</code>
            </div>
          </div>
          <label style="font-weight:600;display:block;margin-bottom:6px;color:#0f172a;">Note to customer (optional)</label>
          <textarea id="swal-note" rows="2"
            placeholder="e.g. Data will arrive within 5 minutes"
            style="width:100%;resize:none;background:#ffffff;border:1px solid #cbd5e1;color:#0f172a;border-radius:8px;padding:10px 12px;font-size:12px;outline:none;font-family:inherit;"></textarea>
        </div>
      `,
      background: '#ffffff',
      color: '#0f172a',
      showCancelButton: true,
      confirmButtonText: 'Approve & Notify',
      confirmButtonColor: '#2563eb',
      cancelButtonText: 'Cancel',
      preConfirm: () => (document.getElementById('swal-note') as HTMLTextAreaElement)?.value || '',
    });

    if (!result.isConfirmed) return;
    setBusy(true);
    try {
      const updated = await approveOrder(order.id, result.value);
      setOrders(prev => prev.map(o => o.id === order.id ? updated.data.order : o));
      setSelected(null);
      Swal.fire({ icon: 'success', title: 'Approved!', text: 'Customer notified by email.', timer: 2000, showConfirmButton: false });
    } catch (err: any) {
      Swal.fire({ icon: 'error', title: 'Error', text: err.response?.data?.message || 'Could not approve order.' });
    } finally {
      setBusy(false);
    }
  }

  // ── Deliver ───────────────────────────────────────────────────────────
  async function handleDeliver(order: AdminOrder) {
    const result = await Swal.fire({
      title: 'Mark as Delivered?',
      html: `
        <div style="font-size:13px;">
          <p style="color:#64748b;margin-bottom:12px;">Confirm data was sent to:</p>
          <div style="font-size:22px;font-weight:800;color:#10b981;margin:12px 0;font-family:var(--font-display);">
            ${order.recipient_phone}
          </div>
          <p style="color:#475569;font-size:12px;">${order.package.provider.name} ${order.package.size} · ${order.package.duration}</p>
        </div>
      `,
      background: '#ffffff',
      color: '#0f172a',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Yes, Delivered!',
      confirmButtonColor: '#10b981',
      cancelButtonText: 'Not yet',
    });

    if (!result.isConfirmed) return;
    setBusy(true);
    try {
      const updated = await deliverOrder(order.id);
      setOrders(prev => prev.map(o => o.id === order.id ? updated.data.order : o));
      setSelected(null);
      Swal.fire({ icon: 'success', title: 'Delivered!', timer: 2000, showConfirmButton: false });
    } catch (err: any) {
      Swal.fire({ icon: 'error', title: 'Error', text: err.response?.data?.message || 'Could not update order.' });
    } finally {
      setBusy(false);
    }
  }

  // ── Delete Package ────────────────────────────────────────────────────
  async function handleDeletePackage(pkgId: number) {
    const res = await Swal.fire({
      title: 'Delete Package?',
      text: "You cannot undo this action.",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      confirmButtonText: 'Yes, delete it!'
    });
    if (!res.isConfirmed) return;
    
    setBusy(true);
    try {
      await deletePackage(pkgId);
      Swal.fire({ icon: 'success', title: 'Deleted!', timer: 2000, showConfirmButton: false });
      loadOrders(); // Re-fetch providers seamlessly
    } catch (err: any) {
      Swal.fire({ icon: 'error', title: 'Error', text: err.response?.data?.message || 'Could not delete.' });
    } finally {
      setBusy(false);
    }
  }

  // ── Filter ────────────────────────────────────────────────────────────
  const filtered = orders.filter(o => {
    const matchStatus = filter === 'all' || o.status === filter;
    const q = search.toLowerCase();
    const matchSearch = !q
      || o.recipient_phone.includes(q)
      || o.paystack_reference.toLowerCase().includes(q)
      || o.user?.phone?.includes(q)
      || o.package?.provider?.name?.toLowerCase().includes(q);
    return matchStatus && matchSearch;
  });

  // ── Stats ─────────────────────────────────────────────────────────────
  const stats = {
    total:     orders.length,
    pending:   orders.filter(o => o.status === 'pending').length,
    approved:  orders.filter(o => o.status === 'approved').length,
    delivered: orders.filter(o => o.status === 'delivered').length,
    revenue:   orders.filter(o => o.paystack_status === 'success').reduce((s, o) => s + parseFloat(String(o.amount)), 0),
  };

  // ── Loading ───────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div style={{ minHeight: '100dvh', background: '#f8fafc', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ width: 44, height: 44, border: '3px solid #e2e8f0', borderTopColor: '#2563eb', borderRadius: '50%', animation: 'spin 0.7s linear infinite', margin: '0 auto 16px' }} />
          <p style={{ color: '#64748b', fontSize: 13, fontFamily: 'var(--font-body)' }}>Loading admin panel…</p>
        </div>
      </div>
    );
  }

  const adminBg = '#f8fafc';
  const adminSurface = '#ffffff';
  const adminBorder = '#e2e8f0';
  const adminText = '#0f172a';
  const adminMuted = '#64748b';

  return (
    <div style={{ minHeight: '100dvh', background: adminBg, fontFamily: 'var(--font-display), system-ui, sans-serif', color: adminText }}>

      {/* ── Navbar ──────────────────────────────────────────────────────── */}
      <nav style={{
        background: adminSurface, borderBottom: `1px solid ${adminBorder}`,
        padding: '0 20px', height: 58,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        position: 'sticky', top: 0, zIndex: 100,
        boxShadow: '0 1px 0 rgba(255,255,255,0.04)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <img src={logo} alt="BUY BIG DATA" style={{ height: 34, borderRadius: 8 }} />
          <span style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 16, color: '#0f172a', whiteSpace: 'nowrap' }}>
            BUY BIG DATA
          </span>
          <span className="hide-mobile" style={{
            background: '#e2e8f0', color: '#475569',
            fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 4,
            fontFamily: 'var(--font-display)', letterSpacing: 0.5,
          }}>PANEL</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            onClick={handleAddPackage}
            style={{
              display: 'flex', alignItems: 'center', gap: 6,
              background: '#2563eb', border: 'none',
              color: '#ffffff', borderRadius: 8, padding: '6px 12px',
              fontSize: 12, cursor: 'pointer', fontWeight: 600, fontFamily: 'var(--font-body), sans-serif',
              boxShadow: '0 2px 4px rgba(37,99,235,0.2)'
            }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="M12 5v14"/></svg> <span className="hide-mobile">Add Package</span>
          </button>
          <button
            onClick={loadOrders}
            style={{
              display: 'flex', alignItems: 'center', gap: 6,
              background: '#ffffff', border: `1px solid ${adminBorder}`,
              color: '#475569', borderRadius: 8, padding: '8px 10px',
              fontSize: 12, cursor: 'pointer', fontWeight: 600, fontFamily: 'var(--font-body), sans-serif',
              boxShadow: '0 1px 2px rgba(0,0,0,0.02)'
            }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>
          </button>
          <button
            onClick={handleLogout}
            style={{
              display: 'flex', alignItems: 'center', gap: 6,
              background: '#fef2f2', border: '1px solid rgba(239,68,68,0.2)',
              color: '#ef4444', borderRadius: 8, padding: '6px 14px',
              fontSize: 12, cursor: 'pointer', fontWeight: 600, fontFamily: 'var(--font-body), sans-serif',
            }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/></svg> 
            <span className="hide-mobile">Sign out</span>
          </button>
        </div>
      </nav>

      <div style={{ maxWidth: 1400, margin: '0 auto', padding: '20px 16px 40px' }}>

        {/* ── Stats row ───────────────────────────────────────────────── */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', gap: 10, marginBottom: 20 }} className="stats-grid">
          {[
            { label: 'Total Orders', value: stats.total,     color: '#818cf8', bg: 'rgba(99,102,241,0.08)', icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="3" width="20" height="14" rx="2" ry="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg> },
            { label: 'Pending',      value: stats.pending,   color: '#fbbf24', bg: 'rgba(245,158,11,0.08)', icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg> },
            { label: 'Approved',     value: stats.approved,  color: '#60a5fa', bg: 'rgba(59,130,246,0.08)', icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5"/></svg> },
            { label: 'Delivered',    value: stats.delivered, color: '#34d399', bg: 'rgba(16,185,129,0.08)', icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="m9 11 3 3L22 4"/></svg> },
            { label: 'Revenue',      value: `GH₵${stats.revenue.toFixed(2)}`, color: '#c084fc', bg: 'rgba(192,132,252,0.08)', icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg> },
          ].map(s => (
            <div key={s.label} style={{
              background: adminSurface, border: `1px solid ${adminBorder}`,
              borderRadius: 14, padding: '16px 18px',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                <div style={{ fontSize: 11, color: adminMuted, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1, fontFamily: 'var(--font-display)' }}>
                  {s.label}
                </div>
                <div style={{ color: s.color, background: s.bg, padding: '6px', borderRadius: 8, display: 'flex' }}>
                  {s.icon}
                </div>
              </div>
              <div style={{ fontSize: 22, fontWeight: 800, color: s.color, fontFamily: 'var(--font-display)' }}>
                {s.value}
              </div>
            </div>
          ))}
        </div>

        {/* ── Tabs ────────────────────────────────────────────────────── */}
        <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
          <button onClick={() => setActiveTab('orders')} style={{
            padding: '10px 20px', borderRadius: 8, border: 'none', cursor: 'pointer',
            fontWeight: 700, fontSize: 13, fontFamily: 'var(--font-display)',
            background: activeTab === 'orders' ? '#2563eb' : adminSurface,
            color: activeTab === 'orders' ? '#fff' : adminMuted,
            display: 'flex', alignItems: 'center', gap: 8, boxShadow: '0 2px 4px rgba(0,0,0,0.02)',
            transition: 'all 0.2s'
          }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polygon points="22 12 12 17 2 12"/><polygon points="22 7 12 12 2 7"/><polygon points="22 17 12 22 2 17"/></svg> Orders
          </button>
          <button onClick={() => setActiveTab('packages')} style={{
            padding: '10px 20px', borderRadius: 8, border: 'none', cursor: 'pointer',
            fontWeight: 700, fontSize: 13, fontFamily: 'var(--font-display)',
            background: activeTab === 'packages' ? '#2563eb' : adminSurface,
            color: activeTab === 'packages' ? '#fff' : adminMuted,
            display: 'flex', alignItems: 'center', gap: 8, boxShadow: '0 2px 4px rgba(0,0,0,0.02)',
            transition: 'all 0.2s'
          }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg> View Packages
          </button>
        </div>

        {/* ── Main layout ─────────────────────────────────────────────── */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 14 }} className="admin-layout">

          {activeTab === 'orders' ? (
          <div style={{ background: adminSurface, border: `1px solid ${adminBorder}`, borderRadius: 16, overflow: 'hidden' }}>
            {/* ── Orders panel ──────────────────────────────────────────── */}

            {/* Filter bar */}
            <div style={{
              padding: '14px 18px', borderBottom: `1px solid ${adminBorder}`,
              display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap',
            }}>
              <input
                type="text"
                placeholder="Search phone, reference, network…"
                value={search}
                onChange={e => setSearch(e.target.value)}
                style={{
                  flex: 1, minWidth: 180, padding: '8px 14px',
                  background: adminBg, border: `1.5px solid ${adminBorder}`,
                  borderRadius: 8, color: adminText, fontSize: 13,
                  outline: 'none', fontFamily: 'var(--font-body)',
                }}
                onFocus={e => (e.target.style.borderColor = '#0ea5e9')}
                onBlur={e => (e.target.style.borderColor = adminBorder)}
              />
              <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                {['all', 'pending', 'approved', 'delivered', 'failed'].map(f => (
                  <button key={f} onClick={() => setFilter(f)} style={{
                    padding: '6px 12px', borderRadius: 99, fontSize: 11,
                    fontWeight: 700, cursor: 'pointer',
                    border: filter === f ? 'none' : `1px solid ${adminBorder}`,
                    background: filter === f ? '#2563eb' : '#ffffff',
                    color: filter === f ? '#fff' : adminMuted,
                    transition: 'all 0.15s', fontFamily: 'var(--font-display)',
                  }}>
                    {f.charAt(0).toUpperCase() + f.slice(1)}
                    {f !== 'all' && (
                      <span style={{ marginLeft: 4, opacity: 0.7 }}>
                        ({orders.filter(o => o.status === f).length})
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Table */}
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ background: '#f8fafc' }}>
                    {['#', 'Recipient', 'Network', 'Package', 'Amount', 'Reference', 'Status', 'Date', ''].map(h => (
                      <th key={h} style={{
                        padding: '11px 14px', textAlign: 'left',
                        fontSize: 10, fontWeight: 700, color: adminMuted,
                        textTransform: 'uppercase', letterSpacing: 0.8,
                        borderBottom: `1px solid ${adminBorder}`,
                        fontFamily: 'var(--font-display)',
                      }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={9} style={{ padding: '60px 20px', textAlign: 'center', color: adminMuted }}>
                        <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'center' }}>
                          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ color: '#cbd5e1' }}><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>
                        </div>
                        <div style={{ fontSize: 14, fontWeight: 600 }}>No orders found</div>
                      </td>
                    </tr>
                  ) : filtered.map(order => (
                    <tr
                      key={order.id}
                      onClick={() => { setSelected(prev => prev?.id === order.id ? null : order); }}
                      style={{
                        cursor: 'pointer',
                        background: selected?.id === order.id ? 'rgba(37,99,235,0.06)' : 'transparent',
                        borderBottom: `1px solid ${adminBorder}`,
                        transition: 'background 0.15s',
                        borderLeft: selected?.id === order.id ? '3px solid #2563eb' : '3px solid transparent',
                      }}
                      onMouseEnter={e => { if (selected?.id !== order.id) (e.currentTarget as HTMLElement).style.background = '#f8fafc'; }}
                      onMouseLeave={e => { if (selected?.id !== order.id) (e.currentTarget as HTMLElement).style.background = 'transparent'; }}
                    >
                      <td style={{ padding: '13px 14px', fontWeight: 700, color: '#3b82f6', fontSize: 12 }}>#{order.id}</td>
                      <td style={{ padding: '13px 14px' }}>
                        <div style={{ fontWeight: 600, fontSize: 13, color: adminText }}>{order.recipient_phone}</div>
                        <div style={{ fontSize: 10, color: adminMuted }}>by {order.user?.phone}</div>
                      </td>
                      <td style={{ padding: '13px 14px' }}>
                        <span style={{
                          background: order.package?.provider?.color + '22',
                          color: order.package?.provider?.color || adminText,
                          padding: '3px 10px', borderRadius: 6,
                          fontSize: 11, fontWeight: 800, fontFamily: 'var(--font-display)',
                          border: `1px solid ${order.package?.provider?.color}44`,
                        }}>
                          {order.package?.provider?.name}
                        </span>
                      </td>
                      <td style={{ padding: '13px 14px', fontSize: 13, fontWeight: 600, color: adminText }}>
                        {order.package?.size}
                        <div style={{ fontSize: 10, color: adminMuted }}>{order.package?.duration}</div>
                      </td>
                      <td style={{ padding: '13px 14px', fontWeight: 700, fontSize: 13, color: '#34d399' }}>
                        GH₵{parseFloat(String(order.amount)).toFixed(2)}
                      </td>
                      <td style={{ padding: '13px 14px' }}>
                        <code style={{ fontSize: 9, color: '#818cf8', background: 'rgba(99,102,241,0.1)', padding: '2px 6px', borderRadius: 4 }}>
                          {order.paystack_reference.slice(0, 20)}…
                        </code>
                      </td>
                      <td style={{ padding: '13px 14px' }}><StatusBadge status={order.status} /></td>
                      <td style={{ padding: '13px 14px', fontSize: 11, color: adminMuted }}>
                        {new Date(order.created_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}
                      </td>
                      <td style={{ padding: '13px 14px' }}>
                        <button
                          onClick={e => { e.stopPropagation(); setSelected(order); }}
                          style={{
                            background: '#ffffff', border: `1px solid ${adminBorder}`,
                            borderRadius: 6, padding: '5px 10px',
                            fontSize: 11, cursor: 'pointer', fontWeight: 600, color: '#475569',
                            fontFamily: 'var(--font-body)',
                            boxShadow: '0 1px 2px rgba(0,0,0,0.02)'
                          }}
                        >View</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          ) : (
          <div style={{ background: adminSurface, border: `1px solid ${adminBorder}`, borderRadius: 16, overflow: 'hidden', padding: 24 }}>
            {/* ── Packages panel ──────────────────────────────────────────── */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
              <h2 style={{ fontSize: 20, fontFamily: 'var(--font-display)', color: adminText, margin: 0 }}>Package Management</h2>
            </div>
            
            {/* ── Network Tabs ──────────────────────────────────────────── */}
            <div style={{ display: 'flex', gap: 10, marginBottom: 24, overflowX: 'auto', paddingBottom: 4 }}>
              <button 
                onClick={() => setActiveNetworkId(null)}
                style={{
                  padding: '8px 16px', borderRadius: 8, cursor: 'pointer', fontWeight: 700, fontSize: 13, border: 'none',
                  background: activeNetworkId === null ? '#0f172a' : '#f1f5f9',
                  color: activeNetworkId === null ? '#ffffff' : '#64748b',
                  fontFamily: 'var(--font-display)', transition: 'all 0.2s'
                }}
              >All Networks</button>
              {providers.map(p => (
                <button 
                  key={p.id}
                  onClick={() => setActiveNetworkId(p.id)}
                  style={{
                    padding: '8px 16px', borderRadius: 8, cursor: 'pointer', fontWeight: 700, fontSize: 13, 
                    border: `1px solid ${p.color}44`,
                    background: activeNetworkId === p.id ? p.color : `${p.color}11`,
                    color: activeNetworkId === p.id ? '#fff' : p.color,
                    fontFamily: 'var(--font-display)', transition: 'all 0.2s'
                  }}
                >{p.name}</button>
              ))}
            </div>
            
            {providers.filter(p => activeNetworkId === null || p.id === activeNetworkId).map(p => (
              <div key={p.id} style={{ marginBottom: 32 }}>
                <h3 style={{ fontSize: 16, marginBottom: 14, fontFamily: 'var(--font-display)', color: p.color || adminText, display: 'flex', alignItems: 'center', gap: 8, marginTop: 0 }}>
                  <span style={{ width: 12, height: 12, borderRadius: '50%', background: p.color || adminText, display: 'inline-block' }} />
                  {p.name}
                </h3>
                {p.packages && p.packages.length > 0 ? (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 14 }}>
                    {p.packages.map(pkg => (
                      <div key={pkg.id} style={{
                        border: `1px solid ${p.color}44`, background: `${p.color}06`, borderRadius: 12, padding: 16,
                        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                        boxShadow: '0 2px 4px rgba(0,0,0,0.02)'
                      }}>
                        <div>
                          <div style={{ fontSize: 18, color: adminText, fontWeight: 800, fontFamily: 'var(--font-display)' }}>{pkg.size}</div>
                          <div style={{ fontSize: 13, color: adminMuted, marginTop: 2 }}>{pkg.duration} • <strong style={{color: '#10b981'}}>GH₵{pkg.price}</strong></div>
                        </div>
                        <button onClick={() => handleDeletePackage(pkg.id)} disabled={busy} style={{
                          background: '#fee2e2', border: '1px solid rgba(239,68,68,0.2)', color: '#ef4444',
                          width: 36, height: 36, borderRadius: 8, cursor: busy ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
                          transition: 'all 0.2s', padding: 0
                        }}>
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={{ fontSize: 13, color: adminMuted, padding: '10px 0', fontFamily: 'var(--font-display)', background: '#f8fafc', borderRadius: 8, textAlign: 'center', border: '1px dashed #cbd5e1' }}>
                    No packages available for {p.name}.
                  </div>
                )}
              </div>
            ))}
            {providers.length === 0 && (
              <div style={{ textAlign: 'center', padding: '40px', color: adminMuted, fontSize: 14, fontFamily: 'var(--font-display)' }}>
                No network providers loaded.
              </div>
            )}
          </div>
          )}

          {/* ── Detail Modal ──────────────────────────────────────────── */}
          {selected && (
            <>
            <div style={{ position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.6)', backdropFilter: 'blur(3px)', zIndex: 999 }} onClick={() => setSelected(null)} />
            <div style={{
              position: 'fixed', top: '50%', left: '50%', transform: 'translate(-50%, -50%)',
              width: '90%', maxWidth: 440, maxHeight: '90vh', overflowY: 'auto',
              background: adminSurface, border: `1px solid ${adminBorder}`,
              borderRadius: 16, zIndex: 1000,
              boxShadow: '0 24px 48px rgba(0,0,0,0.1)',
            }}>
              {/* Header */}
              <div style={{
                padding: '16px 20px', borderBottom: `1px solid ${adminBorder}`,
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
              }}>
                <div>
                  <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 15, color: '#0f172a' }}>
                    Order #{selected.id}
                  </div>
                  <div style={{ fontSize: 11, color: adminMuted, marginTop: 2 }}>
                    {new Date(selected.created_at).toLocaleString()}
                  </div>
                </div>
                <button onClick={() => setSelected(null)} style={{
                  background: '#ffffff', border: `1px solid ${adminBorder}`,
                  borderRadius: 8, width: 30, height: 30, cursor: 'pointer',
                  color: '#475569', fontSize: 14, display: 'flex', alignItems: 'center', justifyContent: 'center',
                  boxShadow: '0 1px 2px rgba(0,0,0,0.02)',
                }}>✕</button>
              </div>

              {/* Recipient highlight */}
              <div style={{
                background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.2)',
                borderRadius: 12, padding: '18px 20px', margin: '16px 20px',
                textAlign: 'center',
              }}>
                <div style={{ fontSize: 10, color: '#64748b', fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 6, fontFamily: 'var(--font-display)' }}>
                  DATA RECIPIENT
                </div>
                <div style={{ fontSize: 24, fontWeight: 800, color: '#34d399', letterSpacing: 1, fontFamily: 'var(--font-display)' }}>
                  {selected.recipient_phone}
                </div>
                <div style={{ fontSize: 11, color: '#64748b', marginTop: 4 }}>
                  {selected.package?.provider?.name} {selected.package?.size} · {selected.package?.duration}
                </div>
              </div>

              {/* Details */}
              <div style={{ padding: '0 20px 16px' }}>
                {[
                  { label: 'Customer',    value: selected.user?.phone },
                  { label: 'Network',     value: selected.package?.provider?.name },
                  { label: 'Package',     value: `${selected.package?.size} · ${selected.package?.duration}` },
                  { label: 'Amount',      value: `GH₵${parseFloat(String(selected.amount)).toFixed(2)}` },
                  { label: 'Payment',     value: selected.paystack_status?.toUpperCase() },
                  { label: 'Status',      value: <StatusBadge status={selected.status} /> },
                ].map(row => (
                  <div key={row.label} style={{
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                    padding: '12px 0', borderBottom: `1px solid ${adminBorder}`, fontSize: 13,
                    fontFamily: 'var(--font-display), system-ui, sans-serif',
                  }}>
                    <span style={{ color: adminMuted, fontWeight: 600 }}>{row.label}</span>
                    <span style={{ fontWeight: 700, color: adminText, fontFamily: row.label === 'Amount' ? 'var(--font-display)' : 'inherit' }}>{row.value}</span>
                  </div>
                ))}

                {/* Reference */}
                <div style={{ padding: '12px 0', borderBottom: `1px solid ${adminBorder}` }}>
                  <div style={{ fontSize: 11, color: adminMuted, marginBottom: 6, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 0.5, fontFamily: 'var(--font-display)' }}>Reference</div>
                  <code style={{
                    fontSize: 11, color: '#818cf8', background: 'rgba(99,102,241,0.1)',
                    padding: '6px 10px', borderRadius: 6, display: 'block', wordBreak: 'break-all',
                    fontWeight: 600,
                  }}>{selected.paystack_reference}</code>
                </div>

                {/* Admin note */}
                {selected.admin_note && (
                  <div style={{
                    background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.2)',
                    borderRadius: 8, padding: '12px', margin: '12px 0', fontSize: 12,
                  }}>
                    <div style={{ fontWeight: 700, marginBottom: 4, color: '#fbbf24', fontSize: 11 }}>Admin Note</div>
                    <div style={{ color: '#d97706', fontStyle: 'italic' }}>"{selected.admin_note}"</div>
                  </div>
                )}

                {/* Timestamps */}
                <div style={{ marginTop: 12, fontSize: 11, color: '#475569', display: 'flex', flexDirection: 'column', gap: 4 }}>
                  {selected.approved_at && <span style={{display: 'flex', alignItems: 'center', gap: 6}}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5"/></svg>
                    Approved: {new Date(selected.approved_at).toLocaleString()}
                  </span>}
                  {selected.delivered_at && <span style={{display: 'flex', alignItems: 'center', gap: 6}}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#10b981" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="m9 11 3 3L22 4"/></svg>
                    Delivered: {new Date(selected.delivered_at).toLocaleString()}
                  </span>}
                </div>

                {/* Action buttons */}
                <div style={{ marginTop: 20, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {selected.status === 'pending' && (
                    <button
                      onClick={() => handleApprove(selected)}
                      disabled={busy}
                      style={{
                        width: '100%', padding: '13px', borderRadius: 10, border: 'none',
                        background: busy ? '#1a3a2e' : 'linear-gradient(135deg,#10b981,#059669)',
                        color: '#fff', fontWeight: 800, fontSize: 14, cursor: busy ? 'not-allowed' : 'pointer',
                        fontFamily: 'var(--font-display)', letterSpacing: 0.3,
                        boxShadow: busy ? 'none' : '0 6px 20px rgba(16,185,129,0.3)',
                        transition: 'all 0.2s',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 8 }}>
                        {busy ? '…Processing' : (
                          <>
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5"/></svg>
                            Approve & Notify Customer
                          </>
                        )}
                      </div>
                    </button>
                  )}
                  {selected.status === 'approved' && (
                    <button
                      onClick={() => handleDeliver(selected)}
                      disabled={busy}
                      style={{
                        width: '100%', padding: '13px', borderRadius: 10, border: 'none',
                        background: busy ? '#1a3a2e' : 'linear-gradient(135deg,#10b981,#059669)',
                        color: '#fff', fontWeight: 800, fontSize: 14, cursor: busy ? 'not-allowed' : 'pointer',
                        fontFamily: 'var(--font-display)',
                        boxShadow: busy ? 'none' : '0 6px 20px rgba(16,185,129,0.3)',
                        transition: 'all 0.2s',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 8 }}>
                        {busy ? '…Updating' : (
                          <>
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="m9 11 3 3L22 4"/></svg>
                            Mark as Delivered
                          </>
                        )}
                      </div>
                    </button>
                  )}
                  {selected.status === 'delivered' && (
                    <div style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                      background: 'rgba(16,185,129,0.1)', color: '#10b981',
                      border: '1px solid rgba(16,185,129,0.2)',
                      borderRadius: 10, padding: '13px', textAlign: 'center',
                      fontWeight: 800, fontSize: 14, fontFamily: 'var(--font-display)',
                    }}>
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="m9 11 3 3L22 4"/></svg>
                      Order Complete
                    </div>
                  )}
                  {selected.status === 'failed' && (
                    <div style={{
                      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                      background: 'rgba(239,68,68,0.1)', color: '#ef4444',
                      border: '1px solid rgba(239,68,68,0.2)',
                      borderRadius: 10, padding: '13px', textAlign: 'center',
                      fontWeight: 800, fontSize: 14, fontFamily: 'var(--font-display)',
                    }}>
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m18 18-6-6m0 0L6 6m6 6 6-6m-6 6-6 6"/></svg>
                      Order Failed
                    </div>
                  )}
                </div>
              </div>
            </div>
            </>
          )}
        </div>
      </div>

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes pulseBar { 0%,100% { opacity:1; } 50% { opacity:0.5; } }
        
        .swal2-popup, .swal2-container, .swal2-title, .swal2-content, .swal2-html-container {
          font-family: var(--font-display), system-ui, sans-serif !important;
        }

        @media (max-width: 900px) {
          .stats-grid { grid-template-columns: repeat(2,1fr) !important; }
        }
        @media (max-width: 768px) {
          nav { height: auto !important; flex-wrap: wrap !important; padding: 14px 20px !important; gap: 14px !important; justify-content: center !important; }
          .admin-layout { gap: 12px !important; }
          th { padding: 12px !important; font-size: 11px !important; }
          td { padding: 12px 14px !important; font-size: 13px !important; }
          td button { padding: 8px 12px !important; font-size: 12px !important; }
        }
        @media (max-width: 480px) {
          .stats-grid { grid-template-columns: repeat(2,1fr) !important; }
          .hide-mobile { display: none !important; }
          .stats-grid > div { padding: 12px !important; border-radius: 10px !important; }
          .stats-grid > div > div:nth-child(1) > div:nth-child(1) { font-size: 9px !important; letter-spacing: 0px !important; }
          .stats-grid > div > div:nth-child(2) { font-size: 16px !important; }
          .stats-grid svg { width: 14px !important; height: 14px !important; }
        }
      `}</style>
    </div>
  );
}
