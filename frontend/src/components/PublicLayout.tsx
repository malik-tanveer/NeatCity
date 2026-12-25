import { useState, type ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { ArrowRight, ChevronDown, Github, MapPin, Menu, ShieldCheck, X } from 'lucide-react';
import { BrandLogo } from './ui';

const MAIN_LINKS = [
  { label: 'About', to: '/about' },
  { label: 'How It Works', to: '/how-it-works' },
  { label: 'Hierarchy', to: '/hierarchy' },
  { label: 'Districts', to: '/districts' },
  { label: 'Features', to: '/features' },
];

const MORE_LINKS = [
  { label: 'Our Team', to: '/team' },
  { label: 'Help & FAQs', to: '/help' },
  { label: 'Contact', to: '/contact' },
];

export function PublicNavbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="nc-container flex h-16 items-center justify-between gap-4">
        <Link to="/" className="shrink-0">
          <BrandLogo subtitle="Karachi Civic Tech" />
        </Link>

        <nav className="hidden items-center gap-1 lg:flex">
          {MAIN_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `rounded-lg px-3 py-2 text-sm font-medium transition ${
                  isActive ? 'bg-emerald-50 text-emerald-700' : 'text-slate-600 hover:bg-slate-100 hover:text-navy-900'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
          <div className="relative">
            <button
              type="button"
              onClick={() => setMoreOpen((v) => !v)}
              onBlur={() => setTimeout(() => setMoreOpen(false), 160)}
              className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-navy-900"
            >
              Project <ChevronDown className={`h-4 w-4 transition ${moreOpen ? 'rotate-180' : ''}`} />
            </button>
            {moreOpen && (
              <div className="absolute right-0 mt-1.5 w-44 rounded-xl border border-slate-200 bg-white p-1.5 shadow-elevated">
                {MORE_LINKS.map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setMoreOpen(false)}
                    className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-700"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </nav>

        <div className="hidden items-center gap-2.5 lg:flex">
          <Link to="/login" className="rounded-lg px-3.5 py-2 text-sm font-semibold text-navy-900 transition hover:bg-slate-100">
            Sign in
          </Link>
          <Link to="/register" className="nc-btn-primary py-2">
            Citizen Sign Up <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <button
          type="button"
          className="inline-flex rounded-lg p-2 text-slate-700 hover:bg-slate-100 lg:hidden"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 lg:hidden">
          <nav className="flex flex-col gap-1">
            {[...MAIN_LINKS, ...MORE_LINKS].map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-2.5 text-sm font-medium ${
                    isActive ? 'bg-emerald-50 text-emerald-700' : 'text-slate-700 hover:bg-slate-50'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
          <div className="mt-4 flex flex-col gap-2 border-t border-slate-100 pt-4">
            <Link to="/login" onClick={() => setMobileOpen(false)} className="nc-btn-outline w-full">
              Sign in
            </Link>
            <Link to="/register" onClick={() => setMobileOpen(false)} className="nc-btn-primary w-full">
              Citizen Sign Up <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}

export function PublicFooter() {
  return (
    <footer className="bg-navy-900 text-slate-300">
      <div className="nc-container py-14">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
          <div>
            <BrandLogo dark subtitle="Civic Operations Platform" />
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-400">
              Smarter Cities. Cleaner Futures. A structured civic technology platform built for the CodeStorm Karachi
              Hackathon to coordinate waste reporting, district operations, field evidence, and human verification.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-navy-800 px-3 py-1">
                <MapPin className="h-3.5 w-3.5 text-emerald-400" /> Karachi, Pakistan
              </span>
              <a
                href="https://github.com/malik-tanveer/NeatCity"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-navy-800 px-3 py-1 transition hover:text-white"
              >
                <Github className="h-3.5 w-3.5" /> Source Repo
              </a>
            </div>
          </div>

          <FooterCol
            title="Platform"
            links={[
              ['Home', '/'],
              ['About NeatCity', '/about'],
              ['How It Works', '/how-it-works'],
              ['Role Hierarchy', '/hierarchy'],
              ['Features', '/features'],
            ]}
          />
          <FooterCol
            title="Karachi & Project"
            links={[
              ['Karachi Districts', '/districts'],
              ['Our Team', '/team'],
              ['Help & FAQs', '/help'],
              ['Contact Us', '/contact'],
            ]}
          />
          <FooterCol
            title="Access & Legal"
            links={[
              ['Sign In', '/login'],
              ['Citizen Registration', '/register'],
              ['Privacy Policy (Draft)', '/privacy'],
              ['Terms & Conditions (Draft)', '/terms'],
            ]}
          />
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-navy-700/80 pt-6 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            <span>Independent hackathon civic-tech project · Not an active government service.</span>
          </div>
          <span>© 2026 NeatCity · CodeStorm Karachi</span>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <div>
      <h4 className="mb-4 text-xs font-bold uppercase tracking-widest text-white">{title}</h4>
      <ul className="space-y-2.5">
        {links.map(([label, to]) => (
          <li key={to}>
            <Link to={to} className="text-sm text-slate-400 transition hover:text-emerald-400">
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-[#f6f8f7]">
      <PublicNavbar />
      <main className="flex-1">{children}</main>
      <PublicFooter />
    </div>
  );
}

export function PublicPageHero({
  eyebrow,
  title,
  highlight,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  highlight?: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <section className="border-b border-slate-200/80 bg-white">
      <div className="nc-container py-14 sm:py-20">
        <div className="max-w-3xl">
          <span className="nc-eyebrow">{eyebrow}</span>
          <h1 className="mt-4 font-display text-4xl font-extrabold tracking-tight text-navy-900 sm:text-5xl">
            {title} {highlight && <span className="text-emerald-600">{highlight}</span>}
          </h1>
          <p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg">{description}</p>
          {children && <div className="mt-7 flex flex-wrap gap-3">{children}</div>}
        </div>
      </div>
    </section>
  );
}

export function PublicCtaBand() {
  return (
    <section className="py-16">
      <div className="nc-container">
        <div className="flex flex-col items-start justify-between gap-6 rounded-3xl bg-navy-900 px-8 py-12 text-white shadow-elevated lg:flex-row lg:items-center lg:px-12">
          <div className="max-w-2xl">
            <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-400">
              Take Action in Your Neighborhood
            </span>
            <h2 className="mt-2 font-display text-2xl font-extrabold sm:text-3xl">
              Every documented report creates a traceable path toward resolution.
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              Register as a citizen to submit reports with photos and location, or sign in to your assigned NeatCity workspace.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/register" className="nc-btn-primary">
              Register as Citizen <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/contact"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-navy-600 bg-navy-800 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-navy-700"
            >
              Contact Team
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
