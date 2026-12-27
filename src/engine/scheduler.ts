import { ASSESSMENT_LABELS, GOVERNANCE_BY_TRACK, LOCALIZATION_EXAMPLES } from '../data/shared';
import type {
  AISettings,
  CalendarConfig,
  CanonicalOutcome,
  CurriculumPackage,
  DeferredOutcome,
  DisruptionMarker,
  ScheduleResult,
  ScheduledRow,
} from '../types/domain';

function buildPartFocus(outcome: CanonicalOutcome, partIdx: number, totalParts: number, track: CurriculumPackage['track']): string {
  if (totalParts === 1) return outcome.defaultActivities;
  const isTvet = track === 'CDACC_CBET';
  if (partIdx === 0) {
    return `[Part 1/${totalParts} — Orientation & Core Concept] Introduce ${outcome.subGroupTitle.toLowerCase()}, safety/standard cues, and guided modeling. ${outcome.defaultActivities}`;
  }
  if (partIdx === totalParts - 1) {
    return isTvet
      ? `[Part ${partIdx + 1}/${totalParts} — Performance Verification & PoE] Independent practical execution, assessor observation (Competent / Not Yet Competent), and filing evidence into PoE.`
      : `[Part ${partIdx + 1}/${totalParts} — Application & Consolidation] Independent/group task demonstration, peer/rubric review, and formative reflection.`;
  }
  return `[Part ${partIdx + 1}/${totalParts} — Guided Practice] Hands-on iteration, localized problem solving (${outcome.localizedCue.slice(0, 80)}...), and targeted SNE scaffolding.`;
}

function defaultAssessmentInstrument(outcome: CanonicalOutcome, partIdx: number, totalParts: number): string {
  const method = outcome.recommendedAssessments[0] ?? 'OBSERVATION_CHECKLIST';
  const label = ASSESSMENT_LABELS[method];
  if (outcome.track === 'CDACC_CBET') {
    return partIdx === totalParts - 1
      ? `${label} — C / NYC sign-off (${outcome.subGroupCode})`
      : `${label} — Formative readiness check`;
  }
  if (outcome.track === 'UNIVERSITY_CUE') {
    return `${label} (${outcome.mappedPloCode ?? 'CLO'} aligned rubric)`;
  }
  if (totalParts > 1 && partIdx === totalParts - 1) {
    return `${label} (EE / ME / AE / BE performance levels)`;
  }
  return `${label} & oral check`;
}

function buildSneSummary(outcome: CanonicalOutcome, aiSettings: AISettings): string {
  if (!aiSettings.includeSNE) return 'Standard inclusive delivery (no additional modifier toggled).';
  const types = aiSettings.sneFocus.length > 0 ? aiSettings.sneFocus : (['VISUAL', 'HEARING'] as const);
  return types.map((t) => `${t}: ${outcome.sneNotes[t]}`).join(' | ');
}

function localizedExampleFor(outcome: CanonicalOutcome, region: AISettings['localizationRegion'], idx: number): string {
  const pool = LOCALIZATION_EXAMPLES[region] ?? LOCALIZATION_EXAMPLES['Nairobi / Central'];
  const anchor = pool[idx % pool.length];
  return `${outcome.localizedCue} (Regional anchor — ${region}: ${anchor})`;
}

export function generateSchedule(
  pkg: CurriculumPackage,
  calendar: CalendarConfig,
  aiSettings: AISettings,
  options?: {
    preserveExistingByOutcomePart?: Map<string, Partial<ScheduledRow>>;
  },
): ScheduleResult {
  const gov = GOVERNANCE_BY_TRACK[pkg.track];
  const facility = pkg.facilities.find((f) => f.id === calendar.assignedFacilityId) ?? pkg.facilities[0];
  const totalWeeks = Math.max(1, Math.min(20, calendar.totalWeeks));
  const slotsPerWeek = Math.max(1, Math.min(8, calendar.slotsPerWeek));

  const disruptionByWeek = new Map<number, number>();
  const disruptionMarkers: DisruptionMarker[] = [];

  for (const d of calendar.disruptions) {
    if (d.week >= 1 && d.week <= totalWeeks) {
      const currentLost = disruptionByWeek.get(d.week) ?? 0;
      const effectiveLoss = Math.min(slotsPerWeek - currentLost, Math.max(0, d.slotsLost));
      if (effectiveLoss > 0) {
        disruptionByWeek.set(d.week, currentLost + effectiveLoss);
        disruptionMarkers.push({
          week: d.week,
          label: d.label,
          kind: d.kind,
          slotsLost: effectiveLoss,
          dateHint: d.dateHint,
        });
      }
    }
  }

  // Build available physical slot coordinates
  const availableSlots: { week: number; slotIndex: number }[] = [];
  let lostToDisruptions = 0;

  for (let week = 1; week <= totalWeeks; week++) {
    const lost = disruptionByWeek.get(week) ?? 0;
    lostToDisruptions += lost;
    const usable = Math.max(0, slotsPerWeek - lost);
    for (let s = 1; s <= usable; s++) {
      availableSlots.push({ week, slotIndex: s });
    }
  }

  const projectMap = new Map(pkg.integrationProjects.map((p) => [p.id, p]));
  const rows: ScheduledRow[] = [];
  const deferred: DeferredOutcome[] = [];
  const resourceIssues: string[] = [];

  // Check facility capacity once
  if (facility && calendar.cohortSize > facility.capacity) {
    resourceIssues.push(
      `Cohort size (${calendar.cohortSize}) exceeds ${facility.name} capacity (${facility.capacity}). Split groups or reassign room.`,
    );
  }

  let cursor = 0;
  let totalRequiredSlots = 0;
  const scheduledOutcomeIds = new Set<string>();
  const deferredOutcomeIds = new Set<string>();

  for (const outcome of pkg.outcomes) {
    const required = calendar.enableOneToManySplit ? Math.max(1, outcome.requiredSlots) : 1;
    totalRequiredSlots += required;

    const project =
      calendar.enableNToOneIntegration && outcome.integrationGroupId
        ? projectMap.get(outcome.integrationGroupId)
        : undefined;

    let allocatedForThisOutcome = 0;

    for (let partIdx = 0; partIdx < required; partIdx++) {
      if (cursor >= availableSlots.length) {
        // Explicit overflow — never silently truncate
        const unallocated = required - allocatedForThisOutcome;
        deferredOutcomeIds.add(outcome.id);
        deferred.push({
          outcomeId: outcome.id,
          groupCode: outcome.groupCode,
          groupTitle: outcome.groupTitle,
          subGroupCode: outcome.subGroupCode,
          subGroupTitle: outcome.subGroupTitle,
          verbatimStatement: outcome.verbatimStatement,
          unallocatedSlots: unallocated,
          totalRequiredSlots: required,
          status: 'DEFERRED_NEXT_TERM',
          reason:
            allocatedForThisOutcome > 0
              ? `Partially scheduled (${allocatedForThisOutcome}/${required} ${gov.slotUnitPlural.toLowerCase()} fit). Remaining ${unallocated} carried over due to term budget/disruptions.`
              : `No available ${gov.slotUnitLabel.toLowerCase()} slots remaining in ${calendar.termLabel} after calendar disruptions.`,
        });
        break;
      }

      const slot = availableSlots[cursor];
      cursor += 1;
      allocatedForThisOutcome += 1;
      scheduledOutcomeIds.add(outcome.id);

      let resourceWarning: string | undefined;
      if (outcome.requiresWorkshopOrLab && facility) {
        if (facility.maintenanceWeeks.includes(slot.week)) {
          resourceWarning = `Scheduled during ${facility.name} maintenance week (Wk ${slot.week}). Shift practical or book backup room.`;
          resourceIssues.push(`${outcome.subGroupCode} (Wk ${slot.week}): ${facility.name} flagged for maintenance.`);
        }
        const missingEquipment = (outcome.requiredEquipment ?? []).filter(
          (eq) => !facility.equipment.includes(eq),
        );
        if (missingEquipment.length > 0) {
          const msg = `Missing equipment in ${facility.name}: ${missingEquipment.join(', ')}.`;
          resourceWarning = resourceWarning ? `${resourceWarning} ${msg}` : msg;
          if (!resourceIssues.includes(msg)) resourceIssues.push(msg);
        }
        const missingConsumables = (outcome.consumables ?? []).filter(
          (c) => !facility.consumablesAvailable.includes(c),
        );
        if (missingConsumables.length > 0) {
          const msg = `Consumable procurement needed for ${outcome.subGroupCode}: ${missingConsumables.join(', ')}.`;
          resourceWarning = resourceWarning ? `${resourceWarning} ${msg}` : msg;
          if (!resourceIssues.includes(msg)) resourceIssues.push(msg);
        }
        if (calendar.cohortSize > facility.capacity) {
          const msg = `Capacity exceeded (${calendar.cohortSize}/${facility.capacity} seats in ${facility.name}).`;
          resourceWarning = resourceWarning ? `${resourceWarning} ${msg}` : msg;
        }
      }

      const preserveKey = `${outcome.id}::${partIdx}`;
      const preserved = options?.preserveExistingByOutcomePart?.get(preserveKey);

      const baseRow: ScheduledRow = {
        rowId: `row-${outcome.id}-p${partIdx + 1}-w${slot.week}s${slot.slotIndex}`,
        week: slot.week,
        slotIndex: slot.slotIndex,
        slotLabel: `${gov.slotUnitLabel} ${slot.slotIndex}`,
        durationMinutes: calendar.slotDurationMinutes || outcome.defaultDurationMinutes,
        isCarryOver: allocatedForThisOutcome > 1 && required > 1,
        splitPart: required > 1 ? { index: partIdx + 1, total: required } : undefined,
        integrationProject: project ? { id: project.id, title: project.title, pci: project.pci } : undefined,
        facilityName: facility?.name,
        resourceWarning,
        outcomeId: outcome.id,
        groupCode: outcome.groupCode,
        groupTitle: outcome.groupTitle,
        subGroupCode: outcome.subGroupCode,
        subGroupTitle: outcome.subGroupTitle,
        unitCategory: outcome.unitCategory,
        verbatimOutcome: outcome.verbatimStatement,
        displayedOutcomeText: outcome.verbatimStatement,
        primaryVerb: outcome.primaryVerb,
        bloomDomain: outcome.bloomDomain,
        isPractical: outcome.isPractical,
        keyInquiryQuestion: outcome.defaultInquiryQuestion,
        learningExperiences: buildPartFocus(outcome, partIdx, required, pkg.track),
        localizedRealia: localizedExampleFor(outcome, aiSettings.localizationRegion, rows.length),
        learningResources: outcome.defaultResources.join('; '),
        assessmentMethod: outcome.recommendedAssessments[0] ?? 'OBSERVATION_CHECKLIST',
        assessmentInstrument: defaultAssessmentInstrument(outcome, partIdx, required),
        coreCompetencies: [...outcome.coreCompetencies],
        coreValues: [...outcome.coreValues],
        pcis: [...outcome.pcis],
        sneAdaptation: buildSneSummary(outcome, aiSettings),
        sneTypes: [...aiSettings.sneFocus],
        reflectionPrompt: `Did learners demonstrate "${outcome.primaryVerb}" evidence independently? Record gaps and remedial support for Wk ${Math.min(totalWeeks, slot.week + 1)}.`,
        ...(pkg.track === 'CDACC_CBET'
          ? {
              rangeVariables: outcome.rangeVariables,
              evidenceRequirements: outcome.evidenceRequirements,
              equipmentNeeded: outcome.requiredEquipment,
              consumablesNeeded: outcome.consumables,
              labOrWorkshopFlag: outcome.requiresWorkshopOrLab,
            }
          : {}),
        ...(pkg.track === 'UNIVERSITY_CUE'
          ? {
              mappedPloCode: outcome.mappedPloCode,
              deliveryMode: outcome.deliveryMode,
            }
          : {}),
        provenance: {
          source_design_version: pkg.version,
          source_outcome_id: outcome.id,
          source_parent_id: `${outcome.groupCode}/${outcome.subGroupCode}`,
          source_authority: pkg.authority,
          retrieval_confidence: 1.0,
          human_review_status: 'UNREVIEWED',
          enrichment_provider: aiSettings.provider,
        },
      };

      rows.push(preserved ? { ...baseRow, ...preserved, week: slot.week, slotIndex: slot.slotIndex, slotLabel: baseRow.slotLabel } : baseRow);
    }
  }

  const grossSlots = totalWeeks * slotsPerWeek;
  const netAvailableSlots = availableSlots.length;
  const scheduledSlots = rows.length;
  const deferredSlots = deferred.reduce((acc, d) => acc + d.unallocatedSlots, 0);
  const accountingBalanced = scheduledSlots + deferredSlots === totalRequiredSlots;

  return {
    rows,
    deferred,
    disruptionMarkers,
    budget: {
      grossSlots,
      lostToDisruptions,
      netAvailableSlots,
      totalRequiredSlots,
      scheduledSlots,
      deferredSlots,
      utilizationPct: netAvailableSlots > 0 ? Math.round((scheduledSlots / netAvailableSlots) * 100) : 0,
      uniqueOutcomesTotal: pkg.outcomes.length,
      uniqueOutcomesScheduled: scheduledOutcomeIds.size,
      uniqueOutcomesDeferred: deferredOutcomeIds.size,
      accountingBalanced,
    },
    resourceIssues,
    generatedAt: new Date().toISOString(),
  };
}
