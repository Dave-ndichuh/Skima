import { ArrowRight, CheckCircle2, CloudUpload, Lock, RotateCcw } from 'lucide-react';
import { GOVERNANCE_BY_TRACK, ROLE_META } from '../data/shared';
import type {
  ActiveView,
  AuditReport,
  CurriculumPackage,
  LifecycleState,
  PlanDocument,
  TenantBranding,
  UserRole,
} from '../types/domain';
import { AuditStatusPill, LifecycleBadge } from './Badges';

interface TopBarProps {
  plan: PlanDocument;
  pkg: CurriculumPackage;
  tenant: TenantBranding;
  role: UserRole;
  onChangeRole: (role: UserRole) => void;
  audit: AuditReport;
  onSelectView: (view: ActiveView) => void;
  onTransitionState: (to: LifecycleState) => void;
  onSyncNow: () => void;
  pendingSyncCount: number;
  isOfflineSimulated: boolean;
}

export function TopBar({
  plan,
  pkg,
  tenant,
  role,
  onChangeRole,
  audit,
  onSelectView,
  onTransitionState,
  onSyncNow,
  pendingSyncCount,
  isOfflineSimulated,
}: TopBarProps) {
  const gov = GOVERNANCE_BY_TRACK[plan.track];
  const roleMeta = ROLE_META[role];
  const isLocked = plan.lifecycleState === 'APPROVED' || plan.lifecycleState === 'ARCHIVED';

  return (
    <header className="no-print sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="inline-flex h-5 w-5 items-center justify-center rounded text-[10px] font-bold text-white"
              style={{ backgroundColor: gov.accentHex }}
            >
              {tenant.emblemInitials}
            </span>
            <h1 className="truncate text-sm font-bold text-slate-900 sm:text-base">{pkg.title}</h1>
            <LifecycleBadge state={plan.lifecycleState} revision={plan.revision} />
            {isLocked && (
              <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                <Lock className="h-3 w-3" /> Read-Only Snapshot
              </span>
            )}
          </div>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-slate-500">
            <span className="font-mono text-[10px] text-slate-600">{pkg.code} · {pkg.version}</span>
            <span>{tenant.institutionName}</span>
            <span>· {gov.planningArtifact}</span>
            <span>· {plan.calendar.termLabel}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onSelectView('qa')}
            title="View QA Guardrail Report"
            className="transition hover:opacity-85"
          >
            <AuditStatusPill score={audit.score} status={audit.status} />
          </button>

          {/* Role switcher (RBAC simulation) */}
          <label className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px]">
            <span className="font-semibold text-slate-500">Role:</span>
            <select
              value={role}
              onChange={(e) => onChangeRole(e.target.value as UserRole)}
              className="bg-transparent font-semibold text-slate-800 outline-none"
              aria-label="Active RBAC Role"
            >
              <option value="EDUCATOR">Educator / Trainer</option>
              <option value="HOD">HOD / Dept Lead</option>
              <option value="QUALITY_ASSURANCE">Dean / QA Officer</option>
              <option value="PRINCIPAL_REGISTRAR">Principal / Registrar</option>
            </select>
          </label>

          {/* Lifecycle Action Buttons */}
          {plan.lifecycleState === 'DRAFT' && roleMeta.canEditDraft && (
            <button
              type="button"
              onClick={() => onTransitionState('IN_REVIEW')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#14532D] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#0f3f22]"
            >
              Submit for Review <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
          {plan.lifecycleState === 'IN_REVIEW' && roleMeta.canApprove && (
            <>
              <button
                type="button"
                onClick={() => onTransitionState('DRAFT')}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Return
              </button>
              <button
                type="button"
                onClick={() => onTransitionState('APPROVED')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
              >
                <CheckCircle2 className="h-3.5 w-3.5" /> Approve
              </button>
            </>
          )}
          {plan.lifecycleState === 'APPROVED' && roleMeta.canArchive && (
            <button
              type="button"
              onClick={() => onTransitionState('ARCHIVED')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-800"
            >
              <Lock className="h-3.5 w-3.5" /> Archive Snapshot
            </button>
          )}
          {pendingSyncCount > 0 && (
            <button
              type="button"
              onClick={onSyncNow}
              disabled={isOfflineSimulated}
              title={isOfflineSimulated ? 'Switch back online in Settings to flush queue' : 'Sync queued IndexedDB changes'}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              <CloudUpload className="h-3.5 w-3.5 text-emerald-700" />
              Sync ({pendingSyncCount})
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
