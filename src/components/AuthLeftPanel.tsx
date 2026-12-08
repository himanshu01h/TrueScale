import { useAuth } from '../context/AuthContext';

export function AuthLeftPanel({ speedLabel = 'Fastest' }: { speedLabel?: 'Fastest' | 'Faster' }) {
  const { navigate } = useAuth();

  return (
    <section className="left-panel">
      <svg className="circuit-bg" viewBox="0 0 700 800" fill="none" xmlns="http://www.w3.org/2000/svg">
        <g stroke="#4b96ff" strokeWidth="1">
          <path d="M0 175H160L190 205H310" />
          <circle cx="310" cy="205" r="3" fill="#4b96ff" />
          <path d="M40 225H130L155 250H240" />
          <circle cx="240" cy="250" r="2.5" fill="#4b96ff" />
          <path d="M520 60L575 115V220L635 280" />
          <path d="M610 30L660 80V190L595 255" />
          <path d="M480 140L545 140L585 180" />
          <circle cx="575" cy="115" r="3.5" fill="#6eb4ff" />
          <circle cx="575" cy="220" r="3.5" fill="#6eb4ff" />
          <circle cx="660" cy="80" r="3" fill="#6eb4ff" />
          <circle cx="545" cy="140" r="3" fill="#6eb4ff" />
          <polygon points="575,115 660,80 660,190 575,220" strokeOpacity="0.4" />
          <polygon points="480,140 575,115 585,180 545,240" strokeOpacity="0.35" />
        </g>
      </svg>

      <svg className="bottom-waves" viewBox="0 0 750 120" preserveAspectRatio="none" fill="none">
        <path d="M0 70C180 20 380 110 750 45V120H0V70Z" fill="url(#waveGrad1)" opacity="0.45" />
        <path d="M0 90C240 40 490 115 750 65V120H0V90Z" fill="url(#waveGrad2)" opacity="0.5" />
        <defs>
          <linearGradient id="waveGrad1" x1="0" y1="0" x2="750" y2="0" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1967e8" />
            <stop offset="100%" stopColor="#072263" />
          </linearGradient>
          <linearGradient id="waveGrad2" x1="0" y1="0" x2="750" y2="0" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0b3896" />
            <stop offset="100%" stopColor="#2277ff" />
          </linearGradient>
        </defs>
      </svg>

      {/* Top Brand Header */}
      <div className="left-brand" onClick={() => navigate('home')} title="Return to Landing Page">
        <div className="emblem-white">
          <svg width="32" height="38" viewBox="0 0 48 58" fill="none" xmlns="http://www.w3.org/2000/svg">
            <g fill="#f0f5ff">
              <path d="M24 3C21.5 3 19.8 5 19.8 7.5C19.8 9.2 20.6 10.6 21.8 11.4L20.5 19H27.5L26.2 11.4C27.4 10.6 28.2 9.2 28.2 7.5C28.2 5 26.5 3 24 3Z" />
              <path d="M14 9.5C11.8 9.5 10.3 11.2 10.3 13.4C10.3 15 11.2 16.3 12.4 17L11.5 24H18.5L17.8 16.2C18.5 15.4 18.8 14.4 18.8 13.4C18.8 11.2 16.3 9.5 14 9.5Z" />
              <path d="M34 9.5C31.7 9.5 29.2 11.2 29.2 13.4C29.2 14.4 29.5 15.4 30.2 16.2L29.5 24H36.5L35.6 17C36.8 16.3 37.7 15 37.7 13.4C37.7 11.2 36.2 9.5 34 9.5Z" />
              <rect x="11" y="25.5" width="26" height="4.5" rx="1.5" />
              <rect x="9" y="31.5" width="30" height="7" rx="2" />
              <circle cx="24" cy="35" r="2.6" fill="#071f59" />
              <circle cx="24" cy="35" r="1.3" fill="#f0f5ff" />
              <path d="M12 40.5H36L38 45H10L12 40.5Z" />
            </g>
          </svg>
          <span>सत्यमेव जयते</span>
        </div>
        <div className="left-brand-divider"></div>
        <div className="left-brand-text">
          <h1>Legal Metrology</h1>
          <p>Verification &amp; Certification Portal</p>
        </div>
      </div>

      {/* Center Content + Glowing Hologram Scale & Certificate */}
      <div className="left-hero-area">
        <svg className="hologram-scene" viewBox="0 0 420 420" fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <radialGradient id="pedestalGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#58b4ff" stopOpacity="0.75" />
              <stop offset="60%" stopColor="#1e74ff" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#082466" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="certHolo" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#69c3ff" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#1759d1" stopOpacity="0.2" />
            </linearGradient>
            <filter id="neonGlow" x="-25%" y="-25%" width="150%" height="150%">
              <feGaussianBlur stdDeviation="4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <circle cx="215" cy="180" r="155" fill="url(#pedestalGlow)" />

          <ellipse
            cx="205"
            cy="312"
            rx="115"
            ry="26"
            stroke="#62bdff"
            strokeWidth="2.2"
            fill="#0d3c99"
            fillOpacity="0.45"
            filter="url(#neonGlow)"
          />
          <ellipse cx="205" cy="322" rx="126" ry="30" stroke="#3b93ff" strokeWidth="1.5" strokeOpacity="0.7" />
          <ellipse cx="205" cy="334" rx="136" ry="33" stroke="#2d7be8" strokeWidth="1.2" strokeOpacity="0.5" />

          <g filter="url(#neonGlow)" stroke="#88d1ff" strokeLinecap="round" strokeLinejoin="round">
            <path d="M168 308H242L232 292H178L168 308Z" fill="#2c84ff" fillOpacity="0.35" strokeWidth="2" />
            <rect x="199" y="95" width="12" height="197" rx="4" fill="#3a95ff" fillOpacity="0.3" strokeWidth="2" />
            <path d="M205 76L212 95H198L205 76Z" fill="#9be0ff" strokeWidth="1.5" />

            <path d="M108 116C140 104 175 102 205 102C235 102 270 104 302 116" strokeWidth="3.5" />
            <path d="M116 122C145 113 175 111 205 111C235 111 265 113 294 122" strokeWidth="1.5" strokeOpacity="0.7" />
            <circle cx="205" cy="107" r="8" fill="#1752ba" strokeWidth="2.5" />

            <line x1="112" y1="118" x2="72" y2="205" strokeWidth="1.4" strokeDasharray="3 2" />
            <line x1="112" y1="118" x2="152" y2="205" strokeWidth="1.4" strokeDasharray="3 2" />
            <line x1="112" y1="118" x2="112" y2="208" strokeWidth="1.2" strokeOpacity="0.7" />
            <ellipse cx="112" cy="207" rx="42" ry="8" fill="#46a3ff" fillOpacity="0.35" strokeWidth="2" />
            <path d="M72 208C78 224 146 224 152 208" fill="#2a7de8" fillOpacity="0.35" strokeWidth="2" />

            <line x1="298" y1="118" x2="258" y2="205" strokeWidth="1.4" strokeDasharray="3 2" />
            <line x1="298" y1="118" x2="338" y2="205" strokeWidth="1.4" strokeDasharray="3 2" />
            <ellipse cx="298" cy="207" rx="42" ry="8" fill="#46a3ff" fillOpacity="0.35" strokeWidth="2" />
            <path d="M258 208C264 224 332 224 338 208" fill="#2a7de8" fillOpacity="0.35" strokeWidth="2" />
          </g>

          <g transform="translate(238, 175) skewY(-7)">
            <rect
              x="0"
              y="0"
              width="128"
              height="162"
              rx="10"
              fill="url(#certHolo)"
              stroke="#88d4ff"
              strokeWidth="2.2"
              filter="url(#neonGlow)"
            />
            <rect x="6" y="6" width="116" height="150" rx="6" stroke="#62baff" strokeWidth="1" strokeOpacity="0.6" />

            <line x1="18" y1="24" x2="72" y2="24" stroke="#a6e1ff" strokeWidth="3" strokeLinecap="round" />
            <line x1="18" y1="34" x2="64" y2="34" stroke="#7ec7ff" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="18" y1="44" x2="76" y2="44" stroke="#7ec7ff" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="18" y1="54" x2="54" y2="54" stroke="#7ec7ff" strokeWidth="2.5" strokeLinecap="round" />

            <circle cx="98" cy="34" r="14" fill="#2d8cff" fillOpacity="0.45" stroke="#a8e3ff" strokeWidth="2" />
            <polygon points="98,25 101,31 107,32 102,36 103,42 98,39 93,42 94,36 89,32 95,31" fill="#c7eeff" />
            <path d="M91 47L88 62L95 57L98 62V48" stroke="#9be0ff" strokeWidth="2" fill="none" />
            <path d="M105 47L108 62L101 57L98 62V48" stroke="#9be0ff" strokeWidth="2" fill="none" />

            <g transform="translate(36, 76)" stroke="#bce8ff" strokeWidth="2" fill="none">
              <rect x="0" y="0" width="16" height="16" rx="2" />
              <rect x="4" y="4" width="8" height="8" fill="#bce8ff" />
              <rect x="40" y="0" width="16" height="16" rx="2" />
              <rect x="44" y="4" width="8" height="8" fill="#bce8ff" />
              <rect x="0" y="40" width="16" height="16" rx="2" />
              <rect x="4" y="44" width="8" height="8" fill="#bce8ff" />
              <path d="M24 2H32V12H24V22H12V32H28V44H42V54H54V36H40V24H54V22" strokeWidth="2.2" />
            </g>
          </g>
        </svg>

        <div className="hero-copy">
          <div className="secure-badge">
            <svg
              width="16"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#85c4ff"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 2L4 5v6.09c0 5.05 3.41 9.76 8 10.91 4.59-1.15 8-5.86 8-10.91V5l-8-3z" />
              <polyline points="9 12 11 14 15 10" />
            </svg>
            Secure • Transparent • Efficient
          </div>

          <h2 className="left-heading">
            Automated
            <br />
            Verification &amp;
            <span className="cyan-text">Digital Certification</span>
          </h2>

          <p className="left-subcopy">
            Under the Legal Metrology Act, 2009, ensure compliance with ease through our unified online platform.
          </p>
        </div>
      </div>

      {/* Bottom 4-Metric Bar */}
      <div className="left-stats-box">
        <div className="stat-col">
          <div className="stat-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="#46a0ff">
              <path d="M12 2L4 5v6.09c0 5.05 3.41 9.76 8 10.91 4.59-1.15 8-5.86 8-10.91V5l-8-3zm-1.1 13.4L7.5 12l1.4-1.4 2 2 4.2-4.2 1.4 1.4-5.6 5.6z" />
            </svg>
          </div>
          <strong>100%</strong>
          <span>Secure</span>
        </div>

        <div className="stat-col">
          <div className="stat-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="#46a0ff">
              <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
            </svg>
          </div>
          <strong>{speedLabel}</strong>
          <span>Process</span>
        </div>

        <div className="stat-col">
          <div className="stat-icon">
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#46a0ff"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="4 12 10 8 15 10 20 5" />
              <polyline points="16 5 20 5 20 9" />
              <rect x="4" y="16" width="3" height="5" fill="#46a0ff" stroke="none" />
              <rect x="10.5" y="13" width="3" height="8" fill="#46a0ff" stroke="none" />
              <rect x="17" y="11" width="3" height="10" fill="#46a0ff" stroke="none" />
            </svg>
          </div>
          <strong>Greater</strong>
          <span>Transparency</span>
        </div>

        <div className="stat-col">
          <div className="stat-icon">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="#46a0ff">
              <path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z" />
            </svg>
          </div>
          <strong>People-Centric</strong>
          <span>Services</span>
        </div>
      </div>
    </section>
  );
}
