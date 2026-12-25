import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { sendPasswordResetEmail } from 'firebase/auth';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  MailCheck,
  ShieldCheck,
} from 'lucide-react';
import { loginErrorMessage, useAuth } from '../../auth/AuthProvider';
import { BrandLogo, ErrorBanner, SuccessBanner } from '../../components/ui';
import { apiService } from '../../lib/api';
import { firebaseAuth } from '../../lib/firebase';
import { DISTRICT_DETAILS, KARACHI_DISTRICTS, ROLE_DASHBOARD_PATH, ROLE_TO_DISPLAY, extractApiError } from '../../lib/domain';

function AuthShell({
  title,
  subtitle,
  eyebrow,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  eyebrow: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-[#f6f8f7]">
      <header className="border-b border-slate-200/80 bg-white">
        <div className="nc-container flex h-16 items-center justify-between">
          <Link to="/">
            <BrandLogo subtitle="Karachi Civic Tech" />
          </Link>
          <Link to="/" className="text-sm font-medium text-slate-600 hover:text-navy-900">
            ← Back to Website
          </Link>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="grid w-full max-w-4xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-elevated lg:grid-cols-[0.88fr_1.12fr]">
          {/* Left Navy Brand Panel */}
          <div className="hidden flex-col justify-between bg-navy-900 p-9 text-white lg:flex">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full bg-emerald-500/15 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-emerald-300">
                <ShieldCheck className="h-3.5 w-3.5" /> Server-Verified Access
              </span>
              <h2 className="mt-5 font-display text-3xl font-extrabold leading-tight">
                Smarter Cities.
                <br />
                <span className="text-emerald-400">Cleaner Futures.</span>
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-300">
                One common login for all verified NeatCity roles. Your backend-assigned role and Karachi district
                automatically route you to your private <code className="text-emerald-300">/app</code> portal.
              </p>
            </div>
            <div className="space-y-3 border-t border-navy-800 pt-6 text-xs text-slate-300">
              <div className="flex items-start gap-2.5">
                <Lock className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                <span>Citizens register publicly; Staff &amp; Team Leaders join strictly via secure invitations.</span>
              </div>
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                <span>Firebase email verification enforced before accessing protected routes.</span>
              </div>
            </div>
          </div>

          {/* Right Form Panel */}
          <div className="p-7 sm:p-10">
            <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-emerald-700">{eyebrow}</span>
            <h1 className="mt-1 font-display text-2xl font-extrabold text-navy-900 sm:text-3xl">{title}</h1>
            <p className="mt-1.5 text-sm text-slate-600">{subtitle}</p>
            <div className="mt-6">{children}</div>
            {footer && <div className="mt-6 border-t border-slate-100 pt-5 text-sm text-slate-600">{footer}</div>}
          </div>
        </div>
      </main>
    </div>
  );
}

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address.'),
  password: z.string().min(6, 'Enter your password.'),
});

export function LoginPage() {
  const auth = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const form = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  useEffect(() => {
    if (auth.profile) {
      navigate(auth.profile.public_code ? `/app/u/${auth.profile.public_code}` : ROLE_DASHBOARD_PATH[auth.profile.role], { replace: true });
    }
  }, [auth.profile, navigate]);

  const onSubmit = form.handleSubmit(async (values) => {
    setBusy(true);
    setError('');
    try {
      const user = await auth.signIn(values.email, values.password);
      navigate(user.public_code ? `/app/u/${user.public_code}` : ROLE_DASHBOARD_PATH[user.role], { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setBusy(false);
    }
  });

  return (
    <AuthShell
      eyebrow="Common Portal Sign In"
      title="Welcome back"
      subtitle="Sign in with your verified Citizen, Staff, Team Leader, or Admin account."
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span>
            New resident?{' '}
            <Link to="/register" className="font-semibold text-emerald-700 hover:underline">
              Create Citizen account
            </Link>
          </span>
          <Link to="/forgot-password" className="font-semibold text-civic-700 hover:underline">
            Forgot password?
          </Link>
        </div>
      }
    >
      {!auth.configured && (
        <div className="mb-4">
          <ErrorBanner message="Firebase Web configuration is missing. Copy frontend/.env.example to frontend/.env to enable login." />
        </div>
      )}
      {error && (
        <div className="mb-4">
          <ErrorBanner message={error} />
        </div>
      )}
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label className="nc-label" htmlFor="login-email">Email Address</label>
          <input id="login-email" className="nc-input" type="email" autoComplete="email" {...form.register('email')} placeholder="you@example.com" />
          {form.formState.errors.email && (
            <p className="mt-1 text-xs text-rose-600">{form.formState.errors.email.message}</p>
          )}
        </div>
        <div>
          <label className="nc-label" htmlFor="login-password">Password</label>
          <div className="relative">
            <input id="login-password" className="nc-input pr-11" type={showPassword ? 'text' : 'password'} autoComplete="current-password" {...form.register('password')} placeholder="••••••••" />
            <button type="button" className="absolute inset-y-0 right-0 grid w-11 place-items-center text-slate-500 hover:text-navy-900" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword}>
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {form.formState.errors.password && (
            <p className="mt-1 text-xs text-rose-600">{form.formState.errors.password.message}</p>
          )}
        </div>
        <button type="submit" disabled={busy} className="nc-btn-primary w-full py-3">
          {busy ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Verifying credentials…
            </>
          ) : (
            <>
              Sign in securely <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </form>
      <p className="mt-4 rounded-xl bg-slate-50 p-3 text-xs text-slate-500">
        Operational staff and team leaders join exclusively via invitation links issued by an Admin or District Team Leader.
      </p>
    </AuthShell>
  );
}

const citizenRegisterSchema = z.object({
  name: z.string().min(2, 'Enter your full name.').max(100),
  email: z.string().email('Enter a valid email address.'),
  phone: z.string().min(7, 'Enter a valid phone number.').max(24),
  password: z.string().min(8, 'Use at least 8 characters.'),
  city: z.string().min(2).max(80),
  district: z.string().min(2, 'Select your district.'),
  otherDistrict: z.string().optional(),
  area: z.string().min(2, 'Enter your area or block.').max(100),
  otherArea: z.string().optional(),
  address: z.string().min(5, 'Enter your street address.').max(240),
}).superRefine((values, context) => {
  if (values.district === 'Other' && (values.otherDistrict || '').trim().length < 2) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ['otherDistrict'], message: 'Enter your district name.' });
  }
  if (values.area === 'Other' && (values.otherArea || '').trim().length < 2) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ['otherArea'], message: 'Enter your area or locality.' });
  }
});

export function RegisterPage() {
  const auth = useAuth();
  const [error, setError] = useState('');
  const [sentEmail, setSentEmail] = useState('');
  const [deliveryMsg, setDeliveryMsg] = useState('');
  const [resending, setResending] = useState(false);

  const form = useForm({
    resolver: zodResolver(citizenRegisterSchema),
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      password: '',
      city: 'Karachi',
      district: 'Karachi East',
      area: '',
      otherDistrict: '',
      otherArea: '',
      address: '',
    },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    setError('');
    try {
      const res = await auth.registerCitizen(
        {
          name: values.name,
          email: values.email,
          phone: values.phone,
          city: values.city,
          district: values.district === 'Other' ? values.otherDistrict!.trim() : values.district,
          area: values.area === 'Other' ? values.otherArea!.trim() : values.area,
          address: values.address,
        },
        values.password
      );
      setSentEmail(values.email);
      setDeliveryMsg(
        res.verificationSent
          ? 'Verification email requested. Check your Inbox, Spam, or Promotions folder, then sign in.'
          : res.error || 'Account created, but Firebase could not send the verification email yet.'
      );
    } catch (err) {
      setError(loginErrorMessage(err));
    }
  });

  if (sentEmail) {
    return (
      <AuthShell
        eyebrow="Email Verification Required"
        title="Check your inbox"
        subtitle={`We sent a Firebase verification link to ${sentEmail}.`}
        footer={
          <Link to="/login" className="font-semibold text-emerald-700 hover:underline">
            Go to Sign In →
          </Link>
        }
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-950">
            <MailCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
            <span>{deliveryMsg}</span>
          </div>
          <button
            type="button"
            disabled={resending}
            className="nc-btn-outline w-full"
            onClick={async () => {
              setResending(true);
              try {
                await auth.sendVerification('/login');
                setDeliveryMsg('A fresh verification email was sent. Check Inbox and Spam.');
              } catch (err) {
                setDeliveryMsg(loginErrorMessage(err));
              } finally {
                setResending(false);
              }
            }}
          >
            {resending ? 'Sending…' : 'Resend Verification Email'}
          </button>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      eyebrow="Citizen Registration"
      title="Join NeatCity"
      subtitle="Create a verified citizen account to report waste issues and track verified clean-ups."
      footer={
        <div className="text-xs">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-emerald-700 hover:underline">
            Sign in
          </Link>
        </div>
      }
    >
      <div className="mb-4 rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2.5 text-xs text-sky-900">
        <strong>Citizen-only signup:</strong> Public registration creates a Citizen account. Staff and Team Leader
        roles cannot be selected here — they require a secure invitation link.
      </div>
      {error && (
        <div className="mb-4">
          <ErrorBanner message={error} />
        </div>
      )}
      <form onSubmit={onSubmit} className="space-y-3.5">
        <div className="grid gap-3.5 sm:grid-cols-2">
          <div>
            <label className="nc-label">Full Name *</label>
            <input className="nc-input" {...form.register('name')} placeholder="Your full name" />
            {form.formState.errors.name && <p className="mt-1 text-xs text-rose-600">{form.formState.errors.name.message}</p>}
          </div>
          <div>
            <label className="nc-label">Phone Number *</label>
            <input className="nc-input" type="tel" {...form.register('phone')} placeholder="03XX-XXXXXXX" />
            {form.formState.errors.phone && <p className="mt-1 text-xs text-rose-600">{form.formState.errors.phone.message}</p>}
          </div>
        </div>
        <div>
          <label className="nc-label">Email Address *</label>
          <input className="nc-input" type="email" {...form.register('email')} placeholder="you@example.com" />
          {form.formState.errors.email && <p className="mt-1 text-xs text-rose-600">{form.formState.errors.email.message}</p>}
        </div>
        <div>
          <label className="nc-label">Password (8+ chars) *</label>
          <input className="nc-input" type="password" {...form.register('password')} placeholder="Create a strong password" />
          {form.formState.errors.password && <p className="mt-1 text-xs text-rose-600">{form.formState.errors.password.message}</p>}
        </div>
        <div className="grid gap-3.5 sm:grid-cols-2">
          <div>
            <label className="nc-label" htmlFor="register-district">District *</label>
            <select id="register-district" className="nc-input" {...form.register('district', { onChange: () => { form.setValue('area', ''); form.setValue('otherArea', ''); } })}>
              {KARACHI_DISTRICTS.map((d) => <option key={d} value={d}>{d.replace('Karachi ', '')}</option>)}
              <option value="Other">Other</option>
            </select>
            {form.watch('district') === 'Other' && <div className="mt-2"><label className="nc-label" htmlFor="register-other-district">District name *</label><input id="register-other-district" className="nc-input" {...form.register('otherDistrict')} placeholder="Enter your district" />{form.formState.errors.otherDistrict && <p className="mt-1 text-xs text-rose-600">{form.formState.errors.otherDistrict.message}</p>}</div>}
          </div>
          <div>
            <label className="nc-label" htmlFor="register-area">Area / Locality *</label>
            <select id="register-area" className="nc-input" {...form.register('area')}>
              <option value="">Select an area</option>
              {(DISTRICT_DETAILS.find((item) => item.name === form.watch('district'))?.areas || []).map((area) => <option key={area} value={area}>{area}</option>)}
              <option value="Other">Other area</option>
            </select>
            {form.watch('area') === 'Other' && <div className="mt-2"><label className="nc-label" htmlFor="register-other-area">Area / Locality *</label><input id="register-other-area" className="nc-input" {...form.register('otherArea')} placeholder="Enter your area or locality" />{form.formState.errors.otherArea && <p className="mt-1 text-xs text-rose-600">{form.formState.errors.otherArea.message}</p>}</div>}
            {form.formState.errors.area && <p className="mt-1 text-xs text-rose-600">{form.formState.errors.area.message}</p>}
          </div>
        </div>
        <div>
          <label className="nc-label">Street Address *</label>
          <input className="nc-input" {...form.register('address')} placeholder="House / street / landmark" />
          {form.formState.errors.address && <p className="mt-1 text-xs text-rose-600">{form.formState.errors.address.message}</p>}
        </div>
        <button type="submit" disabled={form.formState.isSubmitting} className="nc-btn-primary w-full py-3">
          {form.formState.isSubmitting ? 'Creating account…' : 'Create Citizen Account'} <ArrowRight className="h-4 w-4" />
        </button>
      </form>
    </AuthShell>
  );
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  return (
    <AuthShell
      eyebrow="Account Recovery"
      title="Reset password"
      subtitle="Enter your account email and Firebase will send a password reset link if an account exists."
      footer={
        <Link to="/login" className="text-xs font-semibold text-emerald-700 hover:underline">
          ← Back to Sign In
        </Link>
      }
    >
      {sent ? (
        <SuccessBanner message="Password reset link requested. Check your Inbox and Spam folder." />
      ) : (
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!firebaseAuth) {
              setError('Firebase is not configured.');
              return;
            }
            setBusy(true);
            setError('');
            try {
              await sendPasswordResetEmail(firebaseAuth, email.trim());
              setSent(true);
            } catch (err) {
              setError(loginErrorMessage(err));
            } finally {
              setBusy(false);
            }
          }}
        >
          {error && <ErrorBanner message={error} />}
          <div>
            <label className="nc-label">Email Address</label>
            <input className="nc-input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
          </div>
          <button type="submit" disabled={busy} className="nc-btn-primary w-full py-3">
            {busy ? 'Sending…' : 'Send Reset Link'} <ArrowRight className="h-4 w-4" />
          </button>
        </form>
      )}
    </AuthShell>
  );
}

export function AcceptInvitePage() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const auth = useAuth();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [invite, setInvite] = useState<{
    id: string;
    email: string;
    full_name: string;
    role: 'team_leader' | 'staff';
    district: string;
    invited_by_name: string;
    expires_at: string;
  } | null>(null);
  const [error, setError] = useState('');
  const [doneMsg, setDoneMsg] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [area, setArea] = useState('');
  const [address, setAddress] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!token) {
      setError('No invitation token was found in this link.');
      setLoading(false);
      return;
    }
    apiService
      .validateInvitation(token)
      .then((data) => {
        setInvite(data);
        setName(data.full_name || '');
      })
      .catch((err) => setError(extractApiError(err)))
      .finally(() => setLoading(false));
  }, [token]);

  const handleAccept = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!invite) return;
    setBusy(true);
    setError('');
    try {
      const signedInSameEmail =
        auth.firebaseUser?.email?.toLowerCase() === invite.email.toLowerCase();
      if (signedInSameEmail && auth.firebaseUser?.emailVerified) {
        const created = await auth.completeInviteIfSignedIn({
          token,
          name,
          email: invite.email,
          phone,
          area,
          address,
        });
        navigate(created.public_code ? `/app/u/${created.public_code}` : ROLE_DASHBOARD_PATH[created.role], { replace: true });
        return;
      }
      if (password.length < 8) {
        setError('Create a password with at least 8 characters.');
        setBusy(false);
        return;
      }
      const res = await auth.registerFromInvite(
        { token, name, email: invite.email, phone, area, address },
        password
      );
      setDoneMsg(
        res.verificationSent
          ? `Account created! Verify ${invite.email} via the email link sent to your inbox, then sign in to activate your ${ROLE_TO_DISPLAY[invite.role]} access.`
          : res.error || 'Account created, but Firebase could not send the verification email.'
      );
    } catch (err) {
      setError(loginErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      eyebrow="Secure Operational Invitation"
      title="Accept Invitation"
      subtitle="Complete your verified setup. Your role and district are strictly controlled by this server-issued invite."
      footer={
        <Link to="/login" className="text-xs font-semibold text-emerald-700 hover:underline">
          Already verified? Sign in →
        </Link>
      }
    >
      {loading ? (
        <div className="flex items-center gap-2 py-8 text-sm text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin text-emerald-600" /> Validating invitation token…
        </div>
      ) : doneMsg ? (
        <SuccessBanner message={doneMsg} />
      ) : !invite ? (
        <ErrorBanner message={error || 'Invalid invitation link.'} />
      ) : (
        <form onSubmit={handleAccept} className="space-y-4">
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs text-emerald-950">
            <div className="flex items-center gap-2 font-bold">
              <KeyRound className="h-4 w-4 text-emerald-700" />
              Invited as {ROLE_TO_DISPLAY[invite.role]} · {invite.district}
            </div>
            <p className="mt-1 text-emerald-900/80">
              Email: <strong>{invite.email}</strong> · Invited by {invite.invited_by_name}
            </p>
          </div>
          {error && <ErrorBanner message={error} />}
          <div>
            <label className="nc-label">Invited Email (Locked)</label>
            <input className="nc-input" value={invite.email} readOnly disabled />
          </div>
          <div className="grid gap-3.5 sm:grid-cols-2">
            <div>
              <label className="nc-label">Full Name *</label>
              <input className="nc-input" required value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div>
              <label className="nc-label">Phone Number *</label>
              <input className="nc-input" required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="03XX-XXXXXXX" />
            </div>
          </div>
          <div className="grid gap-3.5 sm:grid-cols-2">
            <div>
              <label className="nc-label">Assigned Area / Zone *</label>
              <input className="nc-input" required value={area} onChange={(e) => setArea(e.target.value)} placeholder="e.g. Block 7" />
            </div>
            <div>
              <label className="nc-label">Address (optional)</label>
              <input className="nc-input" value={address} onChange={(e) => setAddress(e.target.value)} />
            </div>
          </div>
          {!(auth.firebaseUser?.email?.toLowerCase() === invite.email.toLowerCase() && auth.firebaseUser?.emailVerified) && (
            <div>
              <label className="nc-label">Create Password (8+ chars) *</label>
              <input className="nc-input" type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
          )}
          <button type="submit" disabled={busy} className="nc-btn-primary w-full py-3">
            {busy ? 'Activating…' : 'Complete Invitation Setup'} <ArrowRight className="h-4 w-4" />
          </button>
        </form>
      )}
    </AuthShell>
  );
}
