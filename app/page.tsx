'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Play, Pause } from 'lucide-react';
import BifurcationCanvas from '../components/BifurcationCanvas';
import TimeSeriesCanvas from '../components/TimeSeriesCanvas';
import FeigenbaumChip from '../components/FeigenbaumChip';
import {
  orbit as computeOrbit,
  bifurcationSweep,
  detectPeriod,
  feigenbaumRatios,
  BIFURCATION_POINTS,
  DELTA,
  DELTA_CF,
  R_INF,
  PERIOD_3_WINDOW_OPEN,
  PERIOD_3_WINDOW_CLOSE,
} from '../utils/logistic';

const PRESETS = [
  {
    name: 'Period-2',
    r: 3.2,
    description: 'r=3.2: period-2 — the population alternates forever between two values. A stable two-step heartbeat.',
  },
  {
    name: 'Chaos Onset',
    r: 3.5699,
    description: 'r=3.5699: the period-doubling cascade accumulates and the population never settles. This is the edge of predictability.',
  },
  {
    name: 'Period-3 Window',
    r: 3.83,
    description: 'r=3.83: a stable period-3 window stabs through the chaos. Order momentarily returns inside the storm.',
  },
];

const SCRUB_SPEED = 0.0008; // r per frame

export default function Home() {
  const [r, setR] = useState(3.2);
  const [rMin] = useState(2.5);
  const [rMax] = useState(4.0);
  const [zoomRMin, setZoomRMin] = useState<number | null>(null);
  const [zoomRMax, setZoomRMax] = useState<number | null>(null);
  const [orbitData, setOrbitData] = useState<number[]>(() => computeOrbit(0.5, 3.2, 200, 300));
  const [sweep, setSweep] = useState<{ rValues: number[]; columns: number[][] } | null>(null);
  const [isAnimating, setIsAnimating] = useState(false);

  const effRMin = zoomRMin ?? rMin;
  const effRMax = zoomRMax ?? rMax;

  // Debounced bifurcation sweep on zoom/pan change
  useEffect(() => {
    const timer = setTimeout(() => {
      setSweep(bifurcationSweep(effRMin, effRMax, 1024, 1000, 50, 0.5));
    }, 150);
    return () => clearTimeout(timer);
  }, [effRMin, effRMax]);

  // Debounced orbit recompute on r change
  useEffect(() => {
    const timer = setTimeout(() => {
      setOrbitData(computeOrbit(0.5, r, 200, 300));
    }, 30);
    return () => clearTimeout(timer);
  }, [r]);

  // RAF scrub loop
  useEffect(() => {
    if (!isAnimating) return;

    let frameId: number;
    const tick = () => {
      setR((prev) => {
        let next = prev + SCRUB_SPEED;
        if (next > rMax) next = rMin;
        return parseFloat(next.toFixed(4));
      });
      frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [isAnimating, rMin, rMax]);

  const updateR = (val: number) => {
    const cleaned = Math.max(rMin, Math.min(rMax, val));
    setR(parseFloat(cleaned.toFixed(4)));
  };

  const handleStepR = (step: number) => {
    setIsAnimating(false);
    updateR(r + step);
  };

  const detectedPeriod = useMemo(() => detectPeriod(orbitData), [orbitData]);

  const pointsInWindow = useMemo(
    () => BIFURCATION_POINTS.filter((p) => p.r >= effRMin && p.r <= effRMax),
    [effRMin, effRMax]
  );
  const ratios = useMemo(() => feigenbaumRatios(pointsInWindow), [pointsInWindow]);
  const converging = pointsInWindow.length >= 3;

  // Never-settles banner
  const banner = useMemo(() => {
    const rStr = r.toFixed(4);
    if (r < R_INF - 0.0005) {
      const periodLabel = detectedPeriod > 0 ? detectedPeriod : 1;
      return {
        chaotic: false,
        text: `POPULATION: PERIODIC — SETTLES INTO A CYCLE OF LENGTH ${periodLabel}  (r = ${rStr} < 3.5699)`,
      };
    }
    if (r < PERIOD_3_WINDOW_OPEN) {
      return {
        chaotic: true,
        text: `POPULATION: CHAOTIC — NEVER SETTLES. THE EDGE OF PREDICTABILITY (r = ${rStr})`,
      };
    }
    if (r < PERIOD_3_WINDOW_CLOSE) {
      return {
        chaotic: false,
        text: `POPULATION: A STABLE PERIOD-3 WINDOW STABS THROUGH THE CHAOS (r = ${rStr})`,
      };
    }
    return {
      chaotic: true,
      text: `POPULATION: CHAOTIC AGAIN — THE WINDOW HAS CLOSED (r = ${rStr})`,
    };
  }, [r, detectedPeriod]);

  return (
    <main className="min-h-screen swiss-grid select-none pb-12">
      {/* HEADER SECTION */}
      <header className="col-span-12 p-6 swiss-border-b bg-swiss-black text-swiss-paper grid grid-cols-1 md:grid-cols-12 items-center gap-4">
        <div className="md:col-span-8">
          <div className="text-xs uppercase tracking-widest font-mono text-swiss-lightgrey/60 mb-2">
            Experiment No. 05
          </div>
          <h1 className="text-4xl md:text-6xl font-black uppercase tracking-tighter leading-none m-0">
            Route to Chaos
          </h1>
          <div className="text-xs uppercase font-mono tracking-wider text-swiss-red font-bold mt-1">
            The Logistic Map &amp; The Route to Chaos
          </div>
        </div>
        <div className="md:col-span-4 md:text-right font-mono text-xs uppercase tracking-wider text-swiss-lightgrey/60">
          xₙ₊₁ = r ⋅ xₙ(1 − xₙ)
        </div>
      </header>

      {/* INTRODUCTION TEXT */}
      <section className="col-span-12 p-6 swiss-border-b grid grid-cols-1 md:grid-cols-12 gap-6 bg-swiss-paper text-swiss-black">
        <div className="md:col-span-6 font-sans text-sm border-r border-swiss-black/10 pr-6 leading-relaxed">
          <p className="font-bold text-base mb-2">
            How does a rabbit population become weather?
          </p>
          <p className="text-swiss-grey">
            The logistic map is a one-equation population model. Below the chaos threshold, the population settles into repeating cycles. Above it, tiny differences explode into a cloud of possible futures — the same math that governs turbulence and heartbeats.
          </p>
        </div>
        <div className="md:col-span-6 font-mono text-xs text-swiss-grey leading-relaxed flex flex-col justify-between">
          <p>
            Equation: xₙ₊₁ = r ⋅ xₙ(1 − xₙ).
            <br />
            One slider controls the growth rate r. Drag it through 3.5699 and watch periodic order collapse into chaos.
          </p>
          <div className="mt-2 text-swiss-black font-bold">
            Interact with the bifurcation diagram and the live rabbit-population trace to see predictability break in public.
          </div>
        </div>
      </section>

      {/* LEFT CONTROL PANEL */}
      <div className="col-span-12 lg:col-span-4 swiss-border-r swiss-border-b lg:border-b-0 flex flex-col bg-swiss-paper">
        {/* Presets Subsection */}
        <div className="p-6 swiss-border-b">
          <span className="text-xs uppercase font-mono tracking-wider text-swiss-grey block mb-3">
            01 / Compare Presets
          </span>
          <div className="space-y-3">
            {PRESETS.map((preset, idx) => {
              const active = Math.abs(r - preset.r) < 0.0005;
              return (
                <button
                  key={idx}
                  onClick={() => {
                    setIsAnimating(false);
                    updateR(preset.r);
                  }}
                  className={`w-full text-left p-3 border transition-all ${
                    active
                      ? 'bg-swiss-black border-swiss-black text-swiss-paper'
                      : 'bg-swiss-paper border-swiss-black/20 hover:border-swiss-black text-swiss-black hover:bg-swiss-lightgrey/20'
                  }`}
                >
                  <div className="flex justify-between items-baseline mb-1">
                    <span className="font-bold text-sm uppercase tracking-tight">{preset.name}</span>
                    <span className="font-mono text-xs font-bold">{preset.r.toFixed(4)}</span>
                  </div>
                  <p className="text-[11px] opacity-80 leading-relaxed font-sans">
                    {preset.description}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Interactive Controls */}
        <div className="p-6 space-y-6 flex-1">
          <span className="text-xs uppercase font-mono tracking-wider text-swiss-grey block">
            02 / Interactive Controls
          </span>

          {/* r Slider */}
          <div className="space-y-2">
            <div className="flex justify-between items-baseline font-mono text-xs">
              <span className="uppercase tracking-wider">Growth Rate (r)</span>
              <span className="font-bold text-swiss-red text-sm">{r.toFixed(4)}</span>
            </div>
            <input
              type="range"
              min="2.5"
              max="4"
              step="0.0001"
              value={r}
              onChange={(e) => {
                setIsAnimating(false);
                setR(parseFloat(e.target.value));
              }}
              className="w-full accent-swiss-red cursor-ew-resize bg-swiss-lightgrey h-1"
            />
            {/* Fine tuning */}
            <div className="grid grid-cols-4 gap-1 pt-1 font-mono text-[10px]">
              <button
                onClick={() => handleStepR(-0.1)}
                className="border border-swiss-black/20 hover:border-swiss-black py-1 text-center"
              >
                -0.1
              </button>
              <button
                onClick={() => handleStepR(-0.001)}
                className="border border-swiss-black/20 hover:border-swiss-black py-1 text-center"
              >
                -0.001
              </button>
              <button
                onClick={() => handleStepR(0.001)}
                className="border border-swiss-black/20 hover:border-swiss-black py-1 text-center"
              >
                +0.001
              </button>
              <button
                onClick={() => handleStepR(0.1)}
                className="border border-swiss-black/20 hover:border-swiss-black py-1 text-center"
              >
                +0.1
              </button>
            </div>
            {/* Snap + Zoom controls */}
            <div className="grid grid-cols-2 gap-1 pt-1 font-mono text-[10px]">
              <button
                onClick={() => {
                  setIsAnimating(false);
                  updateR(R_INF);
                }}
                className="border border-swiss-red text-swiss-red hover:bg-swiss-red hover:text-white py-1.5 uppercase transition-colors font-bold tracking-wider"
              >
                Snap to Chaos Onset
              </button>
              <button
                onClick={() => {
                  setZoomRMin(3.55);
                  setZoomRMax(3.58);
                }}
                className="border border-swiss-black/20 hover:border-swiss-black py-1.5 uppercase transition-colors font-bold tracking-wider"
              >
                Zoom to Cascade
              </button>
            </div>
            <button
              onClick={() => {
                setZoomRMin(null);
                setZoomRMax(null);
              }}
              className="w-full mt-1 py-1.5 border border-swiss-black/20 hover:border-swiss-black font-mono text-[10px] uppercase transition-colors font-bold tracking-wider"
            >
              Reset Zoom · r ∈ [2.5, 4.0]
            </button>
            <div className="font-mono text-[10px] text-swiss-grey pt-1">
              Window: r ∈ [{effRMin.toFixed(4)}, {effRMax.toFixed(4)}]
            </div>
          </div>

          {/* Scrub Animation Controls */}
          <div className="pt-4 border-t border-swiss-black/10 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs uppercase font-mono tracking-wider text-swiss-grey">
                Scrub Sweep
              </span>
              <button
                onClick={() => setIsAnimating(!isAnimating)}
                className={`px-4 py-2 flex items-center gap-2 border font-mono text-xs uppercase font-bold transition-all ${
                  isAnimating
                    ? 'bg-swiss-red border-swiss-red text-white'
                    : 'bg-swiss-black border-swiss-black text-swiss-paper hover:bg-swiss-red hover:border-swiss-red'
                }`}
              >
                {isAnimating ? <Pause size={14} /> : <Play size={14} />}
                {isAnimating ? 'Stop Scrub' : 'Start Scrub'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* RIGHT VIZ PANEL */}
      <div className="col-span-12 lg:col-span-8 flex flex-col bg-swiss-paper">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-0 swiss-border-l">
          <div className="p-6 swiss-border-b md:swiss-border-b-0 md:swiss-border-r flex flex-col">
            <span className="text-xs uppercase font-mono tracking-wider text-swiss-grey block mb-3">
              01 / Bifurcation Diagram
            </span>
            <div className="flex-1 flex items-center justify-center">
              <BifurcationCanvas
                rMin={effRMin}
                rMax={effRMax}
                columns={sweep?.columns ?? []}
                rValues={sweep?.rValues ?? []}
                currentR={r}
              />
            </div>
          </div>
          <div
            className="p-6 flex flex-col transition-opacity duration-300"
            style={{ opacity: orbitData.length ? 1 : 0 }}
          >
            <span className="text-xs uppercase font-mono tracking-wider text-swiss-grey block mb-3">
              02 / Rabbit Population (Live)
            </span>
            <div className="flex-1 flex items-center justify-center">
              <TimeSeriesCanvas r={r} orbit={orbitData} transient={200} />
            </div>
          </div>
        </div>

        {/* Never-settles banner */}
        <div
          className={`px-6 py-3 font-mono text-xs uppercase tracking-wider swiss-border-t ${
            banner.chaotic ? 'bg-swiss-red text-white' : 'bg-swiss-black text-swiss-paper'
          }`}
        >
          {banner.text}
        </div>
      </div>

      {/* FEIGENBAUM CHIP — full-width measured-universality panel */}
      <div className="col-span-12 swiss-border-t">
        <FeigenbaumChip
          ratios={ratios}
          points={pointsInWindow}
          delta={DELTA}
          deltaCf={DELTA_CF}
          converging={converging}
        />
      </div>

      {/* FOOTER */}
      <footer className="col-span-12 swiss-border-t bg-swiss-paper">
        <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-swiss-black">
          {/* Column 1: The Equation */}
          <div className="p-8 font-sans flex flex-col justify-between">
            <div>
              <div className="text-xs font-mono font-bold tracking-widest text-swiss-red mb-3">
                01 // THE EQUATION
              </div>
              <h4 className="text-xl font-extrabold tracking-tight mb-4 uppercase">
                One Map, Two Futures
              </h4>
              <p className="text-xs text-swiss-grey leading-relaxed text-justify uppercase font-medium">
                The logistic map normalizes a rabbit population between 0 (extinction) and 1 (carrying capacity). Each generation feeds the last back into itself. The only knob is r — the growth pressure. Below 3.57 the population finds a rhythm; above it, the rhythm shatters.
              </p>
            </div>
            <div className="bg-swiss-black text-swiss-paper p-4 font-mono text-xs space-y-3 shadow-[2px_2px_0px_0px_#e62217] mt-6">
              <div>
                <span className="text-swiss-red font-bold">LOGISTIC MAP:</span>
                <div className="mt-1.5 font-semibold text-sm">xₙ₊₁ = r ⋅ xₙ(1 − xₙ)</div>
              </div>
              <div className="border-t border-swiss-paper/25 pt-3">
                <span className="text-swiss-red font-bold">DOMAIN:</span>
                <div className="mt-1.5 font-semibold">x ∈ [0, 1] · r ∈ [0, 4]</div>
              </div>
            </div>
          </div>

          {/* Column 2: The Cascade */}
          <div className="p-8 font-sans">
            <div className="text-xs font-mono font-bold tracking-widest text-swiss-red mb-3">
              02 // THE CASCADE
            </div>
            <h4 className="text-xl font-extrabold tracking-tight mb-4 uppercase">
              Period-Doubling Cascade
            </h4>
            <p className="text-xs text-swiss-grey leading-relaxed text-justify uppercase font-medium">
              As r climbs past 3, the fixed point loses stability and the population splits into two alternating values. Past 3.449 it splits again into four, then eight, then sixteen. Each bifurcation arrives faster than the last — the gaps shrink by a constant ratio δ ≈ 4.6692. At r ≈ 3.5699 the doublings pile up infinitely and the orbit never repeats: chaos.
            </p>
          </div>

          {/* Column 3: Universality */}
          <div className="p-8 font-sans flex flex-col justify-between">
            <div>
              <div className="text-xs font-mono font-bold tracking-widest text-swiss-red mb-3">
                03 // UNIVERSALITY
              </div>
              <h4 className="text-xl font-extrabold tracking-tight mb-4 uppercase">
                The Same δ Everywhere
              </h4>
              <p className="text-xs text-swiss-grey leading-relaxed text-justify uppercase font-medium">
                Feigenbaum&apos;s δ is not a property of rabbits. It is a property of period-doubling itself. The same constant appears in fluid turbulence onset, heart arrhythmia, and the dripping faucet — any system that doubles its way to chaos obeys this number.
              </p>
            </div>
            <div className="bg-swiss-black text-swiss-paper p-4 font-mono text-xs space-y-3 shadow-[2px_2px_0px_0px_#e62217] mt-6">
              <div>
                <span className="text-swiss-red font-bold">FEIGENBAUM δ:</span>
                <div className="mt-1.5 font-semibold text-sm">4.669201609102990</div>
              </div>
              <div className="border-t border-swiss-paper/25 pt-3">
                <span className="text-swiss-red font-bold">ONSET OF CHAOS:</span>
                <div className="mt-1.5 font-semibold">r∞ ≈ 3.569945672</div>
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-swiss-black p-4 text-center font-mono text-[9px] uppercase tracking-widest text-swiss-lightgrey/40">
          EXPERIMENT NO. 05 // THE ROUTE TO CHAOS // EST. 2026
        </div>
      </footer>
    </main>
  );
}
