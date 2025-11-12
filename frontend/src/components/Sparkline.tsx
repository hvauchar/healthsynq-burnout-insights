import { useMemo, useState } from "react";

type SparklineDatum = {
  timestamp: string;
  value: number | null;
};

export type SparklineProps = {
  data: SparklineDatum[];
  color?: string;
  height?: number;
  strokeWidth?: number;
  valueFormatter?: (value: number) => string;
  emptyLabel?: string;
};

function formatLabel(value: number, formatter?: (value: number) => string): string {
  if (Number.isNaN(value)) {
    return "";
  }
  if (formatter) {
    return formatter(value);
  }
  if (Math.abs(value) >= 100) {
    return value.toFixed(0);
  }
  if (Math.abs(value) >= 10) {
    return value.toFixed(1);
  }
  return value.toFixed(2);
}

export function Sparkline({
  data,
  color = "#38bdf8",
  height = 64,
  strokeWidth = 2,
  valueFormatter,
  emptyLabel = "No data available",
}: SparklineProps) {
  const filtered = useMemo(
    () => data.filter((point) => point.value !== null && !Number.isNaN(point.value ?? Number.NaN)),
    [data],
  );

  if (filtered.length === 0) {
    return (
      <div className="sparkline sparkline--empty" role="status">
        <span>{emptyLabel}</span>
      </div>
    );
  }

  const values = filtered.map((point) => point.value ?? 0);
  const minValue = Math.min(...values);
  const maxValue = Math.max(...values);
  const range = maxValue - minValue || 1;
  const width = Math.max(140, filtered.length * 26);
  const verticalPadding = 8;
  const horizontalPadding = 8;

  const points = useMemo(
    () =>
      filtered.map((point, index) => {
        const normalizedX = filtered.length === 1 ? 0.5 : index / (filtered.length - 1);
        const x = horizontalPadding + normalizedX * (width - horizontalPadding * 2);
        const normalizedY = (point.value! - minValue) / range;
        const y = height - verticalPadding - normalizedY * (height - verticalPadding * 2);
        const label = formatLabel(point.value!, valueFormatter);
        const dateLabel = new Date(point.timestamp).toLocaleDateString(undefined, {
          month: "short",
          day: "numeric",
        });
        return {
          timestamp: point.timestamp,
          value: point.value!,
          x,
          y,
          label,
          dateLabel,
          isLatest: index === filtered.length - 1,
        };
      }),
    [filtered, height, horizontalPadding, minValue, range, valueFormatter, verticalPadding, width],
  );

  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const hoveredPoint = hoverIndex !== null ? points[hoverIndex] : null;

  const latestPoint = points[points.length - 1];
  const polylinePoints = points.map((point) => `${point.x},${point.y}`).join(" ");

  return (
    <div className="sparkline">
      <div className="sparkline__chart" style={{ width }}>
        <svg
          className="sparkline__svg"
          width={width}
          height={height}
          role="img"
          aria-label="Trend sparkline"
          onMouseLeave={() => setHoverIndex(null)}
        >
          <polyline
            className="sparkline__path"
            points={polylinePoints}
            stroke={color}
            strokeWidth={strokeWidth}
            fill="none"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          {points.map((point, index) => (
            <circle
              key={`${point.timestamp}-${index}`}
              className={`sparkline__point${hoverIndex === index ? " sparkline__point--active" : ""}`}
              cx={point.x}
              cy={point.y}
              r={hoverIndex === index ? (point.isLatest ? 4 : 3.2) : point.isLatest ? 3.5 : 2.5}
              fill={hoverIndex === index || point.isLatest ? color : "#fff"}
              stroke={color}
              strokeWidth={hoverIndex === index ? (point.isLatest ? 2.4 : 2) : point.isLatest ? 2 : 1.5}
              onMouseEnter={() => setHoverIndex(index)}
              onFocus={() => setHoverIndex(index)}
              onBlur={() => setHoverIndex((current) => (current === index ? null : current))}
              tabIndex={0}
            >
              <title>{`${point.label} on ${point.dateLabel}`}</title>
            </circle>
          ))}
        </svg>
        {hoveredPoint && (
          <div
            className="sparkline__tooltip"
            style={{ left: `${hoveredPoint.x}px`, top: `${hoveredPoint.y}px` }}
            role="presentation"
          >
            <span className="sparkline__tooltip-value">{hoveredPoint.label}</span>
            <span className="sparkline__tooltip-date">{hoveredPoint.dateLabel}</span>
          </div>
        )}
      </div>
      <div className="sparkline__footer">
        <span className="sparkline__value">{latestPoint.label}</span>
        <span className="sparkline__date">{latestPoint.dateLabel}</span>
      </div>
    </div>
  );
}
