import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  checkMarkdownLinks,
  collectMarkdownFiles,
  extractRelativeLinks,
} from './check-markdown-links.mjs';

const REPO_ROOT = fileURLToPath(new URL('..', import.meta.url));

test('extractRelativeLinks keeps local targets and ignores external, anchor and code links', () => {
  const sample = [
    'See [guide](docs/guide.md#intro "Guide title") and [`data`](data/topics.json).',
    'Image ![viz](media/demo.gif) and spaced [doc](<docs/my file.md#top>).',
    'Encoded [spec](docs/my%20file.md?raw=1).',
    'Ignore [site](https://example.com), [mail](mailto:hi@example.com), [sec](#section), and [proto](//example.com/x).',
    'Inline code `[fake](missing.md)` should be ignored.',
    '```md',
    '[fenced](also-missing.md)',
    '[fenced-ref]: also-missing-ref.md',
    '```',
    '~~~markdown',
    '[tilde-fenced](still-missing.md)',
    '~~~',
  ].join('\n');

  assert.deepEqual(extractRelativeLinks(sample), [
    'docs/guide.md',
    'data/topics.json',
    'media/demo.gif',
    'docs/my file.md',
    'docs/my file.md',
  ]);
});

test('extractRelativeLinks supports balanced parentheses, multi-line labels, escaped-quote titles and reference-style links', () => {
  const sample = [
    'Read [v2 guide](docs/guide(v2).md#section "Guide (v2)") and [ref][g].',
    'Escaped titles: [dbl](docs/quoted.md "Say \\"hi\\"") and [sgl](docs/single.md \'It\\\'s ok\') and [par](docs/paren.md (a \\) b)).',
    'Wrapped [multi-line',
    'label](docs/wrapped.md) and [spaced ref][s] and [ext][e].',
    '',
    '[g]: docs/ref(1).md#top "Reference"',
    '[q]: docs/ref-quoted.md "Say \\"hi\\""',
    '[s]: <docs/my (spaced) file.md>',
    '[e]: https://example.com/external',
    '[^1]: Footnote prose is not a link definition.',
    '[Note]: Plain prose with multiple words is not a link definition.',
  ].join('\n');

  assert.deepEqual(extractRelativeLinks(sample), [
    'docs/guide(v2).md',
    'docs/quoted.md',
    'docs/single.md',
    'docs/paren.md',
    'docs/wrapped.md',
    'docs/ref(1).md',
    'docs/ref-quoted.md',
    'docs/my (spaced) file.md',
  ]);
});

test('checkMarkdownLinks passes on valid relative links and flags missing or escaping targets', () => {
  const fixture = mkdtempSync(join(tmpdir(), 'taxonomy-md-links-'));
  try {
    mkdirSync(join(fixture, 'docs', 'nested'), { recursive: true });
    writeFileSync(
      join(fixture, 'README.md'),
      [
        'Read [nested](docs/nested/page.md#top), [v2](docs/guide(v2).md), [dir](docs/) and [ref][g].',
        '',
        '[g]: docs/nested/page.md',
      ].join('\n'),
    );
    writeFileSync(join(fixture, 'docs', 'guide(v2).md'), 'Version 2 guide.\n');
    writeFileSync(join(fixture, 'docs', 'nested', 'page.md'), 'Back to [root](../../README.md).\n');

    assert.deepEqual(checkMarkdownLinks(fixture, collectMarkdownFiles(fixture, ['README.md', 'docs'])), []);

    writeFileSync(
      join(fixture, 'README.md'),
      [
        'Broken [player](player/README.md), [ref][missing] and [escape](../outside.md).',
        '',
        '[missing]: docs/missing.md',
      ].join('\n'),
    );
    const errors = checkMarkdownLinks(fixture, ['README.md']);
    assert.equal(errors.length, 3);
    assert.match(errors[0], /broken local link "player\/README\.md"/);
    assert.match(errors[1], /escapes repository root/);
    assert.match(errors[2], /broken local link "docs\/missing\.md"/);
  } finally {
    rmSync(fixture, { recursive: true, force: true });
  }
});

test('repository documentation and skill markdown files have no broken local links', () => {
  const files = collectMarkdownFiles(REPO_ROOT);
  assert.ok(files.includes('README.md'));
  assert.ok(files.includes('AGENTS.md'));
  assert.deepEqual(checkMarkdownLinks(REPO_ROOT, files), []);
});
