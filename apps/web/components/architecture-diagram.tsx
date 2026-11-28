import { ArrowDown, ArrowRight } from "lucide-react";

function DiagramArrow({ label }: { label?: string }) {
  return (
    <div className="flex shrink-0 flex-col items-center justify-center gap-1 py-1 lg:px-1 lg:py-0">
      {label && (
        <span className="whitespace-nowrap font-mono text-[10px] text-neutral-500">
          {label}
        </span>
      )}
      <ArrowRight className="hidden size-3.5 text-neutral-500 lg:block" />
      <ArrowDown className="size-3.5 text-neutral-500 lg:hidden" />
    </div>
  );
}

interface DiagramNodeProps {
  title: string;
  subtitle: string;
  tag?: string;
  className?: string;
}

function DiagramNode({ title, subtitle, tag, className = "" }: DiagramNodeProps) {
  return (
    <div
      className={`flex min-w-0 flex-col justify-between rounded-md border border-neutral-800 bg-black px-4 py-5 min-h-[108px] text-left ${className}`}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="font-mono text-xs font-medium text-white break-words">
          {title}
        </span>
        {tag && (
          <span className="shrink-0 whitespace-nowrap rounded border border-neutral-800 bg-neutral-950 px-1.5 py-0.5 font-mono text-[10px] text-neutral-400">
            {tag}
          </span>
        )}
      </div>
      <span className="mt-3 font-mono text-[11px] leading-relaxed text-neutral-400">
        {subtitle}
      </span>
    </div>
  );
}

export function ArchitectureDiagram() {
  return (
    <div className="w-full rounded-lg border border-neutral-800 bg-neutral-950 px-5 py-8 sm:px-8 sm:py-12">
      <div className="flex w-full flex-col items-stretch justify-between gap-3 lg:flex-row lg:items-center lg:gap-2">
        {/* Source Node */}
        <DiagramNode
          title="Agent / Caller"
          subtitle="mem.add() · mem.search()"
          className="lg:flex-1"
        />

        <DiagramArrow label="text" />

        {/* Mermaid Subgraph: Zero-Context Engine */}
        <div className="relative min-w-0 rounded-lg border border-dashed border-neutral-700 bg-black/40 p-4 pt-7 lg:flex-[3.2]">
          <span className="absolute -top-2.5 left-4 bg-neutral-950 px-2 font-mono text-[11px] text-neutral-400">
            Zero-Context Engine (In-Process)
          </span>

          <div className="flex flex-col items-stretch gap-3 lg:flex-row lg:items-center lg:gap-2">
            <DiagramNode
              title="GeminiEmbedding"
              subtitle="google-genai"
              tag="768-d"
              className="lg:flex-1"
            />

            <DiagramArrow label="vector" />

            <DiagramNode
              title="PrismaVectorStore"
              subtitle="PGvector <=>"
              tag="Postgres"
              className="lg:flex-1"
            />

            <DiagramArrow label="ranked" />

            <DiagramNode
              title="compile_context()"
              subtitle="Prompt formatter"
              tag="< 1 ms"
              className="lg:flex-1"
            />
          </div>
        </div>

        <DiagramArrow label="buffer" />

        {/* Output Node */}
        <DiagramNode
          title="LLM Prompt"
          subtitle="Ready-to-inject context"
          className="lg:flex-1"
        />
      </div>
    </div>
  );
}
