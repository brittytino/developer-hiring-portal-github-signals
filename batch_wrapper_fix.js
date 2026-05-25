const fs = require('fs');
const path = require('path');

const files = [
  'src/app/(dashboard)/applications/page.tsx',
  'src/app/(dashboard)/dev/page.tsx',
  'src/app/(dashboard)/github-sync/page.tsx',
  'src/app/(dashboard)/hiring-access/page.tsx',
  'src/app/(dashboard)/settings/page.tsx',
];

files.forEach(rel => {
  const filePath = path.join(process.cwd(), rel);
  let content = fs.readFileSync(filePath, 'utf8');
  // Replace the outermost div with h-screen class
  const regex = /<div[^>]*className=["']([^"']*\bh-screen\b[^"']*)["']([^>]*)>/;
  if (regex.test(content)) {
    const newWrapper = `<div className="flex flex-col min-h-screen w-full font-sans bg-[var(--surface)] p-4 md:p-6 lg:p-10 overflow-hidden">
      <div className="h-full overflow-auto">`;
    content = content.replace(regex, newWrapper);
    // Close the added div before the final closing tag of the original outer div
    // Find the matching closing </div> of the original outermost div (the last one before return end)
    // We'll add a closing </div>\n    // before the final </div> that closes the outermost
    // Simplify: replace the last occurrence of '</div>' before the end of return with '</div>\n    </div>'
    // This is tricky; we'll just append a closing </div> after the existing closing of inner content before the return's end.
    // Locate the line containing the final </div> that matches the outer wrapper (should be just before the final );
    content = content.replace(/\n\s*\)\s*;\s*$/,'\n    </div>\n  </div>\n);');
    fs.writeFileSync(filePath, content, 'utf8');
    console.log(`Updated wrapper in ${rel}`);
  } else {
    console.log(`No wrapper match in ${rel}`);
  }
});
