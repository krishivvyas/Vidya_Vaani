import { encodeWav, parseWav } from "./wav";

/** Join several 16-bit PCM WAVs that share a sample rate into one WAV. */
export function concatWavs(parts: readonly Uint8Array[]): Uint8Array {
  const infos = parts.map((p) => ({ bytes: p, info: parseWav(p) }));
  const valid = infos.filter((x) => x.info !== null && x.info.bitsPerSample === 16);
  const first = valid[0];
  if (!first || !first.info) return new Uint8Array(0);
  const rate = first.info.sampleRate;
  const same = valid.filter((x) => x.info?.sampleRate === rate && x.info.channels === 1);
  const total = same.reduce((acc, x) => acc + (x.info?.dataLength ?? 0), 0);
  const pcm = new Uint8Array(total - (total % 2));
  let offset = 0;
  for (const { bytes, info } of same) {
    if (!info) continue;
    const chunk = bytes.subarray(info.dataOffset, info.dataOffset + info.dataLength);
    pcm.set(chunk.subarray(0, Math.min(chunk.length, pcm.length - offset)), offset);
    offset += chunk.length;
  }
  return encodeWav(new Int16Array(pcm.buffer, 0, pcm.length / 2), rate);
}
