"use client";

import * as React from "react";
import {
  AlertTriangle,
  Check,
  Copy,
  KeyRound,
  Loader2,
  Plus,
  RefreshCw,
  ShieldAlert,
  Trash2,
} from "lucide-react";

import { CopyButton } from "@/components/copy-command";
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
  createApiKey,
  getStoredAuth,
  listApiKeys,
  revokeApiKey,
  type KeySummary,
} from "@/lib/api";

export default function ApiKeysPage() {
  const [keys, setKeys] = React.useState<KeySummary[]>([]);
  const [keyName, setKeyName] = React.useState("");
  const [newKey, setNewKey] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [creating, setCreating] = React.useState(false);
  const [refreshing, setRefreshing] = React.useState(false);
  const [revokingId, setRevokingId] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const loadKeys = React.useCallback(async (token: string) => {
    try {
      const data = await listApiKeys(token);
      setKeys(data);
    } catch (err) {
      throw err;
    }
  }, []);

  React.useEffect(() => {
    const stored = getStoredAuth();
    if (!stored) return;

    loadKeys(stored.access_token)
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Failed to load API keys.");
      })
      .finally(() => setLoading(false));
  }, [loadKeys]);

  const handleRefresh = async () => {
    const stored = getStoredAuth();
    if (!stored) return;
    setRefreshing(true);
    setError(null);
    try {
      await loadKeys(stored.access_token);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to refresh keys.");
    } finally {
      setRefreshing(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const stored = getStoredAuth();
    if (!stored) return;

    setError(null);
    setCreating(true);
    try {
      const created = await createApiKey(
        stored.access_token,
        keyName.trim() || "default"
      );
      setNewKey(created.api_key);
      setKeyName("");
      await loadKeys(stored.access_token);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create key.");
    } finally {
      setCreating(false);
    }
  };

  const handleRevoke = async (keyId: string) => {
    const stored = getStoredAuth();
    if (!stored) return;

    setRevokingId(keyId);
    setError(null);
    try {
      await revokeApiKey(stored.access_token, keyId);
      await loadKeys(stored.access_token);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to revoke key.");
    } finally {
      setRevokingId(null);
    }
  };

  const activeKeys = keys.filter((k) => !k.revoked);
  const revokedKeys = keys.filter((k) => k.revoked);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            API Keys
          </h1>
          <p className="mt-1 text-xs text-neutral-400">
            Create and manage secret API keys for authenticating the ZeroContext Python SDK.
          </p>
        </div>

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

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-900/40 bg-rose-950/20 px-4 py-3 text-xs text-rose-300"
        >
          {error}
        </div>
      )}

      {/* Create New Key Card */}
      <Card className="rounded-2xl border-neutral-800/80 bg-[#0d0d10]">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold text-white">
            Create New API Key
          </CardTitle>
          <CardDescription className="text-xs text-neutral-400">
            Give your key a descriptive name (e.g. <code className="font-mono text-neutral-300">production-agent</code> or <code className="font-mono text-neutral-300">ci-runner</code>).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={handleCreate} className="flex flex-col gap-3 sm:flex-row">
            <Input
              placeholder="Key label..."
              value={keyName}
              onChange={(e) => setKeyName(e.target.value)}
              maxLength={64}
              className="h-9 rounded-xl border-neutral-800 bg-[#121215] text-xs text-white placeholder:text-neutral-500 focus-visible:ring-emerald-400"
            />
            <Button
              type="submit"
              disabled={creating}
              className="h-9 shrink-0 gap-1.5 rounded-xl bg-white px-4 text-xs font-semibold text-black hover:bg-neutral-200 cursor-pointer"
            >
              {creating ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Plus className="size-3.5" />
              )}
              <span>Generate Key</span>
            </Button>
          </form>

          {/* Newly generated secret key banner */}
          {newKey && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="size-4 text-emerald-400" />
                  <span className="font-mono text-xs font-medium text-emerald-300">
                    Save your key now — it will not be displayed again:
                  </span>
                </div>
                <CopyButton text={newKey} />
              </div>
              <code className="mt-2.5 block break-all rounded-lg border border-neutral-800 bg-black/60 p-2.5 font-mono text-xs text-white">
                {newKey}
              </code>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Active API Keys List */}
      <Card className="rounded-2xl border-neutral-800/80 bg-[#0d0d10]">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-semibold text-white">
              Active Keys
            </CardTitle>
            <Badge
              variant="outline"
              className="border-neutral-800 bg-[#121215] font-mono text-[10px] text-emerald-400"
            >
              {activeKeys.length} active
            </Badge>
          </div>
          <CardDescription className="text-xs text-neutral-400">
            Keys authorized to authenticate <code className="font-mono text-neutral-300">ZeroContext</code> SDK clients.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-12 text-neutral-400">
              <Loader2 className="mr-2 size-4 animate-spin text-emerald-400" />
              <span className="font-mono text-xs">Loading keys...</span>
            </div>
          ) : activeKeys.length === 0 ? (
            <div className="py-10 text-center text-xs text-neutral-500 font-mono">
              No active API keys found. Generate a key above to start using the SDK.
            </div>
          ) : (
            <div className="divide-y divide-neutral-800/60 border-t border-neutral-800/80">
              {activeKeys.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-4 py-4"
                >
                  <div className="flex items-center gap-3">
                    <span className="flex size-8 items-center justify-center rounded-lg bg-neutral-900 text-neutral-400">
                      <KeyRound className="size-4 text-emerald-400" />
                    </span>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-white">
                          {item.name}
                        </span>
                        <Badge
                          variant="secondary"
                          className="bg-emerald-950/40 text-emerald-400 font-mono text-[10px]"
                        >
                          Active
                        </Badge>
                      </div>
                      <div className="mt-0.5 font-mono text-[11px] text-neutral-400">
                        {item.key_prefix}... · Created{" "}
                        {new Date(item.created_at).toLocaleDateString()}
                      </div>
                    </div>
                  </div>

                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={revokingId === item.id}
                    onClick={() => handleRevoke(item.id)}
                    className="h-8 gap-1.5 px-3 text-xs text-neutral-400 hover:bg-rose-950/20 hover:text-rose-400 cursor-pointer"
                  >
                    {revokingId === item.id ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="size-3.5" />
                    )}
                    <span>Revoke</span>
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Revoked Keys List (if any) */}
      {revokedKeys.length > 0 && (
        <Card className="rounded-2xl border-neutral-800/80 bg-[#0d0d10]">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold text-neutral-400">
              Revoked Keys ({revokedKeys.length})
            </CardTitle>
            <CardDescription className="text-xs text-neutral-500">
              These credentials have been permanently deactivated and reject all incoming API calls.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="divide-y divide-neutral-800/40 border-t border-neutral-800/60 font-mono text-xs">
              {revokedKeys.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between py-3 text-neutral-500"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="line-through">{item.name}</span>
                    <Badge variant="outline" className="border-neutral-800 text-[10px] text-neutral-500">
                      Revoked
                    </Badge>
                  </div>
                  <div className="text-[11px]">{item.key_prefix}...</div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
