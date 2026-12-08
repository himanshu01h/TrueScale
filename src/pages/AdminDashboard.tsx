import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Award,
  CheckCircle2,
  Download,
  FileClock,
  RefreshCw,
  ShieldCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { DashboardShell, type NavTabItem } from '../components/DashboardShell';
import { useAuth } from '../context/AuthContext';
import type { PortalUser } from '../types';
import { downloadCsv } from '../utils/csv';

interface AdminApplicationRow {
  id: number;
  application_number: string;
  application_type: string;
  preferred_date: string;
  status: string;
  assigned_role: 'lmo' | 'gatc' | null;
  assigned_officer_id: number | null;
  scheduled_date: string | null;
  scheduled_slot: string | null;
  fee_amount: number;
  created_at: string;
  instrument_code: string;
  instrument_name: string;
  category: string;
  district: string;
  applicant_name: string;
  assigned_officer_name: string | null;
  certificate_number: string | null;
}

interface AdminCertificateRow {
  certificate_number: string;
  issued_by_role: 'lmo' | 'gatc';
  issued_at: string;
  valid_until: string;
  status: string;
  instrument_code: string;
  instrument_name: string;
  category: string;
  owner_name: string;
  issued_by_name: string;
}

interface AuditLogRow {
  id: number;
  actor_id: number | null;
  actor_role: string;
  action: string;
  target: string;
  details: string;
  created_at: string;
}

interface AdminOverviewResponse {
  stakeholders: PortalUser[];
  applications: AdminApplicationRow[];
  certificates: AdminCertificateRow[];
  enforcementSummary: Array<{ status: string; count: number; total_penalty: number }>;
  auditLogs: AuditLogRow[];
}

export function AdminDashboard() {
  const { user, apiFetch, navigate } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [data, setData] = useState<AdminOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  // Allocation modal
  const [allocApp, setAllocApp] = useState<AdminApplicationRow | null>(null);
  const [allocRole, setAllocRole] = useState<'lmo' | 'gatc'>('lmo');
  const [allocOfficerId, setAllocOfficerId] = useState('');
  const [allocDate, setAllocDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [allocSlot, setAllocSlot] = useState('10:00 AM - 12:00 PM');

  // Provision new stakeholder form
  const [newRole, setNewRole] = useState<'lmo' | 'gatc' | 'user'>('lmo');
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newUsername, setNewUsername] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newOrg, setNewOrg] = useState('');
  const [newBadge, setNewBadge] = useState('');
  const [newJurisdiction, setNewJurisdiction] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiFetch<AdminOverviewResponse>('/api/admin/overview');
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load administrator overview.');
    } finally {
      setLoading(false);
    }
  }, [apiFetch]);

  useEffect(() => {
    if (user?.role === 'admin') {
      void loadData();
    }
  }, [user, loadData]);

  const handleRunExpiryScan = async () => {
    setError('');
    try {
      await apiFetch('/api/admin/run-expiry-scan', { method: 'POST' });
      setToast('Automated validity expiry scan executed and stakeholder reminders synced.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to run expiry scan.');
    }
  };

  const handleStatusChange = async (id: number, status: 'active' | 'suspended') => {
    setError('');
    try {
      await apiFetch(`/api/admin/stakeholders/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setToast(`Stakeholder status updated to ${status}.`);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Status update failed.');
    }
  };

  const handleProvisionStakeholder = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      await apiFetch('/api/admin/stakeholders', {
        method: 'POST',
        body: JSON.stringify({
          role: newRole,
          name: newName,
          email: newEmail,
          username: newUsername,
          phone: newPhone,
          organization: newOrg,
          license_or_badge_id: newBadge,
          jurisdiction: newJurisdiction,
          password: newPassword,
        }),
      });
      setToast(`Provisioned active ${newRole.toUpperCase()} account for ${newName}.`);
      setNewName('');
      setNewEmail('');
      setNewUsername('');
      setNewPhone('');
      setNewOrg('');
      setNewBadge('');
      setNewJurisdiction('');
      setNewPassword('');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to provision stakeholder.');
    }
  };

  const openAllocationModal = (app: AdminApplicationRow) => {
    const defaultRole: 'lmo' | 'gatc' =
      app.application_type === 'Calibration & Stamping' ? 'gatc' : 'lmo';
    const matching = (data?.stakeholders || []).filter(
      (s) => s.role === defaultRole && s.status === 'active'
    );
    setAllocApp(app);
    setAllocRole(defaultRole);
    setAllocOfficerId(matching[0] ? String(matching[0].id) : '');
    setAllocDate(app.preferred_date || new Date().toISOString().slice(0, 10));
  };

  const handleAllocateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!allocApp || !allocOfficerId) return;
    setError('');
    try {
      await apiFetch(`/api/admin/applications/${allocApp.id}/allocate`, {
        method: 'POST',
        body: JSON.stringify({
          assigned_role: allocRole,
          assigned_officer_id: Number(allocOfficerId),
          scheduled_date: allocDate,
          scheduled_slot: allocSlot,
        }),
      });
      setToast(`Allocated ${allocApp.application_number} to ${allocRole.toUpperCase()} officer.`);
      setAllocApp(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Allocation failed.');
    }
  };

  const pendingApprovals =
    data?.stakeholders.filter((s) => s.status === 'pending_approval').length || 0;
  const unallocatedApps =
    data?.applications.filter((a) => a.status === 'Submitted').length || 0;

  const tabs: NavTabItem[] = [
    { id: 'overview', label: 'Pendency & Monitoring', icon: <Activity className="w-4 h-4" /> },
    { id: 'allocate', label: 'Application Allocation', icon: <FileClock className="w-4 h-4" />, badge: unallocatedApps },
    { id: 'stakeholders', label: 'Stakeholders & Approvals', icon: <Users className="w-4 h-4" />, badge: pendingApprovals },
    { id: 'certificates', label: 'Certificate Registry', icon: <Award className="w-4 h-4" /> },
    { id: 'audit', label: 'Security & Audit Trail', icon: <ShieldCheck className="w-4 h-4" /> },
  ];

  const availableOfficers =
    data?.stakeholders.filter((s) => s.role === allocRole && s.status === 'active') || [];

  return (
    <DashboardShell
      expectedRole="admin"
      portalSubtitle="System Administrator"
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
        <div className="p-8 text-center text-sm text-[#5b6982]">Loading administrator console...</div>
      ) : (
        <>
          {activeTab === 'overview' && data && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-extrabold text-[#071b4e]">
                    National Monitoring &amp; Pendency Overview
                  </h1>
                  <p className="text-sm text-[#3d4b63]">
                    Monitor verification pendency, stakeholder approvals, enforcement metrics, and automated expiry alerts.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleRunExpiryScan()}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#1454b8] text-white text-xs font-bold hover:bg-[#0e3f8f] cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Run Automated Expiry Scan
                </button>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white rounded-2xl border border-[#dce6f7] p-5">
                  <div className="text-xs font-semibold text-[#5b6982]">Registered Stakeholders</div>
                  <div className="text-2xl font-extrabold text-[#071b4e] tabular-nums mt-1">
                    {data.stakeholders.length}
                  </div>
                </div>
                <div className="bg-white rounded-2xl border border-[#dce6f7] p-5">
                  <div className="text-xs font-semibold text-[#5b6982]">Pending Allocation</div>
                  <div className="text-2xl font-extrabold text-amber-600 tabular-nums mt-1">
                    {unallocatedApps}
                  </div>
                </div>
                <div className="bg-white rounded-2xl border border-[#dce6f7] p-5">
                  <div className="text-xs font-semibold text-[#5b6982]">Total Applications</div>
                  <div className="text-2xl font-extrabold text-[#1454b8] tabular-nums mt-1">
                    {data.applications.length}
                  </div>
                </div>
                <div className="bg-white rounded-2xl border border-[#dce6f7] p-5">
                  <div className="text-xs font-semibold text-[#5b6982]">Digital Certificates</div>
                  <div className="text-2xl font-extrabold text-emerald-700 tabular-nums mt-1">
                    {data.certificates.length}
                  </div>
                </div>
              </div>

              {/* Enforcement & Pendency Breakdown */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white rounded-2xl border border-[#dce6f7] p-6 space-y-3">
                  <h2 className="text-base font-extrabold text-[#071b4e]">Application Workflow Breakdown</h2>
                  <div className="space-y-2 text-sm">
                    {(['Submitted', 'Scheduled', 'Verified & Certified', 'Rejected'] as const).map((statusName) => {
                      const count = data.applications.filter((a) => a.status === statusName).length;
                      return (
                        <div key={statusName} className="flex items-center justify-between py-1.5 border-b border-[#edf2fa] last:border-0">
                          <span className="font-semibold text-[#3d4b63]">{statusName}</span>
                          <span className="font-extrabold text-[#071b4e] tabular-nums">{count}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-[#dce6f7] p-6 space-y-3">
                  <h2 className="text-base font-extrabold text-[#071b4e]">Enforcement Summary</h2>
                  {data.enforcementSummary.length === 0 ? (
                    <p className="text-sm text-[#5b6982]">No enforcement cases recorded across districts yet.</p>
                  ) : (
                    <div className="space-y-2 text-sm">
                      {data.enforcementSummary.map((row) => (
                        <div key={row.status} className="flex items-center justify-between py-1.5 border-b border-[#edf2fa] last:border-0">
                          <span className="font-semibold text-[#3d4b63]">{row.status} Cases</span>
                          <span className="font-extrabold text-[#071b4e] tabular-nums">
                            {row.count} (INR {Number(row.total_penalty).toLocaleString()})
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'allocate' && data && (
            <div className="space-y-4">
              <div>
                <h1 className="text-2xl font-extrabold text-[#071b4e]">Application Scheduling &amp; Allocation</h1>
                <p className="text-sm text-[#3d4b63]">
                  Assign incoming verification applications to active State LMO officers or GATC test centres.
                </p>
              </div>

              <div className="bg-white rounded-2xl border border-[#dce6f7] overflow-hidden">
                {data.applications.length === 0 ? (
                  <div className="p-8 text-center text-sm text-[#5b6982]">No verification applications submitted yet.</div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-[#f5f9ff] text-xs font-bold text-[#3d4b63]">
                        <tr>
                          <th className="px-4 py-3">Application</th>
                          <th className="px-4 py-3">Instrument &amp; District</th>
                          <th className="px-4 py-3">Applicant</th>
                          <th className="px-4 py-3">Assigned Officer</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#edf2fa]">
                        {data.applications.map((app) => (
                          <tr key={app.id}>
                            <td className="px-4 py-3">
                              <div className="font-bold text-[#1454b8] tabular-nums">{app.application_number}</div>
                              <div className="text-xs text-[#5b6982]">{app.application_type}</div>
                            </td>
                            <td className="px-4 py-3">
                              <div className="font-semibold text-[#071b4e]">{app.instrument_name}</div>
                              <div className="text-xs text-[#5b6982]">
                                {app.instrument_code} · {app.district}
                              </div>
                            </td>
                            <td className="px-4 py-3 text-xs">{app.applicant_name}</td>
                            <td className="px-4 py-3 text-xs">
                              {app.assigned_officer_name ? (
                                <span className="font-semibold text-[#071b4e]">
                                  {app.assigned_officer_name} ({app.assigned_role?.toUpperCase()})
                                </span>
                              ) : (
                                <span className="text-amber-700 font-semibold">Unassigned</span>
                              )}
                            </td>
                            <td className="px-4 py-3 text-xs font-bold">{app.status}</td>
                            <td className="px-4 py-3 text-right">
                              {app.status !== 'Verified & Certified' && app.status !== 'Rejected' && (
                                <button
                                  type="button"
                                  onClick={() => openAllocationModal(app)}
                                  className="px-3.5 py-1.5 rounded-full bg-[#1454b8] text-white text-xs font-bold hover:bg-[#0e3f8f] cursor-pointer"
                                >
                                  {app.assigned_officer_id ? 'Re-Allocate' : 'Allocate'}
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

          {activeTab === 'stakeholders' && data && (
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl font-extrabold text-[#071b4e]">Stakeholder Registry &amp; Officer Provisioning</h1>
                <p className="text-sm text-[#3d4b63]">
                  Approve pending State LMO / GATC registrations or directly provision active officer accounts.
                </p>
              </div>

              <form
                onSubmit={handleProvisionStakeholder}
                className="bg-white rounded-2xl border border-[#dce6f7] p-6 space-y-4"
              >
                <div className="flex items-center gap-2 text-base font-extrabold text-[#071b4e]">
                  <UserPlus className="w-5 h-5 text-[#1454b8]" />
                  Provision New Active Stakeholder
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <select
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value as 'lmo' | 'gatc' | 'user')}
                    className="px-3.5 py-2.5 rounded-xl border border-[#d5e1f5] text-sm bg-white"
                  >
                    <option value="lmo">State Legal Metrology Officer (LMO)</option>
                    <option value="gatc">GATC Test Centre Officer</option>
                    <option value="user">Instrument Owner / Business</option>
                  </select>
                  <input
                    type="text"
                    required
                    placeholder="Full Name"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="px-3.5 py-2.5 rounded-xl border border-[#d5e1f5] text-sm"
                  />
                  <input
                    type="email"
                    required
                    placeholder="Official Email"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    className="px-3.5 py-2.5 rounded-xl border border-[#d5e1f5] text-sm"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Username"
                    value={newUsername}
                    onChange={(e) => setNewUsername(e.target.value)}
                    className="px-3.5 py-2.5 rounded-xl border border-[#d5e1f5] text-sm"
                  />
                  <input
                    type="tel"
                    required
                    placeholder="Phone Number"
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    className="px-3.5 py-2.5 rounded-xl border border-[#d5e1f5] text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Department / Lab Organization"
                    value={newOrg}
                    onChange={(e) => setNewOrg(e.target.value)}
                    className="px-3.5 py-2.5 rounded-xl border border-[#d5e1f5] text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Badge ID / GATC License"
                    value={newBadge}
                    onChange={(e) => setNewBadge(e.target.value)}
                    className="px-3.5 py-2.5 rounded-xl border border-[#d5e1f5] text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Jurisdiction / District"
                    value={newJurisdiction}
                    onChange={(e) => setNewJurisdiction(e.target.value)}
                    className="px-3.5 py-2.5 rounded-xl border border-[#d5e1f5] text-sm"
                  />
                  <input
                    type="password"
                    required
                    minLength={8}
                    placeholder="Temporary Password (min 8 chars)"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="px-3.5 py-2.5 rounded-xl border border-[#d5e1f5] text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-full bg-[#1454b8] text-white text-sm font-semibold hover:bg-[#0e3f8f] cursor-pointer"
                >
                  Create Active Account
                </button>
              </form>

              <div className="bg-white rounded-2xl border border-[#dce6f7] overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-[#f5f9ff] text-xs font-bold text-[#3d4b63]">
                      <tr>
                        <th className="px-4 py-3">Stakeholder</th>
                        <th className="px-4 py-3">Role</th>
                        <th className="px-4 py-3">Organization &amp; Badge</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3 text-right">Governance</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#edf2fa]">
                      {data.stakeholders.map((s) => (
                        <tr key={s.id}>
                          <td className="px-4 py-3">
                            <div className="font-bold text-[#071b4e]">{s.name}</div>
                            <div className="text-xs text-[#5b6982]">
                              {s.email} · @{s.username}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-xs font-bold uppercase text-[#1454b8]">{s.role}</td>
                          <td className="px-4 py-3 text-xs">
                            <div>{s.organization || '—'}</div>
                            <div className="text-[#5b6982]">
                              {s.license_or_badge_id || '—'} {s.jurisdiction ? `· ${s.jurisdiction}` : ''}
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                                s.status === 'active'
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : s.status === 'pending_approval'
                                  ? 'bg-amber-50 text-amber-700'
                                  : 'bg-red-50 text-red-700'
                              }`}
                            >
                              {s.status.replace('_', ' ')}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right space-x-2">
                            {s.id !== user?.id && s.status !== 'active' && (
                              <button
                                type="button"
                                onClick={() => void handleStatusChange(s.id, 'active')}
                                className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                              >
                                <CheckCircle2 className="w-3 h-3" />
                                Approve
                              </button>
                            )}
                            {s.id !== user?.id && s.status === 'active' && (
                              <button
                                type="button"
                                onClick={() => void handleStatusChange(s.id, 'suspended')}
                                className="px-3 py-1 rounded-full border border-red-200 text-red-600 text-xs font-bold hover:bg-red-50 cursor-pointer"
                              >
                                Suspend
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'certificates' && data && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <h1 className="text-2xl font-extrabold text-[#071b4e]">National Digital Certificate Registry</h1>
                <button
                  type="button"
                  onClick={() =>
                    downloadCsv(
                      'national-certificates.csv',
                      ['Certificate No', 'Instrument', 'Owner', 'Authority', 'Role', 'Issued', 'Valid Until', 'Status'],
                      data.certificates.map((c) => [
                        c.certificate_number,
                        c.instrument_name,
                        c.owner_name,
                        c.issued_by_name,
                        c.issued_by_role.toUpperCase(),
                        c.issued_at.slice(0, 10),
                        c.valid_until.slice(0, 10),
                        c.status,
                      ])
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#1454b8] text-[#1454b8] text-xs font-bold bg-white cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export Registry CSV
                </button>
              </div>

              <div className="bg-white rounded-2xl border border-[#dce6f7] overflow-hidden">
                {data.certificates.length === 0 ? (
                  <div className="p-8 text-center text-sm text-[#5b6982]">No certificates issued yet.</div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-[#f5f9ff] text-xs font-bold text-[#3d4b63]">
                        <tr>
                          <th className="px-4 py-3">Certificate No</th>
                          <th className="px-4 py-3">Instrument</th>
                          <th className="px-4 py-3">Owner</th>
                          <th className="px-4 py-3">Issuing Officer</th>
                          <th className="px-4 py-3">Valid Until</th>
                          <th className="px-4 py-3 text-right">Verify</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#edf2fa]">
                        {data.certificates.map((c) => (
                          <tr key={c.certificate_number}>
                            <td className="px-4 py-3 font-bold text-[#1454b8] tabular-nums">{c.certificate_number}</td>
                            <td className="px-4 py-3">
                              <div className="font-semibold text-[#071b4e]">{c.instrument_name}</div>
                              <div className="text-xs text-[#5b6982]">{c.instrument_code}</div>
                            </td>
                            <td className="px-4 py-3 text-xs">{c.owner_name}</td>
                            <td className="px-4 py-3 text-xs">
                              {c.issued_by_name} ({c.issued_by_role.toUpperCase()})
                            </td>
                            <td className="px-4 py-3 text-xs tabular-nums">{c.valid_until.slice(0, 10)}</td>
                            <td className="px-4 py-3 text-right">
                              <button
                                type="button"
                                onClick={() => navigate('verify', { cert: c.certificate_number })}
                                className="text-xs font-bold text-[#1454b8] hover:underline cursor-pointer"
                              >
                                Public Check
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

          {activeTab === 'audit' && data && (
            <div className="bg-white rounded-2xl border border-[#dce6f7] overflow-hidden">
              <div className="p-5 border-b border-[#edf2fa]">
                <h2 className="text-lg font-extrabold text-[#071b4e]">Security &amp; Compliance Audit Log</h2>
                <p className="text-xs text-[#5b6982]">
                  Immutable trail of authentication, stakeholder provisioning, scheduling, and certificate issuance.
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#f5f9ff] font-bold text-[#3d4b63]">
                    <tr>
                      <th className="px-4 py-3">Timestamp</th>
                      <th className="px-4 py-3">Actor Role</th>
                      <th className="px-4 py-3">Action</th>
                      <th className="px-4 py-3">Target</th>
                      <th className="px-4 py-3">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#edf2fa]">
                    {data.auditLogs.map((log) => (
                      <tr key={log.id}>
                        <td className="px-4 py-2.5 tabular-nums text-[#5b6982]">{log.created_at.slice(0, 19).replace('T', ' ')}</td>
                        <td className="px-4 py-2.5 font-bold uppercase text-[#1454b8]">{log.actor_role}</td>
                        <td className="px-4 py-2.5 font-semibold text-[#071b4e]">{log.action}</td>
                        <td className="px-4 py-2.5 font-mono">{log.target}</td>
                        <td className="px-4 py-2.5 text-[#3d4b63]">{log.details}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {/* Application Allocation Modal */}
      {allocApp && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleAllocateSubmit}
            className="bg-white rounded-2xl max-w-md w-full p-6 border border-[#dce6f7] space-y-4"
          >
            <h3 className="text-lg font-extrabold text-[#071b4e]">
              Allocate Application — {allocApp.application_number}
            </h3>
            <div>
              <label className="block text-xs font-bold text-[#3d4b63] mb-1">Target Authority Role</label>
              <select
                value={allocRole}
                onChange={(e) => {
                  const next = e.target.value as 'lmo' | 'gatc';
                  setAllocRole(next);
                  const first = data?.stakeholders.find((s) => s.role === next && s.status === 'active');
                  setAllocOfficerId(first ? String(first.id) : '');
                }}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#d5e1f5] text-sm bg-white"
              >
                <option value="lmo">State LMO Officer</option>
                <option value="gatc">GATC Test Centre</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-[#3d4b63] mb-1">Select Active Officer / Centre</label>
              {availableOfficers.length === 0 ? (
                <div className="text-xs text-red-600 font-semibold p-2.5 rounded-xl bg-red-50">
                  No active {allocRole.toUpperCase()} accounts found. Provision or approve one under Stakeholders first.
                </div>
              ) : (
                <select
                  value={allocOfficerId}
                  onChange={(e) => setAllocOfficerId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#d5e1f5] text-sm bg-white"
                  required
                >
                  {availableOfficers.map((off) => (
                    <option key={off.id} value={off.id}>
                      {off.name} ({off.organization || off.jurisdiction || off.license_or_badge_id})
                    </option>
                  ))}
                </select>
              )}
            </div>
            <div>
              <label className="block text-xs font-bold text-[#3d4b63] mb-1">Scheduled Date</label>
              <input
                type="date"
                value={allocDate}
                onChange={(e) => setAllocDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#d5e1f5] text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#3d4b63] mb-1">Time Slot</label>
              <select
                value={allocSlot}
                onChange={(e) => setAllocSlot(e.target.value)}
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
                onClick={() => setAllocApp(null)}
                className="px-4 py-2 rounded-full border border-[#dce6f7] text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={availableOfficers.length === 0}
                className="px-5 py-2 rounded-full bg-[#1454b8] text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
              >
                Confirm Allocation
              </button>
            </div>
          </form>
        </div>
      )}
    </DashboardShell>
  );
}
