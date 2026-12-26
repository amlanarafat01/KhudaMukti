'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, ClipboardList, RefreshCw, Search } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { useToast } from '@/components/ToastProvider';
import { AuthGate } from '@/components/AuthGate';
import { AuditActionBadge } from '@/components/StatusBadge';
import { RingGauge, type RingTone } from '@/components/RingGauge';
import { Pagination } from '@/components/Pagination';
import { EmptyState } from '@/components/EmptyState';
import { cn, formatDateTime, prettyJson, summarizeDiffKeys } from '@/lib/utils';
import type { AuditLog } from '@/types';

const ACTION_TABS = [
  { key: 'ALL', label: 'All' },
  { key: 'CREATE', label: 'Create' },
  { key: 'UPDATE', label: 'Update' },
  { key: 'DELETE', label: 'Delete' },
];

function actionTone(action: string): RingTone {
  switch (action.toUpperCase()) {
    case 'CREATE':
      return 'green';
    case 'UPDATE':
      return 'amber';
    case 'DELETE':
      return 'red';
    default:
      return 'muted';
  }
}

function AuditLogsContent() {
  const { showToast } = useToast();

  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [meta, setMeta] = useState({ page: 1, limit: 20, total: 0, pages: 1 });
  const [durationMs, setDurationMs] = useState<number | undefined>();
  const [loading, setLoading] = useState(false);

  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [actionFilter, setActionFilter] = useState('ALL');
  const [entityFilter, setEntityFilter] = useState('ALL');
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const loadLogs = useCallback(
    async (page = 1) => {
      setLoading(true);
      try {
        const res = await api.getAuditLogs(page, 20);
        setLogs(res.items);
        setMeta(res.meta);
        setDurationMs(res.durationMs);
      } catch (err) {
        showToast(err instanceof ApiError ? err.message : 'Could not load audit logs', 'error');
      } finally {
        setLoading(false);
      }
    },
    [showToast],
  );

  useEffect(() => {
    loadLogs(1);
  }, [loadLogs]);

  const entityOptions = useMemo(() => {
    const set = new Set<string>();
    logs.forEach((l) => set.add(l.entity));
    return Array.from(set).sort();
  }, [logs]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return logs.filter((l) => {
      if (actionFilter !== 'ALL' && l.action.toUpperCase() !== actionFilter) return false;
      if (entityFilter !== 'ALL' && l.entity !== entityFilter) return false;
      if (!q) return true;
      return (
        String(l.id).includes(q) ||
        (l.entity || '').toLowerCase().includes(q) ||
        (l.entityId || '').toLowerCase().includes(q) ||
        (l.userId || '').toLowerCase().includes(q) ||
        (l.ip || '').toLowerCase().includes(q)
      );
    });
  }, [logs, searchQuery, actionFilter, entityFilter]);

  const createCount = logs.filter((l) => l.action.toUpperCase() === 'CREATE').length;
  const updateCount = logs.filter((l) => l.action.toUpperCase() === 'UPDATE').length;
  const deleteCount = logs.filter((l) => l.action.toUpperCase() === 'DELETE').length;

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6 sm:py-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-forest-900 sm:text-4xl">
            Audit logs
          </h1>
          <p className="mt-1.5 text-sm text-ink-muted">
            Track every create, update and delete event with before and after JSON snapshots.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {typeof durationMs === 'number' && (
            <span className="rounded-full border border-cream-300 bg-white px-3.5 py-1.5 text-xs font-medium text-ink-muted">
              {durationMs} ms
            </span>
          )}
          <button
            type="button"
            onClick={() => loadLogs(meta.page)}
            disabled={loading}
            className="km-btn-forest"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Editorial summary line matching Image 3 */}
      <p className="font-display text-lg text-ink-muted">
        <strong className="font-bold text-ink">{meta.total} total audit events.</strong>{' '}
        On this page: {createCount} created, {updateCount} updated and {deleteCount} deleted.
      </p>

      {/* Action pill tabs matching Image 2 */}
      <div className="flex flex-wrap items-center gap-2">
        {ACTION_TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActionFilter(tab.key)}
            className={cn(actionFilter === tab.key ? 'km-tab-active' : 'km-tab')}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Search bar matching Image 2 */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setSearchQuery(searchInput);
        }}
        className="flex flex-col gap-2.5 sm:flex-row sm:items-center"
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by entity, ID, actor userId or IP..."
            className="km-input pl-10"
          />
        </div>
        <button type="submit" className="km-btn-forest shrink-0 px-6">
          Search
        </button>
        <select
          value={entityFilter}
          onChange={(e) => setEntityFilter(e.target.value)}
          className="km-select"
        >
          <option value="ALL">All entities</option>
          {entityOptions.map((ent) => (
            <option key={ent} value={ent}>
              {ent}
            </option>
          ))}
        </select>
        {(searchQuery || searchInput || actionFilter !== 'ALL' || entityFilter !== 'ALL') && (
          <button
            type="button"
            onClick={() => {
              setSearchInput('');
              setSearchQuery('');
              setActionFilter('ALL');
              setEntityFilter('ALL');
            }}
            className="km-btn-outline shrink-0 px-4 text-xs"
          >
            Clear
          </button>
        )}
      </form>

      {/* Expandable ticket-styled log list */}
      {loading ? (
        <div className="km-card p-10 text-center text-sm text-ink-muted">Loading audit logs...</div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<ClipboardList className="h-5 w-5" />}
          title="No audit records found"
          description="Mutations on listings and claims are captured automatically by AuditCaptureInterceptor."
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((log) => {
            const expanded = expandedId === log.id;
            const changedKeys = summarizeDiffKeys(log.oldValue, log.newValue);
            const tone = actionTone(log.action);
            const short = log.action.toUpperCase().slice(0, 3);

            return (
              <div key={log.id} className="overflow-hidden rounded-2xl border border-cream-200 bg-white shadow-ticket">
                <button
                  type="button"
                  onClick={() => setExpandedId(expanded ? null : log.id)}
                  className="flex w-full items-stretch text-left transition-colors hover:bg-cream-50/70"
                >
                  {/* Perforated mini stub */}
                  <div className="relative flex w-[84px] shrink-0 items-center justify-center border-r border-dashed border-cream-300 py-4 sm:w-[92px]">
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -right-[6px] -top-[6px] h-3 w-3 rounded-full border border-cream-200 bg-cream-100"
                    />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -bottom-[6px] -right-[6px] h-3 w-3 rounded-full border border-cream-200 bg-cream-100"
                    />
                    <RingGauge
                      value={tone === 'green' ? 100 : tone === 'amber' ? 65 : 35}
                      label={short}
                      tone={tone}
                      size={50}
                      strokeWidth={4.5}
                    />
                  </div>

                  {/* Row details */}
                  <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-5">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="font-display text-base font-bold text-ink">
                          {log.entity}
                        </span>
                        <span className="km-chip">
                          {log.entityId ? `#${log.entityId}` : 'no id'}
                        </span>
                        <AuditActionBadge action={log.action} />
                      </div>
                      <p className="mt-1 text-xs text-ink-muted">
                        by <code className="font-mono text-ink">{log.userId || 'system'}</code>
                        {log.ip ? ` · ${log.ip}` : ''} · log #{log.id}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-ink-subtle">
                      <span>{formatDateTime(log.createdAt)}</span>
                      <span className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-cream-200 bg-cream-100 text-forest-900">
                        {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                      </span>
                    </div>
                  </div>
                </button>

                {expanded && (
                  <div className="border-t border-cream-200 bg-cream-50 px-5 py-5">
                    {changedKeys.length > 0 && (
                      <div className="mb-4 flex flex-wrap items-center gap-1.5 text-xs">
                        <span className="font-semibold text-ink">Changed fields:</span>
                        {changedKeys.slice(0, 12).map((key) => (
                          <span
                            key={key}
                            className="rounded-full border border-amberx-500/40 bg-amberx-500/15 px-2.5 py-0.5 font-mono text-[11px] font-medium text-forest-900"
                          >
                            {key}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      <div>
                        <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-brick-600">
                          Old value
                        </p>
                        <pre className="max-h-64 overflow-auto rounded-2xl border border-brick-500/20 bg-white p-3.5 font-mono text-[11px] leading-relaxed text-ink">
                          {prettyJson(log.oldValue)}
                        </pre>
                      </div>
                      <div>
                        <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-fresh-600">
                          New value
                        </p>
                        <pre className="max-h-64 overflow-auto rounded-2xl border border-fresh-500/25 bg-white p-3.5 font-mono text-[11px] leading-relaxed text-ink">
                          {prettyJson(log.newValue)}
                        </pre>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <Pagination
        page={meta.page}
        pages={meta.pages}
        total={meta.total}
        label="events"
        onPageChange={loadLogs}
      />
    </div>
  );
}

export default function AuditLogsPage() {
  return (
    <AuthGate
      allowedRoles={['ADMIN']}
      roleHint="Audit logs are restricted to ADMIN accounts (admin@khudamukti.test)."
    >
      <AuditLogsContent />
    </AuthGate>
  );
}
