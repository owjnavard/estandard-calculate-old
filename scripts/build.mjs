import { existsSync, statSync } from 'node:fs';
import { resolve } from 'node:path';

const requiredFiles = [
  'index.html',
  'css/shared.css',
  'css/forms.css',
  'js/forms-view.js',
  'assets/forms/findings-plan.svg'
];

const missingFiles = requiredFiles.filter((file) => {
  const path = resolve(process.cwd(), file);
  return !existsSync(path) || !statSync(path).isFile();
});

if (missingFiles.length) {
  console.error('Build validation failed. Missing files:');
  missingFiles.forEach((file) => console.error(`- ${file}`));
  process.exit(1);
}

console.log(`Static build ready: ${requiredFiles.length} required files verified.`);
