import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { getProviders, createOrder, logout as apiLogout } from '../services/api';
import type { Provider, Package } from '../types';
import Swal from 'sweetalert2';
import AOS from 'aos';
import OrdersSection from '../components/OrdersSection';
import logo from '../assets/login.png';
import mtnLogo from '../assets/mtn.jpg';
import telecelLogo from '../assets/telecel.png';
import airteltigoLogo from '../assets/airteltigo.jpeg';

// ── SVG Icon Components ──────────────────────────────────────────────────────
const ShoppingCartIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/>
    <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/>
  </svg>
);
const ClipboardIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/>
    <rect x="8" y="2" width="8" height="4" rx="1" ry="1"/>
  </svg>
);
const LogOutIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
    <polyline points="16 17 21 12 16 7"/>
    <line x1="21" y1="12" x2="9" y2="12"/>
  </svg>
);
const PhoneIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 12 19.79 19.79 0 0 1 1.61 3.36 2 2 0 0 1 3.6 1h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L7.91 8.6a16 16 0 0 0 6 6l.91-.91a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>
  </svg>
);
const WifiIcon = () => (
  <svg width="46" height="46" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 12.55a11 11 0 0 1 14.08 0"/>
    <path d="M1.42 9a16 16 0 0 1 21.16 0"/>
    <path d="M8.53 16.11a6 6 0 0 1 6.95 0"/>
    <line x1="12" y1="20" x2="12.01" y2="20"/>
  </svg>
);
const ZapIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
  </svg>
);
const CheckCircleIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
    <polyline points="22 4 12 14.01 9 11.01"/>
  </svg>
);
const UserIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
    <circle cx="12" cy="7" r="4"/>
  </svg>
);

// ── Network logo map ─────────────────────────────────────────────────────────
const networkLogos: Record<string, string> = {
  MTN: mtnLogo,
  Telecel: telecelLogo,
  AirtelTigo: airteltigoLogo,
};

// ── Network brand palette ────────────────────────────────────────────────────
const networkPalette: Record<string, { accent: string; light: string; text: string; glow: string }> = {
  MTN:        { accent: '#ffcc00', light: '#fffbeb', text: '#78350f', glow: 'rgba(255,204,0,0.28)' },
  Telecel:    { accent: '#e20010', light: '#fff1f2', text: '#ffffff', glow: 'rgba(226,0,16,0.22)' },
  AirtelTigo: { accent: '#2563eb', light: '#eff6ff', text: '#ffffff', glow: 'rgba(37,99,235,0.22)' },
};

function getNetworkPalette(name: string, fallbackColor: string) {
  return networkPalette[name] ?? { accent: fallbackColor, light: '#f8fafc', text: '#fff', glow: `${fallbackColor}44` };
}

// ── Format phone: remove leading 0, prefix +233 ──────────────────────────────
function formatDisplayPhone(raw: string | undefined): string {
  if (!raw) return '';
  const clean = raw.replace(/^\+233/, '').replace(/^0/, '');
  return '+233' + clean;
}

export default function HomePage() {
  const { user, logout } = useAuth();

  const [providers, setProviders]               = useState<Provider[]>([]);
  const [selectedProvider, setSelectedProvider] = useState<Provider | null>(null);
  const [recipientPhone, setRecipientPhone]     = useState('');
  const [loadingPage, setLoadingPage]           = useState(true);
  const [activeTab, setActiveTab]               = useState<'buy' | 'orders'>('buy');

  useEffect(() => {
    AOS.init({ duration: 480, once: true, easing: 'ease-out-cubic', offset: 30 });

    if (!document.getElementById('paystack-script')) {
      const script = document.createElement('script');
      script.id = 'paystack-script';
      script.src = 'https://js.paystack.co/v1/inline.js';
      script.async = true;
      document.body.appendChild(script);
    }

    getProviders()
      .then(res => setProviders(res.data))
      .catch(() => Swal.fire({ icon: 'error', title: 'Error', text: 'Could not load network providers.' }))
      .finally(() => setLoadingPage(false));
  }, []);

  async function handleBuy(pkg: Package) {
    if (!recipientPhone.trim()) {
      Swal.fire({ icon: 'warning', title: 'Recipient required', text: 'Enter the phone number that will receive the data.' });
      return;
    }

    const paystackKey = import.meta.env.VITE_PAYSTACK_PUBLIC_KEY;
    if (!paystackKey) {
      Swal.fire({ icon: 'error', title: 'Config error', text: 'Paystack key not set.' });
      return;
    }
    if (!(window as any).PaystackPop) {
      Swal.fire({ icon: 'error', title: 'Payment not ready', text: 'Please wait a moment and try again.' });
      return;
    }

    const cleanPhone = recipientPhone.replace(/^\+233/, '').replace(/^0/, '');
    const fullPhone  = '+233' + cleanPhone;

    Swal.fire({
      title: 'Confirm Purchase',
      html: `Buy <strong>${pkg.size}</strong> for <strong>${fullPhone}</strong>.<br/><br/>Amount: <strong>GH₵ ${pkg.price}</strong>`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Proceed to Pay',
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#2563eb',
    }).then((confirmResult) => {
      if (!confirmResult.isConfirmed) return;
      try {
        const handler = (window as any).PaystackPop.setup({
          key: paystackKey,
          email: user?.phone ? `${user.phone}@datahub.gh` : 'customer@datahub.gh',
          amount: Math.round(Number(pkg.price) * 100) || 0,
          currency: 'GHS',
          ref: 'BD_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
          metadata: {
            custom_fields: [
              { display_name: 'Customer Phone', variable_name: 'customer_phone', value: user?.phone || '' },
              { display_name: 'Recipient',      variable_name: 'recipient',      value: fullPhone },
              { display_name: 'Package',        variable_name: 'package',        value: pkg.size },
            ],
          },
          callback: (response: { reference: string }) => {
            (async () => {
              try {
                await createOrder({ paystack_reference: response.reference, package_id: pkg.id, recipient_phone: fullPhone });
                Swal.fire({
                  icon: 'success',
                  title: 'Payment Successful!',
                  html: `<p style="margin-bottom:8px">Data bundle arriving in <strong>5–15 minutes</strong>.</p><p style="font-size:11px;color:#94a3b8">Ref: <code>${response.reference}</code></p>`,
                  confirmButtonText: 'View My Orders',
                  confirmButtonColor: '#10b981',
                }).then(() => setActiveTab('orders'));
              } catch (err: any) {
                Swal.fire({ icon: 'error', title: 'Order failed', text: err.response?.data?.message || 'Payment went through but order failed. Contact support.' });
              }
            })();
          },
          onClose: () => Swal.fire({ icon: 'info', title: 'Payment cancelled', timer: 1800, showConfirmButton: false }),
        });
        setTimeout(() => handler.openIframe(), 50);
      } catch (err: any) {
        Swal.fire({ icon: 'error', title: 'Payment Error', text: err.message || 'Could not load Paystack.' });
      }
    });
  }

  async function handleLogout() {
    const res = await Swal.fire({
      title: 'Sign out?',
      text: 'You will need to log in again.',
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Sign out',
      cancelButtonText: 'Stay',
      confirmButtonColor: '#ef4444',
    });
    if (res.isConfirmed) {
      await apiLogout().catch(() => {});
      logout();
    }
  }

  // ── Loading screen ──────────────────────────────────────────────────────────
  if (loadingPage) {
    return (
      <div style={{ minHeight: '100dvh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f9fafb' }}>
        <div style={{ textAlign: 'center' }}>
          <div className="spinner" style={{ margin: '0 auto 16px' }} />
          <p style={{ fontSize: 13, color: '#94a3b8', fontFamily: 'var(--font-body)' }}>Loading bundles…</p>
        </div>
      </div>
    );
  }

  const palette = selectedProvider ? getNetworkPalette(selectedProvider.name, selectedProvider.color) : null;

  return (
    <div style={{ minHeight: '100dvh', background: '#f7f8fa', display: 'flex', flexDirection: 'column' }}>
      <style>{`
        /* ── HomePage scoped styles ── */
        .hp-nav {
          background: rgba(255,255,255,0.92);
          backdrop-filter: blur(16px);
          -webkit-backdrop-filter: blur(16px);
          border-bottom: 1px solid rgba(226,232,240,0.8);
          padding: 0 20px;
          height: 64px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          position: sticky;
          top: 0;
          z-index: 100;
          box-shadow: 0 1px 12px rgba(0,0,0,0.05);
        }
        .hp-nav-brand {
          display: flex;
          align-items: center;
          gap: 10px;
        }
        .hp-logo {
          height: 44px;
          width: auto;
          object-fit: contain;
          border-radius: 10px;
          box-shadow: 0 2px 8px rgba(0,0,0,0.06);
        }
        .hp-brand-text {
          display: flex;
          flex-direction: column;
          line-height: 1.1;
        }
        .hp-brand-name {
          font-family: var(--font-body);
          font-size: 16px;
          font-weight: 700;
          color: #0f172a;
          letter-spacing: -0.01em;
        }
        .hp-brand-sub {
          font-size: 10px;
          color: #94a3b8;
          font-weight: 500;
          letter-spacing: 0.05em;
          text-transform: uppercase;
        }
        .hp-nav-right {
          display: flex;
          align-items: center;
          gap: 12px;
        }
        .hp-user-chip {
          display: flex;
          align-items: center;
          gap: 6px;
          background: #f1f5f9;
          border: 1px solid #e2e8f0;
          border-radius: 99px;
          padding: 5px 12px 5px 8px;
          font-size: 12px;
          font-weight: 600;
          color: #475569;
        }
        .hp-user-avatar {
          width: 24px;
          height: 24px;
          border-radius: 50%;
          background: linear-gradient(135deg, #2563eb, #7c3aed);
          display: flex;
          align-items: center;
          justify-content: center;
          color: #fff;
          flex-shrink: 0;
        }
        .hp-signout-btn {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: #fff;
          border: 1.5px solid #e2e8f0;
          border-radius: 8px;
          padding: 6px 12px;
          font-size: 12px;
          font-weight: 600;
          color: #64748b;
          cursor: pointer;
          transition: all 0.2s ease;
        }
        .hp-signout-btn:hover {
          background: #fee2e2;
          border-color: #fca5a5;
          color: #dc2626;
        }

        /* ── Page body ── */
        .hp-body {
          flex: 1;
          width: 100%;
          max-width: 860px;
          margin: 0 auto;
          padding: 28px 16px 60px;
        }

        /* ── Welcome section ── */
        .hp-welcome {
          display: flex;
          align-items: flex-start;
          gap: 14px;
          margin-bottom: 28px;
          background: #fff;
          border: 1px solid #e9edf2;
          border-radius: 16px;
          padding: 20px;
          box-shadow: 0 2px 12px rgba(0,0,0,0.04);
        }
        .hp-welcome-icon {
          width: 48px;
          height: 48px;
          border-radius: 14px;
          background: linear-gradient(135deg, #dbeafe, #ede9fe);
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          color: #2563eb;
        }
        .hp-welcome-title {
          font-family: var(--font-body);
          font-size: 22px;
          font-weight: 700;
          color: #0f172a;
          margin-bottom: 4px;
          letter-spacing: -0.01em;
        }
        .hp-welcome-sub {
          font-family: var(--font-body);
          font-size: 14px;
          color: #64748b;
          line-height: 1.5;
        }

        /* ── Tabs ── */
        .hp-tabs {
          display: inline-flex;
          gap: 6px;
          margin-bottom: 24px;
          background: #f1f5f9;
          border: 1px solid #e2e8f0;
          border-radius: 12px;
          padding: 5px;
          box-shadow: inset 0 2px 4px rgba(0,0,0,0.02);
        }
        .hp-tab {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 10px 24px;
          border-radius: 9px;
          border: none;
          font-family: var(--font-body);
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s ease-in-out;
          color: #64748b;
          background: transparent;
          white-space: nowrap;
        }
        .hp-tab.active {
          background: #2563eb;
          color: #ffffff;
          box-shadow: 0 4px 14px rgba(37,99,235,0.28);
        }
        .hp-tab:not(.active):hover {
          color: #2563eb;
          background: rgba(255,255,255,0.6);
        }

        /* ── Section card ── */
        .hp-section-card {
          background: #fff;
          border: 1px solid #e9edf2;
          border-radius: 16px;
          padding: 22px;
          box-shadow: 0 2px 12px rgba(0,0,0,0.04);
          margin-bottom: 18px;
        }
        .hp-section-label {
          font-size: 11px;
          font-family: var(--font-display);
          font-weight: 700;
          color: #94a3b8;
          text-transform: uppercase;
          letter-spacing: 0.08em;
          margin-bottom: 14px;
        }

        /* ── Phone input ── */
        .hp-phone-wrap {
          display: flex;
          align-items: stretch;
          border: 1.5px solid #e2e8f0;
          border-radius: 10px;
          overflow: hidden;
          transition: border-color 0.2s ease, box-shadow 0.2s ease;
          background: #fff;
        }
        .hp-phone-wrap:focus-within {
          border-color: #2563eb;
          box-shadow: 0 0 0 3px rgba(37,99,235,0.12);
        }
        .hp-phone-prefix {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 12px 14px;
          background: #f8fafc;
          border-right: 1.5px solid #e2e8f0;
          font-size: 13px;
          font-weight: 700;
          color: #334155;
          white-space: nowrap;
          flex-shrink: 0;
        }
        .hp-phone-prefix .flag {
          font-size: 16px;
        }
        .hp-phone-input {
          flex: 1;
          border: none;
          outline: none;
          padding: 12px 14px;
          font-size: 14px;
          font-family: var(--font-body);
          color: #0f172a;
          background: transparent;
          min-width: 0;
        }
        .hp-phone-input::placeholder { color: #94a3b8; }
        .hp-phone-hint {
          font-size: 11px;
          color: #94a3b8;
          margin-top: 6px;
          padding-left: 2px;
          display: flex;
          align-items: center;
          gap: 4px;
        }

        /* ── Network cards ── */
        .hp-network-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 12px;
        }
        .hp-network-card {
          border-radius: 14px;
          padding: 16px 10px;
          border: 2px solid #e9edf2;
          background: #fff;
          cursor: pointer;
          transition: all 0.22s cubic-bezier(0.4,0,0.2,1);
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 10px;
          font-family: var(--font-body);
          font-size: 14px;
          font-weight: 700;
          color: #1e293b;
        }
        .hp-network-card:hover {
          transform: translateY(-2px);
          box-shadow: 0 8px 20px rgba(0,0,0,0.08);
        }
        .hp-network-card.selected {
          border-color: var(--net-accent);
          background: var(--net-light);
          box-shadow: 0 8px 24px var(--net-glow);
          transform: translateY(-2px) scale(1.02);
        }
        .hp-network-logo {
          width: 52px;
          height: 52px;
          border-radius: 12px;
          object-fit: contain;
          background: #fff;
          box-shadow: 0 2px 8px rgba(0,0,0,0.08);
        }
        .hp-network-check {
          display: inline-flex;
          align-items: center;
          gap: 3px;
          font-size: 10px;
          font-weight: 700;
          color: var(--net-accent, #2563eb);
          opacity: 0;
          transform: translateY(4px);
          transition: all 0.2s ease;
        }
        .hp-network-card.selected .hp-network-check {
          opacity: 1;
          transform: translateY(0);
        }

        /* ── Package grid ── */
        .hp-pkg-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 12px;
        }
        .hp-pkg-card {
          background: #fff;
          border: 1px solid #e2e8f0;
          border-left: 5px solid var(--net-accent);
          border-radius: 14px;
          padding: 18px 16px;
          position: relative;
          overflow: hidden;
          transition: all 0.22s cubic-bezier(0.4,0,0.2,1);
        }
        .hp-pkg-card:hover {
          transform: translateY(-2px);
          box-shadow: 0 8px 24px var(--net-glow);
          border-color: var(--net-accent);
        }
        .hp-pkg-popular {
          position: absolute;
          top: 0;
          right: 0;
          padding: 4px 14px;
          background: var(--net-accent);
          color: var(--net-text);
          font-family: var(--font-body);
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 0.05em;
          border-radius: 0 14px 0 14px;
          text-transform: uppercase;
        }
        .hp-pkg-size {
          font-family: var(--font-body);
          font-size: 20px;
          font-weight: 700;
          color: #0f172a;
          margin-bottom: 2px;
        }
        .hp-pkg-duration {
          font-family: var(--font-body);
          font-size: 12px;
          color: #64748b;
          margin-bottom: 12px;
        }
        .hp-pkg-price {
          font-family: var(--font-body);
          font-size: 16px;
          font-weight: 700;
          color: #0f172a;
          margin-bottom: 14px;
        }
        .hp-buy-btn {
          width: 100%;
          padding: 10px;
          border-radius: 10px;
          border: 1.5px solid var(--net-accent);
          background: transparent;
          color: #0f172a;
          font-family: var(--font-body);
          font-size: 13px;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.2s ease;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
        }
        .hp-buy-btn:hover {
          background: var(--net-accent);
          color: var(--net-text);
          box-shadow: 0 4px 14px var(--net-glow);
          transform: translateY(-1px);
        }
        .hp-buy-btn:active { transform: translateY(0); }

        /* ── Empty state ── */
        .hp-empty {
          text-align: center;
          padding: 40px 20px;
          color: #94a3b8;
        }
        .hp-empty-icon {
          color: #cbd5e1;
          margin-bottom: 12px;
        }

        /* ── Mobile ── */
        @media (max-width: 520px) {
          .hp-body { padding: 18px 12px 50px; }
          .hp-welcome { gap: 10px; padding: 16px; }
          .hp-welcome-title { font-size: 16px; }
          .hp-network-grid { gap: 8px; }
          .hp-network-logo { width: 42px; height: 42px; }
          .hp-network-card { padding: 12px 6px; font-size: 11px; }
          .hp-pkg-grid { gap: 8px; }
          .hp-pkg-card { padding: 14px 12px; }
          .hp-pkg-size { font-size: 18px; }
          .hp-pkg-price { font-size: 15px; }
          .hp-user-chip { display: none; }
          .hp-brand-sub { display: none; }
        }
        @media (max-width: 360px) {
          .hp-tab { padding: 8px 14px; font-size: 12px; }
        }
      `}</style>

      {/* ── Navbar ─────────────────────────────────────────────────────────── */}
      <nav className="hp-nav">
        <div className="hp-nav-brand">
          <img src={logo} alt="BUY BIG DATA" className="hp-logo" />
          <div className="hp-brand-text">
            <span className="hp-brand-name">BUY BIG DATA</span>
            <span className="hp-brand-sub">Ghana's Data Store</span>
          </div>
        </div>
        <div className="hp-nav-right">
          <div className="hp-user-chip">
            <div className="hp-user-avatar"><UserIcon /></div>
            {formatDisplayPhone(user?.phone)}
          </div>
          <button className="hp-signout-btn" onClick={handleLogout}>
            <LogOutIcon /> Sign out
          </button>
        </div>
      </nav>

      {/* ── Body ───────────────────────────────────────────────────────────── */}
      <div className="hp-body">

        {/* Welcome bar */}
        <div className="hp-welcome" data-aos="fade-down">
          <div className="hp-welcome-icon">
            <PhoneIcon />
          </div>
          <div>
            <div className="hp-welcome-title">Hey, {formatDisplayPhone(user?.phone)}</div>
            <div className="hp-welcome-sub">Buy fast, reliable data bundles in seconds. All networks covered.</div>
          </div>
        </div>

        {/* Tabs */}
        <div className="hp-tabs" data-aos="fade-up">
          {(['buy', 'orders'] as const).map(tab => (
            <button
              key={tab}
              className={`hp-tab${activeTab === tab ? ' active' : ''}`}
              onClick={() => setActiveTab(tab)}
            >
              {tab === 'buy' ? <><ShoppingCartIcon /> Buy Data</> : <><ClipboardIcon /> My Orders</>}
            </button>
          ))}
        </div>

        {/* ── Buy Tab ──────────────────────────────────────────────────────── */}
        {activeTab === 'buy' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>

            {/* Recipient phone */}
            <div className="hp-section-card" data-aos="fade-up">
              <div className="hp-section-label">
                <PhoneIcon /> &nbsp;Recipient Number
              </div>
              <div className="hp-phone-wrap">
                <div className="hp-phone-prefix">
                  <span className="flag">🇬🇭</span>
                  +233
                </div>
                <input
                  className="hp-phone-input"
                  type="tel"
                  placeholder="24 000 0000 — who gets the data?"
                  value={recipientPhone}
                  onChange={e => {
                    let val = e.target.value.replace(/\D/g, '');
                    // strip leading 0 since we show +233 prefix
                    if (val.startsWith('0')) val = val.slice(1);
                    if (val.length > 9) val = val.slice(0, 9);
                    setRecipientPhone(val);
                  }}
                  maxLength={9}
                />
              </div>
              <p className="hp-phone-hint">
                <CheckCircleIcon /> Enter the number that will receive the data bundle
              </p>
            </div>

            {/* Network selector */}
            <div className="hp-section-card" data-aos="fade-up" data-aos-delay="60">
              <div className="hp-section-label">Choose Network</div>
              <div className="hp-network-grid">
                {providers.map(p => {
                  const pal = getNetworkPalette(p.name, p.color);
                  const isSelected = selectedProvider?.id === p.id;
                  const netLogo = networkLogos[p.name];
                  return (
                    <button
                      key={p.id}
                      className={`hp-network-card${isSelected ? ' selected' : ''}`}
                      style={{
                        '--net-accent': pal.accent,
                        '--net-light': pal.light,
                        '--net-glow': pal.glow,
                        '--net-text': pal.text,
                      } as React.CSSProperties}
                      onClick={() => setSelectedProvider(prev => prev?.id === p.id ? null : p)}
                    >
                      {netLogo ? (
                        <img src={netLogo} alt={p.name} className="hp-network-logo" />
                      ) : (
                        <div style={{ width: 52, height: 52, borderRadius: 12, background: pal.accent, display: 'flex', alignItems: 'center', justifyContent: 'center', color: pal.text, fontSize: 22, fontWeight: 800 }}>
                          {p.name[0]}
                        </div>
                      )}
                      {p.name}
                      <span className="hp-network-check">
                        <CheckCircleIcon /> Selected
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Packages */}
            {selectedProvider && palette && (
              <div
                className="hp-section-card"
                data-aos="fade-up"
                data-aos-delay="80"
                style={{
                  '--net-accent': palette.accent,
                  '--net-light': palette.light,
                  '--net-glow': palette.glow,
                  '--net-text': palette.text,
                } as React.CSSProperties}
              >
                <div className="hp-section-label">{selectedProvider.name} — Packages</div>
                <div className="hp-pkg-grid">
                  {selectedProvider.packages.map((pkg, i) => (
                    <div
                      key={pkg.id}
                      className="hp-pkg-card"
                      data-aos="fade-up"
                      data-aos-delay={i * 40}
                      style={{
                        '--net-accent': palette.accent,
                        '--net-glow': palette.glow,
                        '--net-text': palette.text,
                      } as React.CSSProperties}
                    >
                      {pkg.popular && <div className="hp-pkg-popular">Popular</div>}
                      <div className="hp-pkg-size">{pkg.size}</div>
                      <div className="hp-pkg-duration">{pkg.duration}</div>
                      <div className="hp-pkg-price">GH₵ {pkg.price}</div>
                      <button
                        className="hp-buy-btn"
                        onClick={() => handleBuy(pkg)}
                      >
                        <ZapIcon /> Buy Now
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Empty state */}
            {!selectedProvider && (
              <div className="hp-empty" data-aos="fade-up" data-aos-delay="100">
                <div className="hp-empty-icon"><WifiIcon /></div>
                <h3 style={{ fontFamily: 'var(--font-display)', fontSize: 16, color: '#334155', marginBottom: 6 }}>Select a Network</h3>
                <p style={{ fontSize: 13 }}>Choose MTN, Telecel, or AirtelTigo above to see data packages</p>
              </div>
            )}
          </div>
        )}

        {/* ── Orders Tab ───────────────────────────────────────────────────── */}
        {activeTab === 'orders' && <OrdersSection />}
      </div>
    </div>
  );
}
