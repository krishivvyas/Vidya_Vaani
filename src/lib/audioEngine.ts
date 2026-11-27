/** Browser audio: noise-suppressed mic capture -> 16 kHz WAV, VAD, playback and waveform. */
import { AUDIO } from "@/constants";
import { base64ToBytes } from "@/utils/base64";
import { initialVadState, rms, stepVad, type VadEvent, type VadState } from "@/utils/vad";
import { encodeWav, float32ToInt16, resample } from "@/utils/wav";
import { speakWithBrowserVoice } from "./browserVoice";

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private stream: MediaStream | null = null;
  private node: AudioWorkletNode | null = null;
  private frames: Float32Array[] = [];
  private vad: VadState = initialVadState;
  private source: AudioBufferSourceNode | null = null;
  private onVad: (event: VadEvent) => void = () => undefined;
  private muted = false;

  /** While muted (examiner speaking mid-answer) frames are neither recorded nor fed to VAD. */
  setMuted(muted: boolean): void {
    this.muted = muted;
  }

  getAnalyser(): AnalyserNode | null {
    return this.analyser;
  }

  private async context(): Promise<AudioContext> {
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 1024;
      await this.ctx.audioWorklet.addModule("/pcm-worklet.js");
    }
    if (this.ctx.state === "suspended") await this.ctx.resume();
    return this.ctx;
  }

  async startCapture(onVad: (event: VadEvent) => void): Promise<void> {
    const ctx = await this.context();
    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 },
    });
    const mic = ctx.createMediaStreamSource(this.stream);
    this.node = new AudioWorkletNode(ctx, "pcm-capture");
    const mute = ctx.createGain();
    mute.gain.value = 0;
    mic.connect(this.node).connect(mute).connect(ctx.destination);
    if (this.analyser) mic.connect(this.analyser);
    this.frames = [];
    this.vad = initialVadState;
    this.onVad = onVad;
    this.node.port.onmessage = (msg: MessageEvent<Float32Array>) => this.handleFrame(msg.data, ctx.sampleRate);
  }

  private handleFrame(frame: Float32Array, sampleRate: number): void {
    if (this.muted) return;
    this.frames.push(frame);
    const { state, event } = stepVad(this.vad, rms(frame), (frame.length / sampleRate) * 1000);
    this.vad = state;
    if (event !== "none") this.onVad(event);
  }

  /** Stop the mic and return 16 kHz mono 16-bit WAV bytes. */
  stopCapture(): Uint8Array {
    const rate = this.ctx?.sampleRate ?? AUDIO.sampleRate;
    const total = this.frames.reduce((n, f) => n + f.length, 0);
    const joined = new Float32Array(total);
    let offset = 0;
    for (const f of this.frames) {
      joined.set(f, offset);
      offset += f.length;
    }
    this.releaseMic();
    return encodeWav(float32ToInt16(resample(joined, rate, AUDIO.sampleRate)), AUDIO.sampleRate);
  }

  releaseMic(): void {
    this.node?.port.close();
    this.node?.disconnect();
    this.node = null;
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    this.frames = [];
  }

  async play(base64: string): Promise<void> {
    const ctx = await this.context();
    const bytes = base64ToBytes(base64);
    const buffer = await ctx.decodeAudioData(bytes.slice().buffer);
    this.stopPlayback();
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    if (this.analyser) src.connect(this.analyser);
    src.connect(ctx.destination);
    this.source = src;
    await new Promise<void>((resolve) => {
      src.onended = () => resolve();
      src.start();
    });
  }

  speakText(speech: string, display: string, bcp47: string): Promise<void> {
    return speakWithBrowserVoice(speech, display, bcp47);
  }

  stopPlayback(): void {
    try {
      this.source?.stop();
    } catch {
      // already stopped
    }
    this.source = null;
    if (typeof window !== "undefined") window.speechSynthesis?.cancel();
  }

  dispose(): void {
    this.stopPlayback();
    this.releaseMic();
    void this.ctx?.close();
    this.ctx = null;
    this.analyser = null;
  }
}
