export type TrackId = 'KICD_CBC' | 'CDACC_CBET' | 'TTC_DIPLOMA' | 'UNIVERSITY_CUE';

export type LifecycleState = 'DRAFT' | 'IN_REVIEW' | 'APPROVED' | 'ARCHIVED';

export type UserRole =
  | 'EDUCATOR'
  | 'HOD'
  | 'QUALITY_ASSURANCE'
  | 'PRINCIPAL_REGISTRAR';

export type ReviewStatus = 'UNREVIEWED' | 'VERIFIED' | 'FLAGGED';

export type AssessmentModality =
  | 'OBSERVATION_CHECKLIST'
  | 'PRACTICAL_TASK'
  | 'PORTFOLIO_OF_EVIDENCE'
  | 'ORAL_QUESTIONING'
  | 'PROJECT_RUBRIC'
  | 'PEER_SELF_ASSESSMENT'
  | 'CLASSROOM_PRACTICUM'
  | 'WRITTEN_QUIZ'
  | 'WRITTEN_EXAM'
  | 'LAB_REPORT'
  | 'CAPSTONE_DEFENSE'
  | 'SEMINAR_PRESENTATION';

export type BloomDomain =
  | 'REMEMBER'
  | 'UNDERSTAND'
  | 'APPLY'
  | 'ANALYZE'
  | 'EVALUATE'
  | 'CREATE'
  | 'PSYCHOMOTOR';

export type SNEAccommodationType =
  | 'VISUAL'
  | 'HEARING'
  | 'MOTOR'
  | 'NEURODIVERGENT';

export type CoreCompetency =
  | 'Communication & Collaboration'
  | 'Critical Thinking & Problem Solving'
  | 'Creativity & Imagination'
  | 'Citizenship'
  | 'Digital Literacy'
  | 'Learning to Learn'
  | 'Self-Efficacy';

export type CoreValue =
  | 'Integrity'
  | 'Responsibility'
  | 'Respect'
  | 'Unity'
  | 'Peace'
  | 'Patriotism'
  | 'Social Justice'
  | 'Love';

export type PCI =
  | 'Health & Hygiene'
  | 'Safety & Disaster Preparedness'
  | 'Environmental Conservation'
  | 'Financial Literacy'
  | 'Civic & Democratic Engagement'
  | 'Digital Citizenship'
  | 'Gender & Social Inclusion'
  | 'Life Skills & Career Guidance';

export interface GovernanceMetadata {
  track: TrackId;
  label: string;
  shortLabel: string;
  cohortLabel: string;
  authorities: string[];
  planningArtifact: string;
  secondaryArtifacts: string[];
  assessmentParadigm: string;
  knqfRange: string;
  badgeColor: string;
  accentHex: string;
  forbiddenLeakTerms: string[];
  requiredTerminology: string[];
  defaultTermWeeks: number;
  slotUnitLabel: string;
  slotUnitPlural: string;
  unitDurationLabel: string;
}

export interface ProvenanceRecord {
  source_design_version: string;
  source_outcome_id: string;
  source_parent_id: string;
  source_authority: string;
  retrieval_confidence: number;
  human_review_status: ReviewStatus;
  reviewed_by?: string;
  reviewed_at?: string;
  enrichment_provider: 'LOCAL_DETERMINISTIC' | 'OLLAMA_LOCAL' | 'CLOUD_API';
}

export interface CanonicalOutcome {
  id: string;
  track: TrackId;
  /** Group 1: Strand (KICD/TTC) | Unit of Competency (CDACC) | Module/Theme (CUE) */
  groupCode: string;
  groupTitle: string;
  /** Group 2: Sub-Strand (KICD/TTC) | Element (CDACC) | Topic/Week Block (CUE) */
  subGroupCode: string;
  subGroupTitle: string;
  /** Optional unit classification (TVET Core/Common/Basic, University Core/Elective) */
  unitCategory?: 'CORE' | 'COMMON' | 'BASIC' | 'PRACTICUM' | 'ELECTIVE';
  /** Official verbatim outcome statement (SLO / PC / CLO) */
  verbatimStatement: string;
  primaryVerb: string;
  bloomDomain: BloomDomain;
  isPractical: boolean;
  /** How many slots (lessons / sessions / contact blocks) this outcome requires (1:N cardinality) */
  requiredSlots: number;
  /** Default slot length in minutes (Basic Ed/TTC) or hours (TVET/CUE) */
  defaultDurationMinutes: number;
  /** Recommended assessment modalities aligned to the verb */
  recommendedAssessments: AssessmentModality[];
  /** Suggested default learning/training resources */
  defaultResources: string[];
  /** Default realia / localized Kenyan context cue */
  localizedCue: string;
  /** Suggested inquiry question or essential prompt */
  defaultInquiryQuestion: string;
  /** Suggested activities / learning experiences */
  defaultActivities: string;
  /** TVET-specific range variables and evidence requirements */
  rangeVariables?: string[];
  evidenceRequirements?: string[];
  requiresWorkshopOrLab?: boolean;
  requiredEquipment?: string[];
  consumables?: string[];
  /** University-specific mapped Programme Learning Outcome */
  mappedPloCode?: string;
  mappedPloStatement?: string;
  deliveryMode?: 'LECTURE' | 'TUTORIAL' | 'LAB' | 'PRACTICUM' | 'SEMINAR' | 'CAPSTONE';
  /** Cross-cutting CBC/CBE metadata */
  coreCompetencies: CoreCompetency[];
  coreValues: CoreValue[];
  pcis: PCI[];
  /** Optional N:1 cross-cutting integration project tag */
  integrationGroupId?: string;
  sneNotes: Record<SNEAccommodationType, string>;
}

export interface CurriculumPackage {
  id: string;
  track: TrackId;
  version: string;
  effectiveYear: number;
  authority: string;
  /** Basic Ed: Grade 7 | TVET: KNQF Level 6 | TTC: DPTE Year 2 | CUE: Year 3 Sem 1 */
  cohort: string;
  pathway?: 'STEM' | 'Social Sciences' | 'Arts & Sports' | 'General' | 'Technical' | 'Pedagogical';
  knqfLevel: number;
  knqfArticulationNote: string;
  code: string;
  title: string;
  subtitle: string;
  defaultTermLabel: string;
  defaultLessonsPerWeek: number;
  defaultSlotMinutes: number;
  creditHours?: number;
  contactHours?: number;
  prerequisites?: string[];
  /** University Programme Learning Outcomes */
  programmeOutcomes?: { code: string; statement: string }[];
  /** Available facilities / labs for resource-constrained scheduling */
  facilities: FacilityResource[];
  /** Cross-cutting project tags for N:1 integration */
  integrationProjects: { id: string; title: string; pci: PCI; spanNote: string }[];
  outcomes: CanonicalOutcome[];
}

export interface FacilityResource {
  id: string;
  name: string;
  type: 'CLASSROOM' | 'SCIENCE_LAB' | 'COMPUTER_LAB' | 'WORKSHOP' | 'PRACTICUM_SCHOOL' | 'LECTURE_HALL';
  capacity: number;
  equipment: string[];
  consumablesAvailable: string[];
  maintenanceWeeks: number[];
}

export interface CalendarDisruption {
  id: string;
  week: number;
  dayOrSlot: string;
  slotsLost: number;
  kind: 'PUBLIC_HOLIDAY' | 'HALF_TERM' | 'CAT_EXAM' | 'PRACTICUM' | 'MAINTENANCE' | 'CUSTOM';
  label: string;
  dateHint?: string;
}

export interface CalendarConfig {
  termLabel: string;
  startDate: string;
  totalWeeks: number;
  slotsPerWeek: number;
  slotDurationMinutes: number;
  disruptions: CalendarDisruption[];
  enableOneToManySplit: boolean;
  enableNToOneIntegration: boolean;
  assignedFacilityId: string;
  instructorName: string;
  cohortSize: number;
}

export interface ScheduledRow {
  rowId: string;
  week: number;
  slotIndex: number;
  slotLabel: string;
  durationMinutes: number;
  isCarryOver: boolean;
  splitPart?: { index: number; total: number };
  integrationProject?: { id: string; title: string; pci: PCI };
  facilityName?: string;
  resourceWarning?: string;
  /** Canonical immutable outcome fields (Locked Deterministic Layer) */
  outcomeId: string;
  groupCode: string;
  groupTitle: string;
  subGroupCode: string;
  subGroupTitle: string;
  unitCategory?: CanonicalOutcome['unitCategory'];
  verbatimOutcome: string;
  /** Editable copy for QA / drift testing; normally mirrors verbatimOutcome */
  displayedOutcomeText: string;
  primaryVerb: string;
  bloomDomain: BloomDomain;
  isPractical: boolean;
  /** Editable AI-enriched / educator-customized fields */
  keyInquiryQuestion: string;
  learningExperiences: string;
  localizedRealia: string;
  learningResources: string;
  assessmentMethod: AssessmentModality;
  assessmentInstrument: string;
  coreCompetencies: CoreCompetency[];
  coreValues: CoreValue[];
  pcis: PCI[];
  sneAdaptation: string;
  sneTypes: SNEAccommodationType[];
  reflectionPrompt: string;
  /** TVET-only fields (never exported in KICD_CBC) */
  rangeVariables?: string[];
  evidenceRequirements?: string[];
  equipmentNeeded?: string[];
  consumablesNeeded?: string[];
  labOrWorkshopFlag?: boolean;
  /** University-only fields */
  mappedPloCode?: string;
  deliveryMode?: CanonicalOutcome['deliveryMode'];
  /** Provenance & QA verification */
  provenance: ProvenanceRecord;
}

export interface DeferredOutcome {
  outcomeId: string;
  groupCode: string;
  groupTitle: string;
  subGroupCode: string;
  subGroupTitle: string;
  verbatimStatement: string;
  unallocatedSlots: number;
  totalRequiredSlots: number;
  status: 'DEFERRED_NEXT_TERM';
  reason: string;
}

export interface DisruptionMarker {
  week: number;
  label: string;
  kind: CalendarDisruption['kind'];
  slotsLost: number;
  dateHint?: string;
}

export interface ScheduleResult {
  rows: ScheduledRow[];
  deferred: DeferredOutcome[];
  disruptionMarkers: DisruptionMarker[];
  budget: {
    grossSlots: number;
    lostToDisruptions: number;
    netAvailableSlots: number;
    totalRequiredSlots: number;
    scheduledSlots: number;
    deferredSlots: number;
    utilizationPct: number;
    uniqueOutcomesTotal: number;
    uniqueOutcomesScheduled: number;
    uniqueOutcomesDeferred: number;
    accountingBalanced: boolean;
  };
  resourceIssues: string[];
  generatedAt: string;
}

export type AuditRuleId =
  | 'OUTCOME_DRIFT'
  | 'ASSESSMENT_MISMATCH'
  | 'TEMPLATE_LEAKAGE'
  | 'SILENT_TRUNCATION'
  | 'RESOURCE_CAPACITY'
  | 'PROVENANCE_COVERAGE';

export type AuditSeverity = 'CRITICAL' | 'WARNING' | 'INFO';

export interface AuditFinding {
  id: string;
  ruleId: AuditRuleId;
  severity: AuditSeverity;
  rowId?: string;
  outcomeId?: string;
  title: string;
  detail: string;
  remediationHint: string;
  autoFixable: boolean;
}

export interface AuditReport {
  score: number;
  status: 'PASS' | 'WARN' | 'FAIL';
  findings: AuditFinding[];
  byRule: Record<AuditRuleId, { passed: boolean; count: number; critical: number }>;
  checkedAt: string;
}

export interface TenantBranding {
  id: string;
  track: TrackId;
  institutionName: string;
  departmentName: string;
  registrationCode: string;
  county: string;
  motto: string;
  poBox: string;
  email: string;
  primaryColor: string;
  emblemInitials: string;
  signatories: {
    educatorTitle: string;
    hodTitle: string;
    qaTitle: string;
    principalTitle: string;
  };
}

export interface AISettings {
  provider: 'LOCAL_DETERMINISTIC' | 'OLLAMA_LOCAL' | 'CLOUD_API';
  ollamaEndpoint: string;
  ollamaModel: string;
  cloudEndpoint: string;
  cloudModel: string;
  cloudApiKey: string;
  localizationRegion: 'Nairobi / Central' | 'Rift Valley' | 'Coast' | 'Lake Victoria / Nyanza' | 'Western' | 'Eastern / ASAL';
  includeSNE: boolean;
  sneFocus: SNEAccommodationType[];
}

export interface ApprovalEvent {
  id: string;
  fromState: LifecycleState;
  toState: LifecycleState;
  actorRole: UserRole;
  actorName: string;
  note: string;
  timestamp: string;
  contentHash?: string;
}

export interface PlanDocument {
  id: string;
  title: string;
  track: TrackId;
  packageId: string;
  packageVersion: string;
  tenantId: string;
  lifecycleState: LifecycleState;
  revision: number;
  calendar: CalendarConfig;
  schedule: ScheduleResult;
  approvalHistory: ApprovalEvent[];
  updatedAt: string;
  createdAt: string;
  immutableHash?: string;
  syncedAt?: string;
  pendingSync: boolean;
}

export interface SyncQueueItem {
  id: string;
  planId: string;
  action: 'UPSERT_DRAFT' | 'SUBMIT_REVIEW' | 'APPROVE' | 'ARCHIVE';
  summary: string;
  queuedAt: string;
  status: 'QUEUED' | 'SYNCED';
}

export type ActiveView =
  | 'overview'
  | 'graph'
  | 'scheduler'
  | 'editor'
  | 'qa'
  | 'export'
  | 'settings';
