const fs = require('fs');

let clientContent = fs.readFileSync('src/components/profile/ProfilePageClient.tsx', 'utf8');

const replacements = [
  [/bg-white/g, 'bg-[var(--surface)]'],
  [/text-slate-900/g, 'text-[var(--text)]'],
  [/text-slate-700/g, 'text-[var(--text-2)]'],
  [/text-slate-600/g, 'text-[var(--text-2)]'],
  [/text-slate-500/g, 'text-[var(--muted-2)]'],
  [/text-slate-400/g, 'text-[var(--muted)]'],
  [/bg-slate-900/g, 'bg-[var(--text)] text-[var(--bg)]'],
  [/bg-slate-50/g, 'bg-[var(--surface-2)]'],
  [/bg-gray-50/g, 'bg-[var(--surface-2)]'],
  [/bg-gray-100/g, 'bg-[var(--border)]'],
  [/border-gray-100/g, 'border-[var(--border)]'],
  [/border-gray-200/g, 'border-[var(--border)]'],
  [/border-gray-50/g, 'border-[var(--border)]'],
  [/text-white/g, 'text-[var(--bg)]'],
];

replacements.forEach(([regex, replacement]) => {
  clientContent = clientContent.replace(regex, replacement);
});
fs.writeFileSync('src/components/profile/ProfilePageClient.tsx', clientContent);
console.log("Updated ProfilePageClient styling");
