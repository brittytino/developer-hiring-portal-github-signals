"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { normalizeSkill } from "@/lib/scoring";

const MAX_SKILLS = 50;
const POPULAR = [
  "JavaScript", "TypeScript", "React", "Next.js", "Node.js", "Python", "Go", "Rust", "Java", "C++", "C#", "Ruby", "PHP",
  "Swift", "Kotlin", "SQL", "PostgreSQL", "MongoDB", "Docker", "Kubernetes", "AWS", "GraphQL", "Tailwind CSS",
];

/** Type and press Enter, or tap a suggestion. The same skill spelled two ways is only added once. */
export function SkillsInput({ id, value, onChange, suggestions = [], max = MAX_SKILLS }: { id: string; value: string[]; onChange: (skills: string[]) => void; max?: number; /** Offered first, e.g. languages found on GitHub. */ suggestions?: string[] }) {
  const [text, setText] = useState("");
  const have = new Set(value.map(normalizeSkill));

  const add = (raw: string) => {
    const next = [...value];
    const seen = new Set(have);
    for (const part of raw.split(",")) {
      const skill = part.trim().slice(0, 60);
      const key = normalizeSkill(skill);
      if (!key || seen.has(key) || next.length >= max) continue;
      seen.add(key);
      next.push(skill);
    }
    if (next.length !== value.length) onChange(next);
    setText("");
  };

  const typed = text.trim().toLowerCase();
  const offered = [...new Set([...suggestions, ...POPULAR])]
    .filter((s) => !have.has(normalizeSkill(s)) && (!typed || s.toLowerCase().includes(typed)))
    .slice(0, 8);

  return (
    <div>
      {value.length > 0 && (
        <ul className="mb-3 flex flex-wrap gap-2">
          {value.map((skill) => (
            <li key={skill} className="tag gap-1 py-1 pr-1 text-sm">
              {skill}
              <button type="button" onClick={() => onChange(value.filter((s) => s !== skill))} aria-label={`Remove ${skill}`} className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--muted)] hover:bg-[var(--surface-4)] hover:text-[var(--text)]">
                <X className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <input
        id={id}
        className="field"
        value={text}
        onChange={(e) => (e.target.value.includes(",") ? add(e.target.value) : setText(e.target.value))}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            add(text);
          } else if (e.key === "Backspace" && !text && value.length) {
            onChange(value.slice(0, -1));
          }
        }}
        onBlur={(e) => {
          // A tapped suggestion replaces what was typed instead of adding both.
          if (!e.relatedTarget?.closest("[data-suggestion]")) add(text);
        }}
        placeholder="Type a skill and press Enter"
        autoComplete="off"
        enterKeyHint="done"
      />
      {offered.length > 0 && value.length < max && (
        <div className="mt-3 flex flex-wrap gap-2">
          {offered.map((s) => (
            <button key={s} type="button" data-suggestion onClick={() => add(s)} className="chip" aria-label={`Add ${s}`}>
              {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
