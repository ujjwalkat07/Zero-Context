"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { KeyRound, Loader2, LogOut, Plus, Trash2 } from "lucide-react";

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
  clearAuth,
  createApiKey,
  getStoredAuth,
  listApiKeys,
  revokeApiKey,
  type AuthResponse,
  type KeySummary,
} from "@/lib/api";

export default function DashboardPage() {
  const router = useRouter();
  const [auth, setAuth] = React.useState<AuthResponse | null>(null);
  const [keys, setKeys] = React.useState<KeySummary[]>([]);
  const [keyName, setKeyName] = React.useState("");
  const [newKey, setNewKey] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [creating, setCreating] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    const stored = getStoredAuth();
    if (!stored) {
      router.replace("/login");
      return;
    }
    setAuth(stored);
    listApiKeys(stored.access_token)
      .then(setKeys)
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Failed to load keys.");
      })
      .finally(() => setLoading(false));
  }, [router]);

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
      const updated = await listApiKeys(auth.access_token);
      setKeys(updated);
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
      setKeys((prev) =>
        prev.map((k) => (k.id === keyId ? { ...k, revoked: true } : k))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to revoke key.");
    }
  };

  const handleLogout = () => {
    clearAuth();
    router.push("/login");
  };

  return (
    <div className="min-h-screen bg-black text-white">
      <header className="border-b border-neutral-800">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-6">
          <Link
            href="/"
            className="flex items-center gap-2 font-semibold tracking-tight text-white"
          >
            <span className="inline-flex size-5 items-center justify-center rounded-sm bg-white font-mono text-[11px] font-bold text-black">
              Z
            </span>
            <span className="text-sm tracking-tight">Zero-Context</span>
          </Link>

          <div className="flex items-center gap-4">
            {auth && (
              <span className="hidden font-mono text-xs text-neutral-400 sm:inline">
                {auth.email}
              </span>
            )}
            <Button variant="outline" size="sm" onClick={handleLogout}>
              <LogOut className="size-3.5" />
              Sign out
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-6 py-12">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            API Keys
          </h1>
          <p className="mt-1 text-sm text-neutral-400">
            Generate and manage keys for the{" "}
            <code className="font-mono text-white">ZeroContext</code> Python
            SDK.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-md border border-neutral-700 bg-neutral-950 px-4 py-3 text-xs text-white"
          >
            {error}
          </div>
        )}

        {/* Create API Key */}
        <Card className="border-neutral-800 bg-neutral-950">
          <CardHeader>
            <CardTitle className="text-base text-white">
              Create new API key
            </CardTitle>
            <CardDescription className="text-neutral-400">
              Your secret key is shown once upon creation. Store it securely.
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
              <Button type="submit" disabled={creating} className="shrink-0">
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
                    Copy your new API key now — it won&apos;t be shown again:
                  </span>
                  <CopyButton text={newKey} />
                </div>
                <code className="mt-2 block break-all font-mono text-xs text-white">
                  {newKey}
                </code>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Keys List */}
        <Card className="border-neutral-800 bg-neutral-950">
          <CardHeader>
            <CardTitle className="text-base text-white">Your Keys</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center gap-2 py-6 text-xs text-neutral-400">
                <Loader2 className="size-4 animate-spin" />
                Loading API keys...
              </div>
            ) : keys.length === 0 ? (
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
                            variant={item.revoked ? "outline" : "secondary"}
                            className="font-mono text-[10px]"
                          >
                            {item.revoked ? "Revoked" : "Active"}
                          </Badge>
                        </div>
                        <div className="mt-0.5 font-mono text-xs text-neutral-400">
                          {item.key_prefix}... · Created{" "}
                          {new Date(item.created_at).toLocaleDateString()}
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
      </main>
    </div>
  );
}
