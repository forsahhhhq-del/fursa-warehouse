/* ==========================================================================
   مركز فرصة للتخفيضات — نظام إدارة المخازن وفواتير الموردين والمردودات
   Offline-First PWA | IndexedDB | User# & PIN Login | Top-Bar Workflow
   ========================================================================== */

(() => {
  'use strict';

  const DB_NAME = 'FursaWMS_DB_V3';
  const DB_VERSION = 1;
  const STORE_KEY = 'state';
  const SESSION_KEY = 'fursa_wms_v3_session';
  const LS_KEY = 'fursa_wms_v3_fallback';

  // Built-in Supabase Cloud Sync (public publishable key — auto-connects all staff phones)
  const SUPABASE_URL = 'https://bxcumswinibtcacbjnuy.supabase.co';
  const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_Nv97SfaJjhEUdNYbR1W4yA_G5sv9_wU';
  const SUPABASE_TABLE = 'fursa_state';
  const SUPABASE_ROW_ID = 'main';

  // Permissions matching the reference Users & Permissions screen + photo/returns controls
  const PERMISSIONS = [
    { key: 'view_invoices', label: 'شاشة فواتير المخازن' },
    { key: 'add_invoice', label: 'إضافة فاتورة جديدة' },
    { key: 'keeper_receive', label: 'استلام أمين مخزن' },
    { key: 'section_receive', label: 'استلام مشرف قسم' },
    { key: 'data_entry', label: 'قسم الإدخال' },
    { key: 'add_return', label: 'إضافة أصناف مردودة' },
    { key: 'invoice_photo', label: 'صورة فاتورة', sensitive: true },
    { key: 'view_cost', label: 'عرض التكلفة' },
    { key: 'report_stock', label: 'عرض التقارير' },
    { key: 'export_pdf', label: 'تصدير PDF / Excel' },
    { key: 'manage_users', label: 'إدارة المستخدمين' },
  ];

  const RETURN_REASONS = [
    'تالف / مكسور عند الاستلام',
    'منتهي الصلاحية أو قريب الانتهاء',
    'غير مطابق للمواصفات / الفاتورة',
    'كمية زائدة / فائض',
    'عيب تصنيعي / مشكلة جودة',
    'سبب آخر',
  ];

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
  const uid = (p = 'id') => `${p}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const todayISO = () => new Date().toISOString().slice(0, 10);
  const fmtNum = (n) => Number(n || 0).toLocaleString('en-US');
  const fmtDT = (iso) => {
    try { return new Date(iso).toLocaleString('ar-YE', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }); }
    catch { return iso; }
  };

  function sampleItemImg(title, bg1, bg2, shape) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="260" height="260" viewBox="0 0 260 260"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${bg1}"/><stop offset="100%" stop-color="${bg2}"/></linearGradient></defs><rect width="260" height="260" rx="22" fill="url(#g)"/><g transform="translate(130,112)">${shape}</g><rect x="20" y="192" width="220" height="46" rx="11" fill="rgba(255,255,255,.94)"/><text x="130" y="221" text-anchor="middle" font-family="Tahoma,Arial,sans-serif" font-size="18" font-weight="bold" fill="#2a1516">${title}</text></svg>`;
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  function sampleInvoiceImg(invNo, supplier, date) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="520" height="380" viewBox="0 0 520 380"><rect width="520" height="380" fill="#efe8e8"/><rect x="20" y="18" width="480" height="344" rx="10" fill="#fff" stroke="#cab7b7" stroke-width="2"/><rect x="20" y="18" width="480" height="10" fill="#cb0203"/><text x="480" y="68" text-anchor="end" font-family="Tahoma,Arial,sans-serif" font-size="22" font-weight="bold" fill="#cb0203">صورة فاتورة مورد أصلية (تجريبية)</text><text x="480" y="106" text-anchor="end" font-family="Tahoma,Arial,sans-serif" font-size="16" fill="#222">المورد: ${supplier}</text><text x="480" y="136" text-anchor="end" font-family="Tahoma,Arial,sans-serif" font-size="15" fill="#555">رقم الفاتورة: ${invNo}  |  التاريخ: ${date}</text><rect x="40" y="164" width="440" height="130" rx="8" fill="#faf4f4" stroke="#e2d4d4"/><text x="260" y="235" text-anchor="middle" font-family="Tahoma,Arial,sans-serif" font-size="15" fill="#b45309">سري: لا تظهر هذه الصورة إلا لمن يملك صلاحية «صورة فاتورة»</text></svg>`;
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  function createSeedState() {
    const now = new Date().toISOString();
    return {
      roles: [
        { id: 'r_admin', name: 'مدير النظام', permissions: PERMISSIONS.map((p) => p.key), updatedAt: now },
        { id: 'r_keeper', name: 'أمين مخزن', permissions: ['view_invoices', 'add_invoice', 'keeper_receive', 'add_return', 'invoice_photo', 'report_stock', 'export_pdf'], updatedAt: now },
        { id: 'r_sup', name: 'مشرف قسم', permissions: ['section_receive'], updatedAt: now },
        { id: 'r_gen', name: 'مشرف عام', permissions: ['view_invoices', 'section_receive', 'invoice_photo', 'view_cost', 'report_stock', 'export_pdf'], updatedAt: now },
        { id: 'r_aud', name: 'مراجع', permissions: ['view_invoices', 'invoice_photo', 'view_cost', 'report_stock', 'export_pdf'], updatedAt: now },
      ],
      users: [
        { id: 'u_100', name: 'مدير النظام', roleId: 'r_admin', userNo: '100', pin: '1234', section: 'الإدارة', permissions: PERMISSIONS.map((p) => p.key), active: true, updatedAt: now },
      ],
      invoices: [],
      items: [],
      receipts: [],
      returns: [],
      syncUrl: '',
      syncQueue: [],
    };
  }

  /* ---------- IndexedDB Persistence ---------- */
  let dbInst = null;
  function openDB() {
    return new Promise((res, rej) => {
      if (!('indexedDB' in window)) return rej(new Error('no idb'));
      const r = indexedDB.open(DB_NAME, DB_VERSION);
      r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains('kv')) r.result.createObjectStore('kv'); };
      r.onsuccess = () => { dbInst = r.result; res(dbInst); };
      r.onerror = () => rej(r.error);
    });
  }
  async function loadState() {
    try {
      const db = dbInst || await openDB();
      return await new Promise((res) => {
        const q = db.transaction('kv', 'readonly').objectStore('kv').get(STORE_KEY);
        q.onsuccess = () => res(q.result || null);
        q.onerror = () => res(null);
      });
    } catch {
      try { const raw = localStorage.getItem(LS_KEY); return raw ? JSON.parse(raw) : null; } catch { return null; }
    }
  }
  async function persistState() {
    try {
      const db = dbInst || await openDB();
      await new Promise((res, rej) => {
        const tx = db.transaction('kv', 'readwrite');
        tx.objectStore('kv').put(state, STORE_KEY);
        tx.oncomplete = res; tx.onerror = () => rej(tx.error);
      });
    } catch {
      try { localStorage.setItem(LS_KEY, JSON.stringify(state)); } catch {}
    }
  }

  function compressImg(file, maxDim = 760, quality = 0.76) {
    return new Promise((res, rej) => {
      const fr = new FileReader();
      fr.onerror = () => rej(new Error('تعذر قراءة الصورة'));
      fr.onload = () => {
        const img = new Image();
        img.onerror = () => rej(new Error('صورة غير صالحة'));
        img.onload = () => {
          let { width: w, height: h } = img;
          if (w > maxDim || h > maxDim) {
            if (w >= h) { h = Math.round(h * maxDim / w); w = maxDim; }
            else { w = Math.round(w * maxDim / h); h = maxDim; }
          }
          const c = document.createElement('canvas'); c.width = w; c.height = h;
          const ctx = c.getContext('2d');
          ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h); ctx.drawImage(img, 0, 0, w, h);
          res(c.toDataURL('image/jpeg', quality));
        };
        img.src = fr.result;
      };
      fr.readAsDataURL(file);
    });
  }

  /* ---------- Runtime State ---------- */
  let state = null;
  let currentUser = null;
  let activeView = 'home';        // home | add-invoice | receive | users | permissions | reports
  let receiveTab = 'items';       // items | returns
  let reportTab = 'stock';        // stock | rec_status | invoices | returns
  let recStatusFilter = 'ALL';    // ALL | RECEIVED | UNRECEIVED
  let selectedRoleId = 'r_sup';
  let simOffline = false;
  let invoiceFilterSupplier = 'ALL';
  let stockSearch = '';

  // Step-by-step Invoice Entry Draft
  let draftInv = null;
  function resetDraftInv(targetInv = null) {
    draftInv = {
      receivingInvoiceId: targetInv ? targetInv.id : null,
      supplierName: targetInv ? (targetInv.supplierName || '') : '',
      invoiceNo: targetInv ? (targetInv.invoiceNo || '') : '',
      cartons: targetInv ? (targetInv.cartons ?? '') : '',
      date: targetInv ? (targetInv.date || todayISO()) : todayISO(),
      photo: targetInv ? (targetInv.photo || '') : '',
      // Current item fields being added
      itemNo: '1',
      itemName: '',
      itemQty: '',
      itemCost: '',
      itemPhoto: '',
      // Accumulated items list below!
      items: [],
    };
  }

  const fmtCost = (n) => {
    if (n === null || n === undefined || n === '' || Number.isNaN(Number(n))) return '—';
    return Number(n).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  };
  const invCostVal = (it) => (it && it.unitCost !== null && it.unitCost !== undefined && it.unitCost !== '' ? Number(it.unitCost) : null);

  const invStatus = (inv) => (inv && inv.status === 'pending' ? 'pending' : 'received');
  const invEntryStatus = (inv) => (inv && inv.entryStatus === 'done' ? 'done' : 'pending');
  const isOnline = () => navigator.onLine && !simOffline;
  const getRole = (id) => state.roles.find((r) => r.id === id) || { id: '', name: 'غير محدد', permissions: [] };
  const getUserPerms = (u) => Array.isArray(u?.permissions) ? u.permissions : getRole(u?.roleId).permissions;
  const userHasViewInvoices = (u, perms) => {
    if (perms.includes('view_invoices')) return true;
    if (u && u.viewInvoicesExplicit) return false;
    return perms.includes('manage_users') || perms.includes('add_invoice') || perms.includes('invoice_photo');
  };
  const hasPerm = (k) => {
    if (!currentUser) return false;
    const perms = getUserPerms(currentUser);
    if (k === 'view_invoices') return userHasViewInvoices(currentUser, perms);
    if (k === 'report_receipts') return perms.includes('report_stock') || perms.includes('report_receipts');
    if (k === 'data_entry') return perms.includes('data_entry') || perms.includes('manage_users');
    return perms.includes(k);
  };
  const canReceiveInvoice = () => hasPerm('add_invoice') || hasPerm('keeper_receive');
  const canViewReports = () => hasPerm('report_stock') || hasPerm('export_pdf') || hasPerm('invoice_photo') || hasPerm('add_invoice') || hasPerm('add_return');
  const getDefaultLandingView = () => {
    if (hasPerm('view_invoices')) return 'home';
    if (hasPerm('section_receive')) return 'receive';
    if (hasPerm('data_entry')) return 'data-entry';
    if (hasPerm('add_return')) return 'returns';
    if (canViewReports()) return 'reports';
    if (hasPerm('manage_users')) return 'users-perms';
    return 'home';
  };

  function getSuppliers() {
    const s = new Set();
    state.invoices.forEach((i) => { if (i.supplierName) s.add(i.supplierName.trim()); });
    state.items.forEach((i) => { if (i.supplierName) s.add(i.supplierName.trim()); });
    return [...s].sort((a, b) => a.localeCompare(b, 'ar'));
  }

  function getActiveSyncMode() {
    if (state && state.syncUrl && state.syncUrl.trim()) return 'custom';
    if (SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY) return 'supabase';
    return 'none';
  }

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

  function mergeInvoices(a = [], b = []) {
    const map = new Map();
    for (const inv of [...(a || []), ...(b || [])]) {
      if (!inv || !inv.id) continue;
      const prev = map.get(inv.id);
      if (!prev) { map.set(inv.id, inv); continue; }
      const ps = invStatus(prev);
      const ns = invStatus(inv);
      if (ns === 'received' && ps === 'pending') {
        map.set(inv.id, inv);
      } else if (ns === ps) {
        const tp = String(prev.updatedAt || prev.entryDoneAt || prev.receivedAt || prev.createdAt || '');
        const tn = String(inv.updatedAt || inv.entryDoneAt || inv.receivedAt || inv.createdAt || '');
        if (tn > tp || (tn === tp && invEntryStatus(inv) === 'done' && invEntryStatus(prev) !== 'done')) {
          map.set(inv.id, inv);
        }
      }
    }
    return [...map.values()].sort((x, y) => {
      const dx = String(x.date || '').slice(0, 10);
      const dy = String(y.date || '').slice(0, 10);
      if (dy !== dx) return dy.localeCompare(dx);
      return String(y.createdAt || '').localeCompare(String(x.createdAt || ''));
    });
  }

  function buildSnapshot() {
    return {
      roles: state.roles || [],
      users: state.users || [],
      deletedRoleIds: state.deletedRoleIds || [],
      deletedUserIds: state.deletedUserIds || [],
      cleanStartAt: state.cleanStartAt || '',
      invoices: state.invoices || [],
      items: state.items || [],
      receipts: state.receipts || [],
      returns: state.returns || [],
    };
  }

  function mergeSnapshots(serverSnap, localSnap) {
    if (!serverSnap) return localSnap;
    if (!localSnap) return serverSnap;

    const deletedUserIds = [...new Set([...(serverSnap.deletedUserIds || []), ...(localSnap.deletedUserIds || [])])];
    const deletedRoleIds = [...new Set([...(serverSnap.deletedRoleIds || []), ...(localSnap.deletedRoleIds || [])])];
    const sClean = String(serverSnap.cleanStartAt || '');
    const lClean = String(localSnap.cleanStartAt || '');
    const cleanStartAt = sClean >= lClean ? sClean : lClean;
    const keepAfterClean = (arr) => cleanStartAt
      ? (arr || []).filter((x) => String(x.updatedAt || x.receivedAt || x.createdAt || '') > cleanStartAt)
      : (arr || []);

    const mergedInvoices = mergeInvoices(keepAfterClean(serverSnap.invoices), keepAfterClean(localSnap.invoices));
    const mergedReceipts = mergeById(keepAfterClean(serverSnap.receipts), keepAfterClean(localSnap.receipts))
      .sort((x, y) => String(y.createdAt || '').localeCompare(String(x.createdAt || '')));
    const mergedReturns = mergeById(keepAfterClean(serverSnap.returns), keepAfterClean(localSnap.returns))
      .sort((x, y) => String(y.createdAt || '').localeCompare(String(x.createdAt || '')));

    const baseItems = mergeById(keepAfterClean(serverSnap.items), keepAfterClean(localSnap.items));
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
      cleanStartAt,
      invoices: mergedInvoices,
      items: mergedItems,
      receipts: mergedReceipts,
      returns: mergedReturns,
    };
  }

  function applyMergedSnapshot(snap) {
    if (!snap || typeof snap !== 'object') return;
    if (Array.isArray(snap.roles)) state.roles = snap.roles;
    if (Array.isArray(snap.users)) state.users = snap.users;
    if (Array.isArray(snap.deletedRoleIds)) state.deletedRoleIds = snap.deletedRoleIds;
    if (Array.isArray(snap.deletedUserIds)) state.deletedUserIds = snap.deletedUserIds;
    if (snap.cleanStartAt) state.cleanStartAt = snap.cleanStartAt;
    if (Array.isArray(snap.invoices)) state.invoices = snap.invoices;
    if (Array.isArray(snap.items)) state.items = snap.items;
    if (Array.isArray(snap.receipts)) state.receipts = snap.receipts;
    if (Array.isArray(snap.returns)) state.returns = snap.returns;
    if (currentUser) {
      const updated = state.users.find((x) => x.id === currentUser.id);
      if (updated) {
        currentUser = updated;
        const infoEl = document.getElementById('header-user-info');
        if (infoEl) infoEl.textContent = `${currentUser.name} — ${getRole(currentUser.roleId).name} (${currentUser.userNo})`;
      }
    }
  }

  function supabaseHeaders(extra = {}) {
    return {
      apikey: SUPABASE_PUBLISHABLE_KEY,
      Authorization: `Bearer ${SUPABASE_PUBLISHABLE_KEY}`,
      ...extra,
    };
  }

  async function fetchSupabaseSnapshot() {
    const endpoint = `${SUPABASE_URL}/rest/v1/${SUPABASE_TABLE}?id=eq.${SUPABASE_ROW_ID}&select=payload,updated_at`;
    const res = await fetch(endpoint, { headers: supabaseHeaders(), cache: 'no-store' });
    if (!res.ok) {
      const txt = await res.text().catch(() => '');
      throw new Error(`HTTP ${res.status}${txt ? `: ${txt.slice(0, 80)}` : ''}`);
    }
    const rows = await res.json();
    return Array.isArray(rows) && rows[0] && rows[0].payload ? rows[0].payload : null;
  }

  async function upsertSupabaseSnapshot(snapshot) {
    const endpoint = `${SUPABASE_URL}/rest/v1/${SUPABASE_TABLE}?on_conflict=id`;
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: supabaseHeaders({
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=minimal',
      }),
      body: JSON.stringify({
        id: SUPABASE_ROW_ID,
        payload: snapshot,
        updated_at: new Date().toISOString(),
      }),
    });
    if (!res.ok) {
      const txt = await res.text().catch(() => '');
      throw new Error(`HTTP ${res.status}${txt ? `: ${txt.slice(0, 80)}` : ''}`);
    }
  }

  function isEditingForm() {
    const ae = document.activeElement;
    if (ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA' || ae.tagName === 'SELECT')) return true;
    return activeView === 'add-invoice' || activeView === 'receive-invoice' || activeView === 'returns';
  }

  let syncInFlight = false;
  let activeSyncPromise = null;
  let lastSyncedAt = '';

  const normDigits = (s) => String(s ?? '')
    .replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
    .replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
    .trim();
  const normUserKey = (s) => normDigits(s)
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/\s+/g, ' ')
    .toLowerCase();

  async function pullSyncFromServer(forceRender = false) {
    const mode = getActiveSyncMode();
    if (mode === 'none' || !isOnline()) return false;
    if (syncInFlight && activeSyncPromise) {
      await activeSyncPromise;
      return true;
    }
    syncInFlight = true;
    activeSyncPromise = (async () => {
      try {
        let serverSnap = null;
        if (mode === 'supabase') {
          serverSnap = await fetchSupabaseSnapshot();
          if (!serverSnap) {
            await upsertSupabaseSnapshot(buildSnapshot());
            lastSyncedAt = new Date().toISOString();
            updateNetUI();
            return true;
          }
        } else {
          const res = await fetch(state.syncUrl.trim(), { cache: 'no-store' });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const data = await res.json().catch(() => null);
          serverSnap = data && data.snapshot ? data.snapshot : null;
        }
        if (serverSnap) {
          const invSig = () => state.invoices.map((x) => `${x.id}:${invStatus(x)}:${invEntryStatus(x)}:${x.updatedAt || ''}`).join('|');
          const beforeStr = JSON.stringify({ u: state.users, r: state.roles, iv: invSig(), it: state.items.length, rc: state.receipts.length, rt: state.returns.length, c: state.cleanStartAt || '' });
          const merged = mergeSnapshots(serverSnap, buildSnapshot());
          applyMergedSnapshot(merged);
          await persistState();
          const afterStr = JSON.stringify({ u: state.users, r: state.roles, iv: invSig(), it: state.items.length, rc: state.receipts.length, rt: state.returns.length, c: state.cleanStartAt || '' });
          if (currentUser && (forceRender || (beforeStr !== afterStr && !isEditingForm()))) {
            renderTopNav();
            renderMain();
          }
        }
        lastSyncedAt = new Date().toISOString();
        updateNetUI();
        return true;
      } catch {
        return false;
      } finally {
        syncInFlight = false;
        activeSyncPromise = null;
      }
    })();
    return activeSyncPromise;
  }

  async function pushSyncToServer(silent = true) {
    const mode = getActiveSyncMode();
    if (mode === 'none' || !isOnline() || syncInFlight) return false;
    syncInFlight = true;
    try {
      if (mode === 'supabase') {
        const serverSnap = await fetchSupabaseSnapshot();
        const merged = mergeSnapshots(serverSnap, buildSnapshot());
        await upsertSupabaseSnapshot(merged);
        applyMergedSnapshot(merged);
      } else {
        const res = await fetch(state.syncUrl.trim(), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            updatedAt: new Date().toISOString(),
            queue: state.syncQueue,
            snapshot: buildSnapshot(),
          }),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json().catch(() => null);
        if (data && data.snapshot) applyMergedSnapshot(data.snapshot);
      }
      state.syncQueue = [];
      lastSyncedAt = new Date().toISOString();
      await persistState();
      updateNetUI();
      if (!silent) toast('تمت المزامنة بنجاح مع جميع الأجهزة', 'success');
      return true;
    } catch (err) {
      if (!silent) toast(`تعذر الاتصال بالسحابة (${err.message}) — العمليات محفوظة محلياً`, 'error');
      return false;
    } finally {
      syncInFlight = false;
    }
  }

  function queueOp(txt) {
    const hasSync = getActiveSyncMode() !== 'none';
    if (!isOnline() || hasSync) {
      state.syncQueue.push({ id: uid('op'), txt, by: currentUser?.name || '', at: new Date().toISOString() });
    }
    updateNetUI();
    if (isOnline() && hasSync) {
      setTimeout(() => { pushSyncToServer(true); }, 180);
    }
  }

  function updateNetUI() {
    const on = isOnline();
    const cnt = state ? state.syncQueue.length : 0;
    const synced = getActiveSyncMode() !== 'none';
    const full = on
      ? (cnt > 0 ? `متصل بالسحابة · جاري مزامنة ${cnt} عملية` : (synced ? 'متصل ومتزامن بين جميع الأجهزة' : 'متصل بالشبكة · العمليات المعلقة: 0'))
      : `وضع بدون إنترنت · العمليات المعلقة: ${cnt}`;
    const short = on
      ? (cnt > 0 ? `متصل · ${cnt} معلّق` : (synced ? 'متصل · متزامن' : 'متصل · 0 معلّق'))
      : `أوفلاين · ${cnt} معلّق`;
    const ld = document.getElementById('login-status-dot');
    const lt = document.getElementById('login-status-text');
    const td = document.getElementById('topbar-status-dot');
    const tt = document.getElementById('topbar-status-text');
    const chip = document.getElementById('sync-status-btn');
    if (ld) ld.classList.toggle('offline', !on);
    if (lt) lt.textContent = full;
    if (td) td.classList.toggle('offline', !on);
    if (chip) chip.classList.toggle('offline', !on);
    if (tt) tt.textContent = short;
  }

  function toast(msg, type = '') {
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = msg;
    document.getElementById('toast-container').appendChild(el);
    setTimeout(() => el.remove(), 3300);
  }

  let invoiceDetailMode = 'gallery'; // 'gallery' | 'table'

  function zoom(src, cap = '', gallery = null, startIdx = 0) {
    const items = (Array.isArray(gallery) && gallery.length)
      ? gallery
      : (src ? [{ src, cap }] : []);
    if (!items.length) return;
    let idx = Math.max(0, Math.min(startIdx, items.length - 1));
    let scale = 1;
    let tx = 0;
    let ty = 0;
    let dragging = false;
    let sx = 0, sy = 0;
    let lastTap = 0;
    let pinchStartDist = 0;
    let pinchStartScale = 1;

    const r = document.getElementById('lightbox-root');
    r.innerHTML = `
      <div class="lightbox" id="lb-bg">
        <div class="lightbox-caption" id="lb-cap"></div>
        <div class="lightbox-stage" id="lb-stage">
          <img id="lb-img" alt="" />
        </div>
        <div class="lightbox-controls">
          ${items.length > 1 ? `<button type="button" class="lb-btn" id="lb-prev" aria-label="السابق">→ السابق</button>` : ''}
          <button type="button" class="lb-btn" id="lb-out" aria-label="تصغير">− تصغير</button>
          <span class="lb-zoom-readout tabular" id="lb-pct">100%</span>
          <button type="button" class="lb-btn" id="lb-in" aria-label="تكبير">+ تكبير</button>
          <button type="button" class="lb-btn" id="lb-reset">إعادة الحجم</button>
          ${items.length > 1 ? `<button type="button" class="lb-btn" id="lb-next" aria-label="التالي">التالي ←</button>` : ''}
          <button type="button" class="lb-btn lb-close" id="lb-cl">إغلاق</button>
        </div>
      </div>`;

    const imgEl = r.querySelector('#lb-img');
    const capEl = r.querySelector('#lb-cap');
    const pctEl = r.querySelector('#lb-pct');
    const stageEl = r.querySelector('#lb-stage');

    const applyTransform = () => {
      scale = Math.max(0.5, Math.min(5, scale));
      if (scale <= 1) { tx = 0; ty = 0; }
      imgEl.style.transform = `translate(${tx}px, ${ty}px) scale(${scale})`;
      pctEl.textContent = `${Math.round(scale * 100)}%`;
    };
    const showSlide = (i) => {
      idx = (i + items.length) % items.length;
      const cur = items[idx];
      imgEl.src = cur.src;
      imgEl.alt = cur.cap || '';
      capEl.textContent = items.length > 1
        ? `${cur.cap || ''} (${idx + 1} / ${items.length})`
        : (cur.cap || '');
      scale = 1; tx = 0; ty = 0;
      applyTransform();
    };
    showSlide(idx);

    r.querySelector('#lb-in').onclick = () => { scale += 0.5; applyTransform(); };
    r.querySelector('#lb-out').onclick = () => { scale -= 0.5; applyTransform(); };
    r.querySelector('#lb-reset').onclick = () => { scale = 1; tx = 0; ty = 0; applyTransform(); };
    r.querySelector('#lb-cl').onclick = () => { r.innerHTML = ''; };
    stageEl.onclick = (e) => { if (e.target === stageEl) r.innerHTML = ''; };
    const prevBtn = r.querySelector('#lb-prev');
    const nextBtn = r.querySelector('#lb-next');
    if (prevBtn) prevBtn.onclick = () => showSlide(idx - 1);
    if (nextBtn) nextBtn.onclick = () => showSlide(idx + 1);

    stageEl.addEventListener('wheel', (e) => {
      e.preventDefault();
      scale += e.deltaY < 0 ? 0.25 : -0.25;
      applyTransform();
    }, { passive: false });

    // Double-tap / double-click to toggle zoom
    imgEl.addEventListener('dblclick', () => {
      scale = scale > 1.2 ? 1 : 2.5;
      tx = 0; ty = 0;
      applyTransform();
    });

    // Pointer drag pan (desktop)
    imgEl.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch' || scale <= 1) return;
      dragging = true;
      sx = e.clientX - tx;
      sy = e.clientY - ty;
      imgEl.classList.add('dragging');
      imgEl.setPointerCapture(e.pointerId);
    });
    imgEl.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      tx = e.clientX - sx;
      ty = e.clientY - sy;
      applyTransform();
    });
    imgEl.addEventListener('pointerup', () => { dragging = false; imgEl.classList.remove('dragging'); });

    // Touch pinch-to-zoom + 1-finger pan + double-tap
    const getDist = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    stageEl.addEventListener('touchstart', (e) => {
      if (e.touches.length === 2) {
        pinchStartDist = getDist(e.touches);
        pinchStartScale = scale;
        imgEl.classList.add('dragging');
      } else if (e.touches.length === 1) {
        const now = Date.now();
        if (now - lastTap < 280) {
          scale = scale > 1.2 ? 1 : 2.5;
          tx = 0; ty = 0;
          applyTransform();
          lastTap = 0;
          return;
        }
        lastTap = now;
        if (scale > 1) {
          dragging = true;
          sx = e.touches[0].clientX - tx;
          sy = e.touches[0].clientY - ty;
          imgEl.classList.add('dragging');
        }
      }
    }, { passive: true });
    stageEl.addEventListener('touchmove', (e) => {
      if (e.touches.length === 2 && pinchStartDist > 0) {
        e.preventDefault();
        scale = pinchStartScale * (getDist(e.touches) / pinchStartDist);
        applyTransform();
      } else if (e.touches.length === 1 && dragging && scale > 1) {
        e.preventDefault();
        tx = e.touches[0].clientX - sx;
        ty = e.touches[0].clientY - sy;
        applyTransform();
      }
    }, { passive: false });
    stageEl.addEventListener('touchend', () => {
      pinchStartDist = 0;
      dragging = false;
      imgEl.classList.remove('dragging');
    });
  }

  function bindZoom(root) {
    const imgs = [...root.querySelectorAll('[data-zoom]')];
    const gallery = imgs.map((el) => ({ src: el.dataset.zoom, cap: el.dataset.cap || '' }));
    imgs.forEach((img, idx) => {
      img.onclick = () => zoom(img.dataset.zoom, img.dataset.cap || '', gallery.length > 1 ? gallery : null, idx);
    });
  }

  const OPS_ICONS = {
    invoice: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="12" y1="18" x2="12" y2="12"/><line x1="9" y1="15" x2="15" y2="15"/></svg>',
    ret: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 14 4 9 9 4"/><path d="M20 20v-7a4 4 0 0 0-4-4H4"/></svg>',
    receive: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8l-9-5-9 5 9 5 9-5z"/><path d="M3 8v8l9 5 9-5V8"/><polyline points="9 12 11 14 15 10"/></svg>',
    entry: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>',
    users: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    reports: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>',
  };

  let usersPermsTab = 'users'; // users | permissions
  let opsMenuOpen = false;
  const dataEntryState = { statusTab: 'pending', supplier: '', date: '', openedId: null };
  let entryReportFilter = 'ALL'; // ALL | DONE | PENDING

  /* ---------- Top Bar Navigation (العمليات dropdown + main sections) ---------- */
  function renderTopNav() {
    const hasOps = hasPerm('add_invoice') || hasPerm('add_return');
    const opsActive = opsMenuOpen || activeView === 'add-invoice' || activeView === 'receive-invoice' || activeView === 'returns';

    const tabs = [];
    if (hasOps) tabs.push({ id: 'ops-toggle', label: 'العمليات ▾', icon: OPS_ICONS.invoice, active: opsActive });
    if (hasPerm('section_receive')) tabs.push({ id: 'receive', label: 'الاستلام للمشرفين', icon: OPS_ICONS.receive, active: activeView === 'receive' });
    if (hasPerm('data_entry')) tabs.push({ id: 'data-entry', label: 'الإدخال', icon: OPS_ICONS.entry, active: activeView === 'data-entry' });
    if (hasPerm('manage_users')) tabs.push({ id: 'users-perms', label: 'المستخدمين والصلاحيات', icon: OPS_ICONS.users, active: activeView === 'users-perms' });
    if (canViewReports()) tabs.push({ id: 'reports', label: 'التقارير', icon: OPS_ICONS.reports, active: activeView === 'reports' });

    const nav = document.getElementById('top-nav-tabs');
    nav.classList.toggle('hidden', tabs.length === 0);
    nav.innerHTML = tabs.map((t) => `
      <button type="button" class="top-nav-btn ${t.active ? 'active' : ''}" data-tview="${t.id}">
        ${t.icon}
        <span>${esc(t.label)}</span>
      </button>`).join('');

    nav.querySelectorAll('[data-tview]').forEach((b) => {
      b.onclick = () => {
        if (b.dataset.tview === 'ops-toggle') {
          opsMenuOpen = !opsMenuOpen;
          renderTopNav();
          return;
        }
        opsMenuOpen = false;
        go(b.dataset.tview);
      };
    });

    const sub = document.getElementById('ops-submenu');
    if (sub) {
      if (hasOps && opsMenuOpen) {
        sub.classList.remove('hidden');
        sub.innerHTML = `
          ${hasPerm('add_invoice') ? `<button type="button" class="ops-sub-btn ${activeView === 'add-invoice' ? 'active' : ''}" data-op-sub="add-invoice">${OPS_ICONS.invoice} 1- إضافة فاتورة</button>` : ''}
          ${hasPerm('add_return') ? `<button type="button" class="ops-sub-btn ${activeView === 'returns' ? 'active' : ''}" data-op-sub="returns">${OPS_ICONS.ret} 2- إضافة مردود</button>` : ''}
        `;
        sub.querySelectorAll('[data-op-sub]').forEach((btn) => {
          btn.onclick = () => {
            opsMenuOpen = false;
            if (btn.dataset.opSub === 'add-invoice') resetDraftInv();
            go(btn.dataset.opSub);
          };
        });
      } else {
        sub.classList.add('hidden');
        sub.innerHTML = '';
      }
    }
  }

  function startReceiveInvoice(invId) {
    if (!canReceiveInvoice()) { toast('ليس لديك صلاحية استلام الفاتورة', 'warning'); return; }
    const inv = state.invoices.find((i) => i.id === invId);
    if (!inv) { toast('لم يتم العثور على الفاتورة', 'error'); return; }
    resetDraftInv(inv);
    go('receive-invoice');
  }

  function go(view) {
    activeView = view;
    opsMenuOpen = false;
    document.title = APP_DEFAULT_TITLE;
    if (view === 'add-invoice' && (!draftInv || draftInv.receivingInvoiceId)) resetDraftInv();
    if (view === 'users' || view === 'permissions') { activeView = 'users-perms'; }
    renderTopNav();
    renderMain();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function renderMain() {
    const mc = document.getElementById('main-content');
    if (activeView === 'home' && !hasPerm('view_invoices')) {
      const next = getDefaultLandingView();
      if (next !== 'home') { activeView = next; renderTopNav(); }
    }
    if (activeView === 'home') return renderHome(mc);
    if (activeView === 'today-invoices') return renderTodayInvoices(mc);
    if (activeView === 'add-invoice') return renderAddInvoice(mc);
    if (activeView === 'receive-invoice') return renderReceiveInvoiceDetails(mc);
    if (activeView === 'data-entry') return renderDataEntry(mc);
    if (activeView === 'returns') {
      if (!hasPerm('add_return')) { mc.innerHTML = `<div class="empty-state">ليس لديك صلاحية إضافة مردود.</div>`; return; }
      return renderAddReturn(mc);
    }
    if (activeView === 'receive') {
      if (!hasPerm('section_receive')) { mc.innerHTML = `<div class="empty-state">ليس لديك صلاحية الاستلام للمشرفين.</div>`; return; }
      return renderReceiveItems(mc);
    }
    if (activeView === 'users-perms') return renderUsersAndPerms(mc);
    if (activeView === 'reports') return renderReports(mc);
    mc.innerHTML = `<div class="empty-state">لا توجد صلاحية لعرض هذه الشاشة.</div>`;
  }

  let editingUserId = null;

  function renderUsersAndPerms(mc) {
    if (!hasPerm('manage_users')) { mc.innerHTML = `<div class="empty-state">ليس لديك صلاحية إدارة المستخدمين والصلاحيات.</div>`; return; }

    const editingUser = editingUserId ? state.users.find((x) => x.id === editingUserId) : null;
    const defaultRoleId = editingUser ? editingUser.roleId : (state.roles.find((r) => r.id === 'r_keeper')?.id || state.roles[0].id);
    const rawPerms = editingUser ? getUserPerms(editingUser) : [...getRole(defaultRoleId).permissions];
    const activePerms = editingUser && userHasViewInvoices(editingUser, rawPerms) && !rawPerms.includes('view_invoices')
      ? [...rawPerms, 'view_invoices']
      : rawPerms;

    mc.innerHTML = `
      <div class="panel">
        <div class="panel-header">
          <h3 class="panel-title">إدارة المستخدمين والصلاحيات</h3>
          <button type="button" class="btn btn-outline btn-xs" id="up-add-role-btn">+ إضافة دور / صفة جديدة</button>
        </div>
        <div class="panel-body">
          <form id="up-user-form">
            <div class="up-form-row">
              <input id="up-username" class="form-control" placeholder="اسم المستخدم" value="${esc(editingUser ? editingUser.userNo : '')}" required />
              <input id="up-password" type="password" class="form-control" placeholder="${editingUser ? 'كلمة المرور (اتركها كما هي)' : 'كلمة المرور'}" value="${esc(editingUser ? editingUser.pin : '')}" ${editingUser ? '' : 'required'} />
              <input id="up-fullname" class="form-control" placeholder="الاسم الكامل" value="${esc(editingUser ? editingUser.name : '')}" required />
              <select id="up-role" class="form-control">
                ${state.roles.map((r) => `<option value="${r.id}" ${r.id === defaultRoleId ? 'selected' : ''}>${esc(r.name)}</option>`).join('')}
              </select>
              <input id="up-section" class="form-control" placeholder="القسم (اختياري)" value="${esc(editingUser ? (editingUser.section || '') : '')}" />
            </div>

            <div class="up-perms-box">
              <div class="up-perms-title">صلاحيات المستخدم التفصيلية:</div>
              <div class="up-perms-inline" id="up-perms-list">
                ${PERMISSIONS.map((p) => `
                  <label class="up-perm-item ${p.sensitive ? 'sensitive' : ''}">
                    <input type="checkbox" data-up-perm="${p.key}" ${activePerms.includes(p.key) ? 'checked' : ''} />
                    <span>${esc(p.label)}</span>
                  </label>`).join('')}
              </div>
            </div>

            <div class="up-save-row">
              <button type="submit" class="btn-save-user">${editingUser ? 'حفظ التعديلات' : 'حفظ المستخدم'}</button>
              ${editingUser ? `<button type="button" class="btn btn-outline" id="up-cancel-edit">إلغاء التعديل</button>` : ''}
            </div>
          </form>

          <div class="table-wrap">
            <table class="up-table">
              <thead>
                <tr>
                  <th>اسم المستخدم</th>
                  <th>الاسم الكامل</th>
                  <th>الدور</th>
                  <th>القسم</th>
                  <th>إجراءات</th>
                </tr>
              </thead>
              <tbody>
                ${state.users.map((u) => {
                  const role = getRole(u.roleId);
                  return `
                    <tr>
                      <td class="tabular"><strong>${esc(u.userNo)}</strong></td>
                      <td>${esc(u.name)}</td>
                      <td>${esc(role.name)}</td>
                      <td>${esc(u.section && u.section.trim() ? u.section : '-')}</td>
                      <td>
                        <div class="up-actions-cell">
                          <button type="button" class="btn-edit-blue" data-up-edit="${u.id}">تعديل</button>
                          ${u.id !== currentUser.id
                            ? `<button type="button" class="btn-del-red" data-up-del="${u.id}">حذف</button>`
                            : ''}
                        </div>
                      </td>
                    </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div class="panel">
        <div class="panel-header">
          <h3 class="panel-title">العمل بدون إنترنت والمزامنة بين أجهزة الموظفين</h3>
          <span class="badge ${getActiveSyncMode() !== 'none' ? 'badge-success' : 'badge-warning'}">${getActiveSyncMode() === 'supabase' ? 'متصل تلقائياً بسحابة مركز فرصة' : (getActiveSyncMode() === 'custom' ? 'خادم مزامنة مخصص' : 'وضع محلي فقط')}</span>
        </div>
        <div class="panel-body">
          <div class="notice-box" style="margin-bottom:12px;${getActiveSyncMode() === 'supabase' ? 'background:#ecfdf5;border-color:#a7f3d0;color:#065f46;' : ''}">
            ${getActiveSyncMode() === 'supabase'
              ? 'جميع جوالات وأجهزة الموظفين مربوطة <strong>تلقائياً</strong> بنفس قاعدة البيانات السحابية. يعمل التطبيق أيضاً <strong>بدون إنترنت</strong> ويرفع التعديلات فور عودة الشبكة.'
              : 'يعمل التطبيق على <strong>جميع جوالات وأجهزة الموظفين</strong> (Android و iPhone والحاسوب) ويفتح <strong>بدون إنترنت</strong> مع حفظ العمليات والصور محلياً في IndexedDB.'}
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px">
            <input id="up-sync-url" class="form-control" style="flex:1;min-width:220px;direction:ltr" placeholder="اتركه فارغاً لاستخدام السحابة المدمجة تلقائياً" value="${esc(state.syncUrl || '')}" />
            <button type="button" class="btn btn-orange btn-sm" id="up-save-url" style="height:44px">حفظ الرابط</button>
            <button type="button" class="btn btn-outline btn-sm" id="up-copy-staff-link" style="height:44px">نسخ رابط الموظفين</button>
          </div>
          ${state.users.some((x) => x.userNo === '100' && x.pin === '1234') ? `
            <div class="notice-box" style="margin-bottom:12px;background:#fef2f2;border-color:#fecaca;color:#991b1b">
              <strong>تنبيه أمان قبل تسليم التطبيق للموظفين:</strong> حساب المدير (<code>100</code>) ما زال يستخدم كلمة المرور الافتراضية <code>1234</code>. اضغط <strong>«تعديل»</strong> بجانبه بالأعلى وغيّر كلمة المرور الآن.
            </div>` : ''}
          <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center">
            <button type="button" class="btn btn-outline btn-sm" id="up-sim-off">${simOffline ? 'العودة للاتصال بالشبكة' : 'تجربة وضع بدون إنترنت'}</button>
            <button type="button" class="btn btn-primary btn-sm" id="up-sync-now">مزامنة الآن (${state.syncQueue.length} معلّق)</button>
            <button type="button" class="btn btn-outline btn-sm" id="up-export">تنزيل نسخة احتياطية (JSON)</button>
            <label class="file-btn">استعادة نسخة<input type="file" accept="application/json" id="up-import" /></label>
          </div>
        </div>
      </div>
    `;

    // Changing role dropdown auto-checks sensible defaults for that role
    mc.querySelector('#up-role').onchange = (e) => {
      const rPerms = getRole(e.target.value).permissions || [];
      mc.querySelectorAll('[data-up-perm]').forEach((chk) => {
        chk.checked = rPerms.includes(chk.dataset.upPerm);
      });
    };

    const cancelBtn = mc.querySelector('#up-cancel-edit');
    if (cancelBtn) cancelBtn.onclick = () => { editingUserId = null; renderUsersAndPerms(mc); };

    mc.querySelector('#up-user-form').onsubmit = async (e) => {
      e.preventDefault();
      const userNo = mc.querySelector('#up-username').value.trim();
      const pinInput = mc.querySelector('#up-password').value.trim();
      const name = mc.querySelector('#up-fullname').value.trim();
      const roleId = mc.querySelector('#up-role').value;
      const section = mc.querySelector('#up-section').value.trim();
      const permissions = [...mc.querySelectorAll('[data-up-perm]:checked')].map((c) => c.dataset.upPerm);

      if (!userNo || !name) return toast('أدخل اسم المستخدم والاسم الكامل', 'warning');
      const dup = state.users.find((x) => x.userNo === userNo && (!editingUser || x.id !== editingUser.id));
      if (dup) return toast('اسم المستخدم مستخدم بالفعل', 'error');

      const now = new Date().toISOString();
      if (editingUser) {
        editingUser.userNo = userNo;
        if (pinInput) editingUser.pin = pinInput;
        editingUser.name = name;
        editingUser.roleId = roleId;
        editingUser.section = section;
        editingUser.permissions = permissions;
        editingUser.viewInvoicesExplicit = true;
        editingUser.updatedAt = now;
        if (currentUser.id === editingUser.id) {
          currentUser = editingUser;
          const infoEl = document.getElementById('header-user-info');
          if (infoEl) infoEl.textContent = `${currentUser.name} — ${getRole(currentUser.roleId).name} (${currentUser.userNo})`;
        }
        toast('تم تحديث بيانات وصلاحيات المستخدم', 'success');
      } else {
        if (!pinInput) return toast('أدخل كلمة المرور للمستخدم الجديد', 'warning');
        state.users.push({ id: uid('u'), userNo, pin: pinInput, name, roleId, section, permissions, viewInvoicesExplicit: true, active: true, updatedAt: now });
        toast('تم حفظ المستخدم الجديد وصلاحياته بنجاح', 'success');
      }

      editingUserId = null;
      await persistState();
      queueOp(`حفظ مستخدم: ${name} (${userNo})`);
      renderTopNav();
      renderUsersAndPerms(mc);
    };

    mc.querySelectorAll('[data-up-edit]').forEach((b) => {
      b.onclick = () => {
        editingUserId = b.dataset.upEdit;
        renderUsersAndPerms(mc);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      };
    });

    mc.querySelectorAll('[data-up-del]').forEach((b) => {
      b.onclick = async () => {
        const u = state.users.find((x) => x.id === b.dataset.upDel);
        if (!u) return;
        if (!confirm(`هل تريد حذف المستخدم «${u.name}»؟`)) return;
        state.deletedUserIds = [...new Set([...(state.deletedUserIds || []), u.id])];
        state.users = state.users.filter((x) => x.id !== u.id);
        if (editingUserId === u.id) editingUserId = null;
        await persistState();
        queueOp(`حذف مستخدم: ${u.name}`);
        toast('تم حذف المستخدم', 'success');
        renderUsersAndPerms(mc);
      };
    });

    mc.querySelector('#up-add-role-btn').onclick = () => {
      const root = document.getElementById('modal-root');
      root.innerHTML = `<div class="modal-backdrop"><div class="modal"><div class="modal-header"><h3>إضافة دور / صفة جديدة</h3><button class="btn btn-outline btn-xs" id="nr-x">✕</button></div><div class="modal-body">
        <div class="input-group"><label>اسم الدور / الصفة *</label><input id="nr-name" class="form-control" placeholder="مثال: مشرف عام / محاسب / مراجع"/></div>
      </div><div class="modal-footer"><button class="btn btn-primary" id="nr-save">إضافة</button></div></div></div>`;
      root.querySelector('#nr-x').onclick = () => { root.innerHTML = ''; };
      root.querySelector('#nr-save').onclick = async () => {
        const rname = root.querySelector('#nr-name').value.trim();
        if (!rname) return toast('أدخل اسم الدور', 'warning');
        state.roles.push({ id: uid('r'), name: rname, permissions: ['report_stock'], updatedAt: new Date().toISOString() });
        await persistState();
        queueOp(`إضافة دور: ${rname}`);
        root.innerHTML = '';
        toast(`تمت إضافة الدور «${rname}»`, 'success');
        renderUsersAndPerms(mc);
      };
    };

    mc.querySelector('#up-save-url').onclick = async () => {
      state.syncUrl = mc.querySelector('#up-sync-url').value.trim();
      await persistState();
      toast(state.syncUrl ? 'تم حفظ رابط خادم المزامنة المخصص' : 'تم الرجوع تلقائياً إلى سحابة مركز فرصة المدمجة', 'success');
      updateNetUI();
      renderUsersAndPerms(mc);
    };
    const copyLinkBtn = mc.querySelector('#up-copy-staff-link');
    if (copyLinkBtn) {
      copyLinkBtn.onclick = async () => {
        const base = location.origin + location.pathname;
        const staffUrl = state.syncUrl && state.syncUrl.trim()
          ? `${base}?sync=${encodeURIComponent(state.syncUrl.trim())}`
          : base;
        try {
          await navigator.clipboard.writeText(staffUrl);
          toast('تم نسخ رابط الموظفين الجاهز — أرسله لهم عبر واتساب', 'success');
        } catch {
          prompt('انسخ هذا الرابط وأرسله للموظفين:', staffUrl);
        }
      };
    }
    const performSyncNow = async () => {
      if (!isOnline()) return toast('غير متصل بالإنترنت حالياً — العمليات محفوظة محلياً', 'warning');
      if (getActiveSyncMode() !== 'none') {
        const ok = await pushSyncToServer(false);
        if (ok) renderUsersAndPerms(mc);
        return;
      }
      updateNetUI();
      toast('لا يوجد خادم مزامنة مفعّل', 'warning');
    };
    mc.querySelector('#up-sim-off').onclick = () => {
      simOffline = !simOffline;
      updateNetUI();
      if (!simOffline && state.syncQueue.length) {
        performSyncNow();
        return;
      }
      renderUsersAndPerms(mc);
    };
    mc.querySelector('#up-sync-now').onclick = performSyncNow;
    mc.querySelector('#up-export').onclick = () => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(state)], { type: 'application/json' }));
      a.download = `fursa-backup-${todayISO()}.json`; a.click();
      toast('تم تنزيل النسخة الاحتياطية', 'success');
    };
    mc.querySelector('#up-import').onchange = async (e) => {
      const f = e.target.files?.[0]; if (!f) return;
      try {
        const parsed = JSON.parse(await f.text());
        if (!parsed.roles || !parsed.users || !parsed.items) throw new Error('ملف غير صالح');
        state = parsed; await persistState(); queueOp('استعادة نسخة احتياطية'); toast('تمت استعادة البيانات', 'success'); renderUsersAndPerms(mc);
      } catch (err) { toast(err.message, 'error'); }
    };
  }

  let folderSearchSupplier = '';
  let folderSearchDate = '';
  let openedInvoiceId = null;

  /* ---------- FIRST SCREEN AFTER LOGIN: ONLY "فواتير المخازن" Button ---------- */
  function renderHome(mc) {
    if (!hasPerm('view_invoices')) {
      mc.innerHTML = `<div class="panel"><div class="empty-state">لا توجد شاشات مفعّلة لهذا الحساب حالياً — راجع مدير المركز لتفعيل الصلاحيات.</div></div>`;
      return;
    }
    mainFoldersState.openedId = null;
    const pendingCount = state.invoices.filter((i) => invStatus(i) === 'pending').length;
    const receivedCount = state.invoices.length - pendingCount;
    mc.innerHTML = `
      <div class="today-folder-wrap">
        <button type="button" id="open-today-folder-btn" class="today-folder-btn">
          <span class="folder-icon-badge">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>
          </span>
          <span class="today-folder-title">فواتير المخازن</span>
          <span class="home-folder-badges">
            <span class="today-folder-meta tabular">${fmtNum(receivedCount)} مستلمة</span>
            <span class="today-folder-meta pending-pill tabular">${fmtNum(pendingCount)} غير مستلمة</span>
          </span>
        </button>
      </div>
    `;

    mc.querySelector('#open-today-folder-btn').onclick = () => {
      mainFoldersState.openedId = null;
      go('today-invoices');
    };
  }

  function sortInvoicesNewestFirst(list) {
    return [...list].sort((a, b) => {
      const da = String(a.date || '').slice(0, 10);
      const db = String(b.date || '').slice(0, 10);
      if (db !== da) return db.localeCompare(da);
      return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
    });
  }

  function renderInvoiceDetailBody(inv, rows, canPhoto, canCost) {
    const photoBanner = canPhoto
      ? (inv.photo
          ? `<div class="inv-photo-banner">
              <img src="${esc(inv.photo)}" data-zoom="${esc(inv.photo)}" data-cap="فاتورة ${esc(inv.invoiceNo)} — ${esc(inv.supplierName)}" />
              <div style="flex:1;min-width:170px">
                <strong style="font-size:14.5px">صورة الفاتورة الأصلية</strong>
                <div class="muted" style="font-size:12px;margin:3px 0 8px">اضغط على الصورة لتكبيرها وتصغيرها وتحريكها بحرية</div>
                <button type="button" class="btn btn-outline btn-sm" data-open-inv-photo="${esc(inv.id)}">تكبير صورة الفاتورة</button>
              </div>
            </div>`
          : `<div class="muted" style="font-size:12px;margin-bottom:12px">لم تُرفق صورة للفاتورة.</div>`)
      : `<div class="notice-box" style="margin-bottom:12px">صورة الفاتورة مخفية عن هذا الحساب حسب الصلاحيات</div>`;

    const modeBar = `
      <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:12px">
        <strong style="font-size:13.5px;color:var(--ink-900)">الأصناف (${rows.length})</strong>
        <div class="inv-view-toggle">
          <button type="button" class="${invoiceDetailMode === 'gallery' ? 'active' : ''}" data-inv-mode="gallery">صور كبيرة</button>
          <button type="button" class="${invoiceDetailMode === 'table' ? 'active' : ''}" data-inv-mode="table">جدول</button>
        </div>
      </div>`;

    if (invoiceDetailMode === 'gallery') {
      return `
        ${photoBanner}
        ${modeBar}
        ${rows.length === 0
          ? `<div class="empty-state">لا توجد أصناف مسجلة في هذه الفاتورة.</div>`
          : `<div class="inv-gallery-grid">
              ${rows.map((it) => {
                const c = invCostVal(it);
                const sub = c !== null ? c * Number(it.initialQty || 0) : null;
                return `
                  <div class="inv-gallery-card">
                    <div class="inv-gallery-img-wrap">
                      ${it.photo
                        ? `<img src="${esc(it.photo)}" class="inv-gallery-img" data-zoom="${esc(it.photo)}" data-cap="#${esc(it.itemNo)} ${esc(it.name)} — ${esc(inv.supplierName)} (الكمية: ${fmtNum(it.initialQty)})" /><span class="inv-gallery-zoom-hint">اضغط للتكبير</span>`
                        : `<div class="muted" style="font-size:13px;font-weight:700">بدون صورة</div>`}
                    </div>
                    <div class="inv-gallery-body">
                      <div class="inv-gallery-title"><span class="badge badge-neutral">#${esc(it.itemNo)}</span> ${esc(it.name)}</div>
                      <div class="muted" style="font-size:12px">${esc(inv.supplierName)}</div>
                      <div class="inv-gallery-meta">
                        <span class="badge badge-orange tabular">الواصل: ${fmtNum(it.initialQty)}</span>
                        <span class="badge badge-red tabular">المتبقي: ${fmtNum(it.remainingQty)}</span>
                        ${canCost && c !== null ? `<span class="badge badge-neutral tabular">التكلفة: ${fmtCost(c)}</span>` : ''}
                        ${canCost && sub !== null ? `<span class="badge badge-success tabular">الإجمالي: ${fmtCost(sub)}</span>` : ''}
                      </div>
                    </div>
                  </div>`;
              }).join('')}
            </div>`}
      `;
    }

    return `
      ${photoBanner}
      ${modeBar}
      <div class="table-wrap">
        <table>
          <thead><tr><th>الصنف</th><th>اسم المورد</th><th>الكمية الواصلة</th>${canCost ? '<th>التكلفة</th><th>إجمالي التكلفة</th>' : ''}<th>المستلم</th><th>المردود</th><th>المتبقي بالمخزون</th><th>صورة الصنف</th></tr></thead>
          <tbody>
            ${rows.map((it) => {
              const c = invCostVal(it);
              const sub = c !== null ? c * Number(it.initialQty || 0) : null;
              return `
              <tr>
                <td><span class="badge badge-neutral">#${esc(it.itemNo)}</span> <strong>${esc(it.name)}</strong></td>
                <td>${esc(inv.supplierName)}</td>
                <td class="tabular"><strong>${fmtNum(it.initialQty)}</strong></td>
                ${canCost ? `<td class="tabular">${fmtCost(c)}</td><td class="tabular"><strong>${fmtCost(sub)}</strong></td>` : ''}
                <td class="tabular">${fmtNum(it.receivedQty || 0)}</td>
                <td class="tabular">${fmtNum(it.returnedQty || 0)}</td>
                <td class="tabular"><strong style="color:var(--brand-red-dark)">${fmtNum(it.remainingQty)}</strong></td>
                <td>${it.photo ? `<img src="${esc(it.photo)}" class="item-thumb-sm" data-zoom="${esc(it.photo)}" data-cap="#${esc(it.itemNo)} ${esc(it.name)}" />` : `<div class="item-thumb-ph">بدون</div>`}</td>
              </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>`;
  }

  function bindInvoiceDetailControls(root, inv, rerender) {
    root.querySelectorAll('[data-inv-mode]').forEach((b) => {
      b.onclick = () => { invoiceDetailMode = b.dataset.invMode; rerender(); };
    });
    const invPhotoBtn = root.querySelector('[data-open-inv-photo]');
    if (invPhotoBtn && inv.photo) {
      invPhotoBtn.onclick = () => zoom(inv.photo, `فاتورة ${inv.invoiceNo} — ${inv.supplierName}`);
    }
    bindZoom(root);
  }

  function renderInvoiceFoldersBrowser(host, opts) {
    const {
      title = 'فواتير المخازن',
      showBackHome = false,
      stateObj,
      rerender,
    } = opts;

    if (!stateObj.statusTab) stateObj.statusTab = 'received';

    if (stateObj.openedId) {
      const inv = state.invoices.find((i) => i.id === stateObj.openedId);
      if (!inv) { stateObj.openedId = null; setDocTitleForInvoice(null); return rerender(); }
      setDocTitleForInvoice(inv);
      const rows = state.items.filter((i) => i.invoiceId === inv.id);
      const canPhoto = hasPerm('invoice_photo');
      const canCost = hasPerm('view_cost');
      const totalInvCost = rows.reduce((s, it) => s + ((invCostVal(it) || 0) * Number(it.initialQty || 0)), 0);

      host.innerHTML = `
        <div class="panel">
          <div class="panel-header">
            <div style="display:flex;align-items:center;flex-wrap:wrap;gap:8px">
              <strong style="font-size:16px;color:var(--brand-red-dark)">${esc(inv.invoiceNo)}</strong>
              <span style="font-weight:800">${esc(inv.supplierName)}</span>
              <span class="badge badge-neutral tabular">${esc(inv.date)}</span>
              ${inv.cartons ? `<span class="badge badge-warning tabular">${fmtNum(inv.cartons)} كرتون</span>` : ''}
              <span class="badge badge-orange tabular">${rows.length} أصناف</span>
              ${canCost && totalInvCost > 0 ? `<span class="badge badge-red tabular">إجمالي التكلفة: ${fmtCost(totalInvCost)}</span>` : ''}
              <span class="badge badge-success">مستلمة في المخازن</span>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:8px">
              <button type="button" class="btn btn-primary btn-sm" id="inv-det-pdf">حفظ / طباعة PDF باسم المورد</button>
              <button type="button" class="btn btn-outline btn-sm" id="back-to-folders">← العودة إلى المجلدات</button>
            </div>
          </div>
          <div class="panel-body">
            ${(inv.createdByName || inv.receivedByName) ? `<div class="muted" style="font-size:12px;margin-bottom:12px">${inv.createdByName ? `أُضيفت بواسطة: <strong>${esc(inv.createdByName)}</strong>` : ''}${inv.receivedByName ? ` · استُلمت بواسطة: <strong>${esc(inv.receivedByName)}</strong>` : ''}</div>` : ''}
            ${renderInvoiceDetailBody(inv, rows, canPhoto, canCost)}
          </div>
        </div>
      `;

      host.querySelector('#back-to-folders').onclick = () => { stateObj.openedId = null; setDocTitleForInvoice(null); rerender(); };
      host.querySelector('#inv-det-pdf').onclick = () => printInvoicePDF(inv.id);
      bindInvoiceDetailControls(host, inv, rerender);
      return;
    }

    const totalPending = state.invoices.filter((i) => invStatus(i) === 'pending').length;
    const totalReceived = state.invoices.length - totalPending;

    host.innerHTML = `
      <div class="inv-status-tabs">
        <button type="button" class="inv-status-tab ${stateObj.statusTab === 'pending' ? 'active-pending' : ''}" data-inv-stab="pending">
          <span>فواتير غير مستلمة</span>
          <span class="inv-status-count tabular">${fmtNum(totalPending)}</span>
        </button>
        <button type="button" class="inv-status-tab ${stateObj.statusTab === 'received' ? 'active-received' : ''}" data-inv-stab="received">
          <span>فواتير مستلمة في المخازن</span>
          <span class="inv-status-count tabular">${fmtNum(totalReceived)}</span>
        </button>
      </div>

      <div class="panel">
        <div class="panel-header">
          <h3 class="panel-title">${esc(title)} — ${stateObj.statusTab === 'pending' ? 'فواتير غير مستلمة' : 'فواتير مستلمة في المخازن'} (<span class="js-fld-cnt">0</span>)</h3>
          <div style="display:flex;flex-wrap:wrap;gap:8px">
            ${hasPerm('add_invoice') ? `<button type="button" class="btn btn-orange btn-sm js-fld-new">+ إضافة فاتورة</button>` : ''}
            ${showBackHome ? `<button type="button" class="btn btn-outline btn-sm js-fld-home">← العودة للرئيسية</button>` : ''}
          </div>
        </div>
        <div class="panel-body">
          <div class="folder-search-bar">
            <div class="input-group">
              <label>البحث باسم المورد (أو رقم الفاتورة)</label>
              <input type="search" class="form-control js-fld-sup" placeholder="اكتب اسم المورد..." value="${esc(stateObj.supplier)}" />
            </div>
            <div class="input-group">
              <label>البحث بالتاريخ</label>
              <input type="date" class="form-control js-fld-date" value="${esc(stateObj.date)}" />
            </div>
            <button type="button" class="btn btn-outline js-fld-clear" style="height:44px">عرض الكل</button>
          </div>
        </div>
      </div>

      <div class="js-fld-host"></div>
    `;

    const drawGrid = () => {
      let list = sortInvoicesNewestFirst(
        state.invoices.filter((i) => invStatus(i) === stateObj.statusTab)
      );
      const q = (stateObj.supplier || '').trim().toLowerCase();
      if (q) {
        list = list.filter((i) =>
          (i.supplierName || '').toLowerCase().includes(q) ||
          (i.invoiceNo || '').toLowerCase().includes(q)
        );
      }
      if (stateObj.date) {
        list = list.filter((i) => (i.date || '').slice(0, 10) === stateObj.date);
      }

      const cntEl = host.querySelector('.js-fld-cnt');
      if (cntEl) cntEl.textContent = list.length;

      const gridHost = host.querySelector('.js-fld-host');
      if (!list.length) {
        const emptyMsg = stateObj.statusTab === 'pending'
          ? 'لا توجد فواتير غير مستلمة حالياً.'
          : 'لا توجد فواتير مستلمة في المخازن مطابقة للبحث المحدد.';
        gridHost.innerHTML = `<div class="panel"><div class="empty-state">${emptyMsg}</div></div>`;
        return;
      }

      if (stateObj.statusTab === 'pending') {
        const canRecv = canReceiveInvoice();
        gridHost.innerHTML = `
          <div class="inv-folders-grid">
            ${list.map((inv) => `
              <div class="inv-folder-card pending-card">
                <span class="inv-folder-icon pending-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>
                </span>
                <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:6px">
                  <span class="badge badge-red tabular">${esc(inv.invoiceNo)}</span>
                  <span class="badge badge-warning">غير مستلمة</span>
                </div>
                <span class="inv-folder-supplier">${esc(inv.supplierName)}</span>
                <span class="inv-folder-meta">
                  <span class="badge badge-neutral tabular">${esc(inv.date)}</span>
                  <span class="badge badge-orange tabular">${fmtNum(inv.cartons || 0)} كرتون</span>
                </span>
                ${inv.createdByName ? `<div class="muted" style="font-size:11px">أُضيفت بواسطة: ${esc(inv.createdByName)}</div>` : ''}
                ${canRecv
                  ? `<button type="button" class="btn btn-success btn-sm inv-folder-action" data-recv-inv="${inv.id}">استلام فاتورة</button>`
                  : `<div class="muted" style="font-size:11.5px;margin-top:4px;font-weight:700">بانتظار استلام أمين المخزن</div>`}
              </div>`).join('')}
          </div>`;

        gridHost.querySelectorAll('[data-recv-inv]').forEach((btn) => {
          btn.onclick = () => startReceiveInvoice(btn.dataset.recvInv);
        });
        return;
      }

      gridHost.innerHTML = `
        <div class="inv-folders-grid">
          ${list.map((inv) => {
            const count = state.items.filter((i) => i.invoiceId === inv.id).length;
            return `
              <button type="button" class="inv-folder-card" data-open-inv="${inv.id}">
                <span class="inv-folder-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>
                </span>
                <span class="badge badge-red tabular">${esc(inv.invoiceNo)}</span>
                <span class="inv-folder-supplier">${esc(inv.supplierName)}</span>
                <span class="inv-folder-meta">
                  <span class="badge badge-neutral tabular">${esc(inv.date)}</span>
                  ${inv.cartons ? `<span class="badge badge-warning tabular">${fmtNum(inv.cartons)} كرتون</span>` : ''}
                  <span class="badge badge-orange tabular">${count} أصناف</span>
                </span>
              </button>`;
          }).join('')}
        </div>`;

      gridHost.querySelectorAll('[data-open-inv]').forEach((card) => {
        card.onclick = () => {
          stateObj.openedId = card.dataset.openInv;
          rerender();
          window.scrollTo({ top: 0, behavior: 'instant' });
        };
      });
    };

    host.querySelectorAll('[data-inv-stab]').forEach((b) => {
      b.onclick = () => {
        stateObj.statusTab = b.dataset.invStab;
        stateObj.openedId = null;
        rerender();
      };
    });
    host.querySelector('.js-fld-sup').oninput = (e) => { stateObj.supplier = e.target.value; drawGrid(); };
    host.querySelector('.js-fld-date').onchange = (e) => { stateObj.date = e.target.value; drawGrid(); };
    host.querySelector('.js-fld-clear').onclick = () => {
      stateObj.supplier = ''; stateObj.date = '';
      host.querySelector('.js-fld-sup').value = '';
      host.querySelector('.js-fld-date').value = '';
      drawGrid();
    };
    const newBtn = host.querySelector('.js-fld-new');
    if (newBtn) newBtn.onclick = () => { resetDraftInv(); go('add-invoice'); };
    const homeBtn = host.querySelector('.js-fld-home');
    if (homeBtn) homeBtn.onclick = () => go('home');

    drawGrid();
  }

  const mainFoldersState = { supplier: '', date: '', openedId: null, statusTab: 'received' };
  const reportFoldersState = { supplier: '', date: '', openedId: null, statusTab: 'received' };

  /* ---------- فواتير المخازن: مجلدات غير مستلمة + مستلمة مرتبة من الأحدث للأقدم ---------- */
  function renderTodayInvoices(mc) {
    if (!hasPerm('view_invoices')) {
      mc.innerHTML = `<div class="panel"><div class="empty-state">ليس لديك صلاحية عرض شاشة فواتير المخازن.</div></div>`;
      return;
    }
    renderInvoiceFoldersBrowser(mc, {
      title: 'فواتير المخازن',
      showBackHome: true,
      stateObj: mainFoldersState,
      rerender: () => renderTodayInvoices(mc),
    });
  }

  /* ---------- STAGE 1: إضافة فاتورة (اسم المورد + رقم الفاتورة + عدد الكراتين → غير مستلمة) ---------- */
  function renderAddInvoice(mc) {
    if (!hasPerm('add_invoice')) { mc.innerHTML = `<div class="empty-state">ليس لديك صلاحية إضافة فاتورة.</div>`; return; }
    if (!draftInv || draftInv.receivingInvoiceId) resetDraftInv();

    const supplierOpts = getSuppliers().map((s) => `<option value="${esc(s)}"></option>`).join('');
    const pendingCount = state.invoices.filter((i) => invStatus(i) === 'pending').length;

    mc.innerHTML = `
      <div class="panel">
        <div class="panel-header">
          <h3 class="panel-title"><span class="step-badge">1</span> إضافة فاتورة جديدة (غير مستلمة)</h3>
          <div style="display:flex;flex-wrap:wrap;gap:8px">
            <button type="button" class="btn btn-outline btn-sm" id="goto-pending-btn">فواتير غير مستلمة (${fmtNum(pendingCount)})</button>
            <button type="button" class="btn btn-outline btn-sm" id="back-home-btn">← الرئيسية</button>
          </div>
        </div>
        <div class="panel-body">
          <div class="notice-box" style="margin-bottom:16px">
            سجّل بيانات وصول الفاتورة فقط لتُحفظ تحت بند <strong>«فواتير غير مستلمة»</strong>. وعند استلامها اضغط <strong>«استلام فاتورة»</strong> لإضافة صورة الفاتورة والأصناف والكميات وترحيلها إلى المخازن.
          </div>
          <form id="add-pending-inv-form">
            <div class="form-grid-2">
              <div class="input-group">
                <label for="f-supplier">اسم المورد *</label>
                <input id="f-supplier" list="sup-list" class="form-control" placeholder="اكتب اسم المورد" value="${esc(draftInv.supplierName)}" required />
                <datalist id="sup-list">${supplierOpts}</datalist>
              </div>
              <div class="input-group">
                <label for="f-invno">رقم الفاتورة *</label>
                <input id="f-invno" class="form-control" placeholder="مثال: INV-1004" value="${esc(draftInv.invoiceNo)}" required />
              </div>
              <div class="input-group">
                <label for="f-cartons">عدد الكراتين *</label>
                <input id="f-cartons" type="number" min="1" step="1" class="form-control tabular" placeholder="أدخل عدد الكراتين" value="${esc(draftInv.cartons)}" required />
              </div>
              <div class="input-group">
                <label for="f-date">تاريخ الوصول</label>
                <input id="f-date" type="date" class="form-control tabular" value="${esc(draftInv.date || todayISO())}" />
              </div>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:18px">
              <button type="submit" id="save-pending-inv-btn" class="btn btn-orange btn-lg">حفظ كفاتورة غير مستلمة</button>
            </div>
          </form>
        </div>
      </div>
    `;

    mc.querySelector('#back-home-btn').onclick = () => go('home');
    mc.querySelector('#goto-pending-btn').onclick = () => {
      mainFoldersState.statusTab = 'pending';
      mainFoldersState.openedId = null;
      go('today-invoices');
    };
    mc.querySelector('#f-supplier').oninput = (e) => { draftInv.supplierName = e.target.value; };
    mc.querySelector('#f-invno').oninput = (e) => { draftInv.invoiceNo = e.target.value; };
    mc.querySelector('#f-cartons').oninput = (e) => { draftInv.cartons = e.target.value; };
    mc.querySelector('#f-date').onchange = (e) => { draftInv.date = e.target.value; };

    mc.querySelector('#add-pending-inv-form').onsubmit = async (e) => {
      e.preventDefault();
      const sup = draftInv.supplierName.trim();
      const invNo = draftInv.invoiceNo.trim();
      const cartons = Math.floor(Number(draftInv.cartons));
      const date = draftInv.date || todayISO();
      if (!sup) { toast('أدخل اسم المورد', 'warning'); return mc.querySelector('#f-supplier').focus(); }
      if (!invNo) { toast('أدخل رقم الفاتورة', 'warning'); return mc.querySelector('#f-invno').focus(); }
      if (!cartons || cartons <= 0) { toast('أدخل عدد الكراتين بشكل صحيح', 'warning'); return mc.querySelector('#f-cartons').focus(); }

      const now = new Date().toISOString();
      state.invoices.unshift({
        id: uid('iv'),
        invoiceNo: invNo,
        supplierName: sup,
        cartons,
        status: 'pending',
        date,
        photo: '',
        createdByName: currentUser.name,
        createdAt: now,
        updatedAt: now,
      });
      queueOp(`تسجيل فاتورة غير مستلمة ${invNo} — ${sup} (${cartons} كرتون)`);
      await persistState();
      resetDraftInv();
      toast(`تم حفظ الفاتورة ${invNo} في «فواتير غير مستلمة»`, 'success');
      mainFoldersState.statusTab = 'pending';
      mainFoldersState.openedId = null;
      go('today-invoices');
    };
  }

  /* ---------- STAGE 2: استلام فاتورة (صورة الفاتورة + الأصناف وصورها والكميات → فواتير مستلمة في المخازن) ---------- */
  function renderReceiveInvoiceDetails(mc) {
    if (!canReceiveInvoice()) { mc.innerHTML = `<div class="empty-state">ليس لديك صلاحية استلام الفواتير.</div>`; return; }
    const inv = draftInv && draftInv.receivingInvoiceId
      ? state.invoices.find((i) => i.id === draftInv.receivingInvoiceId)
      : null;
    if (!inv) {
      mc.innerHTML = `<div class="panel"><div class="empty-state">اختر فاتورة من بند «فواتير غير مستلمة» واضغط «استلام فاتورة».</div><div style="text-align:center;padding-bottom:24px"><button type="button" class="btn btn-primary" id="go-pend-empty">فتح الفواتير غير المستلمة</button></div></div>`;
      mc.querySelector('#go-pend-empty').onclick = () => {
        mainFoldersState.statusTab = 'pending';
        mainFoldersState.openedId = null;
        go('today-invoices');
      };
      return;
    }

    const canInvPhoto = hasPerm('invoice_photo');

    mc.innerHTML = `
      <div class="panel">
        <div class="panel-header">
          <h3 class="panel-title">استلام فاتورة وإضافة تفاصيلها</h3>
          <button type="button" class="btn btn-outline btn-sm" id="back-pending-btn">← العودة للفواتير غير المستلمة</button>
        </div>
        <div class="panel-body">
          <div class="receive-summary-bar">
            <div class="receive-summary-item"><small>رقم الفاتورة</small><strong class="tabular" style="color:var(--brand-red-dark)">${esc(inv.invoiceNo)}</strong></div>
            <div class="receive-summary-item"><small>اسم المورد</small><strong>${esc(inv.supplierName)}</strong></div>
            <div class="receive-summary-item"><small>عدد الكراتين</small><strong class="tabular">${fmtNum(inv.cartons || 0)} كرتون</strong></div>
            <div class="receive-summary-item"><small>التاريخ</small><strong class="tabular">${esc(inv.date)}</strong></div>
            <span class="badge badge-warning" style="margin-right:auto">قيد الاستلام</span>
          </div>

          ${canInvPhoto ? `
            <div class="input-group" style="margin-top:16px">
              <label>صورة الفاتورة (تظهر فقط لمن يملك صلاحية «صورة فاتورة»)</label>
              <div class="photo-upload-box">
                ${draftInv.photo ? `<img src="${esc(draftInv.photo)}" class="photo-upload-preview" data-zoom="${esc(draftInv.photo)}" data-cap="صورة الفاتورة" />` : `<div class="item-thumb-ph" style="width:68px;height:68px">فاتورة</div>`}
                <label class="file-btn">التقاط بالكاميرا<input type="file" accept="image/*" capture="environment" id="f-inv-cam" /></label>
                <label class="file-btn">اختيار من المعرض<input type="file" accept="image/*" id="f-inv-file" /></label>
                ${draftInv.photo ? `<button type="button" class="btn btn-danger-outline btn-sm" id="f-inv-del">حذف الصورة</button>` : ''}
              </div>
            </div>` : `<div class="notice-box" style="margin-top:14px">صورة الفاتورة مخفية عن هذا الحساب حسب الصلاحيات</div>`}
        </div>
      </div>

      <div class="panel">
        <div class="panel-header">
          <h3 class="panel-title"><span class="step-badge">1</span> إضافة صنف إلى الفاتورة</h3>
          <span class="badge badge-orange">اضغط «إضافة الصنف» ليظهر مباشرة بالأسفل</span>
        </div>
        <div class="panel-body">
          <div class="form-grid-4">
            <div class="input-group">
              <label for="f-itemno">رقم الصنف في الفاتورة *</label>
              <input id="f-itemno" class="form-control tabular" placeholder="1" value="${esc(draftInv.itemNo)}" />
            </div>
            <div class="input-group">
              <label for="f-itemname">اسم الصنف *</label>
              <input id="f-itemname" class="form-control" placeholder="أدخل اسم الصنف" value="${esc(draftInv.itemName)}" />
            </div>
            <div class="input-group">
              <label for="f-itemqty">الكمية الواصلة *</label>
              <input id="f-itemqty" type="number" min="1" step="1" class="form-control tabular" placeholder="أدخل الكمية" value="${esc(draftInv.itemQty)}" />
            </div>
            <div class="input-group">
              <label for="f-itemcost">تكلفة الصنف (سعر الوحدة)</label>
              <input id="f-itemcost" type="number" min="0" step="any" inputmode="decimal" class="form-control tabular" placeholder="أدخل التكلفة" value="${esc(draftInv.itemCost)}" />
            </div>
            <div class="input-group form-full">
              <label>صورة الصنف</label>
              <div class="photo-upload-box">
                ${draftInv.itemPhoto ? `<img src="${esc(draftInv.itemPhoto)}" class="photo-upload-preview" data-zoom="${esc(draftInv.itemPhoto)}" data-cap="${esc(draftInv.itemName || 'صورة الصنف')}" />` : `<div class="item-thumb-ph" style="width:68px;height:68px">صورة الصنف</div>`}
                <label class="file-btn">التقاط بالكاميرا<input type="file" accept="image/*" capture="environment" id="f-item-cam" /></label>
                <label class="file-btn">اختيار من المعرض<input type="file" accept="image/*" id="f-item-file" /></label>
                ${draftInv.itemPhoto ? `<button type="button" class="btn btn-danger-outline btn-sm" id="f-item-del">حذف</button>` : ''}
                <button type="button" id="add-item-to-list-btn" class="btn btn-orange" style="margin-right:auto;min-width:165px">+ إضافة الصنف</button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- الشاشة أسفل: تجمع الأصناف المضافة بترتيب: الصنف | اسم المورد | الكمية | التكلفة | الإجمالي | صورة الصنف -->
      ${(() => {
        const draftTotalCost = draftInv.items.reduce((s, it) => s + ((it.cost !== null && it.cost !== undefined && it.cost !== '' ? Number(it.cost) : 0) * Number(it.qty || 0)), 0);
        return `
      <div class="panel">
        <div class="panel-header">
          <div style="display:flex;align-items:center;flex-wrap:wrap;gap:8px">
            <h3 class="panel-title"><span class="step-badge">2</span> الأصناف المضافة للفاتورة (${draftInv.items.length})</h3>
            ${draftTotalCost > 0 ? `<span class="badge badge-red tabular">إجمالي التكلفة: ${fmtCost(draftTotalCost)}</span>` : ''}
          </div>
          <button type="button" id="save-invoice-final-btn" class="btn btn-primary" ${draftInv.items.length === 0 ? 'disabled' : ''}>
            حفظ الفاتورة وترحيل الكميات للمخزون
          </button>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>الصنف</th>
                <th>اسم المورد</th>
                <th>الكمية</th>
                <th>التكلفة</th>
                <th>إجمالي التكلفة</th>
                <th>صورة الصنف</th>
                <th style="width:76px">إزالة</th>
              </tr>
            </thead>
            <tbody>
              ${draftInv.items.length === 0
                ? `<tr><td colspan="7" class="empty-state">لم تُضف أصناف بعد — املأ الحقول بالأعلى ثم اضغط «إضافة الصنف» ليظهر هنا.</td></tr>`
                : draftInv.items.map((it) => {
                  const hasC = it.cost !== null && it.cost !== undefined && it.cost !== '';
                  const sub = hasC ? Number(it.cost) * Number(it.qty || 0) : null;
                  return `
                  <tr>
                    <td><span class="badge badge-neutral">#${esc(it.itemNo)}</span> <strong>${esc(it.name)}</strong></td>
                    <td>${esc(inv.supplierName)}</td>
                    <td class="tabular"><strong style="color:var(--brand-red-dark);font-size:15px">${fmtNum(it.qty)}</strong></td>
                    <td class="tabular">${fmtCost(hasC ? it.cost : null)}</td>
                    <td class="tabular"><strong>${fmtCost(sub)}</strong></td>
                    <td>${it.photo ? `<img src="${esc(it.photo)}" class="item-thumb-sm" data-zoom="${esc(it.photo)}" data-cap="${esc(it.name)}" />` : `<div class="item-thumb-ph">بدون</div>`}</td>
                    <td><button type="button" class="btn btn-danger-outline btn-xs" data-rm-draft="${it.key}">حذف</button></td>
                  </tr>`;
                }).join('')}
            </tbody>
          </table>
        </div>
      </div>`;
      })()}
    `;

    mc.querySelector('#back-pending-btn').onclick = () => {
      resetDraftInv();
      mainFoldersState.statusTab = 'pending';
      mainFoldersState.openedId = null;
      go('today-invoices');
    };
    mc.querySelector('#f-itemno').oninput = (e) => { draftInv.itemNo = e.target.value; };
    mc.querySelector('#f-itemname').oninput = (e) => { draftInv.itemName = e.target.value; };
    mc.querySelector('#f-itemqty').oninput = (e) => { draftInv.itemQty = e.target.value; };
    mc.querySelector('#f-itemcost').oninput = (e) => { draftInv.itemCost = e.target.value; };

    const handleInvPhoto = async (e) => {
      const f = e.target.files?.[0]; if (!f) return;
      draftInv.photo = await compressImg(f, 1000, 0.78);
      renderReceiveInvoiceDetails(mc); toast('تم إرفاق صورة الفاتورة', 'success');
    };
    const invCam = mc.querySelector('#f-inv-cam'); if (invCam) invCam.onchange = handleInvPhoto;
    const invFile = mc.querySelector('#f-inv-file'); if (invFile) invFile.onchange = handleInvPhoto;
    const invDel = mc.querySelector('#f-inv-del'); if (invDel) invDel.onclick = () => { draftInv.photo = ''; renderReceiveInvoiceDetails(mc); };

    const handleItemPhoto = async (e) => {
      const f = e.target.files?.[0]; if (!f) return;
      draftInv.itemPhoto = await compressImg(f, 540, 0.76);
      renderReceiveInvoiceDetails(mc); toast('تم إرفاق صورة الصنف', 'success');
    };
    mc.querySelector('#f-item-cam').onchange = handleItemPhoto;
    mc.querySelector('#f-item-file').onchange = handleItemPhoto;
    const itDel = mc.querySelector('#f-item-del'); if (itDel) itDel.onclick = () => { draftInv.itemPhoto = ''; renderReceiveInvoiceDetails(mc); };

    mc.querySelector('#add-item-to-list-btn').onclick = () => {
      const itemNo = normDigits(draftInv.itemNo) || String(draftInv.items.length + 1);
      const name = draftInv.itemName.trim();
      const qty = Math.floor(Number(normDigits(draftInv.itemQty)));
      const rawCost = normDigits(draftInv.itemCost).replace(/,/g, '');
      const cost = rawCost === '' ? null : Number(rawCost);
      if (!name) { toast('أدخل اسم الصنف', 'warning'); return mc.querySelector('#f-itemname').focus(); }
      if (!qty || qty <= 0) { toast('أدخل الكمية الواصلة', 'warning'); return mc.querySelector('#f-itemqty').focus(); }
      if (cost !== null && (Number.isNaN(cost) || cost < 0)) { toast('أدخل التكلفة بشكل صحيح', 'warning'); return mc.querySelector('#f-itemcost').focus(); }

      draftInv.items.push({ key: uid('d'), itemNo, name, supplierName: inv.supplierName, qty, cost, photo: draftInv.itemPhoto });
      draftInv.itemNo = String(draftInv.items.length + 1);
      draftInv.itemName = '';
      draftInv.itemQty = '';
      draftInv.itemCost = '';
      draftInv.itemPhoto = '';
      renderReceiveInvoiceDetails(mc);
      toast(`تمت إضافة «${name}» للقائمة بالأسفل`, 'success');
      const nextInput = document.getElementById('f-itemno');
      if (nextInput) nextInput.focus();
    };

    mc.querySelectorAll('[data-rm-draft]').forEach((b) => {
      b.onclick = () => {
        draftInv.items = draftInv.items.filter((x) => x.key !== b.dataset.rmDraft);
        renderReceiveInvoiceDetails(mc);
      };
    });

    mc.querySelector('#save-invoice-final-btn').onclick = async () => {
      if (draftInv.items.length === 0) return toast('أضف صنفاً واحداً على الأقل', 'warning');
      const now = new Date().toISOString();
      inv.status = 'received';
      if (!inv.entryStatus) inv.entryStatus = 'pending';
      inv.photo = draftInv.photo || inv.photo || '';
      inv.receivedAt = now;
      inv.receivedByName = currentUser.name;
      inv.updatedAt = now;

      const posted = draftInv.items.map((x) => ({
        id: uid('it'), invoiceId: inv.id, invoiceNo: inv.invoiceNo, supplierName: inv.supplierName,
        itemNo: x.itemNo, name: x.name, initialQty: x.qty, receivedQty: 0, returnedQty: 0,
        remainingQty: x.qty, unitCost: (x.cost !== null && x.cost !== undefined && x.cost !== '') ? Number(x.cost) : null,
        photo: x.photo || '', createdAt: now,
      }));
      state.items.unshift(...posted);
      queueOp(`استلام فاتورة ${inv.invoiceNo} — ${inv.supplierName} (${posted.length} أصناف)`);
      await persistState();
      resetDraftInv();
      toast(`تم استلام الفاتورة ${inv.invoiceNo} وترحيلها إلى «فواتير مستلمة في المخازن» وتبويب «الإدخال»`, 'success');
      mainFoldersState.statusTab = 'received';
      mainFoldersState.openedId = null;
      go('today-invoices');
    };

    bindZoom(mc);
  }

  /* ---------- تبويب الإدخال: الفواتير المستلمة (غير مشتغلة / فواتير مشتغلة) ---------- */
  function renderDataEntry(mc) {
    if (!hasPerm('data_entry')) { mc.innerHTML = `<div class="empty-state">ليس لديك صلاحية قسم الإدخال.</div>`; return; }

    const receivedInvoices = sortInvoicesNewestFirst(state.invoices.filter((i) => invStatus(i) === 'received'));

    // Opened invoice detail inside الإدخال
    if (dataEntryState.openedId) {
      const inv = receivedInvoices.find((i) => i.id === dataEntryState.openedId);
      if (!inv) { dataEntryState.openedId = null; setDocTitleForInvoice(null); return renderDataEntry(mc); }
      setDocTitleForInvoice(inv);
      const rows = state.items.filter((i) => i.invoiceId === inv.id);
      const canPhoto = hasPerm('invoice_photo');
      const canCost = hasPerm('view_cost');
      const totalInvCost = rows.reduce((s, it) => s + ((invCostVal(it) || 0) * Number(it.initialQty || 0)), 0);
      const isDone = invEntryStatus(inv) === 'done';

      mc.innerHTML = `
        <div class="panel">
          <div class="panel-header">
            <div style="display:flex;align-items:center;flex-wrap:wrap;gap:8px">
              <strong style="font-size:16px;color:var(--brand-red-dark)">${esc(inv.invoiceNo)}</strong>
              <span style="font-weight:800">${esc(inv.supplierName)}</span>
              <span class="badge badge-neutral tabular">${esc(inv.date)}</span>
              ${inv.cartons ? `<span class="badge badge-warning tabular">${fmtNum(inv.cartons)} كرتون</span>` : ''}
              <span class="badge badge-orange tabular">${rows.length} أصناف</span>
              ${canCost && totalInvCost > 0 ? `<span class="badge badge-red tabular">إجمالي التكلفة: ${fmtCost(totalInvCost)}</span>` : ''}
              <span class="badge ${isDone ? 'badge-success' : 'badge-warning'}">${isDone ? '✓ مشتغلة' : 'غير مشتغلة'}</span>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:8px">
              ${isDone
                ? `<button type="button" class="btn btn-outline btn-sm" id="de-det-undo">إرجاع إلى غير مشتغل</button>`
                : `<button type="button" class="btn btn-orange btn-sm" id="de-det-done">غير مشتغل — اضغط لجعله مشتغل</button>`}
              <button type="button" class="btn btn-primary btn-sm" id="de-det-pdf">حفظ / طباعة PDF باسم المورد</button>
              <button type="button" class="btn btn-outline btn-sm" id="de-back-btn">← العودة إلى الإدخال</button>
            </div>
          </div>
          <div class="panel-body">
            ${(inv.entryDoneByName && isDone) ? `<div class="muted" style="font-size:12px;margin-bottom:10px">تمت المعالجة بواسطة: <strong>${esc(inv.entryDoneByName)}</strong>${inv.entryDoneAt ? ` · ${fmtDT(inv.entryDoneAt)}` : ''}</div>` : ''}
            ${renderInvoiceDetailBody(inv, rows, canPhoto, canCost)}
          </div>
        </div>
      `;
      mc.querySelector('#de-back-btn').onclick = () => { dataEntryState.openedId = null; setDocTitleForInvoice(null); renderDataEntry(mc); };
      mc.querySelector('#de-det-pdf').onclick = () => printInvoicePDF(inv.id);
      const doneBtn = mc.querySelector('#de-det-done');
      if (doneBtn) doneBtn.onclick = async () => {
        const now = new Date().toISOString();
        inv.entryStatus = 'done';
        inv.entryDoneAt = now;
        inv.entryDoneByName = currentUser.name;
        inv.updatedAt = now;
        await persistState();
        queueOp(`تحويل فاتورة ${inv.invoiceNo} إلى مشتغلة`);
        toast(`تم تحويل الفاتورة ${inv.invoiceNo} إلى «مشتغل» ونقلها إلى مجلد فواتير مشتغلة`, 'success');
        dataEntryState.statusTab = 'done';
        dataEntryState.openedId = null;
        renderDataEntry(mc);
      };
      const undoBtn = mc.querySelector('#de-det-undo');
      if (undoBtn) undoBtn.onclick = async () => {
        const now = new Date().toISOString();
        inv.entryStatus = 'pending';
        inv.entryDoneAt = '';
        inv.entryDoneByName = '';
        inv.updatedAt = now;
        await persistState();
        queueOp(`إرجاع فاتورة ${inv.invoiceNo} إلى غير مشتغلة`);
        toast(`تم إرجاع الفاتورة ${inv.invoiceNo} إلى «غير مشتغلة»`, 'warning');
        dataEntryState.statusTab = 'pending';
        dataEntryState.openedId = null;
        renderDataEntry(mc);
      };
      bindInvoiceDetailControls(mc, inv, () => renderDataEntry(mc));
      return;
    }

    const pendingTotal = receivedInvoices.filter((i) => invEntryStatus(i) === 'pending').length;
    const doneTotal = receivedInvoices.length - pendingTotal;

    mc.innerHTML = `
      <div class="inv-status-tabs">
        <button type="button" class="inv-status-tab ${dataEntryState.statusTab === 'pending' ? 'active-pending' : ''}" data-de-tab="pending">
          <span>غير مشتغلة</span>
          <span class="inv-status-count tabular">${fmtNum(pendingTotal)}</span>
        </button>
        <button type="button" class="inv-status-tab ${dataEntryState.statusTab === 'done' ? 'active-received' : ''}" data-de-tab="done" style="${dataEntryState.statusTab === 'done' ? 'background:linear-gradient(135deg,#059669,#047857);' : ''}">
          <span>فواتير مشتغلة</span>
          <span class="inv-status-count tabular">${fmtNum(doneTotal)}</span>
        </button>
      </div>

      <div class="panel">
        <div class="panel-header">
          <h3 class="panel-title">الإدخال — ${dataEntryState.statusTab === 'pending' ? 'فواتير غير مشتغلة' : 'فواتير مشتغلة'} (<span id="de-cnt">0</span>)</h3>
          <button type="button" class="btn btn-outline btn-sm" id="de-home-btn">← الرئيسية</button>
        </div>
        <div class="panel-body">
          <div class="folder-search-bar">
            <div class="input-group">
              <label>البحث باسم المورد (أو رقم الفاتورة)</label>
              <input type="search" class="form-control" id="de-sup" placeholder="اكتب اسم المورد..." value="${esc(dataEntryState.supplier)}" />
            </div>
            <div class="input-group">
              <label>البحث بالتاريخ</label>
              <input type="date" class="form-control" id="de-date" value="${esc(dataEntryState.date)}" />
            </div>
            <button type="button" class="btn btn-outline" id="de-clear" style="height:44px">عرض الكل</button>
          </div>
        </div>
      </div>

      <div id="de-grid-host"></div>
    `;

    const drawGrid = () => {
      let list = receivedInvoices.filter((i) => invEntryStatus(i) === dataEntryState.statusTab);
      const q = (dataEntryState.supplier || '').trim().toLowerCase();
      if (q) list = list.filter((i) => (i.supplierName || '').toLowerCase().includes(q) || (i.invoiceNo || '').toLowerCase().includes(q));
      if (dataEntryState.date) list = list.filter((i) => (i.date || '').slice(0, 10) === dataEntryState.date);

      const cntEl = mc.querySelector('#de-cnt');
      if (cntEl) cntEl.textContent = list.length;

      const host = mc.querySelector('#de-grid-host');
      if (!list.length) {
        host.innerHTML = `<div class="panel"><div class="empty-state">${dataEntryState.statusTab === 'pending' ? 'لا توجد فواتير غير مشتغلة حالياً — أي فاتورة تُستلم في المخازن تنتقل هنا تلقائياً.' : 'لا توجد فواتير مشتغلة بعد.'}</div></div>`;
        return;
      }

      host.innerHTML = `
        <div class="inv-folders-grid">
          ${list.map((inv) => {
            const itemsCount = state.items.filter((x) => x.invoiceId === inv.id).length;
            const isDone = invEntryStatus(inv) === 'done';
            return `
              <div class="inv-folder-card ${isDone ? '' : 'pending-card'}" style="${isDone ? 'border-color:var(--success-border);background:linear-gradient(180deg,#fff 0%,#f0fdf4 100%);cursor:default;' : ''}">
                <span class="inv-folder-icon ${isDone ? '' : 'pending-icon'}" style="${isDone ? 'background:var(--success-bg);border-color:var(--success-border);color:var(--success);' : ''}">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>
                </span>
                <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:6px">
                  <span class="badge badge-red tabular">${esc(inv.invoiceNo)}</span>
                  <span class="badge ${isDone ? 'badge-success' : 'badge-warning'}">${isDone ? '✓ مشتغل' : 'غير مشتغل'}</span>
                </div>
                <span class="inv-folder-supplier">${esc(inv.supplierName)}</span>
                <span class="inv-folder-meta">
                  <span class="badge badge-neutral tabular">${esc(inv.date)}</span>
                  ${inv.cartons ? `<span class="badge badge-warning tabular">${fmtNum(inv.cartons)} كرتون</span>` : ''}
                  <span class="badge badge-orange tabular">${itemsCount} أصناف</span>
                </span>
                ${isDone && inv.entryDoneByName ? `<div class="muted" style="font-size:11px">بواسطة: <strong>${esc(inv.entryDoneByName)}</strong>${inv.entryDoneAt ? ` · ${fmtDT(inv.entryDoneAt)}` : ''}</div>` : ''}
                <div style="display:flex;flex-wrap:wrap;gap:6px;width:100%;margin-top:6px">
                  ${isDone
                    ? `<button type="button" class="btn btn-outline btn-sm" style="flex:1;color:var(--success);border-color:var(--success-border);background:var(--success-bg);" data-de-undo="${inv.id}">✓ مشتغل (تراجع)</button>`
                    : `<button type="button" class="btn btn-orange btn-sm" style="flex:1;" data-de-done="${inv.id}">غير مشتغل</button>`}
                  <button type="button" class="btn btn-outline btn-sm" data-de-open="${inv.id}">عرض</button>
                </div>
              </div>`;
          }).join('')}
        </div>`;

      host.querySelectorAll('[data-de-open]').forEach((btn) => {
        btn.onclick = () => {
          dataEntryState.openedId = btn.dataset.deOpen;
          renderDataEntry(mc);
          window.scrollTo({ top: 0, behavior: 'instant' });
        };
      });
      host.querySelectorAll('[data-de-done]').forEach((btn) => {
        btn.onclick = async () => {
          const inv = state.invoices.find((x) => x.id === btn.dataset.deDone);
          if (!inv) return;
          const now = new Date().toISOString();
          inv.entryStatus = 'done';
          inv.entryDoneAt = now;
          inv.entryDoneByName = currentUser.name;
          inv.updatedAt = now;
          await persistState();
          queueOp(`تحويل فاتورة ${inv.invoiceNo} إلى مشتغلة`);
          toast(`تم تغيير الفاتورة ${inv.invoiceNo} إلى «مشتغل» ونقلها لمجلد فواتير مشتغلة`, 'success');
          renderDataEntry(mc);
        };
      });
      host.querySelectorAll('[data-de-undo]').forEach((btn) => {
        btn.onclick = async () => {
          const inv = state.invoices.find((x) => x.id === btn.dataset.deUndo);
          if (!inv) return;
          const now = new Date().toISOString();
          inv.entryStatus = 'pending';
          inv.entryDoneAt = '';
          inv.entryDoneByName = '';
          inv.updatedAt = now;
          await persistState();
          queueOp(`إرجاع فاتورة ${inv.invoiceNo} إلى غير مشتغلة`);
          toast(`تم إرجاع الفاتورة ${inv.invoiceNo} إلى «غير مشتغلة»`, 'warning');
          renderDataEntry(mc);
        };
      });
    };

    mc.querySelectorAll('[data-de-tab]').forEach((b) => {
      b.onclick = () => { dataEntryState.statusTab = b.dataset.deTab; renderDataEntry(mc); };
    });
    mc.querySelector('#de-sup').oninput = (e) => { dataEntryState.supplier = e.target.value; drawGrid(); };
    mc.querySelector('#de-date').onchange = (e) => { dataEntryState.date = e.target.value; drawGrid(); };
    mc.querySelector('#de-clear').onclick = () => {
      dataEntryState.supplier = ''; dataEntryState.date = '';
      mc.querySelector('#de-sup').value = '';
      mc.querySelector('#de-date').value = '';
      drawGrid();
    };
    mc.querySelector('#de-home-btn').onclick = () => go('home');

    drawGrid();
  }

  /* ---------- TOP OPTION 1: استلام الأقسام + إضافة أصناف مردودة ---------- */
  function renderReceive(mc) {
    const canRec = hasPerm('section_receive');
    const canRet = hasPerm('add_return');
    if (receiveTab === 'items' && !canRec && canRet) receiveTab = 'returns';
    if (receiveTab === 'returns' && !canRet && canRec) receiveTab = 'items';

    mc.innerHTML = `
      <div class="sub-tabs">
        ${canRec ? `<button type="button" class="sub-tab-btn ${receiveTab === 'items' ? 'active' : ''}" data-rtab="items">استلام الأصناف للقسم</button>` : ''}
        ${canRet ? `<button type="button" class="sub-tab-btn ${receiveTab === 'returns' ? 'active' : ''}" data-rtab="returns">إضافة أصناف مردودة</button>` : ''}
      </div>
      <div id="receive-body"></div>
    `;
    mc.querySelectorAll('[data-rtab]').forEach((b) => {
      b.onclick = () => { receiveTab = b.dataset.rtab; renderReceive(mc); };
    });

    const body = mc.querySelector('#receive-body');
    if (receiveTab === 'items' && canRec) renderReceiveItems(body);
    else if (canRet) renderAddReturn(body);
  }

  function renderReceiveItems(el) {
    el.innerHTML = `
      ${!hasPerm('invoice_photo') ? `
        <div class="notice-box">
          تُعرض الأصناف واسم المورد والكمية الواصلة للمخازن. <strong>صورة الفاتورة مخفية عن هذا الحساب حسب الصلاحيات.</strong>
          أدخل الكمية الواصلة للقسم واضغط <strong>«استلام»</strong> ليتم الخصم مباشرة من المخزون.
        </div>` : ''}

      <div class="panel">
        <div class="panel-header">
          <h3 class="panel-title">استلام الأقسام (${state.items.length} صنف)</h3>
          <span class="badge badge-neutral tabular">المتبقي بالمخازن: ${fmtNum(state.items.reduce((s, i) => s + i.remainingQty, 0))}</span>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>الصنف</th>
                <th>صورة الصنف</th>
                <th>اسم المورد</th>
                <th>الكمية الواصلة للمخازن</th>
                <th>المتبقي بالمخزون</th>
                <th>الكمية الواصلة للقسم / استلام</th>
              </tr>
            </thead>
            <tbody>
              ${state.items.length === 0 ? `<tr><td colspan="6" class="empty-state">لا توجد أصناف مسجلة بعد</td></tr>` : state.items.map((it) => {
                const isDone = (it.receivedQty || 0) > 0 || it.supervisorConfirmed;
                const noStock = it.remainingQty <= 0;
                return `
                <tr>
                  <td>
                    <span class="badge badge-neutral">#${esc(it.itemNo)}</span>
                    <strong>${esc(it.name)}</strong>
                    <div class="muted" style="font-size:11px">${esc(it.invoiceNo)}</div>
                  </td>
                  <td>${it.photo ? `<img src="${esc(it.photo)}" class="item-thumb-sm" data-zoom="${esc(it.photo)}" data-cap="${esc(it.name)}" />` : `<div class="item-thumb-ph">بدون</div>`}</td>
                  <td>${esc(it.supplierName)}</td>
                  <td class="tabular">${fmtNum(it.initialQty)}</td>
                  <td class="tabular"><strong style="color:${it.remainingQty > 0 ? 'var(--brand-red-dark)' : 'var(--text-muted)'};font-size:15px">${fmtNum(it.remainingQty)}</strong></td>
                  <td>
                    <div class="recv-inline">
                      <input type="number" min="1" max="${it.remainingQty}" step="1" class="recv-qty-input tabular" id="rq-${it.id}" data-recv-inp="${it.id}" placeholder="${noStock ? '0' : 'الكمية'}" ${noStock ? 'disabled' : ''} />
                      <button type="button" class="btn ${isDone ? 'btn-outline' : 'btn-success'} btn-sm" id="rbtn-${it.id}" data-recv-btn="${it.id}" ${noStock ? 'disabled' : ''} style="${isDone ? 'color:var(--success);border-color:var(--success-border);background:var(--success-bg);' : ''}">${isDone ? '✓ تم الاستلام' : 'استلام'}</button>
                    </div>
                  </td>
                </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    el.querySelectorAll('[data-recv-inp]').forEach((inp) => {
      inp.oninput = () => {
        const id = inp.dataset.recvInp;
        const btn = document.getElementById(`rbtn-${id}`);
        if (!btn) return;
        const hasVal = Number(inp.value) > 0;
        if (hasVal) {
          btn.textContent = 'استلام';
          btn.className = 'btn btn-success btn-sm';
          btn.removeAttribute('style');
        } else {
          const it = state.items.find((x) => x.id === id);
          const isDone = it && ((it.receivedQty || 0) > 0 || it.supervisorConfirmed);
          if (isDone) {
            btn.textContent = '✓ تم الاستلام';
            btn.className = 'btn btn-outline btn-sm';
            btn.setAttribute('style', 'color:var(--success);border-color:var(--success-border);background:var(--success-bg);');
          }
        }
      };
    });

    el.querySelectorAll('[data-recv-btn]').forEach((b) => {
      b.onclick = async () => {
        const it = state.items.find((x) => x.id === b.dataset.recvBtn);
        if (!it) return;
        const inp = document.getElementById(`rq-${it.id}`);
        const qty = Math.floor(Number(inp.value));
        if (!qty || qty <= 0) {
          if ((it.receivedQty || 0) > 0 || it.supervisorConfirmed) {
            toast('تم الاستلام مسبقاً — أدخل كمية جديدة إذا وصلت دفعة إضافية', 'success');
          } else {
            toast('حدد الكمية الواصلة للقسم أولاً', 'warning');
          }
          return inp.focus();
        }
        if (qty > it.remainingQty) { toast(`الكمية أكبر من المتبقي في المخزون (${it.remainingQty})`, 'error'); return; }

        it.remainingQty -= qty;
        it.receivedQty = (it.receivedQty || 0) + qty;
        it.supervisorConfirmed = true;
        state.receipts.unshift({
          id: uid('rc'), itemId: it.id, itemNo: it.itemNo, itemName: it.name, itemPhoto: it.photo || '',
          supplierName: it.supplierName, invoiceNo: it.invoiceNo, qty,
          remainingAfter: it.remainingQty, byName: currentUser.name, createdAt: new Date().toISOString(),
        });
        queueOp(`استلام ${qty} من ${it.name}`);
        await persistState();
        toast(`تم الاستلام (${qty}) من «${it.name}» وخصمها مباشرة — المتبقي: ${it.remainingQty}`, 'success');
        renderReceiveItems(el);
      };
    });
    bindZoom(el);
  }

  function renderAddReturn(el) {
    let returnPhoto = '';
    el.innerHTML = `
      <div class="panel">
        <div class="panel-header"><h3 class="panel-title">إضافة أصناف مردودة</h3></div>
        <div class="panel-body">
          <form id="return-form" class="form-grid-2">
            <div class="input-group form-full">
              <label for="ret-item">اختر الصنف *</label>
              <select id="ret-item" class="form-control" required>
                ${state.items.map((it) => `<option value="${it.id}">#${esc(it.itemNo)} ${esc(it.name)} — ${esc(it.supplierName)} (المتبقي: ${it.remainingQty})</option>`).join('')}
              </select>
            </div>
            <div class="input-group">
              <label for="ret-qty">الكمية المردودة *</label>
              <input id="ret-qty" type="number" min="1" step="1" class="form-control tabular" placeholder="أدخل كمية المرتجع" required />
            </div>
            <div class="input-group">
              <label for="ret-reason">أسباب المرتجع *</label>
              <select id="ret-reason" class="form-control">
                ${RETURN_REASONS.map((r) => `<option value="${esc(r)}">${esc(r)}</option>`).join('')}
              </select>
            </div>
            <div class="input-group form-full">
              <label for="ret-details">تفاصيل إضافية عن سبب المرتجع (اختياري)</label>
              <input id="ret-details" class="form-control" placeholder="اكتب توضيحاً أو ملاحظة حول المرتجع" />
            </div>
            <div class="input-group form-full">
              <label>صورة الصنف المردود (اختياري)</label>
              <div class="photo-upload-box">
                <img id="ret-photo-prev" class="photo-upload-preview hidden" />
                <label class="file-btn">التقاط بالكاميرا<input type="file" accept="image/*" capture="environment" id="ret-cam" /></label>
                <label class="file-btn">اختيار من المعرض<input type="file" accept="image/*" id="ret-file" /></label>
              </div>
            </div>
            <div class="input-group form-full">
              <label style="display:flex;align-items:center;gap:8px;cursor:pointer">
                <input type="checkbox" id="ret-deduct" checked style="width:18px;height:18px;accent-color:var(--brand-red)" />
                <span>خصم كمية المرتجع من المخزون المتبقي مباشرة</span>
              </label>
            </div>
            <div class="form-full">
              <button type="submit" class="btn btn-primary btn-lg" style="width:100%">حفظ الصنف المردود في تقرير المردودات</button>
            </div>
          </form>
        </div>
      </div>

      ${state.returns.length ? `
        <div class="panel">
          <div class="panel-header"><h3 class="panel-title">آخر المردودات المسجلة (${state.returns.length})</h3></div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>الصنف</th><th>المورد</th><th>الكمية المردودة</th><th>أسباب المرتجع</th><th>التاريخ</th></tr></thead>
              <tbody>
                ${state.returns.slice(0, 5).map((r) => `
                  <tr>
                    <td><strong>${esc(r.itemName)}</strong></td>
                    <td>${esc(r.supplierName)}</td>
                    <td class="tabular"><span class="badge badge-orange">${fmtNum(r.qty)}</span></td>
                    <td>${esc(r.reason)}${r.details ? ` — <span class="muted">${esc(r.details)}</span>` : ''}</td>
                    <td style="font-size:12px">${fmtDT(r.createdAt)}</td>
                  </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>` : ''}
    `;

    const onFile = async (e) => {
      const f = e.target.files?.[0]; if (!f) return;
      returnPhoto = await compressImg(f, 540, 0.76);
      const pv = el.querySelector('#ret-photo-prev'); pv.src = returnPhoto; pv.classList.remove('hidden');
    };
    el.querySelector('#ret-cam').onchange = onFile;
    el.querySelector('#ret-file').onchange = onFile;

    el.querySelector('#return-form').onsubmit = async (e) => {
      e.preventDefault();
      const it = state.items.find((x) => x.id === el.querySelector('#ret-item').value);
      if (!it) return toast('اختر الصنف أولاً', 'warning');
      const qty = Math.floor(Number(el.querySelector('#ret-qty').value));
      if (!qty || qty <= 0) return toast('أدخل كمية صحيحة للمرتجع', 'warning');
      const deduct = el.querySelector('#ret-deduct').checked;
      if (deduct && qty > it.remainingQty) {
        return toast(`الكمية المردودة أكبر من المتبقي في المخزون (${it.remainingQty})`, 'error');
      }
      if (deduct) it.remainingQty -= qty;
      it.returnedQty = (it.returnedQty || 0) + qty;
      const reason = el.querySelector('#ret-reason').value;
      const details = el.querySelector('#ret-details').value.trim();
      state.returns.unshift({
        id: uid('rt'), itemId: it.id, itemNo: it.itemNo, itemName: it.name,
        itemPhoto: returnPhoto || it.photo || '', supplierName: it.supplierName,
        invoiceNo: it.invoiceNo, qty, reason, details, deductedFromStock: deduct,
        byName: currentUser.name, createdAt: new Date().toISOString(),
      });
      queueOp(`مرتجع ${qty} من ${it.name} (${reason})`);
      await persistState();
      toast('تم تسجيل الصنف المردود وتحديث التقرير بنجاح', 'success');
      renderAddReturn(el);
    };
  }

  /* ---------- TOP OPTION 2: إضافة مستخدمين (الاسم / الصفة / رقم المستخدم / رمز السر) ---------- */
  function renderUsers(mc) {
    if (!hasPerm('manage_users')) { mc.innerHTML = `<div class="empty-state">ليس لديك صلاحية إدارة المستخدمين.</div>`; return; }

    mc.innerHTML = `
      <div class="panel">
        <div class="panel-header"><h3 class="panel-title">إضافة مستخدم جديد</h3></div>
        <div class="panel-body">
          <form id="add-user-form" class="form-grid-4">
            <div class="input-group">
              <label for="u-name">الاسم *</label>
              <input id="u-name" class="form-control" placeholder="الاسم الكامل" required />
            </div>
            <div class="input-group">
              <label for="u-role">الصفة *</label>
              <select id="u-role" class="form-control">
                ${state.roles.map((r) => `<option value="${r.id}">${esc(r.name)}</option>`).join('')}
              </select>
            </div>
            <div class="input-group">
              <label for="u-no">رقم المستخدم *</label>
              <input id="u-no" class="form-control tabular" placeholder="مثال: 104" required />
            </div>
            <div class="input-group">
              <label for="u-pin">رمز السر *</label>
              <input id="u-pin" class="form-control tabular" placeholder="مثال: 1234" required />
            </div>
            <div class="form-full">
              <button type="submit" class="btn btn-primary">+ حفظ وإضافة المستخدم</button>
            </div>
          </form>
        </div>
      </div>

      <div class="panel">
        <div class="panel-header"><h3 class="panel-title">قائمة المستخدمين (${state.users.length})</h3></div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>الاسم</th><th>الصفة</th><th>رقم المستخدم</th><th>رمز السر</th><th>صورة الفاتورة</th><th>إجراءات</th></tr></thead>
            <tbody>
              ${state.users.map((u) => {
                const role = getRole(u.roleId);
                const seesPhoto = role.permissions.includes('invoice_photo');
                return `
                  <tr>
                    <td><strong>${esc(u.name)}</strong></td>
                    <td><span class="badge badge-red">${esc(role.name)}</span></td>
                    <td class="tabular"><strong>${esc(u.userNo)}</strong></td>
                    <td class="tabular"><code>${esc(u.pin)}</code></td>
                    <td>${seesPhoto ? '<span class="badge badge-success">مسموح</span>' : '<span class="badge badge-orange">مخفية</span>'}</td>
                    <td>
                      <div style="display:flex;gap:6px">
                        <button type="button" class="btn btn-outline btn-xs" data-edit-u="${u.id}">تعديل</button>
                        ${u.id !== currentUser.id ? `<button type="button" class="btn btn-danger-outline btn-xs" data-del-u="${u.id}">حذف</button>` : ''}
                      </div>
                    </td>
                  </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    mc.querySelector('#add-user-form').onsubmit = async (e) => {
      e.preventDefault();
      const name = mc.querySelector('#u-name').value.trim();
      const roleId = mc.querySelector('#u-role').value;
      const userNo = mc.querySelector('#u-no').value.trim();
      const pin = mc.querySelector('#u-pin').value.trim();
      if (!name || !userNo || !pin) return toast('أكمل جميع الحقول المطلوبة', 'warning');
      if (state.users.some((x) => x.userNo === userNo)) return toast('رقم المستخدم مسجل بالفعل', 'error');

      state.users.push({ id: uid('u'), name, roleId, userNo, pin, active: true });
      queueOp(`إضافة مستخدم: ${name} (${userNo})`);
      await persistState();
      toast('تمت إضافة المستخدم بنجاح', 'success');
      renderUsers(mc);
    };

    mc.querySelectorAll('[data-del-u]').forEach((b) => {
      b.onclick = async () => {
        state.users = state.users.filter((x) => x.id !== b.dataset.delU);
        await persistState();
        renderUsers(mc);
        toast('تم حذف المستخدم', 'success');
      };
    });

    mc.querySelectorAll('[data-edit-u]').forEach((b) => {
      b.onclick = () => {
        const u = state.users.find((x) => x.id === b.dataset.editU);
        if (!u) return;
        const root = document.getElementById('modal-root');
        root.innerHTML = `<div class="modal-backdrop"><div class="modal"><div class="modal-header"><h3>تعديل المستخدم</h3><button class="btn btn-outline btn-xs" id="mu-x">✕</button></div><div class="modal-body">
          <div class="input-group"><label>الاسم</label><input id="mu-name" class="form-control" value="${esc(u.name)}"/></div>
          <div class="input-group"><label>الصفة</label><select id="mu-role" class="form-control">${state.roles.map((r) => `<option value="${r.id}" ${r.id === u.roleId ? 'selected' : ''}>${esc(r.name)}</option>`).join('')}</select></div>
          <div class="input-group"><label>رقم المستخدم</label><input id="mu-no" class="form-control tabular" value="${esc(u.userNo)}"/></div>
          <div class="input-group"><label>رمز السر</label><input id="mu-pin" class="form-control tabular" value="${esc(u.pin)}"/></div>
        </div><div class="modal-footer"><button class="btn btn-primary" id="mu-save">حفظ التعديلات</button></div></div></div>`;
        root.querySelector('#mu-x').onclick = () => { root.innerHTML = ''; };
        root.querySelector('#mu-save').onclick = async () => {
          u.name = root.querySelector('#mu-name').value.trim() || u.name;
          u.roleId = root.querySelector('#mu-role').value;
          u.userNo = root.querySelector('#mu-no').value.trim() || u.userNo;
          u.pin = root.querySelector('#mu-pin').value.trim() || u.pin;
          await persistState();
          root.innerHTML = '';
          toast('تم تحديث بيانات المستخدم', 'success');
          renderUsers(mc);
        };
      };
    });
  }

  /* ---------- TOP OPTION 3: الصلاحيات (Exact Requested Checkboxes + Custom Roles) ---------- */
  function renderPermissions(mc) {
    if (!hasPerm('manage_users')) { mc.innerHTML = `<div class="empty-state">ليس لديك صلاحية إدارة الصلاحيات.</div>`; return; }
    if (!state.roles.some((r) => r.id === selectedRoleId)) selectedRoleId = state.roles[0].id;
    const role = getRole(selectedRoleId);

    mc.innerHTML = `
      <div class="panel">
        <div class="panel-header">
          <h3 class="panel-title">الصلاحيات حسب الصفة / الوظيفة</h3>
          <button type="button" class="btn btn-orange btn-sm" id="add-new-role-btn">+ إضافة صفة جديدة</button>
        </div>
        <div class="panel-body">
          <div class="sub-tabs" style="margin-bottom:14px">
            ${state.roles.map((r) => `<button type="button" class="sub-tab-btn ${r.id === selectedRoleId ? 'active' : ''}" data-pick-role="${r.id}">${esc(r.name)}</button>`).join('')}
          </div>

          <div class="notice-box">
            عدّل صلاحيات <strong>${esc(role.name)}</strong> مباشرة — عند إلغاء تفعيل <strong>«صورة فاتورة»</strong> تختفي صورة الفاتورة تماماً من الشاشات ومن ملفات PDF.
          </div>

          <div class="perm-grid">
            ${PERMISSIONS.map((p) => {
              const checked = role.permissions.includes(p.key);
              return `
                <label class="perm-card ${checked ? 'checked' : ''} ${p.sensitive ? 'sensitive' : ''}">
                  <span>${esc(p.label)}</span>
                  <input type="checkbox" data-toggle-perm="${p.key}" ${checked ? 'checked' : ''} />
                </label>`;
            }).join('')}
          </div>

          <div style="margin-top:16px;display:flex;justify-content:space-between;flex-wrap:wrap;gap:10px">
            ${role.id !== 'r_admin' ? `<button type="button" class="btn btn-danger-outline btn-sm" id="del-role-btn">حذف الصفة</button>` : '<span></span>'}
            <button type="button" class="btn btn-primary" id="save-role-perms-btn">حفظ صلاحيات ${esc(role.name)}</button>
          </div>
        </div>
      </div>

      <div class="panel">
        <div class="panel-header"><h3 class="panel-title">العمل بدون إنترنت والنسخ الاحتياطي</h3></div>
        <div class="panel-body" style="display:flex;flex-wrap:wrap;gap:10px;align-items:center">
          <button type="button" class="btn btn-outline btn-sm" id="sim-off-btn">${simOffline ? 'العودة للاتصال بالشبكة' : 'تجربة وضع بدون إنترنت'}</button>
          <button type="button" class="btn btn-primary btn-sm" id="sync-go-btn">مزامنة الآن (${state.syncQueue.length} معلّق)</button>
          <button type="button" class="btn btn-outline btn-sm" id="backup-export-btn">تنزيل نسخة احتياطية (JSON)</button>
          <label class="file-btn">استعادة نسخة<input type="file" accept="application/json" id="backup-import-inp" /></label>
        </div>
      </div>
    `;

    mc.querySelectorAll('[data-pick-role]').forEach((b) => {
      b.onclick = () => { selectedRoleId = b.dataset.pickRole; renderPermissions(mc); };
    });

    mc.querySelectorAll('[data-toggle-perm]').forEach((chk) => {
      chk.onchange = () => chk.closest('.perm-card').classList.toggle('checked', chk.checked);
    });

    mc.querySelector('#save-role-perms-btn').onclick = async () => {
      const checked = [...mc.querySelectorAll('[data-toggle-perm]:checked')].map((c) => c.dataset.togglePerm);
      role.permissions = checked;
      queueOp(`تحديث صلاحيات: ${role.name}`);
      await persistState();
      renderTopNav();
      toast(`تم حفظ صلاحيات «${role.name}» بنجاح`, 'success');
      renderPermissions(mc);
    };

    mc.querySelector('#add-new-role-btn').onclick = () => {
      const root = document.getElementById('modal-root');
      root.innerHTML = `<div class="modal-backdrop"><div class="modal"><div class="modal-header"><h3>إضافة صفة / وظيفة جديدة</h3><button class="btn btn-outline btn-xs" id="nr-x">✕</button></div><div class="modal-body">
        <div class="input-group"><label>اسم الصفة *</label><input id="nr-name" class="form-control" placeholder="مثال: مشرف عام / مراجع / محاسب"/></div>
      </div><div class="modal-footer"><button class="btn btn-primary" id="nr-save">إضافة الصفة</button></div></div></div>`;
      root.querySelector('#nr-x').onclick = () => { root.innerHTML = ''; };
      root.querySelector('#nr-save').onclick = async () => {
        const name = root.querySelector('#nr-name').value.trim();
        if (!name) return toast('أدخل اسم الصفة', 'warning');
        const id = uid('r');
        state.roles.push({ id, name, permissions: ['report_stock'] });
        selectedRoleId = id;
        await persistState();
        root.innerHTML = '';
        toast(`تمت إضافة الصفة «${name}»`, 'success');
        renderPermissions(mc);
      };
    };

    const delR = mc.querySelector('#del-role-btn');
    if (delR) delR.onclick = async () => {
      if (state.users.some((u) => u.roleId === role.id)) return toast('لا يمكن حذف صفة مرتبطة بمستخدمين', 'error');
      state.roles = state.roles.filter((r) => r.id !== role.id);
      selectedRoleId = state.roles[0].id;
      await persistState();
      toast('تم حذف الصفة', 'success');
      renderPermissions(mc);
    };

    mc.querySelector('#sim-off-btn').onclick = () => {
      simOffline = !simOffline;
      updateNetUI();
      if (!simOffline && state.syncQueue.length) {
        toast(`عاد الاتصال — تمت مزامنة ${state.syncQueue.length} عملية`, 'success');
        state.syncQueue = []; persistState();
      }
      renderPermissions(mc);
    };
    mc.querySelector('#sync-go-btn').onclick = async () => {
      if (!isOnline()) return toast('غير متصل بالإنترنت حالياً — العمليات محفوظة محلياً', 'warning');
      const n = state.syncQueue.length; state.syncQueue = []; await persistState(); updateNetUI();
      toast(`تمت مزامنة ${n} عملية`, 'success'); renderPermissions(mc);
    };
    mc.querySelector('#backup-export-btn').onclick = () => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(state)], { type: 'application/json' }));
      a.download = `fursa-backup-${todayISO()}.json`; a.click();
      toast('تم تنزيل النسخة الاحتياطية', 'success');
    };
    mc.querySelector('#backup-import-inp').onchange = async (e) => {
      const f = e.target.files?.[0]; if (!f) return;
      try {
        const parsed = JSON.parse(await f.text());
        if (!parsed.roles || !parsed.users || !parsed.items) throw new Error('ملف غير صالح');
        state = parsed; await persistState(); toast('تمت استعادة البيانات', 'success'); renderPermissions(mc);
      } catch (err) { toast(err.message, 'error'); }
    };
  }

  /* ---------- TOP OPTION 4: التقارير (5 Sub-Tabs) ---------- */
  function renderReports(mc) {
    const canStock = hasPerm('report_stock') || hasPerm('add_invoice');
    const canRecRep = hasPerm('report_receipts');
    const canInvRep = hasPerm('report_stock') || hasPerm('invoice_photo') || hasPerm('add_invoice');
    const canRetRep = hasPerm('add_return') || hasPerm('report_stock') || hasPerm('report_receipts');
    const canEntryRep = hasPerm('data_entry') || hasPerm('report_stock');

    mc.innerHTML = `
      <div class="sub-tabs">
        ${canStock ? `<button type="button" class="sub-tab-btn ${reportTab === 'stock' ? 'active' : ''}" data-rep="stock">1- تقرير المخزون</button>` : ''}
        ${canRecRep ? `<button type="button" class="sub-tab-btn ${reportTab === 'rec_status' ? 'active' : ''}" data-rep="rec_status">2- الأصناف المستلمة وغير المستلمة</button>` : ''}
        ${canInvRep ? `<button type="button" class="sub-tab-btn ${reportTab === 'invoices' ? 'active' : ''}" data-rep="invoices">3- الفواتير مع صور الأصناف PDF</button>` : ''}
        ${canRetRep ? `<button type="button" class="sub-tab-btn ${reportTab === 'returns' ? 'active' : ''}" data-rep="returns">4- تقرير المردودات</button>` : ''}
        ${canEntryRep ? `<button type="button" class="sub-tab-btn ${reportTab === 'entry_status' ? 'active' : ''}" data-rep="entry_status">5- الفواتير المشتغلة وغير المشتغلة</button>` : ''}
      </div>
      <div id="rep-body"></div>
    `;
    mc.querySelectorAll('[data-rep]').forEach((b) => {
      b.onclick = () => { reportTab = b.dataset.rep; renderReports(mc); };
    });

    const rb = mc.querySelector('#rep-body');
    if (reportTab === 'stock') renderReportStock(rb);
    else if (reportTab === 'rec_status') renderReportRecStatus(rb);
    else if (reportTab === 'invoices') renderReportInvoices(rb);
    else if (reportTab === 'entry_status') renderReportEntryStatus(rb);
    else renderReportReturns(rb);
  }

  function renderReportStock(el) {
    let list = state.items;
    if (stockSearch.trim()) {
      const q = stockSearch.trim().toLowerCase();
      list = list.filter((i) => i.name.toLowerCase().includes(q) || i.supplierName.toLowerCase().includes(q) || String(i.itemNo).includes(q));
    }
    const canCost = hasPerm('view_cost');
    const totalStockValue = list.reduce((s, i) => s + ((invCostVal(i) || 0) * Number(i.remainingQty || 0)), 0);
    el.innerHTML = `
      <div class="toolbar">
        <input id="rs-q" type="search" class="form-control search-input" placeholder="ابحث بالصنف أو اسم المورد..." value="${esc(stockSearch)}" />
        <button type="button" class="btn btn-outline btn-sm" id="rs-csv">تصدير Excel CSV</button>
        <button type="button" class="btn btn-primary btn-sm" id="rs-pdf">طباعة PDF مع الصور</button>
      </div>
      <div class="panel">
        <div class="panel-header">
          <h3 class="panel-title">تقرير المخزون (${list.length} صنف)</h3>
          <div style="display:flex;flex-wrap:wrap;gap:8px">
            ${canCost && totalStockValue > 0 ? `<span class="badge badge-orange tabular">قيمة المتبقي: ${fmtCost(totalStockValue)}</span>` : ''}
            <span class="badge badge-red tabular">المتبقي بالمخازن: ${fmtNum(list.reduce((s, i) => s + i.remainingQty, 0))}</span>
          </div>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>الصنف</th><th>اسم المورد</th><th>الواصل</th><th>المستلم</th><th>المردود</th><th>المتبقي بالمخزون</th>${canCost ? '<th>التكلفة</th><th>قيمة المتبقي</th>' : ''}<th>صورة الصنف</th></tr></thead>
            <tbody>
              ${list.map((it) => {
                const c = invCostVal(it);
                const val = c !== null ? c * Number(it.remainingQty || 0) : null;
                return `
                <tr>
                  <td><span class="badge badge-neutral">#${esc(it.itemNo)}</span> <strong>${esc(it.name)}</strong><div class="muted" style="font-size:11px">${esc(it.invoiceNo)}</div></td>
                  <td>${esc(it.supplierName)}</td>
                  <td class="tabular">${fmtNum(it.initialQty)}</td>
                  <td class="tabular">${fmtNum(it.receivedQty || 0)}</td>
                  <td class="tabular">${fmtNum(it.returnedQty || 0)}</td>
                  <td class="tabular"><strong style="color:var(--brand-red-dark);font-size:15px">${fmtNum(it.remainingQty)}</strong></td>
                  ${canCost ? `<td class="tabular">${fmtCost(c)}</td><td class="tabular"><strong>${fmtCost(val)}</strong></td>` : ''}
                  <td>${it.photo ? `<img src="${esc(it.photo)}" class="item-thumb-sm" data-zoom="${esc(it.photo)}" data-cap="${esc(it.name)}" />` : `<div class="item-thumb-ph">بدون</div>`}</td>
                </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>`;
    el.querySelector('#rs-q').oninput = (e) => { stockSearch = e.target.value; renderReportStock(el); };
    el.querySelector('#rs-pdf').onclick = () => printStockPDF(list);
    el.querySelector('#rs-csv').onclick = () => {
      const headers = ['رقم الصنف', 'اسم الصنف', 'اسم المورد', 'الفاتورة', 'الواصل', 'المستلم', 'المردود', 'المتبقي'];
      if (canCost) headers.push('التكلفة', 'قيمة المتبقي');
      const rows = [headers];
      list.forEach((i) => {
        const row = [i.itemNo, i.name, i.supplierName, i.invoiceNo, i.initialQty, i.receivedQty || 0, i.returnedQty || 0, i.remainingQty];
        if (canCost) {
          const c = invCostVal(i);
          row.push(c ?? '', c !== null ? c * Number(i.remainingQty || 0) : '');
        }
        rows.push(row);
      });
      const csv = '\uFEFF' + rows.map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
      a.download = `fursa-stock-${todayISO()}.csv`; a.click(); toast('تم تصدير Excel CSV', 'success');
    };
    bindZoom(el);
  }

  function renderReportRecStatus(el) {
    const isItemRec = (i) => (i.receivedQty || 0) > 0 || Boolean(i.supervisorConfirmed);
    let list = state.items;
    if (recStatusFilter === 'RECEIVED') list = list.filter(isItemRec);
    if (recStatusFilter === 'UNRECEIVED') list = list.filter((i) => !isItemRec(i));

    const recItemsCount = state.items.filter(isItemRec).length;
    const unrecItemsCount = state.items.length - recItemsCount;

    el.innerHTML = `
      <div class="toolbar">
        <div class="sub-tabs" style="margin:0">
          <button type="button" class="sub-tab-btn ${recStatusFilter === 'ALL' ? 'active' : ''}" data-sf="ALL">الكل (${state.items.length})</button>
          <button type="button" class="sub-tab-btn ${recStatusFilter === 'RECEIVED' ? 'active' : ''}" data-sf="RECEIVED">الأصناف المستلمة (${recItemsCount})</button>
          <button type="button" class="sub-tab-btn ${recStatusFilter === 'UNRECEIVED' ? 'active' : ''}" data-sf="UNRECEIVED">الأصناف غير المستلمة (${unrecItemsCount})</button>
        </div>
        <button type="button" class="btn btn-primary btn-sm" id="rs-rec-pdf">طباعة PDF</button>
      </div>

      <div class="panel">
        <div class="panel-header"><h3 class="panel-title">تقرير الأصناف المستلمة وغير المستلمة</h3></div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>الصنف</th><th>صورة الصنف</th><th>اسم المورد</th><th>الواصل للمخازن</th><th>المستلم</th><th>المتبقي بالمخزن</th><th>الحالة</th></tr></thead>
            <tbody>
              ${list.length === 0 ? `<tr><td colspan="7" class="empty-state">لا توجد أصناف في هذا البند.</td></tr>` : list.map((it) => {
                const st = isItemRec(it)
                  ? '<span class="badge badge-success">مستلمة</span>'
                  : '<span class="badge badge-red">غير مستلمة</span>';
                return `
                  <tr>
                    <td><span class="badge badge-neutral">#${esc(it.itemNo)}</span> <strong>${esc(it.name)}</strong></td>
                    <td>${it.photo ? `<img src="${esc(it.photo)}" class="item-thumb-sm" data-zoom="${esc(it.photo)}" data-cap="${esc(it.name)}" />` : '—'}</td>
                    <td>${esc(it.supplierName)}</td>
                    <td class="tabular">${fmtNum(it.initialQty)}</td>
                    <td class="tabular"><strong style="color:var(--success)">${fmtNum(it.receivedQty || 0)}</strong></td>
                    <td class="tabular"><strong style="color:var(--brand-red-dark)">${fmtNum(it.remainingQty)}</strong></td>
                    <td>${st}</td>
                  </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>

      ${state.receipts.length ? `
        <div class="panel">
          <div class="panel-header"><h3 class="panel-title">سجل عمليات الاستلام (${state.receipts.length})</h3></div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>الصنف</th><th>المورد</th><th>الكمية المستلمة</th><th>المستلم بواسطة</th><th>التاريخ والوقت</th></tr></thead>
              <tbody>
                ${state.receipts.map((r) => `
                  <tr>
                    <td><strong>${esc(r.itemName)}</strong></td>
                    <td>${esc(r.supplierName)}</td>
                    <td class="tabular"><span class="badge badge-success">-${fmtNum(r.qty)}</span></td>
                    <td>${esc(r.byName)}</td>
                    <td style="font-size:12px">${fmtDT(r.createdAt)}</td>
                  </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>` : ''}
    `;

    el.querySelectorAll('[data-sf]').forEach((b) => {
      b.onclick = () => { recStatusFilter = b.dataset.sf; renderReportRecStatus(el); };
    });
    el.querySelector('#rs-rec-pdf').onclick = () => printRecStatusPDF(list);
    bindZoom(el);
  }

  function renderReportInvoices(el) {
    renderInvoiceFoldersBrowser(el, {
      title: 'مجلدات الفواتير',
      showBackHome: false,
      stateObj: reportFoldersState,
      rerender: () => renderReportInvoices(el),
    });
  }

  function renderReportReturns(el) {
    el.innerHTML = `
      <div class="panel">
        <div class="panel-header">
          <h3 class="panel-title">تقرير المردودات وأسباب المرتجع (${state.returns.length})</h3>
          <button type="button" class="btn btn-primary btn-sm" id="ret-pdf-btn">طباعة PDF مع الصور</button>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>الصنف</th><th>صورة الصنف</th><th>اسم المورد</th><th>الكمية المردودة</th><th>أسباب المرتجع</th><th>بواسطة / التاريخ</th></tr></thead>
            <tbody>
              ${state.returns.length === 0 ? `<tr><td colspan="6" class="empty-state">لا توجد أصناف مردودة مسجلة</td></tr>` : state.returns.map((r) => `
                <tr>
                  <td><span class="badge badge-neutral">#${esc(r.itemNo)}</span> <strong>${esc(r.itemName)}</strong></td>
                  <td>${r.itemPhoto ? `<img src="${esc(r.itemPhoto)}" class="item-thumb-sm" data-zoom="${esc(r.itemPhoto)}" data-cap="${esc(r.itemName)}" />` : '—'}</td>
                  <td>${esc(r.supplierName)}</td>
                  <td class="tabular"><span class="badge badge-orange">${fmtNum(r.qty)}</span></td>
                  <td><strong>${esc(r.reason)}</strong>${r.details ? `<div class="muted" style="font-size:11.5px">${esc(r.details)}</div>` : ''}</td>
                  <td style="font-size:12px">${esc(r.byName)}<div class="muted">${fmtDT(r.createdAt)}</div></td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
    el.querySelector('#ret-pdf-btn').onclick = () => printReturnsPDF();
    bindZoom(el);
  }

  function renderReportEntryStatus(el) {
    const received = sortInvoicesNewestFirst(state.invoices.filter((i) => invStatus(i) === 'received'));
    const doneCount = received.filter((i) => invEntryStatus(i) === 'done').length;
    const pendingCount = received.length - doneCount;

    let list = received;
    if (entryReportFilter === 'DONE') list = received.filter((i) => invEntryStatus(i) === 'done');
    if (entryReportFilter === 'PENDING') list = received.filter((i) => invEntryStatus(i) === 'pending');

    el.innerHTML = `
      <div class="toolbar">
        <div class="sub-tabs" style="margin:0">
          <button type="button" class="sub-tab-btn ${entryReportFilter === 'ALL' ? 'active' : ''}" data-ef="ALL">الكل (${fmtNum(received.length)})</button>
          <button type="button" class="sub-tab-btn ${entryReportFilter === 'DONE' ? 'active' : ''}" data-ef="DONE">الفواتير المشتغلة (${fmtNum(doneCount)})</button>
          <button type="button" class="sub-tab-btn ${entryReportFilter === 'PENDING' ? 'active' : ''}" data-ef="PENDING">الفواتير غير المشتغلة (${fmtNum(pendingCount)})</button>
        </div>
        <button type="button" class="btn btn-primary btn-sm" id="es-pdf-btn">طباعة PDF</button>
      </div>

      <div class="panel">
        <div class="panel-header"><h3 class="panel-title">تقرير الفواتير المشتغلة وغير المشتغلة (${fmtNum(list.length)})</h3></div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>رقم الفاتورة</th><th>اسم المورد</th><th>التاريخ</th><th>الكراتين</th><th>الأصناف</th><th>الحالة</th><th>الموظف / الوقت</th><th>عرض</th></tr></thead>
            <tbody>
              ${list.length === 0 ? `<tr><td colspan="8" class="empty-state">لا توجد فواتير في هذا البند.</td></tr>` : list.map((inv) => {
                const isDone = invEntryStatus(inv) === 'done';
                const itemsCount = state.items.filter((x) => x.invoiceId === inv.id).length;
                return `
                  <tr>
                    <td class="tabular"><strong>${esc(inv.invoiceNo)}</strong></td>
                    <td>${esc(inv.supplierName)}</td>
                    <td class="tabular">${esc(inv.date)}</td>
                    <td class="tabular">${fmtNum(inv.cartons || 0)}</td>
                    <td class="tabular">${fmtNum(itemsCount)}</td>
                    <td>${isDone ? '<span class="badge badge-success">✓ مشتغلة</span>' : '<span class="badge badge-warning">غير مشتغلة</span>'}</td>
                    <td style="font-size:12px">${isDone && inv.entryDoneByName ? `${esc(inv.entryDoneByName)}${inv.entryDoneAt ? `<div class="muted">${fmtDT(inv.entryDoneAt)}</div>` : ''}` : '—'}</td>
                    <td><button type="button" class="btn btn-outline btn-xs" data-es-open="${inv.id}">فتح</button></td>
                  </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    el.querySelectorAll('[data-ef]').forEach((b) => {
      b.onclick = () => { entryReportFilter = b.dataset.ef; renderReportEntryStatus(el); };
    });
    el.querySelectorAll('[data-es-open]').forEach((b) => {
      b.onclick = () => {
        reportFoldersState.statusTab = 'received';
        reportFoldersState.openedId = b.dataset.esOpen;
        reportTab = 'invoices';
        renderReports(document.getElementById('main-content'));
      };
    });
    el.querySelector('#es-pdf-btn').onclick = () => printEntryStatusPDF(list);
  }

  /* ---------- A4 PDF Print Helpers ---------- */
  const APP_DEFAULT_TITLE = 'مركز فرصة للتخفيضات — نظام إدارة المخازن';
  function sanitizePdfName(s) {
    return String(s || '')
      .replace(/[\\/:*?"<>|]/g, '-')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 80);
  }

  let activePdfTitleRestoreTimer = null;
  function setDocTitleForInvoice(inv) {
    if (!inv) { document.title = APP_DEFAULT_TITLE; return; }
    const name = sanitizePdfName(`${inv.supplierName || ''} - ${inv.invoiceNo || ''}`);
    document.title = name || APP_DEFAULT_TITLE;
  }

  async function printHTML(html, pdfTitle = '') {
    const safeTitle = sanitizePdfName(pdfTitle);
    // Set title immediately so iOS Safari Print Preview & Share Sheet always pick it up
    if (safeTitle) {
      if (activePdfTitleRestoreTimer) { clearTimeout(activePdfTitleRestoreTimer); activePdfTitleRestoreTimer = null; }
      document.title = safeTitle;
    }

    const sh = document.getElementById('print-sheet');
    sh.innerHTML = html;
    const imgs = [...sh.querySelectorAll('img')];
    await Promise.all(imgs.map((i) => i.complete ? Promise.resolve() : new Promise((res) => { i.onload = res; i.onerror = res; })));

    setTimeout(() => {
      window.print();
    }, 150);
  }

  function pdfHead(sub) {
    return `<div class="pdf-header"><div style="display:flex;align-items:center;gap:12px"><img src="assets/logo.png"/><div><h1>مركز فرصة للتخفيضات</h1><div>${esc(sub)}</div></div></div><div style="text-align:left;font-size:11px;color:#444"><div>${fmtDT(new Date().toISOString())}</div><div>طبع بواسطة: ${esc(currentUser?.name || '')}</div></div></div>`;
  }

  function printInvoicePDF(invId) {
    const inv = state.invoices.find((i) => i.id === invId); if (!inv) return;
    const rows = state.items.filter((i) => i.invoiceId === invId);
    const showInvPhoto = hasPerm('invoice_photo') && inv.photo;
    const canCost = hasPerm('view_cost');
    const totalInvCost = rows.reduce((s, it) => s + ((invCostVal(it) || 0) * Number(it.initialQty || 0)), 0);
    const cartonsTxt = inv.cartons ? ` | عدد الكراتين: ${fmtNum(inv.cartons)}` : '';
    const costTxt = (canCost && totalInvCost > 0) ? ` | إجمالي التكلفة: ${fmtCost(totalInvCost)}` : '';
    const pdfName = `${inv.supplierName} - ${inv.invoiceNo}`;
    printHTML(`
      ${pdfHead(`تقرير فاتورة مورد: ${inv.invoiceNo} — ${inv.supplierName} (${inv.date})${cartonsTxt}${costTxt}`)}
      <table class="pdf-tbl">
        <thead><tr><th>رقم الصنف</th><th>اسم الصنف</th><th>اسم المورد</th><th>الكمية الواصلة</th>${canCost ? '<th>التكلفة</th><th>إجمالي التكلفة</th>' : ''}<th>المتبقي</th><th>صورة الصنف</th></tr></thead>
        <tbody>
          ${rows.map((it) => {
            const c = invCostVal(it);
            const sub = c !== null ? c * Number(it.initialQty || 0) : null;
            return `<tr><td>${esc(it.itemNo)}</td><td><strong>${esc(it.name)}</strong></td><td>${esc(inv.supplierName)}</td><td>${fmtNum(it.initialQty)}</td>${canCost ? `<td>${fmtCost(c)}</td><td><strong>${fmtCost(sub)}</strong></td>` : ''}<td><strong>${fmtNum(it.remainingQty)}</strong></td><td>${it.photo ? `<img src="${esc(it.photo)}" class="pdf-img"/>` : '—'}</td></tr>`;
          }).join('')}
        </tbody>
      </table>
      <div class="pdf-footer"><span>أمين المخازن: ______________</span><span>المراجع: ______________</span><span>المدير: ______________</span></div>
      ${showInvPhoto ? `<div class="pdf-p2"><h2 style="color:#cb0203">مرفق: صورة الفاتورة الأصلية (${esc(inv.supplierName)} — ${esc(inv.invoiceNo)})</h2><img src="${esc(inv.photo)}"/></div>` : ''}
    `, pdfName);
  }

  function printStockPDF(list) {
    const canCost = hasPerm('view_cost');
    const totalVal = list.reduce((s, it) => s + ((invCostVal(it) || 0) * Number(it.remainingQty || 0)), 0);
    const valTxt = (canCost && totalVal > 0) ? ` | قيمة المتبقي: ${fmtCost(totalVal)}` : '';
    printHTML(`
      ${pdfHead(`تقرير المخزون والكميات المتبقية مع صور الأصناف${valTxt}`)}
      <table class="pdf-tbl">
        <thead><tr><th>رقم الصنف</th><th>اسم الصنف</th><th>اسم المورد</th><th>الواصل</th><th>المستلم</th><th>المردود</th><th>المتبقي</th>${canCost ? '<th>التكلفة</th><th>قيمة المتبقي</th>' : ''}<th>الصورة</th></tr></thead>
        <tbody>
          ${list.map((it) => {
            const c = invCostVal(it);
            const val = c !== null ? c * Number(it.remainingQty || 0) : null;
            return `<tr><td>${esc(it.itemNo)}</td><td><strong>${esc(it.name)}</strong></td><td>${esc(it.supplierName)}</td><td>${fmtNum(it.initialQty)}</td><td>${fmtNum(it.receivedQty || 0)}</td><td>${fmtNum(it.returnedQty || 0)}</td><td><strong>${fmtNum(it.remainingQty)}</strong></td>${canCost ? `<td>${fmtCost(c)}</td><td><strong>${fmtCost(val)}</strong></td>` : ''}<td>${it.photo ? `<img src="${esc(it.photo)}" class="pdf-img"/>` : '—'}</td></tr>`;
          }).join('')}
        </tbody>
      </table>
    `, `تقرير المخزون - ${todayISO()}`);
  }

  function printRecStatusPDF(list) {
    const isItemRec = (i) => (i.receivedQty || 0) > 0 || Boolean(i.supervisorConfirmed);
    printHTML(`
      ${pdfHead('تقرير الأصناف المستلمة وغير المستلمة')}
      <table class="pdf-tbl">
        <thead><tr><th>الصنف</th><th>المورد</th><th>الواصل للمخازن</th><th>المستلم</th><th>المتبقي بالمخزن</th><th>الحالة</th><th>الصورة</th></tr></thead>
        <tbody>
          ${list.map((it) => `<tr><td><strong>${esc(it.name)}</strong></td><td>${esc(it.supplierName)}</td><td>${fmtNum(it.initialQty)}</td><td>${fmtNum(it.receivedQty || 0)}</td><td><strong>${fmtNum(it.remainingQty)}</strong></td><td><strong>${isItemRec(it) ? 'مستلمة' : 'غير مستلمة'}</strong></td><td>${it.photo ? `<img src="${esc(it.photo)}" class="pdf-img"/>` : '—'}</td></tr>`).join('')}
        </tbody>
      </table>
    `, `الأصناف المستلمة وغير المستلمة - ${todayISO()}`);
  }

  function printReturnsPDF() {
    printHTML(`
      ${pdfHead('تقرير المردودات وأسباب المرتجع')}
      <table class="pdf-tbl">
        <thead><tr><th>الصنف</th><th>المورد</th><th>الكمية</th><th>أسباب المرتجع</th><th>الصورة</th><th>التاريخ</th></tr></thead>
        <tbody>
          ${state.returns.map((r) => `<tr><td><strong>${esc(r.itemName)}</strong></td><td>${esc(r.supplierName)}</td><td>${fmtNum(r.qty)}</td><td>${esc(r.reason)} ${esc(r.details || '')}</td><td>${r.itemPhoto ? `<img src="${esc(r.itemPhoto)}" class="pdf-img"/>` : '—'}</td><td>${fmtDT(r.createdAt)}</td></tr>`).join('')}
        </tbody>
      </table>
    `, `تقرير المردودات - ${todayISO()}`);
  }

  function printEntryStatusPDF(list) {
    printHTML(`
      ${pdfHead('تقرير الفواتير المشتغلة وغير المشتغلة')}
      <table class="pdf-tbl">
        <thead><tr><th>رقم الفاتورة</th><th>اسم المورد</th><th>التاريخ</th><th>الكراتين</th><th>الأصناف</th><th>الحالة</th><th>الموظف / الوقت</th></tr></thead>
        <tbody>
          ${list.map((inv) => {
            const isDone = invEntryStatus(inv) === 'done';
            const itemsCount = state.items.filter((x) => x.invoiceId === inv.id).length;
            return `<tr><td><strong>${esc(inv.invoiceNo)}</strong></td><td>${esc(inv.supplierName)}</td><td>${esc(inv.date)}</td><td>${fmtNum(inv.cartons || 0)}</td><td>${fmtNum(itemsCount)}</td><td><strong>${isDone ? 'مشتغلة' : 'غير مشتغلة'}</strong></td><td>${isDone && inv.entryDoneByName ? `${esc(inv.entryDoneByName)}${inv.entryDoneAt ? ` - ${fmtDT(inv.entryDoneAt)}` : ''}` : '—'}</td></tr>`;
          }).join('')}
        </tbody>
      </table>
    `, `الفواتير المشتغلة وغير المشتغلة - ${todayISO()}`);
  }

  /* ---------- Auth & Bootstrap ---------- */
  function showApp() {
    document.getElementById('login-screen').classList.add('hidden');
    document.getElementById('app-shell').classList.remove('hidden');
    const role = getRole(currentUser.roleId);
    document.getElementById('header-user-info').textContent = `${currentUser.name} — ${role.name} (${currentUser.userNo})`;
    // Smart landing view based on user permissions (hides فواتير المخازن if not allowed)
    activeView = getDefaultLandingView();
    renderTopNav();
    renderMain();
    updateNetUI();
  }

  async function init() {
    state = (await loadState()) || createSeedState();
    // Allow one-tap staff onboarding via ?sync=https://...
    try {
      const sp = new URLSearchParams(location.search);
      const syncParam = (sp.get('sync') || '').trim();
      if (syncParam && /^https?:\/\//i.test(syncParam)) {
        state.syncUrl = syncParam;
        sp.delete('sync');
        const nextUrl = location.pathname + (sp.toString() ? `?${sp}` : '') + location.hash;
        history.replaceState(null, '', nextUrl);
      }
    } catch {}
    await persistState();
    resetDraftInv();

    // Auto-pull latest shared data from Supabase (or custom syncUrl) when online
    if (isOnline() && getActiveSyncMode() !== 'none') {
      if (state.syncQueue.length > 0) {
        pushSyncToServer(true).then(() => { if (currentUser && !isEditingForm()) { renderTopNav(); renderMain(); } });
      } else {
        pullSyncFromServer(false);
      }
    }

    // Keep phones automatically in sync when app returns to foreground or every 25 seconds
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && isOnline() && getActiveSyncMode() !== 'none') {
        if (state.syncQueue.length > 0) pushSyncToServer(true);
        else pullSyncFromServer(false);
      }
    });
    setInterval(() => {
      if (document.visibilityState === 'visible' && isOnline() && getActiveSyncMode() !== 'none' && !syncInFlight) {
        if (state.syncQueue.length > 0) pushSyncToServer(true);
        else pullSyncFromServer(false);
      }
    }, 25000);

    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      let swReloading = false;
      const hadController = Boolean(navigator.serviceWorker.controller);
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (!hadController || swReloading) return;
        swReloading = true;
        location.reload();
      });
      navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then((reg) => {
        reg.update().catch(() => {});
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible' && navigator.onLine) reg.update().catch(() => {});
        });
      }).catch(() => {});
    }
    window.addEventListener('online', async () => {
      updateNetUI();
      if (getActiveSyncMode() !== 'none') {
        if (state.syncQueue.length > 0) {
          const ok = await pushSyncToServer(false);
          if (ok && currentUser && !isEditingForm()) { renderTopNav(); renderMain(); }
        } else {
          await pullSyncFromServer(false);
        }
      }
    });
    window.addEventListener('offline', updateNetUI);

    const pinInp = document.getElementById('login-pin');
    document.getElementById('toggle-pw-btn').onclick = () => { pinInp.type = pinInp.type === 'password' ? 'text' : 'password'; };

    document.getElementById('login-form').onsubmit = async (e) => {
      e.preventDefault();
      const rawNo = document.getElementById('login-userno').value.trim();
      const rawPin = pinInp.value.trim();
      const noKey = normUserKey(rawNo);
      const pinKey = normDigits(rawPin);
      const findUser = () => state.users.find((x) =>
        x.active !== false &&
        (x.userNo === rawNo || normUserKey(x.userNo) === noKey) &&
        (x.pin === rawPin || normDigits(x.pin) === pinKey)
      );
      let u = findUser();
      if (!u && isOnline() && getActiveSyncMode() !== 'none') {
        const btn = document.getElementById('login-submit-btn');
        const oldTxt = btn ? btn.textContent : '';
        if (btn) { btn.disabled = true; btn.textContent = 'جارٍ التحقق...'; }
        await pullSyncFromServer(false);
        if (btn) { btn.disabled = false; btn.textContent = oldTxt; }
        u = findUser();
      }
      const err = document.getElementById('login-error');
      if (!u) { err.textContent = 'رقم المستخدم أو رمز السر غير صحيح'; err.classList.remove('hidden'); return; }
      err.classList.add('hidden');
      currentUser = u;
      localStorage.setItem(SESSION_KEY, u.id);
      showApp();
    };

    document.getElementById('brand-home-btn').onclick = () => go(getDefaultLandingView());
    document.getElementById('logout-btn').onclick = () => {
      currentUser = null; localStorage.removeItem(SESSION_KEY);
      document.getElementById('app-shell').classList.add('hidden');
      document.getElementById('login-screen').classList.remove('hidden');
      pinInp.value = '';
    };
    document.getElementById('sync-status-btn').onclick = () => {
      if (hasPerm('manage_users')) { usersPermsTab = 'permissions'; go('users-perms'); }
      else toast(isOnline() ? `متصل · العمليات المعلقة: ${state.syncQueue.length}` : 'وضع بدون إنترنت — الحفظ محلياً', isOnline() ? 'success' : 'warning');
    };

    const saved = localStorage.getItem(SESSION_KEY);
    if (saved) {
      const u = state.users.find((x) => x.id === saved && x.active);
      if (u) { currentUser = u; showApp(); }
    }
    updateNetUI();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
