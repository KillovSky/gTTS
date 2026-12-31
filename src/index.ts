import fs from 'node:fs';
import path from 'node:path';
import httpCodes from './httpCodes.json' with { type: 'json' };
import languageTable from './languages.json' with { type: 'json' };
import userAgents from './userAgents.json' with { type: 'json' };
import type { HttpCodeExplain, TtsOptions, TtsResponse } from './types.js';

export type { HttpCodeExplain, TtsOptions, TtsResponse };

const HTTP_CODES = httpCodes as unknown as Record<string, HttpCodeExplain>;
const LANGUAGES = languageTable as Record<string, string>;
const USER_AGENTS = userAgents as string[];

// O endpoint aceita cerca de 100 caracteres por requisição; sem um teto, um texto
// longo vira milhares de chamadas e o Google bloqueia o IP.
export const MAX_TEXT_LENGTH = 20000;

// Limita o paralelismo para não disparar o bloqueio por volume.
const CONCURRENCY = 6;

function samplePath(name: string): string {
  return path.join(__dirname, '..', 'samples', name);
}

async function mapWithConcurrency<T, R>(items: T[], limit: number, fn: (item: T, index: number) => Promise<R>): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let cursor = 0;

  async function worker(): Promise<void> {
    while (cursor < items.length) {
      const current = cursor;
      cursor += 1;
      results[current] = await fn(items[current], current);
    }
  }

  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}

function splitText(text: string): string[] {
  const matches = text.match(/[\s\S]{1,100}(?!\S)|[\s\S]{1,100}/g);
  return (matches ?? []).map((part) => part.trim()).filter(Boolean);
}

function randomUserAgent(): string {
  return USER_AGENTS[Math.floor(Math.random() * USER_AGENTS.length)];
}

async function fetchChunk(part: string, idx: number, lang: string, timeout: number, response: TtsResponse): Promise<Buffer> {
  const url =
    `https://translate.google.com/translate_tts?ie=UTF-8&tl=${encodeURIComponent(lang)}` +
    `&q=${encodeURIComponent(part)}&total=${part.length}&idx=${idx}&client=tw-ob&textlen=${part.length}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);

  try {
    const res = await fetch(url, { headers: { 'User-Agent': randomUserAgent() }, signal: controller.signal });
    response.code = res.status;
    response.explain = HTTP_CODES[String(res.status)];
    response.headers = Object.fromEntries(res.headers ?? []);
    if (!res.ok) throw new Error(`O TTS do Google Translate respondeu com HTTP ${res.status}`);
    return Buffer.from(await res.arrayBuffer());
  } finally {
    clearTimeout(timer);
  }
}

/** Sintetiza fala a partir de texto usando o endpoint de TTS do Google Translate. */
export async function create(
  input: TtsOptions | string = 'en',
  text = '',
  download = false,
  downloadPath = '',
): Promise<TtsResponse> {
  const options: TtsOptions = typeof input === 'string' ? { lang: input, text, download, downloadPath } : input;
  const timeout = options.timeout ?? 15000;
  let language = (options.lang ?? 'en').toLowerCase() || 'en';

  const response: TtsResponse = {
    date: new Date().toLocaleString(),
    error: false,
    code: 200,
    explain: HTTP_CODES['200'],
    dev_msg: false,
    error_msg: false,
    language,
    gtts: { buffer: null, local: 'Download não solicitado' },
  };

  if (language === 'just_a_test') {
    response.gtts.local = samplePath('test.mp3');
    return response;
  }

  if (!Object.keys(LANGUAGES).includes(language)) {
    response.error_msg = `O idioma especificado [${language}] não é suportado, usando "en" como padrão`;
    language = 'en';
    response.language = language;
  }

  if (!options.text) {
    response.error = true;
    response.error_msg = 'Você não definiu o que deve ser dito';
    response.gtts.local = samplePath('error.mp3');
    return response;
  }

  if (options.text.length > MAX_TEXT_LENGTH) {
    response.error = true;
    response.error_msg = `O texto tem ${options.text.length} caracteres, mas o limite é ${MAX_TEXT_LENGTH}. Divida o texto em partes menores e sintetize cada uma separadamente.`;
    return response;
  }

  try {
    const chunks = splitText(options.text);
    const buffers = await mapWithConcurrency(chunks, CONCURRENCY, (part, idx) => fetchChunk(part, idx, language, timeout, response));
    const buffer = Buffer.concat(buffers);
    response.gtts.buffer = buffer;

    if (options.download) {
      let downloadPath = options.downloadPath ?? '';
      if (!downloadPath) {
        downloadPath = './gTTS/';
        if (!fs.existsSync(downloadPath)) fs.mkdirSync(downloadPath, { recursive: true });
        response.dev_msg = 'Local de download não estava disponível, usando "./gTTS/".';
      }

      if (fs.existsSync(path.normalize(downloadPath))) {
        const filePath = path.resolve(downloadPath, `${Date.now()}.mp3`);
        fs.writeFileSync(filePath, buffer);
        response.gtts.local = filePath;
      } else {
        response.error = true;
        response.dev_msg = "O caminho especificado não existe, mas você pode salvar por conta própria usando 'fs' + o 'gtts.buffer' retornado.";
      }
    }
  } catch (err) {
    const error = err as NodeJS.ErrnoException;
    response.error = true;
    response.code = error.code ?? (response.code === 200 ? 500 : response.code);
    response.error_msg = error.message;
  }

  return response;
}

/** Retorna todo código de idioma suportado → nome de exibição. */
export function getLanguages(): Record<string, string> {
  return LANGUAGES;
}

/** Retorna as explicações de código de status HTTP incluídas no pacote. */
export function getHttpCodes() {
  return HTTP_CODES;
}

/** Conteúdo do package.json publicado. */
export function packages(): Record<string, unknown> {
  return JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'package.json'), 'utf8'));
}

export const languages = getLanguages;
export const http = getHttpCodes;

export default { create, getLanguages, getHttpCodes, languages, http, packages, MAX_TEXT_LENGTH };
