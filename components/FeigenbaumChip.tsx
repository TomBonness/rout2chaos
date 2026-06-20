import React from 'react';

interface FeigenbaumChipProps {
  ratios: number[];
  points: { n: number; r: number; period: number }[];
  delta: number;
  deltaCf: number[];
  converging: boolean;
}

export default function FeigenbaumChip({
  ratios,
  points,
  delta,
  deltaCf,
  converging,
}: FeigenbaumChipProps) {
  const latestRatio = ratios.length > 0 ? ratios[ratios.length - 1] : null;
  const collapseDiagnostic = converging
    ? `The ratio of each gap to the next is ${ratios.map((ratio) => ratio.toFixed(3)).join(' → ')}. These are measured from the bifurcation diagram — and they are piling up against ${delta.toFixed(4)}.`
    : 'Drag the slider toward r = 3.5699 and zoom into the cascade to see at least three period-doubling points. The ratios of the gaps between them are about to converge.';
  const cfHead = deltaCf[0] ?? 4;
  const cfTail = deltaCf.slice(1);

  return (
    <div className="flex flex-col h-full bg-swiss-paper text-swiss-black font-sans divide-y divide-swiss-black">
      {/* Title */}
      <div className="p-6 bg-swiss-black text-swiss-paper">
        <div className="text-xs uppercase tracking-widest font-mono mb-1 text-swiss-lightgrey/60">Section 03</div>
        <h2 className="text-2xl font-black uppercase tracking-tight">Mathematical Panel</h2>
      </div>

      {/* Bifurcation Cascade */}
      <div className="p-6 flex flex-col justify-between">
        <div>
          <span className="text-xs uppercase font-mono tracking-wider text-swiss-grey block mb-1">Bifurcation Cascade</span>
          <div className="text-5xl font-black tracking-tighter text-swiss-black">
            {points.length} / 5
          </div>
        </div>
        <div className="mt-4 pt-4 border-t border-swiss-black/10 flex justify-between items-end">
          <div>
            <span className="text-xs uppercase font-mono tracking-wider text-swiss-grey block">Measured δ (Latest)</span>
            <div className="font-mono text-lg font-bold">{latestRatio === null ? '—' : latestRatio.toFixed(4)}</div>
          </div>
          {points.length < 3 && (
            <span className="bg-swiss-red text-white text-[10px] uppercase font-mono px-2 py-0.5 font-bold tracking-wider">
              Need ≥3 Points
            </span>
          )}
        </div>
      </div>

      {/* Feigenbaum Ratios */}
      <div className="p-6">
        <span className="text-xs uppercase font-mono tracking-wider text-swiss-grey block mb-1">Feigenbaum Ratios</span>
        <div className="flex items-baseline justify-between mb-2">
          <div className="text-4xl font-black text-swiss-red">
            {latestRatio === null ? '—' : latestRatio.toFixed(4)}
          </div>
          <span className="text-xs font-mono uppercase text-swiss-grey">
            {converging ? 'Converging' : 'Measuring'}
          </span>
        </div>
        
        {/* Progress bar in Swiss poster style */}
        <div className="w-full h-4 bg-swiss-lightgrey border border-swiss-black relative overflow-hidden mb-4">
          <div 
            className="h-full bg-swiss-red border-r border-swiss-black transition-all duration-300"
            style={{ width: `${(points.length / 5) * 100}%` }}
          />
        </div>

        {/* Textual Space Utilization Analysis */}
        <div className="bg-swiss-lightgrey/30 border border-swiss-black/15 p-4 text-xs leading-relaxed text-swiss-grey font-mono">
          <span className="text-swiss-black font-bold uppercase block mb-1">Collapse Diagnostic:</span>
          {collapseDiagnostic}
        </div>
      </div>

      {/* Continued Fraction */}
      <div className="p-6">
        <span className="text-xs uppercase font-mono tracking-wider text-swiss-grey block mb-3">Continued Fraction of δ</span>
        <div className="flex items-center flex-wrap gap-1 mb-4 font-mono">
          <span className="text-swiss-grey text-sm">[{cfHead};</span>
          {cfTail.map((term, index) => {
            const isOne = term === 1;
            return (
              <React.Fragment key={index}>
                <span 
                  className={`px-2 py-1 text-sm font-bold border transition-colors ${
                    isOne 
                      ? 'bg-swiss-red/10 border-swiss-red text-swiss-red' 
                      : 'bg-swiss-black text-swiss-paper border-swiss-black'
                  }`}
                  title={isOne ? "1 represents the slowest convergence (hardest to approximate)" : `Term: ${term}`}
                >
                  {term}
                </span>
                {index < cfTail.length - 1 && <span className="text-swiss-grey text-sm">,</span>}
              </React.Fragment>
            );
          })}
          <span className="text-swiss-grey text-sm">, … ]</span>
        </div>

        {/* Math explanation */}
        <div className="text-xs text-swiss-grey leading-relaxed space-y-2 border-l border-swiss-black/20 pl-3">
          <p>
            The continued fraction of the Feigenbaum constant. The small terms (the 1s and 2s) mean δ is hard to approximate by a rational.
          </p>
          <p>
            That is why the same <strong className="text-swiss-black font-bold">δ</strong> shows up in every period-doubling system: <strong className="text-swiss-red font-bold">fluid turbulence</strong>, heart arrhythmia, dripping faucets.
          </p>
          <p>
            Here the number is not decoration: the ratios above are measured from the active bifurcation window and then compared against δ.
          </p>
        </div>
      </div>

      {/* Cascade Points */}
      <div className="p-6 bg-swiss-lightgrey/30">
        <span className="text-xs uppercase font-mono tracking-wider text-swiss-grey block mb-3">
          Cascade Points
        </span>
        <p className="text-xs text-swiss-grey mb-4 leading-relaxed font-sans">
          Superstable period-doubling points inside the active zoom window. Their shrinking gaps produce the measured δ ratios:
        </p>

        <div className="grid grid-cols-2 gap-2">
          {points.slice(0, 4).map((point, idx) => {
            return (
              <div
                key={point.n}
                className="p-3 border border-swiss-black bg-swiss-paper text-swiss-black flex flex-col justify-between"
              >
                <div className="flex justify-between items-start w-full">
                  <span className="font-mono text-[9px] uppercase opacity-75">
                    Order {idx + 1}
                  </span>
                  <span className="text-[8px] font-bold tracking-widest px-1 font-mono uppercase bg-swiss-red text-white">
                    2^{point.n}
                  </span>
                </div>
                <div className="mt-2 flex items-baseline justify-between w-full">
                  <span className="text-xl font-black font-mono leading-none">
                    {point.r.toFixed(6)}
                  </span>
                  <span className="font-mono text-xs opacity-75">
                    p={point.period}
                  </span>
                </div>
              </div>
            );
          })}
          {points.length === 0 && (
            <div className="col-span-2 p-3 border border-swiss-black bg-swiss-paper text-swiss-grey font-mono text-xs uppercase">
              No cascade points in this window.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
