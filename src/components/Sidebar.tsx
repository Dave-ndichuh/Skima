import {
  BookOpen,
  CalendarDays,
  FileDown,
  GitBranch,
  LayoutDashboard,
  Settings2,
  ShieldCheck,
  Table2,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { GOVERNANCE_BY_TRACK } from '../data/shared';
import type { ActiveView, TrackId } from '../types/domain';

interface SidebarProps {
  activeView: ActiveView;
  onSelectView: (view: ActiveView) => void;
  activeTrack: TrackId;
  onSelectTrack: (track: TrackId) => void;
  pendingSyncCount: number;
  auditScore: number;
  auditStatus: 'PASS' | 'WARN' | 'FAIL';
  deferredCount: number;
  isOfflineSimulated: boolean;
}

const NAV_ITEMS: { id: ActiveView; label: string; icon: typeof LayoutDashboard; desc: string }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, desc: 'Governance & plans' },
  { id: 'graph', label: 'Curriculum Graph', icon: GitBranch, desc: 'Versioned hierarchy' },
  { id: 'scheduler', label: 'Calendar & Engine', icon: CalendarDays, desc: 'Budget & overflow' },
  { id: 'editor', label: 'Plan Editor', icon: Table2, desc: 'Tier-adaptive grid' },
  { id: 'qa', label: 'QA & Failure Lab', icon: ShieldCheck, desc: 'Guardrail audits' },
  { id: 'export', label: 'Export & Print', icon: FileDown, desc: '.docx / .xlsx / PDF' },
  { id: 'settings', label: 'Institution & AI', icon: Settings2, desc: 'RBAC, tenant & LLM' },
];

const TRACKS: TrackId[] = ['KICD_CBC', 'CDACC_CBET', 'TTC_DIPLOMA', 'UNIVERSITY_CUE'];

export function Sidebar({
  activeView,
  onSelectView,
  activeTrack,
  onSelectTrack,
  pendingSyncCount,
  auditScore,
  auditStatus,
  deferredCount,
  isOfflineSimulated,
}: SidebarProps) {
  return (
    <aside className="no-print flex w-full shrink-0 flex-col border-b border-slate-200 bg-[#FAF9F5] lg:w-[272px] lg:border-r lg:border-b-0">
      <div className="heritage-bar h-1.5 w-full" />

      {/* Brand */}
      <div className="border-b border-slate-200 px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#14532D] text-white shadow-sm">
            <BookOpen className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-lg font-extrabold tracking-tight text-slate-900">Skima</span>
              <span className="rounded bg-slate-200/80 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-700">
                KE-CBE
              </span>
            </div>
            <p className="text-[11px] font-medium text-slate-500">Multi-Tier Curriculum Studio</p>
          </div>
        </div>
      </div>

      {/* Tier Switcher */}
      <div className="border-b border-slate-200 px-4 py-3.5">
        <p className="mb-2 px-1 text-[10px] font-bold tracking-wider text-slate-500 uppercase">
          Active Regulatory Tier
        </p>
        <div className="grid grid-cols-2 gap-1.5 lg:grid-cols-1">
          {TRACKS.map((track) => {
            const gov = GOVERNANCE_BY_TRACK[track];
            const active = activeTrack === track;
            return (
              <button
                key={track}
                type="button"
                onClick={() => onSelectTrack(track)}
                className={`group flex w-full items-center justify-between rounded-lg border px-2.5 py-2 text-left transition ${
                  active
                    ? 'border-slate-900 bg-white shadow-xs'
                    : 'border-transparent bg-transparent hover:border-slate-200 hover:bg-white/70'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: gov.accentHex }}
                    />
                    <span className={`truncate text-xs font-semibold ${active ? 'text-slate-900' : 'text-slate-700'}`}>
                      {gov.shortLabel}
                    </span>
                  </div>
                  <p className="truncate pl-4 text-[10px] text-slate-500">{gov.authorities.slice(0, 2).join(' · ')}</p>
                </div>
                {active && (
                  <span className="font-mono text-[9px] font-bold text-slate-400">ON</span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex flex-1 flex-wrap gap-1 px-3 py-3 lg:flex-col lg:flex-nowrap">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectView(item.id)}
              className={`flex shrink-0 items-center justify-between rounded-lg px-3 py-2.5 text-left transition ${
                active
                  ? 'bg-[#182026] text-white shadow-sm'
                  : 'text-slate-700 hover:bg-slate-200/60'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-emerald-300' : 'text-slate-500'}`} />
                <div>
                  <div className="text-[13px] font-semibold leading-tight">{item.label}</div>
                  <div className={`hidden text-[10px] lg:block ${active ? 'text-slate-300' : 'text-slate-500'}`}>
                    {item.desc}
                  </div>
                </div>
              </div>
              {item.id === 'qa' && (
                <span
                  className={`ml-2 rounded-full px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums ${
                    auditStatus === 'PASS'
                      ? active
                        ? 'bg-emerald-500/20 text-emerald-200'
                        : 'bg-emerald-100 text-emerald-800'
                      : auditStatus === 'WARN'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-rose-100 text-rose-800'
                  }`}
                >
                  {auditScore}
                </span>
              )}
              {item.id === 'scheduler' && deferredCount > 0 && (
                <span className="ml-2 rounded-full bg-amber-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-900">
                  +{deferredCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Local-first sync status footer */}
      <div className="hidden border-t border-slate-200 bg-white/70 px-4 py-3 lg:block">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
            {isOfflineSimulated ? (
              <WifiOff className="h-3.5 w-3.5 text-amber-600" />
            ) : (
              <Wifi className="h-3.5 w-3.5 text-emerald-700" />
            )}
            <span>{isOfflineSimulated ? 'Offline Mode (Local)' : 'IndexedDB Ready'}</span>
          </div>
          <span className="rounded-full bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-600">
            {pendingSyncCount} queued
          </span>
        </div>
        <p className="mt-1 text-[10px] text-slate-500">
          Sovereign local drafting · Zero required cloud API fees
        </p>
      </div>
    </aside>
  );
}
