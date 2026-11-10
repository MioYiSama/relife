import { useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";

export interface ParticlesProps {
  season: "ginkgo" | "snow" | "sakura" | "leaves";
  count?: number;
  className?: string;
}
export function Particles({ season, count = 32, className = "" }: ParticlesProps) {
  const reduced = useReducedMotion();
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const element = canvas.current;
    if (!element || reduced) return;
    const context = element.getContext("2d");
    if (!context) return;
    let width = 0;
    let height = 0;
    let frame = 0;
    let previous = 0;
    const particles = Array.from({ length: Math.min(40, Math.max(0, Math.floor(count))) }, () => ({
      x: Math.random(),
      y: Math.random(),
      size: 3 + Math.random() * 6,
      speed: 14 + Math.random() * 20,
      angle: Math.random() * Math.PI * 2,
      drift: Math.random() * 1.2 - 0.6,
    }));
    const resize = new ResizeObserver(() => {
      const rect = element.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      const ratio = Math.min(devicePixelRatio || 1, 2);
      element.width = width * ratio;
      element.height = height * ratio;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
    });
    resize.observe(element);
    const draw = (time: number) => {
      const dt = previous ? Math.min((time - previous) / 1000, 0.05) : 0;
      previous = time;
      context.clearRect(0, 0, width, height);
      if (!document.hidden && width && height)
        for (const particle of particles) {
          particle.y += (particle.speed * dt) / height;
          particle.x +=
            ((Math.sin(time / 1600 + particle.angle) * 6 + particle.drift * 10) * dt) / width;
          particle.angle += dt * 0.45;
          if (particle.y > 1.05) {
            particle.y = -0.05;
            particle.x = Math.random();
          }
          context.save();
          context.translate(particle.x * width, particle.y * height);
          context.rotate(particle.angle);
          context.globalAlpha = 0.6;
          context.fillStyle = {
            ginkgo: "#dba42c",
            snow: "#ffffff",
            sakura: "#f6a2bd",
            leaves: "#68a85e",
          }[season];
          context.strokeStyle = season === "snow" ? "#b8d0df" : context.fillStyle;
          context.lineWidth = 0.8;
          context.beginPath();
          if (season === "snow") {
            for (let i = 0; i < 3; i++) {
              const a = (i * Math.PI) / 3;
              context.moveTo(Math.cos(a) * particle.size, Math.sin(a) * particle.size);
              context.lineTo(-Math.cos(a) * particle.size, -Math.sin(a) * particle.size);
            }
            context.stroke();
          } else if (season === "ginkgo") {
            context.moveTo(0, particle.size);
            context.arc(0, 0, particle.size, Math.PI * 1.1, Math.PI * 1.9);
            context.closePath();
            context.fill();
          } else if (season === "sakura") {
            context.moveTo(0, particle.size);
            context.bezierCurveTo(
              -particle.size * 1.2,
              0,
              -particle.size,
              -particle.size,
              0,
              -particle.size * 0.4,
            );
            context.bezierCurveTo(
              particle.size,
              -particle.size,
              particle.size * 1.2,
              0,
              0,
              particle.size,
            );
            context.fill();
          } else {
            context.ellipse(0, 0, particle.size * 0.45, particle.size, 0, 0, Math.PI * 2);
            context.fill();
          }
          context.restore();
        }
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
    };
  }, [season, count, reduced]);
  if (reduced) return null;
  return (
    <canvas
      ref={canvas}
      aria-hidden
      className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
    />
  );
}
