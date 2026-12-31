import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { create, languages, MAX_TEXT_LENGTH } from '../dist/index.js';

const originalFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = originalFetch;
});

function mockFetch(handler: (url: string) => Response): string[] {
  const urls: string[] = [];
  globalThis.fetch = (async (url: unknown) => {
    urls.push(String(url));
    return handler(String(url));
  }) as typeof fetch;
  return urls;
}

test('assinatura 1.x: create(lang, text)', async () => {
  const urls = mockFetch(() => new Response('mp3', { status: 200 }));
  const result = await create('pt', 'bom dia');
  assert.equal(result.error, false);
  assert.equal(result.gtts.buffer?.toString(), 'mp3');
  assert.match(urls[0], /tl=pt&q=bom%20dia/);
});

test('idioma não suportado cai em en', async () => {
  mockFetch(() => new Response('x'));
  const result = await create({ lang: 'zz', text: 'oi' });
  assert.equal(result.language, 'en');
  assert.ok(result.error_msg);
});

test('texto longo é dividido e concatenado na ordem', async () => {
  const urls = mockFetch((url) => new Response(new URL(url).searchParams.get('idx')));
  const result = await create({ text: 'palavra '.repeat(40) });
  assert.ok(urls.length > 1);
  assert.equal(result.gtts.buffer?.toString(), urls.map((_, i) => i).join(''));
});

test('texto vazio devolve o áudio de erro', async () => {
  const result = await create('en', '');
  assert.equal(result.error, true);
  assert.ok(fs.existsSync(result.gtts.local));
});

test('texto acima do limite não chama a rede', async () => {
  const urls = mockFetch(() => new Response('x'));
  const result = await create({ text: 'a'.repeat(MAX_TEXT_LENGTH + 1) });
  assert.equal(result.error, true);
  assert.equal(urls.length, 0);
});

test('status HTTP de falha é preservado em code', async () => {
  mockFetch(() => new Response('', { status: 429 }));
  const result = await create({ text: 'oi' });
  assert.equal(result.error, true);
  assert.equal(result.code, 429);
});

test('languages() lista os idiomas', () => {
  assert.ok(languages().pt);
});
