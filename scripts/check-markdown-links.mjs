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
const OPTIONAL_TITLE_TAIL = /^(?:\s+(?:"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\((?:\\.|[^()\\])*\)))?\s*$/;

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

function normalizeLocalTarget(rawDestination) {
  const destination = rawDestination.trim().replace(/\\([()\\])/g, '$1');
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

function readAngleDestination(text, start) {
  let i = start + 1;
  while (i < text.length && text[i] !== '\n') {
    if (text[i] === '\\' && i + 1 < text.length) {
      i += 2;
      continue;
    }
    if (text[i] === '>') {
      return { destination: text.slice(start + 1, i), nextIndex: i + 1 };
    }
    i++;
  }
  return null;
}

function readInlineLinkDestination(text, start) {
  let i = start;
  while (i < text.length && (text[i] === ' ' || text[i] === '\t')) i++;
  if (i >= text.length || text[i] === '\n') return null;

  let destination;
  if (text[i] === '<') {
    const parsed = readAngleDestination(text, i);
    if (!parsed) return null;
    destination = parsed.destination;
    i = parsed.nextIndex;
  } else {
    const destStart = i;
    let parenDepth = 0;
    while (i < text.length && text[i] !== '\n') {
      const ch = text[i];
      if (ch === '\\' && i + 1 < text.length) {
        i += 2;
        continue;
      }
      if (ch === '(') {
        parenDepth++;
        i++;
        continue;
      }
      if (ch === ')') {
        if (parenDepth === 0) break;
        parenDepth--;
        i++;
        continue;
      }
      if ((ch === ' ' || ch === '\t') && parenDepth === 0) break;
      i++;
    }
    if (parenDepth !== 0) return null;
    destination = text.slice(destStart, i);
  }

  const tailStart = i;
  // Advance past optional link title to the matching closing parenthesis.
  let quote = null;
  let titleParenDepth = 0;
  while (i < text.length && text[i] !== '\n') {
    const ch = text[i];
    if (ch === '\\' && i + 1 < text.length) {
      i += 2;
      continue;
    }
    if (quote) {
      if (ch === quote) quote = null;
      i++;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      i++;
      continue;
    }
    if (ch === '(') {
      titleParenDepth++;
      i++;
      continue;
    }
    if (ch === ')') {
      if (titleParenDepth === 0) {
        const tail = text.slice(tailStart, i);
        if (!OPTIONAL_TITLE_TAIL.test(tail)) return null;
        return { destination, nextIndex: i + 1 };
      }
      titleParenDepth--;
    }
    i++;
  }
  return null;
}

function hasMatchingOpenBracket(text, closeBracketIndex) {
  const paragraphStart = text.lastIndexOf('\n\n', closeBracketIndex);
  const floor = paragraphStart === -1 ? 0 : paragraphStart + 2;
  let depth = 1;
  for (let i = closeBracketIndex - 1; i >= floor; i--) {
    if (text[i] === ']') depth++;
    else if (text[i] === '[') {
      depth--;
      if (depth === 0) return true;
    }
  }
  return false;
}

function extractInlineLinks(text) {
  const links = [];
  let i = 0;
  while (i < text.length) {
    const marker = text.indexOf('](', i);
    if (marker === -1) break;
    if (hasMatchingOpenBracket(text, marker)) {
      const parsed = readInlineLinkDestination(text, marker + 2);
      if (parsed) {
        const target = normalizeLocalTarget(parsed.destination);
        if (target) links.push(target);
        i = parsed.nextIndex;
        continue;
      }
    }
    i = marker + 2;
  }
  return links;
}

function parseReferenceDestinationLine(rest) {
  const trimmed = rest.trim();
  if (!trimmed) return null;
  let destination;
  let tail;
  if (trimmed.startsWith('<')) {
    const parsed = readAngleDestination(trimmed, 0);
    if (!parsed) return null;
    destination = parsed.destination;
    tail = trimmed.slice(parsed.nextIndex);
  } else {
    const spaceIndex = trimmed.search(/\s/);
    if (spaceIndex === -1) {
      destination = trimmed;
      tail = '';
    } else {
      destination = trimmed.slice(0, spaceIndex);
      tail = trimmed.slice(spaceIndex);
    }
  }
  if (!OPTIONAL_TITLE_TAIL.test(tail)) return null;
  return normalizeLocalTarget(destination);
}

function extractReferenceLinks(text) {
  const links = [];
  const lines = text.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const match = lines[i].match(/^\s{0,3}\[([^\]]+)\]:(.*)$/);
    if (!match) continue;
    const label = match[1].trim();
    // Skip Markdown footnote definitions like [^1]: Note text.
    if (!label || label.startsWith('^')) continue;
    let rest = match[2].trim();
    if (!rest && i + 1 < lines.length) {
      rest = lines[i + 1].trim();
    }
    const target = parseReferenceDestinationLine(rest);
    if (target) links.push(target);
  }
  return links;
}

export function extractRelativeLinks(markdown) {
  const cleaned = maskInlineCode(stripFencedCodeBlocks(markdown));
  return [...extractInlineLinks(cleaned), ...extractReferenceLinks(cleaned)];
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
