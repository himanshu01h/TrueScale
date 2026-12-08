import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Award,
  CalendarClock,
  ClipboardCheck,
  Download,
  MapPin,
  Search,
  Upload,
} from 'lucide-react';
import { CertificateModal } from '../components/CertificateModal';
import { DashboardShell, type NavTabItem } from '../components/DashboardShell';
import { useAuth } from '../context/AuthContext';
import type { ApplicationRecord, AttachmentItem, CertificateRecord } from '../types';
import { downloadCsv } from '../utils/csv';

interface GatcOverviewResponse {
  assignedApplications: ApplicationRecord[];
  certificates: CertificateRecord[];
  attachments: AttachmentItem[];
  expiringAlerts: Array<{
    instrument_code: string;
    name: string;
    category: string;
    valid_until: string;
    lifecycle_status: string;
    district: string;
  }>;
}

export function GatcDashboard() {
  const { user, apiFetch } = useAuth();
  const [activeTab, setActiveTab] = useState('queue');
  const [fieldMobileMode, setFieldMobileMode] = useState(false);
  const [data, setData] = useState<GatcOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCert, setSelectedCert] = useState<CertificateRecord | null>(null);

  // Calibration slot scheduling
  const [schedulingApp, setSchedulingApp] = useState<ApplicationRecord | null>(null);
  const [schedDate, setSchedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [schedSlot, setSchedSlot] = useState('10:00 AM - 12:00 PM');

  // Calibration & test-bench inspection state
  const [inspectingApp, setInspectingApp] = useState<ApplicationRecord | null>(null);
  const [refStandard, setRefStandard] = useState('NABL Traceable E2/F1 Primary Mass Standard');
  const [zeroError, setZeroError] = useState('0.000 g');
  const [load25, setLoad25] = useState('Pass (±0.5e)');
  const [load50, setLoad50] = useState('Pass (±1.0e)');
  const [load100, setLoad100] = useState('Pass (±1.0e)');
  const [eccentricity, setEccentricity] = useState('Within MPE (OIML R76)');
  const [sealIntegrity, setSealIntegrity] = useState('GATC Calibration Seal & Hologram Applied');
  const [gpsCoords, setGpsCoords] = useState('GATC Test Bench Bay #1');
  const [observations, setObservations] = useState('');
  const [verdict, setVerdict] = useState<'Approved' | 'Rejected'>('Approved');
  const [inspectFiles, setInspectFiles] = useState<
    Array<{ file_name: string; mime_type: string; attachment_kind: 'inspection_photo' | 'seal_photo'; data_url: string }>
  >([]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiFetch<GatcOverviewResponse>('/api/gatc/overview');
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load GATC officer workspace.');
    } finally {
      setLoading(false);
    }
  }, [apiFetch]);

  useEffect(() => {
    if (user?.role === 'gatc') {
      void loadData();
    }
  }, [user, loadData]);

  const handleScheduleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!schedulingApp) return;
    setError('');
    try {
      await apiFetch(`/api/gatc/applications/${schedulingApp.id}/schedule`, {
        method: 'POST',
        body: JSON.stringify({ scheduled_date: schedDate, scheduled_slot: schedSlot }),
      });
      setToast(`Calibration bay booked for ${schedulingApp.application_number} on ${schedDate} (${schedSlot}).`);
      setSchedulingApp(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to book calibration slot.');
    }
  };

  const handleCaptureGps = () => {
    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setGpsCoords(`${pos.coords.latitude.toFixed(5)}, ${pos.coords.longitude.toFixed(5)}`);
        },
        () => {
          setGpsCoords('GATC Accredited Test Lab');
        }
      );
    }
  };

  const handleInspectFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setError('Calibration photo/document must be <= 2MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setInspectFiles((prev) => [
          ...prev.slice(0, 2),
          {
            file_name: file.name,
            mime_type: file.type || 'image/jpeg',
            attachment_kind: 'inspection_photo',
            data_url: reader.result as string,
          },
        ]);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleInspectionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inspectingApp) return;
    setError('');
    try {
      const res = await apiFetch<{ verdict: string; certificate_number?: string }>(
        `/api/gatc/applications/${inspectingApp.id}/inspect`,
        {
          method: 'POST',
          body: JSON.stringify({
            reference_standard: refStandard,
            zero_error: zeroError,
            load_test_25: load25,
            load_test_50: load50,
            load_test_100: load100,
            eccentricity_result: eccentricity,
            seal_integrity: sealIntegrity,
            gps_coordinates: gpsCoords,
            field_mode: fieldMobileMode,
            observations,
            verdict,
            attachments: inspectFiles,
          }),
        }
      );
      setToast(
        res.certificate_number
          ? `Calibration verified! QR Certificate ${res.certificate_number} issued.`
          : `Application ${inspectingApp.application_number} marked as Rejected.`
      );
      setInspectingApp(null);
      setObservations('');
      setInspectFiles([]);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to record calibration results.');
    }
  };

  const pendingCount =
    data?.assignedApplications.filter((a) => a.status !== 'Verified & Certified' && a.status !== 'Rejected').length || 0;

  const tabs: NavTabItem[] = [
    { id: 'queue', label: 'Calibration & Test Queue', icon: <CalendarClock className="w-4 h-4" />, badge: pendingCount },
    { id: 'certificates', label: 'GATC Certificates', icon: <Award className="w-4 h-4" /> },
    {
      id: 'alerts',
      label: 'Expiry Watchlist',
      icon: <AlertTriangle className="w-4 h-4" />,
      badge: data?.expiringAlerts.length || 0,
    },
  ];

  const filteredCerts =
    data?.certificates.filter((c) =>
      `${c.certificate_number} ${c.instrument_name} ${c.owner_name || ''}`
        .toLowerCase()
        .includes(searchQuery.toLowerCase())
    ) || [];

  return (
    <DashboardShell
      expectedRole="gatc"
      portalSubtitle="GATC Test Centre Console"
      tabs={tabs}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      fieldMobileMode={fieldMobileMode}
      onToggleFieldMobileMode={() => setFieldMobileMode((v) => !v)}
    >
      {error && (
        <div className="mb-4 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm font-semibold text-red-700">
          {error}
        </div>
      )}
      {toast && (
        <div className="mb-4 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm font-semibold text-emerald-800 flex items-center justify-between">
          <span>{toast}</span>
          <button type="button" onClick={() => setToast('')} className="text-xs underline cursor-pointer">
            Dismiss
          </button>
        </div>
      )}

      {loading && !data ? (
        <div className="p-8 text-center text-sm text-[#5b6982]">Loading GATC calibration queue...</div>
      ) : (
        <>
          {activeTab === 'queue' && data && (
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl font-extrabold text-[#071b4e]">
                  {fieldMobileMode ? 'GATC Field & Mobile Test Bench' : 'GATC Calibration & Verification Queue'}
                </h1>
                <p className="text-sm text-[#3d4b63]">
                  Schedule calibration bays, log traceable load &amp; eccentricity test results, and issue QR-authenticated certificates.
                </p>
              </div>

              <div className={`grid gap-4 ${fieldMobileMode ? 'grid-cols-2' : 'grid-cols-2 lg:grid-cols-3'}`}>
                <div className="bg-white rounded-2xl border border-[#dce6f7] p-4">
                  <div className="text-xs font-semibold text-[#5b6982]">Active Test Queue</div>
                  <div className="text-2xl font-extrabold text-[#1454b8] tabular-nums mt-1">{pendingCount}</div>
                </div>
                <div className="bg-white rounded-2xl border border-[#dce6f7] p-4">
                  <div className="text-xs font-semibold text-[#5b6982]">GATC Certificates Issued</div>
                  <div className="text-2xl font-extrabold text-emerald-700 tabular-nums mt-1">
                    {data.certificates.length}
                  </div>
                </div>
                <div className="bg-white rounded-2xl border border-[#dce6f7] p-4 col-span-2 lg:col-span-1">
                  <div className="text-xs font-semibold text-[#5b6982]">Expiring Instruments</div>
                  <div className="text-2xl font-extrabold text-amber-600 tabular-nums mt-1">
                    {data.expiringAlerts.length}
                  </div>
                </div>
              </div>

              {data.assignedApplications.length === 0 ? (
                <div className="bg-white rounded-2xl border border-[#dce6f7] p-8 text-center text-sm text-[#5b6982]">
                  No Calibration &amp; Stamping or allocated applications in your GATC queue yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {data.assignedApplications.map((app) => {
                    const appAtts = data.attachments.filter((att) => att.application_id === app.id);
                    const isDone = app.status === 'Verified & Certified' || app.status === 'Rejected';
                    return (
                      <div key={app.id} className="bg-white rounded-2xl border border-[#dce6f7] p-5 space-y-3">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <div className="text-xs font-bold text-[#1454b8] tabular-nums">
                              {app.application_number} • {app.application_type}
                            </div>
                            <h3 className="text-base font-extrabold text-[#071b4e] mt-0.5">
                              {app.instrument_name} ({app.category})
                            </h3>
                            <div className="text-xs text-[#3d4b63] mt-1">
                              Applicant: <strong>{app.applicant_name}</strong> · Location: {app.premises_address}
                            </div>
                            <div className="text-xs text-[#5b6982] tabular-nums mt-0.5">
                              Capacity: {app.capacity} · Class: {app.accuracy_class} · SN: {app.serial_number} ·{' '}
                              {app.scheduled_date
                                ? `Slot: ${app.scheduled_date} (${app.scheduled_slot})`
                                : `Preferred: ${app.preferred_date}`}
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`px-3 py-1 rounded-full text-xs font-bold ${
                                app.status === 'Verified & Certified'
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : app.status === 'Rejected'
                                  ? 'bg-red-50 text-red-700'
                                  : 'bg-[#eef4fd] text-[#1454b8]'
                              }`}
                            >
                              {app.status}
                            </span>
                            {!isDone && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => setSchedulingApp(app)}
                                  className="px-4 py-2 rounded-full border border-[#1454b8] text-[#1454b8] text-xs font-bold hover:bg-[#f0f6ff] cursor-pointer"
                                >
                                  Schedule Calibration
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setInspectingApp(app)}
                                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#1454b8] text-white text-xs font-bold hover:bg-[#0e3f8f] cursor-pointer"
                                >
                                  <ClipboardCheck className="w-3.5 h-3.5" />
                                  Record Test Bench
                                </button>
                              </>
                            )}
                          </div>
                        </div>

                        {appAtts.length > 0 && (
                          <div className="flex flex-wrap gap-2 pt-2 border-t border-[#edf2fa]">
                            {appAtts.map((att) => (
                              <a
                                key={att.id}
                                href={att.data_url}
                                target="_blank"
                                rel="noreferrer"
                                className="px-2.5 py-1 rounded-lg bg-[#f5f9ff] border border-[#dce6f7] text-xs font-semibold text-[#1454b8] hover:underline"
                              >
                                {att.file_name} ({att.attachment_kind.replace('_', ' ')})
                              </a>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activeTab === 'certificates' && data && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <h1 className="text-2xl font-extrabold text-[#071b4e]">GATC Certified Instruments</h1>
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <Search className="w-4 h-4 text-[#5b6982] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Search certificate..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-9 pr-4 py-2 rounded-full border border-[#d5e1f5] bg-white text-sm"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      downloadCsv(
                        'gatc-certificates.csv',
                        ['Certificate No', 'Instrument', 'Owner', 'Issued', 'Valid Until', 'Status'],
                        filteredCerts.map((c) => [
                          c.certificate_number,
                          c.instrument_name,
                          c.owner_name || '',
                          c.issued_at.slice(0, 10),
                          c.valid_until.slice(0, 10),
                          c.status,
                        ])
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#1454b8] text-[#1454b8] text-xs font-bold bg-white cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Export CSV
                  </button>
                </div>
              </div>

              {filteredCerts.length === 0 ? (
                <div className="bg-white rounded-2xl border border-[#dce6f7] p-8 text-center text-sm text-[#5b6982]">
                  No GATC certificates issued yet.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filteredCerts.map((cert) => (
                    <div
                      key={cert.id}
                      className="bg-white rounded-2xl border border-[#dce6f7] p-5 flex items-center justify-between gap-4"
                    >
                      <div>
                        <div className="text-xs font-bold text-[#1454b8] tabular-nums">{cert.certificate_number}</div>
                        <div className="text-base font-extrabold text-[#071b4e]">{cert.instrument_name}</div>
                        <div className="text-xs text-[#5b6982] tabular-nums">
                          Owner: {cert.owner_name} · Valid Until {cert.valid_until.slice(0, 10)}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedCert({
                            ...cert,
                            issued_by_name: user?.name,
                            issued_by_org: user?.organization,
                          })
                        }
                        className="px-4 py-2 rounded-full bg-[#1454b8] text-white text-xs font-bold hover:bg-[#0e3f8f] cursor-pointer"
                      >
                        Print / QR
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'alerts' && data && (
            <div className="bg-white rounded-2xl border border-[#dce6f7] p-6 space-y-4">
              <h2 className="text-lg font-extrabold text-[#071b4e]">Expiring &amp; Due Re-Calibration Watchlist</h2>
              {data.expiringAlerts.length === 0 ? (
                <p className="text-sm text-[#5b6982]">All instruments calibrated by your centre are within validity.</p>
              ) : (
                <div className="divide-y divide-[#edf2fa]">
                  {data.expiringAlerts.map((item) => (
                    <div key={item.instrument_code} className="py-3 flex items-center justify-between">
                      <div>
                        <div className="font-bold text-sm text-[#071b4e]">
                          {item.name} ({item.instrument_code})
                        </div>
                        <div className="text-xs text-[#5b6982]">
                          {item.category} · District: {item.district}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-xs font-bold text-amber-700">{item.lifecycle_status.replace('_', ' ')}</div>
                        <div className="text-xs text-[#5b6982] tabular-nums">Due: {item.valid_until.slice(0, 10)}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* Schedule Calibration Modal */}
      {schedulingApp && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleScheduleSubmit}
            className="bg-white rounded-2xl max-w-md w-full p-6 border border-[#dce6f7] space-y-4"
          >
            <h3 className="text-lg font-extrabold text-[#071b4e]">
              Book GATC Calibration Slot — {schedulingApp.application_number}
            </h3>
            <div>
              <label className="block text-xs font-bold text-[#3d4b63] mb-1">Calibration Date</label>
              <input
                type="date"
                value={schedDate}
                onChange={(e) => setSchedDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#d5e1f5] text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#3d4b63] mb-1">Lab / Field Slot</label>
              <select
                value={schedSlot}
                onChange={(e) => setSchedSlot(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#d5e1f5] text-sm bg-white"
              >
                <option>10:00 AM - 12:00 PM</option>
                <option>12:30 PM - 02:30 PM</option>
                <option>03:00 PM - 05:00 PM</option>
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSchedulingApp(null)}
                className="px-4 py-2 rounded-full border border-[#dce6f7] text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-full bg-[#1454b8] text-white text-xs font-bold cursor-pointer"
              >
                Confirm Booking
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Calibration Test-Bench Modal */}
      {inspectingApp && (
        <div className="fixed inset-0 z-50 bg-slate-900/55 flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleInspectionSubmit}
            className="bg-white rounded-2xl max-w-2xl w-full p-6 border border-[#dce6f7] space-y-4 my-6"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-extrabold text-[#071b4e]">
                  GATC Calibration Observations — {inspectingApp.application_number}
                </h3>
                <p className="text-xs text-[#5b6982]">
                  {inspectingApp.instrument_name} · Capacity: {inspectingApp.capacity}
                </p>
              </div>
              <button
                type="button"
                onClick={handleCaptureGps}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#eef4fd] text-[#1454b8] text-xs font-bold cursor-pointer"
              >
                <MapPin className="w-3.5 h-3.5" />
                Tag Location
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#3d4b63] mb-1">Traceable Reference Standard</label>
                <input
                  type="text"
                  value={refStandard}
                  onChange={(e) => setRefStandard(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#d5e1f5] text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#3d4b63] mb-1">Zero-Load Error</label>
                <input
                  type="text"
                  value={zeroError}
                  onChange={(e) => setZeroError(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#d5e1f5] text-sm tabular-nums"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#3d4b63] mb-1">25% Load Test</label>
                <input
                  type="text"
                  value={load25}
                  onChange={(e) => setLoad25(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#d5e1f5] text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#3d4b63] mb-1">50% Load Test</label>
                <input
                  type="text"
                  value={load50}
                  onChange={(e) => setLoad50(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#d5e1f5] text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#3d4b63] mb-1">100% Load Test</label>
                <input
                  type="text"
                  value={load100}
                  onChange={(e) => setLoad100(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#d5e1f5] text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#3d4b63] mb-1">Eccentricity / Repeatability</label>
                <input
                  type="text"
                  value={eccentricity}
                  onChange={(e) => setEccentricity(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#d5e1f5] text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#3d4b63] mb-1">Calibration Seal &amp; Hologram</label>
                <input
                  type="text"
                  value={sealIntegrity}
                  onChange={(e) => setSealIntegrity(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#d5e1f5] text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#3d4b63] mb-1">Bench / GPS Tag</label>
                <input
                  type="text"
                  value={gpsCoords}
                  onChange={(e) => setGpsCoords(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#d5e1f5] text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#3d4b63] mb-1">Calibration Remarks &amp; Uncertainty</label>
              <textarea
                rows={2}
                required
                placeholder="Enter measurement uncertainty, OIML tolerance compliance, and test bench remarks..."
                value={observations}
                onChange={(e) => setObservations(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#d5e1f5] text-sm"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 bg-[#f5f9ff] p-3 rounded-xl border border-[#dce6f7]">
              <label className="inline-flex items-center gap-2 text-xs font-bold text-[#1454b8] cursor-pointer">
                <Upload className="w-4 h-4" />
                Attach Calibration Sheet / Photo
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,application/pdf"
                  className="hidden"
                  onChange={handleInspectFile}
                />
              </label>
              <span className="text-xs text-[#5b6982]">{inspectFiles.length} file(s) attached</span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setVerdict('Approved')}
                className={`py-2.5 rounded-xl text-xs font-bold border cursor-pointer ${
                  verdict === 'Approved'
                    ? 'bg-emerald-50 border-emerald-500 text-emerald-800'
                    : 'bg-white border-[#dce6f7] text-[#3d4b63]'
                }`}
              >
                Pass &amp; Issue QR Certificate
              </button>
              <button
                type="button"
                onClick={() => setVerdict('Rejected')}
                className={`py-2.5 rounded-xl text-xs font-bold border cursor-pointer ${
                  verdict === 'Rejected'
                    ? 'bg-red-50 border-red-500 text-red-800'
                    : 'bg-white border-[#dce6f7] text-[#3d4b63]'
                }`}
              >
                Fail / Reject Calibration
              </button>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setInspectingApp(null)}
                className="px-4 py-2 rounded-full border border-[#dce6f7] text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-6 py-2 rounded-full bg-[#1454b8] text-white text-xs font-bold hover:bg-[#0e3f8f] cursor-pointer"
              >
                Submit Calibration Record
              </button>
            </div>
          </form>
        </div>
      )}

      {selectedCert && <CertificateModal certificate={selectedCert} onClose={() => setSelectedCert(null)} />}
    </DashboardShell>
  );
}
