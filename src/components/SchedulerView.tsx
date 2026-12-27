import { useState } from 'react';
import { AlertTriangle, CalendarDays, CheckCircle2, Plus, Trash2, Wrench, Zap } from 'lucide-react';
import { GOVERNANCE_BY_TRACK, KENYA_PUBLIC_HOLIDAY_PRESETS } from '../data/shared';
import type { CalendarConfig, CalendarDisruption, CurriculumPackage, PlanDocument } from '../types/domain';

interface SchedulerViewProps {
  plan: PlanDocument;
  pkg: CurriculumPackage;
  isLocked: boolean;
  onUpdateCalendar: (nextCalendar: CalendarConfig) => void;
}

export function SchedulerView({ plan, pkg, isLocked, onUpdateCalendar }: SchedulerViewProps) {
  const gov = GOVERNANCE_BY_TRACK[plan.track];
  const cal = plan.calendar;
  const { budget, deferred, disruptionMarkers, resourceIssues } = plan.schedule;

  const [newDisruption, setNewDisruption] = useState<{
    week: number;
    label: string;
    slotsLost: number;
    kind: CalendarDisruption['kind'];
  }>({
    week: Math.min(cal.totalWeeks, 8),
    label: 'School Sports / County Music Festival',
    slotsLost: 1,
    kind: 'CUSTOM',
  });

  const addDisruption = (d: Omit<CalendarDisruption, 'id'>) => {
    if (isLocked) return;
    onUpdateCalendar({
      ...cal,
      disruptions: [...cal.disruptions, { ...d, id: `d-${Date.now()}-${Math.random().toString(16).slice(2, 6)}` }],
    });
  };

  const removeDisruption = (id: string) => {
    if (isLocked) return;
    onUpdateCalendar({
      ...cal,
      disruptions: cal.disruptions.filter((d) => d.id !== id),
    });
  };

  const weeksArray = Array.from({ length: cal.totalWeeks }, (_, i) => i + 1);
  const selectedFacility = pkg.facilities.find((f) => f.id === cal.assignedFacilityId) ?? pkg.facilities[0];

  return (
    <div className="space-y-5">
      {/* KPI budget ribbon */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-[11px] font-semibold text-slate-500">Gross Term Capacity</p>
          <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">{budget.grossSlots}</p>
          <p className="text-[10px] text-slate-500">{cal.totalWeeks} wks × {cal.slotsPerWeek}/wk</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-[11px] font-semibold text-slate-500">Lost to Disruptions</p>
          <p className="mt-1 font-mono text-2xl font-bold text-rose-700 tabular-nums">−{budget.lostToDisruptions}</p>
          <p className="text-[10px] text-slate-500">
            {disruptionMarkers.length} in-term{cal.disruptions.length > disruptionMarkers.length ? ` (${cal.disruptions.length - disruptionMarkers.length} outside term)` : ' exclusion(s)'}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-[11px] font-semibold text-slate-500">Net Usable {gov.slotUnitPlural}</p>
          <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">{budget.netAvailableSlots}</p>
          <p className="text-[10px] text-slate-500">Utilization: {budget.utilizationPct}%</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-[11px] font-semibold text-slate-500">Scheduled / Required</p>
          <p className="mt-1 font-mono text-2xl font-bold text-emerald-800 tabular-nums">
            {budget.scheduledSlots}
            <span className="text-sm font-medium text-slate-400">/{budget.totalRequiredSlots}</span>
          </p>
          <p className="text-[10px] text-slate-500">
            {budget.accountingBalanced ? 'Balanced accounting' : 'Check truncation'}
          </p>
        </div>
        <div
          className={`rounded-xl border p-4 shadow-xs ${
            budget.deferredSlots > 0
              ? 'border-amber-300 bg-amber-50'
              : 'border-emerald-200 bg-emerald-50/50'
          }`}
        >
          <p className={`text-[11px] font-semibold ${budget.deferredSlots > 0 ? 'text-amber-900' : 'text-emerald-900'}`}>
            DEFERRED_NEXT_TERM
          </p>
          <p className={`mt-1 font-mono text-2xl font-bold tabular-nums ${budget.deferredSlots > 0 ? 'text-amber-800' : 'text-emerald-800'}`}>
            {budget.deferredSlots}
          </p>
          <p className={`text-[10px] ${budget.deferredSlots > 0 ? 'text-amber-800' : 'text-emerald-700'}`}>
            {budget.deferredSlots > 0 ? `${deferred.length} outcome(s) carried over` : 'Zero overflow'}
          </p>
        </div>
      </div>

      {/* Controls + Weekly Grid */}
      <div className="grid gap-5 xl:grid-cols-[360px_1fr]">
        {/* Configuration Panel */}
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <CalendarDays className="h-4 w-4 text-emerald-700" />
              Term & Cardinality Parameters
            </h3>

            <div className="mt-4 space-y-3 text-xs">
              <label className="block">
                <span className="font-semibold text-slate-700">Term / Semester Label</span>
                <input
                  type="text"
                  disabled={isLocked}
                  value={cal.termLabel}
                  onChange={(e) => onUpdateCalendar({ ...cal, termLabel: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-slate-900 focus:border-emerald-700 focus:outline-none disabled:bg-slate-50"
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="font-semibold text-slate-700">Term Weeks</span>
                  <input
                    type="number"
                    min={4}
                    max={18}
                    disabled={isLocked}
                    value={cal.totalWeeks}
                    onChange={(e) => onUpdateCalendar({ ...cal, totalWeeks: Number(e.target.value) || 4 })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 font-mono text-slate-900 focus:border-emerald-700 focus:outline-none disabled:bg-slate-50"
                  />
                </label>
                <label className="block">
                  <span className="font-semibold text-slate-700">{gov.slotUnitPlural} / Week</span>
                  <input
                    type="number"
                    min={1}
                    max={7}
                    disabled={isLocked}
                    value={cal.slotsPerWeek}
                    onChange={(e) => onUpdateCalendar({ ...cal, slotsPerWeek: Number(e.target.value) || 1 })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 font-mono text-slate-900 focus:border-emerald-700 focus:outline-none disabled:bg-slate-50"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="font-semibold text-slate-700">Slot Duration (min)</span>
                  <input
                    type="number"
                    min={25}
                    max={240}
                    step={5}
                    disabled={isLocked}
                    value={cal.slotDurationMinutes}
                    onChange={(e) => onUpdateCalendar({ ...cal, slotDurationMinutes: Number(e.target.value) || 40 })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 font-mono text-slate-900 focus:border-emerald-700 focus:outline-none disabled:bg-slate-50"
                  />
                </label>
                <label className="block">
                  <span className="font-semibold text-slate-700">Cohort Size</span>
                  <input
                    type="number"
                    min={5}
                    max={300}
                    disabled={isLocked}
                    value={cal.cohortSize}
                    onChange={(e) => onUpdateCalendar({ ...cal, cohortSize: Number(e.target.value) || 30 })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 font-mono text-slate-900 focus:border-emerald-700 focus:outline-none disabled:bg-slate-50"
                  />
                </label>
              </div>

              <label className="block">
                <span className="font-semibold text-slate-700">Assigned Room / Lab / Workshop</span>
                <select
                  disabled={isLocked}
                  value={cal.assignedFacilityId}
                  onChange={(e) => onUpdateCalendar({ ...cal, assignedFacilityId: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-slate-900 focus:border-emerald-700 focus:outline-none disabled:bg-slate-50"
                >
                  {pkg.facilities.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name} (Cap: {f.capacity} · {f.type.replace('_', ' ')})
                    </option>
                  ))}
                </select>
              </label>

              {/* Cardinality switches */}
              <div className="space-y-2 rounded-xl border border-slate-200 bg-[#FAF9F5] p-3">
                <label className="flex cursor-pointer items-start gap-2.5">
                  <input
                    type="checkbox"
                    disabled={isLocked}
                    checked={cal.enableOneToManySplit}
                    onChange={(e) => onUpdateCalendar({ ...cal, enableOneToManySplit: e.target.checked })}
                    className="mt-0.5 accent-emerald-800"
                  />
                  <span>
                    <strong className="text-slate-900">1:N Splitting</strong>
                    <span className="block text-[10px] text-slate-500">
                      Split outcomes across multiple progressive {gov.slotUnitPlural.toLowerCase()} (Part 1/N).
                    </span>
                  </span>
                </label>
                <label className="flex cursor-pointer items-start gap-2.5">
                  <input
                    type="checkbox"
                    disabled={isLocked}
                    checked={cal.enableNToOneIntegration}
                    onChange={(e) => onUpdateCalendar({ ...cal, enableNToOneIntegration: e.target.checked })}
                    className="mt-0.5 accent-emerald-800"
                  />
                  <span>
                    <strong className="text-slate-900">N:1 Project Integration</strong>
                    <span className="block text-[10px] text-slate-500">
                      Link cross-cutting PCIs & capstone projects without duplicating SLOs.
                    </span>
                  </span>
                </label>
              </div>

              {/* Quick stress test button */}
              {!isLocked && (
                <button
                  type="button"
                  onClick={() => onUpdateCalendar({ ...cal, totalWeeks: 7 })}
                  className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-900 transition hover:bg-amber-100"
                >
                  <Zap className="h-3.5 w-3.5" /> Stress-Test Overflow (Shorten Term to 7 Wks)
                </button>
              )}
            </div>
          </div>

          {/* Resource Constraint Summary */}
          {selectedFacility && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <h4 className="flex items-center gap-2 text-xs font-bold tracking-wide text-slate-700 uppercase">
                <Wrench className="h-3.5 w-3.5 text-amber-700" />
                Facility & Equipment Readiness
              </h4>
              <p className="mt-1.5 text-xs font-bold text-slate-900">{selectedFacility.name}</p>
              <p className="text-[11px] text-slate-500">
                Capacity: {cal.cohortSize}/{selectedFacility.capacity} · Maintenance Weeks:{' '}
                {selectedFacility.maintenanceWeeks.length > 0 ? selectedFacility.maintenanceWeeks.map((w) => `Wk ${w}`).join(', ') : 'None'}
              </p>
              <div className="mt-2 flex flex-wrap gap-1">
                {selectedFacility.equipment.slice(0, 6).map((eq) => (
                  <span key={eq} className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-700">
                    {eq}
                  </span>
                ))}
              </div>
              {resourceIssues.length > 0 ? (
                <ul className="mt-3 space-y-1.5 rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-[11px] text-amber-900">
                  {resourceIssues.map((iss, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span>{iss}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 flex items-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-[11px] font-medium text-emerald-800">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                  <span>No lab-required practical conflicts with capacity or maintenance weeks.</span>
                </p>
              )}
            </div>
          )}
        </div>

        {/* Right side: Week Timeline + Disruptions + Deferred Ledger */}
        <div className="space-y-5">
          {/* Visual Term Grid */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Week-by-Week Allocation Timeline</h3>
                <p className="text-xs text-slate-500">
                  Each cell represents a physical {gov.slotUnitLabel.toLowerCase()} slot — excluded days never silently consume outcomes.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-[10px] font-semibold text-slate-600">
                <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-emerald-700" /> Scheduled</span>
                <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-rose-200 ring-1 ring-rose-400" /> Disrupted</span>
                <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-slate-100 ring-1 ring-slate-300" /> Open Buffer</span>
              </div>
            </div>

            <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {weeksArray.map((wk) => {
                const wkRows = plan.schedule.rows.filter((r) => r.week === wk);
                const wkMarkers = disruptionMarkers.filter((m) => m.week === wk);
                const lostCount = wkMarkers.reduce((s, m) => s + m.slotsLost, 0);
                const openCount = Math.max(0, cal.slotsPerWeek - lostCount - wkRows.length);

                return (
                  <div key={wk} className="rounded-xl border border-slate-200 bg-[#FAF9F5] p-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[11px] font-bold text-slate-800">Week {wk}</span>
                      <span className="font-mono text-[10px] text-slate-500">{wkRows.length}/{cal.slotsPerWeek}</span>
                    </div>
                    <div className="mt-2 space-y-1">
                      {wkRows.map((r) => (
                        <div
                          key={r.rowId}
                          title={`${r.subGroupCode}: ${r.subGroupTitle}`}
                          className={`truncate rounded px-1.5 py-1 text-[10px] font-semibold text-white ${
                            r.resourceWarning ? 'bg-amber-600' : 'bg-[#14532D]'
                          }`}
                        >
                          {r.subGroupCode} {r.splitPart ? `(${r.splitPart.index}/${r.splitPart.total})` : ''}
                        </div>
                      ))}
                      {wkMarkers.map((m, idx) => (
                        <div
                          key={idx}
                          className="truncate rounded border border-rose-300 bg-rose-100 px-1.5 py-1 text-[10px] font-semibold text-rose-900"
                        >
                          −{m.slotsLost} · {m.label}
                        </div>
                      ))}
                      {Array.from({ length: openCount }).map((_, idx) => (
                        <div
                          key={`open-${idx}`}
                          className="rounded border border-dashed border-slate-300 bg-white px-1.5 py-1 text-[10px] text-slate-400"
                        >
                          Buffer slot
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Disruptions manager */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h3 className="text-sm font-bold text-slate-900">Calendar Disruptions (Holidays, Breaks, CATs & Maintenance)</h3>

            <div className="mt-3 space-y-2">
              {cal.disruptions.map((d) => (
                <div
                  key={d.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-white px-2 py-0.5 font-mono text-[10px] font-bold text-slate-700 ring-1 ring-slate-200">
                      Wk {d.week}
                    </span>
                    <span className="rounded bg-rose-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-rose-800">
                      −{d.slotsLost} {gov.slotUnitLabel.toLowerCase()}
                    </span>
                    <span className="font-semibold text-slate-900">{d.label}</span>
                    <span className="rounded bg-slate-200/70 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                      {d.kind.replace('_', ' ')}
                    </span>
                  </div>
                  {!isLocked && (
                    <button
                      type="button"
                      onClick={() => removeDisruption(d.id)}
                      className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-700"
                      aria-label={`Remove ${d.label}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>

            {!isLocked && (
              <>
                <div className="mt-4 grid gap-2 border-t border-slate-100 pt-4 sm:grid-cols-[80px_1fr_90px_140px_auto]">
                  <input
                    type="number"
                    min={1}
                    max={cal.totalWeeks}
                    value={newDisruption.week}
                    onChange={(e) => setNewDisruption({ ...newDisruption, week: Number(e.target.value) || 1 })}
                    className="rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono text-xs"
                    aria-label="Disruption week"
                  />
                  <input
                    type="text"
                    value={newDisruption.label}
                    onChange={(e) => setNewDisruption({ ...newDisruption, label: e.target.value })}
                    placeholder="Holiday or event name"
                    className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                  />
                  <input
                    type="number"
                    min={1}
                    max={cal.slotsPerWeek}
                    value={newDisruption.slotsLost}
                    onChange={(e) => setNewDisruption({ ...newDisruption, slotsLost: Number(e.target.value) || 1 })}
                    className="rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono text-xs"
                    aria-label="Slots lost"
                  />
                  <select
                    value={newDisruption.kind}
                    onChange={(e) => setNewDisruption({ ...newDisruption, kind: e.target.value as CalendarDisruption['kind'] })}
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                  >
                    <option value="PUBLIC_HOLIDAY">Public Holiday</option>
                    <option value="HALF_TERM">Half-Term Break</option>
                    <option value="CAT_EXAM">CAT / Exam Window</option>
                    <option value="PRACTICUM">Practicum Block</option>
                    <option value="MAINTENANCE">Lab Maintenance</option>
                    <option value="CUSTOM">Custom Event</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => addDisruption({ ...newDisruption, dayOrSlot: 'Scheduled' })}
                    className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#182026] px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add
                  </button>
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  <span className="self-center text-[10px] font-bold text-slate-500 uppercase">Quick Add:</span>
                  {KENYA_PUBLIC_HOLIDAY_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => addDisruption(preset)}
                      className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[10px] font-medium text-slate-700 hover:border-slate-400 hover:bg-white"
                    >
                      + {preset.label} (Wk {preset.week})
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>

          {/* DEFERRED_NEXT_TERM Overflow Ledger */}
          <div
            className={`rounded-2xl border p-5 shadow-xs ${
              deferred.length > 0 ? 'border-amber-300 bg-amber-50/70' : 'border-emerald-200 bg-white'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  {deferred.length > 0 ? (
                    <AlertTriangle className="h-4 w-4 text-amber-700" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                  )}
                  Explicit DEFERRED_NEXT_TERM Overflow Ledger
                </h3>
                <p className="text-xs text-slate-600">
                  Guarantee: <code className="font-mono text-[11px]">scheduled ({budget.scheduledSlots}) + deferred ({budget.deferredSlots}) === required ({budget.totalRequiredSlots})</code>
                </p>
              </div>
              {deferred.length > 0 && !isLocked && (
                <button
                  type="button"
                  onClick={() => onUpdateCalendar({ ...cal, totalWeeks: Math.min(18, cal.totalWeeks + 2) })}
                  className="rounded-lg bg-amber-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-900"
                >
                  + Add 2 Make-Up Weeks
                </button>
              )}
            </div>

            {deferred.length === 0 ? (
              <p className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-900">
                All {budget.uniqueOutcomesTotal} canonical curriculum outcomes ({budget.totalRequiredSlots} {gov.slotUnitPlural.toLowerCase()}) fit cleanly inside {cal.termLabel}.
              </p>
            ) : (
              <div className="mt-3 overflow-x-auto rounded-xl border border-amber-200 bg-white">
                <table className="w-full min-w-[600px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-amber-200 bg-amber-100/60 text-[10px] font-bold tracking-wide text-amber-950 uppercase">
                      <th className="px-3 py-2">Outcome ID</th>
                      <th className="px-3 py-2">Sub-Group</th>
                      <th className="px-3 py-2">Unallocated</th>
                      <th className="px-3 py-2">Status</th>
                      <th className="px-3 py-2">Reason</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-amber-100">
                    {deferred.map((d) => (
                      <tr key={d.outcomeId}>
                        <td className="whitespace-nowrap px-3 py-2 font-mono text-[11px] font-bold text-slate-800">{d.outcomeId}</td>
                        <td className="px-3 py-2 font-medium text-slate-800">{d.subGroupCode}: {d.subGroupTitle}</td>
                        <td className="px-3 py-2 font-mono font-bold text-amber-800">{d.unallocatedSlots}/{d.totalRequiredSlots}</td>
                        <td className="px-3 py-2">
                          <span className="rounded-full bg-amber-100 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-900">
                            {d.status}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-slate-600">{d.reason}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
