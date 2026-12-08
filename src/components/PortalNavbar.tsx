import { useEffect, useRef, useState } from 'react';
import { useAuth, roleToDashboardView } from '../context/AuthContext';
import type { PortalView } from '../types';

interface PortalNavbarProps {
  activeNav: 'home' | 'about' | 'services' | 'stakeholders' | 'resources';
}

export function PortalNavbar({ activeNav }: PortalNavbarProps) {
  const { user, navigate, logoutToHome } = useAuth();
  const [openMenu, setOpenMenu] = useState<'services' | 'stakeholders' | 'resources' | null>(null);
  const navRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleGo = (next: PortalView) => {
    setOpenMenu(null);
    navigate(next);
  };

  return (
    <header className="navbar no-print" ref={navRef}>
      <a
        href="#home"
        className="brand"
        onClick={(e) => {
          e.preventDefault();
          handleGo('home');
        }}
      >
        <div className="emblem-wrap">
          <svg width="28" height="34" viewBox="0 0 48 58" fill="none" xmlns="http://www.w3.org/2000/svg">
            <g fill="#1c2434">
              <path d="M24 3C21.5 3 19.8 5 19.8 7.5C19.8 9.2 20.6 10.6 21.8 11.4L20.5 19H27.5L26.2 11.4C27.4 10.6 28.2 9.2 28.2 7.5C28.2 5 26.5 3 24 3Z" />
              <path d="M14 9.5C11.8 9.5 10.3 11.2 10.3 13.4C10.3 15 11.2 16.3 12.4 17L11.5 24H18.5L17.8 16.2C18.5 15.4 18.8 14.4 18.8 13.4C18.8 11.2 16.3 9.5 14 9.5Z" />
              <path d="M34 9.5C31.7 9.5 29.2 11.2 29.2 13.4C29.2 14.4 29.5 15.4 30.2 16.2L29.5 24H36.5L35.6 17C36.8 16.3 37.7 15 37.7 13.4C37.7 11.2 36.2 9.5 34 9.5Z" />
              <rect x="11" y="25.5" width="26" height="4.5" rx="1.5" />
              <rect x="9" y="31.5" width="30" height="7" rx="2" />
              <circle cx="24" cy="35" r="2.6" fill="#ffffff" />
              <circle cx="24" cy="35" r="1.3" fill="#1c2434" />
              <path d="M12 40.5H36L38 45H10L12 40.5Z" />
            </g>
          </svg>
          <span>सत्यमेव जयते</span>
        </div>
        <div className="brand-divider"></div>
        <div className="brand-title">
          <h1>Legal Metrology</h1>
          <p>Verification &amp; Certification Portal</p>
        </div>
      </a>

      <nav>
        <ul className="nav-links">
          <li className={activeNav === 'home' ? 'active' : ''}>
            <a
              href="#home"
              onClick={(e) => {
                e.preventDefault();
                handleGo('home');
              }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="#1256c9">
                <path d="M12 3L2 11h3v9h6v-6h2v6h6v-9h3L12 3z" />
              </svg>
              Home
            </a>
          </li>

          <li className={activeNav === 'services' ? 'active' : ''}>
            <button
              type="button"
              className="nav-link-btn"
              onClick={() => setOpenMenu(openMenu === 'services' ? null : 'services')}
            >
              Services
              <svg
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </button>
            {openMenu === 'services' && (
              <div className="nav-dropdown">
                <button
                  type="button"
                  className="nav-dropdown-item"
                  onClick={() => handleGo(user ? roleToDashboardView(user.role) : 'login')}
                >
                  <span>Apply for Verification / Re-Verification</span>
                  <span className="nav-dropdown-sub">Submit instrument applications &amp; documents</span>
                </button>
                <button
                  type="button"
                  className="nav-dropdown-item"
                  onClick={() => handleGo('track')}
                >
                  <span>Track Your Application</span>
                  <span className="nav-dropdown-sub">Live status by Application ID</span>
                </button>
                <button
                  type="button"
                  className="nav-dropdown-item"
                  onClick={() => handleGo('verify')}
                >
                  <span>Verify QR Digital Certificate</span>
                  <span className="nav-dropdown-sub">Authenticate certificates &amp; public registry</span>
                </button>
              </div>
            )}
          </li>

          <li className={activeNav === 'stakeholders' ? 'active' : ''}>
            <button
              type="button"
              className="nav-link-btn"
              onClick={() => setOpenMenu(openMenu === 'stakeholders' ? null : 'stakeholders')}
            >
              Stakeholders
              <svg
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </button>
            {openMenu === 'stakeholders' && (
              <div className="nav-dropdown">
                <button
                  type="button"
                  className="nav-dropdown-item"
                  onClick={() => handleGo('signup')}
                >
                  <span>Instrument Owners / Businesses</span>
                  <span className="nav-dropdown-sub">Register as User for verification</span>
                </button>
                <button
                  type="button"
                  className="nav-dropdown-item"
                  onClick={() => handleGo('stakeholder-register')}
                >
                  <span>State LMO &amp; GATC Registration</span>
                  <span className="nav-dropdown-sub">Onboard Legal Metrology Officers &amp; Test Centres</span>
                </button>
                <button
                  type="button"
                  className="nav-dropdown-item"
                  onClick={() => handleGo('login')}
                >
                  <span>Role-Based Portal Sign In</span>
                  <span className="nav-dropdown-sub">Access LMO, GATC, Admin, or User console</span>
                </button>
              </div>
            )}
          </li>

          <li className={activeNav === 'resources' ? 'active' : ''}>
            <button
              type="button"
              className="nav-link-btn"
              onClick={() => setOpenMenu(openMenu === 'resources' ? null : 'resources')}
            >
              Resources
              <svg
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </button>
            {openMenu === 'resources' && (
              <div className="nav-dropdown">
                <button
                  type="button"
                  className="nav-dropdown-item"
                  onClick={() => handleGo('docs')}
                >
                  <span>Technical Architecture &amp; Security Docs</span>
                  <span className="nav-dropdown-sub">System architecture, RBAC, DB &amp; deployment guide</span>
                </button>
                <button
                  type="button"
                  className="nav-dropdown-item"
                  onClick={() => handleGo('verify')}
                >
                  <span>Certificate Repository</span>
                  <span className="nav-dropdown-sub">Search issued digital certificates</span>
                </button>
              </div>
            )}
          </li>

          <li className={activeNav === 'about' ? 'active' : ''}>
            <a
              href="#about"
              onClick={(e) => {
                e.preventDefault();
                handleGo('about');
              }}
            >
              About Us
            </a>
          </li>
        </ul>
      </nav>

      <div className="nav-actions">
        {user ? (
          <>
            <button
              type="button"
              className="btn-login"
              onClick={() => navigate(roleToDashboardView(user.role))}
            >
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
              {user.role.toUpperCase()} Dashboard
            </button>
            <button
              type="button"
              className="btn-register"
              onClick={() => void logoutToHome()}
            >
              Logout
            </button>
          </>
        ) : (
          <>
            <a
              href="#login"
              className="btn-login"
              onClick={(e) => {
                e.preventDefault();
                handleGo('login');
              }}
            >
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
              Login
            </a>
            <a
              href="#register"
              className="btn-register"
              onClick={(e) => {
                e.preventDefault();
                handleGo('signup');
              }}
            >
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="8.5" cy="7" r="4" />
                <line x1="20" y1="8" x2="20" y2="14" />
                <line x1="23" y1="11" x2="17" y2="11" />
              </svg>
              Register
            </a>
          </>
        )}
      </div>
    </header>
  );
}
