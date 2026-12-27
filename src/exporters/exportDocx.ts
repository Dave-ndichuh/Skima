import {
  AlignmentType,
  BorderStyle,
  Document,
  HeadingLevel,
  Packer,
  PageOrientation,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import { GOVERNANCE_BY_TRACK } from '../data/shared';
import { runAudit } from '../engine/audit';
import type { CurriculumPackage, PlanDocument, TenantBranding } from '../types/domain';
import { getTierColumnHeaders, getTierRowCells } from './exportExcel';

export async function exportPlanToDocx(
  plan: PlanDocument,
  pkg: CurriculumPackage,
  tenant: TenantBranding,
): Promise<{ ok: boolean; filename?: string; blockedReason?: string }> {
  const audit = runAudit(plan, pkg);
  if (audit.byRule.TEMPLATE_LEAKAGE.critical > 0) {
    return {
      ok: false,
      blockedReason: `Template Leakage Guard blocked .docx export: ${audit.byRule.TEMPLATE_LEAKAGE.critical} cross-tier contamination issue(s) detected.`,
    };
  }

  const gov = GOVERNANCE_BY_TRACK[plan.track];
  const headers = getTierColumnHeaders(plan.track);
  const thinBorder = { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' };
  const borders = { top: thinBorder, bottom: thinBorder, left: thinBorder, right: thinBorder };

  const tableRows: TableRow[] = [
    new TableRow({
      tableHeader: true,
      children: headers.map(
        (h) =>
          new TableCell({
            shading: { type: ShadingType.CLEAR, fill: gov.accentHex.replace('#', '') },
            borders,
            children: [
              new Paragraph({
                children: [new TextRun({ text: h, bold: true, color: 'FFFFFF', size: 14 })],
              }),
            ],
          }),
      ),
    }),
    ...plan.schedule.rows.map(
      (_, idx) =>
        new TableRow({
          children: getTierRowCells(plan, idx).map(
            (val) =>
              new TableCell({
                shading: idx % 2 === 1 ? { type: ShadingType.CLEAR, fill: 'F8FAFC' } : undefined,
                borders,
                children: [
                  new Paragraph({
                    children: [new TextRun({ text: val, size: 13, color: '1E293B' })],
                  }),
                ],
              }),
          ),
        }),
    ),
  ];

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: {
              orientation: PageOrientation.LANDSCAPE,
            },
            margin: { top: 500, right: 450, bottom: 500, left: 450 },
          },
        },
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({
                text: tenant.institutionName.toUpperCase(),
                bold: true,
                size: 28,
                color: tenant.primaryColor.replace('#', ''),
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({
                text: `${tenant.departmentName}  ·  ${tenant.registrationCode}  ·  ${tenant.county}`,
                size: 16,
                color: '475569',
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 160 },
            children: [
              new TextRun({
                text: `"${tenant.motto}"  |  ${tenant.poBox}  |  ${tenant.email}`,
                italics: true,
                size: 15,
                color: '64748B',
              }),
            ],
          }),
          new Paragraph({
            heading: HeadingLevel.HEADING_2,
            alignment: AlignmentType.CENTER,
            spacing: { after: 120 },
            children: [
              new TextRun({
                text: `${gov.planningArtifact.toUpperCase()} — ${pkg.title.toUpperCase()}`,
                bold: true,
                size: 22,
                color: '0F172A',
              }),
            ],
          }),
          new Paragraph({
            spacing: { after: 160 },
            children: [
              new TextRun({ text: `Tier: `, bold: true, size: 15 }),
              new TextRun({ text: `${gov.label}   |   `, size: 15 }),
              new TextRun({ text: `Code: `, bold: true, size: 15 }),
              new TextRun({ text: `${pkg.code} (${pkg.version})   |   `, size: 15 }),
              new TextRun({ text: `Term: `, bold: true, size: 15 }),
              new TextRun({ text: `${plan.calendar.termLabel}   |   `, size: 15 }),
              new TextRun({ text: `State: `, bold: true, size: 15 }),
              new TextRun({ text: `${plan.lifecycleState} Rev ${plan.revision}   |   `, size: 15 }),
              new TextRun({ text: `QA Score: `, bold: true, size: 15 }),
              new TextRun({ text: `${audit.score}/100 (${audit.status})`, size: 15 }),
            ],
          }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: tableRows,
          }),
          new Paragraph({ spacing: { before: 260, after: 100 }, children: [new TextRun({ text: 'DEFERRED_NEXT_TERM OVERFLOW SUMMARY', bold: true, size: 18 })] }),
          ...(plan.schedule.deferred.length === 0
            ? [
                new Paragraph({
                  children: [
                    new TextRun({
                      text: `All ${plan.schedule.budget.totalRequiredSlots} required ${gov.slotUnitPlural.toLowerCase()} are allocated within the ${plan.calendar.totalWeeks}-week calendar budget. Zero silent truncation.`,
                      size: 15,
                      color: '14532D',
                    }),
                  ],
                }),
              ]
            : plan.schedule.deferred.map(
                (d) =>
                  new Paragraph({
                    spacing: { after: 60 },
                    children: [
                      new TextRun({ text: `[${d.status}] ${d.outcomeId} (${d.subGroupCode}): `, bold: true, size: 14, color: 'B45309' }),
                      new TextRun({ text: `${d.unallocatedSlots}/${d.totalRequiredSlots} unallocated — ${d.reason}`, size: 14 }),
                    ],
                  }),
              )),
          new Paragraph({ spacing: { before: 320, after: 100 }, children: [new TextRun({ text: 'INSTITUTIONAL SIGN-OFF & VERIFICATION', bold: true, size: 18 })] }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({
                children: [
                  tenant.signatories.educatorTitle,
                  tenant.signatories.hodTitle,
                  tenant.signatories.qaTitle,
                  tenant.signatories.principalTitle,
                ].map(
                  (role) =>
                    new TableCell({
                      borders,
                      children: [
                        new Paragraph({ children: [new TextRun({ text: role, bold: true, size: 14 })] }),
                        new Paragraph({ spacing: { before: 240 }, children: [new TextRun({ text: 'Signature: ___________________', size: 13 })] }),
                        new Paragraph({ children: [new TextRun({ text: 'Date: _______________________', size: 13 })] }),
                      ],
                    }),
                ),
              }),
            ],
          }),
          new Paragraph({
            spacing: { before: 160 },
            children: [
              new TextRun({
                text: `Generated by Skima Kenya Multi-Tier Curriculum Studio · Authorities: ${gov.authorities.join(', ')} · Snapshot Hash: ${plan.immutableHash ?? 'DRAFT'}`,
                size: 12,
                color: '64748B',
              }),
            ],
          }),
        ],
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const safeSlug = `${plan.track}_${pkg.code.replace(/[^a-zA-Z0-9]+/g, '_')}_${plan.calendar.termLabel.replace(/[^a-zA-Z0-9]+/g, '_')}`;
  const filename = `${safeSlug}.docx`;

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  return { ok: true, filename };
}

export function exportPlanToJsonSnapshot(plan: PlanDocument, pkg: CurriculumPackage, tenant: TenantBranding): string {
  const payload = {
    schemaVersion: 'skima-snapshot/1.0',
    exportedAt: new Date().toISOString(),
    tenant,
    packageMeta: {
      id: pkg.id,
      code: pkg.code,
      version: pkg.version,
      authority: pkg.authority,
      knqfLevel: pkg.knqfLevel,
    },
    plan,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const filename = `${plan.track}_${pkg.code.replace(/[^a-zA-Z0-9]+/g, '_')}_rev${plan.revision}.json`;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  return filename;
}
