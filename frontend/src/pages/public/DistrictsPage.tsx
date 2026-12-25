import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, MapPin, ShieldCheck } from 'lucide-react';
import { PublicCtaBand, PublicLayout, PublicPageHero } from '../../components/PublicLayout';
import { KarachiDistrictMapSVG } from '../../components/ui';
import { DISTRICT_DETAILS, type DistrictInfo } from '../../lib/domain';

export function DistrictsPage() {
  const [selected, setSelected] = useState<DistrictInfo>(DISTRICT_DETAILS[4]); // Karachi South

  return (
    <PublicLayout>
      <PublicPageHero
        eyebrow="Karachi, Pakistan"
        title="All seven"
        highlight="Karachi districts."
        description="NeatCity organizes waste reports, Team Leader scopes, Staff assignments, and analytics around Karachi’s seven administrative districts: South, East, Central, West, Korangi, Malir, and Keamari."
      />

      <section className="py-14">
        <div className="nc-container space-y-12">
          <div className="grid items-start gap-8 lg:grid-cols-[1.15fr_0.85fr]">
            <KarachiDistrictMapSVG selected={selected.name} onSelect={setSelected} />
            <div className="nc-card p-7">
              <span className="nc-eyebrow">{selected.code}</span>
              <h2 className="mt-3 font-display text-2xl font-extrabold text-navy-900">{selected.name}</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{selected.profile}</p>

              <div className="mt-5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Representative Localities
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {selected.areas.map((area) => (
                    <span
                      key={area}
                      className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200/70"
                    >
                      {area}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-5 rounded-xl bg-slate-50 p-4 text-xs leading-relaxed text-slate-600">
                <strong className="block font-bold text-navy-900">Operational Coordination Focus</strong>
                <span className="mt-1 block">{selected.focus}</span>
              </div>

              <div className="mt-5 flex items-center gap-2 text-xs text-slate-500">
                <MapPin className="h-4 w-4 text-emerald-600" />
                <span>
                  Reference coordinates: {selected.center.lat.toFixed(3)}° N, {selected.center.lng.toFixed(3)}° E
                </span>
              </div>
            </div>
          </div>

          {/* All 7 District Cards */}
          <div>
            <h2 className="font-display text-2xl font-extrabold text-navy-900">District Directory</h2>
            <p className="mt-1 text-sm text-slate-600">
              Select any card to highlight its zone on the schematic map above. No municipal staffing or active coverage counts are claimed.
            </p>
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {DISTRICT_DETAILS.map((d) => {
                const isSelected = selected.name === d.name;
                return (
                  <button
                    key={d.name}
                    type="button"
                    onClick={() => setSelected(d)}
                    className={`nc-card flex flex-col p-6 text-left transition ${
                      isSelected ? 'border-emerald-500 ring-2 ring-emerald-500/20' : 'hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-widest text-emerald-700">{d.code}</span>
                      <MapPin className={`h-4 w-4 ${isSelected ? 'text-emerald-600' : 'text-slate-400'}`} />
                    </div>
                    <h3 className="mt-2 font-display text-xl font-bold text-navy-900">{d.name}</h3>
                    <p className="mt-2 text-xs leading-relaxed text-slate-600">{d.profile}</p>
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {d.areas.map((a) => (
                        <span key={a} className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                          {a}
                        </span>
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-6 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
              <div className="text-sm text-emerald-950">
                <strong className="font-bold">Strict District Access Isolation:</strong> Team Leaders and Staff can only
                access records belonging to their assigned district. Admins hold city-wide oversight across all seven zones.
              </div>
            </div>
            <Link to="/hierarchy" className="nc-btn-primary shrink-0">
              See Access Rules <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      <PublicCtaBand />
    </PublicLayout>
  );
}
