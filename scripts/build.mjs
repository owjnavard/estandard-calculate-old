import { cpSync, existsSync, mkdirSync, rmSync, statSync } from 'node:fs';
import { resolve } from 'node:path';

const outputDir = resolve(process.cwd(), 'dist');
const appEntries = ['index.html', 'css', 'js', 'pages', 'assets', 'auth'];
const requiredFiles = [
  'index.html',
  'css/shared.css',
  'css/forms.css',
  'css/hub.css',
  'css/account.css',
  'js/auth.js',
  'js/state.js',
  'js/forms-view.js',
  'assets/forms/findings-plan.svg',
  'assets/forms/checklist-panel.svg',
  'assets/forms/checklist-pulley.svg',
  'assets/excel-reference/car-centers.png',
  'assets/excel-reference/image39.png',
  'assets/excel-reference/image40.png',
  'assets/excel-reference/rope-angle-double.png',
  'assets/excel-reference/rope-angle-single.png',
  'pages/login.html',
  'pages/profile.html',
  'pages/form-view.html',
  'auth/callback/index.html'
];

const missingSourceFiles = requiredFiles.filter((file) => {
  const path = resolve(process.cwd(), file);
  return !existsSync(path) || !statSync(path).isFile();
});

if (missingSourceFiles.length) {
  console.error('Build validation failed. Missing source files:');
  missingSourceFiles.forEach((file) => console.error(`- ${file}`));
  process.exit(1);
}

rmSync(outputDir, { recursive: true, force: true });
mkdirSync(outputDir, { recursive: true });
for (const entry of appEntries) {
  cpSync(resolve(process.cwd(), entry), resolve(outputDir, entry), { recursive: true });
}

const missingOutputFiles = requiredFiles.filter((file) => {
  const path = resolve(outputDir, file);
  return !existsSync(path) || !statSync(path).isFile();
});

if (missingOutputFiles.length) {
  console.error('Build validation failed. Missing deployment files:');
  missingOutputFiles.forEach((file) => console.error(`- ${file}`));
  process.exit(1);
}

console.log(`Static build ready in dist/: ${requiredFiles.length} required files verified.`);
