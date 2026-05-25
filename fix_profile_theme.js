const fs = require('fs');
let content = fs.readFileSync('src/components/profile/ProfilePageClient.tsx', 'utf8');

const replacements = [
  [/bg-white/g, 'bg-[var(--surface)]'],
  [/text-slate-900/g, 'text-[var(--text)]'],
  [/text-slate-600/g, 'text-[var(--text-2)]'],
  [/text-slate-500/g, 'text-[var(--muted-2)]'],
  [/text-slate-400/g, 'text-[var(--muted)]'],
  [/bg-slate-50/g, 'bg-[var(--surface-2)]'],
  [/bg-gray-50/g, 'bg-[var(--surface-2)]'],
  [/border-gray-100/g, 'border-[var(--border)]'],
  [/border-gray-200/g, 'border-[var(--border)]'],
  [/bg-\[\#fafafa\]/g, 'bg-[var(--bg)]'],
];

replacements.forEach(([regex, replacement]) => {
  content = content.replace(regex, replacement);
});

fs.writeFileSync('src/components/profile/ProfilePageClient.tsx', content);
console.log("Updated ProfilePageClient.tsx");
