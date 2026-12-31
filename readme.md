# @killovsky/gtts

Gera áudio MP3 a partir de texto com o TTS do Google Translate.

Sem dependências de execução. Requer Node.js 18 ou mais novo.

## Instalação

```bash
npm i @killovsky/gtts
npm i -g @killovsky/gtts   # CLI
```

## Uso

```ts
import { create } from '@killovsky/gtts';

const { gtts } = await create({ lang: 'pt', text: 'Bom dia', download: true, downloadPath: './audio' });
console.log(gtts.local);
```

CommonJS também é suportado: `require('@killovsky/gtts')`.

## CLI

```bash
gtts-say "Bom dia" --lang pt --out ./audio
gtts-say --list-languages
```

`gtts-say --help` lista as opções.

## API

| Opção | Padrão | Descrição |
| --- | --- | --- |
| `text` | obrigatório | Até 20.000 caracteres. |
| `lang` | `en` | Veja `languages()`. |
| `download` | `false` | Grava o MP3. |
| `downloadPath` | `./gTTS/` | Pasta de destino. |
| `timeout` | `15000` | Por requisição, em ms. |

O áudio fica em `gtts.buffer`. O texto é enviado em blocos de 100 caracteres, até 6 por vez.

## Limitações

O endpoint não é uma API oficial e pode bloquear IPs com muitas requisições.

## Vindo da 1.x

`create(lang, text, download, downloadPath)` e `languages()` continuam disponíveis. Os áudios de exemplo agora ficam em `samples/`.

## Licença

MIT. Veja [LICENSE](./LICENSE).
