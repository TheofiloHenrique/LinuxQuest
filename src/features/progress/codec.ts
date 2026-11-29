import { migrateProgress } from './migrations';
import { ProgressImportError, type ProgressData } from './types';

const MAX_IMPORT_BYTES = 100_000;
const PLAIN_PREFIX = 'LQ1p.';
const COMPRESSED_PREFIX = 'LQ1z.';

function fnv1aChecksum(text: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(36).padStart(7, '0').slice(0, 6);
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(str: string): Uint8Array {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function compressBytes(bytes: Uint8Array): Promise<Uint8Array | null> {
  // Use CompressionStream only when available (browser). In Node tests it may be unavailable.
  if (typeof CompressionStream === 'undefined' || typeof Blob === 'undefined') {
    return null;
  }
  const blob = new Blob([bytes.buffer as ArrayBuffer]);
  const streamFunc = (blob as unknown as { stream?: Blob['stream'] }).stream;
  if (typeof streamFunc !== 'function') {
    return null;
  }
  const stream = streamFunc.call(blob).pipeThrough(new CompressionStream('deflate-raw'));
  const buffer = await new Response(stream).arrayBuffer();
  return new Uint8Array(buffer);
}

async function decompressBytes(bytes: Uint8Array): Promise<Uint8Array> {
  if (typeof DecompressionStream === 'undefined') {
    throw new ProgressImportError('invalid_format', 'Compression is not supported in this browser.');
  }
  const stream = new Blob([bytes.buffer as ArrayBuffer])
    .stream()
    .pipeThrough(new DecompressionStream('deflate-raw'));
  const buffer = await new Response(stream).arrayBuffer();
  return new Uint8Array(buffer);
}

export async function encodeProgressCode(data: ProgressData): Promise<string> {
  const json = JSON.stringify(data);
  const rawBytes = new TextEncoder().encode(json);
  const compressed = await compressBytes(rawBytes);

  const payload = compressed
    ? `${COMPRESSED_PREFIX}${bytesToBase64Url(compressed)}`
    : `${PLAIN_PREFIX}${bytesToBase64Url(rawBytes)}`;

  const checksum = fnv1aChecksum(payload);
  return `${payload}.${checksum}`;
}

export async function decodeProgressCode(code: string): Promise<ProgressData> {
  const trimmed = code.trim();
  if (trimmed.length === 0 || trimmed.length > MAX_IMPORT_BYTES) {
    throw new ProgressImportError('invalid_format', 'Progress code is empty or exceeds max length.');
  }

  const lastDot = trimmed.lastIndexOf('.');
  if (lastDot <= 0) {
    throw new ProgressImportError('invalid_format', 'Missing checksum separator.');
  }

  const payload = trimmed.slice(0, lastDot);
  const checksum = trimmed.slice(lastDot + 1);
  if (fnv1aChecksum(payload) !== checksum) {
    throw new ProgressImportError('checksum_mismatch', 'Progress code checksum failed.');
  }

  let jsonBytes: Uint8Array;
  try {
    if (payload.startsWith(COMPRESSED_PREFIX)) {
      const compressed = base64UrlToBytes(payload.slice(COMPRESSED_PREFIX.length));
      jsonBytes = await decompressBytes(compressed);
    } else if (payload.startsWith(PLAIN_PREFIX)) {
      jsonBytes = base64UrlToBytes(payload.slice(PLAIN_PREFIX.length));
    } else {
      throw new ProgressImportError('invalid_format', 'Unknown progress code prefix.');
    }
  } catch (err) {
    if (err instanceof ProgressImportError) throw err;
    throw new ProgressImportError('invalid_format', 'Corrupted progress code payload.');
  }

  const jsonText = new TextDecoder().decode(jsonBytes);
  return parseProgressJson(jsonText);
}

export function parseProgressJson(rawJson: string): ProgressData {
  if (rawJson.length === 0 || rawJson.length > MAX_IMPORT_BYTES) {
    throw new ProgressImportError('invalid_format', 'JSON exceeds size limits.');
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new ProgressImportError('invalid_format', 'Invalid JSON syntax.');
  }
  return migrateProgress(parsed);
}
