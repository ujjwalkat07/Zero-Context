"use client";

import * as React from "react";
import {
  Brain,
  Database,
  Loader2,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  deleteDashboardMemory,
  getDashboardOverview,
  getStoredAuth,
  type MemoryItem,
} from "@/lib/api";

export default function MemoriesPage() {
  const [memories, setMemories] = React.useState<MemoryItem[]>([]);
  const [searchTerm, setSearchTerm] = React.useState("");
  const [loading, setLoading] = React.useState(true);
  const [refreshing, setRefreshing] = React.useState(false);
  const [deletingId, setDeletingId] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const loadMemories = React.useCallback(async (token: string) => {
    try {
      const data = await getDashboardOverview(token);
      setMemories(data.recent_memories);
    } catch (err) {
      throw err;
    }
  }, []);

  React.useEffect(() => {
    const stored = getStoredAuth();
    if (!stored) return;

    loadMemories(stored.access_token)
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Failed to load memories.");
      })
      .finally(() => setLoading(false));
  }, [loadMemories]);

  const handleRefresh = async () => {
    const stored = getStoredAuth();
    if (!stored) return;
    setRefreshing(true);
    setError(null);
    try {
      await loadMemories(stored.access_token);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to refresh memories.");
    } finally {
      setRefreshing(false);
    }
  };

  const handleDelete = async (memoryId: string) => {
    const stored = getStoredAuth();
    if (!stored) return;
    setDeletingId(memoryId);
    setError(null);
    try {
      await deleteDashboardMemory(stored.access_token, memoryId);
      setMemories((prev) => prev.filter((m) => m.id !== memoryId));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete memory.");
    } finally {
      setDeletingId(null);
    }
  };

  const filtered = memories.filter((m) => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return (
      m.text.toLowerCase().includes(q) ||
      (m.user_id ?? "").toLowerCase().includes(q) ||
      (m.session_id ?? "").toLowerCase().includes(q) ||
      m.id.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Memory Explorer
          </h1>
          <p className="mt-1 text-xs text-neutral-400">
            Inspect, search, and manage all facts indexed in PostgreSQL (pgvector).
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Badge
            variant="outline"
            className="border-neutral-800 bg-[#121215] font-mono text-xs text-emerald-400"
          >
            {memories.length} stored facts
          </Badge>

          <Button
            size="sm"
            variant="outline"
            onClick={handleRefresh}
            disabled={refreshing}
            className="h-8.5 gap-2 border-neutral-800 bg-[#121215] text-xs text-neutral-300 hover:text-white"
          >
            <RefreshCw className={refreshing ? "size-3.5 animate-spin" : "size-3.5"} />
            <span>Refresh</span>
          </Button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-900/40 bg-rose-950/20 px-4 py-3 text-xs text-rose-300"
        >
          {error}
        </div>
      )}

      {/* Search & Filter Toolbar */}
      <Card className="rounded-2xl border-neutral-800/80 bg-[#0d0d10] p-4">
        <div className="relative">
          <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-neutral-500" />
          <Input
            placeholder="Search by fact content, user_id, or session_id..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="h-9 rounded-xl border-neutral-800 bg-[#121215] pl-9 text-xs text-white placeholder:text-neutral-500 focus-visible:ring-emerald-400"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm("")}
              className="absolute top-2.5 right-3 text-neutral-500 hover:text-white"
            >
              <X className="size-4" />
            </button>
          )}
        </div>
      </Card>

      {/* Main Table */}
      <Card className="rounded-2xl border-neutral-800/80 bg-[#0d0d10]">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold text-white">
            Stored Memories
          </CardTitle>
          <CardDescription className="text-xs text-neutral-400">
            {filtered.length} of {memories.length} facts match current filter
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-16 text-neutral-400">
              <Loader2 className="mr-2 size-4 animate-spin text-emerald-400" />
              <span className="font-mono text-xs">Loading memories from pgvector...</span>
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-16 text-center text-xs text-neutral-400">
              <Database className="mx-auto mb-3 size-8 text-neutral-600" />
              <div className="font-medium text-white">No memories found</div>
              <div className="mt-1 text-neutral-500 font-mono">
                {searchTerm
                  ? "No facts match your search query."
                  : "Ingest facts with mem.add() using the ZeroContext SDK."}
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-neutral-800/80 font-mono text-[11px] text-neutral-400">
                    <th className="py-3 pr-4 font-normal">ID</th>
                    <th className="py-3 pr-4 font-normal">Memory Fact</th>
                    <th className="py-3 pr-4 font-normal">User Scope</th>
                    <th className="py-3 pr-4 font-normal">Session</th>
                    <th className="py-3 pr-4 font-normal">Created At</th>
                    <th className="py-3 text-right font-normal">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-800/40 font-mono">
                  {filtered.map((m) => (
                    <tr
                      key={m.id}
                      className="transition-colors hover:bg-neutral-800/20"
                    >
                      <td className="py-3.5 pr-4 text-neutral-400 whitespace-nowrap">
                        #{m.id.slice(0, 8)}
                      </td>
                      <td className="py-3.5 pr-4 font-sans text-xs font-medium text-white max-w-md break-words">
                        {m.text}
                      </td>
                      <td className="py-3.5 pr-4 whitespace-nowrap">
                        {m.user_id ? (
                          <Badge
                            variant="outline"
                            className="border-neutral-800 bg-[#121215] font-mono text-[10px] text-neutral-300"
                          >
                            {m.user_id}
                          </Badge>
                        ) : (
                          <span className="text-neutral-600">—</span>
                        )}
                      </td>
                      <td className="py-3.5 pr-4 text-neutral-400 whitespace-nowrap">
                        {m.session_id ? (
                          <span className="text-neutral-300">{m.session_id}</span>
                        ) : (
                          <span className="text-neutral-600">—</span>
                        )}
                      </td>
                      <td className="py-3.5 pr-4 text-[11px] text-neutral-400 whitespace-nowrap">
                        {new Date(m.created_at).toLocaleDateString()}
                      </td>
                      <td className="py-3.5 text-right whitespace-nowrap">
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={deletingId === m.id}
                          onClick={() => handleDelete(m.id)}
                          aria-label="Delete memory"
                          className="h-7 px-2 text-neutral-500 hover:text-rose-400"
                        >
                          {deletingId === m.id ? (
                            <Loader2 className="size-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="size-3.5" />
                          )}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
