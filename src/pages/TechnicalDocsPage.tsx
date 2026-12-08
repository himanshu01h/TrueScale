import { Database, Lock, QrCode, Server, ShieldCheck, Smartphone } from 'lucide-react';
import { PortalNavbar } from '../components/PortalNavbar';
import { useAuth } from '../context/AuthContext';

export function TechnicalDocsPage() {
  const { navigate } = useAuth();

  return (
    <div className="min-h-screen bg-[#f5f9ff] text-[#071b4e]">
      <PortalNavbar activeNav="resources" />

      <main className="max-w-5xl mx-auto px-5 py-12 space-y-8">
        <div className="space-y-3">
          <span className="inline-block px-3.5 py-1 rounded-full bg-[#dbe8fd] text-[#1454b8] text-xs font-bold">
            Technical Architecture &amp; Deployment Documentation
          </span>
          <h1 className="text-3xl font-extrabold text-[#071b4e]">
            System Architecture, Security Framework &amp; Deployment Methodology
          </h1>
          <p className="text-sm text-[#3d4b63] max-w-3xl leading-relaxed">
            Comprehensive technical reference covering multi-role isolation, cryptographic QR verification, database lifecycle modeling, and production deployment for the Legal Metrology Verification &amp; Certification Portal.
          </p>
        </div>

        {/* Architecture Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-[#dce6f7] p-6 space-y-3 shadow-xs">
            <div className="flex items-center gap-2.5 text-base font-extrabold text-[#071b4e]">
              <Server className="w-5 h-5 text-[#1454b8]" />
              1. Layered Full-Stack Architecture
            </div>
            <ul className="text-sm text-[#3d4b63] space-y-2 list-disc pl-5">
              <li>
                <strong>Presentation Layer (React 19 + TypeScript + Tailwind CSS):</strong> Single-page portal with role-isolated workspaces for Instrument Owners, State LMOs, GATC Centres, and Administrators, plus mobile-first Field Verification Mode.
              </li>
              <li>
                <strong>Application &amp; API Layer (Express + Node.js):</strong> Unified server entry point serving RESTful endpoints under <code>/api/*</code> with strict middleware guards and Vite asset bundling.
              </li>
              <li>
                <strong>Persistence Layer (Relational SQLite via <code>node:sqlite</code>):</strong> ACID-compliant normalized schema stored at <code>data/metrology.db</code> with WAL journaling and foreign-key constraints.
              </li>
            </ul>
          </div>

          <div className="bg-white rounded-2xl border border-[#dce6f7] p-6 space-y-3 shadow-xs">
            <div className="flex items-center gap-2.5 text-base font-extrabold text-[#071b4e]">
              <Lock className="w-5 h-5 text-[#1454b8]" />
              2. Security Framework &amp; Strict RBAC Isolation
            </div>
            <ul className="text-sm text-[#3d4b63] space-y-2 list-disc pl-5">
              <li>
                <strong>Password Security:</strong> Per-user 16-byte random salt + <code>crypto.scryptSync</code> key derivation verified via constant-time <code>crypto.timingSafeEqual</code>.
              </li>
              <li>
                <strong>Session Isolation:</strong> Cryptographically random bearer tokens hashed with SHA-256 on the server (12-hour TTL) and held strictly in React runtime memory—never in browser storage.
              </li>
              <li>
                <strong>Single-Role Lock &amp; Cross-Role Blocking:</strong> Every protected route enforces <code>requireAuth</code> and <code>requireRole(...)</code>. Logging into another role requires explicit logout back to the landing page first.
              </li>
            </ul>
          </div>

          <div className="bg-white rounded-2xl border border-[#dce6f7] p-6 space-y-3 shadow-xs">
            <div className="flex items-center gap-2.5 text-base font-extrabold text-[#071b4e]">
              <QrCode className="w-5 h-5 text-[#1454b8]" />
              3. QR Certificate Integrity &amp; Lifecycle Engine
            </div>
            <ul className="text-sm text-[#3d4b63] space-y-2 list-disc pl-5">
              <li>
                <strong>HMAC-SHA256 Signing:</strong> Approved inspections generate a unique certificate number (<code>CERT-LM-YYYY-NNNNN</code>), HMAC-SHA256 integrity digest, and embedded QR URL pointing directly to <code>/?view=verify&amp;cert=...</code>.
              </li>
              <li>
                <strong>Automated Validity &amp; Expiry Sync:</strong> Instrument records track <code>last_verified_at</code> and <code>valid_until</code> (12 months for weighing instruments / 24 months for standard weights) and trigger automated expiring/overdue alerts.
              </li>
              <li>
                <strong>Attachment Validation:</strong> Photo and supporting PDF uploads enforce strict MIME whitelisting and 2 MB size caps before storage.
              </li>
            </ul>
          </div>

          <div className="bg-white rounded-2xl border border-[#dce6f7] p-6 space-y-3 shadow-xs">
            <div className="flex items-center gap-2.5 text-base font-extrabold text-[#071b4e]">
              <Smartphone className="w-5 h-5 text-[#1454b8]" />
              4. Field Officer Support &amp; Deployment Methodology
            </div>
            <ul className="text-sm text-[#3d4b63] space-y-2 list-disc pl-5">
              <li>
                <strong>Field Verification Web Mode:</strong> LMO and GATC dashboards provide a responsive single-column mobile touch layout with one-tap GPS coordinate capture and camera photo upload.
              </li>
              <li>
                <strong>Build &amp; Production Runtime:</strong> Compiled with <code>npm run build</code> (Vite static bundle in <code>dist/</code>) and launched via <code>npm start</code> (<code>tsx server.ts</code>) on port 3000.
              </li>
              <li>
                <strong>Environment Configuration:</strong> Driven by <code>APP_URL</code> for canonical QR verification links and optional <code>ADMIN_BOOT_PASSWORD</code> / <code>CERT_SIGNING_SECRET</code> environment secrets.
              </li>
            </ul>
          </div>
        </div>

        {/* Database Entities Summary */}
        <section className="bg-white rounded-2xl border border-[#dce6f7] p-6 space-y-4">
          <div className="flex items-center gap-2 text-base font-extrabold text-[#071b4e]">
            <Database className="w-5 h-5 text-[#1454b8]" />
            Core Relational Data Model
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
            <div className="p-3.5 rounded-xl bg-[#f8faff] border border-[#e2e8f4]">
              <div className="font-bold text-[#1454b8]">users &amp; sessions</div>
              <p className="text-[#3d4b63] mt-1">Stores role-typed stakeholders (<code>user</code>, <code>lmo</code>, <code>gatc</code>, <code>admin</code>), approval status, scrypt hashes, and active bearer session hashes.</p>
            </div>
            <div className="p-3.5 rounded-xl bg-[#f8faff] border border-[#e2e8f4]">
              <div className="font-bold text-[#1454b8]">instruments &amp; applications</div>
              <p className="text-[#3d4b63] mt-1">Tracks weighing/measuring specifications, lifecycle status, verification type, scheduled slots, and officer allocations.</p>
            </div>
            <div className="p-3.5 rounded-xl bg-[#f8faff] border border-[#e2e8f4]">
              <div className="font-bold text-[#1454b8]">inspections &amp; certificates</div>
              <p className="text-[#3d4b63] mt-1">Records 25%/50%/100% load tests, eccentricity, seal integrity, GPS tags, QR data URLs, and HMAC signatures.</p>
            </div>
            <div className="p-3.5 rounded-xl bg-[#f8faff] border border-[#e2e8f4]">
              <div className="font-bold text-[#1454b8]">attachments</div>
              <p className="text-[#3d4b63] mt-1">Stores validated instrument photographs, supporting documents, and stamped lead-seal photos per application.</p>
            </div>
            <div className="p-3.5 rounded-xl bg-[#f8faff] border border-[#e2e8f4]">
              <div className="font-bold text-[#1454b8]">alerts &amp; enforcement_logs</div>
              <p className="text-[#3d4b63] mt-1">Manages automated expiry/overdue reminders and LMO market surveillance / seizure records.</p>
            </div>
            <div className="p-3.5 rounded-xl bg-[#f8faff] border border-[#e2e8f4]">
              <div className="font-bold text-[#1454b8]">audit_logs</div>
              <p className="text-[#3d4b63] mt-1">Captures immutable timestamps, actor roles, and actions for compliance auditing.</p>
            </div>
          </div>

          <div className="pt-2 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => navigate('login')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#1454b8] text-white text-xs font-bold hover:bg-[#0e3f8f] cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4" />
              Open Role Sign In
            </button>
            <button
              type="button"
              onClick={() => navigate('verify')}
              className="px-5 py-2.5 rounded-full border border-[#1454b8] text-[#1454b8] text-xs font-bold hover:bg-[#f0f6ff] cursor-pointer"
            >
              Open Public QR Verifier
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}
