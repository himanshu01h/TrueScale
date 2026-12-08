import { PortalNavbar } from '../components/PortalNavbar';

export function AboutPage() {
  return (
    <div className="lm-about-page">
      <PortalNavbar activeNav="about" />

      <main className="page-container">
        {/* Top Hero Intro */}
        <section className="about-hero">
          <div className="about-pill">
            <span className="about-pill-icon">i</span>
            About Us
          </div>

          <h2 className="hero-title">
            Ensuring Fairness,
            <br />
            Transparency and{' '}
            <span className="highlight">
              Trust
              <svg
                className="trust-underline"
                viewBox="0 0 150 14"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <defs>
                  <linearGradient id="trustGrad" x1="0" y1="0" x2="150" y2="0" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#f3b329" />
                    <stop offset="55%" stopColor="#f6c244" />
                    <stop offset="100%" stopColor="#a8c96b" />
                  </linearGradient>
                </defs>
                <path
                  d="M3 10C48 5.5 102 5.5 147 9.5"
                  stroke="url(#trustGrad)"
                  strokeWidth="4.5"
                  strokeLinecap="round"
                />
              </svg>
            </span>
          </h2>

          <p className="hero-description">
            The Legal Metrology Verification &amp; Certification Portal is an initiative to digitize and streamline the verification process of weighing and measuring instruments under the Legal Metrology Act, 2009, and Rules, 2011.
          </p>
        </section>

        {/* Mission, Vision & Values Cards */}
        <section className="mvv-grid">
          <article className="mvv-card">
            <div className="mvv-icon-circle">
              <svg
                width="36"
                height="36"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="11" cy="13" r="8" />
                <circle cx="11" cy="13" r="4" />
                <circle cx="11" cy="13" r="1" fill="currentColor" />
                <line x1="11" y1="13" x2="19" y2="5" />
                <polyline points="16 5 19 5 19 8" />
              </svg>
            </div>
            <div className="mvv-content">
              <h3>Our Mission</h3>
              <div className="mvv-body-wrap">
                <span className="mvv-accent-bar"></span>
                <p>
                  To provide a seamless, transparent and technology-driven platform for verification and certification of weighing and measuring instruments across India.
                </p>
              </div>
            </div>
          </article>

          <article className="mvv-card">
            <div className="mvv-icon-circle">
              <svg
                width="38"
                height="38"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M2 12s3.8-6.5 10-6.5S22 12 22 12s-3.8 6.5-10 6.5S2 12 2 12z" />
                <circle cx="12" cy="12" r="3.5" />
                <circle cx="12" cy="12" r="1.3" fill="currentColor" />
              </svg>
            </div>
            <div className="mvv-content">
              <h3>Our Vision</h3>
              <div className="mvv-body-wrap">
                <span className="mvv-accent-bar"></span>
                <p>
                  A digitally empowered Legal Metrology ecosystem that upholds accuracy, ensures consumer protection and promotes fair trade.
                </p>
              </div>
            </div>
          </article>

          <article className="mvv-card">
            <div className="mvv-icon-circle">
              <svg width="38" height="38" viewBox="0 0 24 24" fill="currentColor">
                <path
                  d="M16.5 6.5c-1.1 0-2.1.4-2.8 1.2L12 9.4l-1.7-1.7C9.6 6.9 8.6 6.5 7.5 6.5 5.6 6.5 4 8.1 4 10c0 1.1.5 2.1 1.3 2.8l6.1 5.9c.3.3.9.3 1.2 0l6.1-5.9c.8-.7 1.3-1.7 1.3-2.8 0-1.9-1.6-3.5-3.5-3.5z"
                  opacity="0.2"
                />
                <path d="M21.4 10.6l-3.9-3.9c-.8-.8-2-.9-2.9-.3l-1.9 1.3c-.6.4-1.4.4-2 0L8.8 6.4c-.9-.6-2.1-.5-2.9.3L2 10.6c-.7.7-.7 1.8 0 2.5l1.4 1.4 1.4-1.4-1.1-1.1 3.5-3.5 1.8 1.2c1.2.8 2.8.8 4 0l1.8-1.2 3.5 3.5-5.7 5.7-1.2-1.2-1.4 1.4 1.9 1.9c.4.4 1 .4 1.4 0l6.8-6.8c.7-.7.7-1.8 0-2.4z" />
                <path d="M7.2 13.8l-1.4 1.4 4.2 4.2 1.4-1.4-4.2-4.2zm2.2-2.1l-1.4 1.4 4.1 4.1 1.4-1.4-4.1-4.1zm2.2-2.1l-1.4 1.4 4 4 1.4-1.4-4-4z" />
              </svg>
            </div>
            <div className="mvv-content">
              <h3>Our Values</h3>
              <div className="mvv-body-wrap">
                <span className="mvv-accent-bar"></span>
                <div className="values-list">
                  <div className="values-row">
                    <span>Integrity</span>
                    <span className="values-dot">•</span>
                    <span>Transparency</span>
                    <span className="values-dot">•</span>
                    <span>Efficiency</span>
                  </div>
                  <div className="values-row">
                    <span>Innovation</span>
                    <span className="values-dot">•</span>
                    <span>Public Service</span>
                  </div>
                </div>
              </div>
            </div>
          </article>
        </section>

        {/* Bottom Banner: About the Portal */}
        <section className="portal-card">
          <div className="portal-card-bg">
            <div className="portal-curve-1"></div>
            <div className="portal-curve-2"></div>
          </div>

          <div className="portal-card-inner">
            <h2>About the Portal</h2>
            <div className="dual-underline">
              <span className="line-blue"></span>
              <span className="line-gold"></span>
            </div>

            <p>
              Under the Legal Metrology Act, 2009 and the Legal Metrology (General) Rules, 2011, every weighing and measuring instrument used in transaction or protection must be periodically verified and stamped. This portal enables online registration, application submission, scheduling, digital verification with QR codes, and easy access to verification records — for citizens, businesses and regulatory authorities.
            </p>
            <p>
              Our goal is to bring transparency, reduce manual processes and make compliance simple, secure and efficient for all stakeholders.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
