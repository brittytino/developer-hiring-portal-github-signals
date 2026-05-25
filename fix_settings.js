const fs = require('fs');

// 1. Update page.tsx
let pageContent = fs.readFileSync('src/app/(dashboard)/settings/page.tsx', 'utf8');
pageContent = pageContent.replace(
  /<div className="min-h-screen bg-\[\#fafafa\] font-sans text-slate-900 w-full overflow-y-auto">/g, 
  '<div className="h-screen overflow-hidden p-6 md:p-8 flex flex-col w-full">'
);
fs.writeFileSync('src/app/(dashboard)/settings/page.tsx', pageContent);

// 2. Update SettingsClient.tsx
let clientContent = fs.readFileSync('src/components/profile/SettingsClient.tsx', 'utf8');

// Fix layout structure
clientContent = clientContent.replace(
  /<div className="w-full pb-8">/,
  '<div className="w-full h-full flex flex-col">'
);
clientContent = clientContent.replace(
  /<div className="max-w-\[1100px\] mx-auto p-8">/,
  '<div className="max-w-[1100px] mx-auto w-full h-full flex flex-col pb-12 overflow-y-auto pr-2">'
);

// Fix colors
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
  [/bg-gray-200/g, 'bg-[var(--border)]'],
  [/border-gray-100/g, 'border-[var(--border)]'],
  [/border-gray-200/g, 'border-[var(--border)]'],
  [/border-gray-300/g, 'border-[var(--border)]'],
  [/border-slate-100/g, 'border-[var(--border)]'],
  [/text-white/g, 'text-[var(--bg)]'],
  [/bg-[#111827]/g, 'bg-[var(--surface)] border border-[var(--border)]'], // just in case
];

replacements.forEach(([regex, replacement]) => {
  clientContent = clientContent.replace(regex, replacement);
});

fs.writeFileSync('src/components/profile/SettingsClient.tsx', clientContent);
console.log("Updated Settings files");
