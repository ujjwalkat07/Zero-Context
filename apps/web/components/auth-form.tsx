"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, Eye, EyeOff, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  getStoredAuth,
  loginAccount,
  registerAccount,
  saveAuth,
} from "@/lib/api";

interface AuthFormProps {
  mode: "login" | "signup";
}

export function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  const isLogin = mode === "login";

  React.useEffect(() => {
    if (getStoredAuth()) {
      router.replace("/dashboard");
    }
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setError("Please enter a valid email address.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    setLoading(true);
    try {
      const auth = isLogin
        ? await loginAccount(trimmedEmail, password)
        : await registerAccount(trimmedEmail, password);
      saveAuth(auth);
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md space-y-6">
      <Card className="border-neutral-800 bg-neutral-950 shadow-none">
        <CardHeader className="space-y-2 pb-4">
          <div className="flex items-center gap-2">
            <span className="inline-flex size-6 items-center justify-center rounded-sm bg-white font-mono text-xs font-bold text-black">
              Z
            </span>
            <span className="font-mono text-xs text-neutral-400">
              {isLogin ? "AUTHENTICATION" : "GET STARTED"}
            </span>
          </div>
          <CardTitle className="text-2xl font-semibold tracking-tight text-white">
            {isLogin ? "Welcome back" : "Create your account"}
          </CardTitle>
          <CardDescription className="text-sm text-neutral-400">
            {isLogin
              ? "Sign in to manage your Zero-Context memories and API keys."
              : "Start building persistent AI agent memory in seconds."}
          </CardDescription>
        </CardHeader>

        <form onSubmit={handleSubmit} noValidate>
          <CardContent className="space-y-4">
            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-md border border-neutral-700 bg-black px-3.5 py-2.5 text-xs text-white"
              >
                <AlertCircle className="mt-0.5 size-3.5 shrink-0 text-sky-300" />
                <span>{error}</span>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="email">Work Email</Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                required
                placeholder="you@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">Password</Label>
                {!isLogin && (
                  <span className="font-mono text-[11px] text-neutral-500">
                    Min. 8 characters
                  </span>
                )}
              </div>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete={isLogin ? "current-password" : "new-password"}
                  required
                  minLength={8}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pr-9"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute top-2 right-2.5 text-neutral-500 transition-colors hover:text-white cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="size-4" />
                  ) : (
                    <Eye className="size-4" />
                  )}
                </button>
              </div>
            </div>
          </CardContent>

          <CardFooter className="mt-6 flex flex-col gap-4 border-t border-neutral-800/80 pt-5">
            <Button type="submit" className="w-full" disabled={loading}>
              {loading && <Loader2 className="size-4 animate-spin" />}
              {isLogin ? "Sign in" : "Create account"}
            </Button>

            <p className="text-center text-xs text-neutral-400">
              {isLogin
                ? "Don't have an account? "
                : "Already have an account? "}
              <Link
                href={isLogin ? "/signup" : "/login"}
                className="font-medium text-white underline underline-offset-4 hover:text-sky-300"
              >
                {isLogin ? "Sign up" : "Sign in"}
              </Link>
            </p>
          </CardFooter>
        </form>
      </Card>

      <p className="text-center font-mono text-[11px] text-neutral-600">
        Zero-Context · Powered by Gemini 768-d &amp; PostgreSQL PGvector
      </p>
    </div>
  );
}
