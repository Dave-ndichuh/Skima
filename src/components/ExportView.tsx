import { AlertTriangle, FileJson, FileSpreadsheet, FileText, Printer, ShieldX } from 'lucide-react';
import { GOVERNANCE_BY_TRACK } from '../data/shared';
import { exportPlanToDocx, exportPlanToJsonSnapshot } from '../exporters/exportDocx';
import { exportPlanToExcel, getTierColumnHeaders, getTierRowCells } from '../exporters/exportExcel';
import type { AuditReport, CurriculumPackage, PlanDocument, TenantBranding } from '../types/domain';
import { LifecycleBadge, TrackBadge } from './Badges';

interface ExportViewProps {
  plan: PlanDocument;
  pkg: CurriculumPackage;
  tenant: TenantBranding;
  audit: AuditReport;
  onNotify: (msg: string) => void;
}

export function ExportView({ plan, pkg, tenant, audit, onNotify }: ExportViewProps) {
  const gov = GOVERNANCE_BY_TRACK[plan.track];
  const headers = getTierColumnHeaders(plan.track);
  const leakageBlocked = audit.byRule.TEMPLATE_LEAKAGE.critical > 0;

  const handleExcel = () => {
    const res = exportPlanToExcel(plan, pkg, tenant);
    onNotify(res.ok ? `Exported Excel workbook: ${res.filename}` : res.blockedReason ?? 'Export blocked.');
  };

  const handleDocx = async () => {
    const res = await exportPlanToDocx(plan, pkg, tenant);
    onNotify(res.ok ? `Exported Word document: ${res.filename}` : res.blockedReason ?? 'Export blocked.');
  };

  const handleJson = () => {
    const name = exportPlanToJsonSnapshot(plan, pkg, tenant);
    onNotify(`Saved immutable JSON snapshot: ${name}`);
  };

  const handlePrint = () => {
    if (leakageBlocked) {
      onNotify('Template Leakage Guard blocked print/PDF export. Fix cross-tier contamination in QA Lab first.');
      return;
    }
    window.print();
  };

  return (
    <div className="space-y-5">
      {/* Action Bar */}
      <div className="no-print rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-serif text-2xl text-slate-900">Deterministic Export & Print Preview</h2>
            <p className="text-xs text-slate-600">
              Tier-isolated official <strong className="text-slate-800">{gov.planningArtifact}</strong> for{' '}
              <strong>{tenant.institutionName}</strong>.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleExcel}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#14532D] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#0f3f22]"
            >
              <FileSpreadsheet className="h-4 w-4" /> Export .xlsx
            </button>
            <button
              type="button"
              onClick={handleDocx}
              className="inline-flex items-center gap-1.5 rounded-lg bg-sky-800 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-sky-900"
            >
              <FileText className="h-4 w-4" /> Export .docx
            </button>
            <button
              type="button"
              onClick={handleJson}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <FileJson className="h-4 w-4" /> JSON Snapshot
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#182026] px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <Printer className="h-4 w-4" /> Print / Save PDF
            </button>
          </div>
        </div>

        {leakageBlocked && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-300 bg-rose-50 p-3 text-xs text-rose-900">
            <ShieldX className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              <strong>Template Leakage Guard Active:</strong> Document exports are locked until cross-tier contamination ({audit.byRule.TEMPLATE_LEAKAGE.critical} critical issue) is remediated in the QA & Failure Lab.
            </span>
          </div>
        )}
      </div>

      {/* Printable Official Sheet */}
      <article className="print-sheet mx-auto overflow-hidden rounded-2xl border border-slate-300 bg-white shadow-sm">
        <div className="heritage-bar h-2 w-full" />

        {/* Official Institutional Letterhead */}
        <div className="border-b-2 border-slate-800 px-6 py-5 text-center">
          <div className="flex items-center justify-center gap-4">
            <div
              className="flex h-12 w-12 items-center justify-center rounded-xl text-lg font-extrabold text-white shadow-xs"
              style={{ backgroundColor: tenant.primaryColor }}
            >
              {tenant.emblemInitials}
            </div>
            <div className="text-left">
              <h3 className="text-xl font-extrabold tracking-tight text-slate-900 uppercase">
                {tenant.institutionName}
              </h3>
              <p className="text-xs font-semibold text-slate-700">{tenant.departmentName}</p>
              <p className="font-mono text-[10px] text-slate-500">
                {tenant.registrationCode} · {tenant.county} · {tenant.poBox} · {tenant.email}
              </p>
            </div>
          </div>
          <p className="mt-2 font-serif text-sm italic text-slate-600">“{tenant.motto}”</p>
        </div>

        {/* Document Control Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-300 bg-slate-50 px-6 py-3 text-xs">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-extrabold tracking-wide text-slate-900 uppercase">
                {gov.planningArtifact}: {pkg.title}
              </span>
              <TrackBadge track={plan.track} />
              <LifecycleBadge state={plan.lifecycleState} revision={plan.revision} />
            </div>
            <p className="mt-0.5 text-[11px] text-slate-600">
              Code: <code className="font-mono font-semibold">{pkg.code}</code> · Design Version:{' '}
              <code className="font-mono font-semibold">{pkg.version}</code> · Authorities:{' '}
              <strong>{gov.authorities.join(', ')}</strong> · Term: <strong>{plan.calendar.termLabel}</strong>
            </p>
          </div>
          <div className="text-right font-mono text-[10px] text-slate-600">
            <div>Instructor: {plan.calendar.instructorName}</div>
            <div>QA Audit: {audit.score}/100 ({audit.status})</div>
            <div>Hash: {plan.immutableHash ?? 'DRAFT (MUTABLE)'}</div>
          </div>
        </div>

        {/* Official Landscape Table */}
        <div className="overflow-x-auto px-4 py-4">
          <table className="print-table w-full min-w-[1050px] border-collapse border border-slate-300 text-left text-[10px]">
            <thead>
              <tr style={{ backgroundColor: gov.accentHex }} className="text-white">
                {headers.map((h) => (
                  <th key={h} className="border border-slate-400 px-2 py-2 font-bold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {plan.schedule.rows.map((row, idx) => (
                <tr key={row.rowId} className={idx % 2 === 1 ? 'bg-slate-50/70' : 'bg-white'}>
                  {getTierRowCells(plan, idx).map((cell, ci) => (
                    <td key={ci} className="border border-slate-300 px-2 py-1.5 align-top leading-snug text-slate-800">
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* DEFERRED Addendum */}
        <div className="border-t border-slate-200 px-6 py-4">
          <h4 className="text-xs font-extrabold tracking-wide text-slate-900 uppercase">
            Appendix A — Deferred Outcomes Ledger (DEFERRED_NEXT_TERM)
          </h4>
          {plan.schedule.deferred.length === 0 ? (
            <p className="mt-1 text-[11px] text-emerald-800">
              All {plan.schedule.budget.totalRequiredSlots} required {gov.slotUnitPlural.toLowerCase()} are scheduled within {plan.calendar.totalWeeks} weeks ({plan.calendar.termLabel}). Zero silent truncation verified.
            </p>
          ) : (
            <ul className="mt-2 space-y-1 text-[11px] text-amber-900">
              {plan.schedule.deferred.map((d) => (
                <li key={d.outcomeId} className="flex items-start gap-1.5">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>
                    <strong className="font-mono">[{d.status}] {d.outcomeId}</strong> ({d.unallocatedSlots}/{d.totalRequiredSlots} unallocated) — {d.reason}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Signatories */}
        <div className="grid grid-cols-2 gap-4 border-t border-slate-300 bg-slate-50/70 px-6 py-5 sm:grid-cols-4">
          {[
            tenant.signatories.educatorTitle,
            tenant.signatories.hodTitle,
            tenant.signatories.qaTitle,
            tenant.signatories.principalTitle,
          ].map((title) => (
            <div key={title} className="rounded-lg border border-slate-300 bg-white p-3 text-[11px]">
              <p className="font-bold text-slate-900">{title}</p>
              <div className="mt-6 border-b border-dashed border-slate-400" />
              <p className="mt-1 text-[10px] text-slate-500">Signature & Stamp · Date</p>
            </div>
          ))}
        </div>
      </article>
    </div>
  );
}
