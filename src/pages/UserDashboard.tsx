import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Bell,
  CheckCircle2,
  Download,
  FilePlus2,
  Gauge,
  Plus,
  Search,
  Upload,
  UserCheck,
} from 'lucide-react';
import { CertificateModal } from '../components/CertificateModal';
import { DashboardShell, type NavTabItem } from '../components/DashboardShell';
import { useAuth } from '../context/AuthContext';
import type { AlertItem, ApplicationRecord, AttachmentItem, CertificateRecord, Instrument, PortalUser } from '../types';
import { downloadCsv } from '../utils/csv';

interface UserOverviewResponse {
  instruments: Instrument[];
  applications: ApplicationRecord[];
  certificates: CertificateRecord[];
  alerts: AlertItem[];
  attachments: AttachmentItem[];
}

export function UserDashboard() {
  const { user, updateUser, apiFetch } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [data, setData] = useState<UserOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCert, setSelectedCert] = useState<CertificateRecord | null>(null);

  // Register Instrument form
  const [instName, setInstName] = useState('');
  const [instCategory, setInstCategory] = useState('Electronic Weighing Scale');
  const [instMake, setInstMake] = useState('');
  const [instModel, setInstModel] = useState('');
  const [instSerial, setInstSerial] = useState('');
  const [instCapacity, setInstCapacity] = useState('');
  const [instClass, setInstClass] = useState('Class III');
  const [instAddress, setInstAddress] = useState('');
  const [instDistrict, setInstDistrict] = useState('');
  const [submittingInst, setSubmittingInst] = useState(false);

  // Submit Verification Application form
  const [appInstId, setAppInstId] = useState<string>('');
  const [appType, setAppType] = useState<'Initial Verification' | 'Re-Verification' | 'Calibration & Stamping'>('Initial Verification');
  const [appDate, setAppDate] = useState(() => new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10));
  const [appAddress, setAppAddress] = useState('');
  const [appNotes, setAppNotes] = useState('');
  const [appFiles, setAppFiles] = useState<Array<{ file_name: string; mime_type: string; attachment_kind: 'instrument_photo' | 'supporting_doc'; data_url: string }>>([]);
  const [submittingApp, setSubmittingApp] = useState(false);
  const [toast, setToast] = useState('');

  // Profile form
  const [profName, setProfName] = useState(user?.name || '');
  const [profPhone, setProfPhone] = useState(user?.phone || '');
  const [profOrg, setProfOrg] = useState(user?.organization || '');
  const [profAddress, setProfAddress] = useState(user?.address || '');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiFetch<UserOverviewResponse>('/api/user/overview');
      setData(res);
      if (res.instruments.length > 0 && !appInstId) {
        setAppInstId(String(res.instruments[0].id));
        setAppAddress(res.instruments[0].premises_address);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  }, [apiFetch, appInstId]);

  useEffect(() => {
    if (user?.role === 'user') {
      void loadData();
    }
  }, [user, loadData]);

  const handleRegisterInstrument = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingInst(true);
    setError('');
    try {
      const res = await apiFetch<{ instrument: Instrument }>('/api/user/instruments', {
        method: 'POST',
        body: JSON.stringify({
          name: instName,
          category: instCategory,
          make: instMake,
          model: instModel,
          serial_number: instSerial,
          capacity: instCapacity,
          accuracy_class: instClass,
          premises_address: instAddress,
          district: instDistrict,
        }),
      });
      setInstName('');
      setInstMake('');
      setInstModel('');
      setInstSerial('');
      setInstCapacity('');
      setInstAddress('');
      setInstDistrict('');
      setAppInstId(String(res.instrument.id));
      setAppAddress(res.instrument.premises_address);
      setToast(`Instrument ${res.instrument.instrument_code} registered.`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to register instrument.');
    } finally {
      setSubmittingInst(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, kind: 'instrument_photo' | 'supporting_doc') => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setError('Attachment must be 2MB or smaller.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAppFiles((prev) => [
          ...prev.slice(0, 3),
          {
            file_name: file.name,
            mime_type: file.type || 'application/octet-stream',
            attachment_kind: kind,
            data_url: reader.result as string,
          },
        ]);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmitApplication = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!appInstId) {
      setError('Please register or select an instrument first.');
      return;
    }
    setSubmittingApp(true);
    setError('');
    try {
      const res = await apiFetch<{ application_number: string }>('/api/user/applications', {
        method: 'POST',
        body: JSON.stringify({
          instrument_id: Number(appInstId),
          application_type: appType,
          preferred_date: appDate,
          premises_address: appAddress,
          notes: appNotes,
          attachments: appFiles,
        }),
      });
      setAppNotes('');
      setAppFiles([]);
      setToast(`Application ${res.application_number} submitted successfully.`);
      await loadData();
      setActiveTab('applications');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit application.');
    } finally {
      setSubmittingApp(false);
    }
  };

  const handleQuickReverify = (inst: Instrument) => {
    setAppInstId(String(inst.id));
    setAppType('Re-Verification');
    setAppAddress(inst.premises_address);
    setActiveTab('applications');
  };

  const handleViewCertificate = async (certNumber: string) => {
    try {
      const res = await apiFetch<{ certificate: CertificateRecord }>(`/api/user/certificates/${encodeURIComponent(certNumber)}`);
      setSelectedCert(res.certificate);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load certificate.');
    }
  };

  const handleMarkAlertRead = async (id: number) => {
    await apiFetch(`/api/user/alerts/${id}/read`, { method: 'POST' });
    await loadData();
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiFetch<{ user: PortalUser }>('/api/auth/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          name: profName,
          phone: profPhone,
          organization: profOrg,
          address: profAddress,
        }),
      });
      updateUser(res.user);
      setToast('Profile updated successfully.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update profile.');
    }
  };

  const unreadAlerts = data?.alerts.filter((a) => !a.is_read).length || 0;
  const expiringOrExpired =
    data?.instruments.filter((i) => i.lifecycle_status === 'expiring_soon' || i.lifecycle_status === 'expired') || [];

  const tabs: NavTabItem[] = [
    { id: 'overview', label: 'Overview & Alerts', icon: <Gauge className="w-4 h-4" />, badge: unreadAlerts },
    { id: 'instruments', label: 'My Instruments', icon: <Plus className="w-4 h-4" /> },
    { id: 'applications', label: 'Applications', icon: <FilePlus2 className="w-4 h-4" /> },
    { id: 'certificates', label: 'Digital Certificates', icon: <Award className="w-4 h-4" /> },
    { id: 'profile', label: 'Profile Settings', icon: <UserCheck className="w-4 h-4" /> },
  ];

  const filteredCerts =
    data?.certificates.filter((c) =>
      `${c.certificate_number} ${c.instrument_name} ${c.instrument_code}`
        .toLowerCase()
        .includes(searchQuery.toLowerCase())
    ) || [];

  return (
    <DashboardShell
      expectedRole="user"
      portalSubtitle="Stakeholder / User Console"
      tabs={tabs}
      activeTab={activeTab}
      onTabChange={setActiveTab}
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
        <div className="p-8 text-center text-sm text-[#5b6982]">Loading your Legal Metrology records...</div>
      ) : (
        <>
          {activeTab === 'overview' && data && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-extrabold text-[#071b4e]">Instrument Lifecycle Overview</h1>
                  <p className="text-sm text-[#3d4b63]">
                    Monitor verification validity, due dates, active applications, and digital certificates.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('applications')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#1454b8] text-white text-sm font-semibold hover:bg-[#0e3f8f] cursor-pointer"
                >
                  <FilePlus2 className="w-4 h-4" />
                  Apply for Verification
                </button>
              </div>

              {/* KPI Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white rounded-2xl border border-[#dce6f7] p-5">
                  <div className="text-xs font-semibold text-[#5b6982]">Registered Instruments</div>
                  <div className="text-2xl font-extrabold text-[#071b4e] mt-1 tabular-nums">
                    {data.instruments.length}
                  </div>
                </div>
                <div className="bg-white rounded-2xl border border-[#dce6f7] p-5">
                  <div className="text-xs font-semibold text-[#5b6982]">Verified &amp; Active</div>
                  <div className="text-2xl font-extrabold text-emerald-700 mt-1 tabular-nums">
                    {data.instruments.filter((i) => i.lifecycle_status === 'verified').length}
                  </div>
                </div>
                <div className="bg-white rounded-2xl border border-[#dce6f7] p-5">
                  <div className="text-xs font-semibold text-[#5b6982]">Expiring / Overdue</div>
                  <div className="text-2xl font-extrabold text-amber-600 mt-1 tabular-nums">
                    {expiringOrExpired.length}
                  </div>
                </div>
                <div className="bg-white rounded-2xl border border-[#dce6f7] p-5">
                  <div className="text-xs font-semibold text-[#5b6982]">Active Applications</div>
                  <div className="text-2xl font-extrabold text-[#1454b8] mt-1 tabular-nums">
                    {data.applications.filter((a) => a.status !== 'Verified & Certified' && a.status !== 'Rejected').length}
                  </div>
                </div>
              </div>

              {/* Expiring Due Dates Banner */}
              {expiringOrExpired.length > 0 && (
                <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 space-y-3">
                  <div className="flex items-center gap-2 text-sm font-extrabold text-amber-900">
                    <AlertTriangle className="w-5 h-5 text-amber-600" />
                    Re-Verification Due Alerts ({expiringOrExpired.length})
                  </div>
                  <div className="space-y-2">
                    {expiringOrExpired.map((inst) => (
                      <div
                        key={inst.id}
                        className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-xl border border-amber-200 px-4 py-3"
                      >
                        <div>
                          <div className="text-sm font-bold text-[#071b4e]">
                            {inst.name} ({inst.instrument_code})
                          </div>
                          <div className="text-xs text-[#5b6982] tabular-nums">
                            Status: {inst.lifecycle_status.replace('_', ' ')} • Valid Until: {inst.valid_until?.slice(0, 10) || 'N/A'}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleQuickReverify(inst)}
                          className="px-4 py-1.5 rounded-full bg-[#1454b8] text-white text-xs font-semibold hover:bg-[#0e3f8f] cursor-pointer"
                        >
                          Apply for Re-Verification
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Automated Alerts & Reminders */}
              <div className="bg-white rounded-2xl border border-[#dce6f7] p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-base font-extrabold text-[#071b4e] flex items-center gap-2">
                    <Bell className="w-4 h-4 text-[#1454b8]" />
                    Automated Alerts &amp; Notifications
                  </h2>
                </div>
                {data.alerts.length === 0 ? (
                  <p className="text-sm text-[#5b6982]">
                    No alerts yet. Automated reminders will appear here as you submit applications and approach re-verification due dates.
                  </p>
                ) : (
                  <div className="divide-y divide-[#edf2fa]">
                    {data.alerts.map((alert) => (
                      <div key={alert.id} className="py-3 flex items-start justify-between gap-4">
                        <div>
                          <div className="text-sm font-bold text-[#071b4e]">
                            {alert.title}
                            {!alert.is_read && (
                              <span className="ml-2 text-[11px] font-bold text-[#1454b8]">• New</span>
                            )}
                          </div>
                          <p className="text-xs text-[#3d4b63] mt-0.5">{alert.message}</p>
                          <div className="text-[11px] text-[#5b6982] mt-1 tabular-nums">
                            {alert.created_at.slice(0, 16).replace('T', ' ')}
                          </div>
                        </div>
                        {!alert.is_read && (
                          <button
                            type="button"
                            onClick={() => void handleMarkAlertRead(alert.id)}
                            className="text-xs font-semibold text-[#1454b8] hover:underline shrink-0 cursor-pointer"
                          >
                            Mark Read
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'instruments' && data && (
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl font-extrabold text-[#071b4e]">Weighing &amp; Measuring Instruments</h1>
                <p className="text-sm text-[#3d4b63]">
                  Register instruments used in trade or protection to manage initial verification and periodic re-verification.
                </p>
              </div>

              {/* Add Instrument Form */}
              <form
                onSubmit={handleRegisterInstrument}
                className="bg-white rounded-2xl border border-[#dce6f7] p-6 space-y-4"
              >
                <h2 className="text-base font-extrabold text-[#071b4e]">Register New Instrument</h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <input
                    type="text"
                    required
                    placeholder="Instrument Name (e.g. Platform Scale #1)"
                    value={instName}
                    onChange={(e) => setInstName(e.target.value)}
                    className="px-3.5 py-2.5 rounded-xl border border-[#d5e1f5] text-sm"
                  />
                  <select
                    value={instCategory}
                    onChange={(e) => setInstCategory(e.target.value)}
                    className="px-3.5 py-2.5 rounded-xl border border-[#d5e1f5] text-sm bg-white"
                  >
                    <option>Electronic Weighing Scale</option>
                    <option>Weighbridge</option>
                    <option>Fuel Dispenser</option>
                    <option>Calibration Weight</option>
                    <option>Flow Meter</option>
                    <option>Clinical Thermometer</option>
                    <option>Taximeter</option>
                  </select>
                  <select
                    value={instClass}
                    onChange={(e) => setInstClass(e.target.value)}
                    className="px-3.5 py-2.5 rounded-xl border border-[#d5e1f5] text-sm bg-white"
                  >
                    <option>Class I</option>
                    <option>Class II</option>
                    <option>Class III</option>
                    <option>Class IIII</option>
                    <option>Standard Weight M1</option>
                  </select>
                  <input
                    type="text"
                    required
                    placeholder="Make / Manufacturer"
                    value={instMake}
                    onChange={(e) => setInstMake(e.target.value)}
                    className="px-3.5 py-2.5 rounded-xl border border-[#d5e1f5] text-sm"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Model Number"
                    value={instModel}
                    onChange={(e) => setInstModel(e.target.value)}
                    className="px-3.5 py-2.5 rounded-xl border border-[#d5e1f5] text-sm"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Serial Number"
                    value={instSerial}
                    onChange={(e) => setInstSerial(e.target.value)}
                    className="px-3.5 py-2.5 rounded-xl border border-[#d5e1f5] text-sm"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Capacity (e.g. 30 kg, 60 MT)"
                    value={instCapacity}
                    onChange={(e) => setInstCapacity(e.target.value)}
                    className="px-3.5 py-2.5 rounded-xl border border-[#d5e1f5] text-sm"
                  />
                  <input
                    type="text"
                    required
                    placeholder="District / Zone"
                    value={instDistrict}
                    onChange={(e) => setInstDistrict(e.target.value)}
                    className="px-3.5 py-2.5 rounded-xl border border-[#d5e1f5] text-sm"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Installation Premises Address"
                    value={instAddress}
                    onChange={(e) => setInstAddress(e.target.value)}
                    className="px-3.5 py-2.5 rounded-xl border border-[#d5e1f5] text-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submittingInst}
                  className="px-6 py-2.5 rounded-full bg-[#1454b8] text-white text-sm font-semibold hover:bg-[#0e3f8f] cursor-pointer"
                >
                  {submittingInst ? 'Saving...' : 'Save Instrument'}
                </button>
              </form>

              {/* Instrument Table */}
              <div className="bg-white rounded-2xl border border-[#dce6f7] overflow-hidden">
                <div className="p-5 border-b border-[#edf2fa] flex items-center justify-between">
                  <h2 className="text-base font-extrabold text-[#071b4e]">Registered Instrument Inventory</h2>
                  <span className="text-xs font-semibold text-[#5b6982] tabular-nums">
                    {data.instruments.length} total
                  </span>
                </div>
                {data.instruments.length === 0 ? (
                  <div className="p-8 text-center text-sm text-[#5b6982]">
                    No instruments registered yet. Use the form above to add your first weighing or measuring instrument.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-[#f5f9ff] text-xs font-bold text-[#3d4b63]">
                        <tr>
                          <th className="px-4 py-3">Code</th>
                          <th className="px-4 py-3">Instrument</th>
                          <th className="px-4 py-3">Make / Serial</th>
                          <th className="px-4 py-3">Capacity</th>
                          <th className="px-4 py-3">Valid Until</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#edf2fa]">
                        {data.instruments.map((inst) => (
                          <tr key={inst.id} className="hover:bg-[#f9fbff]">
                            <td className="px-4 py-3 font-bold text-[#1454b8] tabular-nums">
                              {inst.instrument_code}
                            </td>
                            <td className="px-4 py-3">
                              <div className="font-bold text-[#071b4e]">{inst.name}</div>
                              <div className="text-xs text-[#5b6982]">{inst.category}</div>
                            </td>
                            <td className="px-4 py-3 text-xs">
                              {inst.make} {inst.model}
                              <div className="text-[#5b6982] tabular-nums">SN: {inst.serial_number}</div>
                            </td>
                            <td className="px-4 py-3 text-xs font-semibold tabular-nums">
                              {inst.capacity} · {inst.accuracy_class}
                            </td>
                            <td className="px-4 py-3 text-xs tabular-nums">
                              {inst.valid_until ? inst.valid_until.slice(0, 10) : 'Not Verified'}
                            </td>
                            <td className="px-4 py-3 text-xs font-bold">
                              <span
                                className={
                                  inst.lifecycle_status === 'verified'
                                    ? 'text-emerald-700'
                                    : inst.lifecycle_status === 'expiring_soon'
                                    ? 'text-amber-600'
                                    : inst.lifecycle_status === 'expired' || inst.lifecycle_status === 'rejected'
                                    ? 'text-red-600'
                                    : 'text-[#1454b8]'
                                }
                              >
                                {inst.lifecycle_status.replace('_', ' ')}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right">
                              <button
                                type="button"
                                onClick={() => {
                                  setAppInstId(String(inst.id));
                                  setAppType(inst.last_verified_at ? 'Re-Verification' : 'Initial Verification');
                                  setAppAddress(inst.premises_address);
                                  setActiveTab('applications');
                                }}
                                className="px-3 py-1.5 rounded-full border border-[#1454b8] text-[#1454b8] text-xs font-semibold hover:bg-[#eef4fd] cursor-pointer"
                              >
                                Apply
                              </button>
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

          {activeTab === 'applications' && data && (
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl font-extrabold text-[#071b4e]">Verification Applications</h1>
                <p className="text-sm text-[#3d4b63]">
                  Submit new verification or re-verification requests with instrument photographs and supporting documents.
                </p>
              </div>

              <form
                onSubmit={handleSubmitApplication}
                className="bg-white rounded-2xl border border-[#dce6f7] p-6 space-y-4"
              >
                <h2 className="text-base font-extrabold text-[#071b4e]">Submit Verification / Re-Verification Request</h2>
                {data.instruments.length === 0 ? (
                  <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-sm text-amber-900 flex items-center justify-between gap-3">
                    <span>You need to register an instrument before submitting a verification application.</span>
                    <button
                      type="button"
                      onClick={() => setActiveTab('instruments')}
                      className="px-4 py-1.5 rounded-full bg-[#1454b8] text-white text-xs font-semibold cursor-pointer"
                    >
                      Register Instrument
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-[#3d4b63] mb-1">Select Instrument</label>
                        <select
                          value={appInstId}
                          onChange={(e) => {
                            setAppInstId(e.target.value);
                            const found = data.instruments.find((i) => String(i.id) === e.target.value);
                            if (found) setAppAddress(found.premises_address);
                          }}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-[#d5e1f5] text-sm bg-white"
                          required
                        >
                          {data.instruments.map((i) => (
                            <option key={i.id} value={i.id}>
                              {i.instrument_code} — {i.name} ({i.serial_number})
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-[#3d4b63] mb-1">Application Type</label>
                        <select
                          value={appType}
                          onChange={(e) =>
                            setAppType(
                              e.target.value as 'Initial Verification' | 'Re-Verification' | 'Calibration & Stamping'
                            )
                          }
                          className="w-full px-3.5 py-2.5 rounded-xl border border-[#d5e1f5] text-sm bg-white"
                        >
                          <option value="Initial Verification">Initial Verification (State LMO)</option>
                          <option value="Re-Verification">Re-Verification (Renewal / State LMO)</option>
                          <option value="Calibration & Stamping">Calibration &amp; Stamping (GATC Test Centre)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-[#3d4b63] mb-1">Preferred Verification Date</label>
                        <input
                          type="date"
                          value={appDate}
                          onChange={(e) => setAppDate(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-[#d5e1f5] text-sm"
                          required
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-[#3d4b63] mb-1">Inspection Premises Address</label>
                        <input
                          type="text"
                          value={appAddress}
                          onChange={(e) => setAppAddress(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-[#d5e1f5] text-sm"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-[#3d4b63] mb-1">Notes / Model Approval Ref</label>
                        <input
                          type="text"
                          placeholder="Optional remarks for verifying officer"
                          value={appNotes}
                          onChange={(e) => setAppNotes(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-[#d5e1f5] text-sm"
                        />
                      </div>
                    </div>

                    {/* File Uploads */}
                    <div className="bg-[#f5f9ff] border border-[#dce6f7] rounded-xl p-4 space-y-3">
                      <div className="text-xs font-bold text-[#071b4e]">
                        Upload Instrument Photograph &amp; Supporting Documents (PNG, JPEG, PDF up to 2MB)
                      </div>
                      <div className="flex flex-wrap gap-3">
                        <label className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-[#1454b8] text-[#1454b8] text-xs font-semibold cursor-pointer hover:bg-[#eef4fd]">
                          <Upload className="w-3.5 h-3.5" />
                          Attach Instrument Photo
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            className="hidden"
                            onChange={(e) => handleFileChange(e, 'instrument_photo')}
                          />
                        </label>
                        <label className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-[#1454b8] text-[#1454b8] text-xs font-semibold cursor-pointer hover:bg-[#eef4fd]">
                          <Upload className="w-3.5 h-3.5" />
                          Attach Invoice / Model Cert
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp,application/pdf"
                            className="hidden"
                            onChange={(e) => handleFileChange(e, 'supporting_doc')}
                          />
                        </label>
                      </div>
                      {appFiles.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {appFiles.map((f, idx) => (
                            <span
                              key={idx}
                              className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-white border border-[#dce6f7] text-xs font-medium text-[#071b4e]"
                            >
                              {f.file_name}
                              <button
                                type="button"
                                onClick={() => setAppFiles((prev) => prev.filter((_, i) => i !== idx))}
                                className="text-red-600 font-bold cursor-pointer"
                              >
                                ×
                              </button>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <button
                      type="submit"
                      disabled={submittingApp}
                      className="px-6 py-2.5 rounded-full bg-[#1454b8] text-white text-sm font-semibold hover:bg-[#0e3f8f] cursor-pointer"
                    >
                      {submittingApp ? 'Submitting Application...' : 'Submit Verification Application'}
                    </button>
                  </>
                )}
              </form>

              {/* Application History Table */}
              <div className="bg-white rounded-2xl border border-[#dce6f7] overflow-hidden">
                <div className="p-5 border-b border-[#edf2fa] flex items-center justify-between">
                  <h2 className="text-base font-extrabold text-[#071b4e]">Submitted Applications</h2>
                  <button
                    type="button"
                    onClick={() =>
                      downloadCsv(
                        'user-applications.csv',
                        ['App No', 'Instrument', 'Type', 'Status', 'Scheduled Date', 'Officer', 'Certificate'],
                        data.applications.map((a) => [
                          a.application_number,
                          a.instrument_name,
                          a.application_type,
                          a.status,
                          a.scheduled_date || a.preferred_date,
                          a.assigned_officer_name || 'Pending Allocation',
                          a.certificate_number || '',
                        ])
                      )
                    }
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1454b8] hover:underline cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Export CSV
                  </button>
                </div>
                {data.applications.length === 0 ? (
                  <div className="p-8 text-center text-sm text-[#5b6982]">No applications submitted yet.</div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-[#f5f9ff] text-xs font-bold text-[#3d4b63]">
                        <tr>
                          <th className="px-4 py-3">Application No</th>
                          <th className="px-4 py-3">Instrument</th>
                          <th className="px-4 py-3">Type</th>
                          <th className="px-4 py-3">Schedule / Assigned</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3 text-right">Certificate</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#edf2fa]">
                        {data.applications.map((app) => (
                          <tr key={app.id} className="hover:bg-[#f9fbff]">
                            <td className="px-4 py-3 font-bold text-[#1454b8] tabular-nums">
                              {app.application_number}
                            </td>
                            <td className="px-4 py-3">
                              <div className="font-bold text-[#071b4e]">{app.instrument_name}</div>
                              <div className="text-xs text-[#5b6982] tabular-nums">{app.instrument_code}</div>
                            </td>
                            <td className="px-4 py-3 text-xs font-medium">{app.application_type}</td>
                            <td className="px-4 py-3 text-xs">
                              <div className="font-semibold tabular-nums">
                                {app.scheduled_date ? `${app.scheduled_date} (${app.scheduled_slot})` : `Pref: ${app.preferred_date}`}
                              </div>
                              <div className="text-[#5b6982]">
                                {app.assigned_officer_name
                                  ? `${app.assigned_officer_name} (${app.assigned_role?.toUpperCase()})`
                                  : 'Awaiting allocation'}
                              </div>
                            </td>
                            <td className="px-4 py-3 text-xs font-bold">
                              <span
                                className={
                                  app.status === 'Verified & Certified'
                                    ? 'text-emerald-700'
                                    : app.status === 'Rejected'
                                    ? 'text-red-600'
                                    : 'text-[#1454b8]'
                                }
                              >
                                {app.status}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right">
                              {app.certificate_number ? (
                                <button
                                  type="button"
                                  onClick={() => void handleViewCertificate(app.certificate_number!)}
                                  className="px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold hover:bg-emerald-100 cursor-pointer"
                                >
                                  View QR Cert
                                </button>
                              ) : (
                                <span className="text-xs text-[#5b6982]">Pending</span>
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

          {activeTab === 'certificates' && data && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-extrabold text-[#071b4e]">Digital Certificate Repository</h1>
                  <p className="text-sm text-[#3d4b63]">
                    Retrieve, print, and export QR-verified stamping certificates for your instruments.
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <Search className="w-4 h-4 text-[#5b6982] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Search certificate or code..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-9 pr-4 py-2 rounded-full border border-[#d5e1f5] bg-white text-sm"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      downloadCsv(
                        'user-certificates.csv',
                        ['Certificate No', 'Instrument Code', 'Instrument Name', 'Issued On', 'Valid Until', 'Status'],
                        filteredCerts.map((c) => [
                          c.certificate_number,
                          c.instrument_code,
                          c.instrument_name,
                          c.issued_at.slice(0, 10),
                          c.valid_until.slice(0, 10),
                          c.status,
                        ])
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#1454b8] text-[#1454b8] text-xs font-bold bg-white hover:bg-[#f0f6ff] cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Export CSV
                  </button>
                </div>
              </div>

              {filteredCerts.length === 0 ? (
                <div className="bg-white rounded-2xl border border-[#dce6f7] p-8 text-center text-sm text-[#5b6982]">
                  No digital verification certificates issued yet.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filteredCerts.map((cert) => (
                    <div
                      key={cert.id}
                      className="bg-white rounded-2xl border border-[#dce6f7] p-5 flex items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="text-xs font-bold text-[#1454b8] tabular-nums">
                          {cert.certificate_number}
                        </div>
                        <div className="text-base font-extrabold text-[#071b4e]">{cert.instrument_name}</div>
                        <div className="text-xs text-[#5b6982] tabular-nums">
                          {cert.instrument_code} · Valid Until {cert.valid_until.slice(0, 10)}
                        </div>
                        <div className="text-xs font-semibold text-emerald-700 flex items-center gap-1 pt-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {cert.status} · Issued by {cert.issued_by_name}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleViewCertificate(cert.certificate_number)}
                        className="px-4 py-2 rounded-full bg-[#1454b8] text-white text-xs font-bold hover:bg-[#0e3f8f] shrink-0 cursor-pointer"
                      >
                        Open &amp; Print
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'profile' && (
            <form
              onSubmit={handleSaveProfile}
              className="bg-white rounded-2xl border border-[#dce6f7] p-6 max-w-2xl space-y-4"
            >
              <h2 className="text-lg font-extrabold text-[#071b4e]">Stakeholder Profile</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#3d4b63] mb-1">Full Name</label>
                  <input
                    type="text"
                    value={profName}
                    onChange={(e) => setProfName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#d5e1f5] text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#3d4b63] mb-1">Phone Number</label>
                  <input
                    type="tel"
                    value={profPhone}
                    onChange={(e) => setProfPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#d5e1f5] text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#3d4b63] mb-1">Business / Establishment Name</label>
                  <input
                    type="text"
                    value={profOrg}
                    onChange={(e) => setProfOrg(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#d5e1f5] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#3d4b63] mb-1">Registered Premises Address</label>
                  <input
                    type="text"
                    value={profAddress}
                    onChange={(e) => setProfAddress(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#d5e1f5] text-sm"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="px-6 py-2.5 rounded-full bg-[#1454b8] text-white text-sm font-semibold hover:bg-[#0e3f8f] cursor-pointer"
              >
                Save Profile Changes
              </button>
            </form>
          )}
        </>
      )}

      {selectedCert && <CertificateModal certificate={selectedCert} onClose={() => setSelectedCert(null)} />}
    </DashboardShell>
  );
}
