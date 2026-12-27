import { useEffect, useState } from 'react';
import { Building2, Cpu, Database, History, Wifi, WifiOff } from 'lucide-react';
import { LOCALIZATION_EXAMPLES, ROLE_META } from '../data/shared';
import { getStorageDiagnostics } from '../storage/db';
import type {
  AISettings,
  PlanDocument,
  SNEAccommodationType,
  SyncQueueItem,
  TenantBranding,
  UserRole,
} from '../types/domain';
import { LifecycleBadge, RoleBadge } from './Badges';

interface SettingsViewProps {
  tenant: TenantBranding;
  onUpdateTenant: (next: TenantBranding) => void;
  aiSettings: AISettings;
  onUpdateAI: (next: AISettings) => void;
  role: UserRole;
  onChangeRole: (role: UserRole) => void;
  plan: PlanDocument;
  syncQueue: SyncQueueItem[];
  onSyncNow: () => void;
  isOfflineSimulated: boolean;
  onToggleOffline: () => void;
}

const SNE_OPTIONS: SNEAccommodationType[] = ['VISUAL', 'HEARING', 'MOTOR', 'NEURODIVERGENT'];

export function SettingsView({
  tenant,
  onUpdateTenant,
  aiSettings,
  onUpdateAI,
  role,
  onChangeRole,
  plan,
  syncQueue,
  onSyncNow,
  isOfflineSimulated,
  onToggleOffline,
}: SettingsViewProps) {
  const [diag, setDiag] = useState({ engine: 'IndexedDB', planCount: 0, tenantCount: 0, approxKb: 0 });

  useEffect(() => {
    void getStorageDiagnostics().then(setDiag);
  }, [plan.updatedAt, syncQueue.length]);

  const toggleSneFocus = (type: SNEAccommodationType) => {
    const exists = aiSettings.sneFocus.includes(type);
    const next = exists ? aiSettings.sneFocus.filter((t) => t !== type) : [...aiSettings.sneFocus, type];
    onUpdateAI({ ...aiSettings, sneFocus: next });
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-5 xl:grid-cols-2">
        {/* Multi-Tenant Branding */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Building2 className="h-4 w-4 text-emerald-700" />
            <div>
              <h3 className="text-sm font-bold text-slate-900">Institution Tenant & Letterhead Branding</h3>
              <p className="text-[11px] text-slate-500">Isolated per regulatory tier — embedded in .docx, .xlsx, and PDF exports.</p>
            </div>
          </div>

          <div className="mt-4 grid gap-3 text-xs sm:grid-cols-2">
            <label className="block sm:col-span-2">
              <span className="font-semibold text-slate-700">Institution Name</span>
              <input
                type="text"
                value={tenant.institutionName}
                onChange={(e) => onUpdateTenant({ ...tenant, institutionName: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5"
              />
            </label>
            <label className="block sm:col-span-2">
              <span className="font-semibold text-slate-700">Department / Faculty / School</span>
              <input
                type="text"
                value={tenant.departmentName}
                onChange={(e) => onUpdateTenant({ ...tenant, departmentName: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5"
              />
            </label>
            <label className="block">
              <span className="font-semibold text-slate-700">Registration / EMIS / TVETA / CUE Code</span>
              <input
                type="text"
                value={tenant.registrationCode}
                onChange={(e) => onUpdateTenant({ ...tenant, registrationCode: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 font-mono"
              />
            </label>
            <label className="block">
              <span className="font-semibold text-slate-700">County</span>
              <input
                type="text"
                value={tenant.county}
                onChange={(e) => onUpdateTenant({ ...tenant, county: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5"
              />
            </label>
            <label className="block sm:col-span-2">
              <span className="font-semibold text-slate-700">Motto</span>
              <input
                type="text"
                value={tenant.motto}
                onChange={(e) => onUpdateTenant({ ...tenant, motto: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5"
              />
            </label>
            <label className="block">
              <span className="font-semibold text-slate-700">Emblem Initials</span>
              <input
                type="text"
                maxLength={3}
                value={tenant.emblemInitials}
                onChange={(e) => onUpdateTenant({ ...tenant, emblemInitials: e.target.value.toUpperCase() })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 font-mono"
              />
            </label>
            <label className="block">
              <span className="font-semibold text-slate-700">Brand Accent Hex</span>
              <div className="mt-1 flex items-center gap-2">
                <input
                  type="color"
                  value={tenant.primaryColor}
                  onChange={(e) => onUpdateTenant({ ...tenant, primaryColor: e.target.value })}
                  className="h-8 w-10 rounded border border-slate-300"
                />
                <input
                  type="text"
                  value={tenant.primaryColor}
                  onChange={(e) => onUpdateTenant({ ...tenant, primaryColor: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono"
                />
              </div>
            </label>
          </div>
        </section>

        {/* Pluggable AI Backend */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Cpu className="h-4 w-4 text-emerald-700" />
            <div>
              <h3 className="text-sm font-bold text-slate-900">Pluggable Sovereign AI Backend</h3>
              <p className="text-[11px] text-slate-500">Bounded strictly to KIQ, localized realia, SNE activities & reflection prompts.</p>
            </div>
          </div>

          <div className="mt-4 space-y-3 text-xs">
            <div className="grid gap-2 sm:grid-cols-3">
              {(
                [
                  ['LOCAL_DETERMINISTIC', 'Deterministic Local', 'Zero fees · 100% offline'],
                  ['OLLAMA_LOCAL', 'Ollama Self-Hosted', 'Local quantized LLM'],
                  ['CLOUD_API', 'Cloud API (BYO Key)', 'Optional cloud endpoint'],
                ] as const
              ).map(([id, label, sub]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => onUpdateAI({ ...aiSettings, provider: id })}
                  className={`rounded-xl border p-2.5 text-left transition ${
                    aiSettings.provider === id
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-white'
                  }`}
                >
                  <div className="font-bold">{label}</div>
                  <div className={`text-[10px] ${aiSettings.provider === id ? 'text-slate-300' : 'text-slate-500'}`}>{sub}</div>
                </button>
              ))}
            </div>

            {aiSettings.provider === 'OLLAMA_LOCAL' && (
              <div className="grid gap-2 sm:grid-cols-2">
                <label className="block">
                  <span className="font-semibold text-slate-700">Ollama Endpoint</span>
                  <input
                    type="text"
                    value={aiSettings.ollamaEndpoint}
                    onChange={(e) => onUpdateAI({ ...aiSettings, ollamaEndpoint: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 font-mono"
                  />
                </label>
                <label className="block">
                  <span className="font-semibold text-slate-700">Model Tag</span>
                  <input
                    type="text"
                    value={aiSettings.ollamaModel}
                    onChange={(e) => onUpdateAI({ ...aiSettings, ollamaModel: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 font-mono"
                  />
                </label>
              </div>
            )}

            {aiSettings.provider === 'CLOUD_API' && (
              <div className="grid gap-2 sm:grid-cols-2">
                <label className="block">
                  <span className="font-semibold text-slate-700">Model</span>
                  <input
                    type="text"
                    value={aiSettings.cloudModel}
                    onChange={(e) => onUpdateAI({ ...aiSettings, cloudModel: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 font-mono"
                  />
                </label>
                <label className="block">
                  <span className="font-semibold text-slate-700">API Key (stored locally)</span>
                  <input
                    type="password"
                    value={aiSettings.cloudApiKey}
                    onChange={(e) => onUpdateAI({ ...aiSettings, cloudApiKey: e.target.value })}
                    placeholder="sk-..."
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 font-mono"
                  />
                </label>
              </div>
            )}

            <label className="block">
              <span className="font-semibold text-slate-700">Kenyan Regional Context / Realia Anchor</span>
              <select
                value={aiSettings.localizationRegion}
                onChange={(e) =>
                  onUpdateAI({
                    ...aiSettings,
                    localizationRegion: e.target.value as AISettings['localizationRegion'],
                  })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5"
              >
                {Object.keys(LOCALIZATION_EXAMPLES).map((reg) => (
                  <option key={reg} value={reg}>{reg}</option>
                ))}
              </select>
            </label>

            <div>
              <span className="font-semibold text-slate-700">SNE / Accessibility Modifiers</span>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {SNE_OPTIONS.map((opt) => {
                  const active = aiSettings.sneFocus.includes(opt);
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => toggleSneFocus(opt)}
                      className={`rounded-full border px-2.5 py-1 font-mono text-[10px] font-bold transition ${
                        active
                          ? 'border-emerald-700 bg-emerald-50 text-emerald-900'
                          : 'border-slate-200 bg-white text-slate-500'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Offline-First Storage & Sync Queue + RBAC Approval History */}
      <div className="grid gap-5 xl:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Database className="h-4 w-4 text-emerald-700" />
              <h3 className="text-sm font-bold text-slate-900">Offline-First Storage & Sync Queue</h3>
            </div>
            <button
              type="button"
              onClick={onToggleOffline}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold ${
                isOfflineSimulated
                  ? 'border-amber-300 bg-amber-50 text-amber-900'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-900'
              }`}
            >
              {isOfflineSimulated ? <WifiOff className="h-3.5 w-3.5" /> : <Wifi className="h-3.5 w-3.5" />}
              {isOfflineSimulated ? 'Offline Simulated' : 'Online Ready'}
            </button>
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-[#FAF9F5] p-3">
              <div className="font-mono text-lg font-bold text-slate-900">{diag.planCount}</div>
              <div className="text-[10px] text-slate-500">Local Plans</div>
            </div>
            <div className="rounded-xl bg-[#FAF9F5] p-3">
              <div className="font-mono text-lg font-bold text-slate-900">{diag.approxKb} KB</div>
              <div className="text-[10px] text-slate-500">IndexedDB Footprint</div>
            </div>
            <div className="rounded-xl bg-[#FAF9F5] p-3">
              <div className="font-mono text-lg font-bold text-slate-900">
                {syncQueue.filter((q) => q.status === 'QUEUED').length}
              </div>
              <div className="text-[10px] text-slate-500">Pending Sync</div>
            </div>
          </div>

          <div className="mt-3 max-h-48 space-y-1.5 overflow-y-auto">
            {syncQueue.length === 0 ? (
              <p className="text-xs text-slate-500">All changes synchronized.</p>
            ) : (
              syncQueue.slice(0, 8).map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50 px-3 py-1.5 text-[11px]">
                  <span className="truncate font-medium text-slate-700">{item.summary}</span>
                  <span className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[9px] font-bold ${item.status === 'QUEUED' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}`}>
                    {item.status}
                  </span>
                </div>
              ))
            )}
          </div>

          {syncQueue.some((q) => q.status === 'QUEUED') && (
            <button
              type="button"
              disabled={isOfflineSimulated}
              onClick={onSyncNow}
              className="mt-3 w-full rounded-lg bg-[#182026] px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              Flush Queued Sync Operations
            </button>
          )}
        </section>

        {/* RBAC & Lifecycle Audit Trail */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <History className="h-4 w-4 text-emerald-700" />
              <h3 className="text-sm font-bold text-slate-900">RBAC Permissions & Approval Trail</h3>
            </div>
            <RoleBadge role={role} />
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5">
            {(Object.keys(ROLE_META) as UserRole[]).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => onChangeRole(r)}
                className={`rounded-lg border px-2.5 py-1 text-[10px] font-semibold ${
                  role === r ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 bg-slate-50 text-slate-700'
                }`}
              >
                {ROLE_META[r].label}
              </button>
            ))}
          </div>

          <div className="mt-3 max-h-56 space-y-2 overflow-y-auto">
            {plan.approvalHistory.map((evt) => (
              <div key={evt.id} className="rounded-xl border border-slate-200 bg-[#FAF9F5] p-3 text-[11px]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <LifecycleBadge state={evt.toState} />
                    <span className="font-semibold text-slate-800">{evt.actorName}</span>
                  </div>
                  <span className="font-mono text-[9px] text-slate-500">
                    {new Date(evt.timestamp).toLocaleString()}
                  </span>
                </div>
                <p className="mt-1 text-slate-600">{evt.note}</p>
                {evt.contentHash && (
                  <p className="mt-1 font-mono text-[9px] font-semibold text-indigo-700">
                    SHA-256 Snapshot: #{evt.contentHash}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
