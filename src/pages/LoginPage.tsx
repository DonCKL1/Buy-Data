import { useState, useEffect, useRef } from 'react';
import { sendOtp, verifyOtp } from '../services/api';
import { useAuth } from '../context/AuthContext';
import AOS from 'aos';
import Swal from 'sweetalert2';
import logo from '../assets/login.png';

const ZapIcon = () => (<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon></svg>);
const ShieldIcon = () => (<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>);
const ClockIcon = () => (<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>);
const SignalIcon = () => (<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 20h.01"/><path d="M7 20v-4"/><path d="M12 20v-8"/><path d="M17 20V8"/><path d="M22 4v16"/></svg>);

export default function LoginPage() {
  const { login } = useAuth();

  const [step, setStep]     = useState<'phone' | 'otp'>('phone');
  const [phone, setPhone]   = useState('');
  const [email, setEmail]   = useState('');
  const [otp, setOtp]       = useState('');
  const [busy, setBusy]     = useState(false);
  const [countdown, setCountdown] = useState(0);
  const otpRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    AOS.init({ duration: 600, once: true, easing: 'ease-out-cubic' });
  }, []);

  // Countdown for resend
  useEffect(() => {
    if (countdown <= 0) return;
    const t = setTimeout(() => setCountdown(c => c - 1), 1000);
    return () => clearTimeout(t);
  }, [countdown]);

  // Auto-focus OTP field when step changes
  useEffect(() => {
    if (step === 'otp') setTimeout(() => otpRef.current?.focus(), 100);
  }, [step]);

  async function handleSendOtp(e: React.FormEvent) {
    e.preventDefault();
    if (!/^0\d{9}$/.test(phone)) {
      Swal.fire({
        icon: 'warning',
        title: 'Invalid phone number',
        text: 'Phone number must be exactly 10 digits and start with 0 (e.g. 0244123456).',
      });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      Swal.fire({
        icon: 'warning',
        title: 'Invalid email address',
        text: 'Please enter a valid email address (e.g. name@example.com).',
      });
      return;
    }
    setBusy(true);
    try {
      await sendOtp(phone, email);
      setStep('otp');
      setCountdown(60);
      Swal.fire({
        icon: 'success',
        title: 'OTP Sent!',
        text: `Check ${email} for your 6-digit code.`,
        timer: 2500,
        showConfirmButton: false,
      });
    } catch (err: any) {
      Swal.fire({
        icon: 'error',
        title: 'Failed to send OTP',
        text: err.response?.data?.message || 'Please check your details and try again.',
      });
    } finally {
      setBusy(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    if (otp.length !== 6) {
      Swal.fire({ icon: 'warning', title: 'Enter 6 digits', text: 'Your OTP is exactly 6 characters.' });
      return;
    }
    setBusy(true);
    try {
      const res = await verifyOtp(phone, otp);
      login(res.data.token, res.data.user);
    } catch (err: any) {
      Swal.fire({
        icon: 'error',
        title: 'Invalid OTP',
        text: err.response?.data?.message || 'Wrong or expired code. Try again.',
      });
      setOtp('');
    } finally {
      setBusy(false);
    }
  }

  async function handleResend() {
    if (countdown > 0) return;
    setBusy(true);
    try {
      await sendOtp(phone, email);
      setCountdown(60);
      Swal.fire({ icon: 'success', title: 'OTP Resent!', timer: 1800, showConfirmButton: false });
    } catch {
      Swal.fire({ icon: 'error', title: 'Could not resend', text: 'Please try again.' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{
      height: '100dvh',
      display: 'flex',
      backgroundColor: '#dde3eb',
      position: 'relative',
      overflow: 'hidden',
    }}>
      {/* --- Floating Background Animations --- */}
      <style>{`
        @keyframes loginFloat1 {
          0% { transform: translate(0px, 0px) scale(1); }
          33% { transform: translate(40px, -60px) scale(1.1); }
          66% { transform: translate(-30px, 30px) scale(0.9); }
          100% { transform: translate(0px, 0px) scale(1); }
        }
        @keyframes loginFloat2 {
          0% { transform: translate(0px, 0px) scale(1); }
          33% { transform: translate(-50px, 40px) scale(0.95); }
          66% { transform: translate(30px, -30px) scale(1.05); }
          100% { transform: translate(0px, 0px) scale(1); }
        }
        @keyframes loginFloat3 {
          0% { transform: translate(0px, 0px) scale(1); }
          33% { transform: translate(30px, 30px) scale(1.1); }
          66% { transform: translate(-40px, -50px) scale(0.9); }
          100% { transform: translate(0px, 0px) scale(1); }
        }
        @keyframes cardEntry {
          0% { opacity: 0; transform: translateY(28px) scale(0.97); }
          100% { opacity: 1; transform: translateY(0px) scale(1); }
        }
        @media (max-width: 899px) {
          .login-left-panel { display: none !important; }
        }
        .login-right-panel {
          width: 100%; 
          max-width: 580px;
          display: flex; 
          align-items: center; 
          justify-content: center;
          padding: 24px 40px; 
          position: relative; 
          z-index: 1;
          overflow-y: auto;
        }
        .login-card {
          width: 100%;
          background: #ffffff;
          border-radius: 24px;
          padding: 48px 48px;
          box-shadow: 0 12px 40px rgba(0, 0, 0, 0.08);
          border: 1px solid rgba(203, 213, 225, 0.6);
          animation: cardEntry 0.55s cubic-bezier(0.34, 1.56, 0.64, 1) both;
          transition: box-shadow 0.35s ease, transform 0.35s ease;
        }
        .login-card:hover {
          box-shadow: 0 20px 50px rgba(37, 99, 235, 0.12), 0 4px 16px rgba(0,0,0,0.07) !important;
          transform: translateY(-3px);
        }
        @media (max-width: 600px) {
          .login-right-panel {
            padding: 16px;
          }
          .login-card {
            padding: 32px 24px;
            border-radius: 16px;
          }
        }

        .login-input {
          width: 100%;
          padding: 15px 18px;
          border-radius: 12px;
          border: 1px solid #cbd5e1;
          background: #f8fafc;
          color: #0f172a;
          font-size: 15px;
          transition: all 0.25s ease;
          outline: none;
        }
        .login-input:focus {
          border-color: #3b82f6;
          background: #ffffff;
          box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.12);
        }
        .login-input::placeholder {
          color: #94a3b8;
        }
        .login-btn {
          width: 100%;
          padding: 16px;
          border-radius: 12px;
          background: linear-gradient(135deg, #2563eb, #1d4ed8);
          color: white;
          font-weight: 600;
          font-size: 16px;
          border: none;
          cursor: pointer;
          transition: all 0.3s ease;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          letter-spacing: 0.01em;
        }
        .login-btn:hover:not(:disabled) {
          background: linear-gradient(135deg, #3b82f6, #2563eb);
          transform: translateY(-2px);
          box-shadow: 0 10px 24px rgba(37, 99, 235, 0.25);
        }
        .login-btn:active:not(:disabled) {
          transform: translateY(0px);
          box-shadow: 0 4px 10px rgba(37, 99, 235, 0.2);
        }
        .login-btn:disabled {
          opacity: 0.65;
          cursor: not-allowed;
        }
      `}</style>
      
      {/* Background orbs light theme logic */}
      <div style={{
        position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden', zIndex: 0
      }}>
        <div style={{
          position: 'absolute', top: '-15%', right: '-10%',
          width: '600px', height: '600px', borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(255,204,0,0.12) 0%, transparent 60%)',
          animation: 'loginFloat1 18s ease-in-out infinite',
          filter: 'blur(30px)'
        }} />
        <div style={{
          position: 'absolute', bottom: '-20%', left: '-10%',
          width: '700px', height: '700px', borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(226,0,16,0.08) 0%, transparent 60%)',
          animation: 'loginFloat2 22s ease-in-out infinite',
          filter: 'blur(30px)'
        }} />
        <div style={{
          position: 'absolute', top: '30%', left: '20%',
          width: '500px', height: '500px', borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(37,99,235,0.08) 0%, transparent 60%)',
          animation: 'loginFloat3 25s ease-in-out infinite',
          filter: 'blur(30px)'
        }} />
        
        {/* Subtle dot grid overlay for light texture */}
        <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0.03 }}>
          <defs>
            <pattern id="login-dots" x="0" y="0" width="24" height="24" patternUnits="userSpaceOnUse">
              <circle cx="2" cy="2" r="1.2" fill="#0f172a" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#login-dots)" />
        </svg>
      </div>

      {/* Left panel - branding text (visible on desktop) */}
      <div className="login-left-panel" style={{
        flex: 1, display: 'flex', flexDirection: 'column',
        justifyContent: 'center', padding: '32px 8%',
        overflowY: 'auto', position: 'relative', zIndex: 1,
      }}>
        <div data-aos="fade-right">
          <img src={logo} alt="Logo" style={{ height: '130px', marginBottom: '12px', display: 'block' }} />
          <h1 style={{
            fontFamily: 'system-ui, -apple-system, sans-serif', fontSize: '2.1rem', fontWeight: 800,
            color: '#0f172a', lineHeight: 1.1, marginBottom: 8, letterSpacing: '-0.02em',
          }}>
            BUY BIG <span style={{ color: '#2563eb' }}>DATA</span>
          </h1>
          <h2 style={{
            fontFamily: 'system-ui, -apple-system, sans-serif', fontSize: '1rem', color: '#64748b', fontWeight: 600, marginBottom: 20, letterSpacing: '0.01em', textTransform: 'uppercase'
          }}>
            Fast data bundles for Ghanaians
          </h2>
          <p style={{ color: '#475569', fontSize: '0.95rem', lineHeight: 1.6, maxWidth: 450, marginBottom: 32 }}>
            Buy <strong>MTN</strong>, <strong>TELECEL</strong> and <strong>AIRTELTIGO</strong> data bundles instantly. No stress, no delays.
          </p>

          {/* Professional Features List */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <div style={{ padding: 10, background: 'rgba(255,204,0,0.15)', color: '#d97706', borderRadius: 10 }}>
                <ZapIcon />
              </div>
              <div>
                <strong style={{ color: '#0f172a', display: 'block', fontSize: '0.95rem', marginBottom: 2 }}>Instant Delivery</strong>
                <span style={{ color: '#64748b', fontSize: '0.85rem' }}>Data applied immediately after payment.</span>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <div style={{ padding: 10, background: 'rgba(34,197,94,0.15)', color: '#15803d', borderRadius: 10 }}>
                <ShieldIcon />
              </div>
              <div>
                <strong style={{ color: '#0f172a', display: 'block', fontSize: '0.95rem', marginBottom: 2 }}>Secure Payment</strong>
                <span style={{ color: '#64748b', fontSize: '0.85rem' }}>Bank-grade security on all transactions.</span>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <div style={{ padding: 10, background: 'rgba(59,130,246,0.15)', color: '#1d4ed8', borderRadius: 10 }}>
                <ClockIcon />
              </div>
              <div>
                <strong style={{ color: '#0f172a', display: 'block', fontSize: '0.95rem', marginBottom: 2 }}>Real-time Tracking</strong>
                <span style={{ color: '#64748b', fontSize: '0.85rem' }}>Monitor your orders as they process.</span>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <div style={{ padding: 10, background: 'rgba(226,0,16,0.1)', color: '#b91c1c', borderRadius: 10 }}>
                <SignalIcon />
              </div>
              <div>
                <strong style={{ color: '#0f172a', display: 'block', fontSize: '0.95rem', marginBottom: 2 }}>All Networks Supported</strong>
                <span style={{ color: '#64748b', fontSize: '0.85rem' }}>MTN, Telecel, and AirtelTigo available.</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right panel - Professional Auth Form */}
      <div className="login-right-panel">
        <div className="login-card">

          {/* Form Header */}
          <div style={{ textAlign: 'center', marginBottom: 24 }}>
            <img src={logo} alt="Logo" style={{ height: '120px', marginBottom: '16px', display: 'inline-block' }} />
            <h2 style={{
              fontFamily: 'system-ui, -apple-system, sans-serif', fontSize: 22, fontWeight: 700,
              color: '#0f172a', marginBottom: 6,
            }}>BUY BIG DATA</h2>
            <p style={{ fontSize: 14, color: '#64748b' }}>
              {step === 'phone' ? 'Enter your details to get started instantly' : `OTP sent securely to ${email}`}
            </p>
          </div>

          <div style={{ display: 'flex', gap: 6, marginBottom: 20 }}>
            {(['phone', 'otp'] as const).map((s) => (
              <div key={s} style={{
                flex: 1, height: 3, borderRadius: 99,
                background: (step === s || (s === 'phone' && step === 'otp'))
                  ? '#3b82f6'
                  : '#e2e8f0',
                transition: 'background 0.4s ease',
              }} />
            ))}
          </div>

          {step === 'phone' ? (
            <form onSubmit={handleSendOtp} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                <label style={{ fontSize: '0.8rem', color: '#475569', fontWeight: 600, paddingLeft: 2 }}>phone number</label>
                <input
                  className="login-input"
                  type="tel"
                  placeholder="Enter your Phone Number"
                  value={phone}
                  onChange={e => {
                    // Strip non-digits
                    let val = e.target.value.replace(/\D/g, '');
                    // Auto-prepend 0 if user starts with another digit
                    if (val.length > 0 && val[0] !== '0') val = '0' + val;
                    // Cap at 10 digits
                    if (val.length > 10) val = val.slice(0, 10);
                    setPhone(val);
                  }}
                  maxLength={10}
                  required
                  autoComplete="tel"
                  style={{
                    borderColor: phone.length > 0 && (phone[0] !== '0' || phone.length !== 10)
                      ? (phone.length === 10 ? '#ef4444' : undefined)
                      : undefined
                  }}
                />
                {/* {phone.length > 0 && phone.length < 10 && (
                  <span style={{ fontSize: '0.75rem', color: '#94a3b8', paddingLeft: 2 }}>
                    {10 - phone.length} more digit{10 - phone.length !== 1 ? 's' : ''} needed
                  </span>
                )} */}
                {phone.length === 10 && !/^0\d{9}$/.test(phone) && (
                  <span style={{ fontSize: '0.75rem', color: '#ef4444', paddingLeft: 2 }}>
                    ⚠ Must start with 0
                  </span>
                )}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                <label style={{ fontSize: '0.8rem', color: '#475569', fontWeight: 600, paddingLeft: 2 }}>email</label>
                <input
                  className="login-input"
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                />
              </div>

              <button className="login-btn" type="submit" disabled={busy} style={{ marginTop: 4 }}>
                {busy ? (
                  <>
                    <span style={{ width: 16, height: 16, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', borderRadius: '50%', display: 'inline-block', animation: 'spin 0.6s linear infinite' }} />
                    Sending OTP...
                  </>
                ) : 'Continue Securely →'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{
                background: '#eff6ff', border: '1px solid #bfdbfe',
                borderRadius: 10, padding: '14px',
                fontSize: 13, color: '#1e40af',
                display: 'flex', alignItems: 'center', gap: 12,
              }}>
                <span style={{ color: '#3b82f6' }}><ShieldIcon /></span>
                <span>Check <strong>{email}</strong> for your secure 6-digit OTP code</span>
              </div>

              <div>
                <input
                  ref={otpRef}
                  className="login-input"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  placeholder="000000"
                  value={otp}
                  onChange={e => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  maxLength={6}
                  required
                  style={{ textAlign: 'center', fontSize: 24, fontWeight: 700, letterSpacing: 10, padding: '16px' }}
                />
              </div>

              <button className="login-btn" type="submit" disabled={busy} style={{ marginTop: 8 }}>
                {busy ? (
                  <>
                    <span style={{ width: 16, height: 16, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', borderRadius: '50%', display: 'inline-block', animation: 'spin 0.6s linear infinite' }} />
                    Verifying...
                  </>
                ) : '✓ Verify & Access Dashboad'}
              </button>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 }}>
                <button
                  type="button"
                  onClick={() => { setStep('phone'); setOtp(''); }}
                  style={{ background: 'none', border: 'none', fontSize: 13, color: '#64748b', cursor: 'pointer', padding: 0 }}
                >
                  ← Go back
                </button>
                <button
                  type="button"
                  onClick={handleResend}
                  disabled={countdown > 0 || busy}
                  style={{
                    background: 'none', border: 'none', fontSize: 13,
                    color: countdown > 0 ? '#94a3b8' : '#2563eb',
                    cursor: countdown > 0 ? 'default' : 'pointer', padding: 0, fontWeight: 600,
                  }}
                >
                  {countdown > 0 ? `Resend code in ${countdown}s` : 'Resend OTP'}
                </button>
              </div>
            </form>
          )}

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 16, paddingTop: 16, borderTop: '1px solid #f1f5f9' }}>
            <span style={{ fontSize: 11, color: '#94a3b8' }}>Payments secured by</span>
            <strong style={{ fontSize: 12, color: '#475569' }}>Paystack</strong>
          </div>
        </div>
      </div>
    </div>
  );
}
