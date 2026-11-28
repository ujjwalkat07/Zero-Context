"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CopyButton } from "@/components/copy-command";

interface CommandBlockProps {
  label: string;
  code: string;
}

function CommandBlock({ label, code }: CommandBlockProps) {
  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card">
      <div className="flex items-center justify-between border-b border-border px-4 py-2">
        <span className="font-mono text-xs text-muted-foreground">{label}</span>
        <CopyButton text={code} />
      </div>
      <pre className="overflow-x-auto p-4 font-mono text-xs sm:text-[13px] leading-relaxed text-neutral-200">
        <code>{code}</code>
      </pre>
    </div>
  );
}

const STEP_INSTALL = `uv add zero-context
uv run prisma generate`;

const STEP_DATABASE = `docker run -d --name zero-pgvector \\
  -p 5432:5432 \\
  -e POSTGRES_PASSWORD=postgres \\
  -e POSTGRES_DB=zero_context \\
  pgvector/pgvector:pg17

uv run prisma db push`;

const STEP_ENV = `export GEMINI_API_KEY="your-google-gemini-api-key"
export DATABASE_URL="postgresql://postgres:postgres@localhost:5432/zero_context"`;

export function SdkQuickstart() {
  return (
    <Tabs defaultValue="install" className="gap-4">
      <TabsList className="h-9 bg-secondary p-1">
        <TabsTrigger value="install">1. Install</TabsTrigger>
        <TabsTrigger value="database">2. Database</TabsTrigger>
        <TabsTrigger value="env">3. Environment</TabsTrigger>
      </TabsList>

      <TabsContent value="install">
        <CommandBlock label="bash" code={STEP_INSTALL} />
      </TabsContent>

      <TabsContent value="database">
        <CommandBlock label="bash · pgvector + prisma" code={STEP_DATABASE} />
      </TabsContent>

      <TabsContent value="env">
        <CommandBlock label="bash · env" code={STEP_ENV} />
      </TabsContent>
    </Tabs>
  );
}
