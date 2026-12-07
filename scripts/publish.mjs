import { copyFileSync, cpSync, existsSync, mkdirSync, readdirSync, realpathSync, renameSync, rmSync, statSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const distDir = path.join(repoRoot, 'dist');
const backendTarget = process.env.DOOKY_BACKEND_DIR || '\\\\JEFFERSHIZZLE-D\\Dotcoms E\\dookydetective\\backend';

const backendCopies = [
  '.env.development',
  '.env.example',
  '.env.production',
  '.gitignore',
  'DOOKY_WORKFLOW.md',
  'README.md',
  'dooky-book.png',
  'dookydetective.code-workspace',
  'favicon.svg',
  'index.html',
  'metadata.json',
  'package-lock.json',
  'package.json',
  'public',
  'scripts',
  'server.ts',
  'src',
  'tsconfig.json',
  'vite.config.ts',
];

const replaceBeforeCopy = [
  'public',
  'scripts',
  'src',
];

const preserveOnTarget = [
  '.env',
  'node_modules',
];

function parseArgs(argv) {
  const args = {};
  for (let index = 0; index < argv.length; index += 1) {
    const value = argv[index];
    if (!value.startsWith('--')) {
      continue;
    }

    const key = value.slice(2);
    const next = argv[index + 1];
    if (!next || next.startsWith('--')) {
      args[key] = true;
      continue;
    }

    args[key] = next;
    index += 1;
  }

  return args;
}

function runBuild() {
  console.log('Building Dooky Detective...');
  const result = process.platform === 'win32'
    ? spawnSync('cmd.exe', ['/d', '/s', '/c', 'npm run build'], { cwd: repoRoot, stdio: 'inherit' })
    : spawnSync('npm', ['run', 'build'], { cwd: repoRoot, stdio: 'inherit' });

  if (result.status !== 0) {
    throw new Error(`Dooky Detective build failed with exit code ${result.status ?? 1}`);
  }
}

function copyIfPresent(sourcePath, targetPath) {
  if (!existsSync(sourcePath)) {
    return;
  }

  cpSync(sourcePath, targetPath, { recursive: true, force: true, dereference: true });
}

function publishSite(indexFile) {
  const targetDist = path.join(backendTarget, 'dist');
  mkdirSync(targetDist, { recursive: true });

  // Keep earlier bundles available for pages that were opened before this publish.
  for (const name of readdirSync(distDir)) {
    if (name === 'index.html') continue;
    copyIfPresent(path.join(distDir, name), path.join(targetDist, name));
  }

  // Switch the live HTML only after the new assets have arrived.
  const stagedIndex = path.join(targetDist, `.index-${randomUUID()}.html`);
  try {
    copyFileSync(indexFile, stagedIndex);
    renameSync(stagedIndex, path.join(targetDist, 'index.html'));
  } finally {
    rmSync(stagedIndex, { force: true });
  }
}

function syncBackendSource() {
  mkdirSync(backendTarget, { recursive: true });
  const resolvedTarget = realpathSync(backendTarget);
  if (!path.relative(realpathSync(repoRoot), resolvedTarget)) {
    throw new Error('The publish destination must be separate from the source repository.');
  }

  for (const relativePath of replaceBeforeCopy) {
    const targetPath = path.join(resolvedTarget, relativePath);
    if (existsSync(targetPath)) {
      if (path.relative(resolvedTarget, realpathSync(targetPath)) !== relativePath) {
        throw new Error(`Refusing to replace a linked deployment directory: ${targetPath}`);
      }
      rmSync(targetPath, { recursive: true, force: true });
    }
  }

  for (const relativePath of backendCopies) {
    if (preserveOnTarget.includes(relativePath)) {
      continue;
    }

    copyIfPresent(path.join(repoRoot, relativePath), path.join(backendTarget, relativePath));
  }
}

function main() {
  const args = parseArgs(process.argv.slice(2));

  if (!args['skip-build']) {
    runBuild();
  }

  const indexFile = path.join(distDir, 'index.html');
  if (!statSync(indexFile, { throwIfNoEntry: false })?.isFile()) {
    throw new Error(`Missing ${indexFile}. Build Dooky Detective first.`);
  }

  console.log(`Syncing Dooky Detective backend source to ${backendTarget}...`);
  syncBackendSource();
  console.log('Publishing the gallery to the home server...');
  publishSite(indexFile);

  console.log('Dooky Detective publish complete.');
}

main();
