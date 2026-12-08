import { Printer, ShieldCheck, X } from 'lucide-react';
import type { CertificateRecord } from '../types';

interface CertificateModalProps {
  certificate: CertificateRecord;
  onClose: () => void;
}

export function CertificateModal({ certificate, onClose }: CertificateModalProps) {
  const handleDownloadJson = () => {
    const payload = {
      certificate_number: certificate.certificate_number,
      status: certificate.status,
      instrument_code: certificate.instrument_code,
      instrument_name: certificate.instrument_name,
      category: certificate.category,
      serial_number: certificate.serial_number,
      issued_at: certificate.issued_at,
      valid_until: certificate.valid_until,
      issued_by_name: certificate.issued_by_name,
      issued_by_role: certificate.issued_by_role,
      verification_hash: certificate.verification_hash,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${certificate.certificate_number}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-3xl w-full border border-[#dce6f7] shadow-2xl overflow-hidden my-6 print-certificate-sheet">
        <div className="no-print px-6 py-4 bg-[#f5f9ff] border-b border-[#e2e8f4] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-sm font-bold text-[#071b4e]">
            <ShieldCheck className="w-5 h-5 text-[#1454b8]" />
            Digital Verification Certificate
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadJson}
              className="px-3 py-1.5 rounded-lg border border-[#dce6f7] bg-white text-xs font-semibold text-[#071b4e] hover:bg-[#eef4fd] cursor-pointer"
            >
              Export JSON
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#1454b8] text-white text-xs font-semibold hover:bg-[#0e3f8f] cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Print Certificate
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-[#5b6982] hover:bg-white cursor-pointer"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-8 space-y-6 bg-white">
          {/* Official Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b-2 border-[#071b4e] pb-5">
            <div className="flex items-center gap-4">
              <svg width="38" height="46" viewBox="0 0 48 58" fill="none">
                <g fill="#071b4e">
                  <path d="M24 3C21.5 3 19.8 5 19.8 7.5C19.8 9.2 20.6 10.6 21.8 11.4L20.5 19H27.5L26.2 11.4C27.4 10.6 28.2 9.2 28.2 7.5C28.2 5 26.5 3 24 3Z" />
                  <path d="M14 9.5C11.8 9.5 10.3 11.2 10.3 13.4C10.3 15 11.2 16.3 12.4 17L11.5 24H18.5L17.8 16.2C18.5 15.4 18.8 14.4 18.8 13.4C18.8 11.2 16.3 9.5 14 9.5Z" />
                  <path d="M34 9.5C31.7 9.5 29.2 11.2 29.2 13.4C29.2 14.4 29.5 15.4 30.2 16.2L29.5 24H36.5L35.6 17C36.8 16.3 37.7 15 37.7 13.4C37.7 11.2 36.2 9.5 34 9.5Z" />
                  <rect x="11" y="25.5" width="26" height="4.5" rx="1.5" />
                  <rect x="9" y="31.5" width="30" height="7" rx="2" />
                  <path d="M12 40.5H36L38 45H10L12 40.5Z" />
                </g>
              </svg>
              <div>
                <div className="text-xs font-bold text-[#3d4b63]">Government of India • Legal Metrology Act, 2009</div>
                <h2 className="text-xl font-extrabold text-[#071b4e]">Certificate of Verification &amp; Stamping</h2>
                <div className="text-xs font-semibold text-[#1454b8] tabular-nums mt-0.5">
                  Certificate No: {certificate.certificate_number}
                </div>
              </div>
            </div>

            <div className="text-left sm:text-right">
              <span
                className={`inline-block px-3 py-1 rounded-md text-xs font-bold ${
                  certificate.status === 'Active'
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-red-50 text-red-700 border border-red-200'
                }`}
              >
                {certificate.status}
              </span>
              <div className="text-xs text-[#5b6982] mt-1.5 tabular-nums">
                Issued: {certificate.issued_at.slice(0, 10)}
              </div>
              <div className="text-xs font-bold text-[#071b4e] tabular-nums">
                Valid Until: {certificate.valid_until.slice(0, 10)}
              </div>
            </div>
          </div>

          {/* Core Specs + QR Code */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
            <div className="md:col-span-2 grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
              <div>
                <div className="text-[11px] font-semibold text-[#5b6982]">Instrument Code</div>
                <div className="font-bold text-[#071b4e] tabular-nums">{certificate.instrument_code}</div>
              </div>
              <div>
                <div className="text-[11px] font-semibold text-[#5b6982]">Instrument Name</div>
                <div className="font-bold text-[#071b4e]">{certificate.instrument_name}</div>
              </div>
              <div>
                <div className="text-[11px] font-semibold text-[#5b6982]">Category</div>
                <div className="font-semibold text-[#0f1b33]">{certificate.category}</div>
              </div>
              <div>
                <div className="text-[11px] font-semibold text-[#5b6982]">Serial Number</div>
                <div className="font-semibold text-[#0f1b33] tabular-nums">{certificate.serial_number}</div>
              </div>
              {certificate.make && (
                <div>
                  <div className="text-[11px] font-semibold text-[#5b6982]">Make / Model</div>
                  <div className="font-semibold text-[#0f1b33]">
                    {certificate.make} {certificate.model}
                  </div>
                </div>
              )}
              {certificate.capacity && (
                <div>
                  <div className="text-[11px] font-semibold text-[#5b6982]">Capacity &amp; Class</div>
                  <div className="font-semibold text-[#0f1b33]">
                    {certificate.capacity} ({certificate.accuracy_class})
                  </div>
                </div>
              )}
              <div>
                <div className="text-[11px] font-semibold text-[#5b6982]">Owner / Establishment</div>
                <div className="font-semibold text-[#0f1b33]">
                  {certificate.owner_name} {certificate.owner_org ? `(${certificate.owner_org})` : ''}
                </div>
              </div>
              <div>
                <div className="text-[11px] font-semibold text-[#5b6982]">Issuing Authority</div>
                <div className="font-semibold text-[#0f1b33]">
                  {certificate.issued_by_name} ({certificate.issued_by_role.toUpperCase()})
                </div>
              </div>
            </div>

            <div className="flex flex-col items-center justify-center p-4 rounded-xl bg-[#f5f9ff] border border-[#dce6f7]">
              {certificate.qr_data_url && (
                <img
                  src={certificate.qr_data_url}
                  alt={`QR Code for ${certificate.certificate_number}`}
                  className="w-36 h-36 rounded-lg bg-white p-1.5 border border-[#dce6f7]"
                />
              )}
              <div className="text-xs font-bold text-[#071b4e] mt-2">Scan QR to Authenticate</div>
              <div className="text-[10px] text-[#5b6982] font-mono mt-1 break-all text-center">
                SHA256: {certificate.verification_hash.slice(0, 18)}...
              </div>
            </div>
          </div>

          {/* Inspection Observations if available */}
          {certificate.reference_standard && (
            <div className="border-t border-[#e2e8f4] pt-4">
              <div className="text-xs font-bold text-[#071b4e] mb-2">Digital Inspection &amp; Calibration Readings</div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-[#f8faff] p-3.5 rounded-xl border border-[#e2e8f4]">
                <div>
                  <span className="text-[#5b6982] block">Standard Used</span>
                  <strong className="text-[#071b4e]">{certificate.reference_standard}</strong>
                </div>
                <div>
                  <span className="text-[#5b6982] block">Zero / 25% / 50% / 100%</span>
                  <strong className="text-[#071b4e] tabular-nums">
                    {certificate.zero_error} / {certificate.load_test_25} / {certificate.load_test_50} / {certificate.load_test_100}
                  </strong>
                </div>
                <div>
                  <span className="text-[#5b6982] block">Eccentricity</span>
                  <strong className="text-[#071b4e]">{certificate.eccentricity_result}</strong>
                </div>
                <div>
                  <span className="text-[#5b6982] block">Seal Integrity</span>
                  <strong className="text-[#071b4e]">{certificate.seal_integrity}</strong>
                </div>
              </div>
              {certificate.observations && (
                <p className="text-xs text-[#3d4b63] mt-2">
                  <strong>Officer Remarks:</strong> {certificate.observations}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
