import {
  AlertTriangle,
  CheckCircle2,
  FlaskConical,
  RefreshCw,
  ShieldCheck,
  ShieldX,
  Wrench,
} from 'lucide-react';
import { GOVERNANCE_BY_TRACK } from '../data/shared';
import type { AuditReport, AuditRuleId, PlanDocument } from '../types/domain';
import { AuditStatusPill } from './Badges';

interface QAViewProps {
  plan: PlanDocument;
  audit: AuditReport;
  isLocked: boolean;
  onInjectFailure: (mode: 'OUTCOME_DRIFT' | 'ASSESSMENT_MISMATCH' | 'TEMPLATE_LEAKAGE' | 'SILENT_TRUNCATION') => void;
  onAutoRemediate: () => void;
  onRescheduleClean: () => void;
}

const RULE_META: Record<AuditRuleId, { title: string; desc: string }> = {
  OUTCOME_DRIFT: {
    title: 'Outcome Drift',
    desc: 'Ensures measurable Bloom verbs & context match canonical KICD/CDACC/CUE records.',
  },
  ASSESSMENT_MISMATCH: {
    title: 'Assessment Mismatch',
    desc: 'Blocks pairing practical/psychomotor verbs solely with written recall exams.',
  },
  TEMPLATE_LEAKAGE: {
    title: 'Template Leakage',
    desc: 'Prevents TVET Performance Criteria / PoE leaking into Basic Ed (and vice versa).',
  },
  SILENT_TRUNCATION: {
    title: 'Silent Truncation',
    desc: 'Proves scheduled + DEFERRED_NEXT_TERM === total required curriculum slots.',
  },
  RESOURCE_CAPACITY: {
    title: 'Resource & Lab Constraints',
    desc: 'Checks facility seat capacity, equipment, consumables & maintenance windows.',
  },
  PROVENANCE_COVERAGE: {
    title: 'Provenance Coverage',
    desc: 'Confirms every row carries source_design_version and source_outcome_id.',
  },
};

export function QAView({
  plan,
  audit,
  isLocked,
  onInjectFailure,
  onAutoRemediate,
  onRescheduleClean,
}: QAViewProps) {
  const gov = GOVERNANCE_BY_TRACK[plan.track];
  const criticalCount = audit.findings.filter((f) => f.severity === 'CRITICAL').length;
  const hasTruncationError = !audit.byRule.SILENT_TRUNCATION.passed;

  return (
    <div className="space-y-5">
      {/* Header Scorecard */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-emerald-700" />
            <h2 className="font-serif text-2xl text-slate-900">Deterministic QA & Failure-Mode Lab</h2>
            <AuditStatusPill score={audit.score} status={audit.status} />
          </div>
          <p className="mt-1 text-xs text-slate-600">
            Active schema guard: <strong className="text-slate-800">{gov.label}</strong> ({plan.packageVersion}).{' '}
            Exports are automatically blocked if Template Leakage is detected.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {!isLocked && hasTruncationError && (
            <button
              type="button"
              onClick={onRescheduleClean}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-800"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Re-Run Deterministic Scheduler
            </button>
          )}
          {!isLocked && criticalCount > 0 && (
            <button
              type="button"
              onClick={onAutoRemediate}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#14532D] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0f3f22]"
            >
              <Wrench className="h-3.5 w-3.5" /> Auto-Remediate Fixable Issues
            </button>
          )}
        </div>
      </section>

      {/* 6 Rule Cards */}
      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {(Object.keys(RULE_META) as AuditRuleId[]).map((rId) => {
          const stat = audit.byRule[rId];
          const meta = RULE_META[rId];
          return (
            <div
              key={rId}
              className={`rounded-2xl border p-4 shadow-xs ${
                stat.critical > 0
                  ? 'border-rose-300 bg-rose-50/70'
                  : stat.count > 0
                    ? 'border-amber-200 bg-amber-50/50'
                    : 'border-emerald-200 bg-white'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-xs font-bold text-slate-900">{meta.title}</h3>
                {stat.critical > 0 ? (
                  <ShieldX className="h-4 w-4 shrink-0 text-rose-700" />
                ) : stat.count > 0 ? (
                  <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
                ) : (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
                )}
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-600">{meta.desc}</p>
              <div className="mt-3 flex items-center justify-between font-mono text-[10px]">
                <span className={stat.critical > 0 ? 'font-bold text-rose-800' : stat.count > 0 ? 'font-bold text-amber-800' : 'font-bold text-emerald-800'}>
                  {stat.critical > 0 ? `FAIL (${stat.critical} crit)` : stat.count > 0 ? `WARN (${stat.count})` : 'PASS'}
                </span>
                <span className="text-slate-400">{rId}</span>
              </div>
            </div>
          );
        })}
      </section>

      {/* Interactive High-Risk Failure Mode Injection Lab */}
      <section className="rounded-2xl border border-slate-200 bg-[#FAF9F5] p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <FlaskConical className="h-4 w-4 text-amber-700" />
              Interactive Failure-Mode Simulation Lab
            </h3>
            <p className="mt-0.5 text-xs text-slate-600">
              Inject any of the 4 high-risk Kenyan curriculum failure modes to verify the deterministic guardrail catches & blocks unsafe exports.
            </p>
          </div>
          {isLocked && (
            <span className="rounded bg-slate-200 px-2 py-1 text-[10px] font-semibold text-slate-700">
              Unlock / create Draft to inject tests
            </span>
          )}
        </div>

        <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          <button
            type="button"
            disabled={isLocked}
            onClick={() => onInjectFailure('OUTCOME_DRIFT')}
            className="rounded-xl border border-slate-300 bg-white p-3 text-left transition hover:border-rose-400 hover:bg-rose-50/40 disabled:opacity-50"
          >
            <span className="font-mono text-[10px] font-bold text-rose-700">TEST 01</span>
            <p className="mt-0.5 text-xs font-bold text-slate-900">Inject Outcome Drift</p>
            <p className="mt-0.5 text-[10px] text-slate-500">Paraphrase Row 1 and drop measurable Bloom verb.</p>
          </button>

          <button
            type="button"
            disabled={isLocked}
            onClick={() => onInjectFailure('ASSESSMENT_MISMATCH')}
            className="rounded-xl border border-slate-300 bg-white p-3 text-left transition hover:border-rose-400 hover:bg-rose-50/40 disabled:opacity-50"
          >
            <span className="font-mono text-[10px] font-bold text-rose-700">TEST 02</span>
            <p className="mt-0.5 text-xs font-bold text-slate-900">Inject Assessment Mismatch</p>
            <p className="mt-0.5 text-[10px] text-slate-500">Pair practical outcome solely with Written Exam.</p>
          </button>

          <button
            type="button"
            disabled={isLocked}
            onClick={() => onInjectFailure('TEMPLATE_LEAKAGE')}
            className="rounded-xl border border-slate-300 bg-white p-3 text-left transition hover:border-rose-400 hover:bg-rose-50/40 disabled:opacity-50"
          >
            <span className="font-mono text-[10px] font-bold text-rose-700">TEST 03</span>
            <p className="mt-0.5 text-xs font-bold text-slate-900">Inject Template Leakage</p>
            <p className="mt-0.5 text-[10px] text-slate-500">Leak cross-tier KICD ↔ CDACC terminology into row.</p>
          </button>

          <button
            type="button"
            disabled={isLocked}
            onClick={() => onInjectFailure('SILENT_TRUNCATION')}
            className="rounded-xl border border-slate-300 bg-white p-3 text-left transition hover:border-rose-400 hover:bg-rose-50/40 disabled:opacity-50"
          >
            <span className="font-mono text-[10px] font-bold text-rose-700">TEST 04</span>
            <p className="mt-0.5 text-xs font-bold text-slate-900">Simulate Silent Truncation</p>
            <p className="mt-0.5 text-[10px] text-slate-500">Drop final slot without DEFERRED_NEXT_TERM logging.</p>
          </button>
        </div>
      </section>

      {/* Findings List */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <h3 className="text-sm font-bold text-slate-900">Live Audit Findings ({audit.findings.length})</h3>
        {audit.findings.length === 0 ? (
          <div className="mt-3 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-semibold text-emerald-900">
            <CheckCircle2 className="h-5 w-5" />
            All deterministic compliance rules passed with zero warnings or critical findings. Safe for export & HOD sign-off.
          </div>
        ) : (
          <div className="mt-3 space-y-2">
            {audit.findings.map((f) => (
              <div
                key={f.id}
                className={`rounded-xl border p-3.5 text-xs ${
                  f.severity === 'CRITICAL'
                    ? 'border-rose-200 bg-rose-50/60'
                    : f.severity === 'WARNING'
                      ? 'border-amber-200 bg-amber-50/60'
                      : 'border-sky-200 bg-sky-50/60'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded px-1.5 py-0.5 font-mono text-[9px] font-bold ${
                        f.severity === 'CRITICAL'
                          ? 'bg-rose-700 text-white'
                          : f.severity === 'WARNING'
                            ? 'bg-amber-600 text-white'
                            : 'bg-sky-700 text-white'
                      }`}
                    >
                      {f.severity}
                    </span>
                    <span className="font-bold text-slate-900">{f.title}</span>
                  </div>
                  <span className="font-mono text-[10px] text-slate-500">{f.ruleId}</span>
                </div>
                <p className="mt-1 text-slate-700">{f.detail}</p>
                <p className="mt-1 text-[11px] font-medium text-slate-600">
                  <strong>Remediation:</strong> {f.remediationHint}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
