import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowRight, HelpCircle, MessageSquare, ShieldCheck, Users } from 'lucide-react';
import { PublicLayout, PublicPageHero } from '../../components/PublicLayout';
import { ErrorBanner, SuccessBanner } from '../../components/ui';
import { apiService } from '../../lib/api';
import { extractApiError } from '../../lib/domain';

const contactSchema = z.object({
  name: z.string().min(2, 'Enter your full name.').max(100),
  email: z.string().email('Enter a valid email address.'),
  phone: z.string().max(40).optional(),
  category: z.enum([
    'General Inquiry',
    'Technical Support',
    'Partnership Inquiry',
    'Hackathon / Project Discussion',
    'Feedback',
    'Other',
  ]),
  subject: z.string().min(3, 'Subject must be at least 3 characters.').max(180),
  message: z.string().min(10, 'Message must be at least 10 characters.').max(4000),
});

type ContactValues = z.infer<typeof contactSchema>;

export function ContactPage() {
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const form = useForm<ContactValues>({
    resolver: zodResolver(contactSchema),
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      category: 'General Inquiry',
      subject: '',
      message: '',
    },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    setError('');
    setSent(false);
    try {
      await apiService.sendContact(values);
      setSent(true);
      form.reset();
    } catch (err) {
      setError(extractApiError(err));
    }
  });

  return (
    <PublicLayout>
      <PublicPageHero
        eyebrow="Contact NeatCity"
        title="Start a conversation with"
        highlight="the team."
        description="Send feedback, technical questions, hackathon notes, or partnership ideas. Messages are validated by FastAPI and stored for administrator review."
      />

      <section className="py-14">
        <div className="nc-container grid gap-8 lg:grid-cols-[1.35fr_0.65fr]">
          <div className="nc-card p-6 sm:p-8">
            <div className="mb-6 flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <MessageSquare className="h-5 w-5" />
              </span>
              <div>
                <h2 className="font-display text-xl font-bold text-navy-900">Send a Message</h2>
                <p className="text-xs text-slate-500">All fields except phone number are required.</p>
              </div>
            </div>

            {sent && (
              <div className="mb-5">
                <SuccessBanner message="Your message was received and saved for administrator review." />
              </div>
            )}
            {error && (
              <div className="mb-5">
                <ErrorBanner message={error} />
              </div>
            )}

            <form onSubmit={onSubmit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="nc-label">Full Name *</label>
                  <input className="nc-input" {...form.register('name')} placeholder="Your name" />
                  {form.formState.errors.name && (
                    <p className="mt-1 text-xs text-rose-600">{form.formState.errors.name.message}</p>
                  )}
                </div>
                <div>
                  <label className="nc-label">Email Address *</label>
                  <input className="nc-input" type="email" {...form.register('email')} placeholder="you@example.com" />
                  {form.formState.errors.email && (
                    <p className="mt-1 text-xs text-rose-600">{form.formState.errors.email.message}</p>
                  )}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="nc-label">Phone (optional)</label>
                  <input className="nc-input" type="tel" {...form.register('phone')} placeholder="03XX-XXXXXXX" />
                </div>
                <div>
                  <label className="nc-label">Category *</label>
                  <select className="nc-input" {...form.register('category')}>
                    {[
                      'General Inquiry',
                      'Technical Support',
                      'Partnership Inquiry',
                      'Hackathon / Project Discussion',
                      'Feedback',
                      'Other',
                    ].map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="nc-label">Subject *</label>
                <input className="nc-input" {...form.register('subject')} placeholder="Short summary of your inquiry" />
                {form.formState.errors.subject && (
                  <p className="mt-1 text-xs text-rose-600">{form.formState.errors.subject.message}</p>
                )}
              </div>

              <div>
                <label className="nc-label">Message *</label>
                <textarea className="nc-input min-h-[140px]" {...form.register('message')} placeholder="Write your message here…" />
                {form.formState.errors.message && (
                  <p className="mt-1 text-xs text-rose-600">{form.formState.errors.message.message}</p>
                )}
              </div>

              <button type="submit" disabled={form.formState.isSubmitting} className="nc-btn-primary">
                {form.formState.isSubmitting ? 'Sending…' : 'Send Message'} <ArrowRight className="h-4 w-4" />
              </button>

              <p className="text-xs text-slate-500">
                Rate-limited to 5 submissions/minute per client address per API process. Submissions are stored in
                Firestore for review; automatic email forwarding is not enabled in this build.
              </p>
            </form>
          </div>

          <aside className="space-y-4">
            <div className="nc-card p-6">
              <Users className="h-5 w-5 text-emerald-600" />
              <h3 className="mt-3 font-display text-base font-bold text-navy-900">Project Developers</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                Malik Tanveer and Sohail Ahmed · AI &amp; Data Science learners (SMIT, Karachi).
              </p>
              <Link to="/team" className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline">
                Meet the team <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="nc-card p-6">
              <HelpCircle className="h-5 w-5 text-civic-600" />
              <h3 className="mt-3 font-display text-base font-bold text-navy-900">Quick Answers</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                Looking for account setup, invitation links, or reporting rules?
              </p>
              <Link to="/help" className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-civic-700 hover:underline">
                Browse Help &amp; FAQs <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="nc-card border-slate-200 bg-slate-50 p-5 text-xs leading-relaxed text-slate-600">
              <ShieldCheck className="mb-2 h-4 w-4 text-slate-500" />
              Verified public email, phone, and office address details have not been published for this hackathon project.
              Use this form to reach the team.
            </div>
          </aside>
        </div>
      </section>
    </PublicLayout>
  );
}
