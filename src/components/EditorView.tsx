import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Flag,
  Lock,
  RefreshCw,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { ASSESSMENT_LABELS, GOVERNANCE_BY_TRACK, WRITTEN_ONLY_ASSESSMENTS } from '../data/shared';
import { enrichRowGrounded } from '../engine/enricher';
import type {
  AISettings,
  AssessmentModality,
  AuditReport,
  CurriculumPackage,
  PlanDocument,
  ReviewStatus,
  ScheduledRow,
} from '../types/domain';
import { TrackBadge } from './Badges';

interface EditorViewProps {
  plan: PlanDocument;
  pkg: CurriculumPackage;
  audit: AuditReport;
  aiSettings: AISettings;
  isLocked: boolean;
  onUpdateRow: (rowId: string, patch: Partial<ScheduledRow>) => void;
  onNotify: (msg: string) => void;
}

const ALL_MODALITIES = Object.keys(ASSESSMENT_LABELS) as AssessmentModality[];

export function EditorView({
  plan,
  pkg,
  audit,
  aiSettings,
  isLocked,
  onUpdateRow,
  onNotify,
}: EditorViewProps) {
  const gov = GOVERNANCE_BY_TRACK[plan.track];
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | ReviewStatus>('ALL');
  const [selectedRowId, setSelectedRowId] = useState<string | null>(plan.schedule.rows[0]?.rowId ?? null);
  const [enrichingId, setEnrichingId] = useState<string | null>(null);

  const selectedRow = plan.schedule.rows.find((r) => r.rowId === selectedRowId) ?? null;
  const selectedFindings = selectedRow
    ? audit.findings.filter((f) => f.rowId === selectedRow.rowId)
    : [];

  const filteredRows = plan.schedule.rows.filter((r) => {
    const matchesStatus = statusFilter === 'ALL' || r.provenance.human_review_status === statusFilter;
    const hay = `${r.week} ${r.groupCode} ${r.groupTitle} ${r.subGroupCode} ${r.subGroupTitle} ${r.displayedOutcomeText} ${r.outcomeId}`.toLowerCase();
    return matchesStatus && hay.includes(query.toLowerCase());
  });

  const handleEnrichRow = async (row: ScheduledRow) => {
    if (isLocked) return;
    setEnrichingId(row.rowId);
    const outcome = pkg.outcomes.find((o) => o.id === row.outcomeId);
    const draft = await enrichRowGrounded(row, outcome, plan.track, aiSettings);
    onUpdateRow(row.rowId, {
      keyInquiryQuestion: draft.keyInquiryQuestion,
      localizedRealia: draft.localizedRealia,
      sneAdaptation: draft.sneAdaptation,
      reflectionPrompt: draft.reflectionPrompt,
      provenance: {
        ...row.provenance,
        enrichment_provider: draft.providerUsed,
        retrieval_confidence: draft.confidence,
      },
    });
    setEnrichingId(null);
    onNotify(draft.note);
  };

  const handleVerifyAll = () => {
    if (isLocked) return;
    for (const r of plan.schedule.rows) {
      onUpdateRow(r.rowId, {
        provenance: {
          ...r.provenance,
          human_review_status: 'VERIFIED',
          reviewed_at: new Date().toISOString(),
        },
      });
    }
    onNotify(`Marked ${plan.schedule.rows.length} rows as VERIFIED.`);
  };

  const rowHasCritical = (rowId: string) =>
    audit.findings.some((f) => f.rowId === rowId && f.severity === 'CRITICAL');

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex flex-wrap items-center gap-2">
          <TrackBadge track={plan.track} />
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search ${gov.planningArtifact.toLowerCase()} rows...`}
              className="w-56 rounded-lg border border-slate-300 py-1.5 pr-3 pl-8 text-xs focus:border-emerald-700 focus:outline-none"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'ALL' | ReviewStatus)}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700"
          >
            <option value="ALL">All review states ({plan.schedule.rows.length})</option>
            <option value="VERIFIED">Verified</option>
            <option value="UNREVIEWED">Unreviewed</option>
            <option value="FLAGGED">Flagged</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-[10px] font-semibold text-slate-600">
            AI: {aiSettings.provider.replace('_', ' ')} · {aiSettings.localizationRegion}
          </span>
          {!isLocked && (
            <button
              type="button"
              onClick={handleVerifyAll}
              className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100"
            >
              <CheckCircle2 className="h-3.5 w-3.5" /> Verify All Rows
            </button>
          )}
        </div>
      </div>

      {/* Main Split Grid + Inspector Drawer */}
      <div className={`grid gap-4 ${selectedRow ? 'xl:grid-cols-[minmax(0,1fr)_360px]' : ''}`}>
        <div className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className={`w-full border-collapse text-left text-xs ${selectedRow ? 'min-w-[640px]' : 'min-w-[880px]'}`}>
              <thead>
                <tr
                  className="text-[10px] font-bold tracking-wider text-white uppercase"
                  style={{ backgroundColor: gov.accentHex }}
                >
                  <th className="px-3 py-2.5">Wk / Slot</th>
                  <th className="px-3 py-2.5">
                    {plan.track === 'CDACC_CBET'
                      ? 'Unit / Element'
                      : plan.track === 'UNIVERSITY_CUE'
                        ? 'Module / Delivery'
                        : 'Strand / Sub-Strand'}
                  </th>
                  <th className="px-3 py-2.5">
                    {plan.track === 'CDACC_CBET'
                      ? 'Performance Criteria (PC)'
                      : plan.track === 'UNIVERSITY_CUE'
                        ? 'CLO (PLO Mapped)'
                        : 'Specific Learning Outcome (Locked)'}
                  </th>
                  <th className="px-3 py-2.5">
                    {plan.track === 'CDACC_CBET'
                      ? 'Evidence & C/NYC'
                      : 'Assessment & Status'}
                  </th>
                  {!selectedRow && <th className="px-3 py-2.5">Provenance & Status</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRows.map((row) => {
                  const isSelected = row.rowId === selectedRowId;
                  const crit = rowHasCritical(row.rowId);
                  return (
                    <tr
                      key={row.rowId}
                      onClick={() => setSelectedRowId(row.rowId)}
                      className={`cursor-pointer align-top transition ${
                        isSelected
                          ? 'bg-emerald-50/60 ring-1 ring-inset ring-emerald-300'
                          : crit
                            ? 'bg-rose-50/50 hover:bg-rose-50'
                            : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="whitespace-nowrap px-3 py-3">
                        <div className="font-mono text-xs font-bold text-slate-900">Wk {row.week}</div>
                        <div className="text-[10px] text-slate-500">{row.slotLabel} · {row.durationMinutes}m</div>
                        {row.splitPart && (
                          <span className="mt-1 inline-block rounded bg-slate-200/80 px-1.5 py-0.5 font-mono text-[9px] font-bold text-slate-700">
                            Part {row.splitPart.index}/{row.splitPart.total}
                          </span>
                        )}
                      </td>

                      <td className="px-3 py-3">
                        <div className="flex flex-wrap items-center gap-1">
                          <span className="font-mono text-[10px] font-bold text-slate-700">{row.groupCode}</span>
                          {row.deliveryMode && (
                            <span className="rounded bg-indigo-50 px-1.5 py-0.5 font-mono text-[9px] font-bold text-indigo-800">
                              {row.deliveryMode}
                            </span>
                          )}
                          {row.unitCategory && (
                            <span className="rounded bg-amber-50 px-1.5 py-0.5 font-mono text-[9px] font-bold text-amber-800">
                              {row.unitCategory}
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 text-[11px] font-semibold text-slate-900">{row.subGroupCode}: {row.subGroupTitle}</div>
                        {row.integrationProject && (
                          <span className="mt-1 inline-block rounded bg-emerald-100/80 px-1.5 py-0.5 text-[9px] font-semibold text-emerald-900">
                            N:1 · {row.integrationProject.title}
                          </span>
                        )}
                      </td>

                      <td className="max-w-[280px] px-3 py-3">
                        <p className="text-[11px] leading-relaxed text-slate-800">{row.displayedOutcomeText}</p>
                        <div className="mt-1.5 flex flex-wrap gap-1">
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-slate-700">
                            Verb: {row.primaryVerb}
                          </span>
                          {row.mappedPloCode && (
                            <span className="rounded bg-indigo-50 px-1.5 py-0.5 font-mono text-[9px] font-bold text-indigo-800">
                              {row.mappedPloCode}
                            </span>
                          )}
                          {crit && (
                            <span className="inline-flex items-center gap-0.5 rounded bg-rose-100 px-1.5 py-0.5 text-[9px] font-bold text-rose-800">
                              <AlertTriangle className="h-2.5 w-2.5" /> Guardrail Alert
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-3 py-3">
                        <div className="text-[11px] font-semibold text-slate-800">
                          {ASSESSMENT_LABELS[row.assessmentMethod]}
                        </div>
                        <div className="mt-0.5 text-[10px] text-slate-500">{row.assessmentInstrument}</div>
                        {plan.track === 'CDACC_CBET' && row.evidenceRequirements && (
                          <div className="mt-1 rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[9px] text-amber-900">
                            PoE: {row.evidenceRequirements[0]}
                          </div>
                        )}
                        {row.resourceWarning && (
                          <div className="mt-1 rounded bg-amber-100 px-1.5 py-0.5 text-[9px] font-semibold text-amber-900">
                            {row.resourceWarning}
                          </div>
                        )}
                        {selectedRow && (
                          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                            <span className="font-mono text-[9px] text-slate-500">
                              {row.provenance.source_outcome_id}
                            </span>
                            <span
                              className={`inline-flex items-center rounded-full px-1.5 py-0.5 text-[9px] font-bold ${
                                row.provenance.human_review_status === 'VERIFIED'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : row.provenance.human_review_status === 'FLAGGED'
                                    ? 'bg-rose-100 text-rose-800'
                                    : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {row.provenance.human_review_status}
                            </span>
                          </div>
                        )}
                      </td>

                      {!selectedRow && (
                        <td className="whitespace-nowrap px-3 py-3">
                          <div className="font-mono text-[10px] font-semibold text-slate-700">
                            {row.provenance.source_outcome_id}
                          </div>
                          <div className="font-mono text-[9px] text-slate-500">
                            {row.provenance.source_design_version} · conf {row.provenance.retrieval_confidence.toFixed(2)}
                          </div>
                          <div className="mt-1.5">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-bold ${
                                row.provenance.human_review_status === 'VERIFIED'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : row.provenance.human_review_status === 'FLAGGED'
                                    ? 'bg-rose-100 text-rose-800'
                                    : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {row.provenance.human_review_status}
                            </span>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Row Inspector & Bounded AI Enrichment Drawer */}
        {selectedRow && (
          <aside className="h-fit space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs xl:sticky xl:top-20">
            <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <p className="font-mono text-[10px] font-bold text-slate-500 uppercase">
                  Wk {selectedRow.week} · {selectedRow.slotLabel} · {selectedRow.provenance.source_outcome_id}
                </p>
                <h3 className="mt-0.5 text-sm font-bold text-slate-900">{selectedRow.subGroupTitle}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRowId(null)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close inspector"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {selectedFindings.length > 0 && (
              <div className="space-y-1.5">
                {selectedFindings.map((f) => (
                  <div
                    key={f.id}
                    className={`rounded-lg border p-2.5 text-[11px] ${
                      f.severity === 'CRITICAL'
                        ? 'border-rose-300 bg-rose-50 text-rose-900'
                        : 'border-amber-300 bg-amber-50 text-amber-900'
                    }`}
                  >
                    <p className="font-bold">{f.title}</p>
                    <p className="mt-0.5">{f.detail}</p>
                  </div>
                ))}
              </div>
            )}

            {/* Locked Deterministic Layer */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1 text-[10px] font-bold tracking-wider text-slate-700 uppercase">
                  <Lock className="h-3 w-3" /> Locked Canonical Outcome
                </span>
                <span className="font-mono text-[9px] text-slate-500">{selectedRow.provenance.source_design_version}</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-800">{selectedRow.verbatimOutcome}</p>
              {selectedRow.displayedOutcomeText !== selectedRow.verbatimOutcome && (
                <div className="mt-2 flex items-center justify-between gap-2 rounded bg-rose-100 px-2 py-1 text-[10px] text-rose-900">
                  <span>Drift detected from canonical wording!</span>
                  {!isLocked && (
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateRow(selectedRow.rowId, {
                          displayedOutcomeText: selectedRow.verbatimOutcome,
                          provenance: { ...selectedRow.provenance, retrieval_confidence: 1.0 },
                        })
                      }
                      className="font-bold underline"
                    >
                      Restore
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Bounded AI Enrichment Button */}
            {!isLocked && (
              <button
                type="button"
                disabled={enrichingId === selectedRow.rowId}
                onClick={() => handleEnrichRow(selectedRow)}
                className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#14532D] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#0f3f22] disabled:opacity-60"
              >
                {enrichingId === selectedRow.rowId ? (
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" />
                )}
                Draft Grounded Realia, KIQ & SNE ({aiSettings.localizationRegion})
              </button>
            )}

            {/* Editable Non-Canonical Fields */}
            <div className="space-y-3 text-xs">
              {plan.track !== 'CDACC_CBET' && (
                <label className="block">
                  <span className="font-semibold text-slate-700">Key Inquiry Question / Prompt</span>
                  <textarea
                    rows={2}
                    disabled={isLocked}
                    value={selectedRow.keyInquiryQuestion}
                    onChange={(e) => onUpdateRow(selectedRow.rowId, { keyInquiryQuestion: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-emerald-700 focus:outline-none disabled:bg-slate-50"
                  />
                </label>
              )}

              <label className="block">
                <span className="font-semibold text-slate-700">Localized Kenyan Realia / Context</span>
                <textarea
                  rows={2}
                  disabled={isLocked}
                  value={selectedRow.localizedRealia}
                  onChange={(e) => onUpdateRow(selectedRow.rowId, { localizedRealia: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-emerald-700 focus:outline-none disabled:bg-slate-50"
                />
              </label>

              <label className="block">
                <span className="font-semibold text-slate-700">Assessment Method</span>
                <select
                  disabled={isLocked}
                  value={selectedRow.assessmentMethod}
                  onChange={(e) => {
                    const m = e.target.value as AssessmentModality;
                    onUpdateRow(selectedRow.rowId, {
                      assessmentMethod: m,
                      assessmentInstrument: `${ASSESSMENT_LABELS[m]}${plan.track === 'CDACC_CBET' ? ' — C / NYC sign-off' : ''}`,
                    });
                  }}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:border-emerald-700 focus:outline-none disabled:bg-slate-50"
                >
                  {ALL_MODALITIES.map((m) => (
                    <option key={m} value={m}>
                      {ASSESSMENT_LABELS[m]}
                      {selectedRow.isPractical && WRITTEN_ONLY_ASSESSMENTS.includes(m) ? ' (⚠ Recall only)' : ''}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="font-semibold text-slate-700">SNE / Accessibility Adaptation</span>
                <textarea
                  rows={2}
                  disabled={isLocked}
                  value={selectedRow.sneAdaptation}
                  onChange={(e) => onUpdateRow(selectedRow.rowId, { sneAdaptation: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-emerald-700 focus:outline-none disabled:bg-slate-50"
                />
              </label>

              <label className="block">
                <span className="font-semibold text-slate-700">Session / Lesson Reflection Prompt</span>
                <textarea
                  rows={2}
                  disabled={isLocked}
                  value={selectedRow.reflectionPrompt}
                  onChange={(e) => onUpdateRow(selectedRow.rowId, { reflectionPrompt: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-emerald-700 focus:outline-none disabled:bg-slate-50"
                />
              </label>
            </div>

            {/* Review status actions */}
            {!isLocked && (
              <div className="flex items-center gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() =>
                    onUpdateRow(selectedRow.rowId, {
                      provenance: {
                        ...selectedRow.provenance,
                        human_review_status: 'VERIFIED',
                        reviewed_at: new Date().toISOString(),
                      },
                    })
                  }
                  className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" /> Verify Row
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateRow(selectedRow.rowId, {
                      provenance: {
                        ...selectedRow.provenance,
                        human_review_status: 'FLAGGED',
                        reviewed_at: new Date().toISOString(),
                      },
                    })
                  }
                  className="inline-flex items-center justify-center gap-1 rounded-lg border border-rose-300 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-800 hover:bg-rose-100"
                >
                  <Flag className="h-3.5 w-3.5" /> Flag
                </button>
              </div>
            )}

            {/* Provenance footer */}
            <div className="rounded-lg bg-slate-50 p-2.5 font-mono text-[10px] text-slate-600">
              <div>authority: {selectedRow.provenance.source_authority}</div>
              <div>provider: {selectedRow.provenance.enrichment_provider}</div>
              <div>confidence: {selectedRow.provenance.retrieval_confidence.toFixed(2)}</div>
              <div>status: {selectedRow.provenance.human_review_status}</div>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
