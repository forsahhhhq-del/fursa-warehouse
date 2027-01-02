/* ==========================================================================
   Fursa Discounts Center - Local LAN Server with Smart Cloud Bridge
   Pure Node.js (Zero npm dependencies) | Works on Node 12-22+ | Atomic JSON
   ========================================================================== */
'use strict';

const http = require('http');
const https = require('https');
const zlib = require('zlib');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { URL } = require('url');

const PORT = Number(process.env.PORT || 8080);
const APP_DIR = path.resolve(__dirname, '..');
const DATA_DIR = path.join(__dirname, 'data');
const BACKUP_DIR = path.join(DATA_DIR, 'backups');
const STATE_FILE = path.join(DATA_DIR, 'fursa-state.json');
const CERT_DIR = path.join(__dirname, 'cert');

const SUPABASE_URL = 'https://bxcumswinibtcacbjnuy.supabase.co';
const SUPABASE_KEY = 'sb_publishable_Nv97SfaJjhEUdNYbR1W4yA_G5sv9_wU';
const SUPABASE_TABLE = 'fursa_state';
const SUPABASE_ROW_ID = 'main';
const CLOUD_SYNC_ENABLED = process.env.DISABLE_CLOUD !== '1';
const CLOUD_TIMEOUT_MS = Number(process.env.CLOUD_TIMEOUT_MS || 90000);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

fs.mkdirSync(BACKUP_DIR, { recursive: true });

/* ---------- Snapshot Merge Logic (matches app.js 100%) ---------- */
const invStatus = (inv) => (inv && inv.status === 'pending' ? 'pending' : 'received');
const invEntryStatus = (inv) => (inv && inv.entryStatus === 'done' ? 'done' : 'pending');
const invPhotoStatus = (inv) => (inv && inv.photoStatus === 'done' ? 'done' : 'pending');

function mergeById(a = [], b = [], deletedIds = []) {
  const delSet = new Set(deletedIds || []);
  const map = new Map();
  for (const item of [...(a || []), ...(b || [])]) {
    if (!item || !item.id || delSet.has(item.id)) continue;
    const prev = map.get(item.id);
    if (!prev) { map.set(item.id, item); continue; }
    const tPrev = String(prev.updatedAt || prev.createdAt || '');
    const tNew = String(item.updatedAt || item.createdAt || '');
    if (tNew >= tPrev) map.set(item.id, item);
  }
  return [...map.values()];
}

function mergeInvoices(a = [], b = [], deletedIds = []) {
  const delSet = new Set(deletedIds || []);
  const map = new Map();
  for (const inv of [...(a || []), ...(b || [])]) {
    if (!inv || !inv.id || delSet.has(inv.id)) continue;
    const prev = map.get(inv.id);
    if (!prev) { map.set(inv.id, inv); continue; }
    const ps = invStatus(prev);
    const ns = invStatus(inv);
    const tp = String(prev.updatedAt || prev.revertedAt || prev.entryDoneAt || prev.receivedAt || prev.createdAt || '');
    const tn = String(inv.updatedAt || inv.revertedAt || inv.entryDoneAt || inv.receivedAt || inv.createdAt || '');
    if (tn > tp) {
      map.set(inv.id, inv);
    } else if (tn === tp) {
      if (ns === 'received' && ps === 'pending') map.set(inv.id, inv);
      else if (ns === ps && invEntryStatus(inv) === 'done' && invEntryStatus(prev) !== 'done') map.set(inv.id, inv);
      else if (ns === ps && invPhotoStatus(inv) === 'done' && invPhotoStatus(prev) !== 'done') map.set(inv.id, inv);
    }
  }
  return [...map.values()].sort((x, y) => {
    const dx = String(x.date || '').slice(0, 10);
    const dy = String(y.date || '').slice(0, 10);
    if (dy !== dx) return dy.localeCompare(dx);
    return String(y.createdAt || '').localeCompare(String(x.createdAt || ''));
  });
}

function mergeAdminMessages(a = [], b = [], deletedIds = []) {
  const delSet = new Set(deletedIds || []);
  const map = new Map();
  for (const msg of [...(a || []), ...(b || [])]) {
    if (!msg || !msg.id || delSet.has(msg.id)) continue;
    const prev = map.get(msg.id);
    if (!prev) {
      map.set(msg.id, {
        ...msg,
        reads: { ...(msg.reads || {}) },
        completions: { ...(msg.completions || {}) },
        reactions: { ...(msg.reactions || {}) },
        claps: { ...(msg.claps || {}) },
      });
      continue;
    }
    const tPrev = String(prev.updatedAt || prev.createdAt || '');
    const tNew = String(msg.updatedAt || msg.createdAt || '');
    const base = tNew >= tPrev ? msg : prev;
    const mergedReacts = { ...(prev.reactions || {}) };
    for (const [uidKey, rv] of Object.entries(msg.reactions || {})) {
      const old = mergedReacts[uidKey];
      if (!old || String(rv?.at || '') >= String(old?.at || '')) mergedReacts[uidKey] = rv;
    }
    map.set(msg.id, {
      ...base,
      reads: { ...(prev.reads || {}), ...(msg.reads || {}) },
      completions: { ...(prev.completions || {}), ...(msg.completions || {}) },
      reactions: mergedReacts,
      claps: { ...(prev.claps || {}), ...(msg.claps || {}) },
    });
  }
  return [...map.values()].sort((x, y) => String(y.createdAt || '').localeCompare(String(x.createdAt || '')));
}

function mergeSnapshots(serverSnap, localSnap) {
  if (!serverSnap) return localSnap;
  if (!localSnap) return serverSnap;

  const unionIds = (k) => [...new Set([...(serverSnap[k] || []), ...(localSnap[k] || [])])];
  const deletedUserIds = unionIds('deletedUserIds');
  const deletedRoleIds = unionIds('deletedRoleIds');
  const deletedRequestedIds = unionIds('deletedRequestedIds');
  const deletedBarcodeIds = unionIds('deletedBarcodeIds');
  const deletedOfferTemplateIds = unionIds('deletedOfferTemplateIds');
  const deletedMessageIds = unionIds('deletedMessageIds');
  const deletedInvoiceIds = unionIds('deletedInvoiceIds');
  const deletedReturnIds = unionIds('deletedReturnIds');
  const deletedReceiptIds = unionIds('deletedReceiptIds');
  const deletedItemIds = unionIds('deletedItemIds');
  const deletedEvalSupIds = unionIds('deletedEvalSupIds');
  const deletedEvalEmpIds = unionIds('deletedEvalEmpIds');
  const deletedEvalCritIds = unionIds('deletedEvalCritIds');
  const deletedEvalIds = unionIds('deletedEvalIds');
  const deletedOrgPosIds = unionIds('deletedOrgPosIds');
  const deletedDailyCodingIds = unionIds('deletedDailyCodingIds');
  const deletedDailyTaskLogIds = unionIds('deletedDailyTaskLogIds');
  const deletedDamagedIds = unionIds('deletedDamagedIds');
  const deletedSuggestionIds = unionIds('deletedSuggestionIds');
  const deletedMaintToolIds = unionIds('deletedMaintToolIds');
  const deletedMaintLogIds = unionIds('deletedMaintLogIds');
  const deletedCashierNeedIds = unionIds('deletedCashierNeedIds');
  const deletedViolationIds = unionIds('deletedViolationIds');
  const deletedStaffRewardIds = unionIds('deletedStaffRewardIds');
  const deletedFloorTransferIds = unionIds('deletedFloorTransferIds');
  const deletedDispatchOrderIds = unionIds('deletedDispatchOrderIds');

  const sClean = String(serverSnap.cleanStartAt || '');
  const lClean = String(localSnap.cleanStartAt || '');
  const cleanStartAt = sClean >= lClean ? sClean : lClean;
  const keepAfterClean = (arr) => cleanStartAt
    ? (arr || []).filter((x) => String(x.updatedAt || x.receivedAt || x.createdAt || '') > cleanStartAt)
    : (arr || []);

  const mergedInvoices = mergeInvoices(keepAfterClean(serverSnap.invoices), keepAfterClean(localSnap.invoices), deletedInvoiceIds);
  const mergedReceipts = mergeById(keepAfterClean(serverSnap.receipts), keepAfterClean(localSnap.receipts), deletedReceiptIds)
    .sort((x, y) => String(y.createdAt || '').localeCompare(String(x.createdAt || '')));
  const mergedReturns = mergeById(keepAfterClean(serverSnap.returns), keepAfterClean(localSnap.returns), deletedReturnIds)
    .sort((x, y) => String(y.createdAt || '').localeCompare(String(x.createdAt || '')));
  const mergedRequestedItems = mergeById(serverSnap.requestedItems, localSnap.requestedItems, deletedRequestedIds)
    .sort((x, y) => String(y.createdAt || '').localeCompare(String(x.createdAt || '')));
  const mergedBarcodeQueue = mergeById(serverSnap.barcodeQueue, localSnap.barcodeQueue, deletedBarcodeIds)
    .sort((x, y) => String(y.createdAt || '').localeCompare(String(x.createdAt || '')));
  const mergedOfferTemplates = mergeById(serverSnap.offerTemplates, localSnap.offerTemplates, deletedOfferTemplateIds)
    .sort((x, y) => String(y.createdAt || '').localeCompare(String(x.createdAt || '')));
  const mergedAdminMessages = mergeAdminMessages(serverSnap.adminMessages, localSnap.adminMessages, deletedMessageIds);
  const mergedCustomGroups = mergeById(serverSnap.customGroups, localSnap.customGroups);
  const sCfg = serverSnap.evalConfig || { period: 'weekly', startDate: '', updatedAt: '' };
  const lCfg = localSnap.evalConfig || { period: 'weekly', startDate: '', updatedAt: '' };
  const mergedEvalConfig = String(lCfg.updatedAt || '') >= String(sCfg.updatedAt || '') ? lCfg : sCfg;
  const mergedEvalSupervisors = mergeById(serverSnap.evalSupervisors, localSnap.evalSupervisors, deletedEvalSupIds);
  const mergedEvalEmployees = mergeById(serverSnap.evalEmployees, localSnap.evalEmployees, deletedEvalEmpIds);
  const mergedEvalCriteria = mergeById(serverSnap.evalCriteria, localSnap.evalCriteria, deletedEvalCritIds)
    .sort((x, y) => (Number(x.order || 0) - Number(y.order || 0)) || String(x.createdAt || '').localeCompare(String(y.createdAt || '')));
  const mergedEvaluations = mergeById(serverSnap.evaluations, localSnap.evaluations, deletedEvalIds)
    .sort((x, y) => String(y.date || '').localeCompare(String(x.date || '')) || String(y.updatedAt || '').localeCompare(String(x.updatedAt || '')));
  const mergedOrgPositions = mergeById(serverSnap.orgPositions, localSnap.orgPositions, deletedOrgPosIds)
    .sort((x, y) => (Number(x.order || 0) - Number(y.order || 0)) || String(x.createdAt || '').localeCompare(String(y.createdAt || '')));
  const mergedDailyCodings = mergeById(serverSnap.dailyCodings, localSnap.dailyCodings, deletedDailyCodingIds)
    .sort((x, y) => String(y.date || '').localeCompare(String(x.date || '')) || String(y.createdAt || '').localeCompare(String(x.createdAt || '')));
  const mergedDailyTaskLogs = mergeById(serverSnap.dailyTaskLogs, localSnap.dailyTaskLogs, deletedDailyTaskLogIds)
    .sort((x, y) => String(y.date || '').localeCompare(String(x.date || '')) || String(y.updatedAt || '').localeCompare(String(x.updatedAt || '')));
  const mergedDamagedItems = mergeById(serverSnap.damagedItems, localSnap.damagedItems, deletedDamagedIds)
    .sort((x, y) => String(y.date || '').localeCompare(String(x.date || '')) || String(y.createdAt || '').localeCompare(String(x.createdAt || '')));
  const mergedSuggestions = mergeById(serverSnap.suggestions, localSnap.suggestions, deletedSuggestionIds)
    .sort((x, y) => String(y.date || '').localeCompare(String(x.date || '')) || String(y.createdAt || '').localeCompare(String(x.createdAt || '')));
  const mergedMaintTools = mergeById(serverSnap.maintenanceTools, localSnap.maintenanceTools, deletedMaintToolIds)
    .sort((x, y) => String(y.updatedAt || '').localeCompare(String(x.updatedAt || '')));
  const mergedMaintLogs = mergeById(serverSnap.maintenanceLogs, localSnap.maintenanceLogs, deletedMaintLogIds)
    .sort((x, y) => String(y.createdAt || '').localeCompare(String(x.createdAt || '')));
  const mergedCashierNeeds = mergeById(serverSnap.cashierNeeds, localSnap.cashierNeeds, deletedCashierNeedIds)
    .sort((x, y) => String(y.date || '').localeCompare(String(x.date || '')) || String(y.createdAt || '').localeCompare(String(x.createdAt || '')));
  const mergedViolations = mergeById(serverSnap.violations, localSnap.violations, deletedViolationIds)
    .sort((x, y) => String(y.date || '').localeCompare(String(x.date || '')) || String(y.createdAt || '').localeCompare(String(x.createdAt || '')));
  const mergedStaffRewards = mergeById(serverSnap.staffRewards, localSnap.staffRewards, deletedStaffRewardIds)
    .sort((x, y) => String(y.date || '').localeCompare(String(x.date || '')) || String(y.createdAt || '').localeCompare(String(x.createdAt || '')));
  const mergedFloorTransfers = mergeById(serverSnap.floorTransfers, localSnap.floorTransfers, deletedFloorTransferIds)
    .sort((x, y) => String(y.sentAt || '').localeCompare(String(x.sentAt || '')));
  const mergedDispatchOrders = mergeById(serverSnap.dispatchOrders, localSnap.dispatchOrders, deletedDispatchOrderIds)
    .sort((x, y) => (Number(Boolean(y.urgent)) - Number(Boolean(x.urgent))) || (Number(x.priorityOrder || 9999) - Number(y.priorityOrder || 9999)) || String(y.createdAt || '').localeCompare(String(x.createdAt || '')));

  const baseItems = mergeById(keepAfterClean(serverSnap.items), keepAfterClean(localSnap.items), deletedItemIds);
  const recTotals = new Map();
  const retTotals = new Map();
  for (const r of mergedReceipts) {
    if (r.itemId) recTotals.set(r.itemId, (recTotals.get(r.itemId) || 0) + Number(r.qty || 0));
  }
  for (const rt of mergedReturns) {
    if (rt.itemId && rt.deductedFromStock !== false) {
      retTotals.set(rt.itemId, (retTotals.get(rt.itemId) || 0) + Number(rt.qty || 0));
    }
  }
  const mergedItems = baseItems.map((it) => {
    const rec = recTotals.has(it.id) ? recTotals.get(it.id) : Number(it.receivedQty || 0);
    const ret = retTotals.has(it.id) ? retTotals.get(it.id) : Number(it.returnedQty || 0);
    const init = Number(it.initialQty || 0);
    return {
      ...it,
      receivedQty: rec,
      returnedQty: ret,
      remainingQty: Math.max(0, init - rec - ret),
      supervisorConfirmed: Boolean(it.supervisorConfirmed || rec > 0),
    };
  });

  return {
    roles: mergeById(serverSnap.roles, localSnap.roles, deletedRoleIds),
    users: mergeById(serverSnap.users, localSnap.users, deletedUserIds),
    deletedRoleIds,
    deletedUserIds,
    deletedRequestedIds,
    deletedBarcodeIds,
    deletedOfferTemplateIds,
    deletedMessageIds,
    deletedInvoiceIds,
    deletedReturnIds,
    deletedReceiptIds,
    deletedItemIds,
    deletedEvalSupIds,
    deletedEvalEmpIds,
    deletedEvalCritIds,
    deletedEvalIds,
    deletedOrgPosIds,
    deletedDailyCodingIds,
    deletedDailyTaskLogIds,
    deletedDamagedIds,
    deletedSuggestionIds,
    deletedMaintToolIds,
    deletedMaintLogIds,
    deletedCashierNeedIds,
    deletedViolationIds,
    deletedStaffRewardIds,
    deletedFloorTransferIds,
    deletedDispatchOrderIds,
    cleanStartAt,
    forceUpdateAt: String(localSnap.forceUpdateAt || '') >= String(serverSnap.forceUpdateAt || '') ? (localSnap.forceUpdateAt || '') : (serverSnap.forceUpdateAt || ''),
    forceUpdateNonce: String(localSnap.forceUpdateAt || '') >= String(serverSnap.forceUpdateAt || '') ? (localSnap.forceUpdateNonce || '') : (serverSnap.forceUpdateNonce || ''),
    invoices: mergedInvoices,
    items: mergedItems,
    receipts: mergedReceipts,
    returns: mergedReturns,
    requestedItems: mergedRequestedItems,
    barcodeQueue: mergedBarcodeQueue,
    offerTemplates: mergedOfferTemplates,
    adminMessages: mergedAdminMessages,
    customGroups: mergedCustomGroups,
    evalConfig: mergedEvalConfig,
    evalSupervisors: mergedEvalSupervisors,
    evalEmployees: mergedEvalEmployees,
    evalCriteria: mergedEvalCriteria,
    evaluations: mergedEvaluations,
    orgPositions: mergedOrgPositions,
    dailyCodings: mergedDailyCodings,
    dailyTaskLogs: mergedDailyTaskLogs,
    damagedItems: mergedDamagedItems,
    suggestions: mergedSuggestions,
    maintenanceTools: mergedMaintTools,
    maintenanceLogs: mergedMaintLogs,
    cashierNeeds: mergedCashierNeeds,
    violations: mergedViolations,
    staffRewards: mergedStaffRewards,
    floorTransfers: mergedFloorTransfers,
    dispatchOrders: mergedDispatchOrders,
  };
}

function snapSummary(s) {
  if (!s) return 'empty';
  return `invoices=${(s.invoices || []).length}, items=${(s.items || []).length}, requested=${(s.requestedItems || []).length}, barcodes=${(s.barcodeQueue || []).length}, users=${(s.users || []).length}`;
}

/* ---------- Atomic Local Persistence ---------- */
let stored = { updatedAt: '', snapshot: null };
let localDirty = false;
let lastCloudUpdatedAt = '';
let cloudOnline = false;
let lastCloudSyncAt = '';
let lastCloudError = '';
let cloudSyncBusy = false;
let cloudPushTimer = null;

function loadStored() {
  try {
    if (fs.existsSync(STATE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
      if (parsed && typeof parsed === 'object') {
        stored = {
          updatedAt: parsed.updatedAt || '',
          snapshot: parsed.snapshot || null,
        };
        if (stored.snapshot) {
          console.log(`[LOCAL] Loaded saved data: ${snapSummary(stored.snapshot)}`);
        }
      }
    }
  } catch (err) {
    console.error('[LOCAL] Could not read state file:', err.message);
  }
}

function saveStored(snapshot) {
  const now = new Date().toISOString();
  stored = { updatedAt: now, snapshot };
  const payload = JSON.stringify(stored);
  try {
    const tmpFile = `${STATE_FILE}.tmp`;
    fs.writeFileSync(tmpFile, payload, 'utf8');
    fs.renameSync(tmpFile, STATE_FILE);
  } catch (err) {
    // Fallback for OneDrive temporary file locking on Windows
    try { fs.writeFileSync(STATE_FILE, payload, 'utf8'); } catch (e2) {
      console.error('[LOCAL] Save failed:', e2.message);
    }
  }

  try {
    const day = now.slice(0, 10);
    const bakFile = path.join(BACKUP_DIR, `fursa-${day}.json`);
    if (!fs.existsSync(bakFile)) fs.writeFileSync(bakFile, payload, 'utf8');
  } catch {}
}

loadStored();

/* ---------- Built-in HTTPS Client (Works on ALL Node versions + gzip + 90s timeout) ---------- */
function httpsRequest(fullUrl, options = {}, bodyBuf = null) {
  return new Promise((resolve, reject) => {
    const u = new URL(fullUrl);
    const headers = Object.assign({
      'Accept-Encoding': 'gzip, deflate',
    }, options.headers || {});
    if (bodyBuf) headers['Content-Length'] = Buffer.byteLength(bodyBuf);

    const req = https.request({
      protocol: u.protocol,
      hostname: u.hostname,
      port: u.port || 443,
      path: u.pathname + u.search,
      method: options.method || 'GET',
      headers,
      timeout: CLOUD_TIMEOUT_MS,
    }, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => {
        let buf = Buffer.concat(chunks);
        try {
          const enc = String(res.headers['content-encoding'] || '').toLowerCase();
          if (enc === 'gzip') buf = zlib.gunzipSync(buf);
          else if (enc === 'deflate') buf = zlib.inflateSync(buf);
        } catch (err) {
          return reject(new Error('Decompress failed: ' + err.message));
        }
        resolve({ status: res.statusCode || 0, body: buf.toString('utf8') });
      });
    });

    req.on('timeout', () => {
      req.destroy(new Error(`Timeout after ${Math.round(CLOUD_TIMEOUT_MS / 1000)}s`));
    });
    req.on('error', reject);
    if (bodyBuf) req.write(bodyBuf);
    req.end();
  });
}

/* ---------- Smart Cloud (Supabase) Bridge ---------- */
async function syncWithCloud(forceDownload = false) {
  if (!CLOUD_SYNC_ENABLED || cloudSyncBusy) return;
  cloudSyncBusy = true;
  const authHeaders = {
    apikey: SUPABASE_KEY,
    Authorization: `Bearer ${SUPABASE_KEY}`,
  };
  try {
    // Step 1: Tiny metadata check (~100 bytes) to avoid re-downloading 7+ MB when nothing changed
    const metaUrl = `${SUPABASE_URL}/rest/v1/${SUPABASE_TABLE}?id=eq.${SUPABASE_ROW_ID}&select=updated_at`;
    const metaRes = await httpsRequest(metaUrl, { headers: authHeaders });
    if (metaRes.status < 200 || metaRes.status >= 300) {
      throw new Error(`Supabase meta HTTP ${metaRes.status}`);
    }
    const metaRows = JSON.parse(metaRes.body || '[]');
    const cloudUpdatedAt = (Array.isArray(metaRows) && metaRows[0] && metaRows[0].updated_at) || '';

    const needDownload = forceDownload || !stored.snapshot || (cloudUpdatedAt && cloudUpdatedAt !== lastCloudUpdatedAt);
    if (!needDownload && !localDirty) {
      cloudOnline = true;
      lastCloudError = '';
      lastCloudSyncAt = new Date().toISOString();
      return;
    }

    let cloudSnap = null;
    if (needDownload) {
      console.log('[CLOUD] Downloading latest data from Supabase (please wait)...');
      const getUrl = `${SUPABASE_URL}/rest/v1/${SUPABASE_TABLE}?id=eq.${SUPABASE_ROW_ID}&select=payload,updated_at`;
      const getRes = await httpsRequest(getUrl, { headers: authHeaders });
      if (getRes.status < 200 || getRes.status >= 300) {
        throw new Error(`Supabase GET HTTP ${getRes.status}`);
      }
      const mb = (Buffer.byteLength(getRes.body, 'utf8') / (1024 * 1024)).toFixed(2);
      const rows = JSON.parse(getRes.body || '[]');
      cloudSnap = Array.isArray(rows) && rows[0] && rows[0].payload ? rows[0].payload : null;
      if (Array.isArray(rows) && rows[0] && rows[0].updated_at) {
        lastCloudUpdatedAt = rows[0].updated_at;
      }
      console.log(`[CLOUD] Downloaded ${mb} MB -> ${snapSummary(cloudSnap)}`);
    }

    if (cloudSnap) {
      const merged = mergeSnapshots(cloudSnap, stored.snapshot);
      saveStored(merged);
      console.log(`[CLOUD] Local data updated OK: ${snapSummary(merged)}`);
    }

    // Step 2: Only upload back to Supabase when local devices actually made changes
    if (localDirty && stored.snapshot) {
      console.log('[CLOUD] Uploading local changes to Supabase...');
      const nowIso = new Date().toISOString();
      const postUrl = `${SUPABASE_URL}/rest/v1/${SUPABASE_TABLE}`;
      const bodyBuf = Buffer.from(JSON.stringify({
        id: SUPABASE_ROW_ID,
        payload: stored.snapshot,
        updated_at: nowIso,
      }), 'utf8');
      const pr = await httpsRequest(postUrl, {
        method: 'POST',
        headers: {
          ...authHeaders,
          'Content-Type': 'application/json',
          Prefer: 'resolution=merge-duplicates,return=minimal',
        },
      }, bodyBuf);
      if (pr.status < 200 || pr.status >= 300) {
        throw new Error(`Supabase POST HTTP ${pr.status}`);
      }
      localDirty = false;
      lastCloudUpdatedAt = nowIso;
      console.log('[CLOUD] Upload complete! Local and Cloud match.');
    }

    cloudOnline = true;
    lastCloudError = '';
    lastCloudSyncAt = new Date().toISOString();
  } catch (err) {
    cloudOnline = false;
    lastCloudError = err.message || String(err);
    console.error('[CLOUD] Sync failed (LAN still works offline):', lastCloudError);
  } finally {
    cloudSyncBusy = false;
  }
}

function scheduleCloudPush() {
  if (!CLOUD_SYNC_ENABLED) return;
  clearTimeout(cloudPushTimer);
  cloudPushTimer = setTimeout(() => { syncWithCloud(false); }, 4000);
}

/* ---------- Network Helpers ---------- */
function getLanUrls(proto) {
  const urls = [];
  const nets = os.networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const ni of nets[name] || []) {
      if (ni.family === 'IPv4' && !ni.internal) {
        urls.push(`${proto}://${ni.address}:${PORT}`);
      }
    }
  }
  // Prefer 192.168.1.x first, then other 192.168.x.x, then others
  return urls.sort((a, b) => {
    const score = (u) => (u.includes('://192.168.1.') ? 0 : u.includes('://192.168.') ? 1 : u.includes('://10.') ? 2 : 3);
    return score(a) - score(b);
  });
}

function readBody(req, maxBytes = 60 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (c) => {
      size += c.length;
      if (size > maxBytes) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function sendJSON(res, code, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(code, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end(body);
}

/* ---------- HTTP / Optional HTTPS Request Handler ---------- */
const keyPath = path.join(CERT_DIR, 'key.pem');
const certPath = path.join(CERT_DIR, 'cert.pem');
const useHttps = fs.existsSync(keyPath) && fs.existsSync(certPath);
const proto = useHttps ? 'https' : 'http';

async function handleRequest(req, res) {
  const parsed = new URL(req.url || '/', `${proto}://${req.headers.host || 'localhost'}`);
  const pathname = decodeURIComponent(parsed.pathname);

  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    });
    res.end();
    return;
  }

  if (pathname === '/api/info') {
    sendJSON(res, 200, {
      ok: true,
      mode: 'local-lan',
      proto,
      port: PORT,
      nodeVersion: process.version,
      lanUrls: getLanUrls(proto),
      hasSnapshot: Boolean(stored.snapshot),
      summary: snapSummary(stored.snapshot),
      updatedAt: stored.updatedAt,
      cloudEnabled: CLOUD_SYNC_ENABLED,
      cloudOnline,
      lastCloudSyncAt,
      lastCloudError,
      localDirty,
    });
    return;
  }

  if (pathname === '/api/pull-cloud') {
    await syncWithCloud(true);
    sendJSON(res, 200, {
      ok: cloudOnline,
      summary: snapSummary(stored.snapshot),
      lastCloudSyncAt,
      lastCloudError,
    });
    return;
  }

  if (pathname === '/sync') {
    if (req.method === 'GET') {
      sendJSON(res, 200, {
        ok: true,
        updatedAt: stored.updatedAt,
        cloudOnline,
        lastCloudSyncAt,
        snapshot: stored.snapshot,
      });
      return;
    }
    if (req.method === 'POST') {
      try {
        const raw = await readBody(req);
        const body = raw ? JSON.parse(raw) : {};
        const incoming = body && body.snapshot ? body.snapshot : null;
        if (!incoming || typeof incoming !== 'object') {
          sendJSON(res, 400, { ok: false, error: 'Missing snapshot object' });
          return;
        }
        const merged = mergeSnapshots(stored.snapshot, incoming);
        saveStored(merged);
        localDirty = true;
        scheduleCloudPush();
        sendJSON(res, 200, {
          ok: true,
          updatedAt: stored.updatedAt,
          cloudOnline,
          lastCloudSyncAt,
          snapshot: merged,
        });
      } catch (err) {
        sendJSON(res, 400, { ok: false, error: err.message || 'Invalid JSON' });
      }
      return;
    }
    sendJSON(res, 405, { ok: false, error: 'Method not allowed' });
    return;
  }

  const rel = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
  if (rel.startsWith('local-server/data') || rel.startsWith('local-server/cert') || rel.startsWith('.git')) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }
  const filePath = path.resolve(APP_DIR, rel);
  if (!filePath.startsWith(APP_DIR)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  let finalPath = filePath;
  if (!fs.existsSync(finalPath) || fs.statSync(finalPath).isDirectory()) {
    if (!path.extname(rel)) finalPath = path.join(APP_DIR, 'index.html');
    else {
      res.writeHead(404);
      res.end('Not Found');
      return;
    }
  }

  const ext = path.extname(finalPath).toLowerCase();
  const isCode = ['.html', '.js', '.css', '.json'].includes(ext);
  res.writeHead(200, {
    'Content-Type': MIME[ext] || 'application/octet-stream',
    'Cache-Control': isCode ? 'no-store' : 'public, max-age=3600',
  });
  fs.createReadStream(finalPath).pipe(res);
}

const server = useHttps
  ? https.createServer({ key: fs.readFileSync(keyPath), cert: fs.readFileSync(certPath) }, handleRequest)
  : http.createServer(handleRequest);

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`\n[ERROR] Port ${PORT} is already in use. Close the previous server window first.\n`);
  } else {
    console.error('[ERROR]', err.message);
  }
  process.exit(1);
});

server.listen(PORT, '0.0.0.0', () => {
  const urls = getLanUrls(proto);
  console.log('\n==============================================================');
  console.log('   FURSA WAREHOUSE - LOCAL LAN SERVER (Node ' + process.version + ')');
  console.log('==============================================================');
  console.log(` On this PC:       ${proto}://localhost:${PORT}`);
  if (urls.length) {
    console.log('\n Open on phones connected to the same Wi-Fi:');
    urls.forEach((u) => console.log(`   -> ${u}`));
    console.log(`\n TV Stars Display: ${urls[0]}/?display=stars`);
  }
  console.log(`\n Cloud bridge:     ${CLOUD_SYNC_ENABLED ? 'ON (timeout ' + Math.round(CLOUD_TIMEOUT_MS / 1000) + 's, auto-sync)' : 'OFF (LAN only)'}`);
  console.log(` Data file:        ${STATE_FILE}`);
  console.log(' Keep this window open (minimize it). Press Ctrl+C to stop.');
  console.log('==============================================================\n');

  if (CLOUD_SYNC_ENABLED) {
    syncWithCloud(true);
    setInterval(() => syncWithCloud(false), 60000);
  }
});
