// Verify that relative local links in repository Markdown files resolve inside the repo.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, isAbsolute, join, relative, resolve } from 'node:path';

const DEFAULT_TARGETS = [
  'README.md',
  'AGENTS.md',
  'PROVENANCE.md',
  'CHANGELOG.md',
  'docs',
  '.agents',
];

const EXTERNAL_SCHEME = /^[a-zA-Z][a-zA-Z0-9+.-]*:/;

function stripFencedCodeBlocks(markdown) {
  const lines = markdown.split(/\r?\n/);
  const kept = [];
  let fenceChar = null;
  let fenceLength = 0;

  for (const line of lines) {
    const match = line.match(/^\s{0,3}(`{3,}|~{3,})(.*)$/);
    if (!fenceChar) {
      if (match && !(match[1][0] === '`' && match[2].includes('`'))) {
        fenceChar = match[1][0];
        fenceLength = match[1].length;
        continue;
      }
      kept.push(line);
      continue;
    }
    if (match && match[1][0] === fenceChar && match[1].length >= fenceLength && match[2].trim() === '') {
      fenceChar = null;
      fenceLength = 0;
    }
  }
  return kept.join('\n');
}

function maskInlineCode(text) {
  // Replace inline code spans per paragraph so link labels like [`file`](path) still parse,
  // links inside code spans like `[label](missing.md)` are ignored, and an unclosed backtick
  // cannot mask later paragraphs.
  return text
    .split(/\n{2,}/)
    .map(paragraph => paragraph.replace(/(`+)([\s\S]*?)\1/g, 'CODE'))
    .join('\n\n');
}

function parseLinkTarget(rawDestination) {
  const trimmed = rawDestination.trim();
  if (!trimmed) return null;
  let destination;
  if (trimmed.startsWith('<')) {
    const closing = trimmed.indexOf('>');
    if (closing === -1) return null;
    destination = trimmed.slice(1, closing).trim();
  } else {
    destination = trimmed.split(/\s+/)[0];
  }
  if (!destination || destination.startsWith('#') || destination.startsWith('//') || EXTERNAL_SCHEME.test(destination)) {
    return null;
  }
  const withoutFragment = destination.split('#')[0].split('?')[0];
  if (!withoutFragment) return null;
  try {
    return decodeURIComponent(withoutFragment);
  } catch {
    return withoutFragment;
  }
}

export function extractRelativeLinks(markdown) {
  const cleaned = maskInlineCode(stripFencedCodeBlocks(markdown));
  const links = [];
  const pattern = /!?\[[^\]]*\]\(([^)\n]+)\)/g;
  for (const match of cleaned.matchAll(pattern)) {
    const target = parseLinkTarget(match[1]);
    if (target) links.push(target);
  }
  return links;
}

export function collectMarkdownFiles(rootDir, targets = DEFAULT_TARGETS) {
  const root = resolve(rootDir);
  const found = [];

  const walk = (absPath) => {
    const stat = statSync(absPath);
    if (stat.isFile()) {
      if (absPath.endsWith('.md')) {
        found.push(relative(root, absPath).replaceAll('\\', '/'));
      }
      return;
    }
    if (!stat.isDirectory()) return;
    for (const entry of readdirSync(absPath, { withFileTypes: true })) {
      if (entry.name === '.git' || entry.name === 'node_modules') continue;
      walk(join(absPath, entry.name));
    }
  };

  for (const target of targets) {
    const absTarget = resolve(root, target);
    if (existsSync(absTarget)) walk(absTarget);
  }
  return found.sort();
}

export function checkMarkdownLinks(rootDir, relativeFiles = collectMarkdownFiles(rootDir)) {
  const root = resolve(rootDir);
  const errors = [];

  for (const file of relativeFiles) {
    const absFile = resolve(root, file);
    if (!existsSync(absFile)) {
      errors.push(`${file}: markdown file not found`);
      continue;
    }
    const content = readFileSync(absFile, 'utf8');
    const fileDir = dirname(absFile);

    for (const target of extractRelativeLinks(content)) {
      const resolved = resolve(fileDir, target);
      const relToRoot = relative(root, resolved);
      if (relToRoot.startsWith('..') || isAbsolute(relToRoot)) {
        errors.push(`${file}: link "${target}" escapes repository root`);
        continue;
      }
      if (!existsSync(resolved)) {
        const display = relToRoot.replaceAll('\\', '/');
        errors.push(`${file}: broken local link "${target}" (missing ${display})`);
      }
    }
  }
  return errors;
}
