"use client";

import * as React from "react";
import { Check, Copy } from "lucide-react";

import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* Syntax highlighting                                                 */
/* ------------------------------------------------------------------ */

// One pass over the whole snippet, so multi-line strings stay highlighted
// and keywords are never matched inside identifiers.
const TOKEN =
  /("""[\s\S]*?"""|f"""[\s\S]*?"""|f?"(?:\\.|[^"\\\n])*"|f?'(?:\\.|[^'\\\n])*')|(#[^\n]*)|\b(from|import|def|class|return|if|else|elif|for|in|while|try|except|as|with|await|async|True|False|None)\b|\b(\d+(?:\.\d+)?)\b|\b([A-Za-z_]\w*)(?=\()|\b[A-Za-z_]\w*\b/g;

const TOKEN_CLASS = [
  "text-[#a5d6a7]", // string
  "text-zinc-500", // comment
  "text-[#c4a7e7]", // keyword
  "text-[#f0b67f]", // number
  "text-[#8ab4f8]", // call
];

function highlight(code: string): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  let last = 0;

  for (const match of code.matchAll(TOKEN)) {
    const group = match.slice(1).findIndex(Boolean);
    if (group === -1) continue;

    const start = match.index ?? 0;
    if (start > last) out.push(code.slice(last, start));
    out.push(
      <span key={start} className={TOKEN_CLASS[group]}>
        {match[0]}
      </span>
    );
    last = start + match[0].length;
  }

  out.push(code.slice(last));
  return out;
}

/* ------------------------------------------------------------------ */
/* Primitives                                                          */
/* ------------------------------------------------------------------ */

function CodeBlock({
  code,
  title,
  plain = false,
}: {
  code: string;
  title: string;
  plain?: boolean;
}) {
  const [copied, setCopied] = React.useState(false);
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);

  React.useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard is unavailable (insecure context or permission denied).
    }
  };

  return (
    <figure className="overflow-hidden rounded-lg border border-white/10 bg-[#0c0c0f]">
      <figcaption className="flex h-10 items-center justify-between border-b border-white/10 pl-4 pr-2 text-xs text-zinc-500">
        {title}
        <button
          type="button"
          onClick={copy}
          aria-label={`Copy ${title} code`}
          className="flex items-center gap-1.5 rounded-md px-2 py-1 text-zinc-400 hover:bg-white/5 hover:text-zinc-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-zinc-400"
        >
          {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
          <span aria-live="polite">{copied ? "Copied" : "Copy"}</span>
        </button>
      </figcaption>
      <pre className="overflow-x-auto p-4 text-[13px] leading-6 text-zinc-200">
        <code className="font-mono">{plain ? code : highlight(code)}</code>
      </pre>
    </figure>
  );
}

function Inline({ children }: { children: React.ReactNode }) {
  return (
    <code className="rounded border border-white/10 bg-white/[0.04] px-1 py-0.5 font-mono text-[0.85em] text-zinc-200">
      {children}
    </code>
  );
}

function Section({
  id,
  title,
  mono = false,
  description,
  children,
}: {
  id: string;
  title: string;
  mono?: boolean;
  description: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-24 border-t border-white/10 py-10">
      <h2
        className={cn(
          "text-lg font-semibold tracking-tight text-zinc-50",
          mono && "font-mono text-base"
        )}
      >
        {title}
      </h2>
      <p className="mt-2 max-w-[65ch] text-sm leading-6 text-zinc-400">
        {description}
      </p>
      <div className="mt-5 space-y-4">{children}</div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

const NAV = [
  {
    group: "Get started",
    items: [
      { id: "installation", label: "Installation" },
      { id: "initialize", label: "Initialize the client" },
    ],
  },
  {
    group: "Methods",
    items: [
      { id: "add", label: "mem.add()" },
      { id: "search", label: "mem.search()" },
      { id: "update", label: "mem.update()" },
      { id: "delete", label: "mem.delete()" },
    ],
  },
  {
    group: "Examples",
    items: [{ id: "chatbot", label: "Chatbot loop" }],
  },
];

function useActiveSection() {
  const [active, setActive] = React.useState(NAV[0]?.items[0]?.id ?? "installation");

  React.useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((entry) => entry.isIntersecting);
        if (visible) setActive(visible.target.id);
      },
      { rootMargin: "-15% 0px -70% 0px" }
    );

    NAV.flatMap((g) => g.items).forEach(({ id }) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  return active;
}

interface SdkDocumentationProps {
  apiKey?: string;
}

export function SdkDocumentation({ apiKey = "zc_live_your_api_key" }: SdkDocumentationProps) {
  const active = useActiveSection();

  const init = `from zero_context import MemoryConfig, ZeroContext

mem = ZeroContext(
    api_key="${apiKey}",
    config=MemoryConfig(
        default_top_k=5,            # Return top 5 most relevant memories
        similarity_threshold=0.55,  # Filter out low-relevance noise
    ),
)`;

  const add = `# 1. Add individual facts or statements
ids = mem.add(
    [
        "User prefers Python and PostgreSQL.",
        "User lives in San Francisco.",
    ],
    user_id="user_alice",
)

# 2. Or add conversational messages (facts extracted automatically)
msg_ids = mem.add(
    [
        {"role": "user", "content": "I am allergic to peanuts."},
        {"role": "assistant", "content": "Understood, noted your peanut allergy."},
    ],
    user_id="user_alice",
    session_id="chat_01",
)
print("Created memory IDs:", ids)`;

  const search = `results = mem.search(
    query="What database does Alice use?",
    user_id="user_alice",
    limit=3,
    threshold=0.55,
)

for item in results:
    print(f"Memory: {item.memory.text}")
    print(f"Cosine Similarity Score: {item.score:.4f}")`;

  const update = `updated = mem.update(
    memory_id=ids[0],
    text="User prefers Python, PostgreSQL, and Go.",
    metadata={"verified": True},
)
print("Updated memory:", updated.text)`;

  const remove = `mem.delete(memory_id=ids[0])
print("Memory deleted successfully.")`;

  const chatbot = `import os
from google import genai
from zero_context import MemoryConfig, ZeroContext

# 1. Initialize Zero-Context Memory Engine
mem = ZeroContext(
    api_key="${apiKey}",
    config=MemoryConfig(default_top_k=3, similarity_threshold=0.55),
)

# 2. Initialize Gemini LLM Client
ai = genai.Client(api_key=os.environ["GEMINI_API_KEY"])

def chat(user_msg: str, user_id: str = "alice") -> str:
    # Retrieve relevant facts from Zero-Context
    memories = mem.search(user_msg, user_id=user_id, limit=3)
    facts = "\\n".join([f"- {m.memory.text}" for m in memories])

    # Feed retrieved facts as context to the model
    prompt = f"""You are a helpful assistant.
Context:
{facts}

User: {user_msg}
"""
    response = ai.models.generate_content(
        model="gemini-3.5-flash-lite",
        contents=prompt,
    )

    # Ingest new user statements
    mem.add([user_msg], user_id=user_id)
    return response.text

print(chat("What are my food preferences?"))`;

  return (
    <div className="mx-auto flex max-w-5xl gap-12">
      <article className="min-w-0 max-w-3xl flex-1">
        <header className="pb-8">
          <h1 className="text-3xl font-semibold tracking-tight text-zinc-50">
            Python SDK
          </h1>
        </header>

        <Section
          id="installation"
          title="Installation"
          description="Install the package from PyPI. The client needs no database drivers, Docker setup or Prisma migrations."
        >
          <CodeBlock title="Terminal" code="pip install zero-context" plain />
        </Section>

        <Section
          id="initialize"
          title="Initialize the client"
          description={
            <>
              Create a client with your secret API key. Embeddings use{" "}
              <Inline>gemini-embedding-001</Inline> (768 dimensions) and are
              stored in pgvector.
            </>
          }
        >
          <CodeBlock title="app.py" code={init} />
          <p className="max-w-[65ch] text-sm leading-6 text-zinc-400">
            To keep the key out of your code, set it in your shell or{" "}
            <Inline>.env</Inline> file and call <Inline>ZeroContext()</Inline>{" "}
            with no <Inline>api_key</Inline> argument.
          </p>
          <CodeBlock
            title="Environment"
            code={`export ZERO_CONTEXT_API_KEY="${apiKey}"`}
            plain
          />
        </Section>

        <Section
          id="add"
          title="mem.add()"
          mono
          description="Embeds and stores statements or conversation turns for a user."
        >
          <CodeBlock title="add_memory.py" code={add} />
        </Section>

        <Section
          id="search"
          title="mem.search()"
          mono
          description={
            <>
              Runs an exact k-nearest-neighbour search by cosine distance (
              <Inline>{"<=>"}</Inline>) over a user&apos;s stored embeddings.
            </>
          }
        >
          <CodeBlock title="search_memory.py" code={search} />
        </Section>

        <Section
          id="update"
          title="mem.update()"
          mono
          description="Replaces a memory's content by UUID, then recomputes its embedding and updated timestamp."
        >
          <CodeBlock title="update_memory.py" code={update} />
        </Section>

        <Section
          id="delete"
          title="mem.delete()"
          mono
          description="Permanently removes a memory and its vector. This cannot be undone."
        >
          <CodeBlock title="delete_memory.py" code={remove} />
        </Section>

        <Section
          id="chatbot"
          title="Chatbot loop"
          description="A conversational agent that retrieves relevant facts, answers with Gemini and stores each new user message."
        >
          <CodeBlock title="agent_chatbot.py" code={chatbot} />
        </Section>
      </article>

      <nav
        aria-label="On this page"
        className="sticky top-24 hidden w-44 shrink-0 self-start text-sm lg:block"
      >
        {NAV.map(({ group, items }) => (
          <div key={group} className="mb-6">
            <p className="mb-2 font-medium text-zinc-200">{group}</p>
            <ul className="border-l border-white/10">
              {items.map(({ id, label }) => (
                <li key={id}>
                  <a
                    href={`#${id}`}
                    aria-current={active === id ? "location" : undefined}
                    className={cn(
                      "-ml-px block border-l py-1 pl-3",
                      active === id
                        ? "border-zinc-100 text-zinc-100"
                        : "border-transparent text-zinc-500 hover:text-zinc-200"
                    )}
                  >
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
    </div>
  );
}