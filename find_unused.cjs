const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const coreSrcDir = path.join(__dirname, 'packages/core/src');
const allFiles = execSync(`find ${coreSrcDir} -type f -name "*.ts"`).toString().split('\n').filter(Boolean);

for (const file of allFiles) {
  const content = fs.readFileSync(file, 'utf-8');
  const regex = /export\s+(?:interface|class)\s+([A-Za-z0-9_]+)/g;
  let match;
  while ((match = regex.exec(content)) !== null) {
    const exp = match[1];
    // search for this export in apps/ and packages/
    // excluding the file itself
    const cmd = `grep -rw "${exp}" apps packages | grep -v "${file}" | wc -l`;
    try {
      const count = parseInt(execSync(cmd, { shell: true }).toString().trim());
      if (count === 0) {
        console.log(`Unused export: ${exp} in ${file}`);
      }
    } catch (e) {
      // grep returns 1 if no match found
      console.log(`Unused export: ${exp} in ${file}`);
    }
  }
}
