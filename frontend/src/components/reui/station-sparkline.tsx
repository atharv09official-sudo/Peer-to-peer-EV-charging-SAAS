import React, { useMemo, useState } from 'react';

interface StationSparklineProps {
  seedId: string;
  powerKW: number;
  pricePerKWh: number;
  tick?: number;
}

/**
 * Lightweight 60fps animated SVG utilization & cost curve for station cards.
 */
export const StationSparkline: React.FC<StationSparklineProps> = ({
  seedId,
  powerKW,
  pricePerKWh,
  tick = 0,
}) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const points = useMemo(() => {
    let hash = 0;
    for (let i = 0; i < seedId.length; i++) {
      hash = (hash * 31 + seedId.charCodeAt(i)) % 997;
    }
    const hours = ['06h', '09h', '12h', '15h', '18h', '21h', 'Now'];
    return hours.map((label, idx) => {
      const wave = Math.sin((idx + 1) * 0.95 + hash * 0.1) * 0.25 + 0.65;
      const liveBoost =
        idx === hours.length - 1 ? Math.sin(tick * 0.6) * 0.08 : 0;
      const ratio = Math.min(0.98, Math.max(0.22, wave + liveBoost));
      const kw = Number((powerKW * ratio).toFixed(1));
      const cash = Math.round(kw * pricePerKWh);
      return { label, ratio, kw, cash };
    });
  }, [seedId, powerKW, pricePerKWh, tick]);

  const width = 260;
  const height = 52;
  const padX = 6;
  const padY = 6;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;

  const coords = points.map((p, i) => ({
    x: padX + (i / (points.length - 1)) * innerW,
    y: padY + (1 - p.ratio) * innerH,
    ...p,
  }));

  // Smooth cubic bezier path
  const linePath = coords.reduce((acc, pt, i, arr) => {
    if (i === 0) return `M ${pt.x} ${pt.y}`;
    const prev = arr[i - 1];
    const cx = (prev.x + pt.x) / 2;
    return `${acc} C ${cx} ${prev.y}, ${cx} ${pt.y}, ${pt.x} ${pt.y}`;
  }, '');

  const areaPath = `${linePath} L ${coords[coords.length - 1].x} ${height} L ${
    coords[0].x
  } ${height} Z`;

  const last = coords[coords.length - 1];
  const activePt = hoverIdx !== null ? coords[hoverIdx] : last;
  const gradId = `spark-${seedId.replace(/[^a-zA-Z0-9]/g, '')}`;

  return (
    <div className="rounded-lg border border-border/70 bg-muted/30 px-2.5 py-2 space-y-1">
      <div className="flex items-center justify-between text-[10px] font-mono text-muted-foreground">
        <span>
          {hoverIdx !== null ? `${activePt.label} Load` : 'Live Load Curve'}
        </span>
        <span className="tabular-nums text-foreground font-medium">
          {activePt.kw} kW • ₹{activePt.cash}/hr
        </span>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-11 w-full overflow-visible"
        onMouseLeave={() => setHoverIdx(null)}
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#00D67D" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#00D67D" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        <path d={areaPath} fill={`url(#${gradId})`} />
        <path
          d={linePath}
          fill="none"
          stroke="#00D67D"
          strokeWidth="1.8"
          strokeLinecap="round"
          className="animate-draw-path"
        />

        {/* Interactive hover vertical guide + point */}
        {coords.map((pt, idx) => (
          <g
            key={pt.label}
            onMouseEnter={() => setHoverIdx(idx)}
            className="cursor-crosshair"
          >
            <rect
              x={pt.x - innerW / (coords.length * 2)}
              y={0}
              width={innerW / coords.length}
              height={height}
              fill="transparent"
            />
            {hoverIdx === idx && (
              <>
                <line
                  x1={pt.x}
                  y1={0}
                  x2={pt.x}
                  y2={height}
                  stroke="#00D67D"
                  strokeOpacity="0.35"
                  strokeDasharray="2 2"
                />
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r="3.2"
                  fill="#00D67D"
                  stroke="hsl(var(--card))"
                  strokeWidth="1.5"
                />
              </>
            )}
          </g>
        ))}

        {/* Live pulsing end indicator */}
        {hoverIdx === null && (
          <g>
            <circle
              cx={last.x}
              cy={last.y}
              r="5"
              fill="#00D67D"
              fillOpacity="0.25"
              className="animate-ping origin-center"
              style={{ transformOrigin: `${last.x}px ${last.y}px` }}
            />
            <circle
              cx={last.x}
              cy={last.y}
              r="2.6"
              fill="#00D67D"
            />
          </g>
        )}
      </svg>
    </div>
  );
};
