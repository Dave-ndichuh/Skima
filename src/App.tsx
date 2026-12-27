import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { EditorView } from './components/EditorView';
import { ExportView } from './components/ExportView';
import { GraphView } from './components/GraphView';
import { OverviewView } from './components/OverviewView';
import { QAView } from './components/QAView';
import { SchedulerView } from './components/SchedulerView';
import { SettingsView } from './components/SettingsView';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { ALL_CURRICULUM_PACKAGES, getPackageById } from './data';
import { DEFAULT_TENANTS, ROLE_META } from './data/shared';
import { autoRemediatePlan, injectFailureMode, runAudit } from './engine/audit';
import { generateSchedule } from './engine/scheduler';
import { buildPlanFromPackage, createInitialSeedPlans, DEFAULT_AI_SETTINGS } from './engine/seedPlans';
import {
  computeImmutableHash,
  enqueueSyncItem,
  loadAISettings,
  loadPlans,
  loadSyncQueue,
  loadTenants,
  markAllSynced,
  saveAISettings,
  savePlan,
  saveTenant,
} from './storage/db';
import type {
  ActiveView,
  AISettings,
  CalendarConfig,
  LifecycleState,
  PlanDocument,
  ScheduledRow,
  SyncQueueItem,
  TenantBranding,
  TrackId,
  UserRole,
} from './types/domain';

export function App() {
  const [plans, setPlans] = useState<PlanDocument[]>(() => createInitialSeedPlans());
  const [tenants, setTenants] = useState<TenantBranding[]>(() => DEFAULT_TENANTS);
  const [aiSettings, setAISettings] = useState<AISettings>(() => DEFAULT_AI_SETTINGS);
  const [syncQueue, setSyncQueue] = useState<SyncQueueItem[]>([]);
  const [activePlanId, setActivePlanId] = useState<string>('plan-kicd-int-sci-g7-r1');
  const [activeView, setActiveView] = useState<ActiveView>('overview');
  const [role, setRole] = useState<UserRole>('EDUCATOR');
  const [isOfflineSimulated, setIsOfflineSimulated] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const notify = (message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 4200);
  };

  // Hydrate offline-first state from IndexedDB on load
  useEffect(() => {
    let mounted = true;
    async function hydrate() {
      const [storedPlans, storedTenants, storedAI, storedQueue] = await Promise.all([
        loadPlans(),
        loadTenants(),
        loadAISettings(),
        loadSyncQueue(),
      ]);
      if (!mounted) return;
      if (storedPlans.length > 0) {
        setPlans(storedPlans);
        setActivePlanId((curr) =>
          storedPlans.some((p) => p.id === curr) ? curr : storedPlans[0].id,
        );
      } else {
        const seeds = createInitialSeedPlans();
        for (const s of seeds) await savePlan(s);
      }
      if (storedTenants.length > 0) {
        setTenants(storedTenants);
      } else {
        for (const t of DEFAULT_TENANTS) await saveTenant(t);
      }
      if (storedAI) setAISettings(storedAI);
      if (storedQueue.length > 0) setSyncQueue(storedQueue);
      setHydrated(true);
    }
    void hydrate();
    return () => {
      mounted = false;
    };
  }, []);

  const activePlan = useMemo(
    () => plans.find((p) => p.id === activePlanId) ?? plans[0],
    [plans, activePlanId],
  );

  const activePkg = useMemo(
    () => getPackageById(activePlan.packageId) ?? ALL_CURRICULUM_PACKAGES[0],
    [activePlan.packageId],
  );

  const activeTenant = useMemo(
    () =>
      tenants.find((t) => t.id === activePlan.tenantId) ??
      tenants.find((t) => t.track === activePlan.track) ??
      DEFAULT_TENANTS[0],
    [tenants, activePlan.tenantId, activePlan.track],
  );

  const audit = useMemo(() => runAudit(activePlan, activePkg), [activePlan, activePkg]);
  const isLocked =
    activePlan.lifecycleState === 'APPROVED' || activePlan.lifecycleState === 'ARCHIVED';
  const pendingSyncCount = syncQueue.filter((q) => q.status === 'QUEUED').length;

  const persistPlanUpdate = (nextPlan: PlanDocument, queueSummary?: string, queueAction: SyncQueueItem['action'] = 'UPSERT_DRAFT') => {
    setPlans((prev) => prev.map((p) => (p.id === nextPlan.id ? nextPlan : p)));
    if (hydrated) {
      void savePlan(nextPlan);
      if (queueSummary) {
        const item: SyncQueueItem = {
          id: `sync-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
          planId: nextPlan.id,
          action: queueAction,
          summary: queueSummary,
          queuedAt: new Date().toISOString(),
          status: 'QUEUED',
        };
        setSyncQueue((prev) => [item, ...prev].slice(0, 40));
        void enqueueSyncItem(item);
      }
    }
  };

  const handleSelectTrack = (track: TrackId) => {
    const match = plans.find((p) => p.track === track);
    if (match) {
      setActivePlanId(match.id);
      notify(`Switched tier schema to ${track.replace('_', ' ')} — template isolation enforced.`);
    } else {
      const pkg = ALL_CURRICULUM_PACKAGES.find((p) => p.track === track);
      if (pkg) handleCreateFromPackage(pkg.id);
    }
  };

  const handleCreateFromPackage = (packageId: string) => {
    const fresh = buildPlanFromPackage(packageId, undefined, aiSettings);
    const uniqueId = `plan-${packageId}-r${plans.length + 1}-${Date.now().toString(36).slice(-3)}`;
    const nextPlan: PlanDocument = { ...fresh, id: uniqueId };
    setPlans((prev) => [nextPlan, ...prev]);
    setActivePlanId(nextPlan.id);
    setActiveView('editor');
    void savePlan(nextPlan);
    notify(`Created new ${nextPlan.track} draft: ${nextPlan.title}`);
  };

  const handleUpdateCalendar = (nextCalendar: CalendarConfig) => {
    if (isLocked) return;
    const schedule = generateSchedule(activePkg, nextCalendar, aiSettings);
    const nextPlan: PlanDocument = {
      ...activePlan,
      title: `${activePkg.title} — ${nextCalendar.termLabel}`,
      calendar: nextCalendar,
      schedule,
      updatedAt: new Date().toISOString(),
      pendingSync: true,
    };
    persistPlanUpdate(nextPlan, `Updated calendar (${nextCalendar.totalWeeks} wks · ${schedule.deferred.length} deferred)`);
  };

  const handleUpdateRow = (rowId: string, patch: Partial<ScheduledRow>) => {
    if (isLocked) return;
    const nextRows = activePlan.schedule.rows.map((r) =>
      r.rowId === rowId ? { ...r, ...patch } : r,
    );
    const nextPlan: PlanDocument = {
      ...activePlan,
      schedule: { ...activePlan.schedule, rows: nextRows },
      updatedAt: new Date().toISOString(),
      pendingSync: true,
    };
    persistPlanUpdate(nextPlan);
  };

  const handleInjectFailure = (
    mode: 'OUTCOME_DRIFT' | 'ASSESSMENT_MISMATCH' | 'TEMPLATE_LEAKAGE' | 'SILENT_TRUNCATION',
  ) => {
    if (isLocked) return;
    const { plan: broken, message } = injectFailureMode(activePlan, mode);
    persistPlanUpdate(broken, `QA test injected: ${mode}`);
    notify(message);
  };

  const handleAutoRemediate = () => {
    if (isLocked) return;
    const fixed = autoRemediatePlan(activePlan, activePkg);
    persistPlanUpdate(fixed, 'Auto-remediated QA guardrail findings');
    notify('Deterministic guardrails restored canonical outcomes, assessments, and tier isolation.');
  };

  const handleRescheduleClean = () => {
    if (isLocked) return;
    const schedule = generateSchedule(activePkg, activePlan.calendar, aiSettings);
    const nextPlan: PlanDocument = {
      ...activePlan,
      schedule,
      updatedAt: new Date().toISOString(),
      pendingSync: true,
    };
    persistPlanUpdate(nextPlan, 'Re-ran deterministic scheduler to rebalance overflow ledger');
    notify('Re-computed schedule cleanly. Silent truncation resolved.');
  };

  const handleTransitionState = async (toState: LifecycleState) => {
    const actor = ROLE_META[role].label;
    if (toState === 'APPROVED' && audit.byRule.TEMPLATE_LEAKAGE.critical > 0) {
      notify('Cannot approve: Template Leakage critical finding must be fixed first.');
      return;
    }

    const hash =
      toState === 'APPROVED' || toState === 'ARCHIVED'
        ? await computeImmutableHash(JSON.stringify({ id: activePlan.id, rows: activePlan.schedule.rows, deferred: activePlan.schedule.deferred }))
        : undefined;

    const event = {
      id: `evt-${Date.now()}`,
      fromState: activePlan.lifecycleState,
      toState,
      actorRole: role,
      actorName: actor,
      note:
        toState === 'IN_REVIEW'
          ? 'Submitted draft for HOD / Quality Assurance compliance review.'
          : toState === 'APPROVED'
            ? `Approved (${audit.score}/100 QA score). Document locked as read-only snapshot.`
            : toState === 'ARCHIVED'
              ? 'Archived as immutable inspection record.'
              : 'Returned to DRAFT for educator revision.',
      timestamp: new Date().toISOString(),
      contentHash: hash,
    };

    const nextPlan: PlanDocument = {
      ...activePlan,
      lifecycleState: toState,
      revision: toState === 'DRAFT' ? activePlan.revision + 1 : activePlan.revision,
      immutableHash: hash ?? activePlan.immutableHash,
      approvalHistory: [event, ...activePlan.approvalHistory],
      updatedAt: new Date().toISOString(),
      pendingSync: true,
    };

    const actionMap: Record<LifecycleState, SyncQueueItem['action']> = {
      DRAFT: 'UPSERT_DRAFT',
      IN_REVIEW: 'SUBMIT_REVIEW',
      APPROVED: 'APPROVE',
      ARCHIVED: 'ARCHIVE',
    };
    persistPlanUpdate(nextPlan, `${activePkg.code}: ${activePlan.lifecycleState} → ${toState}`, actionMap[toState]);
    notify(`Workflow transitioned to ${toState}${hash ? ` (Hash #${hash.slice(0, 8)})` : ''}.`);
  };

  const handleUpdateTenant = (next: TenantBranding) => {
    setTenants((prev) => prev.map((t) => (t.id === next.id ? next : t)));
    void saveTenant(next);
  };

  const handleUpdateAI = (next: AISettings) => {
    setAISettings(next);
    void saveAISettings(next);
  };

  const handleSyncNow = async () => {
    if (isOfflineSimulated) return;
    const synced = await markAllSynced(syncQueue);
    setSyncQueue(synced);
    notify('Queued IndexedDB changes marked as synced.');
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F6F5F1] text-[#182026] lg:flex-row">
      <Sidebar
        activeView={activeView}
        onSelectView={setActiveView}
        activeTrack={activePlan.track}
        onSelectTrack={handleSelectTrack}
        pendingSyncCount={pendingSyncCount}
        auditScore={audit.score}
        auditStatus={audit.status}
        deferredCount={activePlan.schedule.budget.deferredSlots}
        isOfflineSimulated={isOfflineSimulated}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          plan={activePlan}
          pkg={activePkg}
          tenant={activeTenant}
          role={role}
          onChangeRole={setRole}
          audit={audit}
          onSelectView={setActiveView}
          onTransitionState={(to) => void handleTransitionState(to)}
          onSyncNow={() => void handleSyncNow()}
          pendingSyncCount={pendingSyncCount}
          isOfflineSimulated={isOfflineSimulated}
        />

        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 sm:p-6">
          {activeView === 'overview' && (
            <OverviewView
              plans={plans}
              activePlan={activePlan}
              activeTrack={activePlan.track}
              audit={audit}
              tenant={activeTenant}
              onOpenPlan={(id) => {
                setActivePlanId(id);
                setActiveView('editor');
              }}
              onCreateFromPackage={handleCreateFromPackage}
              onSelectView={setActiveView}
            />
          )}

          {activeView === 'graph' && <GraphView pkg={activePkg} />}

          {activeView === 'scheduler' && (
            <SchedulerView
              plan={activePlan}
              pkg={activePkg}
              isLocked={isLocked}
              onUpdateCalendar={handleUpdateCalendar}
            />
          )}

          {activeView === 'editor' && (
            <EditorView
              plan={activePlan}
              pkg={activePkg}
              audit={audit}
              aiSettings={aiSettings}
              isLocked={isLocked}
              onUpdateRow={handleUpdateRow}
              onNotify={notify}
            />
          )}

          {activeView === 'qa' && (
            <QAView
              plan={activePlan}
              audit={audit}
              isLocked={isLocked}
              onInjectFailure={handleInjectFailure}
              onAutoRemediate={handleAutoRemediate}
              onRescheduleClean={handleRescheduleClean}
            />
          )}

          {activeView === 'export' && (
            <ExportView
              plan={activePlan}
              pkg={activePkg}
              tenant={activeTenant}
              audit={audit}
              onNotify={notify}
            />
          )}

          {activeView === 'settings' && (
            <SettingsView
              tenant={activeTenant}
              onUpdateTenant={handleUpdateTenant}
              aiSettings={aiSettings}
              onUpdateAI={handleUpdateAI}
              role={role}
              onChangeRole={setRole}
              plan={activePlan}
              syncQueue={syncQueue}
              onSyncNow={() => void handleSyncNow()}
              isOfflineSimulated={isOfflineSimulated}
              onToggleOffline={() => setIsOfflineSimulated((v) => !v)}
            />
          )}
        </main>
      </div>

      {/* Toast feedback */}
      {toast && (
        <div
          role="status"
          className="no-print fixed right-5 bottom-5 z-50 flex max-w-md items-center gap-2.5 rounded-xl border border-slate-700 bg-[#182026] px-4 py-3 text-xs font-medium text-white shadow-lg"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}

export default App;
