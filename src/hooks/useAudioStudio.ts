"use client";
import { useEffect, useRef } from "react";
import type { AudioEngine } from "@/lib/audioEngine";
import type { Mode } from "@/lib/viewState";

/**
 * Waveform renderer for the Live Viva Studio. Draws the real analyser signal (mic or
 * examiner voice) and a synthetic breathing wave when the browser voice is speaking.
 */
export function useAudioStudio(engine: AudioEngine | null, mode: Mode) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const data = new Uint8Array(1024);
    let frame = 0;
    let raf = 0;
    const draw = () => {
      frame += 1;
      const analyser = engine?.getAnalyser() ?? null;
      if (analyser) analyser.getByteTimeDomainData(data);
      renderWave(ctx, canvas.width, canvas.height, analyser ? data : null, mode, frame);
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [engine, mode]);

  return { canvasRef };
}

const COLORS: Record<Mode, string> = { idle: "#94a3b8", speaking: "#f97316", listening: "#16a34a", thinking: "#6366f1" };

function renderWave(ctx: CanvasRenderingContext2D, w: number, h: number, data: Uint8Array | null, mode: Mode, frame: number) {
  ctx.clearRect(0, 0, w, h);
  ctx.lineWidth = 3;
  ctx.strokeStyle = COLORS[mode];
  ctx.beginPath();
  const points = 128;
  for (let i = 0; i <= points; i += 1) {
    const x = (i / points) * w;
    const sample = data ? ((data[Math.floor((i / points) * (data.length - 1))] ?? 128) - 128) / 128 : 0;
    const synthetic = mode === "idle" ? 0.02 : 0.12 + 0.08 * Math.sin(frame / 9);
    const wave = Math.sin(i / 6 + frame / 7) * synthetic;
    const amp = Math.abs(sample) > 0.01 ? sample * 1.6 : wave;
    const y = h / 2 + amp * (h / 2.2);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
}
