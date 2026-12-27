import React from "react";
import { AlertTriangle } from "lucide-react";
import { slugifyHeading } from "@/lib/policies";

/**
 * Safe, zero-HTML Markdown-subset renderer for legal policy text.
 * Supports `## Heading`, `- bullet`, `1. numbered`, `> note`, **bold**, and `code`.
 * Never uses dangerouslySetInnerHTML.
 */
function renderInline(text: string): React.ReactNode[] {
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return tokens.map((tok, i) => {
    if (tok.startsWith("**") && tok.endsWith("**") && tok.length > 4) {
      const inner = tok.slice(2, -2);
      const isPending = inner.includes("[Pending store owner confirmation]");
      return (
        <strong
          key={i}
          className={isPending ? "font-semibold text-amber-300" : "font-semibold text-[#f8f5ee]"}
        >
          {inner}
        </strong>
      );
    }
    if (tok.startsWith("`") && tok.endsWith("`") && tok.length > 2) {
      return (
        <code
          key={i}
          className="rounded border border-[#d4af37]/25 bg-[#121217] px-1.5 py-0.5 font-mono text-[12px] text-[#f1d78a]"
        >
          {tok.slice(1, -1)}
        </code>
      );
    }
    if (tok.includes("[Pending store owner confirmation]")) {
      const parts = tok.split("[Pending store owner confirmation]");
      return (
        <React.Fragment key={i}>
          {parts.map((part, idx) => (
            <React.Fragment key={idx}>
              {part}
              {idx < parts.length - 1 && (
                <span className="inline-flex items-center rounded border border-amber-400/35 bg-amber-500/12 px-1.5 py-0.5 text-[11px] font-medium text-amber-200">
                  Pending store owner confirmation
                </span>
              )}
            </React.Fragment>
          ))}
        </React.Fragment>
      );
    }
    return <React.Fragment key={i}>{tok}</React.Fragment>;
  });
}

export function SafePolicyRenderer({ content }: { content: string }) {
  const lines = content.split(/\r?\n/);
  const blocks: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const raw = lines[i];
    const line = raw.trim();

    if (!line) {
      i += 1;
      continue;
    }

    if (line.startsWith("## ")) {
      const title = line.slice(3).trim();
      const id = slugifyHeading(title);
      blocks.push(
        <h2
          key={`h2-${i}`}
          id={id}
          className="scroll-mt-28 border-b border-[#d4af37]/20 pb-2 pt-4 font-display text-lg sm:text-xl tracking-wide text-[#f1d78a] first:pt-0 print:text-black print:border-neutral-300"
        >
          {title}
        </h2>
      );
      i += 1;
      continue;
    }

    if (line.startsWith("> ")) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith("> ")) {
        quoteLines.push(lines[i].trim().slice(2));
        i += 1;
      }
      blocks.push(
        <div
          key={`q-${i}`}
          className="flex items-start gap-2.5 rounded-2xl border border-amber-400/30 bg-amber-500/8 p-4 text-xs sm:text-[13px] leading-relaxed text-amber-100/95 print:border-neutral-400 print:bg-neutral-100 print:text-black"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300 print:text-black" />
          <p>{renderInline(quoteLines.join(" "))}</p>
        </div>
      );
      continue;
    }

    if (line.startsWith("- ")) {
      const items: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith("- ")) {
        items.push(lines[i].trim().slice(2));
        i += 1;
      }
      blocks.push(
        <ul
          key={`ul-${i}`}
          className="space-y-2 pl-5 list-disc marker:text-[#d4af37] text-sm leading-relaxed text-[#cec7b8] print:text-black"
        >
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item)}</li>
          ))}
        </ul>
      );
      continue;
    }

    if (/^\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ""));
        i += 1;
      }
      blocks.push(
        <ol
          key={`ol-${i}`}
          className="space-y-2 pl-5 list-decimal marker:text-[#d4af37] marker:font-semibold text-sm leading-relaxed text-[#cec7b8] print:text-black"
        >
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item)}</li>
          ))}
        </ol>
      );
      continue;
    }

    // Paragraph (collapse consecutive plain lines)
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !lines[i].trim().startsWith("## ") &&
      !lines[i].trim().startsWith("- ") &&
      !lines[i].trim().startsWith("> ") &&
      !/^\d+\.\s+/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i += 1;
    }
    blocks.push(
      <p
        key={`p-${i}`}
        className="text-sm leading-7 text-[#cec7b8] print:text-black"
      >
        {renderInline(paraLines.join(" "))}
      </p>
    );
  }

  return <div className="space-y-4">{blocks}</div>;
}
