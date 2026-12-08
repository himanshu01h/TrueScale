import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Award,
  CalendarClock,
  ClipboardCheck,
  Download,
  MapPin,
  Search,
  ShieldAlert,
  Upload,
} from 'lucide-react';
import { CertificateModal } from '../components/CertificateModal';
import { DashboardShell, type NavTabItem } from '../components/DashboardShell';
import { useAuth } from '../context/AuthContext';
import type { ApplicationRecord, AttachmentItem, CertificateRecord, EnforcementLog } from '../types';
import { downloadCsv } from '../utils/csv';

interface LmoOverviewResponse {
  assignedApplications: ApplicationRecord[];
  certificates: CertificateRecord[];
  enforcementLogs: EnforcementLog[];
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

export function LmoDashboard() {
  const { user, apiFetch } = useAuth();
  const [activeTab, setActiveTab] = useState('queue');
  const [fieldMobileMode, setFieldMobileMode] = useState(false);
  const [data, setData] = useState<LmoOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCert, setSelectedCert] = useState<CertificateRecord | null>(null);

  // Schedule state
  const [schedulingApp, setSchedulingApp] = useState<ApplicationRecord | null>(null);
  const [schedDate, setSchedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [schedSlot, setSchedSlot] = useState('10:00 AM - 12:00 PM');

  // Inspection state
  const [inspectingApp, setInspectingApp] = useState<ApplicationRecord | null>(null);
  const [refStandard, setRefStandard] = useState('F1/M1 Class Certified Reference Weights');
  const [zeroError, setZeroError] = useState('0.000 g');
  const [load25, setLoad25] = useState('Pass (±0.5e)');
  const [load50, setLoad50] = useState('Pass (±1.0e)');
  const [load100, setLoad100] = useState('Pass (±1.0e)');
  const [eccentricity, setEccentricity] = useState('Within MPE');
  const [sealIntegrity, setSealIntegrity] = useState('Lead & Wire Seal Intact / Stamped');
  const [gpsCoords, setGpsCoords] = useState('');
  const [observations, setObservations] = useState('');
  const [verdict, setVerdict] = useState<'Approved' | 'Rejected'>('Approved');
  const [inspectFiles, setInspectFiles] = useState<Array<{ file_name: string; mime_type: string; attachment_kind: 'inspection_photo' | 'seal_photo'; data_url: string }>>([]);

  // Enforcement form
  const [traderName, setTraderName] = useState('');
  const [enfLocation, setEnfLocation] = useState('');
  const [violationType, setViolationType] = useState('Unverified Weighing Instrument');
  const [actionTaken, setActionTaken] = useState('Notice Issued & Seizure');
  const [penaltyAmount, setPenaltyAmount] = useState('5000');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiFetch<LmoOverviewResponse>('/api/lmo/overview');
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load LMO console.');
    } finally {
      setLoading(false);
    }
  }, [apiFetch]);

  useEffect(() => {
    if (user?.role === 'lmo') {
      void loadData();
    }
  }, [user, loadData]);

  const handleScheduleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!schedulingApp) return;
    try {
      await apiFetch(`/api/lmo/applications/${schedulingApp.id}/schedule`, {
        method: 'POST',
        body: JSON.stringify({ scheduled_date: schedDate, scheduled_slot: schedSlot }),
      });
      setToast(`Scheduled ${schedulingApp.application_number} for ${schedDate} (${schedSlot}).`);
      setSchedulingApp(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Scheduling failed.');
    }
  };

  const handleCaptureGps = () => {
    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setGpsCoords(`${pos.coords.latitude.toFixed(5)}, ${pos.coords.longitude.toFixed(5)}`);
        },
        () => {
          setGpsCoords('GPS Unavailable — Field Site Verified');
        }
      );
    }
  };

  const handleInspectFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setError('Inspection photo must be <= 2MB.');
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
            attachment_kind: 'seal_photo',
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
        `/api/lmo/applications/${inspectingApp.id}/inspect`,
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
          ? `Approved & stamped! Digital QR Certificate ${res.certificate_number} generated.`
          : `Application ${inspectingApp.application_number} marked as Rejected.`
      );
      setInspectingApp(null);
      setObservations('');
      setInspectFiles([]);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to record inspection.');
    }
  };

  const handleEnforcementSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/lmo/enforcement', {
        method: 'POST',
        body: JSON.stringify({
          trader_name: traderName,
          location: enfLocation,
          violation_type: violationType,
          action_taken: actionTaken,
          penalty_amount: Number(penaltyAmount) || 0,
        }),
      });
      setTraderName('');
      setEnfLocation('');
      setToast('Enforcement inspection logged.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to log enforcement activity.');
    }
  };

  const handleUpdateEnforcementStatus = async (id: number, status: 'Compounded' | 'Resolved') => {
    await apiFetch(`/api/lmo/enforcement/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    await loadData();
  };

  const pendingCount =
    data?.assignedApplications.filter((a) => a.status !== 'Verified & Certified' && a.status !== 'Rejected').length || 0;

  const tabs: NavTabItem[] = [
    { id: 'queue', label: 'Verification & Field Queue', icon: <CalendarClock className="w-4 h-4" />, badge: pendingCount },
    { id: 'certificates', label: 'Issued Certificates', icon: <Award className="w-4 h-4" /> },
    { id: 'enforcement', label: 'Enforcement Activities', icon: <ShieldAlert className="w-4 h-4" /> },
    { id: 'alerts', label: 'Expiry Watchlist', icon: <AlertTriangle className="w-4 h-4" />, badge: data?.expiringAlerts.length || 0 },
  ];

  const filteredCerts =
    data?.certificates.filter((c) =>
      `${c.certificate_number} ${c.instrument_name} ${c.owner_name || ''}`
        .toLowerCase()
        .includes(searchQuery.toLowerCase())
    ) || [];

  return (
    <DashboardShell
      expectedRole="lmo"
      portalSubtitle="State LMO Officer Console"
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
        <div className="p-8 text-center text-sm text-[#5b6982]">Loading LMO operational queue...</div>
      ) : (
        <>
          {activeTab === 'queue' && data && (
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl font-extrabold text-[#071b4e]">
                  {fieldMobileMode ? 'Field Officer Mobile Console' : 'LMO Verification & Inspection Queue'}
                </h1>
                <p className="text-sm text-[#3d4b63]">
                  Schedule inspections, record digital test observations, attach seal photos, and issue QR certificates.
                </p>
              </div>

              {/* KPI Row */}
              <div className={`grid gap-4 ${fieldMobileMode ? 'grid-cols-2' : 'grid-cols-2 lg:grid-cols-4'}`}>
                <div className="bg-white rounded-2xl border border-[#dce6f7] p-4">
                  <div className="text-xs font-semibold text-[#5b6982]">Pending Queue</div>
                  <div className="text-2xl font-extrabold text-[#1454b8] tabular-nums mt-1">{pendingCount}</div>
                </div>
                <div className="bg-white rounded-2xl border border-[#dce6f7] p-4">
                  <div className="text-xs font-semibold text-[#5b6982]">Certificates Stamped</div>
                  <div className="text-2xl font-extrabold text-emerald-700 tabular-nums mt-1">
                    {data.certificates.length}
                  </div>
                </div>
                <div className="bg-white rounded-2xl border border-[#dce6f7] p-4">
                  <div className="text-xs font-semibold text-[#5b6982]">Enforcement Cases</div>
                  <div className="text-2xl font-extrabold text-[#071b4e] tabular-nums mt-1">
                    {data.enforcementLogs.length}
                  </div>
                </div>
                <div className="bg-white rounded-2xl border border-[#dce6f7] p-4">
                  <div className="text-xs font-semibold text-[#5b6982]">Expiring Instruments</div>
                  <div className="text-2xl font-extrabold text-amber-600 tabular-nums mt-1">
                    {data.expiringAlerts.length}
                  </div>
                </div>
              </div>

              {/* Application Cards / Mobile Touch Queue */}
              {data.assignedApplications.length === 0 ? (
                <div className="bg-white rounded-2xl border border-[#dce6f7] p-8 text-center text-sm text-[#5b6982]">
                  No verification applications assigned to your LMO queue yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {data.assignedApplications.map((app) => {
                    const appAtts = data.attachments.filter((att) => att.application_id === app.id);
                    const isDone = app.status === 'Verified & Certified' || app.status === 'Rejected';
                    return (
                      <div
                        key={app.id}
                        className="bg-white rounded-2xl border border-[#dce6f7] p-5 space-y-3"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <div className="text-xs font-bold text-[#1454b8] tabular-nums">
                              {app.application_number} • {app.application_type}
                            </div>
                            <h3 className="text-base font-extrabold text-[#071b4e] mt-0.5">
                              {app.instrument_name} ({app.category})
                            </h3>
                            <div className="text-xs text-[#3d4b63] mt-1">
                              Applicant: <strong>{app.applicant_name}</strong> · Premises: {app.premises_address}
                            </div>
                            <div className="text-xs text-[#5b6982] tabular-nums mt-0.5">
                              Capacity: {app.capacity} · SN: {app.serial_number} ·{' '}
                              {app.scheduled_date
                                ? `Scheduled: ${app.scheduled_date} (${app.scheduled_slot})`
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
                                  Schedule Slot
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setInspectingApp(app)}
                                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#1454b8] text-white text-xs font-bold hover:bg-[#0e3f8f] cursor-pointer"
                                >
                                  <ClipboardCheck className="w-3.5 h-3.5" />
                                  Record Inspection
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
                <h1 className="text-2xl font-extrabold text-[#071b4e]">LMO Issued Certificates</h1>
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
                        'lmo-certificates.csv',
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
                  No certificates stamped yet.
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

          {activeTab === 'enforcement' && data && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-2xl font-extrabold text-[#071b4e]">Field Enforcement &amp; Inspections</h1>
                  <p className="text-sm text-[#3d4b63]">
                    Log market surveillance, short-weight seizures, compounding penalties, and compliance notices.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    downloadCsv(
                      'lmo-enforcement-report.csv',
                      ['Trader', 'Location', 'Violation', 'Action', 'Penalty', 'Status', 'Date'],
                      data.enforcementLogs.map((e) => [
                        e.trader_name,
                        e.location,
                        e.violation_type,
                        e.action_taken,
                        e.penalty_amount,
                        e.status,
                        e.logged_at.slice(0, 10),
                      ])
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#1454b8] text-[#1454b8] text-xs font-bold bg-white cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export Enforcement CSV
                </button>
              </div>

              <form
                onSubmit={handleEnforcementSubmit}
                className="bg-white rounded-2xl border border-[#dce6f7] p-6 space-y-4"
              >
                <h2 className="text-base font-extrabold text-[#071b4e]">Log New Enforcement Action</h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <input
                    type="text"
                    required
                    placeholder="Trader / Establishment Name"
                    value={traderName}
                    onChange={(e) => setTraderName(e.target.value)}
                    className="px-3.5 py-2.5 rounded-xl border border-[#d5e1f5] text-sm"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Market / Inspection Location"
                    value={enfLocation}
                    onChange={(e) => setEnfLocation(e.target.value)}
                    className="px-3.5 py-2.5 rounded-xl border border-[#d5e1f5] text-sm"
                  />
                  <select
                    value={violationType}
                    onChange={(e) => setViolationType(e.target.value)}
                    className="px-3.5 py-2.5 rounded-xl border border-[#d5e1f5] text-sm bg-white"
                  >
                    <option>Unverified Weighing Instrument</option>
                    <option>Expired Stamping Certificate</option>
                    <option>Short Weight / Measure Delivery</option>
                    <option>Broken / Tampered Lead Seal</option>
                    <option>Non-Standard Weight Usage</option>
                  </select>
                  <input
                    type="text"
                    required
                    placeholder="Action Taken"
                    value={actionTaken}
                    onChange={(e) => setActionTaken(e.target.value)}
                    className="px-3.5 py-2.5 rounded-xl border border-[#d5e1f5] text-sm"
                  />
                  <input
                    type="number"
                    min="0"
                    placeholder="Compounding Fee (INR)"
                    value={penaltyAmount}
                    onChange={(e) => setPenaltyAmount(e.target.value)}
                    className="px-3.5 py-2.5 rounded-xl border border-[#d5e1f5] text-sm tabular-nums"
                  />
                </div>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-full bg-[#1454b8] text-white text-sm font-semibold hover:bg-[#0e3f8f] cursor-pointer"
                >
                  Record Enforcement Notice
                </button>
              </form>

              <div className="bg-white rounded-2xl border border-[#dce6f7] overflow-hidden">
                {data.enforcementLogs.length === 0 ? (
                  <div className="p-8 text-center text-sm text-[#5b6982]">No enforcement cases logged yet.</div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-[#f5f9ff] text-xs font-bold text-[#3d4b63]">
                        <tr>
                          <th className="px-4 py-3">Trader &amp; Location</th>
                          <th className="px-4 py-3">Violation</th>
                          <th className="px-4 py-3">Action Taken</th>
                          <th className="px-4 py-3 text-right">Fee (INR)</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3 text-right">Update</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#edf2fa]">
                        {data.enforcementLogs.map((log) => (
                          <tr key={log.id}>
                            <td className="px-4 py-3">
                              <div className="font-bold text-[#071b4e]">{log.trader_name}</div>
                              <div className="text-xs text-[#5b6982]">{log.location}</div>
                            </td>
                            <td className="px-4 py-3 text-xs font-semibold">{log.violation_type}</td>
                            <td className="px-4 py-3 text-xs">{log.action_taken}</td>
                            <td className="px-4 py-3 text-xs font-bold text-right tabular-nums">
                              {log.penalty_amount.toLocaleString()}
                            </td>
                            <td className="px-4 py-3 text-xs font-bold">{log.status}</td>
                            <td className="px-4 py-3 text-right space-x-2">
                              {log.status === 'Open' && (
                                <button
                                  type="button"
                                  onClick={() => void handleUpdateEnforcementStatus(log.id, 'Compounded')}
                                  className="text-xs font-semibold text-[#1454b8] hover:underline cursor-pointer"
                                >
                                  Mark Compounded
                                </button>
                              )}
                              {log.status !== 'Resolved' && (
                                <button
                                  type="button"
                                  onClick={() => void handleUpdateEnforcementStatus(log.id, 'Resolved')}
                                  className="text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
                                >
                                  Resolve
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'alerts' && data && (
            <div className="bg-white rounded-2xl border border-[#dce6f7] p-6 space-y-4">
              <h2 className="text-lg font-extrabold text-[#071b4e]">Expiring &amp; Overdue Stamped Instruments</h2>
              {data.expiringAlerts.length === 0 ? (
                <p className="text-sm text-[#5b6982]">All instruments certified by you are currently within validity.</p>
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

      {/* Schedule Modal */}
      {schedulingApp && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleScheduleSubmit}
            className="bg-white rounded-2xl max-w-md w-full p-6 border border-[#dce6f7] space-y-4"
          >
            <h3 className="text-lg font-extrabold text-[#071b4e]">
              Schedule Verification — {schedulingApp.application_number}
            </h3>
            <div>
              <label className="block text-xs font-bold text-[#3d4b63] mb-1">Inspection Date</label>
              <input
                type="date"
                value={schedDate}
                onChange={(e) => setSchedDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#d5e1f5] text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#3d4b63] mb-1">Time Slot</label>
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
                Confirm Schedule
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Inspection Observations Modal */}
      {inspectingApp && (
        <div className="fixed inset-0 z-50 bg-slate-900/55 flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleInspectionSubmit}
            className="bg-white rounded-2xl max-w-2xl w-full p-6 border border-[#dce6f7] space-y-4 my-6"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-extrabold text-[#071b4e]">
                  Digital Inspection Observations — {inspectingApp.application_number}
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
                Capture GPS
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#3d4b63] mb-1">Reference Standard Used</label>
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
                <label className="block text-xs font-bold text-[#3d4b63] mb-1">Eccentricity Result</label>
                <input
                  type="text"
                  value={eccentricity}
                  onChange={(e) => setEccentricity(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#d5e1f5] text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#3d4b63] mb-1">Seal Integrity</label>
                <input
                  type="text"
                  value={sealIntegrity}
                  onChange={(e) => setSealIntegrity(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#d5e1f5] text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#3d4b63] mb-1">GPS / Site Coordinates</label>
                <input
                  type="text"
                  placeholder="Lat, Long or Premises tag"
                  value={gpsCoords}
                  onChange={(e) => setGpsCoords(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#d5e1f5] text-sm tabular-nums"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#3d4b63] mb-1">Inspection Observations &amp; Remarks</label>
              <textarea
                rows={2}
                required
                placeholder="Enter test observations, MPE compliance, and stamping notes..."
                value={observations}
                onChange={(e) => setObservations(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#d5e1f5] text-sm"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 bg-[#f5f9ff] p-3 rounded-xl border border-[#dce6f7]">
              <label className="inline-flex items-center gap-2 text-xs font-bold text-[#1454b8] cursor-pointer">
                <Upload className="w-4 h-4" />
                Attach Field / Seal Photo
                <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={handleInspectFile} />
              </label>
              <span className="text-xs text-[#5b6982]">{inspectFiles.length} photo(s) attached</span>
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
                Approve &amp; Issue QR Certificate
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
                Reject / Non-Compliant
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
                Finalize &amp; Submit Inspection
              </button>
            </div>
          </form>
        </div>
      )}

      {selectedCert && <CertificateModal certificate={selectedCert} onClose={() => setSelectedCert(null)} />}
    </DashboardShell>
  );
}
