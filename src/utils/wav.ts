/** Pure WAV / PCM helpers shared by the browser recorder and the server TTS pipeline. */

export interface WavInfo {
  sampleRate: number;
  channels: number;
  bitsPerSample: number;
  dataOffset: number;
  dataLength: number;
}

const HEADER_BYTES = 44;

function writeAscii(view: DataView, offset: number, text: string): void {
  for (let i = 0; i < text.length; i += 1) view.setUint8(offset + i, text.charCodeAt(i));
}

function readAscii(bytes: Uint8Array, offset: number, length: number): string {
  let out = "";
  for (let i = 0; i < length; i += 1) out += String.fromCharCode(bytes[offset + i] ?? 0);
  return out;
}

/** Build a canonical 44-byte header for 16-bit PCM. */
export function wavHeader(dataLength: number, sampleRate: number, channels = 1): Uint8Array {
  const header = new Uint8Array(HEADER_BYTES);
  const view = new DataView(header.buffer);
  writeAscii(view, 0, "RIFF");
  view.setUint32(4, 36 + dataLength, true);
  writeAscii(view, 8, "WAVE");
  writeAscii(view, 12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, channels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * channels * 2, true);
  view.setUint16(32, channels * 2, true);
  view.setUint16(34, 16, true);
  writeAscii(view, 36, "data");
  view.setUint32(40, dataLength, true);
  return header;
}

export function encodeWav(samples: Int16Array, sampleRate: number): Uint8Array {
  const data = new Uint8Array(samples.buffer, samples.byteOffset, samples.byteLength);
  const out = new Uint8Array(HEADER_BYTES + data.length);
  out.set(wavHeader(data.length, sampleRate), 0);
  out.set(data, HEADER_BYTES);
  return out;
}

/** Walk RIFF chunks so that WAVs with LIST/fact chunks are also understood. */
export function parseWav(bytes: Uint8Array): WavInfo | null {
  if (bytes.length < HEADER_BYTES) return null;
  if (readAscii(bytes, 0, 4) !== "RIFF" || readAscii(bytes, 8, 4) !== "WAVE") return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let offset = 12;
  let fmt: Omit<WavInfo, "dataOffset" | "dataLength"> | null = null;
  while (offset + 8 <= bytes.length) {
    const id = readAscii(bytes, offset, 4);
    const size = view.getUint32(offset + 4, true);
    if (id === "fmt " && offset + 24 <= bytes.length) {
      fmt = {
        channels: view.getUint16(offset + 10, true),
        sampleRate: view.getUint32(offset + 12, true),
        bitsPerSample: view.getUint16(offset + 22, true),
      };
    } else if (id === "data" && fmt) {
      const dataLength = Math.min(size, bytes.length - offset - 8);
      return { ...fmt, dataOffset: offset + 8, dataLength };
    }
    offset += 8 + size + (size % 2);
  }
  return null;
}

export function isValidWav(bytes: Uint8Array): boolean {
  const info = parseWav(bytes);
  return info !== null && info.sampleRate > 0 && info.channels > 0 && info.dataLength > 0;
}

/** Re-encode a 16-bit PCM WAV with `ms` milliseconds of digital silence at the start. */
export function prependSilence(bytes: Uint8Array, ms: number): Uint8Array {
  const info = parseWav(bytes);
  if (!info || info.bitsPerSample !== 16) return bytes;
  const frameBytes = info.channels * 2;
  const silenceBytes = Math.round((info.sampleRate * ms) / 1000) * frameBytes;
  const pcm = bytes.subarray(info.dataOffset, info.dataOffset + info.dataLength);
  const out = new Uint8Array(HEADER_BYTES + silenceBytes + pcm.length);
  out.set(wavHeader(silenceBytes + pcm.length, info.sampleRate, info.channels), 0);
  out.set(pcm, HEADER_BYTES + silenceBytes);
  return out;
}

/** Duration (ms) of exact-zero samples at the beginning of a 16-bit WAV. */
export function leadingSilenceMs(bytes: Uint8Array): number {
  const info = parseWav(bytes);
  if (!info || info.bitsPerSample !== 16) return 0;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const end = info.dataOffset + info.dataLength - 1;
  let silentFrames = 0;
  for (let i = info.dataOffset; i < end; i += 2 * info.channels) {
    if (view.getInt16(i, true) !== 0) break;
    silentFrames += 1;
  }
  return (silentFrames * 1000) / info.sampleRate;
}

export function float32ToInt16(input: Float32Array): Int16Array {
  const out = new Int16Array(input.length);
  for (let i = 0; i < input.length; i += 1) {
    const s = Math.max(-1, Math.min(1, input[i] ?? 0));
    out[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  return out;
}

/** Linear-interpolation resampler (e.g. 48 kHz mic -> 16 kHz STT input). */
export function resample(input: Float32Array, fromRate: number, toRate: number): Float32Array {
  if (fromRate === toRate || input.length === 0) return input;
  const ratio = fromRate / toRate;
  const length = Math.max(1, Math.floor(input.length / ratio));
  const out = new Float32Array(length);
  for (let i = 0; i < length; i += 1) {
    const pos = i * ratio;
    const left = Math.floor(pos);
    const a = input[left] ?? 0;
    const b = input[Math.min(left + 1, input.length - 1)] ?? a;
    out[i] = a + (b - a) * (pos - left);
  }
  return out;
}

/** Soft two-note chime used as the offline "examiner is speaking" earcon. */
export function chimeSamples(sampleRate: number, ms = 240): Int16Array {
  const total = Math.round((sampleRate * ms) / 1000);
  const out = new Int16Array(total);
  for (let i = 0; i < total; i += 1) {
    const t = i / sampleRate;
    const freq = i < total / 2 ? 523 : 784;
    const envelope = Math.sin((Math.PI * i) / total);
    out[i] = Math.round(Math.sin(2 * Math.PI * freq * t) * envelope * 2500) || 1;
  }
  return out;
}
