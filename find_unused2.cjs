const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const rootDir = __dirname;
const coreSrcDir = path.join(rootDir, 'packages/core/src');
const allFiles = execSync(`find ${coreSrcDir} -type f -name "*.ts"`).toString().split('\n').filter(Boolean);

for (const file of allFiles) {
  const content = fs.readFileSync(file, 'utf-8');
  const regex = /export\s+(?:interface|class)\s+([A-Za-z0-9_]+)/g;
  let match;
  while ((match = regex.exec(content)) !== null) {
    const exp = match[1];
    // Find absolute path of apps and packages
    const appsDir = path.join(rootDir, 'apps');
    const packagesDir = path.join(rootDir, 'packages');
    
    // search for this export in apps/ and packages/
    // passing the exact word
    const cmd = `grep -rw "\\b${exp}\\b" ${appsDir} ${packagesDir} | grep -v "${file}" | wc -l`;
    try {
      const count = parseInt(execSync(cmd, { shell: true }).toString().trim());
      if (count === 0) {
        console.log(`Unused export: ${exp} in ${file}`);
      }
    } catch (e) {
      console.log(`Unused export: ${exp} in ${file}`);
    }
  }
}
