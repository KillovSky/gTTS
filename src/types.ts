/** Entrada de explicação de um status HTTP. */
export interface HttpCodeExplain {
  code: string;
  why: string;
}

/** Opções aceitas por `create()`. */
export interface TtsOptions {
  /** Código do idioma (ex: `"en"`, `"pt"`, `"ja"`). */
  lang?: string;
  /** Texto a ser sintetizado. */
  text: string;
  /** Quando `true`, salva o MP3 resultante no disco. */
  download?: boolean;
  /** Pasta de destino dos downloads. */
  downloadPath?: string;
  /** Timeout de cada requisição, em milissegundos. */
  timeout?: number;
}

/** O áudio sintetizado e, se solicitado, o resultado do salvamento em disco. */
export interface TtsResult {
  /** O áudio sintetizado, como um buffer em memória (sempre preenchido em caso de sucesso). */
  buffer: Buffer | null;
  /** Caminho do arquivo salvo, quando `download: true` e o salvamento teve sucesso; caso contrário, uma string de status. */
  local: string;
}

/** O objeto de resposta completo retornado por `create()`. */
export interface TtsResponse {
  date: string;
  error: boolean;
  code: number | string;
  explain: HttpCodeExplain | undefined;
  dev_msg: string | false;
  error_msg: string | false;
  /** O código do idioma efetivamente usado na síntese. */
  language: string;
  /** Cabeçalhos da última resposta do Google. */
  headers?: Record<string, string>;
  /** O resultado da síntese: buffer de áudio + caminho salvo (se aplicável). */
  gtts: TtsResult;
}
