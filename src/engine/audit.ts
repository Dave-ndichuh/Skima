import { ASSESSMENT_LABELS, GOVERNANCE_BY_TRACK, WRITTEN_ONLY_ASSESSMENTS } from '../data/shared';
import type {
  AuditFinding,
  AuditReport,
  AuditRuleId,
  CurriculumPackage,
  PlanDocument,
  ScheduledRow,
} from '../types/domain';

const PRACTICAL_VERB_REGEX =
  /\b(demonstrate|measure|separate|classify|construct|assemble|configure|build|deploy|deliver|implement|wire|operate|fabricate|diagnose|perform|mix|prepare|install|calibrate)\b/i;

function wordOverlapScore(canonical: string, candidate: string): number {
  const norm = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 3);
  const a = new Set(norm(canonical));
  const b = new Set(norm(candidate));
  if (a.size === 0) return 1;
  let hits = 0;
  for (const w of a) {
    if (b.has(w)) hits += 1;
  }
  return hits / a.size;
}

export function scanTextForLeakage(track: CurriculumPackage['track'], text: string): string[] {
  const gov = GOVERNANCE_BY_TRACK[track];
  const lower = text.toLowerCase();
  return gov.forbiddenLeakTerms.filter((term) => lower.includes(term));
}

export function runAudit(plan: PlanDocument, pkg: CurriculumPackage): AuditReport {
  const gov = GOVERNANCE_BY_TRACK[plan.track];
  const findings: AuditFinding[] = [];
  const outcomeMap = new Map(pkg.outcomes.map((o) => [o.id, o]));

  // 1. Outcome Drift Check
  for (const row of plan.schedule.rows) {
    const canonical = outcomeMap.get(row.outcomeId);
    const reference = canonical?.verbatimStatement ?? row.verbatimOutcome;
    const displayed = row.displayedOutcomeText.trim();
    const verbLower = row.primaryVerb.toLowerCase();
    const hasExactVerb = displayed.toLowerCase().includes(verbLower);
    const overlap = wordOverlapScore(reference, displayed);

    if (displayed !== reference.trim() && (!hasExactVerb || overlap < 0.72)) {
      findings.push({
        id: `drift-${row.rowId}`,
        ruleId: 'OUTCOME_DRIFT',
        severity: 'CRITICAL',
        rowId: row.rowId,
        outcomeId: row.outcomeId,
        title: `Outcome Drift on Wk ${row.week} · ${row.subGroupCode}`,
        detail: !hasExactVerb
          ? `Measurable action verb "${row.primaryVerb}" was dropped or paraphrased (overlap ${Math.round(overlap * 100)}%).`
          : `Outcome statement drifted from canonical ${plan.packageVersion} wording (${Math.round(overlap * 100)}% lexical retention).`,
        remediationHint: `Restore verbatim canonical text from ${row.provenance.source_outcome_id}.`,
        autoFixable: true,
      });
    } else if (displayed !== reference.trim()) {
      findings.push({
        id: `drift-warn-${row.rowId}`,
        ruleId: 'OUTCOME_DRIFT',
        severity: 'WARNING',
        rowId: row.rowId,
        outcomeId: row.outcomeId,
        title: `Minor wording edit on Wk ${row.week} · ${row.subGroupCode}`,
        detail: `Text differs slightly from verbatim ${plan.packageVersion} record (${Math.round(overlap * 100)}% overlap). QA prefers verbatim outcomes.`,
        remediationHint: 'Restore canonical verbatim text or record QA variance approval.',
        autoFixable: true,
      });
    }
  }

  // 2. Assessment Mismatch Check (practical/psychomotor vs written recall)
  for (const row of plan.schedule.rows) {
    const verbIsPractical = row.isPractical || PRACTICAL_VERB_REGEX.test(row.primaryVerb);
    const writtenOnly = WRITTEN_ONLY_ASSESSMENTS.includes(row.assessmentMethod);
    if (verbIsPractical && writtenOnly) {
      const canonical = outcomeMap.get(row.outcomeId);
      const suggested = canonical?.recommendedAssessments[0] ?? 'OBSERVATION_CHECKLIST';
      findings.push({
        id: `mismatch-${row.rowId}`,
        ruleId: 'ASSESSMENT_MISMATCH',
        severity: 'CRITICAL',
        rowId: row.rowId,
        outcomeId: row.outcomeId,
        title: `Assessment Mismatch on Wk ${row.week} · ${row.subGroupCode}`,
        detail: `Practical/psychomotor outcome ("${row.primaryVerb}") is paired solely with ${ASSESSMENT_LABELS[row.assessmentMethod]}.`,
        remediationHint: `Switch to ${ASSESSMENT_LABELS[suggested]} to satisfy ${gov.authorities[0]} evidence criteria.`,
        autoFixable: true,
      });
    }
  }

  // 3. Template Leakage Check
  for (const row of plan.schedule.rows) {
    const combinedText = [
      row.displayedOutcomeText,
      row.learningExperiences,
      row.assessmentInstrument,
      row.keyInquiryQuestion,
      row.learningResources,
    ].join(' | ');
    const leaked = scanTextForLeakage(plan.track, combinedText);
    if (leaked.length > 0) {
      findings.push({
        id: `leak-${row.rowId}`,
        ruleId: 'TEMPLATE_LEAKAGE',
        severity: 'CRITICAL',
        rowId: row.rowId,
        outcomeId: row.outcomeId,
        title: `Template Leakage in ${gov.shortLabel} row (Wk ${row.week})`,
        detail: `Cross-tier term(s) detected: ${leaked.map((t) => `"${t}"`).join(', ')}. These belong to a different regulatory template.`,
        remediationHint: `Purge non-${plan.track} vocabulary and enforce strict tier schema isolation.`,
        autoFixable: true,
      });
    }

    // Structural leakage: TVET fields populated inside KICD_CBC
    if (plan.track === 'KICD_CBC' && ((row.rangeVariables && row.rangeVariables.length > 0) || (row.evidenceRequirements && row.evidenceRequirements.length > 0))) {
      findings.push({
        id: `leak-struct-${row.rowId}`,
        ruleId: 'TEMPLATE_LEAKAGE',
        severity: 'CRITICAL',
        rowId: row.rowId,
        outcomeId: row.outcomeId,
        title: `Structural TVET Leakage in KICD Scheme (Wk ${row.week})`,
        detail: 'Range Variables or CDACC Evidence Requirements are attached to a Basic Education Scheme of Work row.',
        remediationHint: 'Strip TVET-only fields from Basic Education records before export.',
        autoFixable: true,
      });
    }
  }

  // 4. Silent Truncation Check
  const scheduledSlots = plan.schedule.rows.length;
  const deferredSlots = plan.schedule.deferred.reduce((acc, d) => acc + d.unallocatedSlots, 0);
  const expectedSlots = plan.schedule.budget.totalRequiredSlots;
  if (scheduledSlots + deferredSlots !== expectedSlots) {
    findings.push({
      id: 'trunc-budget',
      ruleId: 'SILENT_TRUNCATION',
      severity: 'CRITICAL',
      title: 'Silent Truncation Detected — Slot Budget Unbalanced',
      detail: `Scheduled (${scheduledSlots}) + Deferred (${deferredSlots}) = ${scheduledSlots + deferredSlots}, which does not equal required curriculum slots (${expectedSlots}). ${expectedSlots - (scheduledSlots + deferredSlots)} slot(s) disappeared without explicit DEFERRED_NEXT_TERM marking.`,
      remediationHint: 'Re-run the deterministic scheduling engine so every unallocated outcome is logged in DEFERRED_NEXT_TERM.',
      autoFixable: false,
    });
  } else if (deferredSlots > 0) {
    findings.push({
      id: 'trunc-deferred-info',
      ruleId: 'SILENT_TRUNCATION',
      severity: 'INFO',
      title: `${deferredSlots} slot(s) explicitly carried over (no silent truncation)`,
      detail: `${plan.schedule.deferred.length} outcome record(s) are transparently marked DEFERRED_NEXT_TERM for HOD review.`,
      remediationHint: 'Add weekly periods, trim disruptions, or approve carry-over into next term.',
      autoFixable: false,
    });
  }

  // 5. Resource Capacity & Lab Check
  for (const issue of plan.schedule.resourceIssues) {
    findings.push({
      id: `res-${issue.slice(0, 24).replace(/\s+/g, '-')}`,
      ruleId: 'RESOURCE_CAPACITY',
      severity: 'WARNING',
      title: 'Facility / Resource Constraint',
      detail: issue,
      remediationHint: 'Reassign room, split cohort practical groups, or reschedule around maintenance week.',
      autoFixable: false,
    });
  }

  // 6. Provenance Coverage Check
  const missingProv = plan.schedule.rows.filter(
    (r) => !r.provenance?.source_design_version || !r.provenance?.source_outcome_id,
  );
  if (missingProv.length > 0) {
    findings.push({
      id: 'prov-missing',
      ruleId: 'PROVENANCE_COVERAGE',
      severity: 'CRITICAL',
      title: 'Missing Provenance Metadata',
      detail: `${missingProv.length} row(s) lack source_design_version or source_outcome_id traceability.`,
      remediationHint: 'Rebind rows to canonical curriculum graph records.',
      autoFixable: true,
    });
  }

  const ruleIds: AuditRuleId[] = [
    'OUTCOME_DRIFT',
    'ASSESSMENT_MISMATCH',
    'TEMPLATE_LEAKAGE',
    'SILENT_TRUNCATION',
    'RESOURCE_CAPACITY',
    'PROVENANCE_COVERAGE',
  ];

  const byRule = {} as AuditReport['byRule'];
  for (const rId of ruleIds) {
    const rFindings = findings.filter((f) => f.ruleId === rId && f.severity !== 'INFO');
    const crit = rFindings.filter((f) => f.severity === 'CRITICAL').length;
    byRule[rId] = { passed: crit === 0, count: rFindings.length, critical: crit };
  }

  const criticalCount = findings.filter((f) => f.severity === 'CRITICAL').length;
  const warningCount = findings.filter((f) => f.severity === 'WARNING').length;
  const rawScore = 100 - criticalCount * 18 - warningCount * 6;
  const score = Math.max(0, Math.min(100, rawScore));

  return {
    score,
    status: criticalCount > 0 ? 'FAIL' : warningCount > 0 ? 'WARN' : 'PASS',
    findings,
    byRule,
    checkedAt: new Date().toISOString(),
  };
}

export function autoRemediatePlan(plan: PlanDocument, pkg: CurriculumPackage): PlanDocument {
  const outcomeMap = new Map(pkg.outcomes.map((o) => [o.id, o]));
  const gov = GOVERNANCE_BY_TRACK[plan.track];

  const cleanedRows: ScheduledRow[] = plan.schedule.rows.map((row) => {
    const canonical = outcomeMap.get(row.outcomeId);
    let assessmentMethod = row.assessmentMethod;
    let assessmentInstrument = row.assessmentInstrument;

    if ((row.isPractical || PRACTICAL_VERB_REGEX.test(row.primaryVerb)) && WRITTEN_ONLY_ASSESSMENTS.includes(assessmentMethod)) {
      assessmentMethod = canonical?.recommendedAssessments[0] ?? 'OBSERVATION_CHECKLIST';
      assessmentInstrument =
        plan.track === 'CDACC_CBET'
          ? `${ASSESSMENT_LABELS[assessmentMethod]} — C / NYC sign-off`
          : `${ASSESSMENT_LABELS[assessmentMethod]} (Auto-remediated rubric)`;
    }

    const purgeTerms = (text: string) => {
      let out = text;
      for (const term of gov.forbiddenLeakTerms) {
        const re = new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
        out = out.replace(re, '[removed cross-tier term]');
      }
      return out;
    };

    const nextRow: ScheduledRow = {
      ...row,
      displayedOutcomeText: canonical?.verbatimStatement ?? row.verbatimOutcome,
      learningExperiences: purgeTerms(row.learningExperiences),
      assessmentInstrument: purgeTerms(assessmentInstrument),
      keyInquiryQuestion: purgeTerms(row.keyInquiryQuestion),
      learningResources: purgeTerms(row.learningResources),
      assessmentMethod,
      provenance: {
        ...row.provenance,
        source_design_version: row.provenance.source_design_version || pkg.version,
        source_outcome_id: row.provenance.source_outcome_id || row.outcomeId,
        retrieval_confidence: 1.0,
      },
    };

    if (plan.track === 'KICD_CBC') {
      delete nextRow.rangeVariables;
      delete nextRow.evidenceRequirements;
    }

    return nextRow;
  });

  return {
    ...plan,
    schedule: {
      ...plan.schedule,
      rows: cleanedRows,
    },
    updatedAt: new Date().toISOString(),
    pendingSync: true,
  };
}

/** Deterministic failure-mode injectors for interactive QA Lab testing */
export function injectFailureMode(
  plan: PlanDocument,
  mode: 'OUTCOME_DRIFT' | 'ASSESSMENT_MISMATCH' | 'TEMPLATE_LEAKAGE' | 'SILENT_TRUNCATION',
): { plan: PlanDocument; message: string } {
  const rows = [...plan.schedule.rows];
  if (rows.length === 0) {
    return { plan, message: 'No scheduled rows to test.' };
  }

  if (mode === 'OUTCOME_DRIFT') {
    const target = { ...rows[0] };
    target.displayedOutcomeText =
      'Learners should vaguely know about the general topic and maybe remember a few facts for tests.';
    target.provenance = { ...target.provenance, retrieval_confidence: 0.41, human_review_status: 'FLAGGED' };
    rows[0] = target;
    return {
      plan: { ...plan, schedule: { ...plan.schedule, rows }, updatedAt: new Date().toISOString() },
      message: `Injected Outcome Drift into Wk ${target.week} (${target.subGroupCode}): dropped measurable verb "${target.primaryVerb}".`,
    };
  }

  if (mode === 'ASSESSMENT_MISMATCH') {
    const practicalIdx = rows.findIndex((r) => r.isPractical);
    const idx = practicalIdx >= 0 ? practicalIdx : 0;
    const target = { ...rows[idx] };
    target.assessmentMethod = 'WRITTEN_EXAM';
    target.assessmentInstrument = 'Written Recall Test (Multiple Choice Only)';
    rows[idx] = target;
    return {
      plan: { ...plan, schedule: { ...plan.schedule, rows }, updatedAt: new Date().toISOString() },
      message: `Injected Assessment Mismatch on Wk ${target.week} (${target.subGroupCode}): paired "${target.primaryVerb}" with Written Exam (Recall).`,
    };
  }

  if (mode === 'TEMPLATE_LEAKAGE') {
    const idx = Math.min(1, rows.length - 1);
    const target = { ...rows[idx] };
    if (plan.track === 'CDACC_CBET') {
      target.keyInquiryQuestion = 'Key Inquiry Question from KICD Basic Education Sub-Strand (KPSEA aligned)';
      target.assessmentInstrument = 'Sub-Strand Formative Rubric (KPSEA)';
    } else {
      target.assessmentInstrument = 'CDACC Performance Criteria check — Competent / Not Yet Competent (C / NYC) · PoE';
      target.rangeVariables = ['Leaked TVET Range Variable: 3-phase industrial rig'];
    }
    rows[idx] = target;
    return {
      plan: { ...plan, schedule: { ...plan.schedule, rows }, updatedAt: new Date().toISOString() },
      message: `Injected Cross-Tier Template Leakage into ${plan.track} row Wk ${target.week}.`,
    };
  }

  // SILENT_TRUNCATION: drop the last row without updating deferred ledger
  const dropped = rows.pop()!;
  return {
    plan: {
      ...plan,
      schedule: {
        ...plan.schedule,
        rows,
        budget: {
          ...plan.schedule.budget,
          scheduledSlots: rows.length,
          accountingBalanced: false,
        },
      },
      updatedAt: new Date().toISOString(),
    },
    message: `Simulated Silent Truncation by dropping Wk ${dropped.week} (${dropped.subGroupCode}) without logging DEFERRED_NEXT_TERM.`,
  };
}
