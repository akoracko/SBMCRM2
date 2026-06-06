/* ============================================================
   SBM CRM — Equity curve chart (SVG area + line)
   ============================================================ */
const { useState: useStateC, useMemo: useMemoC } = React;

/*
  props:
    points: [{ key, value, growth }]   growth = MoM % vs prior point (null for first)
    color, formatVal, title, sub, total
    highlightCurrent: key of the selected month (draws a marker ring)
*/
function EquityChart({ points, color, formatVal, title, sub, total, currentKey }) {
  const [hover, setHover] = useStateC(null);

  const W = 760, H = 260;
  const padL = 16, padR = 16, padT = 50, padB = 28;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const geom = useMemoC(() => {
    if (!points.length) return null;
    const max = Math.max(...points.map(p => p.value), 1);
    const min = 0;
    const n = points.length;
    const x = i => padL + (n === 1 ? innerW / 2 : (innerW * i) / (n - 1));
    const y = v => padT + innerH - ((v - min) / (max - min || 1)) * innerH;
    const pts = points.map((p, i) => ({ ...p, cx: x(i), cy: y(p.value), i }));
    const line = pts.map((p, i) => (i ? 'L' : 'M') + p.cx.toFixed(1) + ' ' + p.cy.toFixed(1)).join(' ');
    const area = line + ` L${pts[pts.length - 1].cx.toFixed(1)} ${(padT + innerH).toFixed(1)} L${pts[0].cx.toFixed(1)} ${(padT + innerH).toFixed(1)} Z`;
    // gridlines (4 horizontal)
    const grid = [0, 0.25, 0.5, 0.75, 1].map(f => padT + innerH - f * innerH);
    return { pts, line, area, max, grid };
  }, [points]);

  if (!geom) {
    return (
      <div className="panel chart-card">
        <div className="chart-head"><div><div className="chart-title">{title}</div><div className="chart-sub">{sub}</div></div></div>
        <div className="chart-empty">No data yet — add a month to build the curve</div>
      </div>
    );
  }

  const gid = 'grad_' + title.replace(/\W/g, '');
  const active = hover != null ? geom.pts[hover] : null;

  return (
    <div className="panel chart-card">
      <div className="chart-head">
        <div>
          <div className="chart-title">{title}</div>
          <div className="chart-sub">{sub}</div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div className="chart-total mono" style={{ color }}>{total}</div>
          <div className="chart-sub">latest</div>
        </div>
      </div>

      <svg className="chart-svg" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none"
           onMouseLeave={() => setHover(null)}>
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.42" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* gridlines */}
        {geom.grid.map((gy, i) => (
          <line key={i} x1={padL} x2={W - padR} y1={gy} y2={gy}
                stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
        ))}

        {/* area + line */}
        <path d={geom.area} fill={`url(#${gid})`} />
        <path d={geom.line} fill="none" stroke={color} strokeWidth="2.5" />

        {/* hover guide */}
        {active && (
          <line x1={active.cx} x2={active.cx} y1={padT} y2={padT + innerH}
                stroke={color} strokeOpacity="0.35" strokeWidth="1" strokeDasharray="3 3" />
        )}

        {/* points + value & growth labels */}
        {geom.pts.map((p) => {
          const isCur = p.key === currentKey;
          const isHover = hover === p.i;
          const showGrowth = p.growth != null;
          const gUp = p.growth >= 0;
          return (
            <g key={p.key}>
              {/* MoM growth chip (top line) */}
              {showGrowth && (
                <text x={p.cx} y={p.cy - 28} textAnchor="middle"
                      fontFamily="var(--mono)" fontSize="10.5" fontWeight="600"
                      fill={gUp ? 'var(--green-bright)' : 'var(--red)'}>
                  {(gUp ? '▲' : '▼') + Math.abs(p.growth).toFixed(0) + '%'}
                </text>
              )}
              {/* actual value plotted at the point */}
              <text x={p.cx} y={p.cy - 13} textAnchor="middle"
                    fontFamily="var(--mono)" fontSize="13" fontWeight="700"
                    fill={isCur ? color : 'var(--text)'}>
                {formatVal(p.value)}
              </text>
              <circle cx={p.cx} cy={p.cy} r={isHover ? 6 : isCur ? 5 : 3.5}
                      fill={isCur ? color : 'var(--bg)'} stroke={color} strokeWidth="2.5" />
              {isCur && <circle cx={p.cx} cy={p.cy} r="9" fill="none" stroke={color} strokeOpacity="0.4" strokeWidth="1.5" />}
              {/* x label */}
              <text x={p.cx} y={H - 9} textAnchor="middle"
                    fontFamily="var(--mono)" fontSize="11"
                    fill={isCur ? color : 'var(--text-mute)'} fontWeight={isCur ? 700 : 400}>
                {monthShort(p.key)}
              </text>
              {/* invisible hover hit area */}
              <rect x={p.cx - 22} y={padT} width="44" height={innerH} fill="transparent"
                    onMouseEnter={() => setHover(p.i)} />
            </g>
          );
        })}
      </svg>
    </div>
  );
}

window.EquityChart = EquityChart;
