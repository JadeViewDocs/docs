import { execFileSync } from 'node:child_process';

const base = process.argv[2];
if (!/^[0-9a-f]{40}$/i.test(base ?? '')) {
  throw new Error('Expected the pull request base commit SHA');
}

const gitPaths = (...args) => execFileSync('git', args, { encoding: 'utf8' }).split('\0').filter(Boolean);
const changed = gitPaths('diff', '--name-only', '-z', '--no-renames', base, 'HEAD', '--', 'docs/blog');
const atHead = new Set(gitPaths('ls-tree', '-r', '--name-only', '-z', 'HEAD', '--', 'docs/blog'));
const stems = new Set(changed.filter((file) => file.endsWith('.md')).map((file) => file.replace(/(?:\.en-US)?\.md$/, '')));

let missing = 0;
for (const stem of stems) {
  const zh = stem + '.md';
  const en = stem + '.en-US.md';
  if (atHead.has(zh) === atHead.has(en)) continue;
  console.error('Missing blog locale: ' + JSON.stringify(atHead.has(zh) ? en : zh));
  missing++;
}
if (missing) process.exitCode = 1;
else console.log(`Blog locale check passed (${stems.size} changed article pairs).`);
