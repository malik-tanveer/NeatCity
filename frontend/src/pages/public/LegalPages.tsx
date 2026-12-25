import { AlertTriangle } from 'lucide-react';
import { PublicLayout, PublicPageHero } from '../../components/PublicLayout';

function PolicySection({ title, body }: { title: string; body: string }) {
  return (
    <section className="nc-card p-6 sm:p-7">
      <h2 className="font-display text-lg font-bold text-navy-900">{title}</h2>
      <p className="mt-2 text-sm leading-relaxed text-slate-600">{body}</p>
    </section>
  );
}

export function PrivacyPage() {
  return (
    <PublicLayout>
      <PublicPageHero
        eyebrow="Draft Policy · Requires Owner Review"
        title="Privacy"
        highlight="Policy."
        description="Plain-language explanation of the data NeatCity handles, how it is protected inside its architecture, and what remains configurable prior to any public production launch."
      />

      <section className="py-12">
        <div className="nc-container max-w-4xl space-y-5">
          <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
            <span>
              <strong>Draft Notice:</strong> This policy describes the software’s intended data handling for hackathon and
              evaluation use. Before launching publicly, the project operator must define retention windows, legal contact
              channels, effective date, and governing compliance terms.
            </span>
          </div>

          <PolicySection
            title="1. Information Collected"
            body="Account profiles (name, email, phone, city, Karachi district, locality, optional address and profile image); waste complaint records (title, category, description, district, area, coordinates, photo ID); task execution records (assignments, before/after evidence IDs, verification notes); invitations (hashed token, invited email, role, district, expiry); notifications; audit logs; and contact/support submissions."
          />
          <PolicySection
            title="2. Location & Photographs"
            body="Complaint locations may come from browser GPS (only after device permission), Google Places search, map clicks, or manual coordinates. Uploaded photos are stored in Cloud Firestore and served through authenticated FastAPI endpoints — never directly from public browser rules. Avoid photographing faces, license plates, or private property details."
          />
          <PolicySection
            title="3. Public Map Anonymization"
            body="The public map endpoint (/api/v1/map/reports) excludes reporter names, UIDs, email addresses, phone numbers, and uploaded photos, and rounds coordinates to three decimal places (~110m precision) to reduce exact-home exposure."
          />
          <PolicySection
            title="4. Third-Party Services & AI Processing"
            body="NeatCity uses Firebase Authentication and Cloud Firestore (including image bytes for reports). Google Maps/Places receives map requests when a Google Maps key is configured. Standalone waste scanning sends uploaded images in memory to the configured Gemini adapter without permanently storing them via the scanner tool."
          />
          <PolicySection
            title="5. Access Control & Security"
            body="Firestore and Storage rules deny direct browser access. Backend endpoints validate Firebase ID tokens and enforce role/district permissions server-side. Invitation tokens are hashed using SHA-256 before persistence. No external security audit or legal certification is claimed."
          />
          <PolicySection
            title="6. Contact & Data Requests"
            body="No dedicated privacy email address or physical office address has been supplied for this hackathon build. Submit inquiries using the Contact page while deployed."
          />
        </div>
      </section>
    </PublicLayout>
  );
}

export function TermsPage() {
  return (
    <PublicLayout>
      <PublicPageHero
        eyebrow="Draft Terms · Requires Owner Review"
        title="Terms &"
        highlight="Conditions."
        description="Guidelines governing responsible participation in the NeatCity civic technology project."
      />

      <section className="py-12">
        <div className="nc-container max-w-4xl space-y-5">
          <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
            <span>
              <strong>Draft Notice:</strong> These terms are provided as a project draft for CodeStorm Karachi evaluation
              and must be reviewed by the project owner prior to production launch.
            </span>
          </div>

          <PolicySection
            title="1. Platform Scope"
            body="NeatCity is an independent civic-operations software project designed for demonstration and workflow coordination. It is not a government agency, municipal utility, or physical waste-hauling company and does not guarantee physical collection or response times."
          />
          <PolicySection
            title="2. Account Integrity & Invitation Rules"
            body="Provide accurate information and protect your login credentials. Citizens register publicly after email verification. Operational roles (Team Leader and Staff) require a valid, unexpired invitation issued by an authorized leader. Attempting to manipulate roles, bypass district checks, or access another user’s private data is prohibited."
          />
          <PolicySection
            title="3. Responsible Reporting"
            body="Submit genuine, good-faith waste reports containing relevant photographs and locations. False, abusive, harassing, or unrelated uploads may result in complaint rejection or account suspension."
          />
          <PolicySection
            title="4. AI Assistance Disclaimer"
            body="AI waste classification results are automated suggestions displaying model confidence scores. They are never official municipal decisions and do not replace human review for report approval or task verification."
          />
          <PolicySection
            title="5. Suspension & Availability"
            body="Administrators may suspend accounts to protect operational integrity, revoking active refresh tokens. Availability depends on hosting providers, Firebase configuration, Google Maps quotas, and AI adapter uptime."
          />
          <PolicySection
            title="6. Updates & Questions"
            body="The operator may revise these terms with an updated effective date prior to public release. Please use the Contact page for questions or feedback."
          />
        </div>
      </section>
    </PublicLayout>
  );
}
