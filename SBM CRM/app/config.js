/* ============================================================
   SBM CRM — Sync configuration
   ------------------------------------------------------------
   This is what lets you AND your partner see the same data,
   updating live on both sides. It uses JSONBin.io (free).

   ONE-TIME SETUP (≈2 minutes, do this once):
   1. Go to https://jsonbin.io and sign up (Google login is fastest).
   2. Top-right profile menu → "API Keys" → copy the X-MASTER-KEY.
   3. Paste it below as JSONBIN_API_KEY (between the quotes).
   4. Create a bin: dashboard → "Create Bin", put {} as the
      content, hit Create, then copy the BIN ID from the URL
      (the long id after /b/). Paste it as JSONBIN_BIN_ID below.
   5. Commit + push to GitHub. Vercel redeploys in ~30s.

   Both you and your partner load the SAME deployed URL → you
   both read/write the same bin → changes sync automatically.

   Leave these blank to run in OFFLINE mode (data saves only in
   this browser — no sharing). The app still works fully offline.
   ============================================================ */
window.SBM_CONFIG = {
  JSONBIN_API_KEY: "",   // <-- paste your X-Master-Key here
  JSONBIN_BIN_ID:  "",   // <-- paste your Bin ID here
};
