'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Copy,
  Download,
  RefreshCw,
  Search,
} from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { useToast } from '@/components/ToastProvider';
import { AuthGate } from '@/components/AuthGate';
import { AuditActionBadge } from '@/components/StatusBadge';
import { RingGauge, type RingTone } from '@/components/RingGauge';
import { AuditListSkeleton } from '@/components/Skeletons';
import { Pagination } from '@/components/Pagination';
import { EmptyState } from '@/components/EmptyState';
import {
  cn,
  computeDiffEntries,
  csvEscape,
  downloadTextFile,
  formatDateTime,
  formatInlineValue,
  prettyJson,
} from '@/lib/utils';
import type { AuditLog } from '@/types';

const ACTION_TABS = [
  { key: 'ALL', label: 'All' },
  { key: 'CREATE', label: 'Create' },
  { key: 'UPDATE', label: 'Update' },
  { key: 'DELETE', label: 'Delete' },
];

const ENTITIES = ['food_listings', 'claims', 'deliveries', 'reviews'];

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
  const [showRawFor, setShowRawFor] = useState<Record<number, boolean>>({});

  const loadLogs = useCallback(
    async (page = 1, activeAction = actionFilter, activeEntity = entityFilter, activeSearch = searchQuery) => {
      setLoading(true);
      try {
        const res = await api.getAuditLogs(page, 20, {
          action: activeAction === 'ALL' ? undefined : activeAction,
          entity: activeEntity === 'ALL' ? undefined : activeEntity,
          search: activeSearch.trim() || undefined,
        });
        setLogs(res.items);
        setMeta(res.meta);
        setDurationMs(res.durationMs);
      } catch (err) {
        showToast(err instanceof ApiError ? err.message : 'Could not load audit logs', 'error');
      } finally {
        setLoading(false);
      }
    },
    [actionFilter, entityFilter, searchQuery, showToast],
  );

  useEffect(() => {
    loadLogs(1, actionFilter, entityFilter, searchQuery);
  }, [actionFilter, entityFilter, searchQuery, loadLogs]);

  const handleCopyJson = async (log: AuditLog) => {
    try {
      await navigator.clipboard.writeText(prettyJson(log));
      showToast(`Copied audit log #${log.id} JSON.`, 'success');
    } catch {
      showToast('Clipboard copy failed.', 'error');
    }
  };

  const handleExportCsv = () => {
    if (logs.length === 0) return;
    const headers = ['id', 'action', 'entity', 'entityId', 'userId', 'ip', 'createdAt', 'oldValue', 'newValue'];
    const lines = [
      headers.join(','),
      ...logs.map((l) =>
        [
          l.id,
          l.action,
          l.entity,
          l.entityId,
          l.userId,
          l.ip,
          l.createdAt,
          l.oldValue,
          l.newValue,
        ]
          .map(csvEscape)
          .join(','),
      ),
    ];
    downloadTextFile(`khudamukti-audit-logs-page-${meta.page}.csv`, lines.join('\n'), 'text/csv;charset=utf-8;');
    showToast(`Exported ${logs.length} audit rows to CSV.`, 'success');
  };

  const handleExportJson = () => {
    if (logs.length === 0) return;
    downloadTextFile(
      `khudamukti-audit-logs-page-${meta.page}.json`,
      prettyJson(logs),
      'application/json',
    );
    showToast(`Exported ${logs.length} audit rows to JSON.`, 'success');
  };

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
            Inspect create, update and delete events across listings, claims, deliveries and reviews.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {typeof durationMs === 'number' && (
            <span className="rounded-full border border-cream-300 bg-white px-3.5 py-2 text-xs font-medium text-ink-muted">
              {durationMs} ms
            </span>
          )}
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={logs.length === 0}
            className="km-btn-outline px-4 py-2 text-xs"
          >
            <Download className="h-3.5 w-3.5" />
            CSV
          </button>
          <button
            type="button"
            onClick={handleExportJson}
            disabled={logs.length === 0}
            className="km-btn-outline px-4 py-2 text-xs"
          >
            <Download className="h-3.5 w-3.5" />
            JSON
          </button>
          <button
            type="button"
            onClick={() => loadLogs(meta.page)}
            disabled={loading}
            className="km-btn-forest py-2 text-xs"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Editorial summary line */}
      <p className="font-display text-lg text-ink-muted">
        <strong className="font-bold text-ink">{meta.total} matching audit events.</strong>{' '}
        On this page: {createCount} created, {updateCount} updated and {deleteCount} deleted.
      </p>

      {/* Action pill tabs */}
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

      {/* Search bar */}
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
          {ENTITIES.map((ent) => (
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

      {/* Expandable ticket-styled log list with inline diff */}
      {loading ? (
        <AuditListSkeleton count={5} />
      ) : logs.length === 0 ? (
        <EmptyState
          icon={<ClipboardList className="h-5 w-5" />}
          title="No audit records found"
          description="Mutations on listings, claims, deliveries and reviews are captured automatically by AuditCaptureInterceptor."
        />
      ) : (
        <div className="space-y-3">
          {logs.map((log) => {
            const expanded = expandedId === log.id;
            const diffs = computeDiffEntries(log.oldValue, log.newValue);
            const showRaw = Boolean(showRawFor[log.id]);
            const tone = actionTone(log.action);
            const short = log.action.toUpperCase().slice(0, 3);

            return (
              <div key={log.id} className="overflow-hidden rounded-2xl border border-cream-200 bg-white shadow-ticket">
                <button
                  type="button"
                  onClick={() => setExpandedId(expanded ? null : log.id)}
                  className="flex w-full items-stretch text-left transition-colors hover:bg-cream-50/70"
                >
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
                        {diffs.length > 0 && (
                          <span className="text-[11px] text-ink-subtle">
                            {diffs.length} {diffs.length === 1 ? 'field' : 'fields'}
                          </span>
                        )}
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
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5 text-xs">
                        <span className="font-semibold text-ink">
                          {showRaw ? 'Raw JSON snapshots' : 'Inline field diff'}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setShowRawFor((prev) => ({ ...prev, [log.id]: !prev[log.id] }))
                          }
                          className="ml-2 rounded-full border border-cream-300 bg-white px-3 py-1 text-[11px] font-medium text-ink hover:border-forest-900/40"
                        >
                          {showRaw ? 'Show inline diff' : 'Show raw JSON'}
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopyJson(log)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-cream-300 bg-white px-3 py-1 text-[11px] font-medium text-ink hover:border-forest-900/40"
                      >
                        <Copy className="h-3 w-3" />
                        Copy JSON
                      </button>
                    </div>

                    {!showRaw && diffs.length > 0 ? (
                      <div className="overflow-hidden rounded-2xl border border-cream-200 bg-white">
                        <div className="divide-y divide-cream-100">
                          {diffs.map((entry) => (
                            <div
                              key={entry.key}
                              className="grid grid-cols-1 gap-2 px-4 py-2.5 text-xs sm:grid-cols-12 sm:items-center"
                            >
                              <span className="font-mono font-semibold text-forest-900 sm:col-span-3">
                                {entry.key}
                              </span>
                              <div className="flex flex-wrap items-center gap-2 sm:col-span-9">
                                <span className="rounded-lg bg-brick-50 px-2 py-0.5 font-mono text-[11px] text-brick-600 line-through">
                                  {formatInlineValue(entry.oldVal)}
                                </span>
                                <ArrowRight className="h-3 w-3 shrink-0 text-ink-subtle" />
                                <span className="rounded-lg bg-fresh-50 px-2 py-0.5 font-mono text-[11px] text-fresh-600">
                                  {formatInlineValue(entry.newVal)}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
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
                    )}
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
        onPageChange={(p) => loadLogs(p)}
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
