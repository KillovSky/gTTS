# Changelog

Formato baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/), com [versionamento semântico](https://semver.org/lang/pt-BR/).

## [2.0.0] - 2026-12-28

### Adicionado

- Opções em objeto, `timeout` e limite de 20.000 caracteres.
- CLI `gtts-say`, tipos TypeScript e builds ESM e CommonJS.

### Alterado

- Requer Node.js 18 ou mais novo.
- No máximo 6 blocos são buscados ao mesmo tempo.

### Corrigido

- Falhas de rede ou HTTP em um bloco marcam `error: true` em vez de gerar um áudio inválido.
