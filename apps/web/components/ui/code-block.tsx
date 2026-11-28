import { codeToHtml, type BundledLanguage } from "shiki";

import { CopyButton } from "@/components/copy-command";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface CodeBlockProps {
  code: string;
  lang?: BundledLanguage;
  className?: string;
}

export async function CodeBlock({
  code,
  lang = "python",
  className,
}: CodeBlockProps) {
  const html = await codeToHtml(code, {
    lang,
    theme: "github-dark-default",
  });

  return (
    <Card
      className={cn(
        "relative overflow-hidden rounded-none border-0 bg-black py-0 gap-0",
        className
      )}
    >
      <CopyButton
        text={code}
        className="absolute top-3 right-3 z-10 h-7 border border-neutral-800 bg-neutral-950/90 px-2"
      />
      <CardContent className="p-0">
        <div
          className="[&_pre]:!bg-transparent [&_pre]:p-5 [&_pre]:pr-20 [&_pre]:overflow-x-auto [&_pre]:font-mono [&_pre]:text-xs sm:[&_pre]:text-[13px] [&_pre]:leading-relaxed [&_code]:font-mono"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      </CardContent>
    </Card>
  );
}
