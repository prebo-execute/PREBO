import fs from 'node:fs';
import path from 'node:path';

function getAllFiles(dirPath: string, arrayOfFiles: string[] = []): string[] {
  const files = fs.readdirSync(dirPath);

  files.forEach(function (file) {
    const fullPath = path.join(dirPath, file);
    if (fs.statSync(fullPath).isDirectory()) {
      arrayOfFiles = getAllFiles(fullPath, arrayOfFiles);
    } else {
      if (file.endsWith('.tsx') || file.endsWith('.ts') || file.endsWith('.html')) {
        arrayOfFiles.push(fullPath);
      }
    }
  });

  return arrayOfFiles;
}

const initialTestIds: string[] = JSON.parse(fs.readFileSync('initial-test-ids.json', 'utf-8'));
const files = getAllFiles('src');
files.push('index.html');

const foundTestIds = new Set<string>();

files.forEach(file => {
  const content = fs.readFileSync(file, 'utf-8');
  const matches = content.matchAll(/data-testid=["']([^"']+)["']/g);
  for (const match of matches) {
    foundTestIds.add(match[1]);
  }
});

console.log(`Total baseline test IDs required: ${initialTestIds.length}`);
console.log(`Total unique test IDs found in code: ${foundTestIds.size}`);

const missing: string[] = [];
for (const id of initialTestIds) {
  if (!foundTestIds.has(id)) {
    missing.push(id);
  }
}

if (missing.length > 0) {
  console.error(`\n❌ ERROR: ${missing.length} data-testid values are missing!`);
  missing.forEach(id => console.error(` - ${id}`));
  process.exit(1);
} else {
  console.log(`\n✅ SUCCESS: All ${initialTestIds.length} required data-testid values are preserved with 100% fidelity!`);
}
