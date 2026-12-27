import { ALL_CURRICULUM_PACKAGES } from '../data';
import { DEFAULT_DISRUPTIONS_BY_TRACK, DEFAULT_TENANTS } from '../data/shared';
import type { AISettings, CalendarConfig, PlanDocument } from '../types/domain';
import { generateSchedule } from './scheduler';

export const DEFAULT_AI_SETTINGS: AISettings = {
  provider: 'LOCAL_DETERMINISTIC',
  ollamaEndpoint: 'http://localhost:11434',
  ollamaModel: 'llama3.2:3b',
  cloudEndpoint: 'https://api.openai.com/v1',
  cloudModel: 'gpt-4o-mini',
  cloudApiKey: '',
  localizationRegion: 'Nairobi / Central',
  includeSNE: true,
  sneFocus: ['VISUAL', 'HEARING', 'NEURODIVERGENT'],
};

export function buildPlanFromPackage(
  packageId: string,
  tenantId?: string,
  aiSettings: AISettings = DEFAULT_AI_SETTINGS,
  overrides?: Partial<CalendarConfig>,
): PlanDocument {
  const pkg = ALL_CURRICULUM_PACKAGES.find((p) => p.id === packageId) ?? ALL_CURRICULUM_PACKAGES[0];
  const tenant = DEFAULT_TENANTS.find((t) => t.id === tenantId || t.track === pkg.track) ?? DEFAULT_TENANTS[0];
  const now = new Date().toISOString();

  const calendar: CalendarConfig = {
    termLabel: pkg.defaultTermLabel,
    startDate: '2026-01-12',
    totalWeeks: pkg.track === 'CDACC_CBET' || pkg.track === 'UNIVERSITY_CUE' ? 14 : 13,
    slotsPerWeek: pkg.defaultLessonsPerWeek,
    slotDurationMinutes: pkg.defaultSlotMinutes,
    disruptions: DEFAULT_DISRUPTIONS_BY_TRACK[pkg.track].map((d) => ({ ...d })),
    enableOneToManySplit: true,
    enableNToOneIntegration: true,
    assignedFacilityId: pkg.facilities[0]?.id ?? '',
    instructorName:
      pkg.track === 'KICD_CBC'
        ? 'Mwalimu Grace Wanjiku'
        : pkg.track === 'CDACC_CBET'
          ? 'Eng. David Otieno'
          : pkg.track === 'TTC_DIPLOMA'
            ? 'Dr. Esther Mutua'
            : 'Prof. Samuel Kamau',
    cohortSize: pkg.track === 'UNIVERSITY_CUE' ? 85 : pkg.track === 'CDACC_CBET' ? 28 : 38,
    ...overrides,
  };

  const schedule = generateSchedule(pkg, calendar, aiSettings);

  return {
    id: `plan-${pkg.id}-r1`,
    title: `${pkg.title} — ${calendar.termLabel}`,
    track: pkg.track,
    packageId: pkg.id,
    packageVersion: pkg.version,
    tenantId: tenant.id,
    lifecycleState: 'DRAFT',
    revision: 1,
    calendar,
    schedule,
    approvalHistory: [
      {
        id: `evt-init-${pkg.id}`,
        fromState: 'DRAFT',
        toState: 'DRAFT',
        actorRole: 'EDUCATOR',
        actorName: calendar.instructorName,
        note: `Initialized deterministic schedule from canonical ${pkg.version} graph (${pkg.authority}).`,
        timestamp: now,
      },
    ],
    createdAt: now,
    updatedAt: now,
    pendingSync: true,
  };
}

export function createInitialSeedPlans(): PlanDocument[] {
  return [
    buildPlanFromPackage('kicd-int-sci-g7', 'tenant-kicd'),
    buildPlanFromPackage('cdacc-swd-l6', 'tenant-tvet'),
    buildPlanFromPackage('ttc-dpte-ped-201', 'tenant-ttc'),
    buildPlanFromPackage('cue-csc-3102', 'tenant-cue'),
  ];
}
