/* ============================================================
   SBM CRM — App shell: password gate, sync, tabs, CSV export
   ============================================================ */
const { useState: useStateA } = React;

const APP_PASSWORD = 'SBMEMPIRE123';

/* ---------- password gate ---------- */
function PasswordGate({ children }) {
  const [authed, setAuthed] = useStateA(() => {
    try { return sessionStorage.getItem('sbm_auth') === 'ok'; } catch (e) { return false; }
  });
  const [pw, setPw] = useStateA('');
  const [err, setErr] = useStateA(false);

  const submit = (e) => {
    e && e.preventDefault();
    if (pw === APP_PASSWORD) {
      try { sessionStorage.setItem('sbm_auth', 'ok'); } catch (e) {}
      setAuthed(true);
    } else {
      setErr(true);
      setPw('');
    }
  };

  if (authed) return children;

  return (
    <div className="gate">
      <form className="gate-card" onSubmit={submit}>
        <div className="gate-mark">SBM</div>
        <div className="gate-title">SBM Empire</div>
        <div className="gate-kicker">Creator Agency CRM</div>
        <div className="gate-sub">Private workspace — enter the team password to continue.</div>
        <input
          className={'gate-input' + (err ? ' err' : '')}
          type="password" autoFocus placeholder="Password"
          value={pw}
          onChange={e => { setPw(e.target.value); setErr(false); }} />
        {err && <div className="gate-err">Incorrect password — try again.</div>}
        <button className="primary-btn gate-btn" type="submit">Enter</button>
        <div className="gate-foot">Authorised partners only</div>
      </form>
    </div>
  );
}

function ResetModal({ onClose, onConfirm }) {
  return (
    <div className="modal-veil" onMouseDown={onClose}>
      <div className="modal confirm" onMouseDown={e => e.stopPropagation()}>
        <div className="modal-head"><h3>Clear all data?</h3><button className="icon-btn" onClick={onClose}><Icon name="x" /></button></div>
        <div className="modal-body">
          This wipes <strong>every saved month</strong> and <strong>every client</strong>. If sync is on, it clears for your partner too. This can't be undone.
        </div>
        <div className="modal-foot">
          <button className="ghost-btn" onClick={onClose}>Cancel</button>
          <button className="primary-btn" style={{ background: 'linear-gradient(145deg,#fb7185,#f43f5e)', boxShadow: '0 4px 16px var(--red-glow)' }} onClick={onConfirm}>
            <Icon name="reset" /> Clear everything
          </button>
        </div>
      </div>
    </div>
  );
}

function App() {
  const [tab, setTab] = useLocalStorage('sbm_tab', 'overview');
  const [months, setMonths] = useLocalStorage('sbm_months_v1', seedMonths());
  const [clients, setClients] = useLocalStorage('sbm_clients_v3', seedClients());

  // cloud sync: mirror {months, clients} so both partners share live data
  const applyRemote = React.useCallback((remote) => {
    if (remote.months) setMonths(remote.months);
    if (remote.clients) setClients(remote.clients);
  }, []);
  const { status: syncStatus } = useCloudSync({ months, clients }, applyRemote);

  const monthKeys = Object.keys(months).sort();
  const defaultSel = monthKeys.length ? monthKeys[monthKeys.length - 1] : currentMonthKey();
  const [selected, setSelected] = useStateA(defaultSel);
  const [showReset, setShowReset] = useStateA(false);

  // keep selection valid
  React.useEffect(() => {
    if (!months[selected]) {
      const ks = Object.keys(months).sort();
      setSelected(ks.length ? ks[ks.length - 1] : currentMonthKey());
    }
  }, [months]); // eslint-disable-line

  const exportCSV = () => {
    if (tab === 'overview') {
      const head = ['Month', ...INPUT_FIELDS.map(f => f.label),
        'Response rate %', 'Call booking rate %', 'Call show rate %', 'Sign rate %',
        'Activation rate %', 'Funnel conversion %', 'CPCA $', 'Avg rev/client $'];
      const rows = Object.keys(months).sort().map(k => {
        const m = months[k], kp = calcKPIs(m);
        return [monthLabel(k), ...INPUT_FIELDS.map(f => m[f.k] || 0),
          kp.responseRate.toFixed(1), kp.bookingRate.toFixed(1), kp.showRate.toFixed(1),
          kp.signRate.toFixed(1), kp.activationRate.toFixed(1), kp.funnelConv.toFixed(1),
          kp.cpca.toFixed(2), kp.arpac.toFixed(2)];
      });
      downloadCSV('sbm-business-overview.csv', [head, ...rows]);
    } else {
      const head = ['Client', 'Platform', 'Status', 'Client since', 'Next checkup', 'Calls completed', 'Notes'];
      const rows = clients.map(c => [c.name, c.platform, c.status, c.addedOn, c.nextCheckup, (c.history || []).length, c.notes]);
      downloadCSV('sbm-clients.csv', [head, ...rows]);
    }
  };

  const doReset = () => {
    setMonths({});
    setClients([]);
    setSelected(currentMonthKey());
    setShowReset(false);
  };

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark">S</div>
          <div>
            <div className="brand-name">SBM Empire</div>
            <div className="brand-sub">Creator Agency CRM</div>
          </div>
        </div>

        <div className="tabs">
          <button className={'tab' + (tab === 'overview' ? ' active' : '')} onClick={() => setTab('overview')}>
            <Icon name="chart" /> Business Overview
          </button>
          <button className={'tab' + (tab === 'clients' ? ' active' : '')} onClick={() => setTab('clients')}>
            <Icon name="users" /> Client Tracker
          </button>
        </div>

        <div className="topbar-spacer" />

        <SyncChip status={syncStatus} />
        <button className="ghost-btn" onClick={exportCSV} title="Export current tab to CSV">
          <Icon name="download" /> Export CSV
        </button>
        <button className="ghost-btn danger" onClick={() => setShowReset(true)}>
          <Icon name="reset" /> Reset
        </button>
      </header>

      <main>
        {tab === 'overview'
          ? <Overview months={months} setMonths={setMonths} selected={selected} setSelected={setSelected} clients={clients} />
          : <Tracker clients={clients} setClients={setClients} />}
      </main>

      {showReset && <ResetModal onClose={() => setShowReset(false)} onConfirm={doReset} />}
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <PasswordGate><App /></PasswordGate>
);
