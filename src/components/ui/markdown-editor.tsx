"use client";

import { useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import { Bold, Heading2, Italic, Link as LinkIcon, List, ListOrdered, Quote, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

type Tool = { icon: LucideIcon; name: string } & ({ wrap: [string, string] } | { line: (i: number) => string });
const TOOLS: Tool[] = [
  { icon: Bold, name: "Bold", wrap: ["**", "**"] },
  { icon: Italic, name: "Italic", wrap: ["*", "*"] },
  { icon: Heading2, name: "Heading", line: () => "## " },
  { icon: List, name: "Bullet list", line: () => "- " },
  { icon: ListOrdered, name: "Numbered list", line: (i) => `${i + 1}. ` },
  { icon: Quote, name: "Quote", line: () => "> " },
  { icon: LinkIcon, name: "Link", wrap: ["[", "](https://)"] },
];

interface MarkdownEditorProps {
  id?: string;
  name: string;
  label?: string;
  placeholder?: string;
  required?: boolean;
  minLength?: number;
  maxLength?: number;
  rows?: number;
  className?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
}

/** A text box with formatting buttons and a preview of how it will read. */
export function MarkdownEditor({ id, name, label = "Text", placeholder, required, minLength, maxLength, rows = 6, className, defaultValue = "", onValueChange }: MarkdownEditorProps) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const [content, setContent] = useState(defaultValue);
  const [preview, setPreview] = useState(false);

  const change = (value: string) => {
    setContent(value);
    onValueChange?.(value);
  };
  const select = (start: number, end: number) =>
    requestAnimationFrame(() => {
      ref.current?.focus();
      ref.current?.setSelectionRange(start, end);
    });

  /** Puts marks around the selection. */
  const wrap = (before: string, after: string) => {
    const box = ref.current;
    if (!box) return;
    const [start, end] = [box.selectionStart, box.selectionEnd];
    change(content.slice(0, start) + before + content.slice(start, end) + after + content.slice(end));
    select(start + before.length, end + before.length);
  };
  /** Puts a mark at the start of every line the selection touches. */
  const prefix = (mark: (line: number) => string) => {
    const box = ref.current;
    if (!box) return;
    const start = content.lastIndexOf("\n", box.selectionStart - 1) + 1;
    const next = content.indexOf("\n", box.selectionEnd);
    const end = next === -1 ? content.length : next;
    const text = content.slice(start, end).split("\n").map((l, i) => mark(i) + l).join("\n");
    change(content.slice(0, start) + text + content.slice(end));
    select(start + text.length, start + text.length);
  };

  return (
    <div className={cn("overflow-hidden rounded-2xl border border-[var(--border-2)] bg-[var(--surface)] transition-shadow focus-within:border-[var(--blue)] focus-within:shadow-[0_0_0_3px_var(--ring)]", className)}>
      <div className="flex flex-wrap items-center justify-between gap-1 border-b border-[var(--border)] bg-[var(--surface-2)] p-1.5">
        <div className="flex">
          {TOOLS.map((t) => (
            <button key={t.name} type="button" title={t.name} aria-label={t.name} disabled={preview} onClick={() => ("wrap" in t ? wrap(...t.wrap) : prefix(t.line))} className="icon-btn h-9 w-9 rounded-[10px] hover:bg-[var(--surface-4)] disabled:opacity-40 max-sm:w-[34px]"><t.icon className="h-[18px] w-[18px]" /></button>
          ))}
        </div>
        <button type="button" className="btn btn-plain btn-sm" aria-pressed={preview} onClick={() => setPreview(!preview)}>{preview ? "Keep writing" : "Preview"}</button>
      </div>
      <textarea
        ref={ref} id={id} name={name} aria-label={id ? undefined : label} required={required} minLength={minLength} maxLength={maxLength} rows={rows} placeholder={placeholder} value={content}
        onChange={(e) => change(e.target.value)}
        // The browser can't point at a hidden box, so bring it back when it has something to say.
        onInvalid={() => { if (preview) { setPreview(false); setTimeout(() => ref.current?.reportValidity(), 50); } }}
        className={cn("block min-h-[150px] w-full resize-y bg-transparent px-4 py-3.5 text-base leading-relaxed outline-none placeholder:text-[var(--muted-2)] lg:text-[0.9375rem]", preview && "hidden")}
      />
      {preview && (
        <div className="min-h-[150px] px-4 py-3.5">
          {content.trim() ? <div className="prose-crew"><ReactMarkdown>{content}</ReactMarkdown></div> : <p className="text-[var(--muted)]">Nothing written yet.</p>}
        </div>
      )}
    </div>
  );
}
