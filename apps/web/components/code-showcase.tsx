import { CodeBlock } from "@/components/ui/code-block";

const STEP_INSTALL = `# 1. Install the SDK
uv add zero-context

# 2. Generate Prisma Client Python & push PGvector schema
uv run prisma generate
uv run prisma db push

# 3. Set environment variables
export GEMINI_API_KEY="your-google-gemini-api-key"
export DATABASE_URL="postgresql://postgres:postgres@localhost:5432/zero_context"`;

const STEP_INITIALIZE = `from zero_context import Memory, MemoryConfig

# Reads GEMINI_API_KEY and DATABASE_URL from environment automatically
# (Falls back to MockGeminiEmbedding if no API key is supplied)
mem = Memory()

# Or pass explicit credentials & configuration
mem = Memory(
    api_key="your-gemini-api-key",
    connection_string="postgresql://postgres:postgres@localhost:5432/zero_context",
    config=MemoryConfig(
        dimension=768,
        default_top_k=5,
        max_context_chars=1500,
    ),
)`;

const STEP_USAGE = `from zero_context import Memory

mem = Memory()

# 1. Ingest facts, strings, or chat message dicts
mem.add(
    [
        "User prefers Python and Rust for backend development.",
        {"role": "user", "content": "My favorite framework is FastAPI."},
    ],
    user_id="user_alice",
    session_id="session_01",
)

# 2. Semantic nearest-neighbor search (returns SearchResult list)
results = mem.search(
    query="What stack does the user prefer?",
    user_id="user_alice",
    limit=4,
    threshold=0.2,
)

# 3. Compile ready-to-inject LLM system prompt context
prompt_context = mem.compile_context(
    query="Recommend an architecture stack",
    user_id="user_alice",
    max_chars=1500,
)

# 4. Manage stored memories: get(), get_all(), delete(), clear()
all_memories = mem.get_all(user_id="user_alice")`;

const SDK_STEPS = [
  {
    step: "01",
    title: "Install",
    description:
      "Install zero-context, generate Prisma Client Python, and configure your PostgreSQL PGvector connection.",
    lang: "bash" as const,
    code: STEP_INSTALL,
  },
  {
    step: "02",
    title: "Initialize",
    description:
      "Instantiate Memory() using environment variables or explicit MemoryConfig options.",
    lang: "python" as const,
    code: STEP_INITIALIZE,
  },
  {
    step: "03",
    title: "Usage",
    description:
      "Ingest scoped facts or chat turns with add(), query with search(), and compile LLM prompt context.",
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
