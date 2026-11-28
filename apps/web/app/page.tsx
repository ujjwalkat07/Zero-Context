import { ArrowRight, ArrowUpRight } from "lucide-react";

import { ArchitectureDiagram } from "@/components/architecture-diagram";
import { CodeShowcase } from "@/components/code-showcase";
import { HeroInstallCommand } from "@/components/copy-command";
import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <div className="min-h-screen bg-black text-white">
      {/* Sticky Top Navbar (nextjs.org style) */}
      <header className="sticky top-0 z-50 border-b border-neutral-800 bg-black/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
          <div className="flex items-center gap-8">
            <a
              href="#"
              className="flex items-center gap-2 font-semibold tracking-tight text-white"
            >
              <span className="inline-flex size-5 items-center justify-center rounded-sm bg-white font-mono text-[11px] font-bold text-black">
                Z
              </span>
              <span className="text-sm tracking-tight">Zero-Context</span>
            </a>

            <nav className="hidden items-center gap-6 text-sm text-neutral-400 md:flex">
              <a
                href="#architecture"
                className="transition-colors hover:text-white"
              >
                Architecture
              </a>
              <a href="#sdk" className="transition-colors hover:text-white">
                SDK
              </a>
              <a
                href="https://ujjwalkatiyar.in/blog/the-engineering-behind-zero-context"
                target="_blank"
                rel="noreferrer"
                className="transition-colors hover:text-white"
              >
                Blog
              </a>
              <a
                href="https://github.com/ujjwalkat07/Zero-Context"
                target="_blank"
                rel="noreferrer"
                className="transition-colors hover:text-white"
              >
                Docs
              </a>
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <Button variant="outline" size="sm" asChild>
              <a
                href="https://github.com/ujjwalkat07/Zero-Context"
                target="_blank"
                rel="noreferrer"
              >
                GitHub
                <ArrowUpRight className="size-3.5" />
              </a>
            </Button>
            <Button size="sm" asChild>
              <a href="#sdk">Get Started</a>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl border-x border-neutral-900">
        {/* Hero Section (nextjs.org architectural frame) */}
        <section className="relative border-b border-neutral-800 px-6 py-24 text-center sm:py-32">
          <div className="mx-auto flex max-w-4xl flex-col items-center">
            <a
              href="https://ujjwalkatiyar.in/blog/the-engineering-behind-zero-context"
              target="_blank"
              rel="noreferrer"
              className="mb-6 inline-flex items-center gap-2 rounded-full border border-neutral-800 bg-neutral-950 px-3.5 py-1 font-mono text-xs text-neutral-300 transition-colors hover:border-neutral-600 hover:text-white"
            >
              <span>The Engineering Behind Zero-Context</span>
              <ArrowUpRight className="size-3.5 text-neutral-400" />
            </a>

            <h1 className="text-4xl font-bold tracking-tight text-white sm:text-6xl lg:text-[100px] lg:leading-[1.04]">
              The{" "}
              <span className="bg-gradient-to-r from-white via-sky-200 to-blue-400 bg-clip-text text-transparent">
                Memory Layer
              </span>{" "}
              for AI Agents.
            </h1>

            <p className="mt-6 max-w-2xl text-base leading-relaxed text-neutral-400 sm:text-lg">
              Store conversational facts in{" "}
              <span className="text-white">PostgreSQL PGvector</span>, embed
              with <span className="text-white">Google Gemini</span>, and
              compile ready-to-inject LLM prompt context in under a millisecond.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Button size="lg" className="rounded-full px-6" asChild>
                <a href="#sdk">
                  Get Started
                  <ArrowRight className="size-4" />
                </a>
              </Button>
              <Button
                variant="outline"
                size="lg"
                className="rounded-full px-6"
                asChild
              >
                <a
                  href="https://ujjwalkatiyar.in/blog/the-engineering-behind-zero-context"
                  target="_blank"
                  rel="noreferrer"
                >
                  Read Blog
                  <ArrowUpRight className="size-4" />
                </a>
              </Button>
              <Button
                variant="outline"
                size="lg"
                className="rounded-full px-6"
                asChild
              >
                <a href="#architecture">Explore Architecture</a>
              </Button>
            </div>

            <div className="mt-8 w-full">
              <HeroInstallCommand />
            </div>
          </div>
        </section>

        {/* Architectural View of the Memory Layer */}
        <section
          id="architecture"
          className="border-b border-neutral-800 px-6 py-16 sm:px-10 sm:py-20"
        >
          <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="font-mono text-xs uppercase tracking-widest text-neutral-500">
                Architecture
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                In-process memory layer.
              </h2>
              <p className="mt-2 max-w-xl text-sm text-neutral-400">
                Zero external vector SaaS. Zero network hops between your
                Python agent and PostgreSQL PGvector.
              </p>
            </div>
            <span className="font-mono text-xs text-neutral-500">
              Python 3.10 – 3.14 · mypy strict
            </span>
          </div>

          {/* Mermaid-style Architectural Flowchart */}
          <ArchitectureDiagram />

          {/* Compact Pipeline Strip */}
          <div className="mt-4 grid grid-cols-2 divide-x divide-y divide-neutral-800 rounded-lg border border-neutral-800 bg-black sm:grid-cols-4 sm:divide-y-0">
            <div className="p-4">
              <div className="font-mono text-[11px] text-neutral-500">
                ADD
              </div>
              <div className="mt-1 font-mono text-xs font-medium text-white">
                mem.add()
              </div>
            </div>
            <div className="p-4">
              <div className="font-mono text-[11px] text-neutral-500">
                SEARCH
              </div>
              <div className="mt-1 font-mono text-xs font-medium text-white">
                mem.search()
              </div>
            </div>
            <div className="p-4">
              <div className="font-mono text-[11px] text-neutral-500">
                UPDATE
              </div>
              <div className="mt-1 font-mono text-xs font-medium text-white">
                mem.update()
              </div>
            </div>
            <div className="p-4">
              <div className="font-mono text-[11px] text-neutral-500">
                DELETE
              </div>
              <div className="mt-1 font-mono text-xs font-medium text-white">
                mem.delete()
              </div>
            </div>
          </div>
        </section>

        {/* SDK & Code Showcase */}
        <section id="sdk" className="border-b border-neutral-800 px-6 py-16 sm:px-10">
          <div className="mb-8 max-w-2xl">
            <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Get started in seconds.
            </h2>
            <p className="mt-2 text-sm text-neutral-400">
              Install <code className="font-mono text-white">zero-context</code>,
              pass your API key to{" "}
              <code className="font-mono text-white">ZeroContext</code>, and
              manage agent memory with{" "}
              <code className="font-mono text-white">add</code>,{" "}
              <code className="font-mono text-white">search</code>,{" "}
              <code className="font-mono text-white">update</code>, and{" "}
              <code className="font-mono text-white">delete</code>.
            </p>
          </div>

          <CodeShowcase />
        </section>

        {/* Bottom CTA */}
        <section className="px-6 py-20 text-center">
          <h2 className="text-2xl font-bold tracking-tight text-white sm:text-4xl">
            Start building with Zero-Context.
          </h2>
          <p className="mx-auto mt-3 max-w-lg text-sm text-neutral-400">
            Open-source under the MIT License. Ready for local development and
            production PostgreSQL deployments.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Button size="lg" className="rounded-full px-6" asChild>
              <a href="#sdk">Read Quickstart</a>
            </Button>
            <Button
              variant="outline"
              size="lg"
              className="rounded-full px-6"
              asChild
            >
              <a
                href="https://github.com/ujjwalkat07/Zero-Context"
                target="_blank"
                rel="noreferrer"
              >
                View on GitHub
                <ArrowUpRight className="size-4" />
              </a>
            </Button>
          </div>
        </section>
      </main>

      {/* Compact Footer */}
      <footer className="border-t border-neutral-800 bg-black">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-6 py-6 text-xs text-neutral-400 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <span className="inline-flex size-5 items-center justify-center rounded-sm bg-white font-mono text-[11px] font-bold text-black">
              Z
            </span>
            <span className="font-medium text-white">Zero-Context</span>
            <span className="text-neutral-600">·</span>
            <span className="text-neutral-500">MIT License</span>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <a
              href="https://ujjwalkatiyar.in/blog/the-engineering-behind-zero-context"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-neutral-300 transition-colors hover:text-white"
            >
              Engineering Blog
              <ArrowUpRight className="size-3" />
            </a>
            <a
              href="#architecture"
              className="transition-colors hover:text-white"
            >
              Architecture
            </a>
            <a href="#sdk" className="transition-colors hover:text-white">
              SDK
            </a>
            <a
              href="https://github.com/ujjwalkat07/Zero-Context"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 transition-colors hover:text-white"
            >
              GitHub
              <ArrowUpRight className="size-3" />
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
