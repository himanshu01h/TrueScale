import React from 'react';
import { Award, CheckCircle2, FileText, LogOut, Menu, Smartphone, X } from 'lucide-react';
import { roleToDashboardView, useAuth } from '../context/AuthContext';
import type { UserRole } from '../types';

export interface NavTabItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  badge?: number;
}

interface DashboardShellProps {
  expectedRole: UserRole;
  portalSubtitle: string;
  tabs: NavTabItem[];
  activeTab: string;
  onTabChange: (id: string) => void;
  fieldMobileMode?: boolean;
  onToggleFieldMobileMode?: () => void;
  children: React.ReactNode;
}

export function DashboardShell({
  expectedRole,
  portalSubtitle,
  tabs,
  activeTab,
  onTabChange,
  fieldMobileMode,
  onToggleFieldMobileMode,
  children,
}: DashboardShellProps) {
  const { user, navigate, logoutToHome } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  // Strict Role-Based Access Guard
  if (!user) {
    return (
      <div className="min-h-screen bg-[#f5f9ff] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-2xl border border-[#dce6f7] p-8 shadow-sm text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-full bg-[#e6effd] text-[#1454b8] flex items-center justify-center">
            <Award className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-extrabold text-[#071b4e]">Authentication Required</h2>
          <p className="text-sm text-[#3d4b63]">
            Please sign in with an authorized <strong>{expectedRole.toUpperCase()}</strong> account to access this dashboard.
          </p>
          <div className="flex flex-col gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => navigate('login')}
              className="w-full py-2.5 px-5 rounded-full bg-[#1454b8] text-white text-sm font-semibold hover:bg-[#0e3f8f] cursor-pointer"
            >
              Go to Sign In
            </button>
            <button
              type="button"
              onClick={() => navigate('home')}
              className="w-full py-2.5 px-5 rounded-full border border-[#dce6f7] text-[#071b4e] text-sm font-semibold hover:bg-[#f5f9ff] cursor-pointer"
            >
              Return to Landing Page
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (user.role !== expectedRole) {
    return (
      <div className="min-h-screen bg-[#f5f9ff] flex items-center justify-center p-6">
        <div className="max-w-lg w-full bg-white rounded-2xl border border-red-200 p-8 shadow-sm text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-full bg-red-50 text-red-600 flex items-center justify-center font-extrabold text-xl">
            !
          </div>
          <h2 className="text-xl font-extrabold text-[#071b4e]">
            Role Access Restricted
          </h2>
          <p className="text-sm text-[#3d4b63] leading-relaxed">
            You are currently signed in as <strong>{user.role.toUpperCase()}</strong> ({user.name}). Access to the <strong>{expectedRole.toUpperCase()}</strong> dashboard and private data is strictly blocked for your current role.
          </p>
          <p className="text-xs text-[#5b6982]">
            To switch to another role, you must logout from your current session and return to the landing page first.
          </p>
          <div className="flex flex-wrap gap-3 justify-center pt-2">
            <button
              type="button"
              onClick={() => navigate(roleToDashboardView(user.role))}
              className="py-2.5 px-5 rounded-full bg-[#1454b8] text-white text-sm font-semibold hover:bg-[#0e3f8f] cursor-pointer"
            >
              Go to {user.role.toUpperCase()} Dashboard
            </button>
            <button
              type="button"
              onClick={() => void logoutToHome()}
              className="py-2.5 px-5 rounded-full border border-[#1454b8] text-[#1454b8] text-sm font-semibold hover:bg-[#f0f6ff] cursor-pointer"
            >
              Logout &amp; Return to Landing Page
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f4f7fc] text-[#0f1b33] flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside
        className={`no-print ${
          mobileMenuOpen ? 'fixed inset-y-0 left-0 z-50 flex' : 'hidden lg:flex'
        } w-64 shrink-0 flex-col bg-[#071b4e] text-white justify-between`}
      >
        <div>
          <div className="px-5 py-5 border-b border-white/10 flex items-center justify-between">
            <button
              type="button"
              onClick={() => navigate('home')}
              className="flex items-center gap-3 text-left bg-transparent border-0 text-white cursor-pointer"
            >
              <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-5 h-5 text-[#5cb8ff]" />
              </div>
              <div>
                <div className="text-sm font-extrabold leading-tight">Legal Metrology</div>
                <div className="text-[11px] text-blue-200 font-medium">{portalSubtitle}</div>
              </div>
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden text-white/70 hover:text-white bg-transparent border-0 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="p-3 space-y-1">
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    onTabChange(tab.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#1454b8] text-white shadow-sm'
                      : 'text-blue-100/85 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    {tab.icon}
                    <span className="truncate">{tab.label}</span>
                  </span>
                  {typeof tab.badge === 'number' && tab.badge > 0 && (
                    <span className="ml-2 px-2 py-0.5 text-[11px] font-bold rounded-full bg-[#f5b427] text-[#071b4e] tabular-nums">
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {onToggleFieldMobileMode && (
            <div className="px-3 pt-2">
              <button
                type="button"
                onClick={onToggleFieldMobileMode}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                  fieldMobileMode
                    ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                    : 'bg-white/5 border-white/15 text-blue-100 hover:bg-white/10'
                }`}
              >
                <span className="flex items-center gap-2">
                  <Smartphone className="w-4 h-4" />
                  Field Mobile Mode
                </span>
                <span>{fieldMobileMode ? 'ON' : 'OFF'}</span>
              </button>
            </div>
          )}

          <div className="px-3 pt-4 mt-4 border-t border-white/10 space-y-1">
            <button
              type="button"
              onClick={() => navigate('verify')}
              className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs font-medium text-blue-200 hover:bg-white/10 cursor-pointer"
            >
              <Award className="w-4 h-4" />
              Public QR Verifier
            </button>
            <button
              type="button"
              onClick={() => navigate('docs')}
              className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs font-medium text-blue-200 hover:bg-white/10 cursor-pointer"
            >
              <FileText className="w-4 h-4" />
              Technical Docs
            </button>
          </div>
        </div>

        <div className="p-4 border-t border-white/10 space-y-3">
          <div className="px-2">
            <div className="text-xs font-bold text-white truncate">{user.name}</div>
            <div className="text-[11px] text-blue-200 truncate">
              {user.role.toUpperCase()} {user.license_or_badge_id ? `• ${user.license_or_badge_id}` : ''}
            </div>
          </div>
          <button
            type="button"
            onClick={() => void logoutToHome()}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-white cursor-pointer transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Logout &amp; Landing Page
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="no-print bg-white border-b border-[#e2e8f4] px-5 lg:px-8 h-16 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-[#e2e8f4] text-[#071b4e] cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="truncate">
              <div className="text-xs font-semibold text-[#5b6982] flex items-center gap-1.5">
                <span>{portalSubtitle}</span>
                <span>/</span>
                <span className="text-[#1454b8]">
                  {tabs.find((t) => t.id === activeTab)?.label || 'Overview'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {onToggleFieldMobileMode && (
              <button
                type="button"
                onClick={onToggleFieldMobileMode}
                className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                  fieldMobileMode
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                    : 'bg-[#f5f9ff] border-[#dce6f7] text-[#071b4e]'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                {fieldMobileMode ? 'Field Mobile View Active' : 'Field Mobile View'}
              </button>
            )}
            <div className="hidden md:block text-right">
              <div className="text-xs font-bold text-[#071b4e]">{user.name}</div>
              <div className="text-[11px] text-[#5b6982]">{user.email}</div>
            </div>
            <button
              type="button"
              onClick={() => void logoutToHome()}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[#1454b8] text-[#1454b8] text-xs font-bold hover:bg-[#f0f6ff] cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              Logout
            </button>
          </div>
        </header>

        <main className={`flex-1 p-4 sm:p-6 lg:p-8 ${fieldMobileMode ? 'max-w-xl mx-auto w-full' : ''}`}>
          {children}
        </main>
      </div>
    </div>
  );
}
