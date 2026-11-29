"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  Brain,
  Code2,
  Database,
  KeyRound,
  LayoutDashboard,
  Loader2,
  LogOut,
  Plus,
  RefreshCw,
  Search,
  Trash2,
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
import { Input } from "@/components/ui/input";
import {
  clearAuth,
  createApiKey,
  deleteDashboardMemory,
  getDashboardOverview,
  getStoredAuth,
  listApiKeys,
  revokeApiKey,
  type AuthResponse,
  type DashboardOverview,
  type KeySummary,
} from "@/lib/api";
import { cn } from "@/lib/utils";

type TabId = "overview" | "memories" | "keys" | "quickstart";

const NAV_ITEMS: Array<{
  id: TabId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "memories", label: "Memories", icon: Brain },
  { id: "keys", label: "API Keys", icon: KeyRound },
  { id: "quickstart", label: "Quickstart", icon: Code2 },
];

export default function DashboardPage() {
  const router = useRouter();
  const [auth, setAuth] = React.useState<AuthResponse | null>(null);
  const [activeTab, setActiveTab] = React.useState<TabId>("overview");
  const [overview, setOverview] = React.useState<DashboardOverview | null>(null);
  const [keys, setKeys] = React.useState<KeySummary[]>([]);
  const [memorySearch, setMemorySearch] = React.useState("");
  const [keyName, setKeyName] = React.useState("");
  const [newKey, setNewKey] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [refreshing, setRefreshing] = React.useState(false);
  const [creating, setCreating] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const loadData = React.useCallback(
    async (token: string) => {
      try {
        const [overviewData, keysData] = await Promise.all([
          getDashboardOverview(token),
          listApiKeys(token),
        ]);
        setOverview(overviewData);
        setKeys(keysData);
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Failed to load dashboard.";
        if (
          msg.toLowerCase().includes("token") ||
          msg.toLowerCase().includes("unauthorized")
        ) {
          clearAuth();
          router.replace("/login");
          return;
        }
        throw err;
      }
    },
    [router]
  );

  const handleRefresh = async () => {
    if (!auth) return;
    setRefreshing(true);
    setError(null);
    try {
      await loadData(auth.access_token);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to refresh dashboard."
      );
    } finally {
      setRefreshing(false);
    }
  };

  React.useEffect(() => {
    const stored = getStoredAuth();
    if (!stored) {
      router.replace("/login");
      return;
    }
    setAuth(stored);
    loadData(stored.access_token)
      .catch((err) => {
        setError(
          err instanceof Error ? err.message : "Failed to load dashboard."
        );
      })
      .finally(() => setLoading(false));
  }, [loadData, router]);

  const handleCreateKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth) return;
    setError(null);
    setCreating(true);
    try {
      const created = await createApiKey(
        auth.access_token,
        keyName.trim() || "default"
      );
      setNewKey(created.api_key);
      setKeyName("");
      await loadData(auth.access_token);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create key.");
    } finally {
      setCreating(false);
    }
  };

  const handleRevoke = async (keyId: string) => {
    if (!auth) return;
    setError(null);
    try {
      await revokeApiKey(auth.access_token, keyId);
      await loadData(auth.access_token);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to revoke key.");
    }
  };

  const handleDeleteMemory = async (memoryId: string) => {
    if (!auth) return;
    setError(null);
    try {
      await deleteDashboardMemory(auth.access_token, memoryId);
      await loadData(auth.access_token);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to delete memory."
      );
    }
  };

  const handleLogout = () => {
    clearAuth();
    router.push("/login");
  };

  const filteredMemories = (overview?.recent_memories ?? []).filter((m) => {
    const q = memorySearch.trim().toLowerCase();
    if (!q) return true;
    return (
      m.text.toLowerCase().includes(q) ||
      (m.user_id ?? "").toLowerCase().includes(q) ||
      (m.session_id ?? "").toLowerCase().includes(q)
    );
  });

  const sdkSnippet = `from zero_context import MemoryConfig, ZeroContext

with ZeroContext(
    api_key="${newKey ?? "zc_live_your_api_key"}",
    config=MemoryConfig(default_top_k=5, similarity_threshold=0.0),
) as mem:
    ids = mem.add(["User prefers Python and FastAPI."], user_id="user_alice")
    results = mem.search("What stack does Alice prefer?", user_id="user_alice")
    mem.update(ids[0], text="User prefers Python, FastAPI, and Go.")
    mem.delete(ids[0])`;

  return (
    <div className="flex min-h-screen bg-black text-white">
      {/* Mem0-style Left Sidebar */}
      <aside className="hidden w-60 shrink-0 flex-col justify-between border-r border-neutral-800 bg-neutral-950 p-4 md:flex">
        <div>
          <Link
            href="/"
            className="flex items-center gap-2.5 px-2 py-2 font-semibold tracking-tight text-white"
          >
            <span className="inline-flex size-6 items-center justify-center rounded-sm bg-white font-mono text-xs font-bold text-black">
              Z
            </span>
            <span className="text-sm">Zero-Context</span>
          </Link>

          <nav className="mt-6 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={cn(
                    "flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-xs font-medium transition-colors cursor-pointer",
                    active
                      ? "bg-white text-black"
                      : "text-neutral-400 hover:bg-neutral-900 hover:text-white"
                  )}
                >
                  <Icon className="size-4" />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-3 border-t border-neutral-800 pt-4">
          {auth && (
            <div className="truncate px-2 font-mono text-[11px] text-neutral-400">
              {auth.email}
            </div>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={handleLogout}
            className="w-full justify-start"
          >
            <LogOut className="size-3.5" />
            Sign out
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="flex h-16 items-center justify-between border-b border-neutral-800 px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex size-6 items-center justify-center rounded-sm bg-white font-mono text-xs font-bold text-black md:hidden"
            >
              Z
            </Link>
            <h1 className="text-sm font-semibold text-white">
              {NAV_ITEMS.find((i) => i.id === activeTab)?.label}
            </h1>
            <Badge variant="outline" className="font-mono text-[10px]">
              PGvector · 768-d
            </Badge>
          </div>

          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="ghost"
              onClick={handleRefresh}
              disabled={refreshing}
              aria-label="Refresh dashboard"
            >
              <RefreshCw
                className={cn("size-3.5", refreshing && "animate-spin")}
              />
              <span className="hidden sm:inline">Refresh</span>
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setActiveTab("keys")}
            >
              <Plus className="size-3.5" />
              New API Key
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={handleLogout}
              className="md:hidden"
            >
              <LogOut className="size-4" />
            </Button>
          </div>
        </header>

        {/* Mobile Tab Strip */}
        <div className="flex gap-1 overflow-x-auto border-b border-neutral-800 px-4 py-2 md:hidden">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={cn(
                "rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap",
                activeTab === item.id
                  ? "bg-white text-black"
                  : "text-neutral-400"
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 p-6">
          {error && (
            <div
              role="alert"
              className="rounded-md border border-neutral-700 bg-neutral-950 px-4 py-3 text-xs text-white"
            >
              {error}
            </div>
          )}

          {loading ? (
            <div className="flex items-center gap-2 py-12 text-xs text-neutral-400">
              <Loader2 className="size-4 animate-spin" />
              Loading workspace...
            </div>
          ) : (
            <>
              {/* Overview Tab */}
              {activeTab === "overview" && (
                <div className="space-y-6">
                  {/* KPI Strip */}
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <Card className="border-neutral-800 bg-neutral-950">
                      <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardDescription className="text-xs">
                          Total Memories
                        </CardDescription>
                        <Brain className="size-4 text-sky-300" />
                      </CardHeader>
                      <CardContent>
                        <div className="font-mono text-2xl font-bold text-white">
                          {overview?.total_memories ?? 0}
                        </div>
                        <p className="mt-1 text-[11px] text-neutral-500">
                          Stored across all user scopes
                        </p>
                      </CardContent>
                    </Card>

                    <Card className="border-neutral-800 bg-neutral-950">
                      <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardDescription className="text-xs">
                          Active API Keys
                        </CardDescription>
                        <KeyRound className="size-4 text-neutral-400" />
                      </CardHeader>
                      <CardContent>
                        <div className="font-mono text-2xl font-bold text-white">
                          {overview?.active_keys ?? 0}
                        </div>
                        <p className="mt-1 text-[11px] text-neutral-500">
                          Authorized for SDK requests
                        </p>
                      </CardContent>
                    </Card>

                    <Card className="border-neutral-800 bg-neutral-950">
                      <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardDescription className="text-xs">
                          Revoked Keys
                        </CardDescription>
                        <Activity className="size-4 text-neutral-400" />
                      </CardHeader>
                      <CardContent>
                        <div className="font-mono text-2xl font-bold text-white">
                          {overview?.revoked_keys ?? 0}
                        </div>
                        <p className="mt-1 text-[11px] text-neutral-500">
                          Deactivated credentials
                        </p>
                      </CardContent>
                    </Card>

                    <Card className="border-neutral-800 bg-neutral-950">
                      <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardDescription className="text-xs">
                          Vector Engine
                        </CardDescription>
                        <Database className="size-4 text-neutral-400" />
                      </CardHeader>
                      <CardContent>
                        <div className="font-mono text-2xl font-bold text-white">
                          768-d
                        </div>
                        <p className="mt-1 text-[11px] text-neutral-500">
                          Gemini + PostgreSQL PGvector
                        </p>
                      </CardContent>
                    </Card>
                  </div>

                  {/* Charts */}
                  <DashboardCharts
                    memoriesByDay={overview?.memories_by_day ?? []}
                    activeKeys={overview?.active_keys ?? 0}
                    revokedKeys={overview?.revoked_keys ?? 0}
                  />
                </div>
              )}

              {/* Memories Tab */}
              {(activeTab === "overview" || activeTab === "memories") && (
                <Card className="border-neutral-800 bg-neutral-950">
                  <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <CardTitle className="text-base text-white">
                        Memory Explorer
                      </CardTitle>
                      <CardDescription className="text-xs text-neutral-400">
                        Inspect and manage facts stored in PostgreSQL PGvector.
                      </CardDescription>
                    </div>
                    <div className="relative w-full sm:w-64">
                      <Search className="pointer-events-none absolute top-2.5 left-3 size-3.5 text-neutral-500" />
                      <Input
                        placeholder="Filter memories or user_id..."
                        value={memorySearch}
                        onChange={(e) => setMemorySearch(e.target.value)}
                        className="pl-8 text-xs"
                      />
                    </div>
                  </CardHeader>
                  <CardContent>
                    {filteredMemories.length === 0 ? (
                      <div className="py-8 text-center text-xs text-neutral-400">
                        No memories found. Ingest facts using{" "}
                        <code className="font-mono text-white">mem.add()</code>.
                      </div>
                    ) : (
                      <div className="divide-y divide-neutral-800 border-t border-neutral-800">
                        {filteredMemories.map((m) => (
                          <div
                            key={m.id}
                            className="flex items-start justify-between gap-4 py-3.5"
                          >
                            <div className="min-w-0 space-y-1">
                              <p className="text-sm text-white">{m.text}</p>
                              <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-neutral-400">
                                <span>id: {m.id.slice(0, 8)}</span>
                                {m.user_id && (
                                  <Badge
                                    variant="outline"
                                    className="font-mono text-[10px]"
                                  >
                                    user: {m.user_id}
                                  </Badge>
                                )}
                                {m.session_id && (
                                  <Badge
                                    variant="outline"
                                    className="font-mono text-[10px]"
                                  >
                                    session: {m.session_id}
                                  </Badge>
                                )}
                                <span>
                                  {new Date(m.created_at).toLocaleString()}
                                </span>
                              </div>
                            </div>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDeleteMemory(m.id)}
                              className="shrink-0 text-xs text-neutral-400 hover:text-white"
                            >
                              <Trash2 className="size-3.5" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}

              {/* API Keys Tab */}
              {activeTab === "keys" && (
                <div className="space-y-6">
                  <Card className="border-neutral-800 bg-neutral-950">
                    <CardHeader>
                      <CardTitle className="text-base text-white">
                        Create new API key
                      </CardTitle>
                      <CardDescription className="text-xs text-neutral-400">
                        Your secret key is shown once upon creation. Store it
                        securely.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <form
                        onSubmit={handleCreateKey}
                        className="flex flex-col gap-3 sm:flex-row"
                      >
                        <Input
                          placeholder="Key name (e.g. prod-agent)"
                          value={keyName}
                          onChange={(e) => setKeyName(e.target.value)}
                          maxLength={64}
                        />
                        <Button
                          type="submit"
                          disabled={creating}
                          className="shrink-0"
                        >
                          {creating ? (
                            <Loader2 className="size-4 animate-spin" />
                          ) : (
                            <Plus className="size-4" />
                          )}
                          Generate Key
                        </Button>
                      </form>

                      {newKey && (
                        <div className="rounded-md border border-neutral-700 bg-black p-4">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-xs text-neutral-400">
                              Copy your new API key now — it won&apos;t be shown
                              again:
                            </span>
                            <CopyButton text={newKey} />
                          </div>
                          <code className="mt-2 block break-all font-mono text-xs text-sky-300">
                            {newKey}
                          </code>
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  <Card className="border-neutral-800 bg-neutral-950">
                    <CardHeader>
                      <CardTitle className="text-base text-white">
                        Your Keys
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      {keys.length === 0 ? (
                        <div className="py-6 text-xs text-neutral-400">
                          No API keys yet. Generate your first key above.
                        </div>
                      ) : (
                        <div className="divide-y divide-neutral-800 border-t border-neutral-800">
                          {keys.map((item) => (
                            <div
                              key={item.id}
                              className="flex flex-wrap items-center justify-between gap-4 py-3.5"
                            >
                              <div className="flex items-center gap-3">
                                <KeyRound className="size-4 text-neutral-500" />
                                <div>
                                  <div className="flex items-center gap-2">
                                    <span className="text-sm font-medium text-white">
                                      {item.name}
                                    </span>
                                    <Badge
                                      variant={
                                        item.revoked ? "outline" : "secondary"
                                      }
                                      className="font-mono text-[10px]"
                                    >
                                      {item.revoked ? "Revoked" : "Active"}
                                    </Badge>
                                  </div>
                                  <div className="mt-0.5 font-mono text-xs text-neutral-400">
                                    {item.key_prefix}... · Created{" "}
                                    {new Date(
                                      item.created_at
                                    ).toLocaleDateString()}
                                  </div>
                                </div>
                              </div>

                              {!item.revoked && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleRevoke(item.id)}
                                  className="text-xs text-neutral-400 hover:text-white"
                                >
                                  <Trash2 className="size-3.5" />
                                  Revoke
                                </Button>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>
              )}

              {/* Quickstart Tab */}
              {activeTab === "quickstart" && (
                <Card className="border-neutral-800 bg-neutral-950">
                  <CardHeader className="flex flex-row items-center justify-between">
                    <div>
                      <CardTitle className="text-base text-white">
                        Python SDK Quickstart
                      </CardTitle>
                      <CardDescription className="text-xs text-neutral-400">
                        Install <code className="font-mono">zero-context</code>{" "}
                        and start storing memories.
                      </CardDescription>
                    </div>
                    <CopyButton text={sdkSnippet} />
                  </CardHeader>
                  <CardContent>
                    <pre className="overflow-x-auto rounded-md border border-neutral-800 bg-black p-4 font-mono text-xs leading-relaxed text-neutral-200">
                      <code>{sdkSnippet}</code>
                    </pre>
                  </CardContent>
                </Card>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
