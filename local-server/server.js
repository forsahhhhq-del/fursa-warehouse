/* ==========================================================================
   مركز فرصة للتخفيضات — خادم الشبكة المحلية (LAN) مع مزامنة سحابية تلقائية
   Pure Node.js (Zero npm dependencies) | Atomic JSON Storage | Auto Supabase Bridge
   ========================================================================== */
'use strict';

const http = require('http');
const https = require('https');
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

// Same Supabase cloud config as app.js (for automatic LAN <-> Cloud bridge when internet exists)
const SUPABASE_URL = 'https://bxcumswinibtcacbjnuy.supabase.co';
const SUPABASE_KEY = 'sb_publishable_Nv97SfaJjhEUdNYbR1W4yA_G5sv9_wU';
const SUPABASE_TABLE = 'fursa_state';
const SUPABASE_ROW_ID = 'main';
const CLOUD_SYNC_ENABLED = process.env.DISABLE_CLOUD !== '1';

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
      map.set(msg.id, { ...msg, reads: { ...(msg.reads || {}) }, completions: { ...(msg.completions || {}) } });
      continue;
    }
    const tPrev = String(prev.updatedAt || prev.createdAt || '');
    const tNew = String(msg.updatedAt || msg.createdAt || '');
    const base = tNew >= tPrev ? msg : prev;
    map.set(msg.id, {
      ...base,
      reads: { ...(prev.reads || {}), ...(msg.reads || {}) },
      completions: { ...(prev.completions || {}), ...(msg.completions || {}) },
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
    cleanStartAt,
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
  };
}

/* ---------- Atomic Local Persistence ---------- */
let stored = { updatedAt: '', snapshot: null };
let cloudOnline = false;
let lastCloudSyncAt = '';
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
  const tmpFile = `${STATE_FILE}.tmp`;
  fs.writeFileSync(tmpFile, payload, 'utf8');
  fs.renameSync(tmpFile, STATE_FILE);

  // One automatic backup per day
  try {
    const day = now.slice(0, 10);
    const bakFile = path.join(BACKUP_DIR, `fursa-${day}.json`);
    if (!fs.existsSync(bakFile)) fs.writeFileSync(bakFile, payload, 'utf8');
  } catch {}
}

loadStored();

/* ---------- Optional Automatic Cloud (Supabase) Bridge ---------- */
async function syncWithCloud() {
  if (!CLOUD_SYNC_ENABLED || cloudSyncBusy || typeof fetch !== 'function') return;
  cloudSyncBusy = true;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 12000);
  try {
    const getUrl = `${SUPABASE_URL}/rest/v1/${SUPABASE_TABLE}?id=eq.${SUPABASE_ROW_ID}&select=payload,updated_at`;
    const r = await fetch(getUrl, {
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
      },
      signal: ctrl.signal,
    });
    if (!r.ok) throw new Error(`Supabase GET ${r.status}`);
    const rows = await r.json();
    const cloudSnap = Array.isArray(rows) && rows[0] && rows[0].payload ? rows[0].payload : null;
    if (!cloudSnap && !stored.snapshot) {
      cloudOnline = true;
      lastCloudSyncAt = new Date().toISOString();
      return;
    }
    const merged = mergeSnapshots(cloudSnap, stored.snapshot);
    saveStored(merged);

    const postUrl = `${SUPABASE_URL}/rest/v1/${SUPABASE_TABLE}`;
    const pr = await fetch(postUrl, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=minimal',
      },
      body: JSON.stringify({
        id: SUPABASE_ROW_ID,
        payload: merged,
        updated_at: new Date().toISOString(),
      }),
      signal: ctrl.signal,
    });
    if (!pr.ok) throw new Error(`Supabase POST ${pr.status}`);
    cloudOnline = true;
    lastCloudSyncAt = new Date().toISOString();
  } catch {
    cloudOnline = false;
  } finally {
    clearTimeout(timer);
    cloudSyncBusy = false;
  }
}

function scheduleCloudPush() {
  if (!CLOUD_SYNC_ENABLED) return;
  clearTimeout(cloudPushTimer);
  cloudPushTimer = setTimeout(() => { syncWithCloud(); }, 4000);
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
  return urls;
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

  // LAN health & info endpoint
  if (pathname === '/api/info') {
    sendJSON(res, 200, {
      ok: true,
      mode: 'local-lan',
      proto,
      port: PORT,
      lanUrls: getLanUrls(proto),
      hasSnapshot: Boolean(stored.snapshot),
      updatedAt: stored.updatedAt,
      cloudEnabled: CLOUD_SYNC_ENABLED,
      cloudOnline,
      lastCloudSyncAt,
    });
    return;
  }

  // Main sync endpoint (same contract as Cloudflare Worker)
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

  // Static app files (served straight from parent folder, safe against path traversal)
  const rel = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
  // Block serving local-server data/certs or .git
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
    console.error(`\n[خطأ] المنفذ ${PORT} مستخدم حالياً. أغلق نافذة الخادم السابقة أو غيّر PORT.\n`);
  } else {
    console.error('[خطأ]', err.message);
  }
  process.exit(1);
});

server.listen(PORT, '0.0.0.0', () => {
  const urls = getLanUrls(proto);
  console.log('\n==============================================================');
  console.log('   مركز فرصة للتخفيضات — خادم الشبكة المحلية (يعمل بدون إنترنت)');
  console.log('==============================================================');
  console.log(`\n على هذا الكمبيوتر:  ${proto}://localhost:${PORT}`);
  if (urls.length) {
    console.log('\n افتح أحد هذه الروابط على جوالات الموظفين المتصلة بنفس الواي فاي:');
    urls.forEach((u) => console.log(`   👉  ${u}`));
    console.log('\n رابط شاشة «متميزين فرصة 🏆» على الشبكة المحلية:');
    console.log(`   🏆  ${urls[0]}/?display=stars`);
  } else {
    console.log('\n [تنبيه] لم يتم العثور على شبكة Wi-Fi/LAN متصلة حالياً.');
  }
  console.log('\n المزامنة مع السحابة:', CLOUD_SYNC_ENABLED ? 'مفعّلة تلقائياً عند توفر الإنترنت' : 'معطّلة (محلي فقط)');
  console.log(' مكان حفظ البيانات:', STATE_FILE);
  console.log(' لإيقاف الخادم اضغط Ctrl+C أو أغلق هذه النافذة.\n');
  console.log('==============================================================\n');

  if (CLOUD_SYNC_ENABLED) {
    syncWithCloud();
    setInterval(syncWithCloud, 60000);
  }
});
