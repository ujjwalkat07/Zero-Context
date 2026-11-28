import { ArrowDown, ArrowRight } from "lucide-react";

const STEPS = [
  {
    step: "01",
    title: "ZeroContext SDK",
    description: "Authenticates with your API key and sends memory calls.",
    arrowLabel: "HTTPS",
  },
  {
    step: "02",
    title: "FastAPI Backend",
    description: "Verifies your key and routes add, search, update, and delete.",
    arrowLabel: "text",
  },
  {
    step: "03",
    title: "Gemini Embeddings",
    description: "Converts facts and queries into 768-d semantic vectors.",
    arrowLabel: "vectors",
  },
  {
    step: "04",
    title: "Postgres PGvector",
    description: "Stores, searches, updates, and deletes scoped memories.",
  },
];

export function ArchitectureDiagram() {
  return (
    <div className="w-full rounded-lg border border-neutral-800 bg-neutral-950 p-6 sm:p-10">
      <div className="flex w-full flex-col items-stretch gap-3 lg:flex-row lg:items-center lg:gap-2">
        {STEPS.map((item, index) => (
          <div
            key={item.step}
            className="flex flex-col items-stretch gap-3 lg:flex-1 lg:flex-row lg:items-center lg:gap-2"
          >
            <div className="flex min-h-[120px] flex-1 flex-col justify-between rounded-md border border-neutral-800 bg-black p-5">
              <span className="font-mono text-[11px] text-neutral-500">
                {item.step}
              </span>
              <div className="mt-3">
                <h3 className="text-sm font-semibold text-white">
                  {item.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-neutral-400">
                  {item.description}
                </p>
              </div>
            </div>

            {index < STEPS.length - 1 && (
              <div className="flex shrink-0 flex-col items-center justify-center gap-1 py-1 lg:px-1 lg:py-0">
                <span className="font-mono text-[10px] text-neutral-500">
                  {item.arrowLabel}
                </span>
                <ArrowRight className="hidden size-4 text-neutral-500 lg:block" />
                <ArrowDown className="size-4 text-neutral-500 lg:hidden" />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
