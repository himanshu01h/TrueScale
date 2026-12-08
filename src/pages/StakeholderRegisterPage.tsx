import React, { useState } from 'react';
import { AuthLeftPanel } from '../components/AuthLeftPanel';
import { useAuth } from '../context/AuthContext';

export function StakeholderRegisterPage() {
  const { user, navigate, logoutToHome, apiFetch } = useAuth();
  const [role, setRole] = useState<'lmo' | 'gatc'>('lmo');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [phone, setPhone] = useState('');
  const [organization, setOrganization] = useState('');
  const [badgeId, setBadgeId] = useState('');
  const [jurisdiction, setJurisdiction] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setLoading(true);
    try {
      const res = await apiFetch<{ message: string }>('/api/auth/register-stakeholder', {
        method: 'POST',
        body: JSON.stringify({
          role,
          name: name.trim(),
          email: email.trim(),
          username: username.trim(),
          phone: phone.trim(),
          organization: organization.trim(),
          license_or_badge_id: badgeId.trim(),
          jurisdiction: jurisdiction.trim(),
          password,
        }),
      });
      setSuccessMsg(res.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="split-layout">
      <AuthLeftPanel speedLabel="Faster" />

      <section className="right-panel">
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

        <div className="signup-card">
          {user ? (
            <div className="space-y-4">
              <div className="signup-header">
                <h2>Active Session Detected</h2>
                <p>Logout from your current role before registering a new stakeholder account.</p>
              </div>
              <button type="button" className="btn-signup" onClick={() => void logoutToHome()}>
                Logout &amp; Return to Landing Page
              </button>
            </div>
          ) : (
            <>
              <div className="signup-header">
                <h2>Stakeholder Onboarding</h2>
                <p>Online registration for State LMOs &amp; Accredited GATCs</p>
              </div>

              <div className="role-selector-box">
                <div className="role-selector-title">Select Authority Role</div>
                <div className="grid grid-cols-2 gap-3">
                  <div
                    className={`role-card ${role === 'lmo' ? 'selected' : ''}`}
                    onClick={() => setRole('lmo')}
                  >
                    <span className="role-check">✓</span>
                    <div className="role-label">State Legal Metrology Officer (LMO)</div>
                  </div>
                  <div
                    className={`role-card ${role === 'gatc' ? 'selected' : ''}`}
                    onClick={() => setRole('gatc')}
                  >
                    <span className="role-check">✓</span>
                    <div className="role-label">Government Approved Test Centre (GATC)</div>
                  </div>
                </div>
              </div>

              {error && (
                <div className="mb-3 rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-semibold text-red-700">
                  {error}
                </div>
              )}

              {successMsg ? (
                <div className="space-y-4">
                  <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-sm font-medium text-emerald-900">
                    {successMsg}
                  </div>
                  <button type="button" className="btn-signup" onClick={() => navigate('login')}>
                    Go to Sign In
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-2.5">
                  <div className="grid grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      className="form-input"
                      style={{ paddingLeft: '18px', paddingRight: '14px' }}
                      placeholder={role === 'lmo' ? 'Officer Full Name' : 'Lead Officer Name'}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                    />
                    <input
                      type="tel"
                      className="form-input"
                      style={{ paddingLeft: '18px', paddingRight: '14px' }}
                      placeholder="Official Phone No."
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      required
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <input
                      type="email"
                      className="form-input"
                      style={{ paddingLeft: '18px', paddingRight: '14px' }}
                      placeholder="Official Email ID"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                    <input
                      type="text"
                      className="form-input"
                      style={{ paddingLeft: '18px', paddingRight: '14px' }}
                      placeholder="Username"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      required
                    />
                  </div>
                  <input
                    type="text"
                    className="form-input"
                    style={{ paddingLeft: '18px', paddingRight: '14px' }}
                    placeholder={role === 'lmo' ? 'State Department / Zone Office' : 'Accredited Lab / Centre Name'}
                    value={organization}
                    onChange={(e) => setOrganization(e.target.value)}
                    required
                  />
                  <div className="grid grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      className="form-input"
                      style={{ paddingLeft: '18px', paddingRight: '14px' }}
                      placeholder={role === 'lmo' ? 'Officer Badge / Emp ID' : 'GATC Accreditation No.'}
                      value={badgeId}
                      onChange={(e) => setBadgeId(e.target.value)}
                      required
                    />
                    <input
                      type="text"
                      className="form-input"
                      style={{ paddingLeft: '18px', paddingRight: '14px' }}
                      placeholder="District / Jurisdiction"
                      value={jurisdiction}
                      onChange={(e) => setJurisdiction(e.target.value)}
                      required
                    />
                  </div>
                  <input
                    type="password"
                    className="form-input"
                    style={{ paddingLeft: '18px', paddingRight: '14px' }}
                    placeholder="Password (min 8 characters)"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={8}
                  />
                  <button type="submit" className="btn-signup" disabled={loading}>
                    {loading ? 'Submitting Registration...' : `Submit ${role.toUpperCase()} Registration`}
                  </button>
                </form>
              )}

              <div className="mt-4 text-center text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => navigate('login')}
                  className="text-[#1258d1] hover:underline bg-transparent border-0 cursor-pointer"
                >
                  Back to Role Sign In
                </button>
              </div>
            </>
          )}
        </div>

        <footer className="right-footer">
          <span>
            © 2025 <strong>Legal Metrology Portal.</strong> All Rights Reserved.
          </span>
        </footer>
      </section>
    </div>
  );
}
