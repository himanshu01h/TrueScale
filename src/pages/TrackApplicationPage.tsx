import React, { useCallback, useEffect, useState } from 'react';
import { Award, CalendarClock, CheckCircle2, FileSearch, Search, XCircle } from 'lucide-react';
import { PortalNavbar } from '../components/PortalNavbar';
import { useAuth } from '../context/AuthContext';

interface TrackedApplication {
  application_number: string;
  application_type: string;
  status: 'Submitted' | 'Scheduled' | 'In Inspection' | 'Verified & Certified' | 'Rejected';
  preferred_date: string;
  scheduled_date: string | null;
  scheduled_slot: string | null;
  assigned_role: 'lmo' | 'gatc' | null;
  created_at: string;
  updated_at: string;
  instrument_code: string;
  instrument_name: string;
  category: string;
  district: string;
  assigned_officer_name: string | null;
  certificate_number: string | null;
  cert_valid_until: string | null;
}

export function TrackApplicationPage() {
  const { trackAppParam, navigate } = useAuth();
  const [query, setQuery] = useState(trackAppParam || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<TrackedApplication | null>(null);

  const performLookup = useCallback(async (appNum: string) => {
    const trimmed = appNum.trim().toUpperCase();
    if (!trimmed) return;
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const res = await fetch(`/api/public/track/${encodeURIComponent(trimmed)}`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Application could not be located.');
      }
      setResult(data.application as TrackedApplication);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to track application.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (trackAppParam) {
      setQuery(trackAppParam);
      void performLookup(trackAppParam);
    }
  }, [trackAppParam, performLookup]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void performLookup(query);
  };

  const stepIndex = result
    ? result.status === 'Verified & Certified' || result.status === 'Rejected'
      ? 3
      : result.status === 'Scheduled' || result.status === 'In Inspection'
      ? 2
      : 1
    : 0;

  return (
    <div className="min-h-screen bg-[#f5f9ff] text-[#071b4e]">
      <PortalNavbar activeNav="services" />

      <main className="max-w-4xl mx-auto px-5 py-12 space-y-8">
        <div className="text-center space-y-3">
          <span className="inline-block px-3.5 py-1 rounded-full bg-[#dbe8fd] text-[#1454b8] text-xs font-bold">
            Live Application Status Tracker
          </span>
          <h1 className="text-3xl font-extrabold text-[#071b4e]">Track Verification Application</h1>
          <p className="text-sm text-[#3d4b63] max-w-xl mx-auto">
            Enter your Legal Metrology application reference number (e.g., LMV-2026-0001) to monitor scheduling, LMO/GATC inspection allocation, and certificate issuance.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl border border-[#dce6f7] p-4 shadow-sm flex flex-col sm:flex-row gap-3"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#5b6982] absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              required
              placeholder="Enter Application Number (e.g. LMV-2026-0001)"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full pl-11 pr-4 py-3 rounded-full border border-[#d5e1f5] text-sm font-semibold text-[#071b4e] focus:outline-none focus:border-[#1454b8]"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="px-7 py-3 rounded-full bg-[#1454b8] text-white text-sm font-bold hover:bg-[#0e3f8f] cursor-pointer disabled:opacity-60"
          >
            {loading ? 'Checking...' : 'Track Application'}
          </button>
        </form>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-5 flex items-center gap-3 text-sm font-semibold text-red-700">
            <XCircle className="w-5 h-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {result && (
          <div className="bg-white rounded-2xl border border-[#dce6f7] p-6 sm:p-8 shadow-sm space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#edf2fa] pb-5">
              <div>
                <div className="text-xs font-bold text-[#1454b8] tabular-nums">
                  {result.application_number} • {result.application_type}
                </div>
                <h2 className="text-xl font-extrabold text-[#071b4e] mt-1">
                  {result.instrument_name} ({result.instrument_code})
                </h2>
                <div className="text-xs text-[#5b6982] mt-1">
                  Category: {result.category} · District: {result.district}
                </div>
              </div>
              <span
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold ${
                  result.status === 'Verified & Certified'
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : result.status === 'Rejected'
                    ? 'bg-red-50 text-red-700 border border-red-200'
                    : 'bg-[#eef4fd] text-[#1454b8] border border-[#dce6f7]'
                }`}
              >
                {result.status}
              </span>
            </div>

            {/* 3-Step Visual Progress */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div
                className={`p-4 rounded-xl border ${
                  stepIndex >= 1 ? 'bg-[#f5f9ff] border-[#1454b8]' : 'bg-white border-[#dce6f7]'
                }`}
              >
                <div className="flex items-center gap-2 text-xs font-bold text-[#1454b8]">
                  <FileSearch className="w-4 h-4" />
                  1. Application Submitted
                </div>
                <div className="text-xs text-[#3d4b63] mt-1.5 tabular-nums">
                  Filed: {result.created_at.slice(0, 10)}
                </div>
                <div className="text-xs text-[#5b6982] tabular-nums">
                  Preferred Date: {result.preferred_date}
                </div>
              </div>

              <div
                className={`p-4 rounded-xl border ${
                  stepIndex >= 2 ? 'bg-[#f5f9ff] border-[#1454b8]' : 'bg-white border-[#dce6f7] opacity-70'
                }`}
              >
                <div className="flex items-center gap-2 text-xs font-bold text-[#1454b8]">
                  <CalendarClock className="w-4 h-4" />
                  2. Officer Scheduled
                </div>
                <div className="text-xs text-[#3d4b63] mt-1.5">
                  {result.assigned_officer_name
                    ? `${result.assigned_officer_name} (${result.assigned_role?.toUpperCase()})`
                    : 'Awaiting allocation'}
                </div>
                <div className="text-xs text-[#5b6982] tabular-nums">
                  {result.scheduled_date
                    ? `${result.scheduled_date} · ${result.scheduled_slot}`
                    : 'Slot pending'}
                </div>
              </div>

              <div
                className={`p-4 rounded-xl border ${
                  stepIndex >= 3
                    ? result.status === 'Rejected'
                      ? 'bg-red-50 border-red-400'
                      : 'bg-emerald-50 border-emerald-500'
                    : 'bg-white border-[#dce6f7] opacity-70'
                }`}
              >
                <div className="flex items-center gap-2 text-xs font-bold text-[#071b4e]">
                  {result.status === 'Rejected' ? (
                    <XCircle className="w-4 h-4 text-red-600" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  )}
                  3. Inspection &amp; Certificate
                </div>
                <div className="text-xs text-[#3d4b63] mt-1.5">
                  {result.certificate_number
                    ? `Issued: ${result.certificate_number}`
                    : result.status === 'Rejected'
                    ? 'Marked Non-Compliant'
                    : 'Pending Field/Lab Verification'}
                </div>
                {result.cert_valid_until && (
                  <div className="text-xs text-emerald-700 font-semibold tabular-nums">
                    Valid Until: {result.cert_valid_until.slice(0, 10)}
                  </div>
                )}
              </div>
            </div>

            {result.certificate_number && (
              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => navigate('verify', { cert: result.certificate_number || undefined })}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 cursor-pointer"
                >
                  <Award className="w-4 h-4" />
                  Open QR Certificate Verification
                </button>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
