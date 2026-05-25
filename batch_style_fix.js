const fs = require('fs');
const path = require('path');

const files = [
  'src/app/(dashboard)/layout.tsx',
  'src/app/(dashboard)/applications/page.tsx',
  'src/app/(dashboard)/dev/page.tsx',
  'src/app/(dashboard)/github-sync/page.tsx',
  'src/app/(dashboard)/hiring-access/page.tsx',
  'src/app/(dashboard)/profile/page.tsx',
  'src/app/(dashboard)/settings/page.tsx',
  'src/components/profile/candidate-card.tsx',
  'src/components/profile/FullProfileEditModal.tsx',
  'src/components/profile/GitHubSyncClient.tsx',
  'src/components/profile/ProfileEditModal.tsx',
  'src/components/profile/ProfilePageClient.tsx',
  'src/components/profile/ResumeUploadCard.tsx',
  'src/components/profile/ResumeViewerDialog.tsx',
  'src/components/profile/SettingsClient.tsx',
  'src/components/profile/SyncGitHubButton.tsx',
];

const replacements = [
  // Layout wrappers
  [/h-screen\s+bg-\[#fafafa\]/g, 'flex flex-col min-h-screen bg-[var(--surface)]'],
  [/h-screen\s+bg-\[#fff\]/g, 'flex flex-col min-h-screen bg-[var(--surface)]'],
  [/bg-\[#fafafa\]/g, 'bg-[var(--surface)]'],
  [/bg-\[#fff\]/g, 'bg-[var(--surface)]'],
  // Background colors
  [/bg-white/g, 'bg-[var(--surface)]'],
  [/bg-slate-50/g, 'bg-[var(--surface-2)]'],
  [/bg-gray-50/g, 'bg-[var(--surface-2)]'],
  [/bg-gray-100/g, 'bg-[var(--border)]'],
  [/bg-gray-200/g, 'bg-[var(--surface-2)]'],
  [/dark:bg-slate-900/g, ''],
  [/dark:bg-slate-800/g, ''],
  [/dark:bg-gray-800/g, ''],
  // Text colors
  [/text-slate-900/g, 'text-[var(--text)]'],
  [/text-slate-700/g, 'text-[var(--text-2)]'],
  [/text-slate-600/g, 'text-[var(--text-2)]'],
  [/text-slate-500/g, 'text-[var(--muted-2)]'],
  [/text-slate-400/g, 'text-[var(--muted)]'],
  [/dark:text-white/g, 'text-[var(--text)]'],
  [/dark:text-slate-200/g, 'text-[var(--muted)]'],
  // Border colors
  [/border-gray-100/g, 'border-[var(--border)]'],
  [/border-gray-200/g, 'border-[var(--border)]'],
  [/border-gray-300/g, 'border-[var(--border)]'],
  [/dark:border-slate-800/g, ''],
  [/dark:border-slate-700/g, ''],
];

files.forEach((relative) => {
  const filePath = path.join(process.cwd(), relative);
  let content = fs.readFileSync(filePath, 'utf8');
  replacements.forEach(([regex, rep]) => {
    content = content.replace(regex, rep);
  });
  // Ensure root wrappers have overflow-auto for scrolling
  content = content.replace(/className="([^"]*)"/g, (match, cls) => {
    // add overflow-auto to main container if not present
    if (cls.includes('min-h-screen') && !cls.includes('overflow-auto')) {
      return `className="${cls} overflow-auto"`;
    }
    return match;
  });
  fs.writeFileSync(filePath, content, 'utf8');
  console.log(`Updated ${relative}`);
});
