import { useEffect, useState, useCallback } from 'react';
import { getMyOrders } from '../services/api';
import type { Order } from '../types';
import AOS from 'aos';

const STATUS_CONFIG: Record<string, { label: string; badgeClass: string; dotColor: string; icon: React.ReactNode; iconColor: string; message: string; showPulse: boolean }> = {
  pending: {
    label: 'Pending',
    badgeClass: 'badge-pending',
    dotColor: '#f59e0b',
    icon: <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>,
    iconColor: '#f59e0b',
    message: 'Your order is queued — our team will process it shortly.',
    showPulse: true,
  },
  approved: {
    label: 'Approved',
    badgeClass: 'badge-approved',
    dotColor: '#6366f1',
    icon: <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12"/></svg>,
    iconColor: '#6366f1',
    message: 'Approved! Data is being sent to your number now.',
    showPulse: false,
  },
  delivered: {
    label: 'Delivered',
    badgeClass: 'badge-delivered',
    dotColor: '#10b981',
    icon: <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>,
    iconColor: '#10b981',
    message: 'Data delivered successfully. Enjoy!',
    showPulse: false,
  },
  failed: {
    label: 'Failed',
    badgeClass: 'badge-failed',
    dotColor: '#ef4444',
    icon: <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>,
    iconColor: '#ef4444',
    message: 'Something went wrong. Please contact support.',
    showPulse: false,
  },
};

export default function OrdersSection() {
  const [orders, setOrders]   = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastRefresh, setLastRefresh] = useState(new Date());

  const loadOrders = useCallback(() => {
    getMyOrders()
      .then(res => {
        setOrders(res.data);
        setLastRefresh(new Date());
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    AOS.init({ duration: 400, once: true, easing: 'ease-out-cubic' });
    loadOrders();
    const interval = setInterval(loadOrders, 30000);
    return () => clearInterval(interval);
  }, [loadOrders]);

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '60px 20px' }}>
        <div className="spinner" style={{ margin: '0 auto 12px' }} />
        <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>Loading your orders…</p>
      </div>
    );
  }

  if (orders.length === 0) {
    return (
      <div style={{ textAlign: 'center', padding: '60px 20px' }} data-aos="fade-up">
        <div style={{ marginBottom: 16 }}>
          <svg width="48" height="48" fill="none" stroke="#cbd5e1" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg>
        </div>
        <h3 style={{ fontFamily: 'var(--font-body)', fontSize: 18, fontWeight: 700, color: '#0f172a', marginBottom: 6 }}>
          No orders yet
        </h3>
        <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
          Buy your first data bundle and it will appear here.
        </p>
      </div>
    );
  }

  return (
    <div>
      <style>{`
        .os-card {
          background: #ffffff;
          border: 1px solid #e2e8f0;
          border-radius: 16px;
          padding: 22px;
          box-shadow: 0 2px 8px rgba(0,0,0,0.04);
          position: relative;
          overflow: hidden;
          transition: all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
        }
        .os-card:hover {
          box-shadow: 0 16px 32px rgba(0,0,0,0.08); /* deeper, premium float */
          transform: translateY(-4px) scale(1.01);
          border-top-color: #cbd5e1;
          border-right-color: #cbd5e1;
          border-bottom-color: #cbd5e1;
        }
        .os-refresh-btn {
          background: #ffffff;
          border: 1px solid #e2e8f0;
          border-radius: 10px;
          padding: 8px;
          color: #64748b;
          cursor: pointer;
          transition: all 0.25s ease;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 2px 6px rgba(0,0,0,0.02);
        }
        .os-refresh-btn:hover {
          background: #f8fafc;
          color: #2563eb;
          border-color: #cbd5e1;
          transform: rotate(30deg);
        }
        .os-refresh-btn:active {
          transform: rotate(90deg) scale(0.95);
        }
        .os-provider-logo {
          width: 46px; height: 46px;
          border-radius: 12px;
          display: flex; align-items: center; justify-content: center;
          font-weight: 800; font-size: 14px;
          font-family: var(--font-body);
        }
        .os-header-title {
          font-family: var(--font-body);
          font-weight: 700;
          font-size: 16px;
          color: #0f172a;
          margin-bottom: 2px;
          letter-spacing: -0.01em;
        }
        .os-status-msg {
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 10px;
          padding: 10px 14px;
          font-family: var(--font-body);
          font-size: 13px;
          color: #475569;
          margin-bottom: 16px;
          display: flex;
          align-items: center;
          gap: 8px;
        }
        .os-label {
          font-family: var(--font-body);
          font-size: 11px;
          color: #94a3b8;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.05em;
          margin-bottom: 4px;
        }
        .os-value {
          font-family: var(--font-body);
          font-size: 14px;
          font-weight: 600;
          color: #0f172a;
        }
      `}</style>

      {/* Refresh row */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <p style={{ fontSize: 13, color: '#64748b', fontFamily: 'var(--font-body)', fontWeight: 500 }}>
          {orders.length} order{orders.length !== 1 ? 's' : ''} · Updated {lastRefresh.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
        </p>
        <button
          onClick={loadOrders}
          className="os-refresh-btn"
          title="Refresh Orders"
        >
          <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><polyline points="3 3 3 8 8 8"/></svg>
        </button>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {orders.map((order, i) => {
          const cfg = STATUS_CONFIG[order.status] ?? STATUS_CONFIG.pending;
          const providerName = order.package?.provider?.name ?? 'Unknown';
          const providerColor = order.package?.provider?.color ?? '#e2e8f0';

          return (
            <div
              key={order.id}
              className="os-card"
              data-aos="fade-up"
              data-aos-delay={i * 40}
              style={{ borderLeft: `5px solid ${cfg.dotColor}` }}
            >
              {/* Pulse bar for pending */}
              {cfg.showPulse && (
                <div className="pulse-bar" style={{ position: 'absolute', top: 0, left: 0, right: 0 }} />
              )}

              {/* Header */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div className="os-provider-logo" style={{
                    background: providerColor + '15',
                    border: `1.5px solid ${providerColor}30`,
                    color: providerColor,
                  }}>
                    {providerName.slice(0, 3).toUpperCase()}
                  </div>
                  <div>
                    <div className="os-header-title">
                      {providerName} {order.package?.size}
                    </div>
                    <div style={{ fontSize: 12, color: '#64748b', fontFamily: 'var(--font-body)' }}>
                      {order.package?.duration}
                    </div>
                  </div>
                </div>
                <span className={`badge ${cfg.badgeClass}`} style={{ fontFamily: 'var(--font-body)', fontSize: 11, padding: '4px 10px', boxShadow: '0 2px 4px rgba(0,0,0,0.02)' }}>
                  <span className="badge-dot" style={{ background: cfg.dotColor }} />
                  {cfg.label}
                </span>
              </div>

              {/* Status message */}
              <div className="os-status-msg">
                <span style={{ display: 'flex', color: cfg.iconColor }}>{cfg.icon}</span> 
                <span>{cfg.message}</span>
              </div>

              {/* Details grid */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <div className="os-label">Sent to</div>
                  <div className="os-value">{order.recipient_phone}</div>
                </div>
                <div>
                  <div className="os-label">Amount paid</div>
                  <div className="os-value" style={{ color: 'var(--success)' }}>
                    GH₵ {parseFloat(String(order.amount)).toFixed(2)}
                  </div>
                </div>
                <div style={{ gridColumn: '1 / -1' }}>
                  <div className="os-label">Reference</div>
                  <code style={{
                    fontSize: 12, color: 'var(--info)', background: 'var(--info-bg)',
                    padding: '4px 10px', borderRadius: 6, display: 'inline-block',
                    wordBreak: 'break-all', fontFamily: 'monospace', fontWeight: 600
                  }}>
                    {order.paystack_reference}
                  </code>
                </div>
                {order.admin_note && (
                  <div style={{ gridColumn: '1 / -1' }}>
                    <div className="os-label">Admin note</div>
                    <div style={{
                      fontSize: 13, fontStyle: 'italic', color: '#854d0e',
                      background: '#fefce8', border: '1px solid #fde68a',
                      borderRadius: 8, padding: '8px 12px', fontFamily: 'var(--font-body)'
                    }}>
                      "{order.admin_note}"
                    </div>
                  </div>
                )}
              </div>

              {/* Order number */}
              <div style={{ marginTop: 16, paddingTop: 12, borderTop: '1px solid #f1f5f9', textAlign: 'right', display: 'flex', justifyContent: 'flex-end' }}>
                 <div style={{ color: '#94a3b8', fontSize: 11, fontFamily: 'var(--font-body)', fontWeight: 500 }}>
                   Order #{order.id} · {new Date(order.created_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                 </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
