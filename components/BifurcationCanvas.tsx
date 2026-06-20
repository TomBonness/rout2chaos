'use client';

import React, { useRef, useEffect, useState } from 'react';

interface BifurcationCanvasProps {
  rMin: number;
  rMax: number;
  columns: number[][];
  rValues: number[];
  currentR: number;
  className?: string;
}

export default function BifurcationCanvas({
  rMin,
  rMax,
  columns,
  rValues,
  currentR,
  className = '',
}: BifurcationCanvasProps) {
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
    const topMargin = height * 0.06;
    const bottomMargin = height * 0.12;
    const plotW = width - marginX - rightMargin;
    const plotH = height - topMargin - bottomMargin;
    const rSpan = rMax - rMin || 1;

    const rToPx = (r: number) => marginX + ((r - rMin) / rSpan) * plotW;
    const vToPx = (v: number) => topMargin + (1 - v) * plotH;

    // Draw points
    ctx.fillStyle = '#000000';
    const columnCount = Math.min(columns.length, rValues.length);
    for (let i = 0; i < columnCount; i++) {
      const xPx = rToPx(rValues[i]);
      const column = columns[i];
      for (let j = 0; j < column.length; j++) {
        const v = column[j];
        if (Number.isFinite(v)) {
          ctx.fillRect(xPx, vToPx(v), 1, 1);
        }
      }
    }

    // Draw frame and axes
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 1;
    ctx.strokeRect(marginX, topMargin, plotW, plotH);

    ctx.fillStyle = '#555555';
    ctx.font = '10px "JetBrains Mono", monospace';
    ctx.textBaseline = 'top';
    ctx.textAlign = 'center';

    const rTicks: number[] = [];
    for (let tick = Math.ceil(rMin * 2) / 2; tick <= rMax + 1e-9; tick += 0.5) {
      if (tick >= rMin - 1e-9) rTicks.push(tick);
    }
    if (!rTicks.some((tick) => Math.abs(tick - rMin) < 1e-6)) rTicks.unshift(rMin);
    if (!rTicks.some((tick) => Math.abs(tick - rMax) < 1e-6)) rTicks.push(rMax);

    rTicks.forEach((tick) => {
      const x = rToPx(tick);
      ctx.beginPath();
      ctx.moveTo(x, topMargin + plotH);
      ctx.lineTo(x, topMargin + plotH + 4);
      ctx.stroke();
      ctx.fillText(tick.toFixed(tick % 1 === 0 ? 1 : 2), x, topMargin + plotH + 7);
    });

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

    // Draw current-r cursor
    if (currentR >= rMin && currentR <= rMax) {
      const x = rToPx(currentR);
      ctx.strokeStyle = '#e62217';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x, topMargin);
      ctx.lineTo(x, height - bottomMargin);
      ctx.stroke();
    }
  }, [dimensions, columns, rValues, currentR, rMin, rMax]);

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
      <div className="absolute top-4 left-4 font-mono text-[9px] uppercase tracking-widest text-swiss-black bg-swiss-paper border border-swiss-black px-2 py-1 select-none pointer-events-none">
        Canvas: {dimensions.width}x{dimensions.height} px
      </div>
    </div>
  );
}
