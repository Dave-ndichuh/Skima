import { useState } from 'react';
import { Accessibility, ChevronRight, Layers, ShieldAlert, Wrench } from 'lucide-react';
import { ASSESSMENT_LABELS, GOVERNANCE_BY_TRACK } from '../data/shared';
import type { CanonicalOutcome, CurriculumPackage } from '../types/domain';
import { TrackBadge } from './Badges';

interface GraphViewProps {
  pkg: CurriculumPackage;
}

export function GraphView({ pkg }: GraphViewProps) {
  const gov = GOVERNANCE_BY_TRACK[pkg.track];
  const [selectedOutcomeId, setSelectedOutcomeId] = useState<string>(pkg.outcomes[0]?.id ?? '');

  // Group outcomes hierarchically by groupCode
  const groups = new Map<string, { code: string; title: string; category?: string; items: CanonicalOutcome[] }>();
  for (const o of pkg.outcomes) {
    if (!groups.has(o.groupCode)) {
      groups.set(o.groupCode, { code: o.groupCode, title: o.groupTitle, category: o.unitCategory, items: [] });
    }
    groups.get(o.groupCode)!.items.push(o);
  }

  const selected = pkg.outcomes.find((o) => o.id === selectedOutcomeId) ?? pkg.outcomes[0];

  const hierarchyLabels =
    pkg.track === 'CDACC_CBET'
      ? ['Qualification', 'Unit of Competency', 'Element', 'Performance Criteria (PC)']
      : pkg.track === 'UNIVERSITY_CUE'
        ? ['Programme (PLO)', 'Course Unit', 'Module / Block', 'Course Learning Outcome (CLO)']
        : pkg.track === 'TTC_DIPLOMA'
          ? ['Diploma Programme', 'Pedagogical Strand', 'Sub-Strand / Focus', 'Outcome & Practicum Evidence']
          : ['Cohort / Pathway', 'Strand', 'Sub-Strand', 'Specific Learning Outcome (SLO)'];

  return (
    <div className="space-y-5">
      {/* Header card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <TrackBadge track={pkg.track} />
              <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-700">
                {pkg.code} · {pkg.version}
              </span>
              <span className="rounded bg-emerald-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-800">
                KNQF Level {pkg.knqfLevel}
              </span>
            </div>
            <h2 className="mt-2 font-serif text-2xl text-slate-900">{pkg.title}</h2>
            <p className="mt-1 text-xs text-slate-600">{pkg.knqfArticulationNote}</p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-[#FAF9F5] px-3 py-2 text-[11px] font-semibold text-slate-700">
            {hierarchyLabels.map((lbl, idx) => (
              <span key={lbl} className="inline-flex items-center gap-1">
                <span className="rounded bg-white px-2 py-0.5 ring-1 ring-slate-200">{lbl}</span>
                {idx < hierarchyLabels.length - 1 && <ChevronRight className="h-3.5 w-3.5 text-slate-400" />}
              </span>
            ))}
          </div>
        </div>

        {/* University PLOs strip */}
        {pkg.programmeOutcomes && pkg.programmeOutcomes.length > 0 && (
          <div className="mt-4 grid gap-2 border-t border-slate-100 pt-4 sm:grid-cols-3">
            {pkg.programmeOutcomes.map((plo) => (
              <div key={plo.code} className="rounded-lg border border-indigo-100 bg-indigo-50/50 p-2.5">
                <span className="font-mono text-[10px] font-bold text-indigo-800">{plo.code}</span>
                <p className="mt-0.5 text-[11px] leading-snug text-indigo-950">{plo.statement}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Main split: Graph Tree + Node Inspector */}
      <div className="grid gap-5 xl:grid-cols-[1.2fr_1fr]">
        <div className="space-y-3">
          {Array.from(groups.values()).map((grp) => (
            <div key={grp.code} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
              <div
                className="flex items-center justify-between border-b border-slate-200 px-4 py-3"
                style={{ backgroundColor: `${gov.accentHex}0D` }}
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className="rounded px-2 py-0.5 font-mono text-[11px] font-bold text-white"
                    style={{ backgroundColor: gov.accentHex }}
                  >
                    {grp.code}
                  </span>
                  <h3 className="text-sm font-bold text-slate-900">{grp.title}</h3>
                </div>
                {grp.category && (
                  <span className="rounded-full border border-slate-300 bg-white px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-700">
                    {grp.category}
                  </span>
                )}
              </div>

              <div className="divide-y divide-slate-100 p-2">
                {grp.items.map((item) => {
                  const isActive = item.id === selected?.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedOutcomeId(item.id)}
                      className={`flex w-full items-start justify-between gap-3 rounded-xl p-3 text-left transition ${
                        isActive ? 'bg-slate-900 text-white shadow-sm' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`font-mono text-[10px] font-bold ${
                              isActive ? 'text-emerald-300' : 'text-slate-600'
                            }`}
                          >
                            {item.subGroupCode}
                          </span>
                          <span className={`text-xs font-semibold ${isActive ? 'text-white' : 'text-slate-900'}`}>
                            {item.subGroupTitle}
                          </span>
                          {item.mappedPloCode && (
                            <span className={`rounded px-1.5 py-0.5 font-mono text-[9px] font-bold ${isActive ? 'bg-indigo-500/30 text-indigo-200' : 'bg-indigo-50 text-indigo-700'}`}>
                              → {item.mappedPloCode}
                            </span>
                          )}
                          {item.isPractical && (
                            <span className={`rounded px-1.5 py-0.5 text-[9px] font-bold ${isActive ? 'bg-amber-400/20 text-amber-200' : 'bg-amber-50 text-amber-800'}`}>
                              PRACTICAL
                            </span>
                          )}
                        </div>
                        <p className={`mt-1 line-clamp-2 text-[11px] leading-relaxed ${isActive ? 'text-slate-300' : 'text-slate-600'}`}>
                          {item.verbatimStatement}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <span className={`block font-mono text-[11px] font-bold ${isActive ? 'text-white' : 'text-slate-800'}`}>
                          {item.requiredSlots} {gov.slotUnitLabel.slice(0, 3)}.
                        </span>
                        <span className={`text-[10px] ${isActive ? 'text-slate-400' : 'text-slate-500'}`}>
                          {item.primaryVerb}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          {/* N:1 Integration projects */}
          {pkg.integrationProjects.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-[#FAF9F5] p-4">
              <h4 className="flex items-center gap-2 text-xs font-bold tracking-wide text-slate-700 uppercase">
                <Layers className="h-3.5 w-3.5 text-emerald-700" />
                N:1 Cross-Cutting Integration Projects
              </h4>
              <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
                {pkg.integrationProjects.map((pr) => (
                  <div key={pr.id} className="rounded-xl border border-slate-200 bg-white p-3">
                    <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800">
                      PCI: {pr.pci}
                    </span>
                    <p className="mt-1 text-xs font-bold text-slate-900">{pr.title}</p>
                    <p className="mt-0.5 text-[11px] text-slate-500">{pr.spanNote}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Selected Node Inspector */}
        {selected && (
          <div className="h-fit space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs xl:sticky xl:top-20">
            <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <p className="font-mono text-[10px] font-bold tracking-wide text-slate-500 uppercase">
                  Canonical Node · {selected.id}
                </p>
                <h3 className="mt-1 text-base font-bold text-slate-900">{selected.subGroupTitle}</h3>
              </div>
              <span className="rounded-full bg-slate-100 px-2.5 py-1 font-mono text-[10px] font-bold text-slate-800">
                {selected.bloomDomain}
              </span>
            </div>

            <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5">
              <p className="text-[10px] font-bold tracking-wider text-emerald-900 uppercase">
                Verbatim Outcome (Locked Deterministic Layer)
              </p>
              <p className="mt-1 text-sm font-medium leading-relaxed text-slate-900">
                {selected.verbatimStatement}
              </p>
              <div className="mt-2 flex flex-wrap gap-2 text-[11px]">
                <span className="rounded bg-white px-2 py-0.5 font-semibold text-slate-800 ring-1 ring-emerald-200">
                  Verb: <strong>{selected.primaryVerb}</strong>
                </span>
                <span className="rounded bg-white px-2 py-0.5 font-semibold text-slate-800 ring-1 ring-emerald-200">
                  Required: {selected.requiredSlots} × {selected.defaultDurationMinutes} min
                </span>
              </div>
            </div>

            <div>
              <p className="text-[10px] font-bold tracking-wider text-slate-500 uppercase">
                Recommended Assessment Modalities
              </p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {selected.recommendedAssessments.map((m) => (
                  <span
                    key={m}
                    className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-semibold text-slate-700"
                  >
                    {ASSESSMENT_LABELS[m]}
                  </span>
                ))}
              </div>
            </div>

            {/* TVET specific metadata */}
            {(selected.rangeVariables || selected.evidenceRequirements) && (
              <div className="space-y-2 rounded-xl border border-amber-200 bg-amber-50/50 p-3.5">
                <p className="flex items-center gap-1.5 text-[10px] font-bold tracking-wider text-amber-900 uppercase">
                  <Wrench className="h-3.5 w-3.5" /> CDACC Occupational Metadata
                </p>
                {selected.rangeVariables && (
                  <div className="text-[11px] text-amber-950">
                    <strong>Range Variables:</strong> {selected.rangeVariables.join(' · ')}
                  </div>
                )}
                {selected.evidenceRequirements && (
                  <div className="text-[11px] text-amber-950">
                    <strong>Evidence (PoE):</strong> {selected.evidenceRequirements.join(' · ')}
                  </div>
                )}
                {selected.requiredEquipment && selected.requiredEquipment.length > 0 && (
                  <div className="text-[11px] text-amber-950">
                    <strong>Equipment:</strong> {selected.requiredEquipment.join(', ')}
                  </div>
                )}
                {selected.consumables && selected.consumables.length > 0 && (
                  <div className="text-[11px] text-amber-950">
                    <strong>Consumables:</strong> {selected.consumables.join(', ')}
                  </div>
                )}
              </div>
            )}

            {/* Shared Cross-Cutting Metadata */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <p className="text-[10px] font-bold tracking-wider text-slate-500 uppercase">Core Competencies</p>
                <div className="mt-1 flex flex-wrap gap-1">
                  {selected.coreCompetencies.map((c) => (
                    <span key={c} className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-medium text-emerald-900">
                      {c}
                    </span>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-[10px] font-bold tracking-wider text-slate-500 uppercase">Core Values & PCIs</p>
                <div className="mt-1 flex flex-wrap gap-1">
                  {selected.coreValues.map((v) => (
                    <span key={v} className="rounded bg-sky-50 px-1.5 py-0.5 text-[10px] font-medium text-sky-900">
                      {v}
                    </span>
                  ))}
                  {selected.pcis.map((p) => (
                    <span key={p} className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-900">
                      {p}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* SNE / Accessibility */}
            <div className="rounded-xl border border-slate-200 bg-[#FAF9F5] p-3.5">
              <p className="mb-2 flex items-center gap-1.5 text-[10px] font-bold tracking-wider text-slate-600 uppercase">
                <Accessibility className="h-3.5 w-3.5 text-slate-700" />
                SNE & Accessibility Modifiers
              </p>
              <dl className="space-y-1.5 text-[11px]">
                {Object.entries(selected.sneNotes).map(([k, v]) => (
                  <div key={k} className="grid grid-cols-[95px_1fr] gap-2">
                    <dt className="font-mono text-[10px] font-bold text-slate-600">{k}</dt>
                    <dd className="text-slate-700">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>

            {selected.isPractical && (
              <div className="flex items-start gap-2 rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-[11px] text-slate-600">
                <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
                <span>
                  Guardrail active: practical verb <strong>“{selected.primaryVerb}”</strong> cannot be paired solely with a written recall exam.
                </span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
