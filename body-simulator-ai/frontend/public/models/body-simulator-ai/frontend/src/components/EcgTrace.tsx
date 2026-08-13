/**
 * The instrument that ties the whole interface together: a live trace whose
 * rate is the simulated heart rate, whose colour is that reading's severity,
 * and whose amplitude falls as energy drops. Reading it should feel like
 * reading a monitor, not watching a decoration.
 */
import { useEffect, useRef } from "react";
import { colorOf } from "@/simulation/vitalMeta";

interface Props {
  heartRate: number;
  energy: number;
  height?: number;
}

/** One PQRST cycle, sampled at 0…1 of the beat. */
function beatValue(phase: number): number {
  if (phase < 0.12) return 0.12 * Math.sin((phase / 0.12) * Math.PI); // P
  if (phase < 0.18) return 0;
  if (phase < 0.21) return -0.16 * ((phase - 0.18) / 0.03); // Q
  if (phase < 0.25) return -0.16 + 1.16 * ((phase - 0.21) / 0.04); // R
  if (phase < 0.3) return 1 - 1.34 * ((phase - 0.25) / 0.05); // S
  if (phase < 0.36) return -0.34 + 0.34 * ((phase - 0.3) / 0.06);
  if (phase < 0.58) return 0.22 * Math.sin(((phase - 0.36) / 0.22) * Math.PI); // T
  return 0;
}

export function EcgTrace({ heartRate, energy, height = 56 }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const params = useRef({ heartRate, energy });
  params.current = { heartRate, energy };

  useEffect(() => {
    const element = canvas.current;
    const context = element?.getContext("2d");
    if (!element || !context) return undefined;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let phase = 0;
    let last = performance.now();
    const points: number[] = [];

    const resize = () => {
      const ratio = window.devicePixelRatio || 1;
      element.width = element.clientWidth * ratio;
      element.height = height * ratio;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const draw = (now: number) => {
      const delta = Math.min(0.1, (now - last) / 1000);
      last = now;
      const { heartRate: bpm, energy: level } = params.current;
      const width = element.clientWidth;
      const columns = Math.max(80, Math.floor(width / 2));

      phase = (phase + delta * (bpm / 60)) % 1;
      const amplitude = 0.45 + 0.35 * Math.min(1, Math.max(0, level / 100));
      points.push(beatValue(phase) * amplitude);
      while (points.length > columns) points.shift();

      context.clearRect(0, 0, width, height);
      context.strokeStyle = "#111C27";
      context.lineWidth = 1;
      context.beginPath();
      context.moveTo(0, height / 2);
      context.lineTo(width, height / 2);
      context.stroke();

      context.strokeStyle = colorOf("heartRate", bpm);
      context.lineWidth = 1.5;
      context.lineJoin = "round";
      context.beginPath();
      points.forEach((value, index) => {
        const x = (index / columns) * width;
        const y = height / 2 - value * (height / 2 - 4);
        if (index === 0) context.moveTo(x, y);
        else context.lineTo(x, y);
      });
      context.stroke();

      if (points.length) {
        const x = ((points.length - 1) / columns) * width;
        const y = height / 2 - points[points.length - 1] * (height / 2 - 4);
        context.fillStyle = colorOf("heartRate", bpm);
        context.beginPath();
        context.arc(x, y, 2, 0, Math.PI * 2);
        context.fill();
      }

      raf = requestAnimationFrame(draw);
    };

    if (reduced) {
      // Static single beat: same instrument, no motion.
      for (let index = 0; index < 200; index += 1) points.push(beatValue((index / 200) * 3 % 1) * 0.6);
      draw(performance.now());
      cancelAnimationFrame(raf);
    } else {
      raf = requestAnimationFrame(draw);
    }

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, [height]);

  return (
    <canvas
      ref={canvas}
      style={{ height }}
      className="w-full"
      aria-label={`Tracé simulé à ${Math.round(heartRate)} battements par minute`}
      role="img"
    />
  );
}
