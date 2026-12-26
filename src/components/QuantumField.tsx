import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';
import type { SimConfig, SimTelemetry } from '../types/sim';

interface Particle {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  mass: number;
  radius: number;
}

interface QuantumFieldProps {
  config: SimConfig;
  interactive?: boolean;
  resetToken: number;
  impulseToken: number;
  onTelemetry?: (snapshot: SimTelemetry) => void;
  className?: string;
}

const speedColorScale = d3
  .scaleLinear<string>()
  .domain([0, 80, 220])
  .range(['#38bdf8', '#00f2ff', '#f8fafc'])
  .clamp(true);

function createParticle(id: number, width: number, height: number): Particle {
  const angle = Math.random() * Math.PI * 2;
  const speed = 28 + Math.random() * 68;
  const mass = 0.8 + Math.random() * 1.1;
  return {
    id,
    x: 24 + Math.random() * Math.max(40, width - 48),
    y: 24 + Math.random() * Math.max(40, height - 48),
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    mass,
    radius: 1.6 + mass * 1.25,
  };
}

export const QuantumField: React.FC<QuantumFieldProps> = ({
  config,
  interactive = true,
  resetToken,
  impulseToken,
  onTelemetry,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const configRef = useRef<SimConfig>(config);
  const onTelemetryRef = useRef(onTelemetry);
  const particlesRef = useRef<Particle[]>([]);
  const sizeRef = useRef({ width: 640, height: 480 });
  const pointerRef = useRef<{ x: number; y: number; active: boolean; down: boolean }>({
    x: 0,
    y: 0,
    active: false,
    down: false,
  });
  const rippleRef = useRef<{ x: number; y: number; radius: number; alpha: number } | null>(null);
  const nextIdRef = useRef(0);

  // Keep refs synchronized without restarting the RAF loop
  useEffect(() => {
    configRef.current = config;
    const { width, height } = sizeRef.current;
    const current = particlesRef.current;
    const targetCount = Math.max(8, Math.min(180, Math.round(config.particleCount)));

    if (current.length < targetCount) {
      const additions = d3.range(targetCount - current.length).map(() => {
        const id = nextIdRef.current++;
        return createParticle(id, width, height);
      });
      particlesRef.current = [...current, ...additions];
    } else if (current.length > targetCount) {
      particlesRef.current = current.slice(0, targetCount);
    }
  }, [config]);

  useEffect(() => {
    onTelemetryRef.current = onTelemetry;
  }, [onTelemetry]);

  // Reset field on explicit trigger
  useEffect(() => {
    if (resetToken === 0) return;
    const { width, height } = sizeRef.current;
    const count = configRef.current.particleCount;
    nextIdRef.current = 0;
    particlesRef.current = d3.range(count).map(() => createParticle(nextIdRef.current++, width, height));
    rippleRef.current = { x: width * 0.5, y: height * 0.5, radius: 12, alpha: 0.7 };
  }, [resetToken]);

  // Apply radial kinetic impulse from center on explicit trigger
  useEffect(() => {
    if (impulseToken === 0) return;
    const { width, height } = sizeRef.current;
    const cx = width * 0.5;
    const cy = height * 0.5;
    for (const p of particlesRef.current) {
      const dx = p.x - cx;
      const dy = p.y - cy;
      const dist = Math.hypot(dx, dy) || 1;
      const boost = 140 / Math.sqrt(Math.max(dist * 0.04, 1));
      p.vx += (dx / dist) * boost;
      p.vy += (dy / dist) * boost;
    }
    rippleRef.current = { x: cx, y: cy, radius: 10, alpha: 0.9 };
  }, [impulseToken]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const width = Math.max(120, Math.floor(rect.width));
      const height = Math.max(120, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      sizeRef.current = { width, height };

      if (particlesRef.current.length === 0) {
        nextIdRef.current = 0;
        particlesRef.current = d3
          .range(configRef.current.particleCount)
          .map(() => createParticle(nextIdRef.current++, width, height));
      } else {
        for (const p of particlesRef.current) {
          if (p.x > width - p.radius) p.x = width - p.radius;
          if (p.y > height - p.radius) p.y = height - p.radius;
        }
      }
    };

    resize();
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(container);

    let rafId = 0;
    let lastTs = performance.now();
    let lastTelemetryTs = lastTs;
    let smoothedFrameMs = 16.67;

    const renderFrame = (ts: number) => {
      const rawDtMs = ts - lastTs;
      lastTs = ts;
      const clampedDtSec = Math.min(Math.max(rawDtMs / 1000, 0.001), 0.05);
      const frameStart = performance.now();

      const cfg = configRef.current;
      const { width, height } = sizeRef.current;
      const particles = particlesRef.current;
      const n = particles.length;
      const dt = cfg.paused ? 0 : clampedDtSec * cfg.timeScale;
      const linkDist = cfg.linkDistance;
      const linkDistSq = linkDist * linkDist;
      const pairChecks = (n * (n - 1)) / 2;

      // Clear background softly
      ctx.clearRect(0, 0, width, height);

      // Subtle architectural coordinate grid
      ctx.save();
      ctx.strokeStyle = 'rgba(26, 34, 46, 0.55)';
      ctx.lineWidth = 0.75;
      const gridStep = 64;
      for (let x = gridStep; x < width; x += gridStep) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = gridStep; y < height; y += gridStep) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }
      ctx.restore();

      // Pairwise forces + proximity edges
      let activeLinks = 0;
      const interactStrength = cfg.interaction * 900;

      if (cfg.showLinks) {
        ctx.lineWidth = 0.75;
      }

      for (let i = 0; i < n; i++) {
        const p1 = particles[i];
        for (let j = i + 1; j < n; j++) {
          const p2 = particles[j];
          const dx = p2.x - p1.x;
          const dy = p2.y - p1.y;
          const distSq = dx * dx + dy * dy;

          if (distSq < linkDistSq && distSq > 4) {
            const dist = Math.sqrt(distSq);
            activeLinks++;

            if (dt !== 0 && interactStrength !== 0) {
              // Softened pairwise inverse-distance force + close-range separation
              const softened = Math.max(dist, 24);
              const invDist = 1 / softened;
              let accelMag = (interactStrength * (1 - dist / linkDist)) / (softened * 0.45);
              if (dist < 22) {
                accelMag -= 420 * (1 - dist / 22);
              }
              const fx = dx * invDist * accelMag * dt;
              const fy = dy * invDist * accelMag * dt;
              p1.vx += fx / p1.mass;
              p1.vy += fy / p1.mass;
              p2.vx -= fx / p2.mass;
              p2.vy -= fy / p2.mass;
            }

            if (cfg.showLinks) {
              const ratio = 1 - dist / linkDist;
              const alpha = ratio * 0.38;
              ctx.strokeStyle =
                cfg.interaction < -0.15
                  ? `rgba(248, 113, 113, ${alpha.toFixed(3)})`
                  : cfg.timeScale < 0
                    ? `rgba(129, 140, 248, ${alpha.toFixed(3)})`
                    : `rgba(0, 242, 255, ${alpha.toFixed(3)})`;
              ctx.beginPath();
              ctx.moveTo(p1.x, p1.y);
              ctx.lineTo(p2.x, p2.y);
              ctx.stroke();
            }
          }
        }
      }

      // Pointer force field
      const pointer = pointerRef.current;
      if (pointer.active && dt !== 0) {
        const radius = 150;
        const strength = pointer.down ? -560 : 220;
        for (let i = 0; i < n; i++) {
          const p = particles[i];
          const dx = pointer.x - p.x;
          const dy = pointer.y - p.y;
          const dist = Math.hypot(dx, dy);
          if (dist < radius && dist > 6) {
            const pull = ((1 - dist / radius) * strength * dt) / p.mass;
            p.vx += (dx / dist) * pull;
            p.vy += (dy / dist) * pull;
          }
        }

        // Draw subtle field indicator around pointer
        ctx.save();
        ctx.strokeStyle = pointer.down
          ? 'rgba(248, 113, 113, 0.45)'
          : 'rgba(0, 242, 255, 0.25)';
        ctx.setLineDash([4, 6]);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, radius * 0.55, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Integration + drawing + live physical metrics
      const gravityAccel = cfg.gravity * 180;
      const dampFactor = cfg.damping > 0 && dt !== 0 ? Math.max(0, 1 - cfg.damping * Math.abs(cfg.timeScale)) : 1;
      const maxSpeed = 380;

      let totalKE = 0;
      let totalSpeed = 0;
      let totalPx = 0;
      let totalPy = 0;

      for (let i = 0; i < n; i++) {
        const p = particles[i];

        if (dt !== 0) {
          p.vy += gravityAccel * dt;
          p.vx *= dampFactor;
          p.vy *= dampFactor;

          const sp = Math.hypot(p.vx, p.vy);
          if (sp > maxSpeed) {
            const scale = maxSpeed / sp;
            p.vx *= scale;
            p.vy *= scale;
          }

          p.x += p.vx * dt;
          p.y += p.vy * dt;

          // Reflective boundaries with restitution
          if (p.x < p.radius) {
            p.x = p.radius;
            p.vx = Math.abs(p.vx) * cfg.restitution;
          } else if (p.x > width - p.radius) {
            p.x = width - p.radius;
            p.vx = -Math.abs(p.vx) * cfg.restitution;
          }

          if (p.y < p.radius) {
            p.y = p.radius;
            p.vy = Math.abs(p.vy) * cfg.restitution;
          } else if (p.y > height - p.radius) {
            p.y = height - p.radius;
            p.vy = -Math.abs(p.vy) * cfg.restitution;
          }
        }

        const speed = Math.hypot(p.vx, p.vy);
        totalSpeed += speed;
        totalKE += 0.5 * p.mass * speed * speed;
        totalPx += p.mass * p.vx;
        totalPy += p.mass * p.vy;

        // Draw velocity vector if enabled
        if (cfg.showVectors && speed > 5) {
          const vecScale = 0.12;
          const tx = p.x + p.vx * vecScale * (cfg.timeScale < 0 ? -1 : 1);
          const ty = p.y + p.vy * vecScale * (cfg.timeScale < 0 ? -1 : 1);
          ctx.strokeStyle = 'rgba(0, 242, 255, 0.35)';
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(tx, ty);
          ctx.stroke();
        }

        // Draw particle node colored by speed via d3 scale
        ctx.fillStyle = speedColorScale(speed);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw expanding impulse ripple if active
      if (rippleRef.current) {
        const rip = rippleRef.current;
        rip.radius += 280 * clampedDtSec;
        rip.alpha -= 1.35 * clampedDtSec;
        if (rip.alpha <= 0) {
          rippleRef.current = null;
        } else {
          ctx.strokeStyle = `rgba(0, 242, 255, ${rip.alpha.toFixed(3)})`;
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.arc(rip.x, rip.y, rip.radius, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      const workMs = performance.now() - frameStart;
      smoothedFrameMs = smoothedFrameMs * 0.85 + workMs * 0.15;

      // Throttle telemetry pushes to ~4 Hz so React UI stays ultra-responsive
      if (ts - lastTelemetryTs >= 250 && onTelemetryRef.current) {
        const fps = Math.min(120, Math.round(1000 / Math.max(rawDtMs, 1)));
        onTelemetryRef.current({
          fps,
          frameMs: Number(Math.max(0.1, smoothedFrameMs).toFixed(2)),
          particleCount: n,
          activeLinks,
          pairChecks,
          kineticEnergy: Math.round(totalKE / 100),
          meanSpeed: Number((n > 0 ? totalSpeed / n : 0).toFixed(1)),
          momentumMag: Math.round(Math.hypot(totalPx, totalPy)),
          canvasWidth: width,
          canvasHeight: height,
        });
        lastTelemetryTs = ts;
      }

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
    };
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!interactive) return;
    const rect = e.currentTarget.getBoundingClientRect();
    pointerRef.current.x = e.clientX - rect.left;
    pointerRef.current.y = e.clientY - rect.top;
    pointerRef.current.active = true;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!interactive) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    pointerRef.current.x = x;
    pointerRef.current.y = y;
    pointerRef.current.active = true;
    pointerRef.current.down = true;
    rippleRef.current = { x, y, radius: 8, alpha: 0.85 };
  };

  const handlePointerUp = () => {
    pointerRef.current.down = false;
  };

  const handlePointerLeave = () => {
    pointerRef.current.active = false;
    pointerRef.current.down = false;
  };

  return (
    <div ref={containerRef} className={`relative w-full h-full overflow-hidden ${className}`}>
      <canvas
        ref={canvasRef}
        onPointerMove={handlePointerMove}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerLeave}
        className={`absolute inset-0 w-full h-full touch-none ${
          interactive ? 'cursor-crosshair' : 'pointer-events-none'
        }`}
      />
    </div>
  );
};
