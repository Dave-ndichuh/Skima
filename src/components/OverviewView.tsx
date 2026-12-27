import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  GitBranch,
  Layers,
  Plus,
  ShieldCheck,
} from 'lucide-react';
import { ALL_CURRICULUM_PACKAGES } from '../data';
import { GOVERNANCE_BY_TRACK, KNQF_ARTICULATION_MAP } from '../data/shared';
import type {
  ActiveView,
  AuditReport,
  PlanDocument,
  TenantBranding,
  TrackId,
} from '../types/domain';
import { AuditStatusPill, LifecycleBadge, TrackBadge } from './Badges';

interface OverviewViewProps {
  plans: PlanDocument[];
  activePlan: PlanDocument;
  activeTrack: TrackId;
  audit: AuditReport;
  tenant: TenantBranding;
  onOpenPlan: (planId: string) => void;
  onCreateFromPackage: (packageId: string) => void;
  onSelectView: (view: ActiveView) => void;
}

export function OverviewView({
  plans,
  activePlan,
  activeTrack,
  audit,
  tenant,
  onOpenPlan,
  onCreateFromPackage,
  onSelectView,
}: OverviewViewProps) {
  const gov = GOVERNANCE_BY_TRACK[activeTrack];
  const trackPackages = ALL_CURRICULUM_PACKAGES.filter((p) => p.track === activeTrack);
  const { budget } = activePlan.schedule;

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="heritage-bar h-1 w-full" />
        <div className="grid gap-6 p-6 lg:grid-cols-[1.5fr_1fr]">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <TrackBadge track={activeTrack} />
              <span className="font-mono text-[11px] font-medium text-slate-500">
                {gov.knqfRange}
              </span>
            </div>
            <h2 className="mt-3 font-serif text-3xl tracking-tight text-slate-900 sm:text-4xl">
              {gov.label}
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
              {gov.cohortLabel}. Governed by <strong className="text-slate-800">{gov.authorities.join(', ')}</strong>.{' '}
              Primary planning artifact is <strong className="text-slate-800">{gov.planningArtifact}</strong> using{' '}
              <span className="text-slate-700">{gov.assessmentParadigm}</span>.
            </p>
            <div className="mt-5 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => onSelectView('editor')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#182026] px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
              >
                Open {gov.planningArtifact} Editor <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onSelectView('scheduler')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Configure Calendar & Overflow
              </button>
              <button
                type="button"
                onClick={() => onSelectView('qa')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
                Run QA Failure-Mode Lab
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-[#FAF9F5] p-4">
            <div>
              <p className="text-[11px] font-semibold text-slate-500">Scheduled Budget</p>
              <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                {budget.scheduledSlots}
                <span className="text-sm font-medium text-slate-400">/{budget.netAvailableSlots}</span>
              </p>
              <p className="text-[10px] text-slate-500">{budget.utilizationPct}% term utilization</p>
            </div>
            <div>
              <p className="text-[11px] font-semibold text-slate-500">QA Guardrails</p>
              <div className="mt-1.5">
                <AuditStatusPill score={audit.score} status={audit.status} />
              </div>
              <p className="mt-1 text-[10px] text-slate-500">
                {audit.findings.filter((f) => f.severity === 'CRITICAL').length} critical ·{' '}
                {audit.findings.filter((f) => f.severity === 'WARNING').length} warnings
              </p>
            </div>
            <div>
              <p className="text-[11px] font-semibold text-slate-500">Explicit Deferrals</p>
              <p className={`mt-1 font-mono text-2xl font-bold tabular-nums ${budget.deferredSlots > 0 ? 'text-amber-700' : 'text-emerald-800'}`}>
                {budget.deferredSlots}
              </p>
              <p className="text-[10px] text-slate-500">
                {budget.accountingBalanced ? 'Balanced · 0 silent drops' : 'Unbalanced! Check QA'}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-semibold text-slate-500">Institution Tenant</p>
              <p className="mt-1 line-clamp-2 text-xs font-bold leading-snug text-slate-800">{tenant.institutionName}</p>
              <p className="truncate font-mono text-[10px] text-slate-500">{tenant.registrationCode}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Active Plans Across All Tiers */}
      <section className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Saved Curriculum Plans (IndexedDB)</h3>
              <p className="text-xs text-slate-500">Isolated per regulatory tier — switching plans automatically swaps schema & export templates.</p>
            </div>
            <Layers className="h-4 w-4 text-slate-400" />
          </div>

          <div className="mt-4 divide-y divide-slate-100">
            {plans.map((p) => {
              const isSelected = p.id === activePlan.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onOpenPlan(p.id)}
                  className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-3 text-left transition ${
                    isSelected ? 'bg-slate-50 ring-1 ring-slate-200' : 'hover:bg-slate-50/70'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <TrackBadge track={p.track} />
                      <LifecycleBadge state={p.lifecycleState} revision={p.revision} />
                      {p.immutableHash && (
                        <span className="font-mono text-[10px] text-indigo-700">#{p.immutableHash.slice(0, 8)}</span>
                      )}
                    </div>
                    <p className="mt-1 truncate text-sm font-semibold text-slate-900">{p.title}</p>
                    <p className="font-mono text-[11px] text-slate-500">
                      {p.schedule.budget.scheduledSlots} scheduled · {p.schedule.budget.deferredSlots} deferred · {p.packageVersion}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs font-semibold text-slate-600">
                    {isSelected ? 'Active →' : 'Open'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Create new from catalog packages */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">{gov.shortLabel} Canonical Designs</h3>
              <p className="text-xs text-slate-500">Instantiate a fresh draft from a versioned curriculum graph.</p>
            </div>
            <GitBranch className="h-4 w-4 text-slate-400" />
          </div>

          <div className="mt-4 space-y-2.5">
            {trackPackages.map((pkg) => (
              <div
                key={pkg.id}
                className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 bg-[#FAF9F5] p-3.5"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] font-bold text-slate-600">{pkg.code}</span>
                    <span className="rounded bg-white px-1.5 py-0.5 font-mono text-[9px] font-semibold text-slate-500 ring-1 ring-slate-200">
                      {pkg.version}
                    </span>
                  </div>
                  <p className="mt-1 text-sm font-semibold text-slate-900">{pkg.title}</p>
                  <p className="text-[11px] text-slate-500">
                    {pkg.cohort} · {pkg.outcomes.length} outcomes · KNQF L{pkg.knqfLevel}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onCreateFromPackage(pkg.id)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#14532D] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#0f3f22]"
                >
                  <Plus className="h-3.5 w-3.5" /> New Draft
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Regulatory & KNQF Articulation Matrix */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Kenya National Education & KNQF Articulation Matrix</h3>
            <p className="text-xs text-slate-500">
              Separating authoring authorities, templates, and assessment paradigms — preventing KICD/CDACC conflation.
            </p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800">
            <CheckCircle2 className="h-3.5 w-3.5" /> Schema Isolation Active
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold tracking-wide text-slate-600 uppercase">
                <th className="px-3 py-2.5">KNQF Level</th>
                <th className="px-3 py-2.5">Track</th>
                <th className="px-3 py-2.5">Cohort / Pathway</th>
                <th className="px-3 py-2.5">Qualification</th>
                <th className="px-3 py-2.5">Articulation Bridge</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {KNQF_ARTICULATION_MAP.map((row) => (
                <tr key={row.track} className={row.track === activeTrack ? 'bg-emerald-50/40' : ''}>
                  <td className="px-3 py-2.5 font-mono font-semibold text-slate-800">{row.knqfLevel}</td>
                  <td className="px-3 py-2.5"><TrackBadge track={row.track} /></td>
                  <td className="px-3 py-2.5 text-slate-700">{row.pathway}</td>
                  <td className="px-3 py-2.5 font-medium text-slate-800">{row.qualification}</td>
                  <td className="px-3 py-2.5 text-slate-600">{row.creditBridge}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Active Deferral Notice if any */}
      {budget.deferredSlots > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
            <div>
              <p className="text-sm font-bold text-amber-950">
                {budget.deferredSlots} slot(s) marked DEFERRED_NEXT_TERM (no silent truncation)
              </p>
              <p className="text-xs text-amber-800">
                Calendar disruptions reduced available slots below required curriculum outcomes. Review the overflow ledger in Calendar & Engine.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onSelectView('scheduler')}
            className="rounded-lg bg-amber-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-900"
          >
            Inspect Overflow Ledger
          </button>
        </div>
      )}
    </div>
  );
}
