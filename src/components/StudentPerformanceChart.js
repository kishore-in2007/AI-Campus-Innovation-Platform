import { useMemo, useState } from "react";

function StudentPerformanceChart({ data = [] }) {
  const [hoverIndex, setHoverIndex] = useState(null);

  const points = useMemo(() => {
    if (!data.length) return [];
    const maxY = 100;
    const width = 600;
    const height = 200;
    const padding = 40;
    const chartWidth = width - padding * 2;
    const chartHeight = height - padding * 2;
    const step = data.length > 1 ? chartWidth / (data.length - 1) : 0;

    return data.map((d, i) => {
      const x = padding + i * step;
      const y = height - padding - (d.percentage / maxY) * chartHeight;
      return { ...d, x, y };
    });
  }, [data]);

  const linePath = useMemo(() => {
    if (!points.length) return "";
    return points
      .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`)
      .join(" ");
  }, [points]);

  return (
    <div style={{ position: "relative", width: "100%" }}>
      <svg viewBox="0 0 600 200" style={{ width: "100%", height: "200px" }}>
        <rect x="0" y="0" width="600" height="200" fill="#0f172a" rx="10" />
        <path d={linePath} fill="none" stroke="#38bdf8" strokeWidth="3" />
        {points.map((p, i) => (
          <g key={p.label}>
            <circle
              cx={p.x}
              cy={p.y}
              r={hoverIndex === i ? 6 : 4}
              fill="#38bdf8"
              onMouseEnter={() => setHoverIndex(i)}
              onMouseLeave={() => setHoverIndex(null)}
            />
            <text
              x={p.x}
              y={180}
              fontSize="10"
              fill="#94a3b8"
              textAnchor="middle"
            >
              {p.label}
            </text>
          </g>
        ))}
      </svg>
      {hoverIndex !== null && points[hoverIndex] && (
        <div
          style={{
            position: "absolute",
            left: `${(points[hoverIndex].x / 600) * 100}%`,
            top: `${(points[hoverIndex].y / 200) * 100}%`,
            transform: "translate(-50%, -120%)",
            background: "rgba(15, 23, 42, 0.95)",
            color: "#e2e8f0",
            padding: "6px 10px",
            borderRadius: "8px",
            fontSize: "0.85rem",
            border: "1px solid rgba(148, 163, 184, 0.35)",
            pointerEvents: "none",
            whiteSpace: "nowrap",
          }}
        >
          {points[hoverIndex].label}: {points[hoverIndex].percentage}%
        </div>
      )}
    </div>
  );
}

export default StudentPerformanceChart;
