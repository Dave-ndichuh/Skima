import assert from 'node:assert/strict';
import { getPackageById } from '../src/data/index.ts';
import { autoRemediatePlan, injectFailureMode, runAudit } from '../src/engine/audit.ts';
import { buildPlanFromPackage, DEFAULT_AI_SETTINGS } from '../src/engine/seedPlans.ts';
import { generateSchedule } from '../src/engine/scheduler.ts';

function run() {
  // 1. Test all 4 regulatory tracks initialize cleanly with balanced accounting & passing QA
  const tracks = [
    ['kicd-int-sci-g7', 'KICD_CBC'],
    ['cdacc-swd-l6', 'CDACC_CBET'],
    ['ttc-dpte-ped-201', 'TTC_DIPLOMA'],
    ['cue-csc-3102', 'UNIVERSITY_CUE'],
  ] as const;

  for (const [pkgId, expectedTrack] of tracks) {
    const plan = buildPlanFromPackage(pkgId);
    const pkg = getPackageById(pkgId)!;
    assert.equal(plan.track, expectedTrack, `Track mismatch for ${pkgId}`);
    assert.equal(plan.schedule.budget.accountingBalanced, true, `Unbalanced accounting for ${pkgId}`);
    const audit = runAudit(plan, pkg);
    assert.equal(audit.byRule.OUTCOME_DRIFT.passed, true, `${pkgId} initial outcome drift failed`);
    assert.equal(audit.byRule.ASSESSMENT_MISMATCH.passed, true, `${pkgId} initial assessment mismatch failed`);
    assert.equal(audit.byRule.TEMPLATE_LEAKAGE.passed, true, `${pkgId} initial template leakage failed`);
    assert.equal(audit.byRule.SILENT_TRUNCATION.passed, true, `${pkgId} initial silent truncation failed`);
    console.log(`PASS [${expectedTrack}] ${pkg.code}: ${plan.schedule.budget.scheduledSlots} scheduled, ${plan.schedule.budget.deferredSlots} deferred, QA ${audit.score}/100`);
  }

  // 2. Test explicit DEFERRED_NEXT_TERM overflow on shortened term (never silently truncates)
  const kicdPkg = getPackageById('kicd-int-sci-g7')!;
  const kicdPlan = buildPlanFromPackage('kicd-int-sci-g7');
  const shortSchedule = generateSchedule(kicdPkg, { ...kicdPlan.calendar, totalWeeks: 6 }, DEFAULT_AI_SETTINGS);
  assert.ok(shortSchedule.deferred.length > 0, 'Shortened term must emit explicit DEFERRED_NEXT_TERM entries');
  assert.equal(shortSchedule.budget.accountingBalanced, true, 'Shortened term accounting must remain balanced');
  assert.equal(
    shortSchedule.budget.scheduledSlots + shortSchedule.budget.deferredSlots,
    shortSchedule.budget.totalRequiredSlots,
    'scheduled + deferred must equal totalRequiredSlots',
  );
  console.log(`PASS [Overflow] Shortened 6-week term: ${shortSchedule.budget.scheduledSlots} scheduled + ${shortSchedule.budget.deferredSlots} DEFERRED_NEXT_TERM === ${shortSchedule.budget.totalRequiredSlots}`);

  // 3. Test all 4 high-risk failure modes + auto-remediation
  for (const mode of ['OUTCOME_DRIFT', 'ASSESSMENT_MISMATCH', 'TEMPLATE_LEAKAGE', 'SILENT_TRUNCATION'] as const) {
    const base = buildPlanFromPackage('kicd-int-sci-g7');
    const injected = injectFailureMode(base, mode);
    const report = runAudit(injected.plan, kicdPkg);
    assert.equal(report.byRule[mode].passed, false, `Expected ${mode} guardrail to catch injected failure`);
    if (mode !== 'SILENT_TRUNCATION') {
      const fixed = autoRemediatePlan(injected.plan, kicdPkg);
      const fixedReport = runAudit(fixed, kicdPkg);
      assert.equal(fixedReport.byRule[mode].passed, true, `Expected auto-remediation to fix ${mode}`);
      console.log(`PASS [Guardrail] Caught & auto-remediated ${mode}`);
    } else {
      console.log(`PASS [Guardrail] Caught ${mode} (unbalanced budget detected)`);
    }
  }

  // 4. Test reverse template leakage (KICD terms inside CDACC CBET)
  const tvetPkg = getPackageById('cdacc-swd-l6')!;
  const tvetBase = buildPlanFromPackage('cdacc-swd-l6');
  const tvetLeaked = injectFailureMode(tvetBase, 'TEMPLATE_LEAKAGE');
  const tvetReport = runAudit(tvetLeaked.plan, tvetPkg);
  assert.equal(tvetReport.byRule.TEMPLATE_LEAKAGE.passed, false, 'Expected CDACC template leakage check to catch KICD Sub-Strand/KPSEA terms');
  console.log('PASS [Guardrail] Caught reverse KICD→CDACC Template Leakage');

  console.log('\nALL ENGINE VERIFICATIONS PASSED.');
}

run();
