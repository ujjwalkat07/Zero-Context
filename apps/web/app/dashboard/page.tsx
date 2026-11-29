"use client";

import * as React from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Brain,
  Code2,
  Database,
  KeyRound,
  Layers,
  Loader2,
  Plus,
  RefreshCw,
  Sparkles,
} from "lucide-react";

import { CopyButton } from "@/components/copy-command";
import { DashboardCharts } from "@/components/dashboard-charts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  getDashboardOverview,
  getStoredAuth,
  listApiKeys,
  type DashboardOverview,
  type KeySummary,
} from "@/lib/api";

export default function DashboardOverviewPage() {
  const [overview, setOverview] = React.useState<DashboardOverview | null>(null);
  const [keys, setKeys] = React.useState<KeySummary[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [refreshing, setRefreshing] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const loadData = React.useCallback(async (token: string) => {
    try {
      const [overviewData, keysData] = await Promise.all([
        getDashboardOverview(token),
        listApiKeys(token),
      ]);
      setOverview(overviewData);
      setKeys(keysData);
    } catch (err) {
      throw err;
    }
  }, []);

  React.useEffect(() => {
    const stored = getStoredAuth();
    if (!stored) return;

    loadData(stored.access_token)
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Failed to load overview data.");
      })
      .finally(() => setLoading(false));
  }, [loadData]);

  const handleRefresh = async () => {
    const stored = getStoredAuth();
    if (!stored) return;
    setRefreshing(true);
    setError(null);
    try {
      await loadData(stored.access_token);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to refresh.");
    } finally {
      setRefreshing(false);
    }
  };

  const totalMemories = overview?.total_memories ?? 0;
  const activeKeysCount = overview?.active_keys ?? 0;
  const revokedKeysCount = overview?.revoked_keys ?? 0;
  const recentMemories = overview?.recent_memories ?? [];
  const activePrefix = keys.find((k) => !k.revoked)?.key_prefix ?? "zc_live_...";

  const quickSnippet = `from zero_context import MemoryConfig, ZeroContext

mem = ZeroContext(
    api_key="${activePrefix}",
    config=MemoryConfig(default_top_k=5, similarity_threshold=0.55),
)

# Ingest & Search
ids = mem.add(["User prefers Python and PostgreSQL."], user_id="alice")
results = mem.search("What database does Alice use?", user_id="alice")`;

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-neutral-400">
        <Loader2 className="mr-2 size-4 animate-spin text-emerald-400" />
        <span className="font-mono text-xs">Loading overview metrics...</span>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Overview
          </h1>
          <p className="mt-1 text-xs text-neutral-400">
            Real-time metrics for your PostgreSQL vector memory store and active credentials.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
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

          <Button
            size="sm"
            asChild
            className="h-8.5 gap-1.5 rounded-xl bg-white text-xs font-semibold text-black hover:bg-neutral-200"
          >
            <Link href="/dashboard/keys">
              <Plus className="size-3.5" />
              <span>Create Key</span>
            </Link>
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

      {/* 4 Professional Stat Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="rounded-2xl border-neutral-800/80 bg-[#0d0d10] p-5">
          <div className="flex items-center justify-between text-xs text-neutral-400">
            <span className="font-medium">Total Stored Memories</span>
            <Brain className="size-4 text-emerald-400" />
          </div>
          <div className="mt-3 font-mono text-3xl font-bold tracking-tight text-white">
            {totalMemories}
          </div>
          <div className="mt-1 text-[11px] text-neutral-500 font-mono">
            Across all user scopes
          </div>
        </Card>

        <Card className="rounded-2xl border-neutral-800/80 bg-[#0d0d10] p-5">
          <div className="flex items-center justify-between text-xs text-neutral-400">
            <span className="font-medium">Active API Keys</span>
            <KeyRound className="size-4 text-emerald-400" />
          </div>
          <div className="mt-3 font-mono text-3xl font-bold tracking-tight text-white">
            {activeKeysCount}
          </div>
          <div className="mt-1 text-[11px] text-neutral-500 font-mono">
            Authorized for SDK
          </div>
        </Card>

        <Card className="rounded-2xl border-neutral-800/80 bg-[#0d0d10] p-5">
          <div className="flex items-center justify-between text-xs text-neutral-400">
            <span className="font-medium">Revoked Keys</span>
            <Activity className="size-4 text-neutral-500" />
          </div>
          <div className="mt-3 font-mono text-3xl font-bold tracking-tight text-white">
            {revokedKeysCount}
          </div>
          <div className="mt-1 text-[11px] text-neutral-500 font-mono">
            Deactivated credentials
          </div>
        </Card>

        <Card className="rounded-2xl border-neutral-800/80 bg-[#0d0d10] p-5">
          <div className="flex items-center justify-between text-xs text-neutral-400">
            <span className="font-medium">Vector Dimensions</span>
            <Database className="size-4 text-emerald-400" />
          </div>
          <div className="mt-3 font-mono text-3xl font-bold tracking-tight text-white">
            768-d
          </div>
          <div className="mt-1 text-[11px] text-neutral-500 font-mono">
            gemini-embedding-001
          </div>
        </Card>
      </div>

      {/* Charts Section */}
      <DashboardCharts
        memoriesByDay={overview?.memories_by_day ?? []}
        totalMemories={totalMemories}
        activeKeys={activeKeysCount}
        revokedKeys={revokedKeysCount}
      />

      {/* Bottom Grid: Recent Memories + SDK Integration */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Recent Memories Preview (7/12) */}
        <Card className="rounded-2xl border-neutral-800/80 bg-[#0d0d10] lg:col-span-7">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle className="text-sm font-semibold text-white">
                Recent Ingested Memories
              </CardTitle>
              <CardDescription className="text-xs text-neutral-400">
                Latest facts indexed in PostgreSQL (pgvector)
              </CardDescription>
            </div>
            <Button
              variant="ghost"
              size="sm"
              asChild
              className="gap-1 text-xs text-neutral-400 hover:text-white"
            >
              <Link href="/dashboard/memories">
                <span>View all</span>
                <ArrowRight className="size-3" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {recentMemories.length === 0 ? (
              <div className="py-12 text-center text-xs text-neutral-500 font-mono">
                No memories ingested yet. Use the SDK to store facts.
              </div>
            ) : (
              <div className="divide-y divide-neutral-800/40">
                {recentMemories.slice(0, 5).map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-medium text-white">
                        {m.text}
                      </div>
                      <div className="mt-1 flex items-center gap-2 font-mono text-[11px] text-neutral-500">
                        <span>#{m.id.slice(0, 8)}</span>
                        <span>·</span>
                        <span>{new Date(m.created_at).toLocaleDateString()}</span>
                      </div>
                    </div>
                    {m.user_id && (
                      <Badge
                        variant="outline"
                        className="border-neutral-800 bg-[#121215] font-mono text-[10px] text-neutral-400"
                      >
                        {m.user_id}
                      </Badge>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* SDK Quickstart Snippet (5/12) */}
        <Card className="rounded-2xl border-neutral-800/80 bg-[#0d0d10] lg:col-span-5">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle className="text-sm font-semibold text-white">
                SDK Quickstart
              </CardTitle>
              <CardDescription className="text-xs text-neutral-400">
                Connect your Python agents in 3 lines
              </CardDescription>
            </div>
            <CopyButton text={quickSnippet} />
          </CardHeader>
          <CardContent className="space-y-4">
            <pre className="overflow-x-auto rounded-xl border border-neutral-800 bg-[#070709] p-3.5 font-mono text-xs leading-relaxed text-neutral-200">
              <code>{quickSnippet}</code>
            </pre>
            <div className="flex items-center justify-between border-t border-neutral-800/60 pt-3 text-xs">
              <span className="text-neutral-400">Need full docs?</span>
              <Button
                variant="ghost"
                size="sm"
                asChild
                className="gap-1 p-0 text-xs text-emerald-400 hover:text-emerald-300"
              >
                <Link href="/dashboard/docs">
                  <span>Explore SDK Documentation</span>
                  <ArrowRight className="size-3" />
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
