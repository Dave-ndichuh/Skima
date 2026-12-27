import * as XLSX from 'xlsx';
import { ASSESSMENT_LABELS, GOVERNANCE_BY_TRACK } from '../data/shared';
import { runAudit } from '../engine/audit';
import type { CurriculumPackage, PlanDocument, TenantBranding } from '../types/domain';

export function getTierColumnHeaders(track: PlanDocument['track']): string[] {
  if (track === 'CDACC_CBET') {
    return [
      'Module Week',
      'Session',
      'Unit of Competency',
      'Element',
      'Performance Criteria (PC)',
      'Range Variables',
      'Evidence Requirements (PoE)',
      'Workshop / Equipment & Consumables',
      'Assessment (C / NYC)',
      'Core Values & OHS / PCIs',
      'SNE / Accessibility',
      'Provenance ID & Status',
    ];
  }
  if (track === 'UNIVERSITY_CUE') {
    return [
      'Week',
      'Delivery Unit',
      'Mode',
      'Module / Theme',
      'Topic Block',
      'Course Learning Outcome (CLO)',
      'Mapped PLO',
      'Activities & Localized Case',
      'Assessment & Weighting',
      'Core References',
      'Accessibility / Inclusion',
      'Provenance ID & Status',
    ];
  }
  if (track === 'TTC_DIPLOMA') {
    return [
      'Week',
      'Lesson',
      'Pedagogical Strand',
      'Sub-Strand / Focus',
      'Outcome Statement',
      'Key Inquiry Question',
      'Micro-Teaching & Practicum Experiences',
      'Practicum Evidence & Rubric',
      'Competencies, Values & PCIs',
      'SNE Differentiation',
      'Mentor Reflection',
      'Provenance ID & Status',
    ];
  }
  // KICD_CBC strictly Basic Education Scheme of Work schema
  return [
    'Week',
    'Lesson',
    'Strand',
    'Sub-Strand',
    'Specific Learning Outcome (SLO)',
    'Key Inquiry Question (KIQ)',
    'Learning Experiences',
    'Learning Resources & Realia',
    'Assessment Method',
    'Core Competencies, Values & PCIs',
    'SNE Adaptation',
    'Reflection',
    'Provenance ID & Status',
  ];
}

function formatAssessmentCell(methodLabel: string, instrument: string): string {
  if (!instrument) return methodLabel;
  if (instrument.toLowerCase().startsWith(methodLabel.toLowerCase())) {
    return instrument;
  }
  return `${methodLabel} — ${instrument}`;
}

export function getTierRowCells(plan: PlanDocument, rowIndex: number): string[] {
  const row = plan.schedule.rows[rowIndex];
  const prov = `${row.provenance.source_outcome_id} [${row.provenance.source_design_version}] · ${row.provenance.human_review_status}`;
  const assessmentText = formatAssessmentCell(ASSESSMENT_LABELS[row.assessmentMethod], row.assessmentInstrument);

  if (plan.track === 'CDACC_CBET') {
    return [
      `Wk ${row.week}`,
      `${row.slotLabel} (${row.durationMinutes} min)${row.splitPart ? ` · ${row.splitPart.index}/${row.splitPart.total}` : ''}`,
      `${row.groupCode} (${row.unitCategory ?? 'CORE'}): ${row.groupTitle}`,
      `${row.subGroupCode}: ${row.subGroupTitle}`,
      row.displayedOutcomeText,
      (row.rangeVariables ?? []).join('; ') || 'Standard workplace scope',
      (row.evidenceRequirements ?? []).join('; ') || 'PoE + Observation checklist',
      `${row.facilityName ?? 'Workshop'} | Eq: ${(row.equipmentNeeded ?? []).join(', ') || 'Standard'} | Consumables: ${(row.consumablesNeeded ?? []).join(', ') || 'None'}`,
      assessmentText,
      `Values: ${row.coreValues.join(', ')} | PCIs: ${row.pcis.join(', ')}`,
      row.sneAdaptation,
      prov,
    ];
  }

  if (plan.track === 'UNIVERSITY_CUE') {
    return [
      `Wk ${row.week}`,
      `${row.slotLabel} (${row.durationMinutes} min)`,
      row.deliveryMode ?? 'LECTURE',
      `${row.groupCode}: ${row.groupTitle}`,
      `${row.subGroupCode}: ${row.subGroupTitle}`,
      row.displayedOutcomeText,
      row.mappedPloCode ?? 'PLO-Mapped',
      `${row.learningExperiences} | Context: ${row.localizedRealia}`,
      assessmentText,
      row.learningResources,
      row.sneAdaptation,
      prov,
    ];
  }

  if (plan.track === 'TTC_DIPLOMA') {
    return [
      `Wk ${row.week}`,
      `${row.slotLabel} (${row.durationMinutes} min)`,
      `${row.groupCode}: ${row.groupTitle}`,
      `${row.subGroupCode}: ${row.subGroupTitle}`,
      row.displayedOutcomeText,
      row.keyInquiryQuestion,
      row.learningExperiences,
      assessmentText,
      `Comp: ${row.coreCompetencies.join(', ')} | Values: ${row.coreValues.join(', ')} | PCIs: ${row.pcis.join(', ')}`,
      row.sneAdaptation,
      row.reflectionPrompt,
      prov,
    ];
  }

  return [
    `Wk ${row.week}`,
    `${row.slotLabel} (${row.durationMinutes} min)${row.splitPart ? ` · ${row.splitPart.index}/${row.splitPart.total}` : ''}`,
    `${row.groupCode}: ${row.groupTitle}`,
    `${row.subGroupCode}: ${row.subGroupTitle}`,
    row.displayedOutcomeText,
    row.keyInquiryQuestion,
    row.learningExperiences,
    `${row.learningResources} | Realia: ${row.localizedRealia}`,
    assessmentText,
    `Comp: ${row.coreCompetencies.join(', ')} | Values: ${row.coreValues.join(', ')} | PCIs: ${row.pcis.join(', ')}`,
    row.sneAdaptation,
    row.reflectionPrompt,
    prov,
  ];
}

export function exportPlanToExcel(
  plan: PlanDocument,
  pkg: CurriculumPackage,
  tenant: TenantBranding,
  options?: { allowWithWarnings?: boolean },
): { ok: boolean; filename?: string; blockedReason?: string } {
  const audit = runAudit(plan, pkg);
  const leakageCount = audit.byRule.TEMPLATE_LEAKAGE.critical;
  if (leakageCount > 0 && !options?.allowWithWarnings) {
    return {
      ok: false,
      blockedReason: `Template Leakage Guard blocked .xlsx export: ${leakageCount} cross-tier contamination issue(s) found. Remediate in QA Lab first.`,
    };
  }

  const gov = GOVERNANCE_BY_TRACK[plan.track];
  const wb = XLSX.utils.book_new();

  // Sheet 1: Primary Planning Artifact
  const headerMeta = [
    [tenant.institutionName.toUpperCase()],
    [`${gov.planningArtifact.toUpperCase()} — ${gov.label}`],
    [`Registration: ${tenant.registrationCode}`, '', `County: ${tenant.county}`, '', `Authorities: ${gov.authorities.join(', ')}`],
    [`Document: ${plan.title}`, '', `Code: ${pkg.code}`, '', `Design Version: ${pkg.version}`, '', `Lifecycle: ${plan.lifecycleState} (Rev ${plan.revision})`],
    [`Instructor: ${plan.calendar.instructorName}`, '', `Term: ${plan.calendar.termLabel}`, '', `Audit Score: ${audit.score}/100 (${audit.status})`],
    [],
    getTierColumnHeaders(plan.track),
  ];

  const dataRows = plan.schedule.rows.map((_, idx) => getTierRowCells(plan, idx));
  const wsMain = XLSX.utils.aoa_to_sheet([...headerMeta, ...dataRows]);
  wsMain['!cols'] = getTierColumnHeaders(plan.track).map((_, i) => ({
    wch: i === 0 ? 8 : i === 1 ? 14 : i >= 4 && i <= 7 ? 32 : 22,
  }));
  XLSX.utils.book_append_sheet(wb, wsMain, gov.planningArtifact.slice(0, 31));

  // Sheet 2: DEFERRED_NEXT_TERM Overflow Ledger
  const deferredData = [
    ['DEFERRED_NEXT_TERM OVERFLOW LEDGER (NO SILENT TRUNCATION)'],
    [`Total Required Slots: ${plan.schedule.budget.totalRequiredSlots}`, `Scheduled: ${plan.schedule.budget.scheduledSlots}`, `Deferred: ${plan.schedule.budget.deferredSlots}`, `Balanced: ${plan.schedule.budget.accountingBalanced ? 'YES' : 'NO'}`],
    [],
    ['Outcome ID', 'Group', 'Sub-Group', 'Unallocated Slots', 'Total Required', 'Status', 'Reason'],
    ...(plan.schedule.deferred.length > 0
      ? plan.schedule.deferred.map((d) => [
          d.outcomeId,
          `${d.groupCode}: ${d.groupTitle}`,
          `${d.subGroupCode}: ${d.subGroupTitle}`,
          d.unallocatedSlots,
          d.totalRequiredSlots,
          d.status,
          d.reason,
        ])
      : [['—', '—', '—', 0, 0, 'ALL_ALLOCATED', 'All curriculum outcomes scheduled within term calendar budget.']]),
  ];
  const wsDeferred = XLSX.utils.aoa_to_sheet(deferredData);
  wsDeferred['!cols'] = [{ wch: 22 }, { wch: 28 }, { wch: 28 }, { wch: 16 }, { wch: 14 }, { wch: 22 }, { wch: 46 }];
  XLSX.utils.book_append_sheet(wb, wsDeferred, 'Deferred Ledger');

  // Sheet 3: Provenance & QA Audit
  const auditSheetData = [
    ['PROVENANCE, GOVERNANCE & QA AUDIT SUMMARY'],
    ['Generated At', new Date().toISOString()],
    ['Immutable Hash', plan.immutableHash ?? 'DRAFT (Mutable)'],
    ['QA Score', `${audit.score}/100 (${audit.status})`],
    [],
    ['Rule ID', 'Severity', 'Title', 'Detail', 'Remediation'],
    ...audit.findings.map((f) => [f.ruleId, f.severity, f.title, f.detail, f.remediationHint]),
  ];
  const wsAudit = XLSX.utils.aoa_to_sheet(auditSheetData);
  wsAudit['!cols'] = [{ wch: 22 }, { wch: 12 }, { wch: 36 }, { wch: 50 }, { wch: 40 }];
  XLSX.utils.book_append_sheet(wb, wsAudit, 'QA Audit');

  const safeSlug = `${plan.track}_${pkg.code.replace(/[^a-zA-Z0-9]+/g, '_')}_${plan.calendar.termLabel.replace(/[^a-zA-Z0-9]+/g, '_')}`;
  const filename = `${safeSlug}.xlsx`;
  XLSX.writeFile(wb, filename);
  return { ok: true, filename };
}
