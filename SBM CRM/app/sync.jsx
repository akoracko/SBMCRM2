/* ============================================================
   SBM CRM — Cloud sync (JSONBin)
   Syncs the WHOLE workspace ({months, clients}) so both
   partners see identical Business Overview + Client data,
   live. Graceful offline fallback when no API key is set.
   ============================================================ */
const SYNC_API = 'https://api.jsonbin.io/v3/b';
const cfg = () => (window.SBM_CONFIG || {});
const apiKey = () => (cfg().JSONBIN_API_KEY || '').trim();
const binId  = () => (cfg().JSONBIN_BIN_ID  || '').trim();
const syncEnabled = () => apiKey().length > 0;

async function remoteGet() {
  const res = await fetch(`${SYNC_API}/${binId()}/latest`, {
    headers: { 'X-Master-Key': apiKey(), 'X-Bin-Meta': 'false' },
  });
  if (!res.ok) throw new Error('GET ' + res.status);
  return await res.json();
}
async function remotePut(payload) {
  const res = await fetch(`${SYNC_API}/${binId()}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', 'X-Master-Key': apiKey() },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error('PUT ' + res.status);
}

/*
  useCloudSync(local, applyRemote)
    local        = { months, clients }  current local state (+ we stamp updatedAt)
    applyRemote  = (data) => void       called to overwrite local with remote
  returns { status, lastSync, pushNow }
*/
function useCloudSync(local, applyRemote) {
  const [status, setStatus] = React.useState(
    syncEnabled() ? { state: 'syncing', label: 'Connecting…' } : { state: 'local', label: 'Offline (this device)' }
  );
  const localRef = React.useRef(local);
  const stampRef = React.useRef(0);          // updatedAt we last knew about
  const applyingRef = React.useRef(false);   // guard: remote write in progress
  const readyRef = React.useRef(false);

  React.useEffect(() => { localRef.current = local; }, [local]);

  // initial load
  React.useEffect(() => {
    if (!syncEnabled() || !binId()) {
      setStatus(syncEnabled()
        ? { state: 'error', label: 'No bin set' }
        : { state: 'local', label: 'Offline (this device)' });
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        setStatus({ state: 'syncing', label: 'Loading…' });
        const remote = await remoteGet();
        if (cancelled) return;
        if (remote && (remote.months || remote.clients)) {
          applyingRef.current = true;
          applyRemote({ months: remote.months || {}, clients: remote.clients || [] });
          stampRef.current = remote.updatedAt || Date.now();
        } else {
          // empty bin → seed it with our local data
          const payload = { ...localRef.current, updatedAt: Date.now() };
          await remotePut(payload);
          stampRef.current = payload.updatedAt;
        }
        readyRef.current = true;
        setStatus({ state: 'ok', label: 'Synced' });
      } catch (e) {
        if (!cancelled) setStatus({ state: 'error', label: 'Offline' });
      }
    })();
    return () => { cancelled = true; };
  }, []);

  // debounced push on local change
  React.useEffect(() => {
    if (!syncEnabled() || !binId() || !readyRef.current) return;
    if (applyingRef.current) { applyingRef.current = false; return; }
    const t = setTimeout(async () => {
      try {
        setStatus({ state: 'syncing', label: 'Saving…' });
        const payload = { ...localRef.current, updatedAt: Date.now() };
        await remotePut(payload);
        stampRef.current = payload.updatedAt;
        setStatus({ state: 'ok', label: 'Synced' });
      } catch (e) {
        setStatus({ state: 'error', label: 'Offline' });
      }
    }, 700);
    return () => clearTimeout(t);
  }, [local]);

  // poll for partner's changes
  React.useEffect(() => {
    if (!syncEnabled() || !binId()) return;
    let cancelled = false, timer = null;
    const tick = async () => {
      try {
        const remote = await remoteGet();
        if (!cancelled && remote && (remote.updatedAt || 0) > stampRef.current) {
          applyingRef.current = true;
          applyRemote({ months: remote.months || {}, clients: remote.clients || [] });
          stampRef.current = remote.updatedAt;
        }
        if (!cancelled && readyRef.current) setStatus({ state: 'ok', label: 'Synced' });
      } catch (e) {
        if (!cancelled) setStatus({ state: 'error', label: 'Offline' });
      }
      if (!cancelled) timer = setTimeout(tick, 6000);
    };
    timer = setTimeout(tick, 6000);
    return () => { cancelled = true; if (timer) clearTimeout(timer); };
  }, []);

  return { status };
}

/* sync status chip for the topbar */
function SyncChip({ status }) {
  const tip = {
    ok: 'Live — you and your partner share this data',
    syncing: 'Syncing…',
    error: 'Can\'t reach the sync server — changes save locally and will retry',
    local: 'Offline mode — add a JSONBin key in config.js to share with your partner',
  }[status.state] || '';
  return (
    <div className={'sync-chip ' + status.state} title={tip}>
      <span className="sync-dot" />
      <span className="sync-label">{status.label}</span>
    </div>
  );
}

Object.assign(window, { useCloudSync, SyncChip, syncEnabled });
