'use client';

import React, { useRef, useEffect, useState } from 'react';

interface TimeSeriesCanvasProps {
  r: number;
  orbit: number[];
  transient: number;
  className?: string;
}

export default function TimeSeriesCanvas({
  r,
  orbit,
  transient,
  className = '',
}: TimeSeriesCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 500, height: 500 });

  // Track container resize
  useEffect(() => {
    if (!containerRef.current) return;

    const resizeObserver = new ResizeObserver((entries) => {
      for (let entry of entries) {
        const { width, height } = entry.contentRect;
        // Keep it square or fit container
        const size = Math.max(Math.min(width, height, 800), 300);
        setDimensions({ width: size, height: size });
      }
    });

    resizeObserver.observe(containerRef.current);
    return () => resizeObserver.disconnect();
  }, []);

  // Handle canvas drawing
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = dimensions.width * dpr;
    canvas.height = dimensions.height * dpr;
    ctx.scale(dpr, dpr);

    // Clear canvas
    ctx.clearRect(0, 0, dimensions.width, dimensions.height);

    const width = dimensions.width;
    const height = dimensions.height;
    const marginX = Math.max(34, width * 0.08);
    const rightMargin = Math.max(16, width * 0.035);
    const topMargin = Math.max(42, height * 0.12);
    const bottomMargin = height * 0.12;
    const plotW = width - marginX - rightMargin;
    const plotH = height - topMargin - bottomMargin;
    const denominator = Math.max(1, orbit.length - 1);

    const iToPx = (index: number) => marginX + (index / denominator) * plotW;
    const vToPx = (value: number) => topMargin + (1 - value) * plotH;

    // Title strip
    ctx.fillStyle = '#000000';
    ctx.font = '10px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(`RABBIT POPULATION · r = ${r.toFixed(4)} · ${orbit.length} GEN`, marginX, 12);
    ctx.fillStyle = '#555555';
    ctx.fillText(`DISCARDED WARMUP: ${transient} ITERATES`, marginX, 26);

    // Draw frame and axes
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 1;
    ctx.strokeRect(marginX, topMargin, plotW, plotH);

    ctx.fillStyle = '#555555';
    ctx.font = '10px "JetBrains Mono", monospace';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    [0, 0.5, 1].forEach((tick) => {
      const y = vToPx(tick);
      ctx.beginPath();
      ctx.moveTo(marginX - 4, y);
      ctx.lineTo(marginX, y);
      ctx.stroke();
      ctx.fillText(tick.toFixed(1), marginX - 7, y);
    });

    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    [0, Math.floor(orbit.length / 2), Math.max(0, orbit.length - 1)].forEach((tick) => {
      const x = iToPx(tick);
      ctx.beginPath();
      ctx.moveTo(x, topMargin + plotH);
      ctx.lineTo(x, topMargin + plotH + 4);
      ctx.stroke();
      ctx.fillText(String(tick), x, topMargin + plotH + 7);
    });

    // Draw population trace
    ctx.strokeStyle = '#e62217';
    ctx.lineWidth = 2;
    ctx.beginPath();
    let hasStarted = false;

    for (let i = 0; i < orbit.length; i++) {
      const value = orbit[i];
      if (!Number.isFinite(value)) {
        hasStarted = false;
        continue;
      }

      const x = iToPx(i);
      const y = vToPx(value);
      if (hasStarted) {
        ctx.lineTo(x, y);
      } else {
        ctx.moveTo(x, y);
        hasStarted = true;
      }
    }

    ctx.stroke();
  }, [dimensions, orbit, r, transient]);

  return (
    <div
      ref={containerRef}
      className={`w-full h-full min-h-[400px] flex items-center justify-center bg-swiss-paper relative ${className}`}
    >
      <canvas
        ref={canvasRef}
        width={dimensions.width}
        height={dimensions.height}
        className="block max-w-full"
        style={{ width: dimensions.width, height: dimensions.height }}
      />

      {/* Tiny overlay info in Swiss style */}
      <div className="absolute top-4 right-4 font-mono text-[9px] uppercase tracking-widest text-swiss-black bg-swiss-paper border border-swiss-black px-2 py-1 select-none pointer-events-none">
        Canvas: {dimensions.width}x{dimensions.height} px
      </div>
    </div>
  );
}
