import { GOVERNANCE_BY_TRACK, ROLE_META } from '../data/shared';
import type { LifecycleState, TrackId, UserRole } from '../types/domain';

export function LifecycleBadge({ state, revision }: { state: LifecycleState; revision?: number }) {
  const styles: Record<LifecycleState, string> = {
    DRAFT: 'bg-slate-100 text-slate-700 border-slate-300',
    IN_REVIEW: 'bg-amber-50 text-amber-800 border-amber-300',
    APPROVED: 'bg-emerald-50 text-emerald-800 border-emerald-300',
    ARCHIVED: 'bg-indigo-50 text-indigo-800 border-indigo-300',
  };
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide ${styles[state]}`}>
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          state === 'APPROVED'
            ? 'bg-emerald-600'
            : state === 'IN_REVIEW'
              ? 'bg-amber-500'
              : state === 'ARCHIVED'
                ? 'bg-indigo-600'
                : 'bg-slate-500'
        }`}
      />
      {state.replace('_', ' ')}
      {revision !== undefined ? ` · r${revision}` : ''}
    </span>
  );
}

export function TrackBadge({ track }: { track: TrackId }) {
  const gov = GOVERNANCE_BY_TRACK[track];
  return (
    <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold ${gov.badgeColor}`}>
      {gov.shortLabel}
    </span>
  );
}

export function RoleBadge({ role }: { role: UserRole }) {
  const meta = ROLE_META[role];
  return (
    <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium ${meta.badge}`}>
      {meta.label}
    </span>
  );
}

export function AuditStatusPill({ score, status }: { score: number; status: 'PASS' | 'WARN' | 'FAIL' }) {
  const cls =
    status === 'PASS'
      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
      : status === 'WARN'
        ? 'bg-amber-50 text-amber-800 border-amber-200'
        : 'bg-rose-50 text-rose-800 border-rose-200';
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tabular-nums ${cls}`}>
      <span>{score}/100</span>
      <span className="opacity-70">{status}</span>
    </span>
  );
}
