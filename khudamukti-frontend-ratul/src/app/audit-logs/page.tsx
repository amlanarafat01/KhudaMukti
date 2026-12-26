'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  ClipboardList,
  RefreshCw,
  Search,
} from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { useToast } from '@/components/ToastProvider';
import { AuthGate } from '@/components/AuthGate';
import { AuditActionBadge } from '@/components/StatusBadge';
import { Pagination } from '@/components/Pagination';
import { EmptyState } from '@/components/EmptyState';
import { formatDateTime, prettyJson, summarizeDiffKeys } from '@/lib/utils';
import type { AuditLog } from '@/types';

function AuditLogsContent() {
  const { showToast } = useToast();

  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [meta, setMeta] = useState({ page: 1, limit: 20, total: 0, pages: 1 });
  const [durationMs, setDurationMs] = useState<number | undefined>();
  const [loading, setLoading] = useState(false);

  // Filters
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
        showToast(err instanceof ApiError ? err.message : 'Audit logs load kora gelo na', 'error');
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
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">Audit Logs</h1>
          <p className="mt-1 text-sm text-gray-500">
            System er create, update ar delete activity er before/after snapshot ekhan theke dekho.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {typeof durationMs === 'number' && (
            <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-600">
              {durationMs} ms
            </span>
          )}
          <button
            type="button"
            onClick={() => loadLogs(meta.page)}
            disabled={loading}
            className="km-btn-primary"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Stat summary row matching Image 2 */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="km-card p-4">
          <p className="text-xs text-gray-500">Total records</p>
          <p className="mt-1 text-2xl font-bold text-gray-900">{meta.total}</p>
        </div>
        <div className="km-card p-4">
          <p className="text-xs text-gray-500">Creates (page)</p>
          <p className="mt-1 text-2xl font-bold text-brand-600">{createCount}</p>
        </div>
        <div className="km-card p-4">
          <p className="text-xs text-gray-500">Updates (page)</p>
          <p className="mt-1 text-2xl font-bold text-blue-600">{updateCount}</p>
        </div>
        <div className="km-card p-4">
          <p className="text-xs text-gray-500">Deletes (page)</p>
          <p className="mt-1 text-2xl font-bold text-red-700">{deleteCount}</p>
        </div>
      </div>

      {/* Filter toolbar matching Image 3 */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setSearchQuery(searchInput);
        }}
        className="km-card flex flex-col gap-2.5 p-3 sm:flex-row sm:items-center"
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Entity, ID, actor userId ba IP diye khujo..."
            className="km-input pl-9"
          />
        </div>
        <button type="submit" className="km-btn-dark shrink-0">
          Search
        </button>
        <select value={actionFilter} onChange={(e) => setActionFilter(e.target.value)} className="km-select">
          <option value="ALL">All actions</option>
          <option value="CREATE">CREATE</option>
          <option value="UPDATE">UPDATE</option>
          <option value="DELETE">DELETE</option>
        </select>
        <select value={entityFilter} onChange={(e) => setEntityFilter(e.target.value)} className="km-select">
          <option value="ALL">All entities</option>
          {entityOptions.map((ent) => (
            <option key={ent} value={ent}>
              {ent}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => {
            setSearchInput('');
            setSearchQuery('');
            setActionFilter('ALL');
            setEntityFilter('ALL');
          }}
          className="px-2 py-1.5 text-sm font-medium text-gray-400 hover:text-gray-700"
        >
          Clear
        </button>
      </form>

      {/* Clean expandable list styled like Image 1 Categories list */}
      {loading ? (
        <div className="km-card p-8 text-center text-sm text-gray-500">Audit logs load hocche...</div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<ClipboardList className="h-5 w-5" />}
          title="Kono audit log pawa jayni"
          description="Listings ba claims create/update/delete korle AuditCaptureInterceptor ekhane log save korbe."
        />
      ) : (
        <div className="km-card divide-y divide-gray-100 overflow-hidden">
          {filtered.map((log) => {
            const expanded = expandedId === log.id;
            const changedKeys = summarizeDiffKeys(log.oldValue, log.newValue);

            return (
              <div key={log.id} className="bg-white">
                <button
                  type="button"
                  onClick={() => setExpandedId(expanded ? null : log.id)}
                  className="flex w-full flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-left transition-colors hover:bg-gray-50/70"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <AuditActionBadge action={log.action} />
                    <span className="km-chip">{log.entity}</span>
                    <span className="text-sm font-semibold text-gray-900">
                      {log.entityId ? `#${log.entityId}` : '—'}
                    </span>
                    <span className="text-xs text-gray-500">
                      by <code className="font-mono text-gray-700">{log.userId || 'system'}</code>
                    </span>
                    {log.ip && <span className="hidden text-xs text-gray-400 sm:inline">· {log.ip}</span>}
                  </div>
                  <div className="flex items-center gap-3 text-xs text-gray-500">
                    <span>{formatDateTime(log.createdAt)}</span>
                    <span className="font-medium text-brand-600">
                      {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                    </span>
                  </div>
                </button>

                {expanded && (
                  <div className="border-t border-gray-100 bg-[#fafbfa] px-5 py-4">
                    {changedKeys.length > 0 && (
                      <div className="mb-3 flex flex-wrap items-center gap-1.5 text-xs">
                        <span className="font-medium text-gray-600">Changed fields:</span>
                        {changedKeys.slice(0, 12).map((key) => (
                          <span
                            key={key}
                            className="rounded-full border border-brand-200 bg-brand-50 px-2 py-0.5 font-mono text-[11px] text-brand-700"
                          >
                            {key}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                      <div>
                        <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-red-700">
                          Old Value
                        </p>
                        <pre className="max-h-64 overflow-auto rounded-lg border border-red-100 bg-white p-3 font-mono text-[11px] leading-relaxed text-gray-800">
                          {prettyJson(log.oldValue)}
                        </pre>
                      </div>
                      <div>
                        <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-brand-700">
                          New Value
                        </p>
                        <pre className="max-h-64 overflow-auto rounded-lg border border-brand-200 bg-white p-3 font-mono text-[11px] leading-relaxed text-gray-800">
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

      <Pagination page={meta.page} pages={meta.pages} total={meta.total} onPageChange={loadLogs} />
    </div>
  );
}

export default function AuditLogsPage() {
  return (
    <AuthGate
      allowedRoles={['ADMIN']}
      roleHint="Audit logs shudhu ADMIN account dekhte parbe (admin@khudamukti.test)."
    >
      <AuditLogsContent />
    </AuthGate>
  );
}
