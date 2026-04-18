"use client";

import { Bold, Italic, List, ListOrdered, Link as LinkIcon, Quote } from "lucide-react";
import { useRef, useState } from "react";
import { cn } from "@/lib/utils";

interface MarkdownEditorProps {
  name: string;
  placeholder?: string;
  required?: boolean;
  rows?: number;
  className?: string;
  defaultValue?: string;
}

export function MarkdownEditor({
  name,
  placeholder,
  required,
  rows = 6,
  className,
  defaultValue = "",
}: MarkdownEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [content, setContent] = useState(defaultValue);

  const insertFormat = (prefix: string, suffix: string = "") => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = textarea.value;

    const before = text.substring(0, start);
    const selection = text.substring(start, end);
    const after = text.substring(end);

    const newText = before + prefix + selection + suffix + after;
    setContent(newText);
    textarea.value = newText;
    
    // Restore focus and selection
    setTimeout(() => {
        textarea.focus();
        textarea.setSelectionRange(start + prefix.length, end + prefix.length);
    }, 0);
  };

  return (
    <div className={cn("border rounded-md overflow-hidden bg-[var(--surface-2)]", className)}>
      <div className="flex items-center gap-1 p-2 border-b bg-[var(--surface-3)]">
        <ToolbarButton
          icon={Bold}
          label="Bold"
          onClick={() => insertFormat("**", "**")}
        />
        <ToolbarButton
          icon={Italic}
          label="Italic"
          onClick={() => insertFormat("*", "*")}
        />
        <div className="w-px h-4 bg-[var(--border)] mx-1" />
        <ToolbarButton
          icon={List}
          label="Bullet List"
          onClick={() => insertFormat("- ")}
        />
        <ToolbarButton
          icon={ListOrdered}
          label="Numbered List"
          onClick={() => insertFormat("1. ")}
        />
        <div className="w-px h-4 bg-[var(--border)] mx-1" />
        <ToolbarButton
          icon={LinkIcon}
          label="Link"
          onClick={() => insertFormat("[", "](url)")}
        />
        <ToolbarButton
          icon={Quote}
          label="Quote"
          onClick={() => insertFormat("> ")}
        />
      </div>
      <textarea
        ref={textareaRef}
        name={name}
        required={required}
        rows={rows}
        placeholder={placeholder}
        className="w-full p-3 bg-transparent resize-y outline-none min-h-[150px]"
        value={content}
        onChange={(e) => setContent(e.target.value)}
      />
    </div>
  );
}

function ToolbarButton({
  icon: Icon,
  label,
  onClick,
}: {
  icon: any;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      className="p-1.5 rounded hover:bg-[var(--surface-4)] text-[var(--muted-2)] hover:text-[var(--text)] transition-colors"
    >
      <Icon className="h-4 w-4" />
    </button>
  );
}
