const fs = require('fs');

// 1. Update page.tsx
let pageContent = fs.readFileSync('src/app/(dashboard)/github-sync/page.tsx', 'utf8');
pageContent = pageContent.replace(/<div className="h-screen bg-\[\#fafafa\] p-6 lg:p-10 font-sans text-slate-900 w-full overflow-hidden">/g, 
  '<div className="h-screen overflow-hidden p-6 md:p-8">');
fs.writeFileSync('src/app/(dashboard)/github-sync/page.tsx', pageContent);

// 2. Update GitHubSyncClient.tsx
let clientContent = fs.readFileSync('src/components/profile/GitHubSyncClient.tsx', 'utf8');
// Fix layout structure
clientContent = clientContent.replace(
  /<div className="w-full h-full flex flex-col">/,
  '<div className="w-full h-full flex flex-col">'
);
clientContent = clientContent.replace(
  /<div className="max-w-\[1200px\] mx-auto w-full flex flex-col h-full space-y-6">/,
  '<div className="max-w-[1200px] mx-auto w-full flex flex-col h-full space-y-6 overflow-y-auto pr-2 pb-12">'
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
  [/border-gray-100/g, 'border-[var(--border)]'],
  [/border-gray-200/g, 'border-[var(--border)]'],
  [/border-gray-50/g, 'border-[var(--border)]'],
  [/text-white/g, 'text-[var(--bg)]'],
];

replacements.forEach(([regex, replacement]) => {
  clientContent = clientContent.replace(regex, replacement);
});
fs.writeFileSync('src/components/profile/GitHubSyncClient.tsx', clientContent);
console.log("Updated GitHub Sync files");
