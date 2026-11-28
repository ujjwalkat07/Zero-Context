import { CodeBlock } from "@/components/ui/code-block";

const STEP_INSTALL = `# 1. Install the SDK
uv add zero-context

# 2. Set your Zero-Context API key
export ZERO_CONTEXT_API_KEY="zc_live_your_api_key"`;

const STEP_INITIALIZE = `from zero_context import MemoryConfig, ZeroContext

# Reads ZERO_CONTEXT_API_KEY from environment automatically
mem = ZeroContext()

# Or pass your API key and MemoryConfig directly
mem = ZeroContext(
    api_key="zc_live_your_api_key",
    config=MemoryConfig(
        default_top_k=5,
        similarity_threshold=0.0,
    ),
)`;

const STEP_USAGE = `from zero_context import MemoryConfig, ZeroContext

mem = ZeroContext(
    api_key="zc_live_your_api_key",
    config=MemoryConfig(default_top_k=5, similarity_threshold=0.0),
)

# 1. Add memory
ids = mem.add(
    [
        "User prefers Python and Rust for backend development.",
        {"role": "user", "content": "My favorite framework is FastAPI."},
    ],
    user_id="user_alice",
    session_id="session_01",
)

# 2. Search memory
results = mem.search(
    query="What stack does the user prefer?",
    user_id="user_alice",
)

# 3. Update memory
updated = mem.update(
    memory_id=ids[0],
    text="User prefers Python, Rust, and Go.",
)

# 4. Delete memory
mem.delete(ids[1])`;

const SDK_STEPS = [
  {
    step: "01",
    title: "Install",
    description:
      "Install zero-context and set your zc_live_ API key generated from the backend.",
    lang: "bash" as const,
    code: STEP_INSTALL,
  },
  {
    step: "02",
    title: "Initialize",
    description:
      "Instantiate ZeroContext() with your API key and MemoryConfig—no database credentials required.",
    lang: "python" as const,
    code: STEP_INITIALIZE,
  },
  {
    step: "03",
    title: "Usage",
    description:
      "Use the four core operations: add(), search(), update(), and delete().",
    lang: "python" as const,
    code: STEP_USAGE,
  },
];

export function CodeShowcase() {
  return (
    <div className="relative pl-8 sm:pl-10">
      {/* Vertical trace line */}
      <div
        aria-hidden="true"
        className="absolute top-2 bottom-2 left-3.5 w-px bg-neutral-800 sm:left-4"
      />

      <div className="space-y-10">
        {SDK_STEPS.map((item) => (
          <div key={item.step} className="relative">
            {/* Step marker node */}
            <div className="absolute -left-8 top-0.5 flex size-7 items-center justify-center rounded-full border border-neutral-700 bg-black font-mono text-[11px] font-medium text-white sm:-left-10 sm:size-8">
              {item.step}
            </div>

            <div className="mb-3">
              <h3 className="text-base font-semibold tracking-tight text-white">
                {item.title}
              </h3>
              <p className="mt-1 text-sm text-neutral-400">
                {item.description}
              </p>
            </div>

            <div className="overflow-hidden rounded-lg border border-neutral-800">
              <CodeBlock code={item.code} lang={item.lang} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
