import React, { useCallback, useEffect, useState } from 'react';
import { Award, CheckCircle2, Printer, Search, ShieldCheck, XCircle } from 'lucide-react';
import { PortalNavbar } from '../components/PortalNavbar';
import { useAuth } from '../context/AuthContext';
import type { CertificateRecord } from '../types';

interface PublicCertListItem {
  certificate_number: string;
  issued_at: string;
  valid_until: string;
  status: string;
  issued_by_role: string;
  instrument_code: string;
  instrument_name: string;
  category: string;
  district: string;
}

export function VerifyCertificatePage() {
  const { verifyCertParam } = useAuth();
  const [certQuery, setCertQuery] = useState(verifyCertParam || '');
  const [verifiedCert, setVerifiedCert] = useState<CertificateRecord | null>(null);
  const [verifyError, setVerifyError] = useState('');
  const [loading, setLoading] = useState(false);

  const [repoSearch, setRepoSearch] = useState('');
  const [repoList, setRepoList] = useState<PublicCertListItem[]>([]);

  const verifyCertificate = useCallback(async (certNumber: string) => {
    const clean = certNumber.trim().toUpperCase();
    if (!clean) return;
    setLoading(true);
    setVerifyError('');
    setVerifiedCert(null);
    try {
      const res = await fetch(`/api/public/verify/${encodeURIComponent(clean)}`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Certificate could not be verified.');
      }
      setVerifiedCert(data.certificate as CertificateRecord);
    } catch (err) {
      setVerifyError(err instanceof Error ? err.message : 'Verification failed.');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadRepository = useCallback(async (q: string) => {
    try {
      const res = await fetch(`/api/public/certificates?q=${encodeURIComponent(q)}`);
      const data = await res.json().catch(() => ({}));
      if (res.ok && Array.isArray(data.certificates)) {
        setRepoList(data.certificates as PublicCertListItem[]);
      }
    } catch {
      // Ignore public repository fetch transient failures
    }
  }, []);

  useEffect(() => {
    void loadRepository('');
  }, [loadRepository]);

  useEffect(() => {
    if (verifyCertParam) {
      setCertQuery(verifyCertParam);
      void verifyCertificate(verifyCertParam);
    }
  }, [verifyCertParam, verifyCertificate]);

  const handleVerifySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void verifyCertificate(certQuery);
  };

  return (
    <div className="min-h-screen bg-[#f5f9ff] text-[#071b4e]">
      <PortalNavbar activeNav="services" />

      <main className="max-w-5xl mx-auto px-5 py-10 space-y-10">
        <div className="no-print text-center space-y-3">
          <span className="inline-block px-3.5 py-1 rounded-full bg-[#dbe8fd] text-[#1454b8] text-xs font-bold">
            QR Authentication &amp; Digital Repository
          </span>
          <h1 className="text-3xl font-extrabold text-[#071b4e]">Verify Digital Certificate</h1>
          <p className="text-sm text-[#3d4b63] max-w-2xl mx-auto">
            Authenticate QR-enabled Legal Metrology verification certificates by Certificate Number or browse the public stamped instrument registry.
          </p>
        </div>

        <form
          onSubmit={handleVerifySubmit}
          className="no-print bg-white rounded-2xl border border-[#dce6f7] p-4 shadow-sm flex flex-col sm:flex-row gap-3"
        >
          <div className="relative flex-1">
            <ShieldCheck className="w-4 h-4 text-[#1454b8] absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              required
              placeholder="Enter Certificate Number (e.g. CERT-LM-2026-00001)"
              value={certQuery}
              onChange={(e) => setCertQuery(e.target.value)}
              className="w-full pl-11 pr-4 py-3 rounded-full border border-[#d5e1f5] text-sm font-semibold text-[#071b4e] focus:outline-none focus:border-[#1454b8]"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="px-7 py-3 rounded-full bg-[#1454b8] text-white text-sm font-bold hover:bg-[#0e3f8f] cursor-pointer disabled:opacity-60"
          >
            {loading ? 'Authenticating...' : 'Verify Authenticity'}
          </button>
        </form>

        {verifyError && (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-5 flex items-center gap-3 text-sm font-semibold text-red-700">
            <XCircle className="w-5 h-5 shrink-0" />
            <span>{verifyError}</span>
          </div>
        )}

        {verifiedCert && (
          <div className="bg-white rounded-2xl border-2 border-emerald-500 p-6 sm:p-8 shadow-md space-y-6 print-certificate-sheet">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#edf2fa] pb-5">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div>
                  <div className="text-xs font-bold text-emerald-700 uppercase">
                    Cryptographically Verified Certificate
                  </div>
                  <h2 className="text-xl font-extrabold text-[#071b4e] tabular-nums">
                    {verifiedCert.certificate_number}
                  </h2>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span
                  className={`px-3.5 py-1 rounded-full text-xs font-bold ${
                    verifiedCert.status === 'Active'
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-red-50 text-red-700 border border-red-200'
                  }`}
                >
                  {verifiedCert.status}
                </span>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="no-print inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#1454b8] text-white text-xs font-bold hover:bg-[#0e3f8f] cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
              <div className="md:col-span-2 grid grid-cols-2 gap-4 text-sm">
                <div>
                  <div className="text-xs text-[#5b6982]">Instrument Name</div>
                  <div className="font-bold text-[#071b4e]">{verifiedCert.instrument_name}</div>
                </div>
                <div>
                  <div className="text-xs text-[#5b6982]">Instrument Code</div>
                  <div className="font-bold text-[#071b4e] tabular-nums">{verifiedCert.instrument_code}</div>
                </div>
                <div>
                  <div className="text-xs text-[#5b6982]">Category &amp; Class</div>
                  <div className="font-semibold">
                    {verifiedCert.category} ({verifiedCert.accuracy_class})
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[#5b6982]">Serial Number &amp; Capacity</div>
                  <div className="font-semibold tabular-nums">
                    {verifiedCert.serial_number} · {verifiedCert.capacity}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[#5b6982]">Establishment / Owner</div>
                  <div className="font-semibold">
                    {verifiedCert.owner_name} {verifiedCert.owner_org ? `(${verifiedCert.owner_org})` : ''}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[#5b6982]">Certifying Authority</div>
                  <div className="font-semibold">
                    {verifiedCert.issued_by_name} ({verifiedCert.issued_by_role.toUpperCase()})
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[#5b6982]">Issued Date</div>
                  <div className="font-semibold tabular-nums">{verifiedCert.issued_at.slice(0, 10)}</div>
                </div>
                <div>
                  <div className="text-xs text-[#5b6982]">Valid Until</div>
                  <div className="font-bold text-[#1454b8] tabular-nums">{verifiedCert.valid_until.slice(0, 10)}</div>
                </div>
              </div>

              <div className="flex flex-col items-center p-4 rounded-xl bg-[#f5f9ff] border border-[#dce6f7]">
                {verifiedCert.qr_data_url && (
                  <img
                    src={verifiedCert.qr_data_url}
                    alt={`QR ${verifiedCert.certificate_number}`}
                    className="w-36 h-36 bg-white p-1.5 rounded-lg border border-[#dce6f7]"
                  />
                )}
                <div className="text-[11px] font-mono text-[#5b6982] mt-2 break-all text-center">
                  HMAC-SHA256: {verifiedCert.verification_hash.slice(0, 20)}...
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Public Searchable Certificate Repository */}
        <section className="no-print bg-white rounded-2xl border border-[#dce6f7] p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-extrabold text-[#071b4e] flex items-center gap-2">
                <Award className="w-5 h-5 text-[#1454b8]" />
                Public Certificate &amp; Instrument Registry
              </h2>
              <p className="text-xs text-[#5b6982]">
                Search recently issued verification certificates across State LMO and GATC authorities.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="w-4 h-4 text-[#5b6982] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Filter by cert, code, instrument..."
                  value={repoSearch}
                  onChange={(e) => {
                    setRepoSearch(e.target.value);
                    void loadRepository(e.target.value);
                  }}
                  className="pl-9 pr-4 py-2 rounded-full border border-[#d5e1f5] text-xs w-64"
                />
              </div>
            </div>
          </div>

          {repoList.length === 0 ? (
            <div className="py-8 text-center text-sm text-[#5b6982]">
              No digital certificates found matching your search.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#f5f9ff] text-xs font-bold text-[#3d4b63]">
                  <tr>
                    <th className="px-4 py-3">Certificate No</th>
                    <th className="px-4 py-3">Instrument</th>
                    <th className="px-4 py-3">District</th>
                    <th className="px-4 py-3">Authority</th>
                    <th className="px-4 py-3">Valid Until</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Inspect</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#edf2fa]">
                  {repoList.map((row) => (
                    <tr key={row.certificate_number}>
                      <td className="px-4 py-3 font-bold text-[#1454b8] tabular-nums">{row.certificate_number}</td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-[#071b4e]">{row.instrument_name}</div>
                        <div className="text-xs text-[#5b6982]">{row.instrument_code}</div>
                      </td>
                      <td className="px-4 py-3 text-xs">{row.district}</td>
                      <td className="px-4 py-3 text-xs font-bold uppercase">{row.issued_by_role}</td>
                      <td className="px-4 py-3 text-xs tabular-nums">{row.valid_until.slice(0, 10)}</td>
                      <td className="px-4 py-3 text-xs font-bold text-emerald-700">{row.status}</td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setCertQuery(row.certificate_number);
                            void verifyCertificate(row.certificate_number);
                          }}
                          className="text-xs font-bold text-[#1454b8] hover:underline cursor-pointer"
                        >
                          Authenticate
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
