/* ============================================================
   SBM CRM — Tab 2: Client Tracker
   Bi-weekly checkup manager (matches SBM's own tool):
   sidebar list · detail panel w/ autosaving notes + call
   history + status · calendar view of upcoming checkups.
   ============================================================ */
const { useState: useStateT, useMemo: useMemoT, useEffect: useEffectT } = React;

function StatusPicker({ value, onChange }) {
  return (
    <div className="status-picker">
      {STATUSES.map(s => {
        const c = STATUS_COLOR[s];
        const on = value === s;
        return (
          <button key={s} type="button"
            className={'status-opt' + (on ? ' on' : '')}
            style={on ? { color: c, borderColor: c, background: c + '1f' } : null}
            onClick={() => onChange(s)}>
            <span className="sd" style={{ background: c }} />{s}
          </button>
        );
      })}
    </div>
  );
}

function StatusBadge({ status }) {
  const c = STATUS_COLOR[status] || '#94a3b8';
  return (
    <span className="status-badge" style={{ color: c, background: c + '1f' }}>
      <span className="sd" style={{ background: c }} />{status}
    </span>
  );
}

/* ---------- detail panel ---------- */
function ClientDetail({ client, updateClient, deleteClient, markCheckupDone, rescheduleCheckup }) {
  const [name, setName] = useStateT(client.name);
  const [notes, setNotes] = useStateT(client.notes || '');
  const [saved, setSaved] = useStateT(false);

  useEffectT(() => { setName(client.name); setNotes(client.notes || ''); }, [client.id]);

  // autosave notes (debounced)
  useEffectT(() => {
    if (notes === (client.notes || '')) return;
    const t = setTimeout(() => {
      updateClient(client.id, { notes });
      setSaved(true);
      setTimeout(() => setSaved(false), 1200);
    }, 400);
    return () => clearTimeout(t);
  }, [notes]);

  const commitName = () => {
    const t = name.trim();
    if (t && t !== client.name) updateClient(client.id, { name: t });
    else setName(client.name);
  };

  const days = daysBetween(todayISO(), client.nextCheckup);
  let statusText = `Due in ${days} days`, sCls = 'ok';
  if (days < 0) { statusText = `Overdue by ${Math.abs(days)} day${Math.abs(days) === 1 ? '' : 's'}`; sCls = 'overdue'; }
  else if (days === 0) { statusText = 'Due today'; sCls = 'soon'; }
  else if (days <= 2) { statusText = `Due in ${days} day${days === 1 ? '' : 's'}`; sCls = 'soon'; }

  return (
    <div className="detail-inner">
      <div className="detail-header">
        <input className="title-input" value={name}
               onChange={e => setName(e.target.value)} onBlur={commitName}
               onKeyDown={e => { if (e.key === 'Enter') e.target.blur(); }} />
        <button className="ghost-btn danger" onClick={() => deleteClient(client.id)}>
          <Icon name="trash" /> Remove
        </button>
      </div>

      {/* status + platform */}
      <div className="detail-controls">
        <div className="dc-block">
          <div className="dc-label">Status</div>
          <StatusPicker value={client.status || 'Signed'} onChange={s => updateClient(client.id, { status: s })} />
        </div>
        <div className="dc-block">
          <div className="dc-label">Platform</div>
          <div className="status-picker">
            {PLATFORMS.map(p => {
              const on = client.platform === p; const c = PLATFORM_COLOR[p];
              return (
                <button key={p} type="button" className={'status-opt' + (on ? ' on' : '')}
                  style={on ? { color: c, borderColor: c, background: c + '1f' } : null}
                  onClick={() => updateClient(client.id, { platform: p })}>
                  <span className="pdot" style={{ background: c }} />{p}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="stats">
        <div className="stat">
          <div className="stat-label">Client since</div>
          <div className="stat-value mono">{fmtDate(client.addedOn)}</div>
        </div>
        <div className="stat">
          <div className="stat-label">Next checkup</div>
          <div className="stat-value mono">{fmtDate(client.nextCheckup)}</div>
        </div>
        <div className="stat">
          <div className="stat-label">Checkup status</div>
          <div className={'stat-value status-' + sCls}><span className="status-dot" /> {statusText}</div>
        </div>
        <div className="stat">
          <div className="stat-label">Calls completed</div>
          <div className="stat-value mono">{(client.history || []).length}</div>
        </div>
      </div>

      <div className="actions">
        <button className="primary-btn" onClick={() => markCheckupDone(client.id)}>
          <Icon name="check" /> Mark checkup complete
        </button>
        <label className="reschedule">
          <span>Reschedule:</span>
          <input type="date" className="edit-input" value={client.nextCheckup}
                 onChange={e => rescheduleCheckup(client.id, e.target.value)} />
        </label>
        <span className="resched-note">completing auto-schedules the next one +14 days</span>
      </div>

      <div className="notes-block">
        <div className="block-header">
          <h3>Notes</h3>
          <span className={'save-flash' + (saved ? ' on' : '')}>Saved ✓</span>
        </div>
        <textarea className="notes"
          placeholder="Anything to remember about this client — preferences, last conversation, action items…"
          value={notes} onChange={e => setNotes(e.target.value)} />
      </div>

      {(client.history || []).length > 0 && (
        <div className="history-block">
          <h3>Call history</h3>
          <ul className="history-list">
            {client.history.map((d, i) => (
              <li key={i}><span className="check">✓</span> {fmtDate(d)}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function EmptyDetail() {
  return (
    <div className="empty-detail">
      <div className="ed-mark">
        <svg viewBox="0 0 64 64" width="52" height="52" fill="none" stroke="currentColor" strokeWidth="2">
          <rect x="8" y="12" width="48" height="44" rx="6" />
          <path d="M8 24 H56" /><path d="M20 8 V18 M44 8 V18" strokeLinecap="round" />
        </svg>
      </div>
      <h2>Track your clients</h2>
      <p>Add a client on the left to start tracking bi-weekly checkup calls, status and notes.</p>
    </div>
  );
}

/* ---------- clients view (sidebar + detail) ---------- */
function ClientsView({ clients, activeId, setActiveId, addClient, newName, setNewName, ...rest }) {
  return (
    <div className="clients-grid">
      <aside className="sidebar">
        <div className="add-row">
          <input className="edit-input txt sidebar-add" placeholder="Add client name…"
                 value={newName} onChange={e => setNewName(e.target.value)}
                 onKeyDown={e => { if (e.key === 'Enter') addClient(); }} />
          <button className="primary-btn add-btn" onClick={addClient} aria-label="Add client"><Icon name="plus" /></button>
        </div>
        <div className="list-meta">{clients.length} {clients.length === 1 ? 'client' : 'clients'}</div>
        <ul className="client-list">
          {clients.length === 0 && <li className="empty">No clients yet. Add your first above.</li>}
          {clients.map(c => {
            const days = daysBetween(todayISO(), c.nextCheckup);
            let st = 'ok'; if (days < 0) st = 'overdue'; else if (days <= 2) st = 'soon';
            return (
              <li key={c.id} className={'client-item' + (activeId === c.id ? ' selected' : '')}
                  onClick={() => setActiveId(c.id)}>
                <div className="ci-top">
                  <div className="ci-name">{c.name}</div>
                  <span className={'pill pill-' + st}>
                    {days < 0 ? `${Math.abs(days)}d late` : days === 0 ? 'Today' : `${days}d`}
                  </span>
                </div>
                <div className="ci-sub">
                  <StatusBadge status={c.status || 'Signed'} />
                  <span className="ci-next">Next {fmtDate(c.nextCheckup)}</span>
                </div>
              </li>
            );
          })}
        </ul>
      </aside>
      <section className="detail">
        {activeId && clients.find(c => c.id === activeId)
          ? <ClientDetail client={clients.find(c => c.id === activeId)} {...rest} />
          : <EmptyDetail />}
      </section>
    </div>
  );
}

/* ---------- calendar view ---------- */
function CalendarView({ clients, markCheckupDone, setActiveId, setView }) {
  const [cursor, setCursor] = useStateT(() => { const d = new Date(); d.setDate(1); return d; });

  const cells = useMemoT(() => {
    const first = new Date(cursor); first.setDate(1);
    const start = first.getDay();
    const last = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();
    const out = [];
    for (let i = 0; i < start; i++) out.push(null);
    for (let d = 1; d <= last; d++) out.push(new Date(cursor.getFullYear(), cursor.getMonth(), d));
    while (out.length % 7) out.push(null);
    return out;
  }, [cursor]);

  const upcoming = useMemoT(() =>
    clients.map(c => ({ id: c.id, name: c.name, status: c.status, date: c.nextCheckup, days: daysBetween(todayISO(), c.nextCheckup) }))
      .sort((a, b) => a.date.localeCompare(b.date)), [clients]);

  const onDay = (date) => date ? clients.filter(c => sameDay(c.nextCheckup, date)) : [];
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const go = (n) => { const d = new Date(cursor); d.setMonth(d.getMonth() + n); setCursor(d); };

  return (
    <div className="calendar-grid">
      <section className="panel calendar">
        <div className="cal-header">
          <h2>{fmtMonthYear(cursor)}</h2>
          <div className="cal-nav">
            <button className="ghost-btn sm" onClick={() => go(-1)}>‹</button>
            <button className="ghost-btn sm" onClick={() => { const d = new Date(); d.setDate(1); setCursor(d); }}>Today</button>
            <button className="ghost-btn sm" onClick={() => go(1)}>›</button>
          </div>
        </div>
        <div className="cal-grid">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => <div key={d} className="cal-dow">{d}</div>)}
          {cells.map((date, i) => {
            if (!date) return <div key={i} className="cal-cell empty-cell" />;
            const todays = onDay(date);
            const isToday = sameDay(date, today);
            const isPast = date < today;
            return (
              <div key={i} className={'cal-cell' + (isToday ? ' today' : '') + (isPast ? ' past' : '')}>
                <div className="cal-date">{date.getDate()}</div>
                <div className="cal-events">
                  {todays.slice(0, 3).map(c => (
                    <button key={c.id} className="cal-event" title={c.name}
                            onClick={() => { setActiveId(c.id); setView('clients'); }}>
                      <span className="ev-dot" style={{ background: STATUS_COLOR[c.status] || 'var(--green)' }} /> {c.name}
                    </button>
                  ))}
                  {todays.length > 3 && <div className="cal-more">+{todays.length - 3} more</div>}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <aside className="panel upcoming">
        <div className="block-header"><h3>Upcoming checkups</h3></div>
        {upcoming.length === 0 ? <p className="empty">No clients yet.</p> : (
          <ul className="upcoming-list">
            {upcoming.map(u => {
              let cls = 'ok'; if (u.days < 0) cls = 'overdue'; else if (u.days <= 2) cls = 'soon';
              return (
                <li key={u.id} className="up-item">
                  <div className="up-left">
                    <div className={'up-date status-' + cls}>
                      <div className="up-mon">{new Date(u.date).toLocaleDateString('en-US', { month: 'short' }).toUpperCase()}</div>
                      <div className="up-day">{new Date(u.date).getDate()}</div>
                    </div>
                    <div>
                      <button className="up-name link" onClick={() => { setActiveId(u.id); setView('clients'); }}>{u.name}</button>
                      <div className="up-meta">
                        {u.days < 0 ? `${Math.abs(u.days)} day${Math.abs(u.days) === 1 ? '' : 's'} overdue`
                          : u.days === 0 ? 'Today' : `in ${u.days} day${u.days === 1 ? '' : 's'}`}
                      </div>
                    </div>
                  </div>
                  <button className="ghost-btn sm" onClick={() => markCheckupDone(u.id)}>Done</button>
                </li>
              );
            })}
          </ul>
        )}
      </aside>
    </div>
  );
}

/* ---------- tracker shell ---------- */
function Tracker({ clients, setClients }) {
  const [view, setView] = useStateT('clients');
  const [activeId, setActiveId] = useStateT(clients[0]?.id || null);
  const [newName, setNewName] = useStateT('');

  useEffectT(() => {
    if (clients.length && (!activeId || !clients.find(c => c.id === activeId))) {
      setActiveId(clients[0].id);
    }
    if (!clients.length) setActiveId(null);
  }, [clients]);

  const addClient = () => {
    const name = newName.trim(); if (!name) return;
    const today = todayISO();
    const c = { id: uid(), name, platform: 'TikTok', status: 'Signed',
                addedOn: today, nextCheckup: addDays(today, 14), notes: '', history: [] };
    setClients([c, ...clients]); setActiveId(c.id); setNewName('');
  };
  const updateClient = (id, patch) => setClients(prev => prev.map(c => c.id === id ? { ...c, ...patch } : c));
  const deleteClient = (id) => {
    if (!confirm('Remove this client? Notes and call history will be lost.')) return;
    setClients(prev => prev.filter(c => c.id !== id));
  };
  const markCheckupDone = (id) => setClients(prev => prev.map(c => {
    if (c.id !== id) return c;
    const completed = c.nextCheckup;
    return { ...c, nextCheckup: addDays(completed, 14), history: [completed, ...(c.history || [])] };
  }));
  const rescheduleCheckup = (id, iso) => updateClient(id, { nextCheckup: iso });

  const overdue = clients.filter(c => daysBetween(todayISO(), c.nextCheckup) < 0).length;

  return (
    <div>
      <div className="section-head" style={{ marginTop: 28 }}>
        <h2>Client Tracker · Weekly Checkups</h2><div className="rule" />
        <div className="tracker-subnav">
          <button className={'filter-chip' + (view === 'clients' ? ' active' : '')} onClick={() => setView('clients')}>
            Clients <span className="count">{clients.length}</span>
          </button>
          <button className={'filter-chip' + (view === 'calendar' ? ' active' : '')} onClick={() => setView('calendar')}>
            Calendar {overdue > 0 && <span className="count" style={{ color: 'var(--red)' }}>{overdue} due</span>}
          </button>
        </div>
      </div>

      {view === 'clients'
        ? <ClientsView clients={clients} activeId={activeId} setActiveId={setActiveId}
            addClient={addClient} newName={newName} setNewName={setNewName}
            updateClient={updateClient} deleteClient={deleteClient}
            markCheckupDone={markCheckupDone} rescheduleCheckup={rescheduleCheckup} />
        : <CalendarView clients={clients} markCheckupDone={markCheckupDone}
            setActiveId={setActiveId} setView={setView} />}
    </div>
  );
}

window.Tracker = Tracker;
