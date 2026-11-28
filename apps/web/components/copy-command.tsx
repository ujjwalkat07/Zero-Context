"use client";

import * as React from "react";
import { Check, Copy, Terminal } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

interface CopyButtonProps {
  text: string;
  className?: string;
}

export function CopyButton({ text, className }: CopyButtonProps) {
  const [copied, setCopied] = React.useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard API may be unavailable in restricted contexts
    }
  };

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      onClick={handleCopy}
      aria-label="Copy command to clipboard"
      className={cn(
        "h-7 px-2 text-xs text-neutral-400 hover:bg-white/[0.06] hover:text-white",
        className
      )}
    >
      {copied ? (
        <>
          <Check className="size-3.5 text-white" />
          <span className="text-white">Copied</span>
        </>
      ) : (
        <>
          <Copy className="size-3.5" />
          <span>Copy</span>
        </>
      )}
    </Button>
  );
}

const INSTALL_COMMANDS = [
  { id: "uv", label: "uv", command: "uv add zero-context" },
  { id: "pip", label: "pip", command: "pip install zero-context" },
  {
    id: "git",
    label: "git",
    command:
      "git clone https://github.com/ujjwalkat07/Zero-Context.git && cd Zero-Context/apps/app-sdk && uv sync",
  },
];

export function HeroInstallCommand() {
  const [copied, setCopied] = React.useState(false);
  const [active, setActive] = React.useState("uv");
  const current =
    INSTALL_COMMANDS.find((c) => c.id === active) ?? INSTALL_COMMANDS[0]!;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(current.command);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore
    }
  };

  return (
    <div className="flex flex-col items-center gap-3">
      <Tabs value={active} onValueChange={setActive} className="items-center">
        <TabsList className="h-7 rounded-full border border-neutral-800 bg-neutral-950 p-0.5">
          {INSTALL_COMMANDS.map((item) => (
            <TabsTrigger
              key={item.id}
              value={item.id}
              className="h-6 rounded-full px-3 text-[11px] data-[state=active]:bg-white data-[state=active]:text-black"
            >
              {item.label}
            </TabsTrigger>
          ))}
        </TabsList>

        {INSTALL_COMMANDS.map((item) => (
          <TabsContent key={item.id} value={item.id} className="mt-2">
            <button
              type="button"
              onClick={handleCopy}
              className="group flex max-w-full items-center gap-3 rounded-full border border-neutral-800 bg-neutral-950 px-4 py-2 font-mono text-xs text-neutral-300 transition-colors hover:border-neutral-600 hover:text-white cursor-pointer"
            >
              <Terminal className="size-3.5 shrink-0 text-neutral-500 group-hover:text-white" />
              <span className="truncate">{item.command}</span>
              {copied ? (
                <Check className="size-3.5 shrink-0 text-white" />
              ) : (
                <Copy className="size-3.5 shrink-0 text-neutral-500 group-hover:text-white" />
              )}
            </button>
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
