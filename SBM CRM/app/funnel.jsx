/* ============================================================
   SBM CRM — Funnel visualization
   Bottleneck = stage performing WORST vs its own healthy
   benchmark (not just the lowest raw %). A 15% response rate
   is healthy even though it's a "low" number — so it should
   never be flagged just for being small.
   ============================================================ */
function Funnel({ month }) {
  const stages = FUNNEL_STAGES.map((s, i) => {
    const value = month[s.k] || 0;
    const prev = i === 0 ? null : (month[FUNNEL_STAGES[i - 1].k] || 0);
    const conv = i === 0 ? null : (prev > 0 ? (value / prev) * 100 : 0);
    // health = how the actual conversion compares to a healthy benchmark
    const health = (conv != null && s.benchmark) ? conv / s.benchmark : null;
    return { ...s, value, conv, health, i };
  });

  // bottleneck = stage furthest BELOW its benchmark (lowest health),
  // and only if it's actually underperforming (health < 1).
  let worstIdx = -1, worst = Infinity;
  stages.forEach((s) => {
    if (s.health != null && s.health < worst) { worst = s.health; worstIdx = s.i; }
  });
  const hasBottleneck = worstIdx > 0 && worst < 1;

  const top = stages[0].value || 1;

  return (
    <div className="panel funnel">
      {!hasBottleneck && stages[0].value > 0 && (
        <div className="funnel-banner ok">
          <span className="fb-dot" />
          Every stage is at or above its healthy benchmark — no bottleneck right now.
        </div>
      )}
      {stages.map((s) => {
        const width = Math.max((s.value / top) * 100, s.value > 0 ? 7 : 2);
        const isBottleneck = hasBottleneck && s.i === worstIdx;
        const belowBench = s.health != null && s.health < 1;
        return (
          <div className="funnel-row" key={s.k}>
            <div className="funnel-stage">
              <span className="idx mono">{String(s.i + 1).padStart(2, '0')}</span>
              {s.label}
            </div>
            <div className="funnel-track">
              <div className={'funnel-fill' + (isBottleneck ? ' bottleneck' : '')}
                   style={{ width: width + '%' }}>
                {fmtInt(s.value)}
              </div>
            </div>
            <div className="funnel-meta">
              {s.conv != null ? (
                <>
                  <span className={'funnel-conv ' + (isBottleneck ? 'bottleneck' : belowBench ? 'warn' : 'ok')}>
                    {fmtPct(s.conv)}
                  </span>
                  {isBottleneck ? (
                    <span className="bottleneck-tag">
                      <Icon name="flag" style={{ width: 11, height: 11 }} /> BOTTLENECK
                    </span>
                  ) : (
                    <span className="funnel-conv-label">
                      target {fmtPct(s.benchmark, 0)}
                    </span>
                  )}
                </>
              ) : (
                <span className="funnel-conv-label">top of funnel</span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

window.Funnel = Funnel;
