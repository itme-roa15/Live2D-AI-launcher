const fs = require('fs');
const path = require('path');

const brainDir = '/home/roa/.gemini/antigravity-cli/brain';
const targetFiles = [
  'AudioDebugger.tsx',
  'SileroVadProvider.ts',
  'Live2dAvatar.tsx',
  'AvatarRenderer.ts',
  'HttpAsrProvider.ts',
  'ChatStreamView.tsx'
];

const fileStates = {}; // Map of target file basename -> content

function getDirectories(srcpath) {
  return fs.readdirSync(srcpath)
    .map(file => path.join(srcpath, file))
    .filter(path => fs.statSync(path).isDirectory());
}

const dirs = getDirectories(brainDir);
for (const dir of dirs) {
  const logPath = path.join(dir, '.system_generated/logs/transcript_full.jsonl');
  if (fs.existsSync(logPath)) {
    const lines = fs.readFileSync(logPath, 'utf-8').split('\n');
    for (const line of lines) {
      if (!line.trim()) continue;
      try {
        const obj = JSON.parse(line);
        if (obj.tool_calls) {
          for (const call of obj.tool_calls) {
            if (call.name === 'default_api:write_to_file' || call.name === 'write_to_file') {
              const target = call.args.TargetFile;
              for (const tf of targetFiles) {
                if (target && target.endsWith(tf)) {
                  // We only capture write_to_file here to get the full initial content
                  // Since replace_file_content is tricky to apply, hopefully we can just get the whole file.
                  if (!fileStates[tf]) fileStates[tf] = [];
                  fileStates[tf].push({
                    ts: obj.step_index, // or we can use step_index + dir as a proxy for time
                    content: call.args.CodeContent,
                    fullPath: target
                  });
                }
              }
            }
          }
        }
      } catch(e) {}
    }
  }
}

for (const tf of targetFiles) {
  if (fileStates[tf] && fileStates[tf].length > 0) {
    // Just take the last one found. (This might not have diffs applied, but it's a start)
    const latest = fileStates[tf][fileStates[tf].length - 1];
    console.log(`Recovering ${tf} to ${latest.fullPath}`);
    fs.mkdirSync(path.dirname(latest.fullPath), { recursive: true });
    fs.writeFileSync(latest.fullPath, latest.content);
  } else {
    console.log(`Could not find recovery for ${tf}`);
  }
}
