const fs = require('fs');
let content = fs.readFileSync('src/app/(dashboard)/dev/page.tsx', 'utf8');

// Replace the end tags
content = content.replace(
  /      <\/div>\n    <\/div>\n  \);\n}/,
  '      </div>\n    </div>\n    </div>\n  );\n}'
);

fs.writeFileSync('src/app/(dashboard)/dev/page.tsx', content);
