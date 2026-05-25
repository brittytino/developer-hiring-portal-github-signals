const fs = require('fs');
let content = fs.readFileSync('src/app/(dashboard)/dev/page.tsx', 'utf8');

// 1. Layout Fix
content = content.replace(
  /<div className="w-full h-full font-sans pb-8">/,
  '<div className="h-screen w-full font-sans overflow-hidden flex flex-col">\n      <div className="h-full overflow-auto space-y-6 pb-12 p-6 lg:p-10">'
);
content = content.replace(
  /<div className="max-w-\[1400px\] mx-auto space-y-6">/,
  '<div className="max-w-[1400px] mx-auto space-y-6">'
);

// Close the outer div at the end of the file
content = content.replace(/      <\/div>\n    <\/div>\n  \);\n}$/, '      </div>\n    </div>\n    </div>\n  );\n}');

// 2. Dark Mode variables for panels
content = content.replace(/bg-white/g, 'bg-[var(--surface)]');
content = content.replace(/bg-gray-50/g, 'bg-[var(--surface-2)]');
content = content.replace(/border-gray-100/g, 'border-[var(--border)]');
content = content.replace(/border-gray-200/g, 'border-[var(--border)]');

// text colors
content = content.replace(/text-slate-900/g, 'text-[var(--text)]');
content = content.replace(/text-slate-700/g, 'text-[var(--text-2)]');
content = content.replace(/text-slate-600/g, 'text-[var(--text-2)]');
content = content.replace(/text-slate-500/g, 'text-[var(--muted-2)]');
content = content.replace(/text-slate-400/g, 'text-[var(--muted)]');
content = content.replace(/text-slate-300/g, 'text-[var(--muted)]');

// bg-slate-900 -> bg-[var(--text)] text-[var(--bg)]
content = content.replace(/bg-slate-900/g, 'bg-[var(--text)] text-[var(--bg)]');

// Modify Streak Card to use GH Chart image
const oldStreak = `              {/* Weekly heat map styled to match perfectly */}
              <div className="flex flex-col gap-1.5">
                <div className="flex justify-between text-[10px] font-bold text-[var(--muted)] px-1">
                  <span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span><span>Sun</span>
                </div>
                <div className="grid grid-cols-7 gap-1.5">
                  {Array.from({ length: 28 }).map((_, idx) => {
                    const level = contributionData[idx] ?? 0;
                    const bgClass = 
                      level === 0 ? "bg-gray-100" :
                      level === 1 ? "bg-green-200" :
                      level === 2 ? "bg-green-400" :
                      "bg-green-500";
                    return (
                      <div key={idx} className={cn("aspect-square rounded-[4px] transition-colors", bgClass)} />
                    );
                  })}
                </div>
              </div>`;

const newStreak = `              {/* GitHub Heatmap */}
              <div className="flex flex-col gap-1.5 w-full overflow-hidden mt-2">
                {profile?.githubUsername ? (
                  <div className="w-full bg-[var(--surface-2)] rounded-xl p-3 border border-[var(--border)] overflow-x-auto no-scrollbar">
                     <img 
                       src={\`https://ghchart.rshah.org/22c55e/\${profile.githubUsername}\`} 
                       alt="GitHub Heatmap" 
                       className="min-w-[400px] h-24 object-cover dark:opacity-80" 
                     />
                  </div>
                ) : (
                  <div className="p-4 bg-[var(--surface-2)] border border-[var(--border)] rounded-xl text-center text-[12px] font-bold text-[var(--muted-2)]">
                    Connect GitHub to see your contribution heatmap!
                  </div>
                )}
              </div>`;

content = content.replace(oldStreak, newStreak);

// Make sharable icon link work correctly (in Profile Card)
content = content.replace(
  /<Link href="\/profile" className="flex items-center gap-1.5 text-\[13px\] font-semibold text-\[var\(--muted-2\)\] hover:text-\[var\(--text\)\]">\s*<ExternalLink className="w-4 h-4" \/> View Full Profile\s*<\/Link>/,
  `{profile?.githubUsername ? (
                  <a href={\`https://github.com/\${profile.githubUsername}\`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-[13px] font-semibold text-[var(--muted-2)] hover:text-[var(--text)]">
                    <ExternalLink className="w-4 h-4" /> View GitHub Profile
                  </a>
                ) : (
                  <Link href="/profile" className="flex items-center gap-1.5 text-[13px] font-semibold text-[var(--muted-2)] hover:text-[var(--text)]">
                    <ExternalLink className="w-4 h-4" /> View Full Profile
                  </Link>
                )}`
);

fs.writeFileSync('src/app/(dashboard)/dev/page.tsx', content);
console.log("Updated Dev Dashboard");
