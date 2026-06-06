/* ============================================================
   SBM CRM — Tab 1: Business Overview
   ============================================================ */
const { useMemo: useMemoO } = React;

/* MoM delta chip */
function Delta({ curr, prev, lowerBetter }) {
  if (prev == null || prev === 0 || curr == null) {
    return <span className="delta flat">— no prior</span>;
  }
  const change = ((curr - prev) / Math.abs(prev)) * 100;
  if (Math.abs(change) < 0.05) return <span className="delta flat">0%</span>;
  const improved = lowerBetter ? change < 0 : change > 0;
  return (
    <span className={'delta ' + (improved ? 'up' : 'down')}>
      <Icon name={change > 0 ? 'up' : 'down'} />
      {Math.abs(change).toFixed(1)}%
    </span>
  );
}

function KpiCard({ cfg, value, prevValue }) {
  const display = cfg.kind === 'money' ? fmtGBP(value) : fmtPct(value);
  return (
    <div className={'kpi' + (cfg.cost ? ' cost' : '')}>
      <div className="kpi-label">{cfg.label}</div>
      <div className="kpi-value">{display}</div>
      <div className="kpi-foot">
        <Delta curr={value} prev={prevValue} lowerBetter={cfg.lowerBetter} />
        <span style={{ color: 'var(--text-mute)' }}>vs last mo.</span>
      </div>
    </div>
  );
}

function Overview({ months, setMonths, selected, setSelected, clients }) {
  const keys = useMemoO(() => Object.keys(months).sort(), [months]);
  const data = months[selected] || blankMonth();
  const prevKey = prevMonthKey(selected);
  const prevData = months[prevKey] || null;

  const kpis = calcKPIs(data);
  const prevKpis = prevData ? calcKPIs(prevData) : null;

  const updateField = (k, raw) => {
    const num = raw === '' ? 0 : Math.max(0, Number(raw) || 0);
    setMonths(prev => ({ ...prev, [selected]: { ...(prev[selected] || blankMonth()), [k]: num } }));
  };

  const addMonth = () => {
    const latest = keys.length ? keys[keys.length - 1] : currentMonthKey();
    let nk = nextMonthKey(latest);
    while (months[nk]) nk = nextMonthKey(nk);
    setMonths(prev => ({ ...prev, [nk]: blankMonth() }));
    setSelected(nk);
  };

  // ensure selected exists in dropdown even if brand new
  const allKeys = keys.includes(selected) ? keys : [...keys, selected].sort();

  /* equity curve points */
  const revPoints = useMemoO(() => {
    return keys.map((k, i) => {
      const v = months[k].revenue || 0;
      const pv = i > 0 ? (months[keys[i - 1]].revenue || 0) : null;
      const growth = pv != null && pv > 0 ? ((v - pv) / pv) * 100 : (i === 0 ? null : (v > 0 ? 100 : 0));
      return { key: k, value: v, growth: i === 0 ? null : growth };
    });
  }, [months, keys]);

  const actPoints = useMemoO(() => {
    return keys.map((k, i) => {
      const v = months[k].clientsSigned || 0;
      const pv = i > 0 ? (months[keys[i - 1]].clientsSigned || 0) : null;
      const growth = i === 0 ? null : (pv > 0 ? ((v - pv) / pv) * 100 : (v > 0 ? 100 : 0));
      return { key: k, value: v, growth };
    });
  }, [months, keys]);

  const latestRev = revPoints.length ? revPoints[revPoints.length - 1].value : 0;
  const latestSigned = actPoints.length ? actPoints[actPoints.length - 1].value : 0;

  /* ---- client portfolio metrics ---- */
  const totalIncome = useMemoO(() => keys.reduce((s, k) => s + (months[k].revenue || 0), 0), [months, keys]);
  const statusCounts = useMemoO(() => {
    const c = {}; STATUSES.forEach(s => c[s] = 0);
    (clients || []).forEach(cl => { if (c[cl.status] != null) c[cl.status]++; });
    return c;
  }, [clients]);
  const monetised = statusCounts['Monetised'] || 0;
  const avgIncomePerMonetised = monetised > 0 ? totalIncome / monetised : 0;
  const totalClients = (clients || []).length;

  /* ---- lifetime return on outreach spend ---- */
  const totalSpend = useMemoO(() => keys.reduce((s, k) => s + (months[k].senderCost || 0), 0), [months, keys]);
  const roos = totalSpend > 0 ? totalIncome / totalSpend : 0;

  return (
    <div>
      {/* ---- month bar + inputs ---- */}
      <div className="section-head">
        <h2>Monthly Inputs</h2>
        <div className="rule" />
        <div className="month-bar">
          <select className="month-select" value={selected} onChange={e => setSelected(e.target.value)}>
            {allKeys.map(k => <option key={k} value={k}>{monthLabel(k)}</option>)}
          </select>
          <button className="ghost-btn" onClick={addMonth}>
            <Icon name="plus" /> New month
          </button>
        </div>
      </div>

      <div className="input-grid">
        {INPUT_FIELDS.map(f => (
          <div className="input-cell" key={f.k}>
            <label><span className={'dot ' + f.dot} />{f.label}</label>
            <input className="cell-input mono" type="number" min="0"
                   value={data[f.k] === 0 ? '' : data[f.k]}
                   placeholder="0"
                   onChange={e => updateField(f.k, e.target.value)} />
          </div>
        ))}
      </div>
      <div className="hint">Editing <strong style={{ color: 'var(--text-dim)' }}>{monthLabel(selected)}</strong> · figures save automatically · deltas compare to {monthLabel(prevKey)}</div>

      {/* ---- KPI cards ---- */}
      <div className="section-head"><h2>Key Performance Indicators</h2><div className="rule" /></div>
      <div className="kpi-grid">
        {KPI_CARDS.map(cfg => (
          <KpiCard key={cfg.k} cfg={cfg} value={kpis[cfg.k]} prevValue={prevKpis ? prevKpis[cfg.k] : null} />
        ))}
      </div>

      {/* ---- lifetime ROOS ---- */}
      <div className="section-head"><h2>Return on Outreach Spend</h2><div className="rule" /></div>
      <div className="roos-card panel">
        <div className="roos-hero">
          <div className="roos-multiple mono">{fmtMultiple(roos)}</div>
          <div className="roos-caption">
            <div className="roos-title">Lifetime ROOS</div>
            <div className="roos-sub">
              For every $1 spent on outreach, you've generated <strong>{fmtUSD(roos)}</strong> in revenue.
            </div>
          </div>
        </div>
        <div className="roos-breakdown">
          <div className="roos-stat">
            <div className="rs-label">Total revenue generated</div>
            <div className="rs-value mono" style={{ color: 'var(--green-bright)' }}>{fmtUSD(totalIncome)}</div>
            <div className="rs-note">all months combined</div>
          </div>
          <div className="roos-divider" />
          <div className="roos-stat">
            <div className="rs-label">Total outreach spend</div>
            <div className="rs-value mono" style={{ color: 'var(--amber)' }}>{fmtUSD(totalSpend)}</div>
            <div className="rs-note">all months combined</div>
          </div>
        </div>
      </div>
      <div className="hint" style={{ marginTop: 10 }}>
        Lifetime, not monthly — this accounts for the lag between paying for outreach and clients monetising months later.
      </div>

      {/* ---- funnel ---- */}
      <div className="section-head"><h2>Conversion Funnel</h2><div className="rule" /></div>
      <Funnel month={data} />

      {/* ---- equity curves ---- */}
      <div className="section-head"><h2>Equity Curves</h2><div className="rule" /></div>
      <div className="grid two-col" style={{ gridTemplateColumns: '1fr 1fr' }}>
        <EquityChart
          points={revPoints} color="var(--green-bright)"
          formatVal={fmtUSD} title="Revenue Generated"
          sub="monthly · value & MoM change per point"
          total={fmtUSD(latestRev)} currentKey={selected} />
        <EquityChart
          points={actPoints} color="#38bdf8"
          formatVal={fmtInt} title="Clients Signed"
          sub="monthly · value & MoM change per point"
          total={fmtInt(latestSigned)} currentKey={selected} />
      </div>

      {/* ---- total clients / portfolio ---- */}
      <div className="section-head"><h2>Total Clients</h2><div className="rule" /></div>
      <div className="kpi-grid" style={{ marginBottom: 14 }}>
        {[
          { label: 'Total clients', value: fmtInt(totalClients) },
          { label: 'Monetised clients', value: fmtInt(monetised), green: true },
          { label: 'Total income (all months)', value: fmtUSD(totalIncome), green: true },
          { label: 'Avg income / monetised client', value: fmtUSD(avgIncomePerMonetised) },
        ].map((s, i) => (
          <div className="kpi" key={i}>
            <div className="kpi-label">{s.label}</div>
            <div className="kpi-value" style={s.green ? { color: 'var(--green-bright)' } : null}>{s.value}</div>
          </div>
        ))}
      </div>
      <div className="hint" style={{ marginTop: -4, marginBottom: 12 }}>
        Avg income / monetised client = total income ÷ {monetised || 0} monetised client{monetised === 1 ? '' : 's'}
      </div>
      <div className="panel" style={{ padding: '18px 22px' }}>
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 12 }}>
          <div className="chart-title">Status breakdown</div>
          <div className="chart-sub">{totalClients} client{totalClients === 1 ? '' : 's'} across the pipeline</div>
        </div>
        <div className="status-bar">
          {STATUSES.map(s => {
            const n = statusCounts[s] || 0;
            if (!n) return null;
            return <div key={s} className="status-seg" style={{ flexGrow: n, background: STATUS_COLOR[s] }} title={s + ': ' + n} />;
          })}
          {totalClients === 0 && <div className="status-seg" style={{ flexGrow: 1, background: 'var(--surface-3)' }} />}
        </div>
        <div className="status-legend">
          {STATUSES.map(s => (
            <div className="legend-item" key={s}>
              <span className="sd" style={{ background: STATUS_COLOR[s] }} />
              {s}<span className="mono lg-count">{statusCounts[s] || 0}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

window.Overview = Overview;
