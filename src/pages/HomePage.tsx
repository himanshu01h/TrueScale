import { PortalNavbar } from '../components/PortalNavbar';
import { useAuth, roleToDashboardView } from '../context/AuthContext';

export function HomePage() {
  const { user, navigate } = useAuth();

  const handleApplyClick = () => {
    if (user) {
      navigate(roleToDashboardView(user.role));
    } else {
      navigate('login');
    }
  };

  return (
    <div className="lm-home-page">
      <PortalNavbar activeNav="home" />

      {/* ================= HERO SECTION ================= */}
      <section className="hero-wrapper">
        <div className="hero-bg-shapes">
          <div className="ribbon-1"></div>
          <div className="ribbon-2"></div>
        </div>

        <div className="hero-container">
          {/* Left Column */}
          <div className="hero-left">
            <div className="trust-pill">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="#1454b8">
                <path d="M12 2L4 5v6.09c0 5.05 3.41 9.76 8 10.91 4.59-1.15 8-5.86 8-10.91V5l-8-3zm-1.06 13.54L7.4 12l1.41-1.41 2.12 2.12 4.24-4.24 1.41 1.41-5.64 5.66z" />
              </svg>
              Trusted • Transparent • Compliant
            </div>

            <h2 className="hero-heading">
              Legal Metrology
              <br />
              at{' '}
              <span className="highlight">
                Your Fingertips
                <svg
                  className="underline-swoosh"
                  viewBox="0 0 280 14"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M3 10.5C75 3.5 190 2.5 277 7.5"
                    stroke="#F5B427"
                    strokeWidth="5"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </h2>

            <p className="hero-subtitle">
              An integrated platform for online verification, digital certification and lifecycle management of weighing and measuring instruments.
            </p>

            <div className="hero-cta-group">
              <button
                type="button"
                className="btn-primary-hero"
                onClick={handleApplyClick}
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <line x1="5" y1="12" x2="19" y2="12" />
                  <polyline points="12 5 19 12 12 19" />
                </svg>
                Apply for Verification
              </button>
              <button
                type="button"
                className="btn-secondary-hero"
                onClick={() => navigate('track')}
              >
                <svg
                  width="17"
                  height="17"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#1454b8"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                Track Your Application
              </button>
            </div>
          </div>

          {/* Right Column: Rich Composite Illustration */}
          <div className="hero-right">
            <div className="scene-backdrop">
              <svg className="watermark-scale" width="120" height="120" viewBox="0 0 120 120" fill="none">
                <path
                  d="M60 16V102M34 102H86M22 38H98M22 38L10 66H34L22 38ZM98 38L86 66H110L98 38Z"
                  stroke="#6c94d4"
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>

              <svg
                className="parliament-graphic"
                viewBox="0 0 420 220"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <line x1="210" y1="8" x2="210" y2="58" stroke="#6f84a6" strokeWidth="2.5" />
                <rect x="211" y="10" width="28" height="6" fill="#f28c38" />
                <rect x="211" y="16" width="28" height="6" fill="#ffffff" />
                <rect x="211" y="22" width="28" height="6" fill="#2e9e5b" />
                <circle cx="225" cy="19" r="2.2" stroke="#1b4fa8" strokeWidth="0.9" />
                <path d="M168 85C168 61 186 48 210 48C234 48 252 61 252 85H168Z" fill="#b8c9e3" />
                <rect x="160" y="85" width="100" height="14" rx="2" fill="#9fb5d6" />
                <path d="M55 112C115 92 305 92 365 112L385 180H35L55 112Z" fill="#cfdcf0" />
                <path d="M65 122C120 105 300 105 355 122" stroke="#8ea7cf" strokeWidth="4" />
                <g fill="#8da6ce">
                  <rect x="76" y="124" width="7" height="48" />
                  <rect x="96" y="121" width="7" height="51" />
                  <rect x="116" y="118" width="7" height="54" />
                  <rect x="136" y="116" width="7" height="56" />
                  <rect x="156" y="114" width="7" height="58" />
                  <rect x="176" y="113" width="7" height="59" />
                  <rect x="196" y="112" width="7" height="60" />
                  <rect x="216" y="112" width="7" height="60" />
                  <rect x="236" y="113" width="7" height="59" />
                  <rect x="256" y="114" width="7" height="58" />
                  <rect x="276" y="116" width="7" height="56" />
                  <rect x="296" y="118" width="7" height="54" />
                  <rect x="316" y="121" width="7" height="51" />
                  <rect x="336" y="124" width="7" height="48" />
                </g>
              </svg>

              <svg
                className="officer-graphic"
                viewBox="0 0 170 250"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M66 42C66 24 81 12 99 12C117 12 131 24 131 42H66Z"
                  fill="#f7f9fc"
                  stroke="#cbd5e6"
                  strokeWidth="2"
                />
                <path d="M56 42H136C136 46 131 48 124 48H62C58 48 56 45 56 42Z" fill="#e2e8f2" />
                <path d="M74 48H120V68C120 81 110 90 97 90C84 90 74 81 74 68V48Z" fill="#d9a78b" />
                <path d="M52 104C58 92 74 88 98 88C122 88 138 92 144 104L154 215H44L52 104Z" fill="#2d4875" />
                <path d="M64 92H84L88 212H54L64 92Z" fill="#9cd343" />
                <path d="M112 92H132L142 212H108L112 92Z" fill="#9cd343" />
                <rect x="58" y="148" width="28" height="10" fill="#e9f2f7" />
                <rect x="110" y="148" width="28" height="10" fill="#e9f2f7" />
                <rect x="56" y="176" width="31" height="10" fill="#e9f2f7" />
                <rect x="109" y="176" width="31" height="10" fill="#e9f2f7" />
                <rect x="26" y="128" width="46" height="32" rx="4" transform="rotate(-12 26 128)" fill="#1f293d" />
                <rect x="30" y="131" width="38" height="25" rx="2" transform="rotate(-12 30 131)" fill="#498bf5" />
              </svg>
            </div>

            <div className="foreground-cluster">
              <svg
                className="calibration-weight"
                viewBox="0 0 80 140"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <defs>
                  <linearGradient id="metalGrad" x1="0" y1="0" x2="80" y2="0" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#8b95a5" />
                    <stop offset="28%" stopColor="#f2f5f9" />
                    <stop offset="55%" stopColor="#b4becd" />
                    <stop offset="85%" stopColor="#758091" />
                    <stop offset="100%" stopColor="#aeb8c7" />
                  </linearGradient>
                </defs>
                <ellipse cx="40" cy="14" rx="20" ry="6" fill="#dce2ec" />
                <rect x="20" y="14" width="40" height="14" fill="url(#metalGrad)" />
                <ellipse cx="40" cy="28" rx="20" ry="5" fill="#7c8798" />
                <rect x="27" y="28" width="26" height="12" fill="url(#metalGrad)" />
                <ellipse cx="40" cy="42" rx="32" ry="7" fill="#eef2f7" />
                <rect x="8" y="42" width="64" height="84" fill="url(#metalGrad)" />
                <ellipse cx="40" cy="126" rx="32" ry="8" fill="#778294" />
              </svg>

              <div className="digital-scale">
                <div className="scale-platter"></div>
                <div className="scale-neck"></div>
                <div className="scale-body">
                  <div className="scale-screen-bezel">
                    <div className="scale-lcd">
                      <span className="lcd-digits">0.000</span>
                      <span className="lcd-unit">kg</span>
                    </div>
                  </div>
                  <div className="scale-keypad">
                    <span className="scale-key"></span>
                    <span className="scale-key"></span>
                    <span className="scale-key"></span>
                    <span className="scale-key"></span>
                    <span className="scale-key red"></span>
                  </div>
                </div>
                <div className="scale-feet">
                  <div className="scale-foot"></div>
                  <div className="scale-foot"></div>
                </div>
              </div>

              <div
                className="certificate-card"
                style={{ cursor: 'pointer' }}
                onClick={() => navigate('verify')}
                title="Verify Digital Certificate"
              >
                <svg width="22" height="26" viewBox="0 0 48 58" fill="none" style={{ margin: '0 auto' }}>
                  <g fill="#2b364a">
                    <path d="M24 3C21.5 3 19.8 5 19.8 7.5C19.8 9.2 20.6 10.6 21.8 11.4L20.5 19H27.5L26.2 11.4C27.4 10.6 28.2 9.2 28.2 7.5C28.2 5 26.5 3 24 3Z" />
                    <path d="M14 9.5C11.8 9.5 10.3 11.2 10.3 13.4C10.3 15 11.2 16.3 12.4 17L11.5 24H18.5L17.8 16.2C18.5 15.4 18.8 14.4 18.8 13.4C18.8 11.2 16.3 9.5 14 9.5Z" />
                    <path d="M34 9.5C31.7 9.5 29.2 11.2 29.2 13.4C29.2 14.4 29.5 15.4 30.2 16.2L29.5 24H36.5L35.6 17C36.8 16.3 37.7 15 37.7 13.4C37.7 11.2 36.2 9.5 34 9.5Z" />
                    <rect x="11" y="25.5" width="26" height="4.5" rx="1.5" />
                    <rect x="9" y="31.5" width="30" height="7" rx="2" />
                    <path d="M12 40.5H36L38 45H10L12 40.5Z" />
                  </g>
                </svg>
                <div className="cert-gov">Government of India</div>
                <div className="cert-title">
                  Digital Verification
                  <br />
                  Certificate
                </div>
                <div className="cert-verified-pill">
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="#1aa059">
                    <circle cx="12" cy="12" r="10" />
                    <path d="M8 12.5l2.5 2.5L16 9.5" stroke="#fff" strokeWidth="2.5" fill="none" strokeLinecap="round" />
                  </svg>
                  Verified &amp; Authentic
                </div>
                <div className="cert-qr">
                  <svg viewBox="0 0 36 36" width="100%" height="100%" fill="#111827">
                    <path d="M2 2h10v10H2V2zm2 2v6h6V4H4zm2 2h2v2H6V6zm18-4h10v10H24V2zm2 2v6h6V4h-6zm2 2h2v2h-2V6zM2 24h10v10H2V24zm2 2v6h6v-6H4zm2 2h2v2H6v-2z" />
                    <path d="M15 2h3v3h-3V2zm3 3h3v3h-3V5zm-3 4h3v3h-3V9zm4 3h3v3h-3v-3zM2 15h3v3H2v-3zm4 2h4v3H6v-3zm6-2h3v4h-3v-4zm4 4h4v3h-4v-3zm5-3h3v4h-3v-4zm5 0h4v3h-4v-3zm4 4h4v4h-4v-4zm-9 4h4v3h-4v-3zm-5 2h3v4h-3v-4zm4 4h5v4h-5v-4zm7-2h3v6h-3v-6zm4 2h3v4h-3v-4z" />
                  </svg>
                </div>
                <div className="cert-scan-text">Scan to Verify</div>
              </div>

              <div className="mobile-device">
                <div className="mobile-screen">
                  <div className="mobile-statusbar">
                    <span>9:41</span>
                    <span>5G • 100%</span>
                  </div>
                  <div className="mobile-body">
                    <div className="mobile-check-circle">
                      <svg
                        width="24"
                        height="24"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="#ffffff"
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    </div>
                    <div className="mobile-status-text">
                      Verification
                      <br />
                      Successful
                    </div>
                    <div className="mobile-bars">
                      <span></span>
                      <span></span>
                      <span></span>
                      <span></span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= 6-ITEM WORKFLOW FEATURE STRIP ================= */}
      <section className="features-section">
        <div className="features-card">
          <div className="feature-item" onClick={() => navigate(user ? roleToDashboardView(user.role) : 'signup')}>
            <div className="feature-icon-circle">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="8" y1="13" x2="14" y2="13" />
                <line x1="8" y1="17" x2="12" y2="17" />
                <circle cx="17.5" cy="17.5" r="3.5" fill="#1454b8" stroke="#ffffff" strokeWidth="1.5" />
              </svg>
            </div>
            <h3>
              Online
              <br />
              Registration
            </h3>
          </div>

          <div className="feature-item" onClick={handleApplyClick}>
            <div className="feature-icon-circle">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                <line x1="16" y1="2" x2="16" y2="6" />
                <line x1="8" y1="2" x2="8" y2="6" />
                <line x1="3" y1="10" x2="21" y2="10" />
                <rect x="7" y="14" width="3" height="3" fill="currentColor" stroke="none" />
                <rect x="14" y="14" width="3" height="3" fill="currentColor" stroke="none" />
              </svg>
            </div>
            <h3>
              Schedule
              <br />
              Verification
            </h3>
          </div>

          <div className="feature-item" onClick={() => navigate('verify')}>
            <div className="feature-icon-circle">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="8" r="6" />
                <path d="M15.477 12.89L17 22l-5-3-5 3 1.523-9.11" />
              </svg>
            </div>
            <h3>
              Get Digital
              <br />
              Certificates
            </h3>
          </div>

          <div className="feature-item" onClick={handleApplyClick}>
            <div className="feature-icon-circle">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 22c1.1 0 2-.9 2-2h-4a2 2 0 0 0 2 2zm6-6v-5c0-3.07-1.64-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.63 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z" />
              </svg>
            </div>
            <h3>
              Automated
              <br />
              Alerts &amp; Reminders
            </h3>
          </div>

          <div className="feature-item" onClick={handleApplyClick}>
            <div className="feature-icon-circle">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
                <rect x="4" y="13" width="3.5" height="7" rx="1" />
                <rect x="10.25" y="9" width="3.5" height="11" rx="1" />
                <rect x="16.5" y="5" width="3.5" height="15" rx="1" />
              </svg>
            </div>
            <h3>
              Monitor
              <br />
              Status via Dashboard
            </h3>
          </div>

          <div className="feature-item" onClick={() => navigate('login')}>
            <div className="feature-icon-circle">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
                <rect x="6" y="2" width="12" height="20" rx="2.5" />
                <line x1="12" y1="18" x2="12.01" y2="18" strokeWidth="2.6" />
              </svg>
            </div>
            <h3>
              Mobile Support
              <br />
              for Field Officers
            </h3>
          </div>
        </div>
      </section>

      {/* ================= BOTTOM 4-PILLAR TRUST BAR ================= */}
      <section className="pillars-section">
        <div className="pillars-bar">
          <div className="pillar-item">
            <div className="pillar-icon">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="#16376b">
                <path d="M12 2L4 5v6.09c0 5.05 3.41 9.76 8 10.91 4.59-1.15 8-5.86 8-10.91V5l-8-3zm-1.1 13.4L7.5 12l1.4-1.4 2 2 4.2-4.2 1.4 1.4-5.6 5.6z" />
              </svg>
            </div>
            <p>
              Ensure Accurate
              <br />
              Measurements
            </p>
          </div>

          <div className="pillar-item">
            <div className="pillar-icon">
              <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#16376b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M11 17a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1v-2a1 1 0 0 1 1-1h2z" />
                <path
                  d="M20.42 4.58a5.4 5.4 0 0 0-7.65 0l-.77.78-.77-.78a5.4 5.4 0 0 0-7.65 0C1.46 6.7 1.33 10.28 4 13l8 8 8-8c2.67-2.72 2.54-6.3.42-8.42z"
                  fill="#16376b"
                  fillOpacity="0.15"
                />
                <path d="M3 11l5-5 4 4 4-4 5 5" />
                <path d="M8 14l4 4 4-4" />
              </svg>
            </div>
            <p>
              Build Trust in Trade
              <br />
              and Transactions
            </p>
          </div>

          <div className="pillar-item">
            <div className="pillar-icon">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="#16376b">
                <path d="M12 2L2 7v2h20V7L12 2zm-7 9v7H3v2h18v-2h-2v-7h-3v7h-2.5v-7h-3v7H8v-7H5z" />
              </svg>
            </div>
            <p>
              Support Regulatory
              <br />
              Compliance
            </p>
          </div>

          <div className="pillar-item">
            <div className="pillar-icon">
              <svg width="34" height="36" viewBox="0 0 64 72" fill="#16376b">
                <path d="M25 4L31 7L30 14L36 18L44 21L53 19L58 23L54 29L48 28L44 33L42 41L36 47L32 57L28 67L24 63L21 53L17 44L11 39L7 33L13 28L18 23L19 15L23 10L25 4Z" />
              </svg>
            </div>
            <p>
              A Smarter, More Transparent
              <br />
              Legal Metrology Ecosystem
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
