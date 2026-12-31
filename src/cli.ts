#!/usr/bin/env node
import { create, getLanguages } from './index.js';

const HELP = `gtts-say — texto para fala via Google Translate, direto do terminal

Uso:
  gtts-say <texto> [opções]

Opções:
  --lang <código>      Código do idioma, ex: en, pt, ja (padrão: en)
  --out <pasta>         Salva o MP3 nesta pasta (padrão: ./gTTS/)
  --list-languages       Lista todo código de idioma suportado e sai
  -h, --help            Mostra esta mensagem de ajuda

Exemplos:
  gtts-say "Hello world"
  gtts-say "Bom dia" --lang pt --out ./audio
  gtts-say --list-languages
`;

async function main(): Promise<void> {
  const [, , ...argv] = process.argv;

  if (argv.includes('--list-languages')) {
    const langs = getLanguages();
    Object.entries(langs).forEach(([code, name]) => console.log(`${code}  ${name}`));
    return;
  }

  if (argv.length === 0 || argv[0] === '-h' || argv[0] === '--help') {
    process.stdout.write(HELP);
    process.exit(argv.length === 0 ? 1 : 0);
  }

  const [text, ...rest] = argv;
  let lang: string | undefined;
  let out: string | undefined;

  for (let i = 0; i < rest.length; i += 1) {
    if (rest[i] === '--lang') lang = rest[++i];
    if (rest[i] === '--out') out = rest[++i];
  }

  const result = await create({ text, lang, download: true, downloadPath: out });

  if (result.error) {
    console.error(`Erro: ${result.error_msg || result.dev_msg}`);
    process.exitCode = 1;
    return;
  }

  console.log(`Salvo em ${result.gtts.local}`);
}

main().catch((err) => {
  console.error('[gtts-say] erro:', err instanceof Error ? err.message : err);
  process.exit(1);
});
