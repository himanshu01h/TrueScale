import React, { useEffect, useState } from 'react';
import { AuthLeftPanel } from '../components/AuthLeftPanel';
import { roleToDashboardView, useAuth } from '../context/AuthContext';
import type { PortalUser, UserRole } from '../types';

export function LoginPage() {
  const { user, navigate, setAuthSession, logoutToHome, apiFetch } = useAuth();
  const [selectedRole, setSelectedRole] = useState<UserRole>('lmo');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [loading, setLoading] = useState(false);

  // First-run Administrator setup state
  const [adminConfigured, setAdminConfigured] = useState(true);
  const [claimName, setClaimName] = useState('');
  const [claimEmail, setClaimEmail] = useState('');
  const [claimUsername, setClaimUsername] = useState('');
  const [claimPhone, setClaimPhone] = useState('');
  const [claimPassword, setClaimPassword] = useState('');

  useEffect(() => {
    fetch('/api/auth/bootstrap-status')
      .then((r) => r.json())
      .then((d) => {
        if (typeof d?.adminConfigured === 'boolean') {
          setAdminConfigured(d.adminConfigured);
        }
      })
      .catch(() => {});
  }, []);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfoMsg('');
    setLoading(true);
    try {
      const res = await apiFetch<{ token: string; user: PortalUser }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          identifier: identifier.trim(),
          password,
          role: selectedRole,
        }),
      });
      setAuthSession(res.token, res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setLoading(false);
    }
  };

  const handleClaimAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiFetch<{ token: string; user: PortalUser }>('/api/auth/bootstrap-admin', {
        method: 'POST',
        body: JSON.stringify({
          name: claimName.trim(),
          email: claimEmail.trim(),
          username: claimUsername.trim(),
          phone: claimPhone.trim(),
          password: claimPassword,
        }),
      });
      setAdminConfigured(true);
      setAuthSession(res.token, res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to initialize administrator.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="split-layout">
      <AuthLeftPanel speedLabel="Fastest" />

      <section className="right-panel">
        {/* Top-Right Government of India Emblem */}
        <div className="right-top-bar">
          <button
            type="button"
            onClick={() => navigate('home')}
            className="text-xs font-semibold text-[#1258d1] hover:underline bg-transparent border-0 cursor-pointer"
          >
            ← Back to Landing Page
          </button>

          <div className="gov-india-badge">
            <div className="gov-divider"></div>
            <div className="gov-emblem-block">
              <svg width="32" height="38" viewBox="0 0 48 58" fill="none" xmlns="http://www.w3.org/2000/svg">
                <g fill="#2b3445">
                  <path d="M24 3C21.5 3 19.8 5 19.8 7.5C19.8 9.2 20.6 10.6 21.8 11.4L20.5 19H27.5L26.2 11.4C27.4 10.6 28.2 9.2 28.2 7.5C28.2 5 26.5 3 24 3Z" />
                  <path d="M14 9.5C11.8 9.5 10.3 11.2 10.3 13.4C10.3 15 11.2 16.3 12.4 17L11.5 24H18.5L17.8 16.2C18.5 15.4 18.8 14.4 18.8 13.4C18.8 11.2 16.3 9.5 14 9.5Z" />
                  <path d="M34 9.5C31.7 9.5 29.2 11.2 29.2 13.4C29.2 14.4 29.5 15.4 30.2 16.2L29.5 24H36.5L35.6 17C36.8 16.3 37.7 15 37.7 13.4C37.7 11.2 36.2 9.5 34 9.5Z" />
                  <rect x="11" y="25.5" width="26" height="4.5" rx="1.5" />
                  <rect x="9" y="31.5" width="30" height="7" rx="2" />
                  <circle cx="24" cy="35" r="2.6" fill="#ffffff" />
                  <circle cx="24" cy="35" r="1.3" fill="#2b3445" />
                  <path d="M12 40.5H36L38 45H10L12 40.5Z" />
                </g>
              </svg>
              <span>Government of India</span>
            </div>
          </div>
        </div>

        {/* Main Login Card */}
        <div className="login-card">
          {user ? (
            <div className="space-y-4">
              <div className="login-header">
                <h2>Active Role Session</h2>
                <p>
                  You are currently signed in as <strong>{user.name}</strong> ({user.role.toUpperCase()}).
                </p>
              </div>
              <div className="rounded-xl bg-[#eef4fd] border border-[#c9dcf9] p-4 text-sm text-[#071b4e]">
                To sign in as a different role or account, you must first logout from your current session and return to the landing page.
              </div>
              <div className="flex flex-col gap-3 pt-2">
                <button
                  type="button"
                  className="btn-signin"
                  onClick={() => void logoutToHome()}
                >
                  Logout &amp; Return to Landing Page
                </button>
                <button
                  type="button"
                  onClick={() => navigate(roleToDashboardView(user.role))}
                  className="w-full h-11 rounded-full border border-[#1660db] text-[#1660db] font-semibold text-sm bg-white hover:bg-[#f0f6ff] cursor-pointer"
                >
                  Continue to {user.role.toUpperCase()} Dashboard
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="login-header">
                <h2>Welcome Back!</h2>
                <p>Sign in to continue to Legal Metrology Portal</p>
              </div>

              {/* Role Selector Container */}
              <div className="role-selector-box">
                <div className="role-selector-title">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="#1258d1">
                    <path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z" />
                  </svg>
                  Select Your Role
                </div>

                <div className="role-grid">
                  {/* Role 1: Legal Metrology Officer (LMO) */}
                  <div
                    className={`role-card ${selectedRole === 'lmo' ? 'selected' : ''}`}
                    onClick={() => {
                      setSelectedRole('lmo');
                      setError('');
                    }}
                  >
                    <span className="role-check">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    </span>
                    <div className="role-icon">
                      <svg width="32" height="32" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M12 2L4 5.5v2c0 .6.4 1 1 1h14c.6 0 1-.4 1-1v-2L12 2zm0 3.2c.6 0 1 .4 1 1s-.4 1-1 1-1-.4-1-1 .4-1 1-1z" />
                        <path d="M8 9.5v2.2c0 2.2 1.8 4 4 4s4-1.8 4-4V9.5H8z" />
                        <path d="M4.5 20.5c.4-2.5 3.6-3.8 7.5-3.8s7.1 1.3 7.5 3.8c.1.5-.3 1-.9 1H5.4c-.6 0-1-.5-.9-1z" />
                      </svg>
                    </div>
                    <div className="role-label">
                      Legal Metrology
                      <br />
                      Officer
                      <br />
                      (LMO)
                    </div>
                  </div>

                  {/* Role 2: Government Approved Test Centre (GATC) */}
                  <div
                    className={`role-card ${selectedRole === 'gatc' ? 'selected' : ''}`}
                    onClick={() => {
                      setSelectedRole('gatc');
                      setError('');
                    }}
                  >
                    <span className="role-check">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    </span>
                    <div className="role-icon">
                      <svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M12 2L2 7v2h20V7L12 2zm-7 9v7H3v2h18v-2h-2v-7h-3v7h-2.5v-7h-3v7H8v-7H5z" />
                      </svg>
                    </div>
                    <div className="role-label">
                      Government Approved
                      <br />
                      Test Centre
                      <br />
                      (GATC)
                    </div>
                  </div>

                  {/* Role 3: Administrator */}
                  <div
                    className={`role-card ${selectedRole === 'admin' ? 'selected' : ''}`}
                    onClick={() => {
                      setSelectedRole('admin');
                      setError('');
                    }}
                  >
                    <span className="role-check">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    </span>
                    <div className="role-icon">
                      <svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.488.488 0 0 0-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54a.484.484 0 0 0-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z" />
                      </svg>
                    </div>
                    <div className="role-label">Administrator</div>
                  </div>

                  {/* Role 4: User */}
                  <div
                    className={`role-card ${selectedRole === 'user' ? 'selected' : ''}`}
                    onClick={() => {
                      setSelectedRole('user');
                      setError('');
                    }}
                  >
                    <span className="role-check">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    </span>
                    <div className="role-icon">
                      <svg width="32" height="32" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4zm6.5-2c1.38 0 2.5-1.12 2.5-2.5S19.88 7 18.5 7c-.35 0-.68.08-.98.21.62.78.98 1.75.98 2.79 0 .74-.19 1.44-.52 2.05.17-.03.34-.05.52-.05zm1.5 2.5c-.46 0-.96.05-1.47.14.92.75 1.47 1.71 1.47 2.86V20h3v-2c0-1.92-1.58-3.5-3-3.5zM5.5 12c.18 0 .35.02.52.05-.33-.61-.52-1.31-.52-2.05 0-1.04.36-2.01.98-2.79-.3-.13-.63-.21-.98-.21C4.12 7 3 8.12 3 9.5S4.12 12 5.5 12zm-1.5 2.5C2.58 14.5 1 16.08 1 18v2h3v-2.5c0-1.15.55-2.11 1.47-2.86-.51-.09-1.01-.14-1.47-.14z" />
                      </svg>
                    </div>
                    <div className="role-label">User</div>
                  </div>
                </div>
              </div>

              {error && (
                <div className="mb-3 rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-semibold text-red-700">
                  {error}
                </div>
              )}

              {infoMsg && (
                <div className="mb-3 rounded-xl bg-blue-50 border border-blue-200 px-3.5 py-2.5 text-xs font-semibold text-blue-800">
                  {infoMsg}
                </div>
              )}

              {/* First-Run Administrator Claim when no Admin exists */}
              {selectedRole === 'admin' && !adminConfigured ? (
                <form onSubmit={handleClaimAdmin} className="space-y-3">
                  <div className="rounded-xl bg-[#eef4fd] border border-[#c8dcfb] px-3.5 py-2.5 text-xs font-semibold text-[#071b4e]">
                    First-Run Administrator Setup: No administrator account has been claimed yet. Configure the primary Administrator credentials below.
                  </div>
                  <div className="input-group">
                    <span className="input-icon-badge">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
                      </svg>
                    </span>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="Administrator Full Name"
                      value={claimName}
                      onChange={(e) => setClaimName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="input-group">
                    <span className="input-icon-badge">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                        <rect x="2" y="4" width="20" height="16" rx="2" />
                        <polyline points="22,6 12,13 2,6" />
                      </svg>
                    </span>
                    <input
                      type="email"
                      className="form-input"
                      placeholder="Administrator Email ID"
                      value={claimEmail}
                      onChange={(e) => setClaimEmail(e.target.value)}
                      required
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      className="form-input"
                      style={{ paddingLeft: '18px', paddingRight: '14px' }}
                      placeholder="Username"
                      value={claimUsername}
                      onChange={(e) => setClaimUsername(e.target.value)}
                      required
                    />
                    <input
                      type="tel"
                      className="form-input"
                      style={{ paddingLeft: '18px', paddingRight: '14px' }}
                      placeholder="Phone No."
                      value={claimPhone}
                      onChange={(e) => setClaimPhone(e.target.value)}
                      required
                    />
                  </div>
                  <div className="input-group">
                    <span className="input-icon-badge">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z" />
                      </svg>
                    </span>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      className="form-input"
                      placeholder="Set Admin Password (min 8 chars)"
                      value={claimPassword}
                      onChange={(e) => setClaimPassword(e.target.value)}
                      required
                      minLength={8}
                    />
                    <button
                      type="button"
                      className="toggle-password"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label="Toggle password visibility"
                    >
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1">
                        {showPassword ? (
                          <>
                            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                            <circle cx="12" cy="12" r="3" />
                          </>
                        ) : (
                          <>
                            <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                            <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                            <line x1="1" y1="1" x2="23" y2="23" />
                          </>
                        )}
                      </svg>
                    </button>
                  </div>
                  <button type="submit" className="btn-signin" disabled={loading}>
                    {loading ? 'Initializing...' : 'Claim Administrator Account'}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleLoginSubmit}>
                  <div className="input-group">
                    <span className="input-icon-badge">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="2" y="4" width="20" height="16" rx="2" />
                        <polyline points="22,6 12,13 2,6" />
                      </svg>
                    </span>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="Enter Email ID / Username"
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      required
                    />
                  </div>

                  <div className="input-group">
                    <span className="input-icon-badge">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z" />
                      </svg>
                    </span>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      className="form-input"
                      placeholder="Enter Password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                    <button
                      type="button"
                      className="toggle-password"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label="Toggle password visibility"
                    >
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                        {showPassword ? (
                          <>
                            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                            <circle cx="12" cy="12" r="3" />
                          </>
                        ) : (
                          <>
                            <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                            <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                            <line x1="1" y1="1" x2="23" y2="23" />
                          </>
                        )}
                      </svg>
                    </button>
                  </div>

                  <div className="form-options">
                    <label className="remember-label">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                      />
                      Remember Me
                    </label>
                    <button
                      type="button"
                      className="forgot-link"
                      onClick={() =>
                        setInfoMsg(
                          'Contact your State Legal Metrology Administrator for officer credential resets.'
                        )
                      }
                    >
                      Forgot Password?
                    </button>
                  </div>

                  <button type="submit" className="btn-signin" disabled={loading}>
                    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
                      <polyline points="10 17 15 12 10 7" />
                      <line x1="15" y1="12" x2="3" y2="12" />
                    </svg>
                    {loading ? 'Signing In...' : 'Sign In'}
                  </button>

                  <div className="or-divider">or</div>

                  <div className="mt-4 flex flex-wrap items-center justify-center gap-4 text-xs font-semibold text-[#1b2f59]">
                    <button
                      type="button"
                      onClick={() => navigate('signup')}
                      className="text-[#1258d1] hover:underline bg-transparent border-0 cursor-pointer"
                    >
                      New User? Sign Up
                    </button>
                    <span className="text-[#9eb1d4]">|</span>
                    <button
                      type="button"
                      onClick={() => navigate('stakeholder-register')}
                      className="text-[#1258d1] hover:underline bg-transparent border-0 cursor-pointer"
                    >
                      Register LMO / GATC Officer
                    </button>
                  </div>
                </form>
              )}
            </>
          )}
        </div>

        {/* Bottom Copyright & Legal Links */}
        <footer className="right-footer">
          <span>
            © 2025 <strong>Legal Metrology Portal.</strong> All Rights Reserved.
          </span>
          <span className="footer-sep">|</span>
          <button type="button" onClick={() => navigate('about')}>
            Privacy Policy
          </button>
          <span className="footer-sep">|</span>
          <button type="button" onClick={() => navigate('docs')}>
            Terms of Use
          </button>
          <span className="footer-sep">|</span>
          <button type="button" onClick={() => navigate('docs')}>
            Help
          </button>
        </footer>
      </section>
    </div>
  );
}
