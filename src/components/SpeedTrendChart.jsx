export default function SpeedTrendChart({ readings = [], speedThreshold }) {
  if (!readings.length) {
    return (
      <div className="empty-state" style={{ padding: '24px 12px' }}>
        <p style={{ margin: 0 }}>Submit speed readings to view speed trends against the threshold.</p>
      </div>
    );
  }

  // Show up to the latest 12 readings in chronological order (oldest -> newest)
  const ordered = [...readings].slice(0, 12).reverse();
  const width = 520;
  const height = 210;
  const padLeft = 42;
  const padRight = 20;
  const padTop = 22;
  const padBottom = 34;
  const plotWidth = width - padLeft - padRight;
  const plotHeight = height - padTop - padBottom;

  const thresholdValue = Number.isFinite(speedThreshold) ? speedThreshold : 60;
  const maxSpeed = Math.max(
    thresholdValue + 25,
    ...ordered.map((r) => Number(r.speed) || 0),
    80
  );
  const minSpeed = 0;

  const yForSpeed = (speed) => {
    const ratio = (speed - minSpeed) / (maxSpeed - minSpeed || 1);
    return padTop + plotHeight - ratio * plotHeight;
  };

  const xForIndex = (idx) => {
    if (ordered.length === 1) {
      return padLeft + plotWidth / 2;
    }
    return padLeft + (idx / (ordered.length - 1)) * plotWidth;
  };

  const points = ordered.map((item, idx) => ({
    x: xForIndex(idx),
    y: yForSpeed(item.speed),
    ...item,
  }));

  const polylinePoints = points.map((p) => `${p.x},${p.y}`).join(' ');
  const thresholdY = yForSpeed(thresholdValue);
  const yTicks = [0, Math.round(maxSpeed / 2), Math.round(maxSpeed)];

  return (
    <div style={{ width: '100%', overflowX: 'auto' }}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        style={{ width: '100%', height: 'auto', minWidth: '300px', display: 'block' }}
        role="img"
        aria-label="Speed reading trends chart"
      >
        {/* Horizontal grid lines */}
        {yTicks.map((tick) => {
          const y = yForSpeed(tick);
          return (
            <g key={tick}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="#e2e8f0"
                strokeWidth="1"
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                fontSize="10"
                fill="#64748b"
              >
                {tick}
              </text>
            </g>
          );
        })}

        {/* Threshold reference line */}
        <line
          x1={padLeft}
          y1={thresholdY}
          x2={width - padRight}
          y2={thresholdY}
          stroke="#dc2626"
          strokeWidth="1.5"
          strokeDasharray="5 4"
        />
        <text
          x={width - padRight}
          y={Math.max(12, thresholdY - 5)}
          textAnchor="end"
          fontSize="10"
          fontWeight="600"
          fill="#b91c1c"
        >
          Limit: {thresholdValue} km/h
        </text>

        {/* Trend polyline */}
        {points.length > 1 && (
          <polyline
            fill="none"
            stroke="#2563eb"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={polylinePoints}
          />
        )}

        {/* Data points */}
        {points.map((pt) => {
          const isOver = pt.isOverspeeding;
          return (
            <g key={pt.id}>
              <circle
                cx={pt.x}
                cy={pt.y}
                r="5.5"
                fill={isOver ? '#dc2626' : '#16a34a'}
                stroke="#ffffff"
                strokeWidth="2"
              />
              <text
                x={pt.x}
                y={pt.y - 10}
                textAnchor="middle"
                fontSize="10"
                fontWeight="600"
                fill={isOver ? '#b91c1c' : '#15803d'}
              >
                {pt.speed}
              </text>
              <text
                x={pt.x}
                y={height - 10}
                textAnchor="middle"
                fontSize="9.5"
                fill="#64748b"
              >
                {pt.readingId}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
