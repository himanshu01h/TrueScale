export type UserRole = 'user' | 'lmo' | 'gatc' | 'admin';

export type PortalView =
  | 'home'
  | 'about'
  | 'login'
  | 'signup'
  | 'stakeholder-register'
  | 'track'
  | 'verify'
  | 'docs'
  | 'dashboard-user'
  | 'dashboard-lmo'
  | 'dashboard-gatc'
  | 'dashboard-admin';

export interface PortalUser {
  id: number;
  role: UserRole;
  name: string;
  username: string;
  email: string;
  phone: string;
  organization: string;
  license_or_badge_id: string;
  jurisdiction: string;
  address: string;
  status: 'active' | 'pending_approval' | 'suspended';
  created_at: string;
}

export interface Instrument {
  id: number;
  owner_id: number;
  instrument_code: string;
  name: string;
  category: string;
  make: string;
  model: string;
  serial_number: string;
  capacity: string;
  accuracy_class: string;
  premises_address: string;
  district: string;
  last_verified_at: string | null;
  valid_until: string | null;
  lifecycle_status: 'unverified' | 'pending_verification' | 'verified' | 'expiring_soon' | 'expired' | 'rejected';
  created_at: string;
}

export interface ApplicationRecord {
  id: number;
  application_number: string;
  owner_id: number;
  instrument_id: number;
  instrument_code: string;
  instrument_name: string;
  category: string;
  make: string;
  model: string;
  serial_number: string;
  capacity: string;
  accuracy_class: string;
  district?: string;
  application_type: 'Initial Verification' | 'Re-Verification' | 'Calibration & Stamping';
  preferred_date: string;
  premises_address: string;
  notes: string;
  status: 'Submitted' | 'Scheduled' | 'In Inspection' | 'Verified & Certified' | 'Rejected';
  assigned_role: 'lmo' | 'gatc' | null;
  assigned_officer_id: number | null;
  assigned_officer_name?: string | null;
  assigned_officer_org?: string | null;
  applicant_name?: string;
  applicant_org?: string;
  scheduled_date: string | null;
  scheduled_slot: string | null;
  fee_amount: number;
  certificate_number?: string | null;
  cert_valid_until?: string | null;
  cert_status?: string | null;
  verdict?: string | null;
  observations?: string | null;
  inspected_at?: string | null;
  field_mode?: number;
  created_at: string;
  updated_at: string;
}

export interface CertificateRecord {
  id: number;
  certificate_number: string;
  application_id: number;
  instrument_id: number;
  instrument_code: string;
  instrument_name: string;
  category: string;
  make?: string;
  model?: string;
  serial_number: string;
  capacity?: string;
  accuracy_class?: string;
  premises_address?: string;
  district?: string;
  owner_id: number;
  owner_name?: string;
  owner_org?: string;
  issued_by_id: number;
  issued_by_role: 'lmo' | 'gatc';
  issued_by_name?: string;
  issued_by_org?: string;
  officer_badge?: string;
  issued_at: string;
  valid_until: string;
  verification_hash: string;
  qr_data_url: string;
  status: 'Active' | 'Revoked' | 'Expired';
  reference_standard?: string;
  zero_error?: string;
  load_test_25?: string;
  load_test_50?: string;
  load_test_100?: string;
  eccentricity_result?: string;
  seal_integrity?: string;
  observations?: string;
}

export interface AlertItem {
  id: number;
  user_id: number;
  instrument_id: number | null;
  alert_type: 'expiry_warning' | 'overdue' | 'schedule_update' | 'certificate_issued' | 'enforcement';
  title: string;
  message: string;
  is_read: number;
  created_at: string;
}

export interface AttachmentItem {
  id: number;
  application_id: number;
  file_name: string;
  mime_type: string;
  file_size?: number;
  attachment_kind: string;
  data_url?: string;
  created_at?: string;
}

export interface EnforcementLog {
  id: number;
  officer_id: number;
  trader_name: string;
  location: string;
  violation_type: string;
  action_taken: string;
  penalty_amount: number;
  status: 'Open' | 'Compounded' | 'Resolved';
  logged_at: string;
}
