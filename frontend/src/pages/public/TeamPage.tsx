import { Link } from 'react-router-dom';
import { ArrowRight, Award, Github, GraduationCap, MapPin } from 'lucide-react';
import { PublicCtaBand, PublicLayout, PublicPageHero } from '../../components/PublicLayout';
import { DEVELOPERS } from '../../lib/domain';

export function TeamPage() {
  return (
    <PublicLayout>
      <PublicPageHero
        eyebrow="Our Team · CodeStorm Karachi"
        title="Meet the developers behind"
        highlight="NeatCity."
        description="Built by two AI & Data Science learners who completed coursework at Saylani Mass IT Training (SMIT) under the Sir Furqan Ifthikar  IT Training Program."
      />

      <section className="py-14">
        <div className="nc-container space-y-12">
          <div className="grid gap-6 md:grid-cols-2">
            {DEVELOPERS.map((dev, index) => (
              <article key={dev.name} className="nc-card flex flex-col p-8">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-navy-900 font-display text-xl font-extrabold text-emerald-400 shadow-sm">
                    {dev.initials}
                  </div>
                  <span className="rounded-full bg-emerald-50 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-emerald-800 ring-1 ring-emerald-200">
                    Developer 0{index + 1}
                  </span>
                </div>
                <h2 className="mt-5 font-display text-2xl font-extrabold text-navy-900">{dev.name}</h2>
                <p className="mt-1 text-sm font-semibold text-emerald-700">{dev.role}</p>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">{dev.bio}</p>

                <div className="mt-6 grid gap-3 rounded-xl bg-slate-50 p-4 text-xs text-slate-600">
                  <div className="flex items-center gap-2">
                    <GraduationCap className="h-4 w-4 text-emerald-600" />
                    <span>Saylani Mass IT Training (SMIT) · Sir Furqan Ifthikar  IT Training Program</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-civic-600" />
                    <span>Karachi, Pakistan</span>
                  </div>
                </div>

                <div className="mt-6">
                  {dev.github ? (
                    <a
                      href={dev.github}
                      target="_blank"
                      rel="noreferrer"
                      className="nc-btn-navy inline-flex"
                    >
                      <Github className="h-4 w-4" /> View GitHub Profile <ArrowRight className="h-4 w-4" />
                    </a>
                  ) : (
                    <div className="inline-flex items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-2.5 text-xs font-medium text-slate-500">
                      <Github className="h-4 w-4" /> Verified GitHub link pending from developer
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>

          <div className="nc-card flex flex-col items-start justify-between gap-6 p-8 md:flex-row md:items-center">
            <div className="flex items-start gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-sky-50 text-civic-700">
                <Award className="h-6 w-6" />
              </span>
              <div>
                <h3 className="font-display text-xl font-bold text-navy-900">CodeStorm Karachi Hackathon Project</h3>
                <p className="mt-1 max-w-2xl text-sm text-slate-600">
                  Inspired by Task 4 (<em>Saaf Karachi — Clean and Cool</em>), NeatCity reimagines neighborhood waste reporting
                  as a secure, role-isolated, evidence-verified civic operations system. All project details reflect real work
                  only — no invented team members or unverified achievements.
                </p>
              </div>
            </div>
            <Link to="/contact" className="nc-btn-outline shrink-0">
              Contact the Team
            </Link>
          </div>
        </div>
      </section>

      <PublicCtaBand />
    </PublicLayout>
  );
}
