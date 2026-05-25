const fs = require('fs');

let content = fs.readFileSync('src/components/profile/FullProfileEditModal.tsx', 'utf8');

const replacements = [
  [/bg-white dark:bg-slate-900/g, 'bg-[var(--surface)]'],
  [/bg-white dark:bg-slate-800/g, 'bg-[var(--surface-2)]'],
  [/bg-slate-50 dark:bg-slate-800/g, 'bg-[var(--surface-2)]'],
  [/bg-white/g, 'bg-[var(--surface)]'],
  
  [/border-gray-100 dark:border-slate-800/g, 'border-[var(--border)]'],
  [/border-gray-200 dark:border-slate-700/g, 'border-[var(--border)]'],
  [/border-gray-100/g, 'border-[var(--border)]'],
  [/border-gray-200/g, 'border-[var(--border)]'],

  [/text-slate-900 dark:text-white/g, 'text-[var(--text)]'],
  [/text-slate-900/g, 'text-[var(--text)]'],
  [/text-slate-700/g, 'text-[var(--text-2)]'],
  [/text-slate-600/g, 'text-[var(--text-2)]'],
  [/text-slate-500 dark:text-slate-400/g, 'text-[var(--muted-2)]'],
  [/text-slate-500/g, 'text-[var(--muted-2)]'],
  [/text-slate-400/g, 'text-[var(--muted)]'],
];

replacements.forEach(([regex, replacement]) => {
  content = content.replace(regex, replacement);
});

fs.writeFileSync('src/components/profile/FullProfileEditModal.tsx', content);
console.log("Updated FullProfileEditModal styling");
