/* ==========================================================================
   مركز فرصة للتخفيضات — نظام إدارة المخازن وفواتير الموردين والمردودات
   Offline-First PWA | IndexedDB | User# & PIN Login | Top-Bar Workflow
   ========================================================================== */

(() => {
  'use strict';

  const APP_VERSION = 74;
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
  const SUPABASE_MEDIA_BUCKET = 'fursa-media';

  // Permissions matching the reference Users & Permissions screen + photo/returns controls
  const PERMISSIONS = [
    { key: 'view_invoices', label: '1- المخازن: الفواتير (غير مستلمة ومستلمة)' },
    { key: 'add_invoice', label: '1- المخازن: إضافة فاتورة جديدة' },
    { key: 'keeper_receive', label: '1- المخازن: استلام أمين مخزن' },
    { key: 'add_return', label: '1- المخازن: المردودات (غير مسلمة ومسلمة)' },
    { key: 'floor_dispatch', label: '1- المخازن: تسليم نزول البضاعة للصالة' },
    { key: 'dispatch_request', label: 'رفع طلب تشفير / إنزال أصناف' },
    { key: 'dispatch_approve', label: 'اعتماد وترتيب أوامر التشفير والإنزال' },
    { key: 'data_entry', label: '2- الإدخال: الفواتير والمردودات (غير مشتغلة ومشتغلة)' },
    { key: 'item_photography', label: '2- التصوير: تصوير أصناف الفواتير' },
    { key: 'section_receive', label: '3- المشرفين: الأصناف المستلمة من المخازن' },
    { key: 'floor_receive', label: '3- المشرفين: استلام دفعات النزول في الصالة' },
    { key: 'requested_items', label: 'الأصناف المطلوبة / طلبات الأقسام' },
    { key: 'eval_supervise', label: '3- التقييم: تقييم الموظفين وإضافة موظفي القسم' },
    { key: 'damaged_items', label: '3- التوالف: تصوير ورفع التوالف اليومية' },
    { key: 'violations_log', label: '3- سجل المخالفات والتنبيهات (المشرفين)' },
    { key: 'barcode_print', label: '4- طباعة الباركود: طلب باركود' },
    { key: 'print_approval', label: '4- طباعة الباركود: المراجعة والطباعة' },
    { key: 'offer_sheets', label: '4- طباعة الباركود: طباعة أوراق العرض' },
    { key: 'daily_coding', label: '5- الأعمال بالأجر اليومي (تشفير اليومية)' },
    { key: 'maintenance_tools', label: '6- العدد والصيانة وعهدتها' },
    { key: 'tasks_monitor', label: '7- متابعة الصالة: متابعة مهام المشرفين والموظفين' },
    { key: 'cashier_needs', label: '7- متابعة الصالة: توفير احتياجات الكاشير' },
    { key: 'manage_tasks', label: 'إضافة وتعديل وحذف المهام اليومية' },
    { key: 'invoice_photo', label: 'عرض/رفع صورة فاتورة', sensitive: true },
    { key: 'view_cost', label: 'عرض التكلفة' },
    { key: 'admin_messages', label: '8- رسائل الإدارة (إرسال ومتابعة)' },
    { key: 'eval_admin', label: '8- معايير ولوحة تحكم تقييم الأداء' },
    { key: 'admin_system', label: '8- إدارة النظام (الهيكل وبيانات الموظفين)' },
    { key: 'staff_rewards', label: '8- الترقيات والحوافز والتدريب' },
    { key: 'report_stock', label: 'تقرير 1: المخزون', reportItem: true },
    { key: 'report_receipts', label: 'تقرير 2: الأصناف المستلمة وغير المستلمة', reportItem: true },
    { key: 'report_invoices', label: 'تقرير 3: الفواتير مع صور الأصناف PDF', reportItem: true },
    { key: 'report_returns', label: 'تقرير 4: المردودات', reportItem: true },
    { key: 'report_entry_status', label: 'تقرير 5: الفواتير المشتغلة وغير المشتغلة', reportItem: true },
    { key: 'report_monthly', label: 'تقرير 6: التقرير الشهري الموحد', reportItem: true },
    { key: 'export_pdf', label: '8- تصدير PDF / Excel' },
    { key: 'delete_records', label: 'حذف الفواتير والمردودات والسجلات', sensitive: true },
    { key: 'manage_users', label: '8- إدارة المستخدمين والأقسام والصلاحيات' },
  ];

  const RETURN_REASONS = [
    'تالف / مكسور عند الاستلام',
    'منتهي الصلاحية أو قريب الانتهاء',
    'غير مطابق للمواصفات / الفاتورة',
    'كمية زائدة / فائض',
    'عيب تصنيعي / مشكلة جودة',
    'سبب آخر',
  ];

  const DEFAULT_GROUPS = [
    { id: 'g1', no: '1', name: 'ملابس' },
    { id: 'g2', no: '2', name: 'أواني منزلية' },
    { id: 'g3', no: '3', name: 'منظفات' },
    { id: 'g4', no: '4', name: 'أحذية' },
    { id: 'g5', no: '5', name: 'مفروشات' },
    { id: 'g6', no: '6', name: 'أدوات تجميل' },
    { id: 'g7', no: '7', name: 'مكتبية وقرطاسية' },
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
        { id: 'r_sup', name: 'مشرف قسم', permissions: ['section_receive', 'requested_items', 'barcode_print', 'eval_supervise'], updatedAt: now },
        { id: 'r_gen', name: 'مشرف عام', permissions: ['view_invoices', 'section_receive', 'requested_items', 'barcode_print', 'eval_supervise', 'invoice_photo', 'view_cost', 'report_stock', 'export_pdf'], updatedAt: now },
        { id: 'r_aud', name: 'مراجع', permissions: ['view_invoices', 'invoice_photo', 'view_cost', 'report_stock', 'export_pdf'], updatedAt: now },
      ],
      users: [
        { id: 'u_100', name: 'مدير النظام', roleId: 'r_admin', userNo: '100', pin: '1234', section: 'الإدارة', allowedGroups: [], permissions: PERMISSIONS.map((p) => p.key), active: true, updatedAt: now },
      ],
      customGroups: [],
      invoices: [],
      items: [],
      receipts: [],
      returns: [],
      requestedItems: [],
      barcodeQueue: [],
      offerTemplates: [],
      deletedRequestedIds: [],
      deletedBarcodeIds: [],
      deletedOfferTemplateIds: [],
      deletedInvoiceIds: [],
      deletedReturnIds: [],
      deletedReceiptIds: [],
      deletedItemIds: [],
      orgPositions: [],
      dailyCodings: [],
      dailyTaskLogs: [],
      damagedItems: [],
      suggestions: [],
      maintenanceTools: [],
      maintenanceLogs: [],
      cashierNeeds: [],
      violations: [],
      staffRewards: [],
      floorTransfers: [],
      dispatchOrders: [],
      deletedOrgPosIds: [],
      deletedDailyCodingIds: [],
      deletedDailyTaskLogIds: [],
      deletedDamagedIds: [],
      deletedSuggestionIds: [],
      deletedMaintToolIds: [],
      deletedMaintLogIds: [],
      deletedCashierNeedIds: [],
      deletedViolationIds: [],
      deletedStaffRewardIds: [],
      deletedFloorTransferIds: [],
      deletedDispatchOrderIds: [],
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
  async function idbGetKey(k) {
    try {
      const db = dbInst || await openDB();
      return await new Promise((res) => {
        const q = db.transaction('kv', 'readonly').objectStore('kv').get(k);
        q.onsuccess = () => res(q.result ?? null);
        q.onerror = () => res(null);
      });
    } catch { return null; }
  }
  async function idbSetKey(k, val) {
    try {
      const db = dbInst || await openDB();
      await new Promise((res, rej) => {
        const tx = db.transaction('kv', 'readwrite');
        tx.objectStore('kv').put(val, k);
        tx.oncomplete = res; tx.onerror = () => rej(tx.error);
      });
    } catch {}
  }

  function compressImg(file, maxDim = 700, quality = 0.72) {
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
    const savedItems = (targetInv && Array.isArray(targetInv.savedDraftItems) && targetInv.savedDraftItems.length)
      ? targetInv.savedDraftItems.map((x, idx) => ({
          key: x.key || uid('d'),
          itemNo: x.itemNo || String(idx + 1),
          name: x.name || '',
          supplierName: x.supplierName || targetInv.supplierName || '',
          qty: Number(x.qty || x.initialQty || 1),
          cost: (x.cost !== null && x.cost !== undefined && x.cost !== '') ? Number(x.cost) : ((x.unitCost !== null && x.unitCost !== undefined && x.unitCost !== '') ? Number(x.unitCost) : null),
          groupId: x.groupId || targetInv.groupId || '',
          groupName: x.groupName || targetInv.groupName || '',
          photo: x.photo || '',
        }))
      : [];
    draftInv = {
      receivingInvoiceId: targetInv ? targetInv.id : null,
      supplierName: targetInv ? (targetInv.supplierName || '') : '',
      invoiceNo: targetInv ? (targetInv.invoiceNo || '') : '',
      cartons: targetInv ? (targetInv.cartons ?? '') : '',
      date: targetInv ? (targetInv.date || todayISO()) : todayISO(),
      photo: targetInv ? (targetInv.photo || '') : '',
      groupId: targetInv ? (targetInv.groupId || '') : '',
      // Current item fields being added
      itemNo: String(savedItems.length + 1),
      itemName: '',
      itemQty: '',
      itemCost: '',
      itemGroupId: targetInv ? (targetInv.groupId || '') : '',
      itemPhoto: '',
      // Accumulated items list below!
      items: savedItems,
    };
  }

  /* ---------- Groups (المجموعات والأقسام) ---------- */
  function getGroups() {
    const custom = Array.isArray(state?.customGroups) ? state.customGroups : [];
    const seen = new Set(DEFAULT_GROUPS.map((g) => g.id));
    const extras = custom.filter((g) => g && g.id && g.name && !seen.has(g.id));
    return [...DEFAULT_GROUPS, ...extras];
  }
  function getGroupById(id) {
    if (!id) return null;
    return getGroups().find((g) => g.id === id) || null;
  }
  function getGroupByName(name) {
    const t = String(name || '').trim();
    if (!t) return null;
    return getGroups().find((g) => g.name.trim() === t || `${g.no} - ${g.name}` === t) || null;
  }
  function getGroupLabel(idOrObj) {
    if (!idOrObj) return '';
    if (typeof idOrObj === 'object') {
      const g = idOrObj.groupId ? getGroupById(idOrObj.groupId) : (idOrObj.groupName ? getGroupByName(idOrObj.groupName) : null);
      if (g) return `${g.no} - ${g.name}`;
      if (idOrObj.groupName) return idOrObj.groupName;
      return '';
    }
    const g = getGroupById(idOrObj) || getGroupByName(idOrObj);
    return g ? `${g.no} - ${g.name}` : String(idOrObj);
  }
  function getUserAllowedGroups(u = currentUser) {
    if (!u) return [];
    const perms = getUserPerms(u);
    if (perms.includes('manage_users')) return null; // admin sees all groups
    if (Array.isArray(u.allowedGroups) && u.allowedGroups.length > 0) return u.allowedGroups;
    return null; // unrestricted unless specific groups assigned
  }
  function canAccessGroup(obj, u = currentUser) {
    const allowed = getUserAllowedGroups(u);
    if (allowed === null) return true;
    const gid = obj?.groupId || (obj?.groupName ? getGroupByName(obj.groupName)?.id : '') || (obj?.section ? getGroupByName(obj.section)?.id : '');
    if (gid && allowed.includes(gid)) return true;
    // Fallback match by legacy section name if no groupId yet
    if (!obj?.groupId && obj?.section && u?.section && obj.section.trim() === u.section.trim()) return true;
    return false;
  }
  function getSelectableGroupsForUser(u = currentUser) {
    const all = getGroups();
    const allowed = getUserAllowedGroups(u);
    if (allowed === null) return all;
    const filtered = all.filter((g) => allowed.includes(g.id));
    return filtered.length ? filtered : all;
  }
  async function promptAddCustomGroup(onAdded) {
    const root = document.getElementById('modal-root');
    const nextNo = String(getGroups().length + 1);
    root.innerHTML = `<div class="modal-backdrop"><div class="modal"><div class="modal-header"><h3>إضافة مجموعة جديدة</h3><button class="btn btn-outline btn-xs" id="ng-x">✕</button></div><div class="modal-body">
      <div class="input-group"><label>رقم المجموعة *</label><input id="ng-no" class="form-control tabular" value="${esc(nextNo)}" placeholder="مثال: 8" /></div>
      <div class="input-group" style="margin-top:10px"><label>اسم المجموعة *</label><input id="ng-name" class="form-control" placeholder="مثال: كهربائيات أو ألعاب" /></div>
    </div><div class="modal-footer"><button class="btn btn-outline" id="ng-cancel">إلغاء</button><button class="btn btn-primary" id="ng-save">حفظ المجموعة</button></div></div></div>`;
    const close = () => { root.innerHTML = ''; };
    root.querySelector('#ng-x').onclick = close;
    root.querySelector('#ng-cancel').onclick = close;
    root.querySelector('#ng-save').onclick = async () => {
      const no = normDigits(root.querySelector('#ng-no').value).trim() || nextNo;
      const name = root.querySelector('#ng-name').value.trim();
      if (!name) return toast('أدخل اسم المجموعة', 'warning');
      const existing = getGroupByName(name);
      if (existing) { close(); if (onAdded) onAdded(existing); return toast('المجموعة موجودة مسبقاً', 'warning'); }
      if (!Array.isArray(state.customGroups)) state.customGroups = [];
      const grp = { id: uid('g'), no, name, updatedAt: new Date().toISOString() };
      state.customGroups.push(grp);
      queueOp(`إضافة مجموعة جديدة: ${no} - ${name}`);
      await persistState();
      close();
      toast(`تمت إضافة المجموعة «${no} - ${name}»`, 'success');
      if (onAdded) onAdded(grp);
    };
  }

  /* ---------- Elapsed Time & Motivational Alerts ---------- */
  function fmtElapsedMs(ms) {
    const safe = Math.max(0, Number(ms) || 0);
    const totalMin = Math.floor(safe / 60000);
    if (totalMin < 1) return 'أقل من دقيقة';
    if (totalMin < 60) return `${fmtNum(totalMin)} دقيقة`;
    const hours = Math.floor(totalMin / 60);
    const mins = totalMin % 60;
    if (hours < 24) return mins > 0 ? `${fmtNum(hours)} س و ${fmtNum(mins)} د` : `${fmtNum(hours)} ساعة`;
    const days = Math.floor(hours / 24);
    const remH = hours % 24;
    return remH > 0 ? `${fmtNum(days)} يوم و ${fmtNum(remH)} س` : `${fmtNum(days)} يوم`;
  }
  function fmtElapsed(iso) {
    if (!iso) return '—';
    return fmtElapsedMs(Date.now() - new Date(iso).getTime());
  }
  function elapsedLevel(iso) {
    if (!iso) return 'ok';
    const hrs = (Date.now() - new Date(iso).getTime()) / 3600000;
    if (hrs >= 12) return 'urgent';
    if (hrs >= 2) return 'warn';
    return 'ok';
  }
  function daysSince(iso) {
    if (!iso) return 0;
    return Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 86400000));
  }
  function isReturnLoaded(r) { return r && r.handoverStatus === 'loaded'; }
  function getPendingReturns() { return (state.returns || []).filter((r) => !isReturnLoaded(r)); }
  function getOverdueReturns() { return getPendingReturns().filter((r) => daysSince(r.createdAt) >= 1); }

  const MOTIVATION_ENTRY = [
    (name, n) => `يا ${name}، همّتك عالية! عندك ${fmtNum(n)} فاتورة بانتظار الإدخال — كل فاتورة تنجزها تسرّع شغل الفريق كله 💪`,
    (name, n) => `بطل الإدخال ${name}! باقي ${fmtNum(n)} فاتورة في مجلد غير مشتغلة — ابدأ بالأقدم وقتاً واكسب التحدي 🚀`,
    (name, n) => `أهلاً ${name}، إنجازك اليوم يفرق! ${fmtNum(n)} فاتورة جاهزة للترحيل، خلّصها بأسرع وقت ⭐`,
    (name, n) => `يعطيك العافية يا ${name}! ${fmtNum(n)} فاتورة بانتظار لمستك السريعة في قسم الإدخال ✅`,
  ];
  const MOTIVATION_KEEPER = [
    (name, n) => `يا ${name}، يعطيك العافية! عندك ${fmtNum(n)} فاتورة غير مستلمة بانتظار الاستلام والفرز حسب المجموعة 📦`,
    (name, n) => `همّتك يا ${name}! استلام الفواتير أول بأول يسهّل عمل المشرفين وقسم الإدخال 🚀`,
    (name, n) => `بارك الله فيك يا ${name}! ${fmtNum(n)} فاتورة واصلة للمخزن جاهزة الآن للاستلام ✨`,
  ];
  function pickMotiv(arr, name, n) {
    const idx = Math.floor((new Date().getHours() + new Date().getDate() + n) % arr.length);
    return arr[idx](name || 'زميلنا', n);
  }
  function oldestIso(list, field = 'createdAt') {
    let best = '';
    for (const x of list) {
      const v = x[field] || x.createdAt || '';
      if (v && (!best || v < best)) best = v;
    }
    return best;
  }
  function buildAlertBannersHTML() {
    if (!currentUser) return '';
    const blocks = [];
    const name = currentUser.name || 'موظفنا';
    if (hasPerm('data_entry')) {
      const pendEntry = state.invoices.filter((i) => invStatus(i) === 'received' && invEntryStatus(i) === 'pending');
      if (pendEntry.length > 0) {
        const old = oldestIso(pendEntry, 'receivedAt');
        blocks.push(`
          <div class="motiv-banner entry">
            <div class="motiv-banner-text">
              <strong>🔔 تنبيه قسم الإدخال — ${esc(name)}</strong>
              <span>${esc(pickMotiv(MOTIVATION_ENTRY, name, pendEntry.length))}</span>
              ${old ? `<div style="margin-top:4px;font-size:11.5px">⏱ أقدم فاتورة بانتظارك منذ: <strong data-live-timer="${esc(old)}">${fmtElapsed(old)}</strong></div>` : ''}
            </div>
            <button type="button" class="btn btn-orange btn-sm" data-alert-go="data-entry">فتح الإدخال (${fmtNum(pendEntry.length)})</button>
          </div>`);
      }
    }
    if (canReceiveInvoice()) {
      const pendInv = state.invoices.filter((i) => invStatus(i) === 'pending');
      if (pendInv.length > 0) {
        const old = oldestIso(pendInv, 'createdAt');
        blocks.push(`
          <div class="motiv-banner keeper">
            <div class="motiv-banner-text">
              <strong>📦 تنبيه أمين المخازن — ${esc(name)}</strong>
              <span>${esc(pickMotiv(MOTIVATION_KEEPER, name, pendInv.length))}</span>
              ${old ? `<div style="margin-top:4px;font-size:11.5px">⏱ أقدم فاتورة غير مستلمة منذ: <strong data-live-timer="${esc(old)}">${fmtElapsed(old)}</strong></div>` : ''}
            </div>
            <button type="button" class="btn btn-primary btn-sm" data-alert-go="pending-invoices">استلام الفواتير (${fmtNum(pendInv.length)})</button>
          </div>`);
      }
    }
    if (hasPerm('add_return') || hasPerm('report_stock')) {
      const pendRet = getPendingReturns();
      if (pendRet.length > 0) {
        const overdue = getOverdueReturns();
        blocks.push(`
          <div class="motiv-banner returns">
            <div class="motiv-banner-text">
              <strong>⚠ تذكير يومي بالمرتجعات غير المحمّلة للمورد</strong>
              <span>يوجد <strong>${fmtNum(pendRet.length)}</strong> مرتجع لم يُحمّل للمورد بعد${overdue.length > 0 ? ` — منها <strong>${fmtNum(overdue.length)} متأخرة ليوم أو أكثر!</strong>` : ' (مسجلة اليوم).'}</span>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              ${('Notification' in window && Notification.permission === 'default') ? `<button type="button" class="btn btn-outline btn-xs" id="enable-notif-btn">تفعيل تنبيهات الجوال</button>` : ''}
              <button type="button" class="btn btn-danger-outline btn-sm" data-alert-go="returns">متابعة المرتجعات</button>
            </div>
          </div>`);
      }
    }
    if (hasPerm('item_photography')) {
      const pendPhoto = state.invoices.filter((i) => invStatus(i) === 'received' && invPhotoStatus(i) !== 'done');
      if (pendPhoto.length > 0) {
        const old = oldestIso(pendPhoto, 'receivedAt');
        blocks.push(`
          <div class="motiv-banner entry">
            <div class="motiv-banner-text">
              <strong>📷 تنبيه تصوير الأصناف — ${esc(name)}</strong>
              <span>لديك <strong>${fmtNum(pendPhoto.length)}</strong> فاتورة مستلمة من المخازن بانتظار تصوير أصنافها.</span>
              ${old ? `<div style="margin-top:4px;font-size:11.5px">⏱ أقدم فاتورة بانتظار التصوير منذ: <strong data-live-timer="${esc(old)}">${fmtElapsed(old)}</strong></div>` : ''}
            </div>
            <button type="button" class="btn btn-primary btn-sm" data-alert-go="item-photography">فتح تصوير الأصناف (${fmtNum(pendPhoto.length)})</button>
          </div>`);
      }
    }
    return blocks.join('');
  }
  function bindAlertBanners(root) {
    root.querySelectorAll('[data-alert-go]').forEach((b) => {
      b.onclick = () => {
        const t = b.dataset.alertGo;
        if (t === 'pending-invoices') {
          mainFoldersState.statusTab = 'pending';
          mainFoldersState.openedId = null;
          go('today-invoices');
          return;
        }
        if (t === 'data-entry') {
          dataEntryState.statusTab = 'pending';
          dataEntryState.openedId = null;
        }
        if (t === 'item-photography') {
          photoHubState.tab = 'pending';
          photoHubState.openedId = null;
        }
        go(t);
      };
    });
    const nb = root.querySelector('#enable-notif-btn');
    if (nb && 'Notification' in window) {
      nb.onclick = async () => {
        try {
          const perm = await Notification.requestPermission();
          toast(perm === 'granted' ? 'تم تفعيل تنبيهات الجوال بنجاح' : 'لم يتم منح إذن التنبيهات', perm === 'granted' ? 'success' : 'warning');
          nb.remove();
        } catch { toast('المتصفح لا يدعم التنبيهات هنا', 'warning'); }
      };
    }
  }
  function maybeSendDailyBrowserReminder() {
    if (!currentUser) return;
    try {
      const key = `forsah_daily_alert_${todayISO()}_${currentUser.id}`;
      if (localStorage.getItem(key)) return;
      const pendRet = hasPerm('add_return') ? getPendingReturns().length : 0;
      const overdueRet = hasPerm('add_return') ? getOverdueReturns().length : 0;
      const pendEntry = hasPerm('data_entry') ? state.invoices.filter((i) => invStatus(i) === 'received' && invEntryStatus(i) === 'pending').length : 0;
      const pendInv = canReceiveInvoice() ? state.invoices.filter((i) => invStatus(i) === 'pending').length : 0;
      const parts = [];
      if (pendInv > 0) parts.push(`${pendInv} فاتورة غير مستلمة`);
      if (pendEntry > 0) parts.push(`${pendEntry} فاتورة غير مشتغلة`);
      if (pendRet > 0) parts.push(`${pendRet} مرتجع بانتظار التحميل للمورد${overdueRet ? ` (${overdueRet} متأخر)` : ''}`);
      if (!parts.length) return;
      localStorage.setItem(key, '1');
      const msg = `يا ${currentUser.name}: لديك ${parts.join(' · ')}`;
      toast(msg, overdueRet > 0 ? 'error' : 'warning');
      if ('Notification' in window && Notification.permission === 'granted') {
        try { new Notification('تذكير يومي — مركز فرصة للتخفيضات', { body: msg, icon: 'assets/icon-192.png' }); } catch {}
      }
    } catch {}
  }

  const fmtCost = (n) => {
    if (n === null || n === undefined || n === '' || Number.isNaN(Number(n))) return '—';
    return Number(n).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  };
  const invCostVal = (it) => (it && it.unitCost !== null && it.unitCost !== undefined && it.unitCost !== '' ? Number(it.unitCost) : null);

  const invStatus = (inv) => (inv && inv.status === 'pending' ? 'pending' : 'received');
  const invEntryStatus = (inv) => (inv && inv.entryStatus === 'done' ? 'done' : 'pending');
  const retEntryStatus = (ret) => (ret && ret.entryStatus === 'done' ? 'done' : 'pending');
  const invPhotoStatus = (inv) => (inv && inv.photoStatus === 'done' ? 'done' : 'pending');
  const countPendingPhotoInvoices = () => (state.invoices || []).filter((i) => invStatus(i) === 'received' && invPhotoStatus(i) !== 'done').length;
  const isLocalLanOrigin = () => {
    try {
      const h = (location.hostname || '').toLowerCase();
      if (!location.protocol.startsWith('http')) return false;
      if (h === 'localhost' || h === '127.0.0.1' || h.endsWith('.local')) return true;
      if (/^192\.168\.\d{1,3}\.\d{1,3}$/.test(h)) return true;
      if (/^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(h)) return true;
      if (/^172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3}$/.test(h)) return true;
    } catch {}
    return false;
  };
  let lanReachable = false;
  let lanCloudOnline = false;
  const isOnline = () => !simOffline && (navigator.onLine || (isLocalLanOrigin() && lanReachable));
  const getRole = (id) => state.roles.find((r) => r.id === id) || { id: '', name: 'غير محدد', permissions: [] };
  const getUserPerms = (u) => Array.isArray(u?.permissions) ? u.permissions : getRole(u?.roleId).permissions;
  const userHasViewInvoices = (u, perms) => {
    return perms.includes('view_invoices') || perms.includes('manage_users');
  };
  const userHasEvalSupervise = (u, perms) => {
    return perms.includes('eval_supervise') || perms.includes('eval_admin') || perms.includes('manage_users');
  };
  const hasPerm = (k) => {
    if (!currentUser) return false;
    const perms = getUserPerms(currentUser);
    if (k === 'view_invoices') return userHasViewInvoices(currentUser, perms);
    if (k === 'report_stock') return perms.includes('report_stock') || perms.includes('manage_users');
    if (k === 'report_receipts') return perms.includes('report_receipts') || perms.includes('manage_users');
    if (k === 'report_invoices') return perms.includes('report_invoices') || perms.includes('manage_users');
    if (k === 'report_returns') return perms.includes('report_returns') || perms.includes('manage_users');
    if (k === 'report_entry_status') return perms.includes('report_entry_status') || perms.includes('manage_users');
    if (k === 'report_monthly') return perms.includes('report_monthly') || perms.includes('manage_users');
    if (k === 'data_entry') return perms.includes('data_entry') || perms.includes('manage_users');
    if (k === 'item_photography') return perms.includes('item_photography') || perms.includes('manage_users');
    if (k === 'requested_items') return perms.includes('requested_items') || perms.includes('manage_users');
    if (k === 'barcode_print') return perms.includes('barcode_print') || perms.includes('manage_users');
    if (k === 'print_approval') return perms.includes('print_approval') || perms.includes('manage_users');
    if (k === 'offer_sheets') return perms.includes('offer_sheets') || perms.includes('manage_users');
    if (k === 'admin_messages') return perms.includes('admin_messages') || perms.includes('manage_users');
    if (k === 'eval_supervise') return userHasEvalSupervise(currentUser, perms);
    if (k === 'eval_admin') return perms.includes('eval_admin') || perms.includes('manage_users');
    if (k === 'admin_system') return perms.includes('admin_system') || perms.includes('manage_users');
    if (k === 'daily_coding') return perms.includes('daily_coding') || perms.includes('manage_users');
    if (k === 'tasks_monitor') return perms.includes('tasks_monitor') || perms.includes('manage_users');
    if (k === 'cashier_needs') return perms.includes('cashier_needs') || perms.includes('manage_users');
    if (k === 'manage_tasks') return perms.includes('manage_tasks') || perms.includes('manage_users');
    if (k === 'damaged_items') return perms.includes('damaged_items') || perms.includes('manage_users');
    if (k === 'violations_log') return perms.includes('violations_log') || perms.includes('manage_users');
    if (k === 'staff_rewards') return perms.includes('staff_rewards') || perms.includes('manage_users');
    if (k === 'floor_dispatch') return perms.includes('floor_dispatch') || perms.includes('manage_users');
    if (k === 'floor_receive') return perms.includes('floor_receive') || perms.includes('manage_users');
    if (k === 'dispatch_request') return perms.includes('dispatch_request') || perms.includes('dispatch_approve') || perms.includes('manage_users');
    if (k === 'dispatch_approve') return perms.includes('dispatch_approve') || perms.includes('manage_users');
    if (k === 'maintenance_tools') return perms.includes('maintenance_tools') || perms.includes('manage_users');
    if (k === 'delete_records') return perms.includes('delete_records') || perms.includes('manage_users');
    return perms.includes(k);
  };
  const canDeleteRecords = () => hasPerm('delete_records');
  const canReceiveInvoice = () => hasPerm('add_invoice') || hasPerm('keeper_receive');
  const getAllowedReportTabs = () => {
    const t = [];
    if (hasPerm('report_stock')) t.push('stock');
    if (hasPerm('report_receipts')) t.push('rec_status');
    if (hasPerm('report_invoices')) t.push('invoices');
    if (hasPerm('report_returns')) t.push('returns');
    if (hasPerm('report_entry_status')) t.push('entry_status');
    if (hasPerm('report_monthly')) t.push('monthly');
    return t;
  };
  const canViewReports = () => getAllowedReportTabs().length > 0;
  const getDefaultLandingView = () => 'home';

  function getSuppliers() {
    const s = new Set();
    state.invoices.forEach((i) => { if (i.supplierName) s.add(i.supplierName.trim()); });
    state.items.forEach((i) => { if (i.supplierName) s.add(i.supplierName.trim()); });
    (state.returns || []).forEach((r) => { if (r.supplierName) s.add(r.supplierName.trim()); });
    return [...s].sort((a, b) => a.localeCompare(b, 'ar'));
  }

  function getActiveSyncMode() {
    if (state && state.syncUrl && state.syncUrl.trim()) return 'custom';
    if (isLocalLanOrigin()) return 'local-lan';
    if (SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY) return 'supabase';
    return 'none';
  }
  const getSyncEndpointUrl = () => {
    const mode = getActiveSyncMode();
    if (mode === 'custom') return state.syncUrl.trim();
    if (mode === 'local-lan') return `${location.origin}/sync`;
    return '';
  };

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
      const mergedReads = { ...(prev.reads || {}), ...(msg.reads || {}) };
      const mergedComps = { ...(prev.completions || {}), ...(msg.completions || {}) };
      const mergedReacts = { ...(prev.reactions || {}) };
      for (const [uidKey, rv] of Object.entries(msg.reactions || {})) {
        const old = mergedReacts[uidKey];
        if (!old || String(rv?.at || '') >= String(old?.at || '')) mergedReacts[uidKey] = rv;
      }
      const mergedClaps = { ...(prev.claps || {}), ...(msg.claps || {}) };
      map.set(msg.id, { ...base, reads: mergedReads, completions: mergedComps, reactions: mergedReacts, claps: mergedClaps });
    }
    return [...map.values()].sort((x, y) => String(y.createdAt || '').localeCompare(String(x.createdAt || '')));
  }

  function buildSnapshot() {
    return {
      roles: state.roles || [],
      users: state.users || [],
      deletedRoleIds: state.deletedRoleIds || [],
      deletedUserIds: state.deletedUserIds || [],
      deletedRequestedIds: state.deletedRequestedIds || [],
      deletedBarcodeIds: state.deletedBarcodeIds || [],
      deletedOfferTemplateIds: state.deletedOfferTemplateIds || [],
      deletedMessageIds: state.deletedMessageIds || [],
      deletedInvoiceIds: state.deletedInvoiceIds || [],
      deletedReturnIds: state.deletedReturnIds || [],
      deletedReceiptIds: state.deletedReceiptIds || [],
      deletedItemIds: state.deletedItemIds || [],
      deletedEvalSupIds: state.deletedEvalSupIds || [],
      deletedEvalEmpIds: state.deletedEvalEmpIds || [],
      deletedEvalCritIds: state.deletedEvalCritIds || [],
      deletedEvalIds: state.deletedEvalIds || [],
      deletedOrgPosIds: state.deletedOrgPosIds || [],
      deletedDailyCodingIds: state.deletedDailyCodingIds || [],
      deletedDailyTaskLogIds: state.deletedDailyTaskLogIds || [],
      deletedDamagedIds: state.deletedDamagedIds || [],
      deletedSuggestionIds: state.deletedSuggestionIds || [],
      deletedMaintToolIds: state.deletedMaintToolIds || [],
      deletedMaintLogIds: state.deletedMaintLogIds || [],
      deletedCashierNeedIds: state.deletedCashierNeedIds || [],
      deletedViolationIds: state.deletedViolationIds || [],
      deletedStaffRewardIds: state.deletedStaffRewardIds || [],
      deletedFloorTransferIds: state.deletedFloorTransferIds || [],
      deletedDispatchOrderIds: state.deletedDispatchOrderIds || [],
      cleanStartAt: state.cleanStartAt || '',
      forceUpdateAt: state.forceUpdateAt || '',
      forceUpdateNonce: state.forceUpdateNonce || '',
      invoices: state.invoices || [],
      items: state.items || [],
      receipts: state.receipts || [],
      returns: state.returns || [],
      requestedItems: state.requestedItems || [],
      barcodeQueue: state.barcodeQueue || [],
      offerTemplates: state.offerTemplates || [],
      adminMessages: state.adminMessages || [],
      customGroups: state.customGroups || [],
      evalConfig: state.evalConfig || { period: 'weekly', startDate: '', updatedAt: '' },
      evalSupervisors: state.evalSupervisors || [],
      evalEmployees: state.evalEmployees || [],
      evalCriteria: state.evalCriteria || [],
      evaluations: state.evaluations || [],
      orgPositions: state.orgPositions || [],
      dailyCodings: state.dailyCodings || [],
      dailyTaskLogs: state.dailyTaskLogs || [],
      damagedItems: state.damagedItems || [],
      suggestions: state.suggestions || [],
      maintenanceTools: state.maintenanceTools || [],
      maintenanceLogs: state.maintenanceLogs || [],
      cashierNeeds: state.cashierNeeds || [],
      violations: state.violations || [],
      staffRewards: state.staffRewards || [],
      floorTransfers: state.floorTransfers || [],
      dispatchOrders: state.dispatchOrders || [],
    };
  }

  function mergeSnapshots(serverSnap, localSnap) {
    if (!serverSnap) return localSnap;
    if (!localSnap) return serverSnap;

    const deletedUserIds = [...new Set([...(serverSnap.deletedUserIds || []), ...(localSnap.deletedUserIds || [])])];
    const deletedRoleIds = [...new Set([...(serverSnap.deletedRoleIds || []), ...(localSnap.deletedRoleIds || [])])];
    const deletedRequestedIds = [...new Set([...(serverSnap.deletedRequestedIds || []), ...(localSnap.deletedRequestedIds || [])])];
    const deletedBarcodeIds = [...new Set([...(serverSnap.deletedBarcodeIds || []), ...(localSnap.deletedBarcodeIds || [])])];
    const deletedOfferTemplateIds = [...new Set([...(serverSnap.deletedOfferTemplateIds || []), ...(localSnap.deletedOfferTemplateIds || [])])];
    const deletedMessageIds = [...new Set([...(serverSnap.deletedMessageIds || []), ...(localSnap.deletedMessageIds || [])])];
    const deletedInvoiceIds = [...new Set([...(serverSnap.deletedInvoiceIds || []), ...(localSnap.deletedInvoiceIds || [])])];
    const deletedReturnIds = [...new Set([...(serverSnap.deletedReturnIds || []), ...(localSnap.deletedReturnIds || [])])];
    const deletedReceiptIds = [...new Set([...(serverSnap.deletedReceiptIds || []), ...(localSnap.deletedReceiptIds || [])])];
    const deletedItemIds = [...new Set([...(serverSnap.deletedItemIds || []), ...(localSnap.deletedItemIds || [])])];
    const deletedEvalSupIds = [...new Set([...(serverSnap.deletedEvalSupIds || []), ...(localSnap.deletedEvalSupIds || [])])];
    const deletedEvalEmpIds = [...new Set([...(serverSnap.deletedEvalEmpIds || []), ...(localSnap.deletedEvalEmpIds || [])])];
    const deletedEvalCritIds = [...new Set([...(serverSnap.deletedEvalCritIds || []), ...(localSnap.deletedEvalCritIds || [])])];
    const deletedEvalIds = [...new Set([...(serverSnap.deletedEvalIds || []), ...(localSnap.deletedEvalIds || [])])];
    const deletedOrgPosIds = [...new Set([...(serverSnap.deletedOrgPosIds || []), ...(localSnap.deletedOrgPosIds || [])])];
    const deletedDailyCodingIds = [...new Set([...(serverSnap.deletedDailyCodingIds || []), ...(localSnap.deletedDailyCodingIds || [])])];
    const deletedDailyTaskLogIds = [...new Set([...(serverSnap.deletedDailyTaskLogIds || []), ...(localSnap.deletedDailyTaskLogIds || [])])];
    const deletedDamagedIds = [...new Set([...(serverSnap.deletedDamagedIds || []), ...(localSnap.deletedDamagedIds || [])])];
    const deletedSuggestionIds = [...new Set([...(serverSnap.deletedSuggestionIds || []), ...(localSnap.deletedSuggestionIds || [])])];
    const deletedMaintToolIds = [...new Set([...(serverSnap.deletedMaintToolIds || []), ...(localSnap.deletedMaintToolIds || [])])];
    const deletedMaintLogIds = [...new Set([...(serverSnap.deletedMaintLogIds || []), ...(localSnap.deletedMaintLogIds || [])])];
    const deletedCashierNeedIds = [...new Set([...(serverSnap.deletedCashierNeedIds || []), ...(localSnap.deletedCashierNeedIds || [])])];
    const deletedViolationIds = [...new Set([...(serverSnap.deletedViolationIds || []), ...(localSnap.deletedViolationIds || [])])];
    const deletedStaffRewardIds = [...new Set([...(serverSnap.deletedStaffRewardIds || []), ...(localSnap.deletedStaffRewardIds || [])])];
    const deletedFloorTransferIds = [...new Set([...(serverSnap.deletedFloorTransferIds || []), ...(localSnap.deletedFloorTransferIds || [])])];
    const deletedDispatchOrderIds = [...new Set([...(serverSnap.deletedDispatchOrderIds || []), ...(localSnap.deletedDispatchOrderIds || [])])];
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

  function applyMergedSnapshot(snap) {
    if (!snap || typeof snap !== 'object') return;
    if (Array.isArray(snap.roles)) state.roles = snap.roles;
    if (Array.isArray(snap.users)) state.users = snap.users;
    if (Array.isArray(snap.deletedRoleIds)) state.deletedRoleIds = snap.deletedRoleIds;
    if (Array.isArray(snap.deletedUserIds)) state.deletedUserIds = snap.deletedUserIds;
    if (Array.isArray(snap.deletedRequestedIds)) state.deletedRequestedIds = snap.deletedRequestedIds;
    if (Array.isArray(snap.deletedBarcodeIds)) state.deletedBarcodeIds = snap.deletedBarcodeIds;
    if (Array.isArray(snap.deletedOfferTemplateIds)) state.deletedOfferTemplateIds = snap.deletedOfferTemplateIds;
    if (Array.isArray(snap.deletedMessageIds)) state.deletedMessageIds = snap.deletedMessageIds;
    if (Array.isArray(snap.deletedInvoiceIds)) state.deletedInvoiceIds = snap.deletedInvoiceIds;
    if (Array.isArray(snap.deletedReturnIds)) state.deletedReturnIds = snap.deletedReturnIds;
    if (Array.isArray(snap.deletedReceiptIds)) state.deletedReceiptIds = snap.deletedReceiptIds;
    if (Array.isArray(snap.deletedItemIds)) state.deletedItemIds = snap.deletedItemIds;
    if (Array.isArray(snap.deletedEvalSupIds)) state.deletedEvalSupIds = snap.deletedEvalSupIds;
    if (Array.isArray(snap.deletedEvalEmpIds)) state.deletedEvalEmpIds = snap.deletedEvalEmpIds;
    if (Array.isArray(snap.deletedEvalCritIds)) state.deletedEvalCritIds = snap.deletedEvalCritIds;
    if (Array.isArray(snap.deletedEvalIds)) state.deletedEvalIds = snap.deletedEvalIds;
    if (Array.isArray(snap.deletedOrgPosIds)) state.deletedOrgPosIds = snap.deletedOrgPosIds;
    if (Array.isArray(snap.deletedDailyCodingIds)) state.deletedDailyCodingIds = snap.deletedDailyCodingIds;
    if (Array.isArray(snap.deletedDailyTaskLogIds)) state.deletedDailyTaskLogIds = snap.deletedDailyTaskLogIds;
    if (Array.isArray(snap.deletedDamagedIds)) state.deletedDamagedIds = snap.deletedDamagedIds;
    if (Array.isArray(snap.deletedSuggestionIds)) state.deletedSuggestionIds = snap.deletedSuggestionIds;
    if (Array.isArray(snap.deletedMaintToolIds)) state.deletedMaintToolIds = snap.deletedMaintToolIds;
    if (Array.isArray(snap.deletedMaintLogIds)) state.deletedMaintLogIds = snap.deletedMaintLogIds;
    if (Array.isArray(snap.deletedCashierNeedIds)) state.deletedCashierNeedIds = snap.deletedCashierNeedIds;
    if (Array.isArray(snap.deletedViolationIds)) state.deletedViolationIds = snap.deletedViolationIds;
    if (Array.isArray(snap.deletedStaffRewardIds)) state.deletedStaffRewardIds = snap.deletedStaffRewardIds;
    if (Array.isArray(snap.deletedFloorTransferIds)) state.deletedFloorTransferIds = snap.deletedFloorTransferIds;
    if (Array.isArray(snap.deletedDispatchOrderIds)) state.deletedDispatchOrderIds = snap.deletedDispatchOrderIds;
    if (snap.cleanStartAt) state.cleanStartAt = snap.cleanStartAt;
    if (snap.forceUpdateAt && String(snap.forceUpdateAt) >= String(state.forceUpdateAt || '')) {
      state.forceUpdateAt = snap.forceUpdateAt;
      state.forceUpdateNonce = snap.forceUpdateNonce || '';
    }
    if (Array.isArray(snap.invoices)) state.invoices = snap.invoices;
    if (Array.isArray(snap.items)) state.items = snap.items;
    if (Array.isArray(snap.receipts)) state.receipts = snap.receipts;
    if (Array.isArray(snap.returns)) state.returns = snap.returns;
    if (Array.isArray(snap.requestedItems)) state.requestedItems = snap.requestedItems;
    if (Array.isArray(snap.barcodeQueue)) state.barcodeQueue = snap.barcodeQueue;
    if (Array.isArray(snap.offerTemplates)) state.offerTemplates = snap.offerTemplates;
    if (Array.isArray(snap.adminMessages)) state.adminMessages = snap.adminMessages;
    if (Array.isArray(snap.customGroups)) state.customGroups = snap.customGroups;
    if (snap.evalConfig && typeof snap.evalConfig === 'object') state.evalConfig = snap.evalConfig;
    if (Array.isArray(snap.evalSupervisors)) state.evalSupervisors = snap.evalSupervisors;
    if (Array.isArray(snap.evalEmployees)) state.evalEmployees = snap.evalEmployees;
    if (Array.isArray(snap.evalCriteria)) state.evalCriteria = snap.evalCriteria;
    if (Array.isArray(snap.evaluations)) state.evaluations = snap.evaluations;
    if (Array.isArray(snap.orgPositions)) state.orgPositions = snap.orgPositions;
    if (Array.isArray(snap.dailyCodings)) state.dailyCodings = snap.dailyCodings;
    if (Array.isArray(snap.dailyTaskLogs)) state.dailyTaskLogs = snap.dailyTaskLogs;
    if (Array.isArray(snap.damagedItems)) state.damagedItems = snap.damagedItems;
    if (Array.isArray(snap.suggestions)) state.suggestions = snap.suggestions;
    if (Array.isArray(snap.maintenanceTools)) state.maintenanceTools = snap.maintenanceTools;
    if (Array.isArray(snap.maintenanceLogs)) state.maintenanceLogs = snap.maintenanceLogs;
    if (Array.isArray(snap.cashierNeeds)) state.cashierNeeds = snap.cashierNeeds;
    if (Array.isArray(snap.violations)) state.violations = snap.violations;
    if (Array.isArray(snap.staffRewards)) state.staffRewards = snap.staffRewards;
    if (Array.isArray(snap.floorTransfers)) state.floorTransfers = snap.floorTransfers;
    if (Array.isArray(snap.dispatchOrders)) state.dispatchOrders = snap.dispatchOrders;
    if (currentUser) {
      const updated = state.users.find((x) => x.id === currentUser.id);
      if (updated) {
        currentUser = updated;
        const infoEl = document.getElementById('header-user-info');
        if (infoEl) infoEl.textContent = `${currentUser.name} — ${getRole(currentUser.roleId).name} (${currentUser.userNo})`;
      }
    }
    if (typeof checkRemoteForceUpdate === 'function') checkRemoteForceUpdate();
  }

  function supabaseHeaders(extra = {}) {
    return {
      apikey: SUPABASE_PUBLISHABLE_KEY,
      Authorization: `Bearer ${SUPABASE_PUBLISHABLE_KEY}`,
      ...extra,
    };
  }

  const SRV_TS_KEY = 'fursa_wms_last_srv_ts';
  let lastSupabaseUpdatedAt = (() => { try { return localStorage.getItem(SRV_TS_KEY) || ''; } catch { return ''; } })();
  let pendingPushRetry = false;
  const setLastSupabaseTs = (ts) => {
    if (!ts) return;
    lastSupabaseUpdatedAt = ts;
    try { localStorage.setItem(SRV_TS_KEY, ts); } catch {}
  };

  async function fetchWithTimeout(url, options = {}, timeoutMs = 60000) {
    if (typeof AbortController === 'undefined') return fetch(url, options);
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      return await fetch(url, { ...options, signal: ctrl.signal });
    } finally {
      clearTimeout(timer);
    }
  }

  async function fetchSupabaseUpdatedAt() {
    const endpoint = `${SUPABASE_URL}/rest/v1/${SUPABASE_TABLE}?id=eq.${SUPABASE_ROW_ID}&select=updated_at`;
    const res = await fetchWithTimeout(endpoint, { headers: supabaseHeaders(), cache: 'no-store' }, 12000);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const rows = await res.json();
    return Array.isArray(rows) && rows[0] ? (rows[0].updated_at || '') : '';
  }

  async function fetchSupabaseSnapshot() {
    const endpoint = `${SUPABASE_URL}/rest/v1/${SUPABASE_TABLE}?id=eq.${SUPABASE_ROW_ID}&select=payload,updated_at`;
    const res = await fetchWithTimeout(endpoint, { headers: supabaseHeaders(), cache: 'no-store' }, 90000);
    if (!res.ok) {
      const txt = await res.text().catch(() => '');
      throw new Error(`HTTP ${res.status}${txt ? `: ${txt.slice(0, 80)}` : ''}`);
    }
    const rows = await res.json();
    if (Array.isArray(rows) && rows[0]) {
      if (rows[0].updated_at) setLastSupabaseTs(rows[0].updated_at);
      return rows[0].payload || null;
    }
    return null;
  }

  async function upsertSupabaseSnapshot(snapshot) {
    const endpoint = `${SUPABASE_URL}/rest/v1/${SUPABASE_TABLE}?on_conflict=id`;
    const nowIso = new Date().toISOString();
    const res = await fetchWithTimeout(endpoint, {
      method: 'POST',
      headers: supabaseHeaders({
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=minimal',
      }),
      body: JSON.stringify({
        id: SUPABASE_ROW_ID,
        payload: snapshot,
        updated_at: nowIso,
      }),
    }, 90000);
    if (!res.ok) {
      const txt = await res.text().catch(() => '');
      throw new Error(`HTTP ${res.status}${txt ? `: ${txt.slice(0, 80)}` : ''}`);
    }
    setLastSupabaseTs(nowIso);
  }

  const MEDIA_FIELDS = [
    ['invoices', 'photo', 'invoices'],
    ['items', 'photo', 'items'],
    ['receipts', 'itemPhoto', 'receipts'],
    ['returns', 'itemPhoto', 'returns'],
    ['requestedItems', 'photo', 'requested'],
    ['barcodeQueue', 'photo', 'barcodes'],
    ['offerTemplates', 'dataUrl', 'templates'],
    ['damagedItems', 'photo', 'damaged'],
    ['maintenanceTools', 'photo', 'tools'],
    ['floorTransfers', 'photo', 'transfers'],
    ['dispatchOrders', 'photo', 'orders'],
  ];
  const uploadedMediaCache = new Map();
  const isDataImageUrl = (s) => typeof s === 'string' && /^data:image\//i.test(s);
  const isCloudMediaUrl = (s) => typeof s === 'string' && s.includes(`/storage/v1/object/public/${SUPABASE_MEDIA_BUCKET}/`);

  function fastHash32(str) {
    let h = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    return (h >>> 0).toString(16).padStart(8, '0');
  }

  async function uploadDataUrlToSupabaseStorage(dataUrl, folder, keyId) {
    if (!isDataImageUrl(dataUrl)) return '';
    const hash = fastHash32(dataUrl);
    const cacheKey = `${hash}:${dataUrl.length}`;
    if (uploadedMediaCache.has(cacheKey)) return uploadedMediaCache.get(cacheKey);
    const parsed = dataUrlToUint8(dataUrl);
    if (!parsed) return '';
    const safeId = String(keyId || 'img').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 32) || 'img';
    const path = `${folder}/${safeId}-${hash}.${parsed.ext}`;
    const endpoint = `${SUPABASE_URL}/storage/v1/object/${SUPABASE_MEDIA_BUCKET}/${path}`;
    const res = await fetchWithTimeout(endpoint, {
      method: 'POST',
      headers: supabaseHeaders({
        'Content-Type': parsed.mime,
        'x-upsert': 'true',
        'cache-control': '31536000',
      }),
      body: parsed.bytes,
    }, 45000);
    if (!res.ok) return '';
    const pubUrl = `${SUPABASE_URL}/storage/v1/object/public/${SUPABASE_MEDIA_BUCKET}/${path}`;
    uploadedMediaCache.set(cacheKey, pubUrl);
    return pubUrl;
  }

  async function offloadSnapshotMedia(snap) {
    if (!snap || typeof snap !== 'object') return 0;
    const tasks = [];
    for (const [arrKey, field, folder] of MEDIA_FIELDS) {
      const arr = snap[arrKey];
      if (!Array.isArray(arr)) continue;
      for (const rec of arr) {
        if (rec && isDataImageUrl(rec[field])) {
          tasks.push({ rec, field, folder, id: rec.id });
        }
      }
    }
    if (!tasks.length) return 0;
    let moved = 0;
    let idx = 0;
    const workerCount = Math.min(3, tasks.length);
    const workers = Array.from({ length: workerCount }, async () => {
      while (idx < tasks.length) {
        const cur = tasks[idx++];
        try {
          const url = await uploadDataUrlToSupabaseStorage(cur.rec[cur.field], cur.folder, cur.id);
          if (url) {
            cur.rec[cur.field] = url;
            moved += 1;
          }
        } catch {}
      }
    });
    await Promise.all(workers);
    return moved;
  }

  function preferCloudPhotos(merged, serverSnap) {
    if (!merged || !serverSnap) return;
    for (const [arrKey, field] of MEDIA_FIELDS) {
      const sArr = serverSnap[arrKey];
      const mArr = merged[arrKey];
      if (!Array.isArray(sArr) || !Array.isArray(mArr)) continue;
      const sMap = new Map();
      for (const x of sArr) {
        if (x && x.id && isCloudMediaUrl(x[field])) sMap.set(x.id, x);
      }
      if (!sMap.size) continue;
      for (const m of mArr) {
        if (!m || !m.id || !isDataImageUrl(m[field])) continue;
        const s = sMap.get(m.id);
        if (!s) continue;
        const tm = String(m.updatedAt || m.createdAt || '');
        const ts = String(s.updatedAt || s.createdAt || '');
        if (tm === ts) m[field] = s[field];
      }
    }
  }

  function isEditingForm() {
    const ae = document.activeElement;
    if (ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA' || ae.tagName === 'SELECT')) return true;
    return activeView === 'add-invoice' || activeView === 'receive-invoice' || activeView === 'item-photography' || activeView === 'admin-system' || activeView === 'daily-coding' || activeView === 'hall-monitor' || activeView === 'maintenance-tools' || activeView === 'returns' || activeView === 'requested-items' || activeView === 'barcode-print' || activeView === 'offer-sheets';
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
    if (mode === 'none' || simOffline || (mode !== 'local-lan' && !navigator.onLine)) return false;
    if (syncInFlight && activeSyncPromise) {
      await activeSyncPromise;
      return true;
    }
    syncInFlight = true;
    activeSyncPromise = (async () => {
      try {
        let serverSnap = null;
        if (mode === 'supabase') {
          // Tiny metadata check (~100 bytes) first so phones skip re-downloading 8+ MB when nothing changed
          const hasLocalData = (state.users || []).length > 1 || (state.invoices || []).length > 0 || (state.barcodeQueue || []).length > 0;
          if (!forceRender && hasLocalData && lastSupabaseUpdatedAt) {
            const srvTs = await fetchSupabaseUpdatedAt();
            if (srvTs && srvTs === lastSupabaseUpdatedAt) {
              lastSyncedAt = new Date().toISOString();
              updateNetUI();
              return true;
            }
          }
          serverSnap = await fetchSupabaseSnapshot();
          if (!serverSnap) {
            await upsertSupabaseSnapshot(buildSnapshot());
            lastSyncedAt = new Date().toISOString();
            updateNetUI();
            return true;
          }
        } else {
          const endpoint = getSyncEndpointUrl();
          const res = await fetchWithTimeout(endpoint, { cache: 'no-store' }, 45000);
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const data = await res.json().catch(() => null);
          if (mode === 'local-lan') {
            lanReachable = true;
            lanCloudOnline = Boolean(data && data.cloudOnline);
          }
          serverSnap = data && data.snapshot ? data.snapshot : null;
        }
        if (serverSnap) {
          const invSig = () => state.invoices.map((x) => `${x.id}:${invStatus(x)}:${invEntryStatus(x)}:${x.photoStatus || ''}:${x.groupId || ''}:${x.updatedAt || ''}`).join('|');
          const reqSig = () => (state.requestedItems || []).map((x) => `${x.id}:${x.status || ''}:${x.groupId || ''}:${x.updatedAt || ''}`).join('|');
          const retSig = () => (state.returns || []).map((x) => `${x.id}:${x.handoverStatus || ''}:${x.updatedAt || ''}`).join('|');
          const cgSig = () => (state.customGroups || []).map((x) => `${x.id}:${x.no}:${x.name}`).join('|');
          const msgSig = () => (state.adminMessages || []).map((x) => `${x.id}:${x.active !== false}:${Object.keys(x.reads || {}).length}:${Object.keys(x.completions || {}).length}:${x.updatedAt || ''}`).join('|');
          const evSig = () => JSON.stringify({ c: state.evalConfig, s: (state.evalSupervisors || []).length, e: (state.evalEmployees || []).length, cr: (state.evalCriteria || []).map((x) => `${x.id}:${x.name}`).join('|'), ev: (state.evaluations || []).map((x) => `${x.id}:${x.totalScore}:${x.updatedAt || ''}`).join('|') });
          const bcSig = () => (state.barcodeQueue || []).map((x) => `${x.id}:${x.status || ''}:${x.copies || 1}:${x.barcode || ''}:${x.name || ''}:${x.price || ''}:${x.empFingerprint || ''}:${x.rejectNote || ''}:${x.printCount || 0}:${x.totalCopiesPrinted || 0}:${x.photo ? 1 : 0}:${x.updatedAt || ''}`).join('|');
          const otSig = () => (state.offerTemplates || []).map((x) => `${x.id}:${x.updatedAt || ''}`).join('|');
          const admSig = () => JSON.stringify({ op: (state.orgPositions || []).map((x) => `${x.id}:${(x.dailyTasks || []).length}:${x.updatedAt || ''}`).join('|'), dc: (state.dailyCodings || []).map((x) => `${x.id}:${x.qty}:${x.updatedAt || ''}`).join('|'), tl: (state.dailyTaskLogs || []).map((x) => `${x.id}:${x.pct}:${x.updatedAt || ''}`).join('|'), dm: (state.damagedItems || []).map((x) => `${x.id}:${x.qty}:${x.updatedAt || ''}`).join('|'), sg: (state.suggestions || []).map((x) => `${x.id}:${x.status}:${x.updatedAt || ''}`).join('|'), mt: (state.maintenanceTools || []).map((x) => `${x.id}:${x.custodyState || ''}:${x.status || ''}:${x.updatedAt || ''}`).join('|'), ml: (state.maintenanceLogs || []).length, rl: (state.roles || []).map((x) => `${x.id}:${(x.dailyTasks || []).length}`).join('|'), ut: (state.users || []).map((x) => `${x.id}:${(x.dailyTasks || []).length}`).join('|'), ee: (state.evalEmployees || []).map((x) => `${x.id}:${x.updatedAt || ''}`).join('|') });
          const prevUnreadIds = currentUser ? new Set((state.adminMessages || []).filter((m) => isMessageForUser(m, currentUser) && !isMessageDoneForUser(m, currentUser)).map((m) => m.id)) : new Set();
          const beforeStr = JSON.stringify({ u: state.users, r: state.roles, iv: invSig(), it: state.items.length, rc: state.receipts.length, rt: retSig(), rq: reqSig(), bc: bcSig(), ot: otSig(), cg: cgSig(), mg: msgSig(), ev: evSig(), ad: admSig(), c: state.cleanStartAt || '' });
          const merged = mergeSnapshots(serverSnap, buildSnapshot());
          preferCloudPhotos(merged, serverSnap);
          applyMergedSnapshot(merged);
          await persistState();
          const afterStr = JSON.stringify({ u: state.users, r: state.roles, iv: invSig(), it: state.items.length, rc: state.receipts.length, rt: retSig(), rq: reqSig(), bc: bcSig(), ot: otSig(), cg: cgSig(), mg: msgSig(), ev: evSig(), ad: admSig(), c: state.cleanStartAt || '' });
          if (typeof starsDisplayActive !== 'undefined' && starsDisplayActive && beforeStr !== afterStr) {
            renderStarsDisplayContent();
          }
          if (currentUser) {
            const newlyArrived = (state.adminMessages || []).filter((m) => m.createdById !== currentUser.id && isMessageForUser(m, currentUser) && !isMessageDoneForUser(m, currentUser) && !prevUnreadIds.has(m.id));
            if (newlyArrived.length) {
              const nm = newlyArrived[0];
              const tLbl = nm.type === 'task' ? 'مهمة جديدة' : (nm.type === 'praise' ? 'رسالة تحفيز' : 'طلب جديد');
              toast(`📩 ${tLbl} من الإدارة: ${nm.title || nm.body.slice(0, 40)}`, nm.type === 'praise' ? 'success' : 'warning');
            }
          }
          if (currentUser && (forceRender || (beforeStr !== afterStr && !isEditingForm()))) {
            renderTopNav();
            renderMain();
          }
        }
        lastSyncedAt = new Date().toISOString();
        updateNetUI();
        return true;
      } catch {
        if (mode === 'local-lan') { lanReachable = false; updateNetUI(); }
        return false;
      } finally {
        syncInFlight = false;
        activeSyncPromise = null;
        if (pendingPushRetry && (state.syncQueue || []).length > 0) {
          pendingPushRetry = false;
          setTimeout(() => pushSyncToServer(true), 250);
        }
      }
    })();
    return activeSyncPromise;
  }

  let pushDebounceTimer = null;

  async function pushSyncToServer(silent = true) {
    if (pushDebounceTimer) { clearTimeout(pushDebounceTimer); pushDebounceTimer = null; }
    const mode = getActiveSyncMode();
    if (mode === 'none' || simOffline || (mode !== 'local-lan' && !navigator.onLine)) return false;
    if (syncInFlight) { pendingPushRetry = true; return false; }
    syncInFlight = true;
    try {
      if (mode === 'supabase') {
        let merged = buildSnapshot();
        const hasLocalData = (state.users || []).length > 1 || (state.invoices || []).length > 0 || (state.barcodeQueue || []).length > 0;
        let needFetch = true;
        if (hasLocalData && lastSupabaseUpdatedAt) {
          try {
            const srvTs = await fetchSupabaseUpdatedAt();
            if (srvTs && srvTs === lastSupabaseUpdatedAt) needFetch = false;
          } catch {}
        }
        if (needFetch) {
          const serverSnap = await fetchSupabaseSnapshot();
          merged = mergeSnapshots(serverSnap, merged);
          preferCloudPhotos(merged, serverSnap);
        }
        await offloadSnapshotMedia(merged);
        await upsertSupabaseSnapshot(merged);
        applyMergedSnapshot(merged);
      } else {
        const endpoint = getSyncEndpointUrl();
        const res = await fetchWithTimeout(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            updatedAt: new Date().toISOString(),
            queue: state.syncQueue,
            snapshot: buildSnapshot(),
          }),
        }, 60000);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json().catch(() => null);
        if (mode === 'local-lan') {
          lanReachable = true;
          lanCloudOnline = Boolean(data && data.cloudOnline);
        }
        if (data && data.snapshot) applyMergedSnapshot(data.snapshot);
      }
      state.syncQueue = [];
      pendingPushRetry = false;
      lastSyncedAt = new Date().toISOString();
      await persistState();
      updateNetUI();
      if (!silent) toast(mode === 'local-lan' ? 'تمت المزامنة بنجاح عبر الشبكة المحلية' : 'تمت المزامنة بنجاح مع جميع الأجهزة', 'success');
      return true;
    } catch (err) {
      if (mode === 'local-lan') { lanReachable = false; updateNetUI(); }
      if (!silent) toast(`تعذر الاتصال بالخادم (${err.message}) — العمليات محفوظة محلياً`, 'error');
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
    if ((isOnline() || getActiveSyncMode() === 'local-lan') && !simOffline && hasSync) {
      if (pushDebounceTimer) clearTimeout(pushDebounceTimer);
      pushDebounceTimer = setTimeout(() => {
        pushDebounceTimer = null;
        pushSyncToServer(true);
      }, 700);
    }
  }

  function updateNetUI() {
    const mode = getActiveSyncMode();
    const on = isOnline();
    const cnt = state ? state.syncQueue.length : 0;
    const synced = mode !== 'none';
    let full = '';
    let short = '';
    if (mode === 'local-lan') {
      if (on) {
        full = cnt > 0
          ? `متصل بالشبكة المحلية · جاري مزامنة ${cnt} عملية`
          : (lanCloudOnline ? 'متصل بالشبكة المحلية + السحابة تلقائياً' : 'متصل بالشبكة المحلية (بدون إنترنت — المزامنة شغّالة)');
        short = cnt > 0 ? `محلية · ${cnt} معلّق` : (lanCloudOnline ? 'محلية + سحابة' : 'شبكة محلية');
      } else {
        full = `انقطع الاتصال بخادم الشبكة المحلية · العمليات المعلقة: ${cnt}`;
        short = `أوفلاين · ${cnt} معلّق`;
      }
    } else {
      full = on
        ? (cnt > 0 ? `متصل بالسحابة · جاري مزامنة ${cnt} عملية` : (synced ? 'متصل ومتزامن بين جميع الأجهزة' : 'متصل بالشبكة · العمليات المعلقة: 0'))
        : `وضع بدون إنترنت · العمليات المعلقة: ${cnt}`;
      short = on
        ? (cnt > 0 ? `متصل · ${cnt} معلّق` : (synced ? 'متصل · متزامن' : 'متصل · 0 معلّق'))
        : `أوفلاين · ${cnt} معلّق`;
    }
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

  let versionBannerShown = false;
  let updatingAppNow = false;

  async function forceAppUpdate(silent = false) {
    if (updatingAppNow) return;
    if (!isOnline()) {
      if (!silent) toast('لا يوجد اتصال بالإنترنت حالياً — اتصل ثم اضغط تحديث.', 'warning');
      return;
    }
    updatingAppNow = true;
    if (!silent) toast('جاري جلب أحدث نسخة بدون حذف بياناتك...', 'success');
    try {
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.filter((k) => k !== 'fursa-media-v1').map((k) => caches.delete(k)));
      }
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister().catch(() => {})));
      }
    } catch {}
    try {
      const nextUrl = new URL(location.href);
      nextUrl.searchParams.set('v', String(Date.now()));
      location.replace(nextUrl.toString());
    } catch {
      location.reload();
    }
  }

  let pendingAutoUpdate = false;
  const FORCE_UPD_SEEN_KEY = 'fursa_wms_last_force_upd_nonce';
  const AUTO_UPD_VER_KEY = 'fursa_wms_auto_upd_ver';

  function maybeRunPendingAutoUpdate() {
    if (!pendingAutoUpdate || updatingAppNow || !isOnline()) return;
    if (isEditingForm()) return;
    pendingAutoUpdate = false;
    toast('جاري التحديث التلقائي لأحدث نسخة (بياناتك محفوظة)...', 'success');
    setTimeout(() => forceAppUpdate(true), 600);
  }

  function checkRemoteForceUpdate() {
    const nonce = state && state.forceUpdateNonce ? String(state.forceUpdateNonce) : '';
    if (!nonce || updatingAppNow || !isOnline()) return;
    let seen = '';
    try { seen = localStorage.getItem(FORCE_UPD_SEEN_KEY) || ''; } catch {}
    if (seen === nonce) return;
    try { localStorage.setItem(FORCE_UPD_SEEN_KEY, nonce); } catch {}
    if (isEditingForm()) {
      pendingAutoUpdate = true;
      toast('طلب المدير تحديث التطبيق — سيتم التحديث تلقائياً بعد حفظ النموذج.', 'warning');
      return;
    }
    toast('🔄 جاري تحديث التطبيق تلقائياً بناءً على طلب الإدارة...', 'success');
    setTimeout(() => forceAppUpdate(true), 700);
  }

  async function triggerRemoteForceUpdateAll() {
    if (!hasPerm('manage_users')) return;
    if (!confirm('هل تريد إرسال أمر تحديث تلقائي لجميع أجهزة الموظفين المتصلة؟\n\nلن تُحذف أي بيانات أو صور أو تسجيل دخول — فقط جلب أحدث نسخة من التطبيق.')) return;
    const now = new Date().toISOString();
    const nonce = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    state.forceUpdateAt = now;
    state.forceUpdateNonce = nonce;
    try { localStorage.setItem(FORCE_UPD_SEEN_KEY, nonce); } catch {}
    queueOp('أمر تحديث تلقائي لجميع الأجهزة');
    await persistState();
    const ok = await pushSyncToServer(true);
    toast(
      ok
        ? 'تم إرسال أمر التحديث لكل الأجهزة ✓ (الأجهزة المفتوحة ستحدّث تلقائياً خلال ثوانٍ)'
        : 'تم حفظ الأمر محلياً — سيصل عند عودة الإنترنت',
      ok ? 'success' : 'warning'
    );
  }

  async function checkServerVersion() {
    if (!isOnline() || updatingAppNow) return;
    try {
      const res = await fetch(`./version.json?_t=${Date.now()}`, { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      const srvVer = Number(data && data.version);
      if (!srvVer || srvVer <= APP_VERSION) return;
      const label = data.label || `v${srvVer}`;
      const loginBtn = document.getElementById('login-update-btn');
      if (loginBtn) loginBtn.textContent = `↻ تحديث إلى ${label}`;
      const banner = document.getElementById('version-update-banner');
      if (banner && !versionBannerShown) {
        versionBannerShown = true;
        banner.innerHTML = `<span>يتوفر تحديث جديد للتطبيق (${esc(label)}) — جاري التحديث التلقائي...</span><button type="button">تحديث الآن</button>`;
        banner.classList.remove('hidden');
        banner.onclick = () => forceAppUpdate(false);
        banner.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') forceAppUpdate(false); };
      }
      let alreadyTried = '';
      try { alreadyTried = sessionStorage.getItem(AUTO_UPD_VER_KEY) || ''; } catch {}
      if (alreadyTried !== String(srvVer)) {
        try { sessionStorage.setItem(AUTO_UPD_VER_KEY, String(srvVer)); } catch {}
        if (isEditingForm()) {
          pendingAutoUpdate = true;
        } else {
          toast(`يتوفر تحديث جديد (${label}) — جاري التحديث تلقائياً...`, 'success');
          setTimeout(() => forceAppUpdate(true), 900);
        }
      }
    } catch {}
  }

  /* ---------- v47: Connected Devices & Live Presence Monitor (Admin Only) ---------- */
  const SUPABASE_PRESENCE_ROW_ID = 'presence';
  const VIEW_LABELS_AR = {
    home: 'القائمة الرئيسية',
    ops: '1- العمليات',
    'today-invoices': 'فواتير المخازن',
    'add-invoice': 'إضافة فاتورة',
    'receive-invoice': 'تفاصيل/استلام فاتورة',
    returns: 'المردودات',
    receive: '2- استلام المشرفين',
    'data-entry': '3- الإدخال',
    'users-perms': '4- المستخدمين والصلاحيات',
    reports: '5- التقارير',
    'requested-items': '6- الأصناف المطلوبة',
    'barcode-print': '7- طباعة الباركود',
    'print-queue': '8- الطباعة',
    'offer-sheets': '9- أوراق العرض',
    'admin-messages': '10- رسائل الإدارة',
    'eval-hub': '11- تقييم الأداء',
    'item-photography': '12- تصوير الأصناف',
    'admin-system': '13- إدارة النظام',
    'daily-coding': '5- الأعمال بالأجر اليومي',
    'hall-monitor': '7- متابعة الصالة',
    'maintenance-tools': '6- العدد والصيانة',
    'hub-warehouse': '1- المخازن',
    'hub-entry-photo': '2- الإدخال والتصوير',
    'hub-supervisors': '3- قسم المشرفين والتقييم',
    'hub-barcode': '4- طباعة الباركود',
    'hub-hall-monitor': '7- متابعة الصالة',
    'hub-admin': '8- إدارة النظام والتقارير',
    'hub-my-work': 'مهامي وصلاحياتي',
    'violations': '3- سجل المخالفات والتنبيهات',
    'staff-rewards': '8- الترقيات والحوافز والتدريب',
    'floor-transfers': 'نزول البضاعة للصالة',
    'dispatch-orders': 'أوامر التشفير والإنزال المعتمدة',
  };

  function detectDeviceLabel() {
    const ua = String(navigator.userAgent || '');
    let os = 'جهاز';
    if (/iPhone/i.test(ua)) os = 'iPhone';
    else if (/iPad/i.test(ua)) os = 'iPad';
    else if (/Android/i.test(ua)) os = 'Android';
    else if (/Windows/i.test(ua)) os = 'كمبيوتر Windows';
    else if (/Macintosh|Mac OS/i.test(ua)) os = 'كمبيوتر Mac';
    else if (/Linux/i.test(ua)) os = 'Linux';
    const br = /Edg\//i.test(ua) ? 'Edge'
      : (/Chrome|CriOS/i.test(ua) ? 'Chrome'
        : (/Safari/i.test(ua) ? 'Safari' : (/Firefox|FxiOS/i.test(ua) ? 'Firefox' : '')));
    return br ? `${os} · ${br}` : os;
  }

  function fmtRelativeAgo(iso) {
    if (!iso) return 'غير مسجّل';
    const ms = Date.now() - new Date(iso).getTime();
    if (!Number.isFinite(ms) || ms < 0) return 'الآن';
    const sec = Math.floor(ms / 1000);
    if (sec < 45) return 'الآن';
    const min = Math.floor(sec / 60);
    if (min < 60) return `منذ ${fmtNum(min)} د`;
    const hr = Math.floor(min / 60);
    if (hr < 24) return `منذ ${fmtNum(hr)} س`;
    const d = Math.floor(hr / 24);
    return `منذ ${fmtNum(d)} يوم`;
  }

  function presenceStatusOf(iso) {
    if (!iso) return 'offline';
    const min = (Date.now() - new Date(iso).getTime()) / 60000;
    if (min <= 2.5) return 'online';
    if (min <= 12) return 'idle';
    return 'offline';
  }

  let presenceDebounceTimer = null;
  let lastPresenceSentAt = 0;

  const safePresenceKey = (uidVal) => String(uidVal || 'u').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 48);

  async function fetchPresenceMap() {
    if (getActiveSyncMode() !== 'supabase' || !isOnline() || simOffline) return {};
    try {
      const listRes = await fetchWithTimeout(`${SUPABASE_URL}/storage/v1/object/list/${SUPABASE_MEDIA_BUCKET}`, {
        method: 'POST',
        headers: supabaseHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ prefix: '_presence', limit: 100 }),
        cache: 'no-store',
      }, 12000);
      if (!listRes.ok) return {};
      const files = await listRes.json();
      const map = {};
      const targets = (Array.isArray(files) ? files : []).filter((f) => f && f.name && f.name.endsWith('.json') && f.name !== 'state.json');
      const ts = Date.now();
      await Promise.all(targets.map(async (f) => {
        try {
          const pubUrl = `${SUPABASE_URL}/storage/v1/object/public/${SUPABASE_MEDIA_BUCKET}/_presence/${encodeURIComponent(f.name)}?t=${ts}`;
          const r = await fetchWithTimeout(pubUrl, { cache: 'no-store' }, 10000);
          if (!r.ok) return;
          const obj = await r.json();
          if (obj && obj.userId) map[obj.userId] = obj;
        } catch {}
      }));
      return map;
    } catch { return {}; }
  }

  async function sendPresenceHeartbeat(force = false) {
    if (!currentUser || getActiveSyncMode() !== 'supabase' || !isOnline() || simOffline) return;
    if (document.visibilityState !== 'visible' && !force) return;
    const nowMs = Date.now();
    if (!force && nowMs - lastPresenceSentAt < 25000) return;
    lastPresenceSentAt = nowMs;
    try {
      const entry = {
        userId: currentUser.id,
        name: currentUser.name || '',
        roleName: getRole(currentUser.roleId).name || '',
        device: detectDeviceLabel(),
        view: VIEW_LABELS_AR[activeView] || activeView || 'الرئيسية',
        version: APP_VERSION,
        lastSeenAt: new Date(nowMs).toISOString(),
      };
      const fileName = `${safePresenceKey(currentUser.id)}.json`;
      const endpoint = `${SUPABASE_URL}/storage/v1/object/${SUPABASE_MEDIA_BUCKET}/_presence/${fileName}`;
      await fetchWithTimeout(endpoint, {
        method: 'POST',
        headers: supabaseHeaders({
          'Content-Type': 'application/json',
          'x-upsert': 'true',
          'cache-control': '0',
        }),
        body: JSON.stringify(entry),
      }, 12000);
    } catch {}
  }

  function schedulePresenceUpdate() {
    if (!currentUser || getActiveSyncMode() !== 'supabase' || !isOnline() || simOffline) return;
    if (presenceDebounceTimer) clearTimeout(presenceDebounceTimer);
    presenceDebounceTimer = setTimeout(() => {
      presenceDebounceTimer = null;
      sendPresenceHeartbeat(false);
    }, 6000);
  }

  async function openDevicesMonitorModal() {
    if (!hasPerm('manage_users')) return;
    const renderBody = (map, loading = false) => {
      const activeUsers = (state.users || []).filter((u) => u && u.active !== false);
      const rows = activeUsers.map((u) => {
        const p = map[u.id] || null;
        const st = p ? presenceStatusOf(p.lastSeenAt) : 'offline';
        return { u, p, st };
      }).sort((a, b) => {
        const ord = { online: 0, idle: 1, offline: 2 };
        if (ord[a.st] !== ord[b.st]) return ord[a.st] - ord[b.st];
        return String(b.p?.lastSeenAt || '').localeCompare(String(a.p?.lastSeenAt || ''));
      });
      const onlineCnt = rows.filter((r) => r.st === 'online').length;
      const idleCnt = rows.filter((r) => r.st === 'idle').length;
      const oldVerCnt = rows.filter((r) => r.p && Number(r.p.version || 0) < APP_VERSION).length;
      return `
        <div class="presence-summary-bar">
          <span class="badge badge-success tabular">🟢 متصل: ${fmtNum(onlineCnt)}</span>
          <span class="badge badge-warning tabular">🟡 خامل: ${fmtNum(idleCnt)}</span>
          <span class="badge badge-neutral tabular">⚪ غير متصل: ${fmtNum(rows.length - onlineCnt - idleCnt)}</span>
          ${oldVerCnt > 0 ? `<span class="badge badge-red tabular">⚠ نسخة قديمة: ${fmtNum(oldVerCnt)}</span>` : ''}
          <div style="display:flex;gap:6px;flex-wrap:wrap;width:100%;margin-top:4px">
            <button type="button" class="btn btn-primary btn-xs" id="dm-force-upd-all">🔄 تحديث جميع الأجهزة الآن</button>
            <button type="button" class="btn btn-outline btn-xs" id="dm-refresh-btn">↻ تحديث القائمة</button>
          </div>
        </div>
        ${loading
          ? `<div class="empty-state">جاري جلب حالة الأجهزة المتصلة الآن...</div>`
          : `<div class="presence-card-grid">
              ${rows.map(({ u, p, st }) => {
                const stTxt = st === 'online' ? 'متصل الآن' : (st === 'idle' ? 'خامل' : 'غير متصل');
                const verNum = Number(p?.version || 0);
                const verOld = verNum > 0 && verNum < APP_VERSION;
                return `
                  <div class="presence-card ${st === 'online' ? 'is-online' : (st === 'idle' ? 'is-idle' : '')}">
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px">
                      <div style="display:flex;align-items:center;gap:7px;font-weight:800;font-size:14px;min-width:0">
                        <span class="presence-dot ${st}"></span>
                        <span>${esc(u.name)}</span>
                      </div>
                      ${verNum > 0 ? `<span class="badge ${verOld ? 'badge-red' : 'badge-success'} tabular">v${verNum}</span>` : `<span class="badge badge-neutral">—</span>`}
                    </div>
                    <div class="muted" style="font-size:12px">${esc(getRole(u.roleId).name)} (${esc(u.userNo)}) · <strong>${stTxt}</strong></div>
                    ${p ? `
                      <div style="font-size:12px;color:var(--text-main)">📱 ${esc(p.device || 'جهاز غير معروف')}</div>
                      <div style="font-size:12px;color:var(--text-secondary)">📍 آخر شاشة: <strong>${esc(p.view || 'الرئيسية')}</strong></div>
                      <div class="muted" style="font-size:11.5px">🕒 آخر نشاط: ${esc(fmtRelativeAgo(p.lastSeenAt))}</div>
                    ` : `<div class="muted" style="font-size:11.5px">لم يُسجّل اتصال من النسخة الجديدة بعد</div>`}
                  </div>`;
              }).join('')}
            </div>`}
      `;
    };
    const root = document.getElementById('modal-root');
    if (!root) return;
    let alive = true;
    const closeDm = () => {
      alive = false;
      root.innerHTML = '';
    };
    const renderShell = (map, loading = false) => {
      root.innerHTML = `
        <div class="modal-backdrop" id="dm-backdrop">
          <div class="modal dm-modal-box" style="max-width:720px;width:100%">
            <div class="modal-header" style="gap:8px">
              <h3 class="modal-title" style="min-width:0">الأجهزة المتصلة الآن</h3>
              <button type="button" class="btn btn-outline btn-xs" id="dm-x-btn">✕</button>
            </div>
            <div class="modal-body" id="dm-body" style="max-height:74vh;overflow-y:auto;overflow-x:hidden">${renderBody(map, loading)}</div>
            <div class="modal-footer">
              <button type="button" class="btn btn-outline" id="dm-close-btn">إغلاق</button>
            </div>
          </div>
        </div>`;
      root.querySelector('#dm-x-btn').onclick = closeDm;
      root.querySelector('#dm-close-btn').onclick = closeDm;
      root.querySelector('#dm-backdrop').onclick = (e) => { if (e.target.id === 'dm-backdrop') closeDm(); };
      bindBtns();
    };
    const bindBtns = () => {
      const mBody = root.querySelector('#dm-body');
      if (!mBody) return;
      const rf = mBody.querySelector('#dm-refresh-btn');
      if (rf) rf.onclick = async () => {
        mBody.innerHTML = renderBody({}, true);
        bindBtns();
        await sendPresenceHeartbeat(true);
        const m = await fetchPresenceMap();
        if (alive && root.querySelector('#dm-body')) {
          root.querySelector('#dm-body').innerHTML = renderBody(m, false);
          bindBtns();
        }
      };
      const fu = mBody.querySelector('#dm-force-upd-all');
      if (fu) fu.onclick = () => triggerRemoteForceUpdateAll();
    };
    renderShell({}, true);
    await sendPresenceHeartbeat(true);
    const map = await fetchPresenceMap();
    if (alive && root.querySelector('#dm-body')) {
      root.querySelector('#dm-body').innerHTML = renderBody(map, false);
      bindBtns();
    }
  }

  /* ---------- v47: WhatsApp Image Share Helper ---------- */
  async function shareImageToWhatsApp({ imgUrl = '', title = 'مركز فرصة للتخفيضات', text = '' } = {}) {
    const cleanText = String(text || '').trim();
    const isHttp = /^https?:\/\//i.test(imgUrl || '');
    // Try native Web Share with actual image file (best experience on iPhone/Android -> WhatsApp)
    if (imgUrl && typeof navigator !== 'undefined' && typeof navigator.share === 'function' && typeof File === 'function') {
      try {
        const parsed = await fetchPhotoBytes(imgUrl);
        if (parsed && parsed.bytes) {
          const fname = `fursa-${Date.now()}.${parsed.ext || 'jpg'}`;
          const file = new File([parsed.bytes], fname, { type: parsed.mime || 'image/jpeg' });
          if (!navigator.canShare || navigator.canShare({ files: [file] })) {
            await navigator.share({ title, text: cleanText, files: [file] });
            return;
          }
        }
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }
    // Fallback: open WhatsApp directly with formatted caption + public image link
    const fullText = [cleanText, isHttp ? `📷 الصورة:\n${imgUrl}` : ''].filter(Boolean).join('\n\n');
    const waUrl = `https://wa.me/?text=${encodeURIComponent(fullText || title)}`;
    window.open(waUrl, '_blank', 'noopener');
    if (imgUrl && !isHttp) toast('تم فتح واتساب — الصورة محلية، شاركها من تطبيق الجوال بعد المزامنة.', 'warning');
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
    requested: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><line x1="9" y1="12" x2="15" y2="12"/><line x1="9" y1="16" x2="13" y2="16"/></svg>',
    barcode: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3 5v14"/><path d="M7 5v14"/><path d="M10 5v14"/><path d="M14 5v14"/><path d="M17 5v14"/><path d="M21 5v14"/></svg>',
    printer: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>',
    offer: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg>',
    entry: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>',
    users: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
    reports: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>',
    msg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
    trophy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>',
    camera: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>',
    building: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="2" width="16" height="20" rx="2"/><line x1="9" y1="6" x2="9" y2="6.01"/><line x1="15" y1="6" x2="15" y2="6.01"/><line x1="9" y1="10" x2="9" y2="10.01"/><line x1="15" y1="10" x2="15" y2="10.01"/><line x1="9" y1="14" x2="9" y2="14.01"/><line x1="15" y1="14" x2="15" y2="14.01"/><path d="M9 22v-4h6v4"/></svg>',
    checklist: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/><line x1="7" y1="10" x2="8" y2="10"/><line x1="7" y1="15" x2="13" y2="15"/></svg>',
    wrench: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>',
  };

  const TOOL_STATUSES = [
    { key: 'excellent', label: 'ممتازة / جاهزة', cls: 'badge-success' },
    { key: 'good', label: 'جيدة', cls: 'badge-info' },
    { key: 'needs_repair', label: 'تحتاج صيانة', cls: 'badge-warning' },
    { key: 'broken', label: 'تالفة / خارج الخدمة', cls: 'badge-red' },
  ];
  const maintState = {
    tab: 'tools', // tools | logs
    filter: 'all', // all | available | out
    logFilter: 'all', // all | open | returned
    q: '',
    logQ: '',
  };
  const maintToolDraft = {
    name: '',
    code: '',
    status: 'excellent',
    photo: '',
  };
  const hmCoachState = { idx: 0, expanded: false };

  const photoHubState = { tab: 'pending', q: '', openedId: null };
  const photoItemDraft = { itemNo: '1', name: '', qty: '', cost: '', groupId: '', photo: '' };
  const adminSysState = {
    tab: 'dashboard', // dashboard | staff | org
    staffQ: '',
    staffGroup: 'all',
    staffStatus: 'all',
    dcFrom: todayISO(),
    dcTo: todayISO(),
    dcSup: 'all',
    dcQ: '',
    dcPreset: 'today', // today | week | month | all | custom
  };
  const dailyCodingDraft = {
    supervisorName: '',
    date: todayISO(),
    workerName: '',
    itemName: '',
    qty: '',
  };
  const DAMAGE_REASON_TYPES = [
    'واصل من المخزن / المورد',
    'نقل أو عرض داخلي',
    'تلف زبون',
    'سبب آخر',
  ];
  const hallMonitorState = {
    tab: 'tasks', // tasks | damages | suggestions
    date: todayISO(),
    period: 'today', // today | week | month | all
    dmgPreset: 'today', // today | week | month | all | custom
    dmgFrom: todayISO(),
    dmgTo: todayISO(),
    dmgGroup: 'all',
    dmgReasonType: 'all',
    dmgQ: '',
    sugStatus: 'all',
    sugType: 'all',
    sugQ: '',
  };
  const SUGGESTION_TYPES = [
    'تطوير العمل',
    'تقليل التالف',
    'الترتيب والعرض',
    'المخازن والإنزال',
    'تحفيز الموظفين',
    'أخرى',
  ];
  const SUGGESTION_STATUSES = [
    { key: 'new', label: 'جديد', cls: 'badge-warning' },
    { key: 'review', label: 'قيد الدراسة', cls: 'badge-info' },
    { key: 'approved', label: 'تم الاعتماد ✓', cls: 'badge-success' },
    { key: 'declined', label: 'مؤجل / مرفوض', cls: 'badge-neutral' },
  ];
  const suggestionDraft = {
    senderName: '',
    groupId: '',
    type: SUGGESTION_TYPES[0],
    text: '',
  };
  const damagedDraft = {
    groupId: '',
    date: todayISO(),
    itemName: '',
    qty: '1',
    reasonType: DAMAGE_REASON_TYPES[0],
    reason: '',
    photo: '',
  };
  const hmCardDrafts = {}; // key -> { assigneeName, checks: [{ task, status, reason }] }

  let usersPermsTab = 'users'; // users | permissions
  let opsMenuOpen = false;
  const msgState = { tab: 'active' }; // active | archived | all
  const msgDraft = { type: 'task', targetType: 'all', targetGroupId: '', targetUserId: '', isPublicPraise: true, title: '', body: '', expiresAt: '' };
  const evalState = { tab: 'rate', groupFilter: 'all', logGroupFilter: 'all' };
  const evalForm = { date: todayISO(), employeeId: '', scores: {}, note: '' };
  let starsDisplayActive = false;
  let starsDisplayScope = 'all'; // 'all' or groupId
  let starsAutoRotate = true;
  let starsClockTimer = null;
  let starsRotateTimer = null;
  let starsSyncTimer = null;
  let starsWakeLock = null;
  const dataEntryState = { docType: 'invoices', statusTab: 'pending', retStatusTab: 'pending', supplier: '', date: '', openedId: null };
  let entryReportFilter = 'ALL'; // ALL | DONE | PENDING
  const reqState = { tab: 'pending', q: '', section: 'all', groupId: 'all' };
  const reqDraft = { groupId: '', section: '', name: '', descNo: '', qty: '1', note: '', photo: '' };
  let receiveGroupFilter = 'all';
  let receiveViewMode = 'folders';
  let receiveOpenedInvoiceKey = null;
  let receiveFolderSearch = '';
  const bcState = { tab: 'pending', q: '' };
  const pqState = { tab: 'pending', q: '' };
  const bcDraft = { barcode: '', name: '', price: '', copies: '1', empFingerprint: '', photo: '' };
  const offerDraft = {
    templateId: 'classic-red',
    price: '1900',
    oldPrice: '2500',
    oldPriceLabel: 'السعر السابق',
    price2: '',
    headline: 'تخفيضات',
    sublabel: 'فقط بـ',
    itemNote: '',
    size: 'a4', // a4 | a5 | 2up
    copies: '1',
    customY: 78,
    customSize: 60,
    customColor: '#ffffff',
    customBg: 'red', // none | red | white | gold | dark
    customWidth: 74,
  };
  const THERMAL_SIZES = [
    { key: '40x25', w: 40, h: 25, label: '40 × 25 مم' },
    { key: '38x25', w: 38, h: 25, label: '38 × 25 مم' },
    { key: '40x30', w: 40, h: 30, label: '40 × 30 مم' },
    { key: '50x25', w: 50, h: 25, label: '50 × 25 مم' },
    { key: '50x30', w: 50, h: 30, label: '50 × 30 مم' },
  ];
  const thermalPrefs = {
    sizeKey: (() => { try { return localStorage.getItem('forsah_thermal_size') || '40x25'; } catch { return '40x25'; } })(),
    showDate: (() => { try { return localStorage.getItem('forsah_thermal_show_dt') !== '0'; } catch { return true; } })(),
  };
  const getThermalSize = () => THERMAL_SIZES.find((s) => s.key === thermalPrefs.sizeKey) || THERMAL_SIZES[0];

  /* ---------- Top Bar Navigation (hidden on home numbered menu; slim single-row strip on sub-screens) ---------- */
  function renderTopNav() {
    const opsActive = activeView === 'ops' || activeView === 'add-invoice' || activeView === 'receive-invoice' || activeView === 'returns' || activeView === 'today-invoices';

    const nav = document.getElementById('top-nav-tabs');
    const sub = document.getElementById('ops-submenu');
    if (sub) { sub.classList.add('hidden'); sub.innerHTML = ''; }

    if (activeView === 'home') {
      nav.classList.add('hidden');
      nav.innerHTML = '';
      return;
    }

    const { hubs, flatItems, myWorkHub } = buildHubsData();
    const isAdminUser = hasPerm('manage_users');
    const backIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>';
    const homeIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9.5L12 3l9 6.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>';

    const tabs = [
      { id: '__back__', label: 'رجوع', icon: backIcon, active: false, isBack: true },
      { id: 'home', label: 'الرئيسية', icon: homeIcon, active: false },
    ];
    if (flatItems.length <= 3) {
      flatItems.forEach((it, idx) => {
        const isAct = it.id === 'ops'
          ? opsActive
          : (it.hmTab ? (activeView === it.id && hallMonitorState.tab === it.hmTab) : (it.evTab ? (activeView === it.id && evalState.tab === it.evTab) : (it.deDoc ? (activeView === it.id && dataEntryState.docType === it.deDoc) : activeView === it.id)));
        tabs.push({
          idx,
          direct: true,
          id: it.id,
          label: it.badge > 0 ? `${it.title} (${fmtNum(it.badge)})` : it.title,
          icon: it.icon,
          active: isAct,
        });
      });
    } else if (!isAdminUser && myWorkHub) {
      tabs.push({
        id: 'hub-my-work',
        direct: false,
        label: myWorkHub.badge > 0 ? `${myWorkHub.title} (${fmtNum(myWorkHub.badge)})` : myWorkHub.title,
        icon: myWorkHub.icon,
        active: activeView === 'hub-my-work',
      });
    } else {
      for (const h of hubs) {
        const isAct = activeView === h.id || h.items.some((x) =>
          !x.action && (
            (x.id === 'ops' && opsActive) ||
            (x.id === 'today-invoices' && (activeView === 'today-invoices' || activeView === 'receive-invoice')) ||
            (x.hmTab ? (activeView === x.id && hallMonitorState.tab === x.hmTab) : x.id === activeView)
          )
        );
        tabs.push({
          id: h.id,
          direct: false,
          label: h.badge > 0 ? `${h.title} (${fmtNum(h.badge)})` : h.title,
          icon: h.icon,
          active: isAct,
        });
      }
    }

    nav.classList.remove('hidden');
    nav.innerHTML = tabs.map((t, i) => `
      <button type="button" class="top-nav-btn ${t.active ? 'active' : ''}" data-tidx="${i}">
        ${t.icon}
        <span>${esc(t.label)}</span>
      </button>`).join('');

    nav.querySelectorAll('[data-tidx]').forEach((b) => {
      b.onclick = () => {
        opsMenuOpen = false;
        const t = tabs[Number(b.dataset.tidx)];
        if (!t) return;
        if (t.isBack) { goBack(); return; }
        if (t.direct) activateHubItem(flatItems[t.idx]);
        else go(t.id);
      };
    });
  }

  function startReceiveInvoice(invId) {
    if (!canReceiveInvoice()) { toast('ليس لديك صلاحية استلام الفاتورة', 'warning'); return; }
    const inv = state.invoices.find((i) => i.id === invId);
    if (!inv) { toast('لم يتم العثور على الفاتورة', 'error'); return; }
    resetDraftInv(inv);
    go('receive-invoice');
  }

  const canRevertInvoice = () => canReceiveInvoice() || hasPerm('data_entry') || hasPerm('manage_users');

  function openDeleteInvoiceModal(invId, onDone) {
    if (!canDeleteRecords()) { toast('ليس لديك صلاحية حذف الفواتير', 'warning'); return; }
    const inv = state.invoices.find((i) => i.id === invId);
    if (!inv) return;
    if (!Array.isArray(state.deletedInvoiceIds)) state.deletedInvoiceIds = [];
    if (!Array.isArray(state.deletedItemIds)) state.deletedItemIds = [];
    if (!Array.isArray(state.deletedReceiptIds)) state.deletedReceiptIds = [];

    const invItems = state.items.filter((x) => x.invoiceId === inv.id);
    const invItemIds = new Set(invItems.map((x) => x.id));
    const linkedReceipts = (state.receipts || []).filter((r) => invItemIds.has(r.itemId));
    const linkedReturns = (state.returns || []).filter((rt) => invItemIds.has(rt.itemId) || (rt.invoiceNo && rt.invoiceNo === inv.invoiceNo && rt.supplierName === inv.supplierName));
    const isRecv = invStatus(inv) === 'received';

    const root = document.getElementById('modal-root');
    root.innerHTML = `<div class="modal-backdrop"><div class="modal">
      <div class="modal-header">
        <h3 style="color:var(--brand-red-dark)">🗑 حذف الفاتورة نهائياً</h3>
        <button type="button" class="btn btn-outline btn-xs" id="di-x">✕</button>
      </div>
      <div class="modal-body">
        <div class="receive-summary-bar" style="margin-bottom:12px">
          <div class="receive-summary-item"><small>رقم الفاتورة</small><strong class="tabular" style="color:var(--brand-red-dark)">${esc(inv.invoiceNo)}</strong></div>
          <div class="receive-summary-item"><small>المورد</small><strong>${esc(inv.supplierName)}</strong></div>
          <div class="receive-summary-item"><small>الحالة</small><strong>${isRecv ? 'مستلمة' : 'غير مستلمة'}</strong></div>
          <div class="receive-summary-item"><small>الأصناف</small><strong class="tabular">${fmtNum(invItems.length)}</strong></div>
        </div>
        <div class="notice-box" style="background:#fef2f2;border-color:#fecaca;color:#991b1b">
          <strong>تحذير:</strong> سيتم حذف هذه الفاتورة وجميع أصنافها (${fmtNum(invItems.length)}) وسجلات استلامها (${fmtNum(linkedReceipts.length)}) من جميع الأجهزة نهائياً ولا يمكن التراجع عن الحذف.
          ${linkedReturns.length > 0 ? `<div style="margin-top:6px">ملاحظة: توجد <strong>${fmtNum(linkedReturns.length)}</strong> سجلات مرتجعات مرتبطة بها — ستبقى محفوظة في شاشة المرتجعات لمتابعة التسليم للتاجر.</div>` : ''}
        </div>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-outline" id="di-cancel">إلغاء</button>
        <button type="button" class="btn btn-primary" style="background:#b91c1c" id="di-confirm">🗑 نعم، احذف الفاتورة</button>
      </div>
    </div></div>`;

    const close = () => { root.innerHTML = ''; };
    root.querySelector('#di-x').onclick = close;
    root.querySelector('#di-cancel').onclick = close;
    root.querySelector('#di-confirm').onclick = async () => {
      if (!state.deletedInvoiceIds.includes(inv.id)) state.deletedInvoiceIds.push(inv.id);
      for (const it of invItems) if (!state.deletedItemIds.includes(it.id)) state.deletedItemIds.push(it.id);
      for (const rc of linkedReceipts) if (!state.deletedReceiptIds.includes(rc.id)) state.deletedReceiptIds.push(rc.id);
      state.invoices = state.invoices.filter((x) => x.id !== inv.id);
      state.items = state.items.filter((x) => x.invoiceId !== inv.id);
      state.receipts = (state.receipts || []).filter((r) => !invItemIds.has(r.itemId));
      queueOp(`حذف فاتورة ${inv.invoiceNo} — ${inv.supplierName}`);
      await persistState();
      close();
      toast(`تم حذف الفاتورة ${inv.invoiceNo} نهائياً`, 'warning');
      if (typeof onDone === 'function') onDone();
    };
  }

  async function confirmDeleteReturn(retId, onDone) {
    if (!canDeleteRecords()) { toast('ليس لديك صلاحية حذف المرتجعات', 'warning'); return; }
    const r = (state.returns || []).find((x) => x.id === retId);
    if (!r) return;
    if (!confirm(`هل تريد حذف المرتجع نهائياً؟\nالتاجر: ${r.supplierName}\nالصنف: ${r.itemName || ''}\nالكمية: ${r.qty}${r.barcode ? `\nالباركود: ${r.barcode}` : ''}`)) return;
    if (!Array.isArray(state.deletedReturnIds)) state.deletedReturnIds = [];
    const now = new Date().toISOString();
    if (r.deductedFromStock !== false && r.itemId) {
      const it = state.items.find((x) => x.id === r.itemId);
      if (it) {
        it.returnedQty = Math.max(0, Number(it.returnedQty || 0) - Number(r.qty || 0));
        it.remainingQty = Math.max(0, Number(it.initialQty || 0) - Number(it.receivedQty || 0) - it.returnedQty);
        it.updatedAt = now;
      }
    }
    if (!state.deletedReturnIds.includes(r.id)) state.deletedReturnIds.push(r.id);
    state.returns = (state.returns || []).filter((x) => x.id !== r.id);
    queueOp(`حذف مرتجع: ${r.supplierName} (${r.itemName || ''})`);
    await persistState();
    toast('تم حذف المرتجع وتحديث الرصيد', 'warning');
    if (typeof onDone === 'function') onDone();
  }

  async function confirmDeleteItem(itemId, onDone) {
    if (!canDeleteRecords()) { toast('ليس لديك صلاحية حذف الأصناف', 'warning'); return; }
    const it = state.items.find((x) => x.id === itemId);
    if (!it) return;
    if (!confirm(`هل تريد حذف الصنف «${it.name}» من الفاتورة ${it.invoiceNo || ''} نهائياً؟`)) return;
    if (!Array.isArray(state.deletedItemIds)) state.deletedItemIds = [];
    if (!Array.isArray(state.deletedReceiptIds)) state.deletedReceiptIds = [];
    const linkedRc = (state.receipts || []).filter((r) => r.itemId === it.id);
    for (const rc of linkedRc) if (!state.deletedReceiptIds.includes(rc.id)) state.deletedReceiptIds.push(rc.id);
    if (!state.deletedItemIds.includes(it.id)) state.deletedItemIds.push(it.id);
    state.items = state.items.filter((x) => x.id !== it.id);
    state.receipts = (state.receipts || []).filter((r) => r.itemId !== it.id);
    queueOp(`حذف صنف: ${it.name}`);
    await persistState();
    toast(`تم حذف الصنف «${it.name}»`, 'warning');
    if (typeof onDone === 'function') onDone();
  }

  async function confirmDeleteReceipt(rcId, onDone) {
    if (!canDeleteRecords()) { toast('ليس لديك صلاحية حذف سجلات الاستلام', 'warning'); return; }
    const rc = (state.receipts || []).find((x) => x.id === rcId);
    if (!rc) return;
    if (!confirm(`هل تريد حذف سجل استلام «${rc.itemName}» بكمية (${rc.qty}) وإرجاع الكمية للمخزن؟`)) return;
    if (!Array.isArray(state.deletedReceiptIds)) state.deletedReceiptIds = [];
    const now = new Date().toISOString();
    const it = state.items.find((x) => x.id === rc.itemId);
    if (it) {
      it.receivedQty = Math.max(0, Number(it.receivedQty || 0) - Number(rc.qty || 0));
      it.remainingQty = Math.max(0, Number(it.initialQty || 0) - it.receivedQty - Number(it.returnedQty || 0));
      it.supervisorConfirmed = it.receivedQty > 0;
      it.updatedAt = now;
    }
    if (!state.deletedReceiptIds.includes(rc.id)) state.deletedReceiptIds.push(rc.id);
    state.receipts = (state.receipts || []).filter((x) => x.id !== rc.id);
    queueOp(`حذف سجل استلام: ${rc.itemName} (${rc.qty})`);
    await persistState();
    toast('تم حذف سجل الاستلام وإرجاع الكمية للمخزون', 'warning');
    if (typeof onDone === 'function') onDone();
  }

  function openRevertInvoiceModal(invId, onDone) {
    if (!canRevertInvoice()) { toast('ليس لديك صلاحية استرجاع الفاتورة', 'warning'); return; }
    const inv = state.invoices.find((i) => i.id === invId);
    if (!inv || invStatus(inv) !== 'received') return;
    if (!Array.isArray(state.deletedItemIds)) state.deletedItemIds = [];

    const invItems = state.items.filter((x) => x.invoiceId === inv.id);
    const touchedIds = new Set();
    for (const r of (state.receipts || [])) if (r.itemId) touchedIds.add(r.itemId);
    for (const rt of (state.returns || [])) if (rt.itemId) touchedIds.add(rt.itemId);
    const touchedItems = invItems.filter((x) => touchedIds.has(x.id) || Number(x.receivedQty || 0) > 0 || Number(x.returnedQty || 0) > 0);
    const movableItems = invItems.filter((x) => !touchedItems.some((t) => t.id === x.id));
    const grpLbl = getGroupLabel(inv);

    const root = document.getElementById('modal-root');
    root.innerHTML = `<div class="modal-backdrop"><div class="modal">
      <div class="modal-header">
        <h3>↩ استرجاع الفاتورة إلى «غير مستلمة»</h3>
        <button type="button" class="btn btn-outline btn-xs" id="rv-x">✕</button>
      </div>
      <div class="modal-body">
        <div class="receive-summary-bar" style="margin-bottom:12px">
          <div class="receive-summary-item"><small>رقم الفاتورة</small><strong class="tabular" style="color:var(--brand-red-dark)">${esc(inv.invoiceNo)}</strong></div>
          <div class="receive-summary-item"><small>المورد</small><strong>${esc(inv.supplierName)}</strong></div>
          ${grpLbl ? `<div class="receive-summary-item"><small>المجموعة</small><strong>${esc(grpLbl)}</strong></div>` : ''}
          <div class="receive-summary-item"><small>الأصناف</small><strong class="tabular">${fmtNum(invItems.length)}</strong></div>
        </div>
        ${touchedItems.length > 0 ? `
          <div class="notice-box" style="margin-bottom:12px;background:#fef2f2;border-color:#fecaca;color:#991b1b">
            <strong>تنبيه مهم:</strong> يوجد <strong>${fmtNum(touchedItems.length)}</strong> صنف تم استلامه مسبقاً من مشرف قسم أو تسجيل مرتجع عليه؛ ستبقى هذه الأصناف محفوظة في سجل المخزون لحماية الأرصدة، بينما ستُحفظ بقية الأصناف (${fmtNum(movableItems.length)}) للتعديل عند إعادة الاستلام.
          </div>` : `
          <div class="notice-box" style="margin-bottom:12px">
            ستعود الفاتورة إلى مجلد <strong>«فواتير غير مستلمة»</strong> وتختفي مؤقتاً من <strong>«الإدخال»</strong>، مع <strong>الاحتفاظ بكل الأصناف والصور والمجموعة</strong> (${fmtNum(movableItems.length)} صنف) لتعديلها مباشرة عند إعادة الاستلام بدون إعادة التصوير من الصفر.
          </div>`}
        <div class="input-group">
          <label for="rv-note">سبب الاسترجاع / الملاحظة للتصحيح (اختياري)</label>
          <input id="rv-note" class="form-control" placeholder="مثال: خطأ في المجموعة / كمية ناقصة / صورة غير واضحة" />
        </div>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-outline" id="rv-cancel">إلغاء</button>
        <button type="button" class="btn btn-primary" id="rv-confirm">↩ تأكيد الاسترجاع إلى غير مستلمة</button>
      </div>
    </div></div>`;

    const close = () => { root.innerHTML = ''; };
    root.querySelector('#rv-x').onclick = close;
    root.querySelector('#rv-cancel').onclick = close;
    root.querySelector('#rv-confirm').onclick = async () => {
      const note = root.querySelector('#rv-note').value.trim();
      const now = new Date().toISOString();

      if (movableItems.length > 0) {
        const preservedDraft = movableItems.map((x, idx) => ({
          key: uid('d'),
          itemNo: x.itemNo || String(idx + 1),
          name: x.name || '',
          supplierName: x.supplierName || inv.supplierName || '',
          qty: Number(x.initialQty || x.qty || 1),
          cost: (x.unitCost !== null && x.unitCost !== undefined && x.unitCost !== '') ? Number(x.unitCost) : null,
          groupId: x.groupId || inv.groupId || '',
          groupName: x.groupName || inv.groupName || '',
          photo: x.photo || '',
        }));
        const prevSaved = Array.isArray(inv.savedDraftItems) ? inv.savedDraftItems : [];
        inv.savedDraftItems = [...prevSaved, ...preservedDraft];

        const removeIds = new Set(movableItems.map((x) => x.id));
        state.items = state.items.filter((x) => !removeIds.has(x.id));
        for (const id of removeIds) {
          if (!state.deletedItemIds.includes(id)) state.deletedItemIds.push(id);
        }
      }

      inv.status = 'pending';
      inv.entryStatus = 'pending';
      inv.entryDoneAt = '';
      inv.entryDoneByName = '';
      inv.receivedAt = '';
      inv.receivedByName = '';
      inv.revertedAt = now;
      inv.revertedByName = currentUser.name;
      inv.revertNote = note;
      inv.updatedAt = now;

      queueOp(`استرجاع الفاتورة ${inv.invoiceNo} إلى غير مستلمة${note ? ` (${note})` : ''}`);
      await persistState();
      close();
      toast(`تم استرجاع الفاتورة ${inv.invoiceNo} إلى «فواتير غير مستلمة» لتصحيح الاستلام`, 'warning');
      if (typeof onDone === 'function') onDone(inv);
    };
  }

  function openEditPendingInvoiceModal(invId, onDone) {
    if (!canReceiveInvoice() && !hasPerm('manage_users')) { toast('ليس لديك صلاحية تعديل الفاتورة', 'warning'); return; }
    const inv = state.invoices.find((i) => i.id === invId);
    if (!inv) return;
    const canPhoto = hasPerm('invoice_photo');
    let nextPhoto = inv.photo || '';
    const supplierOpts = getSuppliers().map((s) => `<option value="${esc(s)}"></option>`).join('');
    const root = document.getElementById('modal-root');

    const renderModal = () => {
      root.innerHTML = `<div class="modal-backdrop"><div class="modal">
        <div class="modal-header">
          <h3>✎ تعديل الفاتورة غير المستلمة</h3>
          <button type="button" class="btn btn-outline btn-xs" id="ep-x">✕</button>
        </div>
        <div class="modal-body">
          <div class="form-grid-2">
            <div class="input-group">
              <label for="ep-sup">اسم المورد *</label>
              <input id="ep-sup" list="ep-sup-list" class="form-control" value="${esc(inv.supplierName || '')}" />
              <datalist id="ep-sup-list">${supplierOpts}</datalist>
            </div>
            <div class="input-group">
              <label for="ep-no">رقم الفاتورة *</label>
              <input id="ep-no" class="form-control tabular" value="${esc(inv.invoiceNo || '')}" />
            </div>
            <div class="input-group">
              <label for="ep-cartons">عدد الكراتين *</label>
              <input id="ep-cartons" type="number" min="1" step="1" class="form-control tabular" value="${esc(inv.cartons ?? '')}" />
            </div>
            <div class="input-group">
              <label for="ep-date">تاريخ الوصول</label>
              <input id="ep-date" type="date" class="form-control tabular" value="${esc(inv.date || todayISO())}" />
            </div>
            ${canPhoto ? `
              <div class="input-group form-full">
                <label>صورة الفاتورة (اختياري)</label>
                <div class="photo-upload-box">
                  ${nextPhoto ? `<img src="${esc(nextPhoto)}" class="photo-upload-preview" />` : `<div class="item-thumb-ph" style="width:68px;height:68px">فاتورة</div>`}
                  <label class="file-btn">التقاط بالكاميرا<input type="file" accept="image/*" capture="environment" id="ep-cam" /></label>
                  <label class="file-btn">اختيار من المعرض<input type="file" accept="image/*" id="ep-file" /></label>
                  ${nextPhoto ? `<button type="button" class="btn btn-danger-outline btn-sm" id="ep-del-ph">حذف الصورة</button>` : ''}
                </div>
              </div>` : ''}
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-outline" id="ep-cancel">إلغاء</button>
          <button type="button" class="btn btn-primary" id="ep-save">حفظ التعديلات</button>
        </div>
      </div></div>`;
      const close = () => { root.innerHTML = ''; };
      root.querySelector('#ep-x').onclick = close;
      root.querySelector('#ep-cancel').onclick = close;
      const onPh = async (e) => {
        const f = e.target.files?.[0]; if (!f) return;
        nextPhoto = await compressImg(f, 1000, 0.78);
        renderModal();
      };
      const c = root.querySelector('#ep-cam'); if (c) c.onchange = onPh;
      const fl = root.querySelector('#ep-file'); if (fl) fl.onchange = onPh;
      const dp = root.querySelector('#ep-del-ph'); if (dp) dp.onclick = () => { nextPhoto = ''; renderModal(); };

      root.querySelector('#ep-save').onclick = async () => {
        const sup = root.querySelector('#ep-sup').value.trim();
        const no = root.querySelector('#ep-no').value.trim();
        const cartons = Math.floor(Number(normDigits(root.querySelector('#ep-cartons').value)));
        const date = root.querySelector('#ep-date').value || todayISO();
        if (!sup) return toast('أدخل اسم المورد', 'warning');
        if (!no) return toast('أدخل رقم الفاتورة', 'warning');
        if (!cartons || cartons <= 0) return toast('أدخل عدد الكراتين بشكل صحيح', 'warning');
        const now = new Date().toISOString();
        inv.supplierName = sup;
        inv.invoiceNo = no;
        inv.cartons = cartons;
        inv.date = date;
        if (canPhoto) inv.photo = nextPhoto;
        inv.updatedAt = now;
        queueOp(`تعديل فاتورة غير مستلمة ${no} — ${sup}`);
        await persistState();
        close();
        toast(`تم تعديل الفاتورة ${no} بنجاح`, 'success');
        if (typeof onDone === 'function') onDone(inv);
      };
    };
    renderModal();
  }

  function openEditReceivedInvoiceModal(invId, onDone) {
    if (!canRevertInvoice()) { toast('ليس لديك صلاحية تعديل الفاتورة المستلمة', 'warning'); return; }
    const inv = state.invoices.find((i) => i.id === invId);
    if (!inv) return;
    if (!Array.isArray(state.deletedItemIds)) state.deletedItemIds = [];
    const canPhoto = hasPerm('invoice_photo');
    const allGroups = getGroups();
    const supplierOpts = getSuppliers().map((s) => `<option value="${esc(s)}"></option>`).join('');

    let nextSupplier = inv.supplierName || '';
    let nextNo = inv.invoiceNo || '';
    let nextCartons = String(inv.cartons ?? '');
    let nextDate = inv.date || todayISO();
    let nextGroupId = inv.groupId || '';
    let nextPhoto = inv.photo || '';
    const touchedIds = new Set();
    for (const r of (state.receipts || [])) if (r.itemId) touchedIds.add(r.itemId);
    for (const rt of (state.returns || [])) if (rt.itemId) touchedIds.add(rt.itemId);

    const editableItems = state.items.filter((x) => x.invoiceId === inv.id).map((x) => ({
      id: x.id,
      isNew: false,
      itemNo: x.itemNo || '',
      name: x.name || '',
      qty: String(x.initialQty ?? 1),
      cost: (x.unitCost !== null && x.unitCost !== undefined && x.unitCost !== '') ? String(x.unitCost) : '',
      groupId: x.groupId || inv.groupId || '',
      photo: x.photo || '',
      receivedQty: Number(x.receivedQty || 0),
      returnedQty: Number(x.returnedQty || 0),
      touched: touchedIds.has(x.id) || Number(x.receivedQty || 0) > 0 || Number(x.returnedQty || 0) > 0,
    }));
    const removedIds = new Set();
    const root = document.getElementById('modal-root');

    const captureInputs = () => {
      const s = root.querySelector('#er-sup'); if (s) nextSupplier = s.value;
      const n = root.querySelector('#er-no'); if (n) nextNo = n.value;
      const c = root.querySelector('#er-cartons'); if (c) nextCartons = c.value;
      const d = root.querySelector('#er-date'); if (d) nextDate = d.value;
      const g = root.querySelector('#er-grp'); if (g) nextGroupId = g.value;
      root.querySelectorAll('[data-er-idx]').forEach((card) => {
        const i = Number(card.dataset.erIdx);
        const it = editableItems[i];
        if (!it) return;
        const nm = card.querySelector('.js-er-name'); if (nm) it.name = nm.value;
        const qt = card.querySelector('.js-er-qty'); if (qt) it.qty = qt.value;
        const cs = card.querySelector('.js-er-cost'); if (cs) it.cost = cs.value;
        const gp = card.querySelector('.js-er-grp'); if (gp) it.groupId = gp.value;
      });
    };

    const renderModal = () => {
      root.innerHTML = `<div class="modal-backdrop"><div class="modal" style="max-width:760px">
        <div class="modal-header">
          <h3>✎ تعديل الفاتورة المستلمة (${esc(inv.invoiceNo)})</h3>
          <button type="button" class="btn btn-outline btn-xs" id="er-x">✕</button>
        </div>
        <div class="modal-body" style="max-height:74vh;overflow-y:auto">
          <div class="form-grid-2">
            <div class="input-group">
              <label for="er-sup">اسم المورد *</label>
              <input id="er-sup" list="er-sup-list" class="form-control" value="${esc(nextSupplier)}" />
              <datalist id="er-sup-list">${supplierOpts}</datalist>
            </div>
            <div class="input-group">
              <label for="er-no">رقم الفاتورة *</label>
              <input id="er-no" class="form-control tabular" value="${esc(nextNo)}" />
            </div>
            <div class="input-group">
              <label for="er-cartons">عدد الكراتين</label>
              <input id="er-cartons" type="number" min="0" step="1" class="form-control tabular" value="${esc(nextCartons)}" />
            </div>
            <div class="input-group">
              <label for="er-date">تاريخ الفاتورة</label>
              <input id="er-date" type="date" class="form-control tabular" value="${esc(nextDate)}" />
            </div>
            <div class="input-group form-full">
              <label for="er-grp">المجموعة الرئيسية</label>
              <select id="er-grp" class="form-control">
                <option value="">— بدون مجموعة —</option>
                ${allGroups.map((g) => `<option value="${esc(g.id)}" ${nextGroupId === g.id ? 'selected' : ''}>${esc(g.no)} - ${esc(g.name)}</option>`).join('')}
              </select>
            </div>
            ${canPhoto ? `
              <div class="input-group form-full">
                <label>صورة الفاتورة</label>
                <div class="photo-upload-box">
                  ${nextPhoto ? `<img src="${esc(nextPhoto)}" class="photo-upload-preview" />` : `<div class="item-thumb-ph" style="width:68px;height:68px">فاتورة</div>`}
                  <label class="file-btn">التقاط بالكاميرا<input type="file" accept="image/*" capture="environment" id="er-cam" /></label>
                  <label class="file-btn">اختيار من المعرض<input type="file" accept="image/*" id="er-file" /></label>
                  ${nextPhoto ? `<button type="button" class="btn btn-danger-outline btn-sm" id="er-del-ph">حذف الصورة</button>` : ''}
                </div>
              </div>` : ''}
          </div>

          <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin:16px 0 8px">
            <strong style="font-size:14px">الأصناف داخل الفاتورة (${editableItems.length})</strong>
            <button type="button" class="btn btn-orange btn-xs" id="er-add-item">+ إضافة صنف</button>
          </div>
          <div style="display:flex;flex-direction:column;gap:8px">
            ${editableItems.length === 0 ? `<div class="empty-state" style="padding:14px">لا توجد أصناف مسجلة في هذه الفاتورة.</div>` : editableItems.map((it, idx) => `
              <div class="eval-edit-item-card" data-er-idx="${idx}">
                <div class="form-grid-4">
                  <div class="input-group span-2-desktop">
                    <label>اسم الصنف</label>
                    <input class="form-control js-er-name" value="${esc(it.name)}" />
                  </div>
                  <div class="input-group">
                    <label>الكمية</label>
                    <input type="number" min="${Math.max(1, it.receivedQty + it.returnedQty)}" step="1" class="form-control tabular js-er-qty" value="${esc(it.qty)}" />
                  </div>
                  <div class="input-group">
                    <label>التكلفة</label>
                    <input type="number" min="0" step="any" class="form-control tabular js-er-cost" value="${esc(it.cost)}" />
                  </div>
                </div>
                <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px">
                  <select class="form-control js-er-grp" style="flex:1;min-width:150px">
                    <option value="">— نفس مجموعة الفاتورة —</option>
                    ${allGroups.map((g) => `<option value="${esc(g.id)}" ${it.groupId === g.id ? 'selected' : ''}>${esc(g.no)} - ${esc(g.name)}</option>`).join('')}
                  </select>
                  <div style="display:flex;align-items:center;gap:6px">
                    ${it.photo ? `<img src="${esc(it.photo)}" style="width:36px;height:36px;object-fit:cover;border-radius:6px;border:1px solid var(--border)" />` : ''}
                    <label class="file-btn" style="padding:5px 9px;font-size:11.5px">📷 صورة<input type="file" accept="image/*" data-er-ph="${idx}" /></label>
                    ${it.touched
                      ? `<span class="badge badge-warning" title="استُلم منه أو أُرجع">مرتبط بحركة</span>`
                      : `<button type="button" class="btn btn-danger-outline btn-xs" data-er-rm="${idx}">حذف</button>`}
                  </div>
                </div>
              </div>`).join('')}
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-outline" id="er-cancel">إلغاء</button>
          <button type="button" class="btn btn-primary" id="er-save">حفظ جميع التعديلات</button>
        </div>
      </div></div>`;

      const close = () => { root.innerHTML = ''; };
      root.querySelector('#er-x').onclick = close;
      root.querySelector('#er-cancel').onclick = close;
      const onInvPh = async (e) => {
        const f = e.target.files?.[0]; if (!f) return;
        captureInputs();
        nextPhoto = await compressImg(f, 1000, 0.78);
        renderModal();
      };
      const c = root.querySelector('#er-cam'); if (c) c.onchange = onInvPh;
      const fl = root.querySelector('#er-file'); if (fl) fl.onchange = onInvPh;
      const dp = root.querySelector('#er-del-ph'); if (dp) dp.onclick = () => { captureInputs(); nextPhoto = ''; renderModal(); };

      root.querySelector('#er-add-item').onclick = () => {
        captureInputs();
        editableItems.push({ id: uid('it'), isNew: true, itemNo: String(editableItems.length + 1), name: '', qty: '1', cost: '', groupId: nextGroupId, photo: '', receivedQty: 0, returnedQty: 0, touched: false });
        renderModal();
      };
      root.querySelectorAll('[data-er-ph]').forEach((inp) => {
        inp.onchange = async (e) => {
          const f = e.target.files?.[0]; if (!f) return;
          captureInputs();
          editableItems[Number(inp.dataset.erPh)].photo = await compressImg(f, 540, 0.76);
          renderModal();
        };
      });
      root.querySelectorAll('[data-er-rm]').forEach((btn) => {
        btn.onclick = () => {
          captureInputs();
          const idx = Number(btn.dataset.erRm);
          const rm = editableItems.splice(idx, 1)[0];
          if (rm && !rm.isNew) removedIds.add(rm.id);
          renderModal();
        };
      });

      root.querySelector('#er-save').onclick = async () => {
        captureInputs();
        const sup = nextSupplier.trim();
        const no = nextNo.trim();
        const cartons = Math.max(0, Math.floor(Number(normDigits(nextCartons)) || 0));
        if (!sup) return toast('أدخل اسم المورد', 'warning');
        if (!no) return toast('أدخل رقم الفاتورة', 'warning');

        const now = new Date().toISOString();
        const invGrp = nextGroupId ? getGroupById(nextGroupId) : null;
        inv.supplierName = sup;
        inv.invoiceNo = no;
        inv.cartons = cartons;
        inv.date = nextDate || todayISO();
        inv.groupId = invGrp ? invGrp.id : '';
        inv.groupName = invGrp ? invGrp.name : '';
        if (canPhoto) inv.photo = nextPhoto;
        inv.updatedAt = now;

        if (removedIds.size) {
          state.items = state.items.filter((x) => !removedIds.has(x.id));
          for (const id of removedIds) if (!state.deletedItemIds.includes(id)) state.deletedItemIds.push(id);
        }

        for (let i = 0; i < editableItems.length; i++) {
          const ed = editableItems[i];
          const nm = ed.name.trim();
          if (!nm) continue;
          const initQty = Math.max(ed.receivedQty + ed.returnedQty, Math.floor(Number(normDigits(ed.qty)) || 1));
          const rawC = normDigits(ed.cost).replace(/,/g, '');
          const unitCost = rawC === '' ? null : (Number.isNaN(Number(rawC)) ? null : Number(rawC));
          const gid = ed.groupId || (invGrp ? invGrp.id : '');
          const grp = gid ? getGroupById(gid) : null;

          if (ed.isNew) {
            state.items.unshift({
              id: ed.id, invoiceId: inv.id, invoiceNo: no, supplierName: sup,
              itemNo: ed.itemNo || String(i + 1), name: nm, initialQty: initQty,
              receivedQty: 0, returnedQty: 0, remainingQty: initQty, unitCost,
              groupId: grp ? grp.id : '', groupName: grp ? grp.name : '',
              photo: ed.photo || '', createdAt: now, updatedAt: now,
            });
          } else {
            const orig = state.items.find((x) => x.id === ed.id);
            if (orig) {
              orig.invoiceNo = no;
              orig.supplierName = sup;
              orig.name = nm;
              orig.initialQty = initQty;
              orig.remainingQty = Math.max(0, initQty - Number(orig.receivedQty || 0) - Number(orig.returnedQty || 0));
              orig.unitCost = unitCost;
              orig.groupId = grp ? grp.id : '';
              orig.groupName = grp ? grp.name : '';
              orig.photo = ed.photo || '';
              orig.updatedAt = now;
            }
          }
        }

        queueOp(`تعديل فاتورة مستلمة ${no} — ${sup}`);
        await persistState();
        close();
        toast(`تم حفظ تعديلات الفاتورة المستلمة ${no} بنجاح`, 'success');
        if (typeof onDone === 'function') onDone(inv);
      };
    };
    renderModal();
  }

  const navStack = [];

  function goBack(opts = {}) {
    if (typeof stopActiveBarcodeScanner === 'function') stopActiveBarcodeScanner();
    // If inside an opened invoice/folder inside a screen, step out to its list first
    if (activeView === 'today-invoices' && mainFoldersState.openedId) {
      mainFoldersState.openedId = null;
      setDocTitleForInvoice(null);
      renderMain();
      return;
    }
    if (activeView === 'data-entry' && dataEntryState.openedId) {
      dataEntryState.openedId = null;
      setDocTitleForInvoice(null);
      renderMain();
      return;
    }
    if (activeView === 'dispatch-orders' && dispatchOrderState.openedInvId) {
      dispatchOrderState.openedInvId = '';
      renderMain();
      return;
    }
    const prev = navStack.pop() || 'home';
    go(prev, { fromBack: true, fromPop: Boolean(opts.fromPop) });
  }

  function go(view, opts = {}) {
    if (typeof stopActiveBarcodeScanner === 'function') stopActiveBarcodeScanner();
    let target = view;
    if (target === 'users' || target === 'permissions') target = 'users-perms';
    if (target === 'home') {
      navStack.length = 0;
    } else if (!opts.fromBack && activeView && activeView !== target) {
      if (navStack[navStack.length - 1] !== activeView) navStack.push(activeView);
      if (navStack.length > 20) navStack.shift();
    }
    activeView = target;
    opsMenuOpen = false;
    document.title = APP_DEFAULT_TITLE;
    if (target === 'add-invoice' && (!draftInv || draftInv.receivingInvoiceId)) resetDraftInv();
    if (!opts.fromPop && typeof history !== 'undefined' && history.pushState) {
      try { history.pushState({ view: target }, ''); } catch {}
    }
    renderTopNav();
    renderMain();
    window.scrollTo({ top: 0, behavior: 'instant' });
    maybeRunPendingAutoUpdate();
    schedulePresenceUpdate();
  }

  window.addEventListener('popstate', () => {
    if (!currentUser) return;
    if (activeView !== 'home') {
      goBack({ fromPop: true });
    }
  });

  function renderMain() {
    const mc = document.getElementById('main-content');
    if (activeView === 'home') return renderHome(mc);
    if (activeView === 'ops') return renderOpsHub(mc);
    if (activeView === 'today-invoices') return renderTodayInvoices(mc);
    if (activeView === 'add-invoice') return renderAddInvoice(mc);
    if (activeView === 'receive-invoice') return renderReceiveInvoiceDetails(mc);
    if (activeView === 'requested-items') return renderRequestedItems(mc);
    if (activeView === 'barcode-print') return renderBarcodePrint(mc);
    if (activeView === 'print-queue') return renderPrintQueue(mc);
    if (activeView === 'offer-sheets') return renderOfferSheets(mc);
    if (activeView === 'admin-messages') return renderAdminMessages(mc);
    if (activeView === 'eval-hub') return renderEvalHub(mc);
    if (activeView === 'item-photography') return renderItemPhotography(mc);
    if (activeView === 'admin-system') return renderAdminSystem(mc);
    if (activeView === 'daily-coding') return renderDailyCodingScreen(mc);
    if (['hub-my-work', 'hub-warehouse', 'hub-entry-photo', 'hub-supervisors', 'hub-barcode', 'hub-hall-monitor', 'hub-admin'].includes(activeView)) return renderHubView(mc, activeView);
    if (activeView === 'hall-monitor') return renderHallMonitor(mc);
    if (activeView === 'maintenance-tools') return renderMaintenanceTools(mc);
    if (activeView === 'violations') return renderViolationsScreen(mc);
    if (activeView === 'staff-rewards') return renderStaffRewardsScreen(mc);
    if (activeView === 'floor-transfers') return renderFloorTransfersScreen(mc);
    if (activeView === 'dispatch-orders') return renderDispatchOrdersScreen(mc);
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
    let activePerms = editingUser && userHasViewInvoices(editingUser, rawPerms) && !rawPerms.includes('view_invoices')
      ? [...rawPerms, 'view_invoices']
      : [...rawPerms];
    if (editingUser && userHasEvalSupervise(editingUser, rawPerms) && !activePerms.includes('eval_supervise')) {
      activePerms.push('eval_supervise');
    }
    if (editingUser && rawPerms.includes('manage_users') && !activePerms.includes('item_photography')) {
      activePerms.push('item_photography');
    }
    if (editingUser && rawPerms.includes('manage_users') && !activePerms.includes('admin_system')) {
      activePerms.push('admin_system');
    }
    if (editingUser && rawPerms.includes('manage_users') && !activePerms.includes('daily_coding')) {
      activePerms.push('daily_coding');
    }
    if (editingUser && rawPerms.includes('manage_users') && !activePerms.includes('tasks_monitor')) {
      activePerms.push('tasks_monitor');
    }
    if (editingUser && rawPerms.includes('manage_users') && !activePerms.includes('cashier_needs')) {
      activePerms.push('cashier_needs');
    }
    if (editingUser && rawPerms.includes('manage_users') && !activePerms.includes('manage_tasks')) {
      activePerms.push('manage_tasks');
    }
    if (editingUser && rawPerms.includes('manage_users') && !activePerms.includes('damaged_items')) {
      activePerms.push('damaged_items');
    }
    if (editingUser && rawPerms.includes('manage_users') && !activePerms.includes('violations_log')) {
      activePerms.push('violations_log');
    }
    if (editingUser && rawPerms.includes('manage_users') && !activePerms.includes('staff_rewards')) {
      activePerms.push('staff_rewards');
    }
    if (editingUser && rawPerms.includes('manage_users') && !activePerms.includes('floor_dispatch')) {
      activePerms.push('floor_dispatch');
    }
    if (editingUser && rawPerms.includes('manage_users') && !activePerms.includes('floor_receive')) {
      activePerms.push('floor_receive');
    }
    if (editingUser && rawPerms.includes('manage_users') && !activePerms.includes('dispatch_request')) {
      activePerms.push('dispatch_request');
    }
    if (editingUser && rawPerms.includes('manage_users') && !activePerms.includes('dispatch_approve')) {
      activePerms.push('dispatch_approve');
    }
    if (editingUser && rawPerms.includes('manage_users') && !activePerms.includes('maintenance_tools')) {
      activePerms.push('maintenance_tools');
    }
    if (editingUser && rawPerms.includes('manage_users')) {
      ['report_stock', 'report_receipts', 'report_invoices', 'report_returns', 'report_entry_status', 'report_monthly'].forEach((rk) => {
        if (!activePerms.includes(rk)) activePerms.push(rk);
      });
    }

    const mainPermsList = PERMISSIONS.filter((p) => !p.reportItem);
    const reportPermsList = PERMISSIONS.filter((p) => p.reportItem);

    mc.innerHTML = `
      <div class="panel">
        <div class="panel-header">
          <h3 class="panel-title">إدارة المستخدمين والصلاحيات</h3>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button type="button" class="btn btn-success btn-xs" id="up-devices-btn">🟢 الأجهزة المتصلة الآن</button>
            <button type="button" class="btn btn-primary btn-xs" id="up-force-upd-btn">🔄 تحديث جميع الأجهزة</button>
            <button type="button" class="btn btn-outline btn-xs" id="up-add-role-btn">+ إضافة دور / صفة جديدة</button>
          </div>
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
              <div class="up-perms-title">صلاحيات الشاشات والعمليات:</div>
              <div class="up-perms-inline" id="up-perms-list">
                ${mainPermsList.map((p) => `
                  <label class="up-perm-item ${p.sensitive ? 'sensitive' : ''}">
                    <input type="checkbox" data-up-perm="${p.key}" ${activePerms.includes(p.key) ? 'checked' : ''} />
                    <span>${esc(p.label)}</span>
                  </label>`).join('')}
              </div>
              <div style="margin-top:12px;padding:10px 12px;border-radius:12px;border:1.5px solid #93c5fd;background:#f8fbff">
                <div style="font-size:12.5px;font-weight:800;color:#1d4ed8;margin-bottom:8px">📊 صلاحيات التقارير التفصيلية (اختر التقارير المسموح للموظف برؤيتها فقط):</div>
                <div class="up-perms-inline">
                  ${reportPermsList.map((p) => `
                    <label class="up-perm-item" style="background:#fff;border-color:#bfdbfe">
                      <input type="checkbox" data-up-perm="${p.key}" ${activePerms.includes(p.key) ? 'checked' : ''} />
                      <span>${esc(p.label)}</span>
                    </label>`).join('')}
                </div>
              </div>
            </div>

            <div class="up-groups-box">
              <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:8px">
                <div class="up-groups-title" style="margin:0">المجموعات المسموح بها لهذا الموظف (لعزل أقسام المشرفين):</div>
                <button type="button" class="btn btn-outline btn-xs" id="up-add-group-btn">+ إضافة مجموعة</button>
              </div>
              <div class="up-perms-inline" id="up-groups-list">
                ${(() => {
                  const selGroups = Array.isArray(editingUser?.allowedGroups) ? editingUser.allowedGroups : [];
                  return getGroups().map((g) => `
                    <label class="up-perm-item">
                      <input type="checkbox" data-up-group="${esc(g.id)}" ${selGroups.includes(g.id) ? 'checked' : ''} />
                      <span><strong>${esc(g.no)}</strong> - ${esc(g.name)}</span>
                    </label>`).join('');
                })()}
              </div>
              <div class="up-groups-hint">إذا لم تحدد أي مجموعة، يرى الموظف <strong>كل المجموعات</strong>. أما لمشرف القسم فحدّد مجموعته فقط حتى لا تتداخل الأصناف والصور بين الأقسام.</div>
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
                  <th>المجموعات / القسم</th>
                  <th>إجراءات</th>
                </tr>
              </thead>
              <tbody>
                ${state.users.map((u) => {
                  const role = getRole(u.roleId);
                  const grpLabels = Array.isArray(u.allowedGroups) && u.allowedGroups.length
                    ? u.allowedGroups.map((gid) => getGroupLabel(gid)).filter(Boolean).join('، ')
                    : (u.section && u.section.trim() ? u.section : 'كل المجموعات');
                  return `
                    <tr>
                      <td class="tabular"><strong>${esc(u.userNo)}</strong></td>
                      <td>${esc(u.name)}</td>
                      <td>${esc(role.name)}</td>
                      <td>${Array.isArray(u.allowedGroups) && u.allowedGroups.length ? `<span class="group-badge">${esc(grpLabels)}</span>` : `<span class="muted">${esc(grpLabels)}</span>`}</td>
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
          <span class="badge ${getActiveSyncMode() !== 'none' ? 'badge-success' : 'badge-warning'}">${getActiveSyncMode() === 'local-lan' ? (lanCloudOnline ? 'متصل بالشبكة المحلية + السحابة' : 'متصل بالشبكة المحلية (بدون إنترنت)') : (getActiveSyncMode() === 'supabase' ? 'متصل تلقائياً بسحابة مركز فرصة' : (getActiveSyncMode() === 'custom' ? 'خادم مزامنة مخصص' : 'وضع محلي فقط'))}</span>
        </div>
        <div class="panel-body">
          <div class="notice-box" style="margin-bottom:12px;${getActiveSyncMode() === 'supabase' || getActiveSyncMode() === 'local-lan' ? 'background:#ecfdf5;border-color:#a7f3d0;color:#065f46;' : ''}">
            ${getActiveSyncMode() === 'local-lan'
              ? `التطبيق متصل تلقائياً بـ <strong>خادم الشبكة المحلية (${esc(location.origin)})</strong> — جميع الأجهزة على نفس الواي فاي تتزامن فوراً <strong>حتى بدون إنترنت</strong>، وعند توفر الإنترنت تتم المزامنة مع السحابة تلقائياً.`
              : (getActiveSyncMode() === 'supabase'
                ? 'جميع جوالات وأجهزة الموظفين مربوطة <strong>تلقائياً</strong> بنفس قاعدة البيانات السحابية. يعمل التطبيق أيضاً <strong>بدون إنترنت</strong> ويرفع التعديلات فور عودة الشبكة.'
                : 'يعمل التطبيق على <strong>جميع جوالات وأجهزة الموظفين</strong> (Android و iPhone والحاسوب) ويفتح <strong>بدون إنترنت</strong> مع حفظ العمليات والصور محلياً في IndexedDB.')}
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
    const addGrpBtn = mc.querySelector('#up-add-group-btn');
    if (addGrpBtn) addGrpBtn.onclick = () => promptAddCustomGroup(() => renderUsersAndPerms(mc));

    mc.querySelector('#up-user-form').onsubmit = async (e) => {
      e.preventDefault();
      const userNo = mc.querySelector('#up-username').value.trim();
      const pinInput = mc.querySelector('#up-password').value.trim();
      const name = mc.querySelector('#up-fullname').value.trim();
      const roleId = mc.querySelector('#up-role').value;
      const section = mc.querySelector('#up-section').value.trim();
      const permissions = [...mc.querySelectorAll('[data-up-perm]:checked')].map((c) => c.dataset.upPerm);
      const allowedGroups = [...mc.querySelectorAll('[data-up-group]:checked')].map((c) => c.dataset.upGroup);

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
        editingUser.allowedGroups = allowedGroups;
        editingUser.viewInvoicesExplicit = true;
        editingUser.evalPermExplicit = true;
        editingUser.updatedAt = now;
        if (currentUser.id === editingUser.id) {
          currentUser = editingUser;
          const infoEl = document.getElementById('header-user-info');
          if (infoEl) infoEl.textContent = `${currentUser.name} — ${getRole(currentUser.roleId).name} (${currentUser.userNo})`;
        }
        toast('تم تحديث بيانات وصلاحيات المستخدم', 'success');
      } else {
        if (!pinInput) return toast('أدخل كلمة المرور للمستخدم الجديد', 'warning');
        state.users.push({ id: uid('u'), userNo, pin: pinInput, name, roleId, section, allowedGroups, permissions, viewInvoicesExplicit: true, evalPermExplicit: true, active: true, updatedAt: now });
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

    const devBtn = mc.querySelector('#up-devices-btn');
    if (devBtn) devBtn.onclick = () => openDevicesMonitorModal();
    const fupBtn = mc.querySelector('#up-force-upd-btn');
    if (fupBtn) fupBtn.onclick = () => triggerRemoteForceUpdateAll();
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

  /* ---------- Manager Messages (رسائل الإدارة: مهام / طلبات / مديح وتحفيز) ---------- */
  function isMessageExpired(m) {
    if (!m || !m.expiresAt) return false;
    return String(m.expiresAt).slice(0, 10) < todayISO();
  }
  function isMessageActive(m) {
    return Boolean(m && m.active !== false && !isMessageExpired(m));
  }
  function isMessageForUser(m, u = currentUser) {
    if (!m || !u) return false;
    if (!isMessageActive(m)) return false;
    if (m.type === 'praise' && m.isPublicPraise) return true;
    if (m.targetType === 'all') return true;
    if (m.targetType === 'user') return m.targetUserId === u.id;
    if (m.targetType === 'group') {
      const allowed = Array.isArray(u.allowedGroups) ? u.allowedGroups : [];
      if (allowed.length > 0) return allowed.includes(m.targetGroupId);
      const grp = getGroupById(m.targetGroupId);
      return Boolean(grp && u.section && u.section.trim() === grp.name);
    }
    return false;
  }
  function isMessageDoneForUser(m, u = currentUser) {
    if (!m || !u) return false;
    if (m.type === 'task') return Boolean(m.completions && m.completions[u.id]);
    return Boolean(m.reads && m.reads[u.id]);
  }
  function getTargetUsersForMessage(m) {
    const activeUsers = (state.users || []).filter((u) => u && u.active !== false);
    if (m.type === 'praise' && m.isPublicPraise) return activeUsers;
    if (m.targetType === 'all') return activeUsers;
    if (m.targetType === 'user') return activeUsers.filter((u) => u.id === m.targetUserId);
    if (m.targetType === 'group') {
      const grp = getGroupById(m.targetGroupId);
      return activeUsers.filter((u) => {
        const allowed = Array.isArray(u.allowedGroups) ? u.allowedGroups : [];
        if (allowed.length > 0) return allowed.includes(m.targetGroupId);
        return Boolean(grp && u.section && u.section.trim() === grp.name);
      });
    }
    return [];
  }
  function msgTypeMeta(type) {
    if (type === 'task') return { label: 'مهمة', icon: '📌', cls: 'task', btn: '✓ تم الإنجاز' };
    if (type === 'praise') return { label: 'مديح وتحفيز', icon: '⭐', cls: 'praise', btn: '⭐ شكراً / اطلعت' };
    return { label: 'طلب', icon: '📋', cls: 'request', btn: '✓ تمت القراءة / جاري التنفيذ' };
  }
  function buildFrontMessagesHTML() {
    if (!currentUser) return '';
    const msgs = (state.adminMessages || []).filter((m) => isMessageForUser(m, currentUser) && !isMessageDoneForUser(m, currentUser));
    if (!msgs.length) return '';
    return `<div class="admin-msgs-stack">
      ${msgs.map((m) => {
        const meta = msgTypeMeta(m.type);
        const pubNote = (m.type === 'praise' && m.isPublicPraise && m.targetType === 'user' && m.targetLabel)
          ? ` — موجَّهة إلى: ${esc(m.targetLabel)}`
          : '';
        const myReact = m.reactions && m.reactions[currentUser.id] ? m.reactions[currentUser.id].status : '';
        const clapsCnt = Object.keys(m.claps || {}).length;
        const myClap = Boolean(m.claps && m.claps[currentUser.id]);
        return `
          <div class="admin-msg-card ${meta.cls}">
            <div class="admin-msg-head">
              <span class="admin-msg-type-pill ${meta.cls}">${meta.icon} ${esc(meta.label)} من الإدارة</span>
              <span class="admin-msg-meta">${esc(m.createdByName || 'المدير')} · ${fmtDT(m.createdAt)}${pubNote}</span>
            </div>
            ${m.title ? `<div class="admin-msg-title">${esc(m.title)}</div>` : ''}
            <div class="admin-msg-body">${esc(m.body)}</div>
            <div class="msg-react-row">
              ${m.type === 'praise'
                ? `<button type="button" class="msg-react-btn clap ${myClap ? 'active' : ''}" data-amsg-clap="${esc(m.id)}">👏 كفو / أحسنت${clapsCnt > 0 ? ` (${fmtNum(clapsCnt)})` : ''}</button>`
                : `<button type="button" class="msg-react-btn ${myReact === 'working' ? 'active-warn' : ''}" data-amsg-react="${esc(m.id)}" data-react-st="working">⏳ جاري العمل</button>
                   <button type="button" class="msg-react-btn ${myReact === 'help' ? 'active-help' : ''}" data-amsg-react="${esc(m.id)}" data-react-st="help">🙋 أحتاج مساعدة</button>`}
            </div>
            <div class="admin-msg-foot">
              <span class="admin-msg-meta">${m.expiresAt ? `سارية حتى: ${esc(m.expiresAt)}` : 'رسالة مثبّتة في المقدمة'}</span>
              <button type="button" class="btn ${m.type === 'task' ? 'btn-orange' : (m.type === 'praise' ? 'btn-success' : 'btn-primary')} btn-sm" data-amsg-ack="${esc(m.id)}">${esc(meta.btn)}</button>
            </div>
          </div>`;
      }).join('')}
    </div>`;
  }
  function bindFrontMessages(root, rerenderFn) {
    root.querySelectorAll('[data-amsg-clap]').forEach((btn) => {
      btn.onclick = async () => {
        const msg = (state.adminMessages || []).find((x) => x.id === btn.dataset.amsgClap);
        if (!msg || !currentUser) return;
        if (!msg.claps) msg.claps = {};
        if (msg.claps[currentUser.id]) delete msg.claps[currentUser.id];
        else msg.claps[currentUser.id] = { name: currentUser.name, at: new Date().toISOString() };
        msg.updatedAt = new Date().toISOString();
        queueOp('تفاعل تشجيع على رسالة إدارة');
        await persistState();
        if (rerenderFn) rerenderFn();
      };
    });
    root.querySelectorAll('[data-amsg-react]').forEach((btn) => {
      btn.onclick = async () => {
        const msg = (state.adminMessages || []).find((x) => x.id === btn.dataset.amsgReact);
        if (!msg || !currentUser) return;
        const st = btn.dataset.reactSt;
        if (!msg.reactions) msg.reactions = {};
        const now = new Date().toISOString();
        msg.reactions[currentUser.id] = { status: st, name: currentUser.name, at: now };
        msg.updatedAt = now;
        queueOp(st === 'help' ? 'طلب مساعدة في رسالة إدارة' : 'تحديث: جاري العمل');
        await persistState();
        toast(st === 'help' ? 'تم إشعار الإدارة بطلب المساعدة 🙋' : 'تم تسجيل «جاري العمل» ⏳', st === 'help' ? 'warning' : 'success');
        if (rerenderFn) rerenderFn();
      };
    });
    root.querySelectorAll('[data-amsg-ack]').forEach((btn) => {
      btn.onclick = async () => {
        const msg = (state.adminMessages || []).find((x) => x.id === btn.dataset.amsgAck);
        if (!msg || !currentUser) return;
        const now = new Date().toISOString();
        if (!msg.reads) msg.reads = {};
        msg.reads[currentUser.id] = { name: currentUser.name, at: now };
        if (msg.type === 'task') {
          if (!msg.completions) msg.completions = {};
          msg.completions[currentUser.id] = { name: currentUser.name, at: now };
        }
        if (!msg.reactions) msg.reactions = {};
        msg.reactions[currentUser.id] = { status: 'done', name: currentUser.name, at: now };
        msg.updatedAt = now;
        queueOp(msg.type === 'task' ? `إنجاز مهمة: ${msg.title || msg.body.slice(0, 25)}` : `قراءة رسالة إدارة`);
        await persistState();
        toast(msg.type === 'task' ? `أحسنت يا ${currentUser.name}! تم تسجيل إنجاز المهمة ✓` : (msg.type === 'praise' ? `تسلم يا ${currentUser.name}! بالتوفيق دائماً ⭐` : 'تم تأكيد استلام الطلب ✓'), 'success');
        if (rerenderFn) rerenderFn();
      };
    });
  }

  /* ---------- 10- رسائل الإدارة (إرسال ومتابعة للمدير) ---------- */
  function renderAdminMessages(mc) {
    if (!hasPerm('admin_messages')) { mc.innerHTML = `<div class="empty-state">ليس لديك صلاحية إرسال رسائل الإدارة.</div>`; return; }
    if (!Array.isArray(state.adminMessages)) state.adminMessages = [];
    if (!Array.isArray(state.deletedMessageIds)) state.deletedMessageIds = [];

    const allGroups = getGroups();
    const activeUsers = (state.users || []).filter((u) => u && u.active !== false);
    if (!msgDraft.targetGroupId && allGroups[0]) msgDraft.targetGroupId = allGroups[0].id;
    if (!msgDraft.targetUserId && activeUsers[0]) msgDraft.targetUserId = activeUsers[0].id;

    const activeMsgs = state.adminMessages.filter((m) => isMessageActive(m));
    const archivedMsgs = state.adminMessages.filter((m) => !isMessageActive(m));
    const shown = msgState.tab === 'active'
      ? activeMsgs
      : (msgState.tab === 'archived' ? archivedMsgs : state.adminMessages);

    mc.innerHTML = `
      <div class="panel">
        <div class="panel-header">
          <h3 class="panel-title">10- رسائل الإدارة للموظفين</h3>
          <button type="button" class="btn btn-outline btn-sm" id="am-home-btn">← الرئيسية</button>
        </div>
        <div class="panel-body">
          <div class="notice-box" style="margin-bottom:14px">
            أرسل <strong>مهمة</strong> أو <strong>طلب</strong> أو <strong>مديح وتحفيز</strong> لتظهر مباشرة في <strong>أعلى الشاشة الرئيسية</strong> للموظفين المستهدفين، مع متابعة فورية لمن قرأها ومن أنجزها.
          </div>
          <form id="am-form">
            <div class="input-group" style="margin-bottom:12px">
              <label>نوع الرسالة *</label>
              <div class="msg-type-grid">
                <button type="button" class="msg-type-btn task ${msgDraft.type === 'task' ? 'active' : ''}" data-am-type="task">📌 مهمة</button>
                <button type="button" class="msg-type-btn request ${msgDraft.type === 'request' ? 'active' : ''}" data-am-type="request">📋 طلب</button>
                <button type="button" class="msg-type-btn praise ${msgDraft.type === 'praise' ? 'active' : ''}" data-am-type="praise">⭐ مديح وتحفيز</button>
              </div>
            </div>

            <div class="form-grid-2">
              <div class="input-group">
                <label for="am-target">إرسال إلى *</label>
                <select id="am-target" class="form-control">
                  <option value="all" ${msgDraft.targetType === 'all' ? 'selected' : ''}>جميع الموظفين</option>
                  <option value="group" ${msgDraft.targetType === 'group' ? 'selected' : ''}>مجموعة / قسم محدد</option>
                  <option value="user" ${msgDraft.targetType === 'user' ? 'selected' : ''}>موظف محدد</option>
                </select>
              </div>
              ${msgDraft.targetType === 'group' ? `
                <div class="input-group">
                  <label for="am-grp">اختر المجموعة *</label>
                  <select id="am-grp" class="form-control">
                    ${allGroups.map((g) => `<option value="${esc(g.id)}" ${msgDraft.targetGroupId === g.id ? 'selected' : ''}>${esc(g.no)} - ${esc(g.name)}</option>`).join('')}
                  </select>
                </div>` : ''}
              ${msgDraft.targetType === 'user' ? `
                <div class="input-group">
                  <label for="am-user">اختر الموظف *</label>
                  <select id="am-user" class="form-control">
                    ${activeUsers.map((u) => `<option value="${esc(u.id)}" ${msgDraft.targetUserId === u.id ? 'selected' : ''}>${esc(u.name)} (${esc(getRole(u.roleId).name)})</option>`).join('')}
                  </select>
                </div>` : ''}
              <div class="input-group">
                <label for="am-title">عنوان مختصر (اختياري)</label>
                <input id="am-title" class="form-control" placeholder="مثال: جرد قسم الملابس / شكر وتقدير" value="${esc(msgDraft.title)}" />
              </div>
              <div class="input-group">
                <label for="am-exp">تاريخ الانتهاء (اختياري)</label>
                <input id="am-exp" type="date" class="form-control tabular" value="${esc(msgDraft.expiresAt)}" />
              </div>
              <div class="input-group form-full">
                <label for="am-body">نص الرسالة *</label>
                <textarea id="am-body" class="form-control" rows="3" placeholder="اكتب المهمة أو الطلب أو رسالة الشكر والتحفيز هنا..." required>${esc(msgDraft.body)}</textarea>
              </div>
              ${msgDraft.type === 'praise' && msgDraft.targetType === 'user' ? `
                <div class="input-group form-full">
                  <label style="display:flex;align-items:center;gap:8px;cursor:pointer">
                    <input type="checkbox" id="am-public" ${msgDraft.isPublicPraise ? 'checked' : ''} style="width:18px;height:18px;accent-color:#059669" />
                    <span>إظهار هذا المديح <strong>لجميع الموظفين</strong> في المقدمة لتشجيع الفريق</span>
                  </label>
                </div>` : ''}
            </div>
            <div style="margin-top:14px">
              <button type="submit" class="btn btn-primary btn-lg">📨 إرسال الرسالة الآن</button>
            </div>
          </form>
        </div>
      </div>

      <div class="inv-status-tabs">
        <button type="button" class="inv-status-tab ${msgState.tab === 'active' ? 'active-received' : ''}" data-am-tab="active">
          <span>الرسائل النشطة</span>
          <span class="inv-status-count tabular">${fmtNum(activeMsgs.length)}</span>
        </button>
        <button type="button" class="inv-status-tab ${msgState.tab === 'archived' ? 'active-pending' : ''}" data-am-tab="archived">
          <span>المؤرشفة / المنتهية</span>
          <span class="inv-status-count tabular">${fmtNum(archivedMsgs.length)}</span>
        </button>
        <button type="button" class="inv-status-tab ${msgState.tab === 'all' ? 'active-received' : ''}" data-am-tab="all" style="${msgState.tab === 'all' ? 'background:linear-gradient(135deg,#334155,#0f172a);' : ''}">
          <span>الكل</span>
          <span class="inv-status-count tabular">${fmtNum(state.adminMessages.length)}</span>
        </button>
      </div>

      <div class="panel">
        <div class="panel-header">
          <h3 class="panel-title">متابعة الرسائل والقراءة والإنجاز (${shown.length})</h3>
        </div>
        <div class="panel-body">
          ${shown.length === 0 ? `<div class="empty-state">لا توجد رسائل في هذا القسم حالياً.</div>` : `
            <div class="msg-track-list">
              ${shown.map((m) => {
                const meta = msgTypeMeta(m.type);
                const targets = getTargetUsersForMessage(m);
                const reads = Object.values(m.reads || {});
                const comps = Object.values(m.completions || {});
                const reacts = Object.values(m.reactions || {});
                const workingList = reacts.filter((r) => r && r.status === 'working');
                const helpList = reacts.filter((r) => r && r.status === 'help');
                const clapsList = Object.values(m.claps || {});
                const act = isMessageActive(m);
                return `
                  <div class="msg-track-card">
                    <div class="admin-msg-head">
                      <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                        <span class="admin-msg-type-pill ${meta.cls}">${meta.icon} ${esc(meta.label)}</span>
                        <span class="group-badge">إلى: ${esc(m.targetLabel || 'الكل')}</span>
                        ${m.type === 'praise' && m.isPublicPraise && m.targetType === 'user' ? `<span class="badge badge-success">ظاهرة للجميع</span>` : ''}
                        ${!act ? `<span class="badge badge-neutral">${isMessageExpired(m) ? 'منتهية' : 'مؤرشفة'}</span>` : ''}
                      </div>
                      <span class="muted" style="font-size:11.5px">${fmtDT(m.createdAt)}${m.expiresAt ? ` · حتى ${esc(m.expiresAt)}` : ''}</span>
                    </div>
                    ${m.title ? `<div class="admin-msg-title">${esc(m.title)}</div>` : ''}
                    <div class="admin-msg-body">${esc(m.body)}</div>
                    <div class="msg-track-stats">
                      <span class="badge badge-neutral tabular">اطّلع عليها: ${fmtNum(reads.length)} / ${fmtNum(Math.max(targets.length, reads.length))}</span>
                      ${m.type === 'task' ? `<span class="badge badge-success tabular">أنجزها: ${fmtNum(comps.length)} / ${fmtNum(Math.max(targets.length, comps.length))}</span>` : ''}
                      ${workingList.length ? `<span class="badge badge-warning tabular">⏳ جاري العمل: ${fmtNum(workingList.length)}</span>` : ''}
                      ${helpList.length ? `<span class="badge badge-red tabular">🙋 طلب مساعدة: ${fmtNum(helpList.length)}</span>` : ''}
                      ${clapsList.length ? `<span class="badge badge-orange tabular">👏 كفو: ${fmtNum(clapsList.length)}</span>` : ''}
                      <div style="margin-right:auto;display:flex;gap:6px;flex-wrap:wrap">
                        <button type="button" class="btn btn-outline btn-xs" data-am-toggle="${esc(m.id)}">${m.active === false ? 'إعادة تفعيل' : 'أرشفة'}</button>
                        <button type="button" class="btn btn-danger-outline btn-xs" data-am-del="${esc(m.id)}">حذف</button>
                      </div>
                    </div>
                    ${(reads.length || comps.length || workingList.length || helpList.length || clapsList.length) ? `
                      <details class="msg-receipt-details">
                        <summary>عرض الأسماء والأوقات والتفاعلات</summary>
                        <div class="msg-receipt-names">
                          ${(m.type === 'task' ? comps : reads).map((r) => `<span class="badge badge-success">✓ ${esc(r.name)} · ${fmtDT(r.at)}</span>`).join('')}
                          ${workingList.map((r) => `<span class="badge badge-warning">⏳ ${esc(r.name)} · جاري العمل</span>`).join('')}
                          ${helpList.map((r) => `<span class="badge badge-red">🙋 ${esc(r.name)} · يحتاج مساعدة</span>`).join('')}
                          ${clapsList.map((r) => `<span class="badge badge-orange">👏 ${esc(r.name)}</span>`).join('')}
                        </div>
                      </details>` : ''}
                  </div>`;
              }).join('')}
            </div>`}
        </div>
      </div>
    `;

    mc.querySelector('#am-home-btn').onclick = () => go('home');
    mc.querySelectorAll('[data-am-type]').forEach((b) => {
      b.onclick = () => { msgDraft.type = b.dataset.amType; renderAdminMessages(mc); };
    });
    mc.querySelector('#am-target').onchange = (e) => { msgDraft.targetType = e.target.value; renderAdminMessages(mc); };
    const grpSel = mc.querySelector('#am-grp'); if (grpSel) grpSel.onchange = (e) => { msgDraft.targetGroupId = e.target.value; };
    const usrSel = mc.querySelector('#am-user'); if (usrSel) usrSel.onchange = (e) => { msgDraft.targetUserId = e.target.value; };
    mc.querySelector('#am-title').oninput = (e) => { msgDraft.title = e.target.value; };
    mc.querySelector('#am-exp').onchange = (e) => { msgDraft.expiresAt = e.target.value; };
    mc.querySelector('#am-body').oninput = (e) => { msgDraft.body = e.target.value; };
    const pubChk = mc.querySelector('#am-public'); if (pubChk) pubChk.onchange = (e) => { msgDraft.isPublicPraise = e.target.checked; };

    mc.querySelector('#am-form').onsubmit = async (e) => {
      e.preventDefault();
      const body = msgDraft.body.trim();
      if (!body) { toast('اكتب نص الرسالة أولاً', 'warning'); return mc.querySelector('#am-body').focus(); }
      let targetLabel = 'جميع الموظفين';
      if (msgDraft.targetType === 'group') {
        const g = getGroupById(msgDraft.targetGroupId);
        targetLabel = g ? `${g.no} - ${g.name}` : 'مجموعة';
      } else if (msgDraft.targetType === 'user') {
        const u = state.users.find((x) => x.id === msgDraft.targetUserId);
        targetLabel = u ? u.name : 'موظف';
      }
      const now = new Date().toISOString();
      state.adminMessages.unshift({
        id: uid('msg'),
        type: msgDraft.type,
        title: msgDraft.title.trim(),
        body,
        targetType: msgDraft.targetType,
        targetGroupId: msgDraft.targetType === 'group' ? msgDraft.targetGroupId : '',
        targetUserId: msgDraft.targetType === 'user' ? msgDraft.targetUserId : '',
        targetLabel,
        isPublicPraise: msgDraft.type === 'praise' && (msgDraft.targetType === 'all' || Boolean(msgDraft.isPublicPraise)),
        expiresAt: msgDraft.expiresAt || '',
        active: true,
        createdById: currentUser.id,
        createdByName: currentUser.name,
        createdAt: now,
        updatedAt: now,
        reads: {},
        completions: {},
      });
      queueOp(`إرسال رسالة إدارة (${msgTypeMeta(msgDraft.type).label}) إلى: ${targetLabel}`);
      await persistState();
      msgDraft.title = ''; msgDraft.body = ''; msgDraft.expiresAt = '';
      msgState.tab = 'active';
      toast(`تم إرسال الرسالة بنجاح إلى «${targetLabel}» ستظهر لهم في المقدمة فوراً`, 'success');
      renderAdminMessages(mc);
    };

    mc.querySelectorAll('[data-am-tab]').forEach((b) => {
      b.onclick = () => { msgState.tab = b.dataset.amTab; renderAdminMessages(mc); };
    });
    mc.querySelectorAll('[data-am-toggle]').forEach((b) => {
      b.onclick = async () => {
        const m = state.adminMessages.find((x) => x.id === b.dataset.amToggle);
        if (!m) return;
        m.active = m.active === false;
        m.updatedAt = new Date().toISOString();
        queueOp(`${m.active ? 'تفعيل' : 'أرشفة'} رسالة إدارة`);
        await persistState();
        toast(m.active ? 'تمت إعادة تفعيل الرسالة' : 'تمت أرشفة الرسالة', 'success');
        renderAdminMessages(mc);
      };
    });
    mc.querySelectorAll('[data-am-del]').forEach((b) => {
      b.onclick = async () => {
        const id = b.dataset.amDel;
        if (!confirm('هل تريد حذف هذه الرسالة نهائياً؟')) return;
        state.adminMessages = state.adminMessages.filter((x) => x.id !== id);
        if (!state.deletedMessageIds.includes(id)) state.deletedMessageIds.push(id);
        queueOp('حذف رسالة إدارة');
        await persistState();
        toast('تم حذف الرسالة', 'warning');
        renderAdminMessages(mc);
      };
    });
  }

  /* ---------- v47: Interactive Home Card (Race Position + Daily Progress) ---------- */
  function buildHomeRaceCardHTML() {
    const today = todayISO();
    const isToday = (iso) => String(iso || '').slice(0, 10) === today;
    const invToday = (state.invoices || []).filter((i) => isToday(i.createdAt) || isToday(i.receivedAt)).length;
    const recToday = (state.receipts || []).filter((r) => isToday(r.createdAt)).length;
    const bcToday = (state.barcodeQueue || []).filter((b) => isToday(b.lastPrintedAt || b.printedAt || b.createdAt)).length;
    const reqDoneToday = (state.requestedItems || []).filter((q) => q.status === 'done' && isToday(q.doneAt || q.updatedAt)).length;

    let rankHTML = '';
    try {
      const win = getEvalPeriodWindow();
      const lb = computeStarsLeaderboard('all');
      const isCum = lb.scoreMode === 'cumulative';
      const wDays = lb.workDays || 7;
      const ranked = (lb.ranked || []).filter((r) => r.count > 0);
      const myNameKey = normUserKey(currentUser?.name || '');
      const myIdx = ranked.findIndex((r) => myNameKey && normUserKey(r.name) === myNameKey);
      if (myIdx >= 0) {
        const me = ranked[myIdx];
        const top = ranked[0];
        const gap = Math.max(0, Math.round((top.displayScore - me.displayScore) * 10) / 10);
        const pct = Math.max(6, Math.min(100, me.displayScore));
        const scoreLbl = isCum ? `${me.pct}%` : `${me.avg}/100`;
        const unitLbl = isCum ? `${fmtNum(me.count)}/${fmtNum(wDays)} يوم · متوسط ${me.avg}` : `${fmtNum(me.count)} تقييم`;
        const chipsHTML = (me.criteriaStats && me.criteriaStats.length)
          ? `<div class="race-criteria-row home">${buildCriteriaChipsHTML(me.criteriaStats)}</div>`
          : '';
        rankHTML = `
          <div class="race-home-head">
            <div>
              <div class="race-home-title">🏆 موقعك في سباق متميزين فرصة (${esc(win.label)}${isCum ? ' — تراكمي' : ''})</div>
              <div class="race-home-sub">
                ${myIdx === 0
                  ? `أنت في <strong>الصدارة الآن 🔥</strong> بنتيجة <strong>${esc(scoreLbl)}</strong> (${esc(unitLbl)})`
                  : `باقي <strong>${fmtNum(gap)}${isCum ? '%' : ' درجة'}</strong> على المركز الأول (${esc(top.name)}) — باقي ${fmtNum(win.remainingDays)} يوم على التتويج`}
              </div>
            </div>
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
              <span class="race-rank-pill">#${fmtNum(myIdx + 1)} · ${esc(scoreLbl)}</span>
              <button type="button" class="btn btn-outline btn-xs" id="home-open-stars">عرض الترتيب</button>
            </div>
          </div>
          <div class="race-progress-track"><div class="race-progress-fill" style="width:${pct}%"></div></div>
          ${chipsHTML}`;
      } else if (ranked.length > 0) {
        const top = ranked[0];
        const topLbl = isCum ? `${top.pct}%` : `${top.avg}/100`;
        rankHTML = `
          <div class="race-home-head">
            <div>
              <div class="race-home-title">🏆 سباق متميزين فرصة (${esc(win.label)}${isCum ? ' — تراكمي' : ''})</div>
              <div class="race-home-sub">المتصدر الآن: <strong>${esc(top.name)}</strong> (${esc(topLbl)}) · المقيّمين: <strong>${fmtNum(ranked.length)}</strong> · باقي ${fmtNum(win.remainingDays)} يوم</div>
            </div>
            <button type="button" class="btn btn-outline btn-xs" id="home-open-stars">شاشة متميزين فرصة</button>
          </div>`;
      } else {
        rankHTML = `
          <div class="race-home-head">
            <div>
              <div class="race-home-title">🔥 إنجاز اليوم في مركز فرصة</div>
              <div class="race-home-sub">ملخص سريع لنشاط الفريق اليوم (${esc(today)})</div>
            </div>
            <button type="button" class="btn btn-outline btn-xs" id="home-open-stars">🏆 متميزين فرصة</button>
          </div>`;
      }
    } catch {}

    return `
      <div class="race-home-card">
        ${rankHTML}
        <div class="daily-stats-strip">
          <span class="daily-stat-chip">📄 فواتير اليوم: <strong class="tabular">${fmtNum(invToday)}</strong></span>
          <span class="daily-stat-chip">📦 استلامات اليوم: <strong class="tabular">${fmtNum(recToday)}</strong></span>
          <span class="daily-stat-chip">🏷 باركود اليوم: <strong class="tabular">${fmtNum(bcToday)}</strong></span>
          <span class="daily-stat-chip">✅ طلبات توفرت: <strong class="tabular">${fmtNum(reqDoneToday)}</strong></span>
        </div>
      </div>`;
  }

  /* ---------- v50: Self-Service Change My PIN Modal ---------- */
  function openChangeMyPinModal() {
    if (!currentUser) return;
    const root = document.getElementById('modal-root');
    if (!root) return;
    const close = () => { root.innerHTML = ''; };
    root.innerHTML = `
      <div class="modal-backdrop" id="cp-backdrop">
        <div class="modal dm-modal-box" style="max-width:420px;width:100%">
          <div class="modal-header" style="gap:8px">
            <h3 class="modal-title">🔑 تغيير رمزي السري</h3>
            <button type="button" class="btn btn-outline btn-xs" id="cp-x-btn">✕</button>
          </div>
          <form id="cp-form" class="modal-body" style="gap:10px">
            <div class="muted" style="font-size:12.5px">الحساب: <strong>${esc(currentUser.name || '')}</strong> (<span class="tabular">${esc(currentUser.userNo || '')}</span>)</div>
            <div class="input-group">
              <label for="cp-old">الرمز الحالي *</label>
              <input id="cp-old" type="password" class="form-control" autocomplete="current-password" placeholder="أدخل رمزك الحالي" required />
            </div>
            <div class="input-group">
              <label for="cp-new">الرمز الجديد * (4 أحرف/أرقام على الأقل)</label>
              <input id="cp-new" type="password" class="form-control" autocomplete="new-password" placeholder="أدخل الرمز الجديد" required />
            </div>
            <div class="input-group">
              <label for="cp-confirm">تأكيد الرمز الجديد *</label>
              <input id="cp-confirm" type="password" class="form-control" autocomplete="new-password" placeholder="أعد كتابة الرمز الجديد" required />
            </div>
            <label style="display:flex;align-items:center;gap:8px;font-size:12.5px;cursor:pointer;color:var(--text-secondary)">
              <input type="checkbox" id="cp-show-pw" style="width:16px;height:16px;accent-color:var(--brand-red)" />
              <span>إظهار الرموز</span>
            </label>
            <div id="cp-error" class="notice-box hidden" style="margin:0;padding:8px 10px;background:#fef2f2;border-color:#fecaca;color:#991b1b;font-size:12.5px"></div>
          </form>
          <div class="modal-footer">
            <button type="button" class="btn btn-outline" id="cp-cancel-btn">إلغاء</button>
            <button type="submit" form="cp-form" class="btn btn-primary" id="cp-save-btn">حفظ الرمز الجديد</button>
          </div>
        </div>
      </div>`;
    root.querySelector('#cp-x-btn').onclick = close;
    root.querySelector('#cp-cancel-btn').onclick = close;
    root.querySelector('#cp-backdrop').onclick = (e) => { if (e.target.id === 'cp-backdrop') close(); };
    const oldInp = root.querySelector('#cp-old');
    const newInp = root.querySelector('#cp-new');
    const cfmInp = root.querySelector('#cp-confirm');
    const errEl = root.querySelector('#cp-error');
    const showErr = (msg) => {
      errEl.textContent = msg;
      errEl.classList.remove('hidden');
    };
    root.querySelector('#cp-show-pw').onchange = (e) => {
      const t = e.target.checked ? 'text' : 'password';
      oldInp.type = t;
      newInp.type = t;
      cfmInp.type = t;
    };
    root.querySelector('#cp-form').onsubmit = async (e) => {
      e.preventDefault();
      errEl.classList.add('hidden');
      const u = state.users.find((x) => x.id === currentUser.id);
      if (!u) return showErr('تعذر العثور على الحساب.');
      const curRaw = oldInp.value.trim();
      const newRaw = newInp.value.trim();
      const cfmRaw = cfmInp.value.trim();
      const curMatches = (u.pin === curRaw) || (normDigits(u.pin) === normDigits(curRaw));
      if (!curRaw || !curMatches) return showErr('الرمز الحالي غير صحيح.');
      if (newRaw.length < 4) return showErr('الرمز الجديد يجب أن يكون 4 أحرف أو أرقام على الأقل.');
      if (newRaw !== cfmRaw) return showErr('تأكيد الرمز الجديد غير مطابق.');
      if (newRaw === u.pin || normDigits(newRaw) === normDigits(u.pin)) return showErr('اختر رمزاً جديداً مختلفاً عن الرمز الحالي.');
      const saveBtn = root.querySelector('#cp-save-btn');
      if (saveBtn) { saveBtn.disabled = true; saveBtn.textContent = 'جاري الحفظ...'; }
      u.pin = normDigits(newRaw) || newRaw;
      u.updatedAt = new Date().toISOString();
      currentUser = u;
      queueOp(`تغيير رمز المستخدم: ${u.name}`);
      await persistState();
      if (isOnline() && getActiveSyncMode() !== 'none') pushSyncToServer(true);
      close();
      toast('تم تغيير رمزك السري بنجاح وحفظه على جميع الأجهزة ✓', 'success');
    };
    setTimeout(() => { try { oldInp.focus(); } catch {} }, 60);
  }

  function activateHubItem(it) {
    if (!it) return;
    if (it.action === 'stars') { openStarsDisplay('all'); return; }
    if (it.action === 'new-group') {
      promptAddCustomGroup(() => { renderMain(); });
      return;
    }
    if (it.invStatusTab) { mainFoldersState.statusTab = it.invStatusTab; mainFoldersState.openedId = null; }
    if (it.retTab) returnFilterTab = it.retTab;
    if (it.deDoc) {
      dataEntryState.docType = it.deDoc;
      dataEntryState.openedId = null;
      if (it.deStatusTab) dataEntryState.statusTab = it.deStatusTab;
      if (it.deRetTab) dataEntryState.retStatusTab = it.deRetTab;
    }
    if (it.evTab) evalState.tab = it.evTab;
    if (it.admTab) adminSysState.tab = it.admTab;
    if (it.hmTab) hallMonitorState.tab = it.hmTab;
    if (it.repTab) reportTab = it.repTab;
    if (it.ftTab) floorTransferState.tab = it.ftTab;
    if (it.id === 'add-invoice') resetDraftInv();
    go(it.id);
  }

  /* ---------- EXACT 8 MAIN ICONS (Single Source of Truth for Home & Top Nav) ---------- */
  function buildHubsData() {
    const pendingInvCount = state.invoices.filter((i) => invStatus(i) === 'pending').length;
    const receivedInvCount = state.invoices.length - pendingInvCount;
    const entryPendingCount = state.invoices.filter((i) => invStatus(i) === 'received' && invEntryStatus(i) === 'pending').length;
    const entryDoneCount = state.invoices.filter((i) => invStatus(i) === 'received' && invEntryStatus(i) === 'done').length;
    const allRets = state.returns || [];
    const pendRetCount = getPendingReturns().length;
    const loadedRetCount = allRets.length - pendRetCount;
    const overdueRetCount = getOverdueReturns().length;
    const retEntryPendCnt = allRets.filter((r) => retEntryStatus(r) === 'pending').length;
    const retEntryDoneCnt = allRets.length - retEntryPendCnt;
    const pqPendingCnt = (state.barcodeQueue || []).filter((x) => x.status !== 'printed' && x.status !== 'rejected').length;
    const reqPendingCnt = (state.requestedItems || []).filter((x) => canAccessGroup(x) && x.status !== 'done' && x.status !== 'unavailable').length;
    const activeMsgsCnt = (state.adminMessages || []).filter((m) => isMessageActive(m)).length;
    const photoPendCnt = hasPerm('item_photography') ? countPendingPhotoInvoices() : 0;
    const todayIso = todayISO();
    const curMonth = todayIso.slice(0, 7);
    const todayDmgPcs = (state.damagedItems || [])
      .filter((x) => String(x.date || '').slice(0, 10) === todayIso && (hasPerm('tasks_monitor') || canAccessGroup(x)))
      .reduce((s, x) => s + Number(x.qty || 0), 0);
    const todayDcPcs = (state.dailyCodings || [])
      .filter((x) => String(x.date || '').slice(0, 10) === todayIso)
      .reduce((s, x) => s + Number(x.qty || 0), 0);
    const outToolsCnt = (state.maintenanceTools || []).filter((t) => t.custodyState === 'out').length;
    const activeStaffCnt = (state.evalEmployees || []).filter((e) => getStaffStatusMeta(e).key === 'active').length;
    const pendCashierCnt = (state.cashierNeeds || []).filter((x) => x.status !== 'done').length;
    const pendTransferCnt = (state.floorTransfers || []).filter((x) => (x.status || 'pending') === 'pending').length;
    const lateTransferCnt = (state.floorTransfers || []).filter((x) => (x.status || 'pending') === 'pending' && x.sentAt && (Date.now() - new Date(x.sentAt).getTime()) > 15 * 60 * 1000).length;
    const pendOrderApproveCnt = (state.dispatchOrders || []).filter((x) => x.status === 'pending_approval').length;
    const activeOrdersCnt = (state.dispatchOrders || []).filter((x) => x.status === 'approved_coding' || x.status === 'approved_floor').length;
    const monthViolCnt = (state.violations || []).filter((x) => String(x.date || '').slice(0, 7) === curMonth).length;
    const monthRewCnt = (state.staffRewards || []).filter((x) => String(x.date || '').slice(0, 7) === curMonth).length;
    const canReviewSug = hasPerm('tasks_monitor') || hasPerm('admin_system') || hasPerm('manage_users');
    const newSugCnt = (state.suggestions || []).filter((x) => (x.status || 'new') === 'new' && (canReviewSug || x.recordedById === currentUser?.id)).length;

    const hasOps = hasPerm('add_invoice') || hasPerm('add_return') || hasPerm('view_invoices') || hasPerm('keeper_receive');

    // 1- المخازن (بدون بطاقة إضافة فاتورة — زر الإضافة داخل الفواتير غير المستلمة)
    const whItems = [];
    if (hasPerm('view_invoices') || hasPerm('keeper_receive')) whItems.push({ key: 'wh-inv-pend', id: 'today-invoices', invStatusTab: 'pending', title: 'الفواتير غير المستلمة', sub: 'زر استلام مباشر لنقلها إلى المستلمة · + إضافة فاتورة', icon: OPS_ICONS.invoice, color: 'orange', badge: pendingInvCount, danger: pendingInvCount > 0 });
    if (hasPerm('view_invoices') || hasPerm('keeper_receive')) whItems.push({ key: 'wh-inv-rec', id: 'today-invoices', invStatusTab: 'received', title: 'الفواتير المستلمة', sub: 'مجلدات الفواتير المستلمة في المخازن', icon: OPS_ICONS.receive, color: 'emerald', badge: receivedInvCount });
    if (hasPerm('dispatch_request') || hasPerm('dispatch_approve')) whItems.push({ key: 'wh-ord', id: 'dispatch-orders', title: 'أوامر التشفير والإنزال', sub: 'الأصناف المعتمدة والكميات المطلوبة وبضاعة قديمة', icon: OPS_ICONS.checklist, color: 'amber', badge: hasPerm('dispatch_approve') ? pendOrderApproveCnt : activeOrdersCnt, danger: pendOrderApproveCnt > 0 && hasPerm('dispatch_approve') });
    if (hasPerm('floor_dispatch')) whItems.push({ key: 'wh-ft-send', id: 'floor-transfers', ftTab: 'dispatch', title: 'تسليم نزول للصالة', sub: 'اسم الموظف الناقل · صورة الصنف · الكمية', icon: OPS_ICONS.receive, color: 'purple', badge: pendTransferCnt, danger: lateTransferCnt > 0 });
    if (hasPerm('add_return')) whItems.push({ key: 'wh-ret-pend', id: 'returns', retTab: 'pending', title: 'المردودات غير المسلمة', sub: 'مرتجعات لم تُحمّل للمورد بعد', icon: OPS_ICONS.ret, color: 'orange', badge: pendRetCount, danger: overdueRetCount > 0 });
    if (hasPerm('add_return')) whItems.push({ key: 'wh-ret-done', id: 'returns', retTab: 'loaded', title: 'المردودات المسلمة', sub: 'مرتجعات تم تسليمها وتحميلها للمورد', icon: OPS_ICONS.ret, color: 'emerald', badge: loadedRetCount });
    if (hasPerm('requested_items')) whItems.push({ key: 'wh-req', id: 'requested-items', title: 'الطلبات', sub: 'الأصناف المطلوبة من الأقسام والصالة', icon: OPS_ICONS.requested, color: 'purple', badge: reqPendingCnt });

    // 2- الإدخال والتصوير
    const entryPhotoItems = [];
    if (hasPerm('data_entry')) entryPhotoItems.push({ key: 'ep-inv-pend', id: 'data-entry', deDoc: 'invoices', deStatusTab: 'pending', title: 'الفواتير غير المشتغلة', sub: 'فواتير مستلمة بانتظار الإدخال', icon: OPS_ICONS.entry, color: 'orange', badge: entryPendingCount, danger: entryPendingCount > 0 });
    if (hasPerm('data_entry')) entryPhotoItems.push({ key: 'ep-inv-done', id: 'data-entry', deDoc: 'invoices', deStatusTab: 'done', title: 'الفواتير المشتغلة', sub: 'فواتير تم إدخالها واعتمادها', icon: OPS_ICONS.entry, color: 'emerald', badge: entryDoneCount });
    if (hasPerm('data_entry')) entryPhotoItems.push({ key: 'ep-ret-pend', id: 'data-entry', deDoc: 'returns', deRetTab: 'pending', title: 'المردودات غير المشتغلة', sub: 'مردودات بانتظار الإدخال في النظام', icon: OPS_ICONS.ret, color: 'orange', badge: retEntryPendCnt, danger: retEntryPendCnt > 0 });
    if (hasPerm('data_entry')) entryPhotoItems.push({ key: 'ep-ret-done', id: 'data-entry', deDoc: 'returns', deRetTab: 'done', title: 'المردودات المشتغلة', sub: 'مردودات تم إدخالها بنجاح', icon: OPS_ICONS.ret, color: 'emerald', badge: retEntryDoneCnt });
    if (hasPerm('item_photography')) entryPhotoItems.push({ key: 'ep-photo', id: 'item-photography', title: 'تصوير أصناف الفواتير', sub: 'استلام الفواتير وتصوير أصنافها', icon: OPS_ICONS.camera, color: 'purple', badge: photoPendCnt, danger: photoPendCnt > 0 });

    // 3- قسم المشرفين والتقييم
    const supItems = [];
    if (hasPerm('dispatch_request') || hasPerm('dispatch_approve')) supItems.push({ key: 'sup-ord', id: 'dispatch-orders', title: 'أوامر التشفير والإنزال', sub: 'طلب واعتماد أولوية التشفير والإنزال للصالة', icon: OPS_ICONS.checklist, color: 'amber', badge: hasPerm('dispatch_approve') ? pendOrderApproveCnt : activeOrdersCnt, danger: pendOrderApproveCnt > 0 && hasPerm('dispatch_approve') });
    if (hasPerm('floor_receive')) supItems.push({ key: 'sup-ft-rec', id: 'floor-transfers', ftTab: 'receive', title: 'استلام دفعات النزول', sub: 'مطابقة واستلام البضاعة من الناقل عبر الدرج', icon: OPS_ICONS.receive, color: 'purple', badge: pendTransferCnt, danger: lateTransferCnt > 0 });
    if (hasPerm('section_receive')) {
      const visItems = state.items.filter((it) => canAccessGroup(it) && Number(it.remainingQty || 0) > 0).length;
      supItems.push({ key: 'sup-rec', id: 'receive', title: 'الأصناف المستلمة من المخازن', sub: 'استلام البضاعة حسب المجموعة', icon: OPS_ICONS.receive, color: 'emerald', badge: visItems });
    }
    if (hasPerm('requested_items')) supItems.push({ key: 'sup-req', id: 'requested-items', title: 'طلبات الأقسام', sub: 'رفع ومتابعة الأصناف المطلوبة', icon: OPS_ICONS.requested, color: 'orange', badge: reqPendingCnt });
    if (hasPerm('eval_supervise')) supItems.push({ key: 'sup-emps', id: 'eval-hub', evTab: 'employees', title: 'إضافة موظفي الأقسام', sub: 'إدارة قائمة موظفي كل قسم', icon: OPS_ICONS.users, color: 'slate', badge: activeStaffCnt });
    if (hasPerm('eval_supervise')) supItems.push({ key: 'sup-rate', id: 'eval-hub', evTab: 'rate', title: 'التقييم اليومي للموظفين', sub: 'تقييم الموظفين حسب المعايير الأسبوعية', icon: OPS_ICONS.trophy, color: 'amber', badge: 0 });
    if (hasPerm('eval_supervise')) supItems.push({ key: 'sup-stars', id: 'eval-hub', action: 'stars', title: 'شاشة التقييم الكبيرة', sub: 'عرض «متميزين فرصة 🏆» على شاشة الصالة', icon: OPS_ICONS.trophy, color: '', badge: 0 });
    if (hasPerm('damaged_items')) supItems.push({ key: 'sup-dmg', id: 'hall-monitor', hmTab: 'damages', title: 'رفع بالتوالف اليومية', sub: 'تصوير وتسجيل الأصناف التالفة مع السبب', icon: OPS_ICONS.camera, color: 'orange', badge: todayDmgPcs, danger: todayDmgPcs > 0 });
    if (hasPerm('violations_log')) supItems.push({ key: 'sup-viol', id: 'violations', title: 'سجل المخالفات والتنبيهات', sub: 'تسجيل المخالفات والتنبيهات والملاحظات مع PDF', icon: OPS_ICONS.checklist, color: '', badge: monthViolCnt, danger: monthViolCnt > 0 });

    // 4- طباعة الباركود
    const bcItems = [];
    if (hasPerm('barcode_print')) bcItems.push({ key: 'bc-req', id: 'barcode-print', title: 'طلب باركود', sub: 'قراءة وحفظ وإرسال للطباعة', icon: OPS_ICONS.barcode, color: 'purple', badge: 0 });
    if (hasPerm('print_approval')) bcItems.push({ key: 'bc-queue', id: 'print-queue', title: 'المراجعة والطباعة', sub: 'مراجعة المحاسب وطباعة الملصقات وأونكس', icon: OPS_ICONS.printer, color: '', badge: pqPendingCnt });
    if (hasPerm('offer_sheets')) bcItems.push({ key: 'bc-offer', id: 'offer-sheets', title: 'طباعة أوراق العرض', sub: 'عروض A4 ونصف A4 والسعر السابق', icon: OPS_ICONS.offer, color: 'emerald', badge: 0 });

    // 5- الأعمال بالأجر اليومي (direct single-screen)
    const dailyItems = [];
    if (hasPerm('daily_coding')) dailyItems.push({ key: 'daily-coding', id: 'daily-coding', title: '5- الأعمال بالأجر اليومي', sub: 'تشفير اليومية ومتابعة إنتاج العمّال', icon: OPS_ICONS.barcode, color: 'emerald', badge: todayDcPcs });

    // 6- العدد والصيانة (direct single-screen)
    const toolsItems = [];
    if (hasPerm('maintenance_tools')) toolsItems.push({ key: 'maintenance-tools', id: 'maintenance-tools', title: '6- العدد والصيانة', sub: 'أصناف العدة وحالتها وعهدة الموظفين والمحلات', icon: OPS_ICONS.wrench, color: 'slate', badge: outToolsCnt, danger: outToolsCnt > 0 });

    // 7- متابعة الصالة
    const hallItems = [];
    if (hasPerm('tasks_monitor')) hallItems.push({ key: 'hm-tasks', id: 'hall-monitor', hmTab: 'tasks', title: 'متابعة المشرفين والموظفين', sub: 'إنجاز المهام اليومية وأسباب التقصير', icon: OPS_ICONS.checklist, color: 'orange', badge: 0 });
    if (hasPerm('dispatch_request') || hasPerm('dispatch_approve')) hallItems.push({ key: 'hm-ord', id: 'dispatch-orders', title: 'أوامر التشفير والإنزال', sub: 'اعتماد وترتيب أولوية التشفير والإنزال', icon: OPS_ICONS.checklist, color: 'amber', badge: pendOrderApproveCnt, danger: pendOrderApproveCnt > 0 });
    if (hasPerm('floor_dispatch') || hasPerm('floor_receive')) hallItems.push({ key: 'hm-ft', id: 'floor-transfers', ftTab: 'receive', title: 'متابعة دفعات النزول للصالة', sub: 'البضاعة في الطريق والفروقات اليومية', icon: OPS_ICONS.receive, color: 'purple', badge: pendTransferCnt, danger: lateTransferCnt > 0 });
    if (hasPerm('requested_items')) hallItems.push({ key: 'hm-req', id: 'requested-items', title: 'متابعة الأصناف المطلوبة يومياً', sub: 'النواقص حسب القسم والمجموعة', icon: OPS_ICONS.requested, color: 'purple', badge: reqPendingCnt });
    if (hasPerm('cashier_needs')) hallItems.push({ key: 'hm-cashier', id: 'hall-monitor', hmTab: 'cashier', title: 'توفير احتياجات الكاشير', sub: 'أكياس · رولات · فكة ومستلزمات الكاشير', icon: OPS_ICONS.receive, color: 'emerald', badge: pendCashierCnt, danger: pendCashierCnt > 0 });
    if (hasPerm('tasks_monitor') || hasPerm('damaged_items') || hasPerm('cashier_needs')) hallItems.push({ key: 'hm-sug', id: 'hall-monitor', hmTab: 'suggestions', title: 'الاقتراحات', sub: 'اقتراحات الموظفين والمشرفين ومتابعتها', icon: OPS_ICONS.msg, color: 'amber', badge: newSugCnt });
    if (hasPerm('manage_tasks')) hallItems.push({ key: 'hm-edit-tasks', id: 'admin-system', admTab: 'org', title: 'إضافة وتعديل المهام', sub: 'إدارة مهام كل مشرف وقسم', icon: OPS_ICONS.checklist, color: 'slate', badge: 0 });

    // 8- إدارة النظام والتقارير
    const adminItems = [];
    if (hasPerm('manage_users')) adminItems.push({ key: 'adm-users', id: 'users-perms', title: 'المستخدمون والصلاحيات', sub: 'إضافة مستخدمين والتحكم بكل صلاحية', icon: OPS_ICONS.users, color: '', badge: 0 });
    if (hasPerm('manage_users')) adminItems.push({ key: 'adm-groups', id: 'users-perms', action: 'new-group', title: 'إضافة قسم / مجموعة', sub: 'إضافة أقسام ومجموعات جديدة للتطبيق', icon: OPS_ICONS.building, color: 'emerald', badge: 0 });
    if (hasPerm('admin_system') || hasPerm('manage_tasks')) adminItems.push({ key: 'adm-org', id: 'admin-system', admTab: 'org', title: 'الهيكل الوظيفي ومهام المشرفين', sub: 'تنظيم الهيكل وإضافة وتعديل المهام اليومية', icon: OPS_ICONS.checklist, color: 'orange', badge: 0 });
    if (hasPerm('admin_system')) adminItems.push({ key: 'adm-staff', id: 'admin-system', admTab: 'staff', title: 'بيانات الموظفين', sub: 'سجل بيانات وحالات الموظفين', icon: OPS_ICONS.users, color: 'slate', badge: activeStaffCnt });
    if (hasPerm('staff_rewards')) adminItems.push({ key: 'adm-rewards', id: 'staff-rewards', title: 'الترقيات والحوافز والتدريب', sub: 'المكافآت · الترقيات · شهادات التقدير · الدورات', icon: OPS_ICONS.trophy, color: 'emerald', badge: monthRewCnt });
    if (hasPerm('violations_log')) adminItems.push({ key: 'adm-viol', id: 'violations', title: 'سجل المخالفات والتنبيهات', sub: 'مراجعة جميع المخالفات والتنبيهات المسجلة', icon: OPS_ICONS.checklist, color: '', badge: monthViolCnt, danger: monthViolCnt > 0 });
    if (hasPerm('eval_admin')) adminItems.push({ key: 'adm-eval-crit', id: 'eval-hub', evTab: 'panel', title: 'معايير تقييم الموظفين', sub: 'إضافة وتعديل معايير ومدة التقييم والمشرفين', icon: OPS_ICONS.trophy, color: 'amber', badge: 0 });
    if (hasPerm('eval_supervise') || hasPerm('eval_admin')) adminItems.push({ key: 'adm-eval-ctrl', id: 'eval-hub', evTab: 'log', title: 'سجل التقييم والتحكم بالأداء', sub: 'مراجعة التقييمات السابقة وشاشة الأداء', icon: OPS_ICONS.trophy, color: 'purple', badge: 0 });
    if (hasPerm('admin_messages')) adminItems.push({ key: 'adm-msgs', id: 'admin-messages', title: 'رسائل الإدارة', sub: 'إرسال تنبيهات ومهام وتحفيز للواجهة', icon: OPS_ICONS.msg, color: 'amber', badge: activeMsgsCnt });
    if (hasPerm('admin_system')) adminItems.push({ key: 'adm-dash', id: 'admin-system', admTab: 'dashboard', title: 'لوحة الإدارة الشاملة', sub: 'نظرة عامة على أداء المركز بالكامل', icon: OPS_ICONS.building, color: 'slate', badge: 0 });
    const opsRepTabs = getAllowedReportTabs().filter((t) => t !== 'monthly');
    if (hasPerm('report_monthly')) adminItems.push({ key: 'adm-monthly', id: 'reports', repTab: 'monthly', title: 'التقرير الشهري الموحد', sub: 'التقييم · المهام · التوالف · التشفير · المخالفات · الحوافز', icon: OPS_ICONS.reports, color: 'purple', badge: 0 });
    if (opsRepTabs.length > 0) adminItems.push({ key: 'adm-reports', id: 'reports', repTab: opsRepTabs[0], title: 'تقارير العمليات والمخازن', sub: `${fmtNum(opsRepTabs.length)} تقرير مفعّل لهذا الحساب`, icon: OPS_ICONS.reports, color: 'emerald', badge: 0 });

    const defs = [
      { id: 'hub-warehouse', num: '1', title: '1- المخازن', icon: OPS_ICONS.receive, color: 'emerald', items: whItems },
      { id: 'hub-entry-photo', num: '2', title: '2- الإدخال والتصوير', icon: OPS_ICONS.entry, color: 'orange', items: entryPhotoItems },
      { id: 'hub-supervisors', num: '3', title: '3- قسم المشرفين والتقييم', icon: OPS_ICONS.trophy, color: 'amber', items: supItems },
      { id: 'hub-barcode', num: '4', title: '4- طباعة الباركود', icon: OPS_ICONS.barcode, color: 'purple', items: bcItems },
      { id: 'daily-coding', num: '5', title: '5- الأعمال بالأجر اليومي', icon: OPS_ICONS.barcode, color: 'emerald', items: dailyItems, direct: true },
      { id: 'maintenance-tools', num: '6', title: '6- العدد والصيانة', icon: OPS_ICONS.wrench, color: 'slate', items: toolsItems, direct: true },
      { id: 'hub-hall-monitor', num: '7', title: '7- متابعة الصالة', icon: OPS_ICONS.checklist, color: 'orange', items: hallItems },
      { id: 'hub-admin', num: '8', title: '8- إدارة النظام والتقارير', icon: OPS_ICONS.building, color: '', items: adminItems },
    ];
    const hubs = defs.filter((h) => h.items.length > 0).map((h) => ({
      ...h,
      sub: h.direct ? h.items[0].sub : h.items.map((x) => x.title).slice(0, 4).join(' · ') + (h.items.length > 4 ? ' ...' : ''),
      badge: h.items.reduce((s, x) => s + Number(x.badge || 0), 0),
      danger: h.items.some((x) => x.danger),
    }));
    // Deduplicate flatItems by EXACT destination signature so no tool ever appears 2-3 times
    const itemSig = (it) => [
      it.id || '',
      it.action || '',
      it.invStatusTab || '',
      it.retTab || '',
      it.deDoc || '',
      it.deStatusTab || '',
      it.deRetTab || '',
      it.evTab || '',
      it.admTab || '',
      it.hmTab || '',
      it.ftTab || '',
      it.repTab || '',
    ].join('|');
    const seenSigs = new Set();
    const flatItems = [];
    for (const h of hubs) {
      for (const it of h.items) {
        const sig = itemSig(it);
        if (seenSigs.has(sig)) continue;
        seenSigs.add(sig);
        flatItems.push(it);
      }
    }
    const role = getRole(currentUser?.roleId);
    const isHallSup = hasPerm('tasks_monitor');
    const myWorkHub = flatItems.length ? {
      id: 'hub-my-work',
      title: isHallSup ? 'متابعة الصالة' : `شاشة ${role?.name || 'العمل'}`,
      sub: flatItems.map((x) => x.title).slice(0, 5).join(' · ') + (flatItems.length > 5 ? ' ...' : ''),
      icon: isHallSup ? OPS_ICONS.checklist : (hubs[0]?.icon || OPS_ICONS.checklist),
      color: isHallSup ? 'orange' : (hubs[0]?.color || ''),
      items: flatItems,
      badge: flatItems.reduce((s, x) => s + Number(x.badge || 0), 0),
      danger: flatItems.some((x) => x.danger),
    } : null;

    return { hubs, flatItems, myWorkHub, hasOps, pendingInvCount };
  }

  function renderHubView(mc, hubId) {
    const { hubs, myWorkHub } = buildHubsData();
    const hub = hubId === 'hub-my-work' ? myWorkHub : hubs.find((h) => h.id === hubId);
    if (!hub) {
      mc.innerHTML = `<div class="panel"><div class="empty-state">لا توجد شاشات متاحة داخل هذا القسم حسب صلاحياتك الحالية.</div></div>`;
      return;
    }
    mc.innerHTML = `
      <div class="panel" style="margin-bottom:14px">
        <div class="panel-header" style="flex-wrap:wrap;gap:8px">
          <div style="flex:1;min-width:170px">
            <h3 class="panel-title">${esc(hub.title)}</h3>
            <div class="muted" style="font-size:12px">${fmtNum(hub.items.length)} أقسام ومهام مفعّلة لهذا الحساب</div>
          </div>
          <button type="button" class="btn btn-outline btn-sm" id="hub-back-btn">→ رجوع</button>
        </div>
      </div>
      <div class="home-menu-grid">
        ${hub.items.map((it, idx) => `
          <button type="button" class="home-menu-card" data-hub-item="${idx}">
            ${it.badge > 0 ? `<span class="hm-badge ${it.danger ? 'danger' : ''}">${fmtNum(it.badge)}</span>` : ''}
            <span class="hm-icon ${it.color}">${it.icon}</span>
            <span class="hm-title">${esc(it.title)}</span>
            <span class="hm-sub">${esc(it.sub)}</span>
          </button>`).join('')}
      </div>
    `;
    mc.querySelector('#hub-back-btn').onclick = () => goBack();
    mc.querySelectorAll('[data-hub-item]').forEach((b) => {
      b.onclick = () => activateHubItem(hub.items[Number(b.dataset.hubItem)]);
    });
  }

  /* ---------- FIRST SCREEN AFTER LOGIN: Admin gets 8 Hubs; Staff get 1 Clean Role Icon (or Direct 1-3 Buttons) ---------- */
  function renderHome(mc) {
    mainFoldersState.openedId = null;
    const role = getRole(currentUser?.roleId);
    const { hubs, flatItems, myWorkHub, hasOps, pendingInvCount } = buildHubsData();
    const receivedInvCount = state.invoices.length - pendingInvCount;
    const isAdminUser = hasPerm('manage_users');

    if (!flatItems.length) {
      mc.innerHTML = `<div class="panel"><div class="empty-state">لا توجد شاشات مفعّلة لهذا الحساب حالياً — راجع مدير المركز لتفعيل الصلاحيات.</div></div>`;
      return;
    }

    const frontMsgsHTML = buildFrontMessagesHTML();
    const alertsHTML = hasOps ? buildAlertBannersHTML() : '';
    const coachHTML = hasPerm('tasks_monitor') ? buildHallCoachBannerHTML() : '';
    const raceCardHTML = hasPerm('eval_supervise') ? buildHomeRaceCardHTML() : '';
    const userGroups = getUserAllowedGroups();
    const grpInfo = userGroups ? ` · المجموعات: ${userGroups.map((g) => getGroupLabel(g)).join('، ')}` : '';
    const invSummary = hasOps ? ` · غير مستلمة: ${fmtNum(pendingInvCount)} · مستلمة: ${fmtNum(receivedInvCount)}` : '';

    const useDirect = flatItems.length <= 3;
    const useSingleRoleCard = !isAdminUser && !useDirect && Boolean(myWorkHub);

    mc.innerHTML = `
      <div class="home-welcome-bar">
        <div>
          <div class="home-welcome-title">أهلاً يا ${esc(currentUser?.name || '')} 👋</div>
          <div class="home-welcome-sub">${esc(role.name)}${esc(grpInfo)}${esc(invSummary)}</div>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          <button type="button" class="btn btn-outline btn-sm" id="home-suggest-btn">💡 اقتراح</button>
          <button type="button" class="btn btn-outline btn-sm" id="home-change-pin-btn">🔑 تغيير رمزي</button>
          ${isAdminUser ? `<button type="button" class="btn btn-success btn-sm" id="home-devices-btn">🟢 الأجهزة المتصلة</button>` : ''}
          ${hasPerm('view_invoices') ? `<button type="button" class="btn btn-outline btn-sm" id="home-quick-folders">فتح مجلدات الفواتير</button>` : ''}
        </div>
      </div>
      ${coachHTML}
      ${frontMsgsHTML}
      ${raceCardHTML}
      ${alertsHTML}
      ${useDirect
        ? `<div class="home-menu-grid">
            ${flatItems.map((it, idx) => `
              <button type="button" class="home-menu-card" data-home-direct="${idx}">
                ${it.badge > 0 ? `<span class="hm-badge ${it.danger ? 'danger' : ''}">${fmtNum(it.badge)}</span>` : ''}
                <span class="hm-icon ${it.color}">${it.icon}</span>
                <span class="hm-title">${esc(it.title)}</span>
                <span class="hm-sub">${esc(it.sub)}</span>
              </button>`).join('')}
          </div>`
        : (useSingleRoleCard
          ? `<div style="max-width:460px;margin:0 auto">
              <button type="button" class="hub-card" data-hm-go="hub-my-work" style="width:100%;padding:28px 18px 24px">
                ${myWorkHub.badge > 0 ? `<span class="hm-badge ${myWorkHub.danger ? 'danger' : ''}">${fmtNum(myWorkHub.badge)}</span>` : ''}
                <span class="hm-icon ${myWorkHub.color}" style="width:66px;height:66px;border-radius:20px">${myWorkHub.icon}</span>
                <span class="hub-card-title" style="font-size:20px">${esc(myWorkHub.title)}</span>
                <span class="hub-card-sub" style="font-size:13px">${esc(myWorkHub.sub)}</span>
                <span class="hub-count-pill tabular" style="font-size:12px;padding:4px 14px">${fmtNum(myWorkHub.items.length)} مهام مفعّلة لك — اضغط للدخول</span>
              </button>
            </div>`
          : `<div class="hub-grid">
              ${hubs.map((h) => `
                <button type="button" class="hub-card" data-hm-go="${h.id}">
                  ${h.badge > 0 ? `<span class="hm-badge ${h.danger ? 'danger' : ''}">${fmtNum(h.badge)}</span>` : ''}
                  <span class="hm-icon ${h.color}">${h.icon}</span>
                  <span class="hub-card-title">${esc(h.title)}</span>
                  <span class="hub-card-sub">${esc(h.sub)}</span>
                  ${h.direct ? `<span class="hub-count-pill">دخول مباشر</span>` : `<span class="hub-count-pill tabular">${fmtNum(h.items.length)} أقسام</span>`}
                </button>`).join('')}
            </div>`)}
    `;

    bindHallCoachBanner(mc, () => renderHome(mc));
    bindFrontMessages(mc, () => renderHome(mc));
    if (hasOps) bindAlertBanners(mc);
    const sgBtn = mc.querySelector('#home-suggest-btn');
    if (sgBtn) sgBtn.onclick = () => openQuickSuggestionModal(() => renderHome(mc));
    const cpBtn = mc.querySelector('#home-change-pin-btn');
    if (cpBtn) cpBtn.onclick = () => openChangeMyPinModal();
    const devHome = mc.querySelector('#home-devices-btn');
    if (devHome) devHome.onclick = () => openDevicesMonitorModal();
    const openStars = mc.querySelector('#home-open-stars');
    if (openStars) openStars.onclick = () => openStarsDisplay('all');
    const qf = mc.querySelector('#home-quick-folders');
    if (qf) qf.onclick = () => { mainFoldersState.openedId = null; go('today-invoices'); };
    mc.querySelectorAll('[data-hm-go]').forEach((b) => {
      b.onclick = () => go(b.dataset.hmGo);
    });
    mc.querySelectorAll('[data-home-direct]').forEach((b) => {
      b.onclick = () => activateHubItem(flatItems[Number(b.dataset.homeDirect)]);
    });
  }

  /* ---------- 1- العمليات (1- إضافة فاتورة | 2- إضافة مردود | فواتير المخازن) ---------- */
  function renderOpsHub(mc) {
    const canAddInv = hasPerm('add_invoice');
    const canAddRet = hasPerm('add_return');
    const canViewInv = hasPerm('view_invoices') || hasPerm('keeper_receive') || canAddInv;
    const pendInv = state.invoices.filter((i) => invStatus(i) === 'pending').length;
    const recInv = state.invoices.length - pendInv;
    const pendRet = getPendingReturns().length;

    mc.innerHTML = `
      <div class="panel">
        <div class="panel-header">
          <h3 class="panel-title">1- العمليات</h3>
          <button type="button" class="btn btn-outline btn-sm" id="ops-home-btn">← القائمة الرئيسية</button>
        </div>
        <div class="panel-body">
          ${buildAlertBannersHTML()}
          <div class="ops-hub-grid">
            ${canAddInv ? `
              <button type="button" class="ops-hub-card" id="ops-add-inv">
                <span class="hm-icon">${OPS_ICONS.invoice}</span>
                <span>
                  <strong>1- إضافة فاتورة</strong>
                  <small>اسم المورد · رقم الفاتورة · صورة الفاتورة · عدد الكراتين</small>
                </span>
              </button>` : ''}
            ${canAddRet ? `
              <button type="button" class="ops-hub-card" id="ops-add-ret">
                <span class="hm-icon orange">${OPS_ICONS.ret}</span>
                <span>
                  <strong>2- إضافة مردود${pendRet > 0 ? ` (${fmtNum(pendRet)} معلّق)` : ''}</strong>
                  <small>اسم التاجر · الباركود إجباري · سبب الإرجاع وتنبيه يومي</small>
                </span>
              </button>` : ''}
            ${canViewInv ? `
              <button type="button" class="ops-hub-card" id="ops-folders">
                <span class="hm-icon emerald">${OPS_ICONS.receive}</span>
                <span>
                  <strong>فواتير المخازن</strong>
                  <small>${fmtNum(pendInv)} غير مستلمة · ${fmtNum(recInv)} مستلمة</small>
                </span>
              </button>` : ''}
          </div>
        </div>
      </div>
    `;
    bindAlertBanners(mc);
    mc.querySelector('#ops-home-btn').onclick = () => go('home');
    const a = mc.querySelector('#ops-add-inv'); if (a) a.onclick = () => { resetDraftInv(); go('add-invoice'); };
    const r = mc.querySelector('#ops-add-ret'); if (r) r.onclick = () => go('returns');
    const f = mc.querySelector('#ops-folders'); if (f) f.onclick = () => { mainFoldersState.statusTab = pendInv > 0 ? 'pending' : 'received'; mainFoldersState.openedId = null; go('today-invoices'); };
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
                <div style="display:flex;gap:6px;flex-wrap:wrap">
                  <button type="button" class="btn btn-outline btn-sm" data-open-inv-photo="${esc(inv.id)}">تكبير صورة الفاتورة</button>
                  <button type="button" class="btn btn-wa btn-sm" data-wa-kind="invoice" data-wa-id="${esc(inv.id)}">📲 واتساب</button>
                </div>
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
          ? `<div class="empty-state">لا توجد أصناف مسجلة في هذه الفاتورة (تم استلامها/ترحيلها بدون أصناف).</div>`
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
                      ${it.photo ? `<div style="margin-top:6px"><button type="button" class="btn btn-wa btn-xs" data-wa-kind="item" data-wa-id="${esc(it.id)}">📲 إرسال بالواتساب</button></div>` : ''}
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
            ${rows.length === 0
              ? `<tr><td colspan="${canCost ? 9 : 7}" class="empty-state">لا توجد أصناف مسجلة في هذه الفاتورة (تم استلامها/ترحيلها بدون أصناف).</td></tr>`
              : rows.map((it) => {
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
              <span class="badge ${invStatus(inv) === 'received' ? 'badge-success' : 'badge-warning'}">${invStatus(inv) === 'received' ? 'مستلمة في المخازن' : 'غير مستلمة'}</span>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:8px">
              ${invStatus(inv) === 'received' && canPhoto
                ? `<button type="button" class="btn btn-success btn-sm" id="inv-det-prep-lines">✨ تجهيز بنود الفاتورة للمشرفين</button>`
                : ''}
              ${invStatus(inv) === 'received' && (hasPerm('dispatch_request') || hasPerm('dispatch_approve'))
                ? `<button type="button" class="btn btn-orange btn-sm" id="inv-det-dispatch">📋 طلب تشفير / إنزال أصناف</button>`
                : ''}
              ${invStatus(inv) === 'received' && canRevertInvoice()
                ? `<button type="button" class="btn btn-outline btn-sm" id="inv-det-edit">✎ تعديل الفاتورة</button>
                   <button type="button" class="btn btn-danger-outline btn-sm" id="inv-det-revert">↩ إرجاع لغير مستلمة</button>`
                : ''}
              ${canDeleteRecords() ? `<button type="button" class="btn btn-danger-outline btn-sm" id="inv-det-del">🗑 حذف الفاتورة</button>` : ''}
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
      const prepBtn = host.querySelector('#inv-det-prep-lines');
      if (prepBtn) prepBtn.onclick = () => openPrepareDispatchLinesModal(inv, () => rerender());
      const dispBtn = host.querySelector('#inv-det-dispatch');
      if (dispBtn) dispBtn.onclick = () => openInvoiceDispatchOrderModal(inv, rows, () => rerender());
      const edBtn = host.querySelector('#inv-det-edit');
      if (edBtn) edBtn.onclick = () => openEditReceivedInvoiceModal(inv.id, () => rerender());
      const revBtn = host.querySelector('#inv-det-revert');
      if (revBtn) revBtn.onclick = () => openRevertInvoiceModal(inv.id, () => {
        stateObj.openedId = null;
        stateObj.statusTab = 'pending';
        setDocTitleForInvoice(null);
        rerender();
      });
      const delBtn = host.querySelector('#inv-det-del');
      if (delBtn) delBtn.onclick = () => openDeleteInvoiceModal(inv.id, () => {
        stateObj.openedId = null;
        setDocTitleForInvoice(null);
        rerender();
      });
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
        const keeperAlert = (canRecv && list.length > 0) ? `
          <div class="motiv-banner keeper">
            <div class="motiv-banner-text">
              <strong>📦 همّتك يا ${esc(currentUser?.name || 'أمين المخازن')}!</strong>
              <span>${esc(pickMotiv(MOTIVATION_KEEPER, currentUser?.name, list.length))}</span>
            </div>
          </div>` : '';
        gridHost.innerHTML = `${keeperAlert}
          <div class="inv-folders-grid">
            ${list.map((inv) => {
              const tIso = inv.createdAt || inv.date;
              const tLvl = elapsedLevel(tIso);
              const savedCnt = Array.isArray(inv.savedDraftItems) ? inv.savedDraftItems.length : 0;
              return `
              <div class="inv-folder-card pending-card">
                <span class="inv-folder-icon pending-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>
                </span>
                <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:6px">
                  <span class="badge badge-red tabular">${esc(inv.invoiceNo)}</span>
                  <span class="badge badge-warning">غير مستلمة</span>
                  ${inv.revertedAt ? `<span class="badge badge-red">↩ مسترجعة للتعديل</span>` : ''}
                  ${tIso ? `<span class="timer-pill ${tLvl}" data-live-timer="${esc(tIso)}" data-live-prefix="منذ ">منذ ${fmtElapsed(tIso)}</span>` : ''}
                </div>
                <span class="inv-folder-supplier">${esc(inv.supplierName)}</span>
                <span class="inv-folder-meta">
                  <span class="badge badge-neutral tabular">${esc(inv.date)}</span>
                  <span class="badge badge-orange tabular">${fmtNum(inv.cartons || 0)} كرتون</span>
                  ${inv.photo && hasPerm('invoice_photo') ? `<span class="badge badge-success">📷 مرفقة صورة</span>` : ''}
                  ${savedCnt > 0 ? `<span class="badge badge-neutral tabular">${fmtNum(savedCnt)} أصناف محفوظة</span>` : ''}
                </span>
                ${inv.revertNote ? `<div class="notice-box" style="width:100%;padding:6px 9px;font-size:11.5px;background:#fef2f2;border-color:#fecaca;color:#991b1b"><strong>سبب الاسترجاع:</strong> ${esc(inv.revertNote)}${inv.revertedByName ? ` — (${esc(inv.revertedByName)})` : ''}</div>` : ''}
                ${inv.createdByName ? `<div class="muted" style="font-size:11px">أُضيفت بواسطة: ${esc(inv.createdByName)}</div>` : ''}
                ${canRecv
                  ? `<div style="display:flex;flex-wrap:wrap;gap:6px;width:100%;margin-top:4px">
                      <button type="button" class="btn btn-success btn-sm" style="flex:1.2" data-quick-recv="${inv.id}" title="استلام مباشر ونقلها فوراً إلى مجلد الفواتير المستلمة">✓ استلام ← للمستلمة</button>
                      <button type="button" class="btn btn-outline btn-sm" style="flex:1.2" data-recv-inv="${inv.id}">فتح واستلام</button>
                      <button type="button" class="btn btn-outline btn-sm" data-edit-pend="${inv.id}" title="تعديل بيانات الفاتورة">✎ تعديل</button>
                      ${canDeleteRecords() ? `<button type="button" class="btn btn-danger-outline btn-sm" data-del-pend="${inv.id}" title="حذف الفاتورة نهائياً">🗑 حذف</button>` : ''}
                    </div>`
                  : `<div style="display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:6px;margin-top:4px"><span class="muted" style="font-size:11.5px;font-weight:700">بانتظار استلام أمين المخزن</span>${canDeleteRecords() ? `<button type="button" class="btn btn-danger-outline btn-xs" data-del-pend="${inv.id}">🗑 حذف</button>` : ''}</div>`}
              </div>`;
            }).join('')}
          </div>`;

        gridHost.querySelectorAll('[data-edit-pend]').forEach((btn) => {
          btn.onclick = () => openEditPendingInvoiceModal(btn.dataset.editPend, () => rerender());
        });
        gridHost.querySelectorAll('[data-del-pend]').forEach((btn) => {
          btn.onclick = () => openDeleteInvoiceModal(btn.dataset.delPend, () => rerender());
        });
        gridHost.querySelectorAll('[data-quick-recv]').forEach((btn) => {
          btn.onclick = async () => {
            const inv = state.invoices.find((i) => i.id === btn.dataset.quickRecv);
            if (!inv) return;
            if (!inv.photo) {
              toast('لا يمكن استلام الفاتورة بدون صورة! أضف صورة الفاتورة أولاً.', 'warning');
              startReceiveInvoice(inv.id);
              return;
            }
            const now = new Date().toISOString();
            if (Array.isArray(inv.savedDraftItems) && inv.savedDraftItems.length) {
              const reposted = inv.savedDraftItems.map((x) => ({
                id: uid('it'), invoiceId: inv.id, invoiceNo: inv.invoiceNo, supplierName: inv.supplierName,
                itemNo: x.itemNo || '1', name: x.name, initialQty: Number(x.qty || 1), receivedQty: 0, returnedQty: 0,
                remainingQty: Number(x.qty || 1), unitCost: (x.cost !== null && x.cost !== undefined && x.cost !== '') ? Number(x.cost) : null,
                groupId: x.groupId || inv.groupId || '', groupName: x.groupName || inv.groupName || '',
                photo: x.photo || '', createdAt: now,
              }));
              state.items.unshift(...reposted);
            }
            inv.savedDraftItems = [];
            inv.revertNote = '';
            inv.revertedAt = '';
            inv.revertedByName = '';
            inv.status = 'received';
            if (!inv.entryStatus) inv.entryStatus = 'pending';
            if (!inv.photoStatus) inv.photoStatus = 'pending';
            inv.receivedAt = now;
            inv.receivedByName = currentUser.name;
            inv.updatedAt = now;
            queueOp(`استلام سريع للفاتورة ${inv.invoiceNo} — ${inv.supplierName}`);
            await persistState();
            toast(`تم استلام الفاتورة ${inv.invoiceNo} وترحيلها إلى «12- تصوير الأصناف» و«الإدخال ← فواتير غير مشتغلة»`, 'success');
            rerender();
          };
        });
        gridHost.querySelectorAll('[data-recv-inv]').forEach((btn) => {
          btn.onclick = () => startReceiveInvoice(btn.dataset.recvInv);
        });
        return;
      }

      const canRev = canRevertInvoice();
      gridHost.innerHTML = `
        <div class="inv-folders-grid">
          ${list.map((inv) => {
            const count = state.items.filter((i) => i.invoiceId === inv.id).length;
            const isEntryDone = invEntryStatus(inv) === 'done';
            const grpLbl = getGroupLabel(inv);
            return `
              <div class="inv-folder-card" style="cursor:pointer" data-open-inv="${inv.id}">
                <span class="inv-folder-icon">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>
                </span>
                <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:6px">
                  <span class="badge badge-red tabular">${esc(inv.invoiceNo)}</span>
                  <span class="badge ${isEntryDone ? 'badge-success' : 'badge-warning'}">${isEntryDone ? '✓ مشتغلة' : 'غير مشتغلة'}</span>
                  <span class="badge ${invPhotoStatus(inv) === 'done' ? 'badge-success' : 'badge-orange'}">${invPhotoStatus(inv) === 'done' ? '📷 تم التصوير' : '📷 بانتظار التصوير'}</span>
                </div>
                <span class="inv-folder-supplier">${esc(inv.supplierName)}</span>
                <span class="inv-folder-meta">
                  ${grpLbl ? `<span class="group-badge">${esc(grpLbl)}</span>` : ''}
                  <span class="badge badge-neutral tabular">${esc(inv.date)}</span>
                  ${inv.cartons ? `<span class="badge badge-warning tabular">${fmtNum(inv.cartons)} كرتون</span>` : ''}
                  <span class="badge badge-orange tabular">${count} أصناف</span>
                </span>
                <div style="display:flex;flex-wrap:wrap;gap:6px;width:100%;margin-top:6px">
                  <button type="button" class="btn btn-outline btn-sm" style="flex:0.8" data-open-inv="${inv.id}">عرض</button>
                  ${canRev ? `<button type="button" class="btn btn-outline btn-sm" style="flex:1" data-edit-recv="${inv.id}">✎ تعديل</button>` : ''}
                  ${canRev ? `<button type="button" class="btn btn-danger-outline btn-sm" style="flex:1" data-rev-inv="${inv.id}">↩ إرجاع</button>` : ''}
                  ${canDeleteRecords() ? `<button type="button" class="btn btn-danger-outline btn-sm" data-del-recv="${inv.id}" title="حذف الفاتورة نهائياً">🗑 حذف</button>` : ''}
                </div>
              </div>`;
          }).join('')}
        </div>`;

      gridHost.querySelectorAll('[data-open-inv]').forEach((card) => {
        card.onclick = (e) => {
          if (e.target.closest('[data-rev-inv]') || e.target.closest('[data-edit-recv]') || e.target.closest('[data-del-recv]')) return;
          stateObj.openedId = card.dataset.openInv;
          rerender();
          window.scrollTo({ top: 0, behavior: 'instant' });
        };
      });
      gridHost.querySelectorAll('[data-edit-recv]').forEach((btn) => {
        btn.onclick = (e) => {
          e.stopPropagation();
          openEditReceivedInvoiceModal(btn.dataset.editRecv, () => rerender());
        };
      });
      gridHost.querySelectorAll('[data-rev-inv]').forEach((btn) => {
        btn.onclick = (e) => {
          e.stopPropagation();
          openRevertInvoiceModal(btn.dataset.revInv, () => rerender());
        };
      });
      gridHost.querySelectorAll('[data-del-recv]').forEach((btn) => {
        btn.onclick = (e) => {
          e.stopPropagation();
          openDeleteInvoiceModal(btn.dataset.delRecv, () => rerender());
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

  const mainFoldersState = { supplier: '', date: '', openedId: null, statusTab: 'pending' };
  const reportFoldersState = { supplier: '', date: '', openedId: null, statusTab: 'received' };

  /* ---------- فواتير المخازن: مجلدات غير مستلمة + مستلمة مرتبة من الأحدث للأقدم ---------- */
  function renderTodayInvoices(mc) {
    if (!hasPerm('view_invoices') && !hasPerm('keeper_receive')) {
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

  /* ---------- STAGE 1: إضافة فاتورة (اسم المورد + رقم الفاتورة + صورة الفاتورة + عدد الكراتين → غير مستلمة) ---------- */
  function renderAddInvoice(mc) {
    if (!hasPerm('add_invoice')) { mc.innerHTML = `<div class="empty-state">ليس لديك صلاحية إضافة فاتورة.</div>`; return; }
    if (!draftInv || draftInv.receivingInvoiceId) resetDraftInv();

    const supplierOpts = getSuppliers().map((s) => `<option value="${esc(s)}"></option>`).join('');
    const pendingCount = state.invoices.filter((i) => invStatus(i) === 'pending').length;
    const canInvPhoto = hasPerm('invoice_photo');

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
            سجّل بيانات الفاتورة (المورد، رقم الفاتورة، عدد الكراتين، و<strong>صورة الفاتورة الإجبارية</strong>) لتُحفظ في <strong>«فواتير غير مستلمة»</strong>. بعدها يستلمها أمين المخازن بسرعة، ثم ترحّل تلقائياً إلى شاشة <strong>«12- تصوير الأصناف»</strong> لموظف التصوير.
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
              ${canInvPhoto ? `
                <div class="input-group form-full">
                  <label>صورة الفاتورة * <span class="muted" style="font-weight:600;font-size:11.5px">(إجبارية قبل استلام الفاتورة — تظهر فقط لمن يملك صلاحية «صورة فاتورة»)</span></label>
                  <div class="photo-upload-box" id="f-add-inv-photo-box">
                    ${draftInv.photo ? `<img src="${esc(draftInv.photo)}" class="photo-upload-preview" data-zoom="${esc(draftInv.photo)}" data-cap="صورة الفاتورة" />` : `<div class="item-thumb-ph" style="width:68px;height:68px;border-color:var(--brand-red-border);color:var(--brand-red-dark)">فاتورة *</div>`}
                    <label class="file-btn">التقاط بالكاميرا<input type="file" accept="image/*" capture="environment" id="f-add-inv-cam" /></label>
                    <label class="file-btn">اختيار من المعرض<input type="file" accept="image/*" id="f-add-inv-file" /></label>
                    ${draftInv.photo ? `<button type="button" class="btn btn-danger-outline btn-sm" id="f-add-inv-del">حذف الصورة</button>` : ''}
                  </div>
                </div>` : ''}
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:18px">
              <button type="submit" id="save-pending-inv-btn" class="btn btn-orange btn-lg">حفظ في فواتير غير مستلمة</button>
            </div>
          </form>
        </div>
      </div>
    `;

    bindZoom(mc);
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
    const onAddPhoto = async (e) => {
      const f = e.target.files?.[0]; if (!f) return;
      draftInv.photo = await compressImg(f, 1000, 0.78);
      renderAddInvoice(mc);
      toast('تم إرفاق صورة الفاتورة', 'success');
    };
    const camEl = mc.querySelector('#f-add-inv-cam'); if (camEl) camEl.onchange = onAddPhoto;
    const fileEl = mc.querySelector('#f-add-inv-file'); if (fileEl) fileEl.onchange = onAddPhoto;
    const delEl = mc.querySelector('#f-add-inv-del'); if (delEl) delEl.onclick = () => { draftInv.photo = ''; renderAddInvoice(mc); };

    mc.querySelector('#add-pending-inv-form').onsubmit = async (e) => {
      e.preventDefault();
      const sup = draftInv.supplierName.trim();
      const invNo = draftInv.invoiceNo.trim();
      const cartons = Math.floor(Number(draftInv.cartons));
      const date = draftInv.date || todayISO();
      if (!sup) { toast('أدخل اسم المورد', 'warning'); return mc.querySelector('#f-supplier').focus(); }
      if (!invNo) { toast('أدخل رقم الفاتورة', 'warning'); return mc.querySelector('#f-invno').focus(); }
      if (!cartons || cartons <= 0) { toast('أدخل عدد الكراتين بشكل صحيح', 'warning'); return mc.querySelector('#f-cartons').focus(); }
      if (canInvPhoto && !draftInv.photo) {
        toast('يجب إضافة صورة الفاتورة أولاً (إجبارية قبل حفظ واستلام الفاتورة)', 'warning');
        const pbox = mc.querySelector('#f-add-inv-photo-box');
        if (pbox) pbox.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }

      const now = new Date().toISOString();
      state.invoices.unshift({
        id: uid('iv'),
        invoiceNo: invNo,
        supplierName: sup,
        cartons,
        status: 'pending',
        date,
        photo: draftInv.photo || '',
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

  /* ---------- STAGE 2: استلام سريع لأمين المخازن (صورة الفاتورة الإجبارية + المجموعة → ترحيل تلقائي لتصوير الأصناف والإدخال) ---------- */
  function renderReceiveInvoiceDetails(mc) {
    if (!canReceiveInvoice()) { mc.innerHTML = `<div class="empty-state">ليس لديك صلاحية استلام الفواتير.</div>`; return; }
    const inv = draftInv && draftInv.receivingInvoiceId
      ? state.invoices.find((i) => i.id === draftInv.receivingInvoiceId)
      : null;
    if (!inv) {
      mc.innerHTML = `<div class="panel"><div class="empty-state">اختر فاتورة من بند «فواتير غير مستلمة» واضغط «استلام الفاتورة».</div><div style="text-align:center;padding-bottom:24px"><button type="button" class="btn btn-primary" id="go-pend-empty">فتح الفواتير غير المستلمة</button></div></div>`;
      mc.querySelector('#go-pend-empty').onclick = () => {
        mainFoldersState.statusTab = 'pending';
        mainFoldersState.openedId = null;
        go('today-invoices');
      };
      return;
    }

    const canInvPhoto = hasPerm('invoice_photo');
    const allGroups = getGroups();
    if (!draftInv.groupId && inv.groupId) draftInv.groupId = inv.groupId;
    const selectedGroupObj = draftInv.groupId ? getGroupById(draftInv.groupId) : null;
    const currentInvPhoto = draftInv.photo || inv.photo || '';

    mc.innerHTML = `
      <div class="panel">
        <div class="panel-header">
          <h3 class="panel-title">استلام الفاتورة (مبسّط وسريع لأمين المخازن)</h3>
          <button type="button" class="btn btn-outline btn-sm" id="back-pending-btn">← العودة للفواتير غير المستلمة</button>
        </div>
        <div class="panel-body">
          <div class="receive-summary-bar">
            <div class="receive-summary-item"><small>رقم الفاتورة</small><strong class="tabular" style="color:var(--brand-red-dark)">${esc(inv.invoiceNo)}</strong></div>
            <div class="receive-summary-item"><small>اسم المورد</small><strong>${esc(inv.supplierName)}</strong></div>
            <div class="receive-summary-item"><small>عدد الكراتين</small><strong class="tabular">${fmtNum(inv.cartons || 0)} كرتون</strong></div>
            <div class="receive-summary-item"><small>التاريخ</small><strong class="tabular">${esc(inv.date)}</strong></div>
            <span class="badge badge-warning" style="margin-right:auto">${inv.revertedAt ? '↩ إعادة استلام للتصحيح' : 'قيد الاستلام'}</span>
          </div>

          <div class="notice-box" style="margin-top:12px">
            <strong>الخطوة التالية تلقائياً:</strong> بعد تأكيد الاستلام هنا، تُرحَّل الفاتورة فوراً إلى <strong>«12- تصوير الأصناف»</strong> ليقوم موظف التصوير بإدخال الأصناف وتصويرها بموجب الفاتورة، وإلى <strong>«3- الإدخال»</strong>.
          </div>

          ${inv.revertedAt ? `
            <div class="notice-box" style="margin-top:12px;background:#fef2f2;border-color:#fecaca;color:#991b1b">
              <strong>فاتورة مسترجعة للتصحيح${inv.revertedByName ? ` (${esc(inv.revertedByName)})` : ''}:</strong>
              ${inv.revertNote ? esc(inv.revertNote) : 'تم استرجاعها من المستلمة لإعادة الاستلام بشكل صحيح.'}
              ${draftInv.items.length ? ` — سيتم الحفاظ على <strong>${fmtNum(draftInv.items.length)}</strong> أصناف سابقة وترحيلها كما هي لشاشة التصوير.` : ''}
            </div>` : ''}

          ${!inv.revertedAt && draftInv.items.length ? `
            <div class="notice-box" style="margin-top:12px">
              توجد <strong>${fmtNum(draftInv.items.length)}</strong> أصناف محفوظة مسبقاً على هذه الفاتورة — سيتم الحفاظ عليها تلقائياً وترحيلها مع الفاتورة.
            </div>` : ''}

          <div class="up-groups-box" style="margin-top:16px">
            <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:10px">
              <div class="up-groups-title" style="margin:0"><span class="step-badge" style="margin-left:6px">1</span> اختر المجموعة (لعدم تداخل صور الأقسام عند المشرفين):</div>
              <button type="button" class="btn btn-outline btn-xs" id="ri-add-group-btn">+ إضافة مجموعة جديدة</button>
            </div>
            <div class="group-pills" id="ri-group-pills">
              ${allGroups.map((g) => `
                <button type="button" class="group-pill ${draftInv.groupId === g.id ? 'active' : ''}" data-ri-grp="${esc(g.id)}">
                  ${esc(g.no)} - ${esc(g.name)}
                </button>`).join('')}
            </div>
            ${selectedGroupObj ? `<div class="muted" style="font-size:11.5px;margin-top:8px">المجموعة المحددة حالياً: <strong>${esc(selectedGroupObj.no)} - ${esc(selectedGroupObj.name)}</strong>.</div>` : `<div class="muted" style="font-size:11.5px;margin-top:8px">يمكنك اختيار المجموعة الآن أو تعديلها لاحقاً في شاشة «12- تصوير الأصناف».</div>`}
          </div>

          ${canInvPhoto ? `
            <div class="input-group" style="margin-top:16px">
              <label>صورة الفاتورة * <span class="muted" style="font-weight:600;font-size:11.5px">(إجبارية قبل استلام الفاتورة — تظهر فقط لمن يملك صلاحية «صورة فاتورة»)</span></label>
              <div class="photo-upload-box" id="f-inv-photo-box">
                ${currentInvPhoto ? `<img src="${esc(currentInvPhoto)}" class="photo-upload-preview" data-zoom="${esc(currentInvPhoto)}" data-cap="صورة الفاتورة ${esc(inv.invoiceNo)}" />` : `<div class="item-thumb-ph" style="width:68px;height:68px;border-color:var(--brand-red-border);color:var(--brand-red-dark)">فاتورة *</div>`}
                <label class="file-btn">التقاط بالكاميرا<input type="file" accept="image/*" capture="environment" id="f-inv-cam" /></label>
                <label class="file-btn">اختيار من المعرض<input type="file" accept="image/*" id="f-inv-file" /></label>
                ${currentInvPhoto && draftInv.photo ? `<button type="button" class="btn btn-danger-outline btn-sm" id="f-inv-del">حذف الصورة</button>` : ''}
                ${inv.photo ? `<button type="button" class="btn btn-wa btn-sm" data-wa-kind="invoice" data-wa-id="${esc(inv.id)}">📲 واتساب</button>` : ''}
              </div>
            </div>` : `<div class="notice-box" style="margin-top:14px">صورة الفاتورة مخفية عن هذا الحساب حسب الصلاحيات</div>`}

          <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:20px;align-items:center">
            <button type="button" id="save-invoice-final-btn" class="btn btn-success btn-lg" style="flex:1;min-width:240px">
              ✓ تأكيد استلام الفاتورة وترحيلها لتصوير الأصناف
            </button>
          </div>
        </div>
      </div>
    `;

    mc.querySelector('#back-pending-btn').onclick = () => {
      resetDraftInv();
      mainFoldersState.statusTab = 'pending';
      mainFoldersState.openedId = null;
      go('today-invoices');
    };
    mc.querySelector('#ri-add-group-btn').onclick = () => promptAddCustomGroup((grp) => {
      draftInv.groupId = grp.id;
      draftInv.itemGroupId = grp.id;
      renderReceiveInvoiceDetails(mc);
    });
    mc.querySelectorAll('[data-ri-grp]').forEach((btn) => {
      btn.onclick = () => {
        draftInv.groupId = btn.dataset.riGrp;
        draftInv.itemGroupId = btn.dataset.riGrp;
        renderReceiveInvoiceDetails(mc);
      };
    });

    const handleInvPhoto = async (e) => {
      const f = e.target.files?.[0]; if (!f) return;
      draftInv.photo = await compressImg(f, 1000, 0.78);
      renderReceiveInvoiceDetails(mc); toast('تم إرفاق صورة الفاتورة', 'success');
    };
    const invCam = mc.querySelector('#f-inv-cam'); if (invCam) invCam.onchange = handleInvPhoto;
    const invFile = mc.querySelector('#f-inv-file'); if (invFile) invFile.onchange = handleInvPhoto;
    const invDel = mc.querySelector('#f-inv-del'); if (invDel) invDel.onclick = () => { draftInv.photo = ''; inv.photo = ''; renderReceiveInvoiceDetails(mc); };

    mc.querySelector('#save-invoice-final-btn').onclick = async () => {
      const finalInvPhoto = draftInv.photo || inv.photo || '';
      if (!finalInvPhoto) {
        toast(
          canInvPhoto
            ? 'لا يمكن استلام الفاتورة بدون صورة! أضف صورة الفاتورة بالأعلى أولاً.'
            : 'لا يمكن استلام الفاتورة قبل إضافة صورة الفاتورة (تأكد من تفعيل صلاحية «صورة فاتورة»).',
          'warning'
        );
        const pbox = mc.querySelector('#f-inv-photo-box');
        if (pbox) pbox.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }

      const invGrp = draftInv.groupId ? getGroupById(draftInv.groupId) : null;
      const now = new Date().toISOString();
      inv.status = 'received';
      if (!inv.entryStatus) inv.entryStatus = 'pending';
      inv.photoStatus = inv.photoStatus === 'done' ? 'done' : 'pending';
      inv.photo = finalInvPhoto;
      if (invGrp) { inv.groupId = invGrp.id; inv.groupName = invGrp.name; }
      inv.savedDraftItems = [];
      inv.revertNote = '';
      inv.revertedAt = '';
      inv.revertedByName = '';
      inv.receivedAt = now;
      inv.receivedByName = currentUser.name;
      inv.updatedAt = now;

      const posted = (draftInv.items || []).map((x) => ({
        id: uid('it'), invoiceId: inv.id, invoiceNo: inv.invoiceNo, supplierName: inv.supplierName,
        itemNo: x.itemNo || '1', name: x.name, initialQty: Number(x.qty || 1), receivedQty: 0, returnedQty: 0,
        remainingQty: Number(x.qty || 1), unitCost: (x.cost !== null && x.cost !== undefined && x.cost !== '') ? Number(x.cost) : null,
        groupId: x.groupId || (invGrp ? invGrp.id : ''), groupName: x.groupName || (invGrp ? invGrp.name : ''),
        photo: x.photo || '', createdAt: now, updatedAt: now,
      }));
      if (posted.length) state.items.unshift(...posted);
      queueOp(`استلام سريع للفاتورة ${inv.invoiceNo} — ${inv.supplierName}${invGrp ? ` (${invGrp.name})` : ''}${posted.length ? ` (حفظ ${posted.length} أصناف سابقة)` : ''}`);
      await persistState();
      resetDraftInv();
      toast(`تم استلام الفاتورة ${inv.invoiceNo} وترحيلها إلى «12- تصوير الأصناف» و«الإدخال ← فواتير غير مشتغلة»`, 'success');
      mainFoldersState.statusTab = 'received';
      mainFoldersState.openedId = null;
      go('today-invoices');
    };

    bindZoom(mc);
  }

  /* ---------- STAGE 3: 12- تصوير الأصناف (موظف مستقل يستلم الفاتورة من المخازن ويصور الأصناف بموجبها) ---------- */
  function openPhotoItemEditModal(itemId, inv, onDone) {
    if (!hasPerm('item_photography')) { toast('ليس لديك صلاحية تعديل الأصناف', 'warning'); return; }
    const it = state.items.find((x) => x.id === itemId);
    if (!it) return;
    const root = document.getElementById('modal-root');
    if (!root) return;
    const canCost = hasPerm('view_cost');
    const allGroups = getGroups();
    const minAllowedQty = Math.max(1, Number(it.receivedQty || 0) + Number(it.returnedQty || 0));
    const draft = {
      itemNo: String(it.itemNo || ''),
      name: String(it.name || ''),
      qty: String(it.initialQty || 1),
      cost: (it.unitCost !== null && it.unitCost !== undefined && it.unitCost !== '') ? String(it.unitCost) : '',
      groupId: it.groupId || inv?.groupId || '',
      photo: it.photo || '',
    };
    const close = () => { root.innerHTML = ''; };

    const draw = () => {
      root.innerHTML = `
        <div class="modal-backdrop" id="phe-bg">
          <div class="modal dm-modal-box" style="max-width:500px;width:100%">
            <div class="modal-header">
              <h3 class="modal-title">✎ تعديل الصنف #${esc(it.itemNo)}</h3>
              <button type="button" class="btn btn-outline btn-xs" id="phe-close">إغلاق</button>
            </div>
            <form id="phe-form">
              <div class="modal-body" style="display:flex;flex-direction:column;gap:12px">
                <div class="form-grid-2">
                  <div class="input-group">
                    <label for="phe-no">رقم الصنف *</label>
                    <input id="phe-no" class="form-control tabular" value="${esc(draft.itemNo)}" required />
                  </div>
                  <div class="input-group">
                    <label for="phe-qty">الكمية * ${minAllowedQty > 1 ? `<span class="muted" style="font-size:11px">(أدنى حد: ${fmtNum(minAllowedQty)})</span>` : ''}</label>
                    <input id="phe-qty" type="number" min="${minAllowedQty}" step="1" class="form-control tabular" value="${esc(draft.qty)}" required />
                  </div>
                  <div class="input-group form-full">
                    <label for="phe-name">اسم الصنف *</label>
                    <input id="phe-name" class="form-control" value="${esc(draft.name)}" required />
                  </div>
                  ${canCost ? `
                    <div class="input-group">
                      <label for="phe-cost">التكلفة (سعر الوحدة)</label>
                      <input id="phe-cost" type="number" min="0" step="any" inputmode="decimal" class="form-control tabular" value="${esc(draft.cost)}" placeholder="اختياري" />
                    </div>` : ''}
                  <div class="input-group ${canCost ? '' : 'form-full'}">
                    <label for="phe-grp">مجموعة الصنف</label>
                    <select id="phe-grp" class="form-control">
                      <option value="">— نفس مجموعة الفاتورة —</option>
                      ${allGroups.map((g) => `<option value="${esc(g.id)}" ${draft.groupId === g.id ? 'selected' : ''}>${esc(g.no)} - ${esc(g.name)}</option>`).join('')}
                    </select>
                  </div>
                  <div class="input-group form-full">
                    <label>صورة الصنف</label>
                    <div class="photo-upload-box">
                      ${draft.photo ? `<img src="${esc(draft.photo)}" class="photo-upload-preview" data-zoom="${esc(draft.photo)}" data-cap="${esc(draft.name || 'صورة الصنف')}" />` : `<div class="item-thumb-ph" style="width:68px;height:68px">بدون صورة</div>`}
                      <label class="file-btn">التقاط بالكاميرا<input type="file" accept="image/*" capture="environment" id="phe-cam" /></label>
                      <label class="file-btn">اختيار من المعرض<input type="file" accept="image/*" id="phe-file" /></label>
                      ${draft.photo ? `<button type="button" class="btn btn-danger-outline btn-sm" id="phe-del-img">حذف الصورة</button>` : ''}
                    </div>
                  </div>
                </div>
              </div>
              <div class="modal-footer" style="display:flex;gap:8px;justify-content:flex-end">
                <button type="button" class="btn btn-outline" id="phe-cancel">إلغاء</button>
                <button type="submit" class="btn btn-primary">حفظ التعديل</button>
              </div>
            </form>
          </div>
        </div>`;

      bindZoom(root);
      root.querySelector('#phe-bg').onclick = (e) => { if (e.target.id === 'phe-bg') close(); };
      root.querySelector('#phe-close').onclick = close;
      root.querySelector('#phe-cancel').onclick = close;
      root.querySelector('#phe-no').oninput = (e) => { draft.itemNo = e.target.value; };
      root.querySelector('#phe-name').oninput = (e) => { draft.name = e.target.value; };
      root.querySelector('#phe-qty').oninput = (e) => { draft.qty = e.target.value; };
      const cIn = root.querySelector('#phe-cost');
      if (cIn) cIn.oninput = (e) => { draft.cost = e.target.value; };
      root.querySelector('#phe-grp').onchange = (e) => { draft.groupId = e.target.value; };

      const onPhoto = async (e) => {
        const f = e.target.files?.[0]; if (!f) return;
        draft.photo = await compressImg(f, 540, 0.76);
        draw();
        toast('تم تحديث معاينة الصورة — اضغط حفظ التعديل', 'success');
      };
      root.querySelector('#phe-cam').onchange = onPhoto;
      root.querySelector('#phe-file').onchange = onPhoto;
      const dImg = root.querySelector('#phe-del-img');
      if (dImg) dImg.onclick = () => { draft.photo = ''; draw(); };

      root.querySelector('#phe-form').onsubmit = async (e) => {
        e.preventDefault();
        const itemNo = normDigits(draft.itemNo).trim() || it.itemNo || '1';
        const name = (draft.name || '').trim();
        const qty = Math.floor(Number(normDigits(draft.qty)));
        if (!name) { toast('أدخل اسم الصنف', 'warning'); return root.querySelector('#phe-name').focus(); }
        if (!qty || qty < minAllowedQty) {
          toast(`الكمية يجب أن تكون ${fmtNum(minAllowedQty)} على الأقل (لحماية الكميات المستلمة/المرتجعة)`, 'warning');
          return root.querySelector('#phe-qty').focus();
        }
        let unitCost = it.unitCost ?? null;
        if (canCost) {
          const rawCost = normDigits(draft.cost).replace(/,/g, '');
          unitCost = rawCost === '' ? null : Number(rawCost);
          if (unitCost !== null && (Number.isNaN(unitCost) || unitCost < 0)) {
            toast('أدخل التكلفة بشكل صحيح', 'warning');
            if (cIn) cIn.focus();
            return;
          }
        }
        const grp = draft.groupId ? getGroupById(draft.groupId) : null;
        const now = new Date().toISOString();
        it.itemNo = itemNo;
        it.name = name;
        it.initialQty = qty;
        it.remainingQty = Math.max(0, qty - Number(it.receivedQty || 0) - Number(it.returnedQty || 0));
        it.unitCost = unitCost;
        it.groupId = grp ? grp.id : '';
        it.groupName = grp ? grp.name : '';
        it.photo = draft.photo || '';
        it.updatedAt = now;
        it.editedByName = currentUser.name;
        if (inv) inv.updatedAt = now;
        queueOp(`تعديل صنف «${name}» في الفاتورة ${inv?.invoiceNo || it.invoiceNo || ''}`);
        await persistState();
        close();
        toast(`تم تعديل الصنف «${name}» بنجاح`, 'success');
        if (typeof onDone === 'function') onDone();
      };
    };

    draw();
  }

  function renderItemPhotography(mc) {
    if (!hasPerm('item_photography')) {
      mc.innerHTML = `<div class="empty-state">ليس لديك صلاحية تصوير أصناف الفواتير.</div>`;
      return;
    }

    const canInvPhoto = hasPerm('invoice_photo');
    const canCost = hasPerm('view_cost');
    const canDel = canDeleteRecords();
    const allGroups = getGroups();
    const receivedAll = sortInvoicesNewestFirst(state.invoices.filter((i) => invStatus(i) === 'received'));
    const pendingList = receivedAll.filter((i) => invPhotoStatus(i) !== 'done');
    const doneList = receivedAll.filter((i) => invPhotoStatus(i) === 'done');

    const openedInv = photoHubState.openedId
      ? state.invoices.find((i) => i.id === photoHubState.openedId && invStatus(i) === 'received')
      : null;

    if (openedInv) {
      const invItems = state.items.filter((it) => it.invoiceId === openedInv.id);
      const withPhotoCnt = invItems.filter((it) => Boolean(it.photo)).length;
      const isDone = invPhotoStatus(openedInv) === 'done';
      if (!photoItemDraft.itemNo || photoItemDraft._invId !== openedInv.id) {
        photoItemDraft._invId = openedInv.id;
        photoItemDraft.itemNo = String(invItems.length + 1);
        photoItemDraft.name = '';
        photoItemDraft.qty = '';
        photoItemDraft.cost = '';
        photoItemDraft.groupId = openedInv.groupId || '';
        photoItemDraft.photo = '';
      }
      const selectedGrpObj = openedInv.groupId ? getGroupById(openedInv.groupId) : null;

      mc.innerHTML = `
        <div class="panel">
          <div class="panel-header">
            <div style="display:flex;align-items:center;flex-wrap:wrap;gap:8px">
              <h3 class="panel-title">📷 تصوير أصناف الفاتورة ${esc(openedInv.invoiceNo)}</h3>
              <span class="badge ${isDone ? 'badge-success' : 'badge-orange'}">${isDone ? '✓ اكتمل التصوير' : 'بانتظار التصوير'}</span>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:6px">
              <button type="button" class="btn btn-outline btn-sm" id="ph-back-list">← العودة للقائمة</button>
              ${isDone
                ? `<button type="button" class="btn btn-danger-outline btn-sm" id="ph-reopen-top">↩ إعادة لـ «بانتظار التصوير»</button>`
                : `<button type="button" class="btn btn-success btn-sm" id="ph-done-top">✓ إنهاء تصوير الفاتورة</button>`}
            </div>
          </div>
          <div class="panel-body">
            <div class="receive-summary-bar">
              <div class="receive-summary-item"><small>رقم الفاتورة</small><strong class="tabular" style="color:var(--brand-red-dark)">${esc(openedInv.invoiceNo)}</strong></div>
              <div class="receive-summary-item"><small>اسم المورد</small><strong>${esc(openedInv.supplierName)}</strong></div>
              <div class="receive-summary-item"><small>الكراتين</small><strong class="tabular">${fmtNum(openedInv.cartons || 0)} كرتون</strong></div>
              <div class="receive-summary-item"><small>التاريخ</small><strong class="tabular">${esc(openedInv.date)}</strong></div>
              <div class="receive-summary-item"><small>الأصناف المسجلة</small><strong class="tabular">${fmtNum(invItems.length)} (${fmtNum(withPhotoCnt)} بصورة)</strong></div>
            </div>

            ${isDone && (openedInv.photographedByName || openedInv.photographedAt) ? `
              <div class="notice-box" style="margin-top:12px;background:#ecfdf5;border-color:#a7f3d0;color:#065f46">
                ✓ تم إنهاء تصوير هذه الفاتورة بواسطة <strong>${esc(openedInv.photographedByName || 'الموظف')}</strong>${openedInv.photographedAt ? ` · ${fmtDT(openedInv.photographedAt)}` : ''}.
              </div>` : ''}

            <div style="margin-top:14px">
              ${canInvPhoto
                ? (openedInv.photo
                    ? `<div class="inv-photo-banner">
                        <img src="${esc(openedInv.photo)}" data-zoom="${esc(openedInv.photo)}" data-cap="فاتورة ${esc(openedInv.invoiceNo)} — ${esc(openedInv.supplierName)}" />
                        <div style="flex:1;min-width:170px">
                          <strong style="font-size:14.5px">صورة الفاتورة المرجعية</strong>
                          <div class="muted" style="font-size:12px;margin:3px 0 8px">قارن الأصناف بصورة الفاتورة واضغط عليها للتكبير</div>
                          <div style="display:flex;gap:6px;flex-wrap:wrap">
                            <button type="button" class="btn btn-outline btn-sm" id="ph-zoom-inv-btn">تكبير صورة الفاتورة</button>
                            <button type="button" class="btn btn-wa btn-sm" data-wa-kind="invoice" data-wa-id="${esc(openedInv.id)}">📲 واتساب</button>
                          </div>
                        </div>
                      </div>`
                    : `<div class="muted" style="font-size:12px">لا توجد صورة فاتورة مرفقة.</div>`)
                : `<div class="notice-box">صورة الفاتورة مخفية عن هذا الحساب حسب الصلاحيات</div>`}
            </div>

            <div class="up-groups-box" style="margin-top:14px">
              <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:10px">
                <div class="up-groups-title" style="margin:0">مجموعة الفاتورة (لإرسال صور الأصناف لمشرف القسم الصحيح):</div>
                <button type="button" class="btn btn-outline btn-xs" id="ph-add-group-btn">+ إضافة مجموعة جديدة</button>
              </div>
              <div class="group-pills">
                ${allGroups.map((g) => `
                  <button type="button" class="group-pill ${openedInv.groupId === g.id ? 'active' : ''}" data-ph-grp="${esc(g.id)}">
                    ${esc(g.no)} - ${esc(g.name)}
                  </button>`).join('')}
              </div>
              ${selectedGrpObj ? `<div class="muted" style="font-size:11.5px;margin-top:8px">المجموعة الحالية: <strong>${esc(selectedGrpObj.no)} - ${esc(selectedGrpObj.name)}</strong></div>` : `<div class="muted" style="font-size:11.5px;margin-top:8px">اختر المجموعة ليظهر كل صنف لمشرف مجموعته فقط.</div>`}
            </div>
          </div>
        </div>

        <div class="panel">
          <div class="panel-header">
            <h3 class="panel-title">+ إضافة وتصوير صنف في الفاتورة</h3>
            <span class="badge badge-neutral tabular">الصنف القادم: #${esc(photoItemDraft.itemNo)}</span>
          </div>
          <div class="panel-body">
            <div class="form-grid-4">
              <div class="input-group">
                <label for="ph-itemno">رقم الصنف *</label>
                <input id="ph-itemno" class="form-control tabular" placeholder="1" value="${esc(photoItemDraft.itemNo)}" />
              </div>
              <div class="input-group">
                <label for="ph-itemname">اسم الصنف *</label>
                <input id="ph-itemname" class="form-control" placeholder="أدخل اسم الصنف" value="${esc(photoItemDraft.name)}" />
              </div>
              <div class="input-group">
                <label for="ph-itemqty">الكمية *</label>
                <input id="ph-itemqty" type="number" min="1" step="1" class="form-control tabular" placeholder="أدخل الكمية" value="${esc(photoItemDraft.qty)}" />
              </div>
              ${canCost ? `
                <div class="input-group">
                  <label for="ph-itemcost">التكلفة (سعر الوحدة)</label>
                  <input id="ph-itemcost" type="number" min="0" step="any" inputmode="decimal" class="form-control tabular" placeholder="اختياري" value="${esc(photoItemDraft.cost)}" />
                </div>` : ''}
              <div class="input-group ${canCost ? 'form-full' : ''}">
                <label for="ph-itemgrp">مجموعة الصنف</label>
                <select id="ph-itemgrp" class="form-control">
                  <option value="">— نفس مجموعة الفاتورة —</option>
                  ${allGroups.map((g) => `<option value="${esc(g.id)}" ${(photoItemDraft.groupId || openedInv.groupId) === g.id ? 'selected' : ''}>${esc(g.no)} - ${esc(g.name)}</option>`).join('')}
                </select>
              </div>
              <div class="input-group form-full">
                <label>صورة الصنف</label>
                <div class="photo-upload-box">
                  ${photoItemDraft.photo ? `<img src="${esc(photoItemDraft.photo)}" class="photo-upload-preview" data-zoom="${esc(photoItemDraft.photo)}" data-cap="${esc(photoItemDraft.name || 'صورة الصنف')}" />` : `<div class="item-thumb-ph" style="width:68px;height:68px">بدون صورة</div>`}
                  <label class="file-btn">التقاط بالكاميرا<input type="file" accept="image/*" capture="environment" id="ph-item-cam" /></label>
                  <label class="file-btn">اختيار من المعرض<input type="file" accept="image/*" id="ph-item-file" /></label>
                  ${photoItemDraft.photo ? `<button type="button" class="btn btn-danger-outline btn-sm" id="ph-item-del">حذف</button>` : ''}
                  <button type="button" id="ph-add-item-btn" class="btn btn-orange" style="margin-right:auto;min-width:175px">+ إضافة الصنف للفاتورة</button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="panel">
          <div class="panel-header">
            <h3 class="panel-title">الأصناف المضافة في هذه الفاتورة (${fmtNum(invItems.length)})</h3>
            <span class="badge badge-success tabular">بصورة: ${fmtNum(withPhotoCnt)} / ${fmtNum(invItems.length)}</span>
          </div>
          <div class="panel-body">
            ${invItems.length === 0
              ? `<div class="empty-state">لم يتم إضافة أصناف بعد — ابدأ بتصوير وإضافة أول صنف بالأعلى.</div>`
              : `<div class="inv-gallery-grid">
                  ${invItems.map((it) => {
                    const c = invCostVal(it);
                    const sub = c !== null ? c * Number(it.initialQty || 0) : null;
                    const gLbl = getGroupLabel(it);
                    return `
                      <div class="inv-gallery-card">
                        <div class="inv-gallery-img-wrap">
                          ${it.photo
                            ? `<img src="${esc(it.photo)}" class="inv-gallery-img" data-zoom="${esc(it.photo)}" data-cap="#${esc(it.itemNo)} ${esc(it.name)} — ${esc(openedInv.supplierName)}" /><span class="inv-gallery-zoom-hint">اضغط للتكبير</span>`
                            : `<div class="muted" style="font-size:13px;font-weight:700">بدون صورة</div>`}
                        </div>
                        <div class="inv-gallery-body">
                          <div class="inv-gallery-title"><span class="badge badge-neutral">#${esc(it.itemNo)}</span> ${esc(it.name)}</div>
                          <div class="inv-gallery-meta">
                            ${gLbl ? `<span class="group-badge">${esc(gLbl)}</span>` : ''}
                            <span class="badge badge-orange tabular">الكمية: ${fmtNum(it.initialQty)}</span>
                            <span class="badge badge-neutral tabular">المتبقي: ${fmtNum(it.remainingQty)}</span>
                            ${canCost && c !== null ? `<span class="badge badge-neutral tabular">التكلفة: ${fmtCost(c)}</span>` : ''}
                            ${canCost && sub !== null ? `<span class="badge badge-success tabular">الإجمالي: ${fmtCost(sub)}</span>` : ''}
                          </div>
                          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px">
                            <button type="button" class="btn btn-outline btn-xs" data-ph-edit-item="${esc(it.id)}">✎ تعديل</button>
                            <label class="file-btn" style="padding:5px 9px;font-size:11.5px">📷 ${it.photo ? 'تغيير الصورة' : 'تصوير الصنف'}<input type="file" accept="image/*" capture="environment" data-ph-replace-img="${esc(it.id)}" /></label>
                            ${it.photo ? `<button type="button" class="btn btn-wa btn-xs" data-wa-kind="item" data-wa-id="${esc(it.id)}">📲 واتساب</button>` : ''}
                            ${(canDel || (Number(it.receivedQty || 0) === 0 && Number(it.returnedQty || 0) === 0)) ? `<button type="button" class="btn btn-danger-outline btn-xs" data-ph-del-item="${esc(it.id)}">🗑 حذف</button>` : ''}
                          </div>
                        </div>
                      </div>`;
                  }).join('')}
                </div>`}

            <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:20px;padding-top:14px;border-top:1px solid var(--border)">
              ${isDone
                ? `<button type="button" class="btn btn-danger-outline btn-lg" id="ph-reopen-bot" style="flex:1;min-width:220px">↩ إعادة لـ «بانتظار التصوير»</button>`
                : `<button type="button" class="btn btn-success btn-lg" id="ph-done-bot" style="flex:1;min-width:220px">✓ إنهاء تصوير الفاتورة</button>`}
            </div>
          </div>
        </div>
      `;

      bindZoom(mc);
      mc.querySelector('#ph-back-list').onclick = () => {
        photoHubState.openedId = null;
        photoItemDraft._invId = null;
        renderItemPhotography(mc);
      };
      const zBtn = mc.querySelector('#ph-zoom-inv-btn');
      if (zBtn && openedInv.photo) zBtn.onclick = () => zoom(openedInv.photo, `فاتورة ${openedInv.invoiceNo} — ${openedInv.supplierName}`);

      mc.querySelector('#ph-add-group-btn').onclick = () => promptAddCustomGroup(async (grp) => {
        openedInv.groupId = grp.id;
        openedInv.groupName = grp.name;
        openedInv.updatedAt = new Date().toISOString();
        photoItemDraft.groupId = grp.id;
        queueOp(`تعيين مجموعة ${grp.name} للفاتورة ${openedInv.invoiceNo}`);
        await persistState();
        renderItemPhotography(mc);
      });
      mc.querySelectorAll('[data-ph-grp]').forEach((btn) => {
        btn.onclick = async () => {
          const grp = getGroupById(btn.dataset.phGrp);
          if (!grp) return;
          openedInv.groupId = grp.id;
          openedInv.groupName = grp.name;
          openedInv.updatedAt = new Date().toISOString();
          photoItemDraft.groupId = grp.id;
          await persistState();
          renderItemPhotography(mc);
        };
      });

      mc.querySelector('#ph-itemno').oninput = (e) => { photoItemDraft.itemNo = e.target.value; };
      mc.querySelector('#ph-itemname').oninput = (e) => { photoItemDraft.name = e.target.value; };
      mc.querySelector('#ph-itemqty').oninput = (e) => { photoItemDraft.qty = e.target.value; };
      const costIn = mc.querySelector('#ph-itemcost');
      if (costIn) costIn.oninput = (e) => { photoItemDraft.cost = e.target.value; };
      mc.querySelector('#ph-itemgrp').onchange = (e) => { photoItemDraft.groupId = e.target.value; };

      const handlePhItemPhoto = async (e) => {
        const f = e.target.files?.[0]; if (!f) return;
        photoItemDraft.photo = await compressImg(f, 540, 0.76);
        renderItemPhotography(mc);
        toast('تم إرفاق صورة الصنف', 'success');
      };
      mc.querySelector('#ph-item-cam').onchange = handlePhItemPhoto;
      mc.querySelector('#ph-item-file').onchange = handlePhItemPhoto;
      const phDel = mc.querySelector('#ph-item-del');
      if (phDel) phDel.onclick = () => { photoItemDraft.photo = ''; renderItemPhotography(mc); };

      mc.querySelector('#ph-add-item-btn').onclick = async () => {
        const itemNo = normDigits(photoItemDraft.itemNo) || String(invItems.length + 1);
        const name = (photoItemDraft.name || '').trim();
        const qty = Math.floor(Number(normDigits(photoItemDraft.qty)));
        let cost = null;
        if (canCost) {
          const rawCost = normDigits(photoItemDraft.cost).replace(/,/g, '');
          cost = rawCost === '' ? null : Number(rawCost);
          if (cost !== null && (Number.isNaN(cost) || cost < 0)) {
            toast('أدخل التكلفة بشكل صحيح', 'warning');
            if (costIn) costIn.focus();
            return;
          }
        }
        if (!name) { toast('أدخل اسم الصنف', 'warning'); return mc.querySelector('#ph-itemname').focus(); }
        if (!qty || qty <= 0) { toast('أدخل الكمية بشكل صحيح', 'warning'); return mc.querySelector('#ph-itemqty').focus(); }

        const gid = photoItemDraft.groupId || openedInv.groupId || '';
        const grp = gid ? getGroupById(gid) : null;
        const now = new Date().toISOString();
        state.items.unshift({
          id: uid('it'),
          invoiceId: openedInv.id,
          invoiceNo: openedInv.invoiceNo,
          supplierName: openedInv.supplierName,
          itemNo,
          name,
          initialQty: qty,
          receivedQty: 0,
          returnedQty: 0,
          remainingQty: qty,
          unitCost: cost,
          groupId: grp ? grp.id : '',
          groupName: grp ? grp.name : '',
          photo: photoItemDraft.photo || '',
          addedByName: currentUser.name,
          createdAt: now,
          updatedAt: now,
        });
        openedInv.updatedAt = now;
        photoItemDraft.itemNo = String(invItems.length + 2);
        photoItemDraft.name = '';
        photoItemDraft.qty = '';
        photoItemDraft.cost = '';
        photoItemDraft.photo = '';
        queueOp(`تصوير وإضافة صنف «${name}» للفاتورة ${openedInv.invoiceNo}`);
        await persistState();
        toast(`تمت إضافة «${name}» للفاتورة ${openedInv.invoiceNo}`, 'success');
        renderItemPhotography(mc);
        const nextEl = document.getElementById('ph-itemname');
        if (nextEl) nextEl.focus();
      };

      mc.querySelectorAll('[data-ph-replace-img]').forEach((inp) => {
        inp.onchange = async (e) => {
          const f = e.target.files?.[0]; if (!f) return;
          const it = state.items.find((x) => x.id === inp.dataset.phReplaceImg);
          if (!it) return;
          it.photo = await compressImg(f, 540, 0.76);
          it.updatedAt = new Date().toISOString();
          openedInv.updatedAt = it.updatedAt;
          queueOp(`تحديث صورة الصنف «${it.name}»`);
          await persistState();
          toast(`تم حفظ صورة «${it.name}»`, 'success');
          renderItemPhotography(mc);
        };
      });

      mc.querySelectorAll('[data-ph-edit-item]').forEach((btn) => {
        btn.onclick = () => openPhotoItemEditModal(btn.dataset.phEditItem, openedInv, () => renderItemPhotography(mc));
      });

      mc.querySelectorAll('[data-ph-del-item]').forEach((btn) => {
        btn.onclick = async () => {
          const itemId = btn.dataset.phDelItem;
          if (canDel) {
            confirmDeleteItem(itemId, () => renderItemPhotography(mc));
            return;
          }
          const it = state.items.find((x) => x.id === itemId);
          if (!it) return;
          const hasLinkedRc = (state.receipts || []).some((r) => r.itemId === it.id);
          const hasLinkedRt = (state.returns || []).some((rt) => rt.itemId === it.id);
          if (Number(it.receivedQty || 0) > 0 || Number(it.returnedQty || 0) > 0 || hasLinkedRc || hasLinkedRt) {
            toast('لا يمكن حذف هذا الصنف لأنه تم استلامه أو تسجيل مرتجع عليه — راجع مدير النظام.', 'warning');
            return;
          }
          if (!confirm(`هل تريد حذف الصنف «${it.name}» من الفاتورة ${openedInv.invoiceNo || ''}؟`)) return;
          if (!Array.isArray(state.deletedItemIds)) state.deletedItemIds = [];
          if (!state.deletedItemIds.includes(it.id)) state.deletedItemIds.push(it.id);
          state.items = state.items.filter((x) => x.id !== it.id);
          openedInv.updatedAt = new Date().toISOString();
          queueOp(`حذف صنف خاطئ من التصوير: ${it.name} (${openedInv.invoiceNo || ''})`);
          await persistState();
          toast(`تم حذف الصنف «${it.name}»`, 'warning');
          renderItemPhotography(mc);
        };
      });

      const markDone = async () => {
        const now = new Date().toISOString();
        openedInv.photoStatus = 'done';
        openedInv.photographedAt = now;
        openedInv.photographedByName = currentUser.name;
        openedInv.updatedAt = now;
        queueOp(`إنهاء تصوير الفاتورة ${openedInv.invoiceNo} — ${openedInv.supplierName}`);
        await persistState();
        toast(`تم إنهاء تصوير الفاتورة ${openedInv.invoiceNo} ونقلها إلى «اكتمل التصوير»`, 'success');
        photoHubState.openedId = null;
        photoItemDraft._invId = null;
        renderTopNav();
        renderItemPhotography(mc);
      };
      const markPending = async () => {
        const now = new Date().toISOString();
        openedInv.photoStatus = 'pending';
        openedInv.updatedAt = now;
        queueOp(`إعادة الفاتورة ${openedInv.invoiceNo} إلى بانتظار التصوير`);
        await persistState();
        toast(`أُعيدت الفاتورة ${openedInv.invoiceNo} إلى «بانتظار التصوير»`, 'warning');
        renderTopNav();
        renderItemPhotography(mc);
      };
      const dTop = mc.querySelector('#ph-done-top'); if (dTop) dTop.onclick = markDone;
      const dBot = mc.querySelector('#ph-done-bot'); if (dBot) dBot.onclick = markDone;
      const rTop = mc.querySelector('#ph-reopen-top'); if (rTop) rTop.onclick = markPending;
      const rBot = mc.querySelector('#ph-reopen-bot'); if (rBot) rBot.onclick = markPending;
      return;
    }

    // List view: pending vs done tabs
    const activeList = photoHubState.tab === 'done' ? doneList : pendingList;
    const q = (photoHubState.q || '').trim().toLowerCase();
    const filtered = q
      ? activeList.filter((inv) => {
          const gLbl = (getGroupLabel(inv) || '').toLowerCase();
          const hasItem = state.items.some((it) => it.invoiceId === inv.id && String(it.name || '').toLowerCase().includes(q));
          return String(inv.invoiceNo || '').toLowerCase().includes(q)
            || String(inv.supplierName || '').toLowerCase().includes(q)
            || gLbl.includes(q)
            || hasItem;
        })
      : activeList;

    mc.innerHTML = `
      <div class="panel">
        <div class="panel-header">
          <div style="display:flex;align-items:center;flex-wrap:wrap;gap:8px">
            <h3 class="panel-title">12- تصوير الأصناف</h3>
            <span class="badge badge-orange tabular">بانتظار التصوير: ${fmtNum(pendingList.length)}</span>
            <span class="badge badge-success tabular">اكتمل التصوير: ${fmtNum(doneList.length)}</span>
          </div>
          <button type="button" class="btn btn-outline btn-sm" id="ph-home-btn">← الرئيسية</button>
        </div>
        <div class="panel-body">
          <div class="notice-box" style="margin-bottom:14px">
            هنا تظهر جميع الفواتير التي استلمها أمين المخازن. افتح الفاتورة لإدخال أصنافها وتصويرها بموجب صورة الفاتورة، ثم اضغط <strong>«✓ إنهاء تصوير الفاتورة»</strong>.
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:14px">
            <div class="inv-view-toggle" style="flex-shrink:0">
              <button type="button" class="${photoHubState.tab !== 'done' ? 'active' : ''}" data-ph-tab="pending">بانتظار التصوير (${fmtNum(pendingList.length)})</button>
              <button type="button" class="${photoHubState.tab === 'done' ? 'active' : ''}" data-ph-tab="done">اكتمل التصوير (${fmtNum(doneList.length)})</button>
            </div>
            <input id="ph-search" class="form-control" style="flex:1;min-width:200px" placeholder="بحث برقم الفاتورة أو المورد أو المجموعة أو اسم الصنف..." value="${esc(photoHubState.q)}" />
          </div>

          <div id="ph-list-host"></div>
        </div>
      </div>
    `;

    const listHost = mc.querySelector('#ph-list-host');
    const renderCards = (items) => {
      if (!items.length) {
        listHost.innerHTML = `<div class="empty-state">${photoHubState.tab === 'done' ? 'لا توجد فواتير مكتملة التصوير بعد.' : 'لا توجد فواتير بانتظار التصوير حالياً 🎉'}</div>`;
        return;
      }
      listHost.innerHTML = `
        <div class="inv-folders-grid">
          ${items.map((inv) => {
            const invIts = state.items.filter((it) => it.invoiceId === inv.id);
            const phCnt = invIts.filter((it) => Boolean(it.photo)).length;
            const gLbl = getGroupLabel(inv);
            const isDone = invPhotoStatus(inv) === 'done';
            const tIso = inv.receivedAt || inv.createdAt || inv.date;
            const tLvl = elapsedLevel(tIso);
            return `
              <div class="inv-folder-card ${isDone ? '' : 'pending-card'}" style="cursor:pointer" data-ph-open="${esc(inv.id)}">
                <span class="inv-folder-icon ${isDone ? '' : 'pending-icon'}">${OPS_ICONS.camera}</span>
                <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:6px">
                  <span class="badge badge-red tabular">${esc(inv.invoiceNo)}</span>
                  <span class="badge ${isDone ? 'badge-success' : 'badge-orange'}">${isDone ? '✓ اكتمل التصوير' : 'بانتظار التصوير'}</span>
                  ${!isDone && tIso ? `<span class="timer-pill ${tLvl}" data-live-timer="${esc(tIso)}" data-live-prefix="منذ ">منذ ${fmtElapsed(tIso)}</span>` : ''}
                </div>
                <span class="inv-folder-supplier">${esc(inv.supplierName)}</span>
                <span class="inv-folder-meta">
                  ${gLbl ? `<span class="group-badge">${esc(gLbl)}</span>` : ''}
                  <span class="badge badge-neutral tabular">${esc(inv.date)}</span>
                  ${inv.cartons ? `<span class="badge badge-warning tabular">${fmtNum(inv.cartons)} كرتون</span>` : ''}
                  <span class="badge badge-neutral tabular">${fmtNum(invIts.length)} أصناف (${fmtNum(phCnt)} بصورة)</span>
                  ${inv.photo && canInvPhoto ? `<span class="badge badge-success">📷 فاتورة</span>` : ''}
                </span>
                ${isDone && inv.photographedByName ? `<div class="muted" style="font-size:11px">صوّرها: ${esc(inv.photographedByName)}${inv.photographedAt ? ` · ${fmtDT(inv.photographedAt)}` : ''}</div>` : ''}
                <button type="button" class="btn ${isDone ? 'btn-outline' : 'btn-primary'} btn-sm" style="width:100%;margin-top:6px" data-ph-open="${esc(inv.id)}">
                  ${isDone ? 'عرض / تعديل الأصناف' : '📷 فتح وتصوير الأصناف'}
                </button>
              </div>`;
          }).join('')}
        </div>`;
      listHost.querySelectorAll('[data-ph-open]').forEach((el) => {
        el.onclick = () => {
          photoHubState.openedId = el.dataset.phOpen;
          photoItemDraft._invId = null;
          renderItemPhotography(mc);
          window.scrollTo({ top: 0, behavior: 'instant' });
        };
      });
    };

    renderCards(filtered);
    mc.querySelector('#ph-home-btn').onclick = () => go('home');
    mc.querySelectorAll('[data-ph-tab]').forEach((b) => {
      b.onclick = () => {
        photoHubState.tab = b.dataset.phTab;
        renderItemPhotography(mc);
      };
    });
    mc.querySelector('#ph-search').oninput = (e) => {
      photoHubState.q = e.target.value;
      const term = photoHubState.q.trim().toLowerCase();
      const next = term
        ? activeList.filter((inv) => {
            const gLbl = (getGroupLabel(inv) || '').toLowerCase();
            const hasItem = state.items.some((it) => it.invoiceId === inv.id && String(it.name || '').toLowerCase().includes(term));
            return String(inv.invoiceNo || '').toLowerCase().includes(term)
              || String(inv.supplierName || '').toLowerCase().includes(term)
              || gLbl.includes(term)
              || hasItem;
          })
        : activeList;
      renderCards(next);
    };
  }


  /* ---------- Code 128B Pure-JS Offline SVG Barcode Generator ---------- */
  const C128_PATTERNS = [
    '212222','222122','222221','121223','121322','131222','122213','122312','132212','221213',
    '221312','231212','112232','122132','122231','113222','123122','123221','223211','221132',
    '221231','213212','223112','312131','311222','321122','321221','312212','322112','322211',
    '212123','212321','232121','111323','131123','131321','112313','132113','132311','211313',
    '231113','231311','112133','112331','132131','113123','113321','133121','313121','211331',
    '231131','213113','213311','213131','311123','311321','331121','312113','312311','332111',
    '314111','221411','431111','111224','111422','121124','121421','141122','141221','112214',
    '112412','122114','122411','142112','142211','241211','221114','413111','241112','134111',
    '111242','121142','121241','114212','124112','124211','411212','421112','421211','212141',
    '214121','412121','111143','111341','131141','114113','114311','411113','411311','113141',
    '114131','311141','411131','211412','211214','211232','2331112'
  ];

  function generateCode128SVG(rawText, { height = 56, barW = 2, showText = true } = {}) {
    const clean = String(normDigits(rawText)).replace(/[^\x20-\x7E]/g, '').trim();
    if (!clean) return '<div class="muted" style="font-size:11px;padding:12px">رقم باركود غير صالح للترميز</div>';
    const codes = [104]; // Start B
    let checksum = 104;
    for (let i = 0; i < clean.length; i++) {
      const val = clean.charCodeAt(i) - 32;
      codes.push(val);
      checksum += val * (i + 1);
    }
    codes.push(checksum % 103);
    codes.push(106); // Stop

    const quiet = 10;
    let x = quiet;
    let rects = '';
    for (const c of codes) {
      const pat = C128_PATTERNS[c];
      for (let i = 0; i < pat.length; i++) {
        const w = Number(pat[i]) * barW;
        if (i % 2 === 0) rects += `<rect x="${x}" y="4" width="${w}" height="${height}" fill="#111111"/>`;
        x += w;
      }
    }
    const totalW = x + quiet;
    const textH = showText ? 18 : 4;
    const totalH = height + 4 + textH;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalW} ${totalH}" class="barcode-svg" role="img" aria-label="${esc(clean)}">
      <rect width="${totalW}" height="${totalH}" fill="#ffffff"/>
      ${rects}
      ${showText ? `<text x="${totalW / 2}" y="${height + 17}" text-anchor="middle" font-family="monospace,Arial,sans-serif" font-size="13" font-weight="700" letter-spacing="1" fill="#111111">${esc(clean)}</text>` : ''}
    </svg>`;
  }

  /* ---------- EAN-13 Pure-JS Offline SVG Barcode Generator (ISO/IEC 15420) ---------- */
  const EAN_L = ['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011'];
  const EAN_G = ['0100111','0110011','0011011','0100001','0011101','0111001','0000101','0010001','0001001','0010111'];
  const EAN_R = ['1110010','1100110','1101100','1000010','1011100','1001110','1010000','1000100','1001000','1110100'];
  const EAN_PARITY = ['LLLLLL','LLGLGG','LLGGLG','LLGGGL','LGLLGG','LGGLLG','LGGGLL','LGLGLG','LGLGGL','LGGLGL'];

  function isValidEAN13(rawText) {
    const d = String(normDigits(rawText)).trim();
    if (!/^\d{13}$/.test(d)) return false;
    let sum = 0;
    for (let i = 0; i < 12; i++) sum += Number(d[i]) * (i % 2 === 0 ? 1 : 3);
    const check = (10 - (sum % 10)) % 10;
    return check === Number(d[12]);
  }

  function generateEAN13SVG(rawText, { height = 56, barW = 2, showText = true } = {}) {
    const d = String(normDigits(rawText)).trim();
    if (!isValidEAN13(d)) return generateCode128SVG(rawText, { height, barW, showText });
    const first = Number(d[0]);
    const parity = EAN_PARITY[first];
    let bits = '101'; // Left guard
    for (let i = 1; i <= 6; i++) {
      const digit = Number(d[i]);
      bits += parity[i - 1] === 'L' ? EAN_L[digit] : EAN_G[digit];
    }
    bits += '01010'; // Center guard
    for (let i = 7; i <= 12; i++) bits += EAN_R[Number(d[i])];
    bits += '101'; // Right guard

    const quietL = 11 * barW;
    const quietR = 11 * barW;
    const guardExtra = showText ? 8 : 0;
    let rects = '';
    for (let i = 0; i < bits.length; i++) {
      if (bits[i] === '1') {
        const isGuard = i < 3 || (i >= 45 && i < 50) || i >= 92;
        rects += `<rect x="${quietL + i * barW}" y="4" width="${barW}" height="${height + (isGuard ? guardExtra : 0)}" fill="#111111"/>`;
      }
    }
    const totalW = quietL + bits.length * barW + quietR;
    const totalH = height + 4 + (showText ? 18 : 4);
    const leftX = quietL + 24 * barW;
    const rightX = quietL + 71 * barW;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalW} ${totalH}" class="barcode-svg" role="img" aria-label="${esc(d)}">
      <rect width="${totalW}" height="${totalH}" fill="#ffffff"/>
      ${rects}
      ${showText ? `
        <text x="${Math.max(5, quietL / 2)}" y="${height + 17}" text-anchor="middle" font-family="monospace,Arial,sans-serif" font-size="13" font-weight="700" fill="#111111">${d[0]}</text>
        <text x="${leftX}" y="${height + 17}" text-anchor="middle" font-family="monospace,Arial,sans-serif" font-size="13" font-weight="700" letter-spacing="1" fill="#111111">${d.slice(1, 7)}</text>
        <text x="${rightX}" y="${height + 17}" text-anchor="middle" font-family="monospace,Arial,sans-serif" font-size="13" font-weight="700" letter-spacing="1" fill="#111111">${d.slice(7, 13)}</text>
      ` : ''}
    </svg>`;
  }

  function getBarcodeFormatLabel(rawText) {
    return isValidEAN13(rawText) ? 'EAN-13' : 'Code 128B';
  }

  function generateBarcodeSVG(rawText, opts = {}) {
    return isValidEAN13(rawText) ? generateEAN13SVG(rawText, opts) : generateCode128SVG(rawText, opts);
  }

  /* ---------- Camera & Photo Barcode Scanner (Native BarcodeDetector + ZXing fallback) ---------- */
  let activeScannerCleanup = null;
  let zxingLoadPromise = null;

  function playScanBeep() {
    try {
      if (navigator.vibrate) navigator.vibrate(100);
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = 1480;
      gain.gain.value = 0.14;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      setTimeout(() => { try { osc.stop(); ctx.close(); } catch {} }, 110);
    } catch {}
  }

  function loadZXingBrowser() {
    if (window.ZXingBrowser && window.ZXingBrowser.BrowserMultiFormatReader) {
      return Promise.resolve(window.ZXingBrowser);
    }
    if (zxingLoadPromise) return zxingLoadPromise;
    zxingLoadPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/@zxing/browser@0.1.5/umd/zxing-browser.min.js';
      s.async = true;
      s.onload = () => (window.ZXingBrowser ? resolve(window.ZXingBrowser) : reject(new Error('ZXing failed to initialize')));
      s.onerror = () => { zxingLoadPromise = null; reject(new Error('تعذر تحميل قارئ الباركود — تأكد من الاتصال بالإنترنت أو استخدم أندرويد Chrome')); };
      document.head.appendChild(s);
    });
    return zxingLoadPromise;
  }

  function stopActiveBarcodeScanner() {
    if (activeScannerCleanup) {
      const fn = activeScannerCleanup;
      activeScannerCleanup = null;
      try { fn(); } catch {}
    }
  }

  async function openBarcodeScannerModal(onDetected) {
    stopActiveBarcodeScanner();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      toast('الكاميرا غير مدعومة في هذا المتصفح أو الرابط — يمكنك استخدام «مسح من صورة» أو الإدخال اليدوي', 'warning');
      return;
    }

    const overlay = document.createElement('div');
    overlay.className = 'bc-scanner-overlay';
    overlay.innerHTML = `
      <div class="bc-scanner-box">
        <div class="bc-scanner-head">
          <strong>📷 مسح باركود الصنف</strong>
          <div style="display:flex;gap:8px;align-items:center">
            <button type="button" class="btn btn-outline btn-xs hidden" id="bc-scan-torch" style="background:rgba(255,255,255,.12);color:#fff;border-color:rgba(255,255,255,.3)">فلاش</button>
            <button type="button" class="btn btn-primary btn-xs" id="bc-scan-close">إغلاق</button>
          </div>
        </div>
        <div class="bc-scanner-viewport">
          <video id="bc-scan-video" playsinline muted autoplay></video>
          <div class="bc-scan-frame"><div class="bc-scan-line"></div></div>
        </div>
        <div class="bc-scanner-status" id="bc-scan-status">جارٍ تشغيل الكاميرا الخلفية...</div>
      </div>
    `;
    document.body.appendChild(overlay);

    const videoEl = overlay.querySelector('#bc-scan-video');
    const statusEl = overlay.querySelector('#bc-scan-status');
    const torchBtn = overlay.querySelector('#bc-scan-torch');
    const closeBtn = overlay.querySelector('#bc-scan-close');

    let stopped = false;
    let stream = null;
    let rafId = null;
    let zxingControls = null;
    let torchOn = false;
    let videoTrack = null;

    const cleanup = () => {
      if (stopped) return;
      stopped = true;
      if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
      if (zxingControls && typeof zxingControls.stop === 'function') {
        try { zxingControls.stop(); } catch {}
        zxingControls = null;
      }
      if (stream) {
        stream.getTracks().forEach((t) => { try { t.stop(); } catch {} });
        stream = null;
      }
      if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
    };
    activeScannerCleanup = cleanup;
    closeBtn.onclick = () => stopActiveBarcodeScanner();
    overlay.onclick = (e) => { if (e.target === overlay) stopActiveBarcodeScanner(); };

    const handleCode = (raw) => {
      const code = String(normDigits(raw || '')).replace(/[\r\n]+/g, '').trim();
      if (!code || stopped) return;
      playScanBeep();
      stopActiveBarcodeScanner();
      onDetected(code);
    };

    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });
      if (stopped) { stream.getTracks().forEach((t) => t.stop()); return; }
      videoEl.srcObject = stream;
      await videoEl.play();

      videoTrack = stream.getVideoTracks()[0] || null;
      if (videoTrack && typeof videoTrack.getCapabilities === 'function') {
        const caps = videoTrack.getCapabilities();
        if (caps && caps.torch) {
          torchBtn.classList.remove('hidden');
          torchBtn.onclick = async () => {
            torchOn = !torchOn;
            try {
              await videoTrack.applyConstraints({ advanced: [{ torch: torchOn }] });
              torchBtn.textContent = torchOn ? 'إطفاء الفلاش' : 'فلاش';
            } catch {}
          };
        }
      }

      // 1) Native BarcodeDetector (Android Chrome — offline & ultra-fast)
      if ('BarcodeDetector' in window) {
        let formats = ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'code_39', 'itf', 'qr_code'];
        if (typeof window.BarcodeDetector.getSupportedFormats === 'function') {
          try {
            const sup = await window.BarcodeDetector.getSupportedFormats();
            if (Array.isArray(sup) && sup.length) {
              const filtered = formats.filter((f) => sup.includes(f));
              if (filtered.length) formats = filtered;
            }
          } catch {}
        }
        const detector = new window.BarcodeDetector({ formats });
        statusEl.textContent = 'وجّه الكاميرا نحو باركود الصنف...';
        let busy = false;
        const tick = async () => {
          if (stopped) return;
          if (!busy && videoEl.readyState >= 2) {
            busy = true;
            try {
              const codes = await detector.detect(videoEl);
              if (codes && codes.length && codes[0].rawValue) {
                handleCode(codes[0].rawValue);
                return;
              }
            } catch {}
            busy = false;
          }
          rafId = requestAnimationFrame(tick);
        };
        rafId = requestAnimationFrame(tick);
        return;
      }

      // 2) Fallback for iOS Safari / browsers without BarcodeDetector: ZXingBrowser decodeFromCanvas loop
      statusEl.textContent = 'جارٍ تجهيز قارئ الباركود (أول مرة فقط)...';
      const ZX = await loadZXingBrowser();
      if (stopped) return;
      const reader = new ZX.BrowserMultiFormatReader();
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      statusEl.textContent = 'وجّه الكاميرا نحو باركود الصنف داخل الإطار...';
      let frameCount = 0;
      const scanTimer = setInterval(() => {
        if (stopped || videoEl.readyState < 2 || !videoEl.videoWidth || !videoEl.videoHeight) return;
        try {
          const vw = videoEl.videoWidth;
          const vh = videoEl.videoHeight;
          // Alternate between zoomed center band (great for small barcodes) and full frame
          const useCenterBand = (frameCount++ % 2 === 0);
          let sx = 0, sy = 0, sw = vw, sh = vh;
          if (useCenterBand) {
            sw = Math.floor(vw * 0.85);
            sh = Math.floor(vh * 0.48);
            sx = Math.floor((vw - sw) / 2);
            sy = Math.floor((vh - sh) / 2);
          }
          const scale = Math.min(1, 960 / sw);
          canvas.width = Math.max(1, Math.floor(sw * scale));
          canvas.height = Math.max(1, Math.floor(sh * scale));
          ctx.drawImage(videoEl, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
          const result = reader.decodeFromCanvas(canvas);
          if (result && typeof result.getText === 'function') {
            const txt = result.getText();
            if (txt) {
              clearInterval(scanTimer);
              handleCode(txt);
            }
          }
        } catch {}
      }, 150);
      zxingControls = { stop: () => clearInterval(scanTimer) };
    } catch (err) {
      if (!stopped) {
        const msg = err && err.name === 'NotAllowedError'
          ? 'تم رفض إذن الكاميرا — اسمح بالوصول للكاميرا من إعدادات المتصفح'
          : (err && err.message ? err.message : 'تعذر تشغيل الكاميرا');
        toast(msg, 'error');
        stopActiveBarcodeScanner();
      }
    }
  }

  async function scanBarcodeFromImageFile(file) {
    if (!file) return '';
    // Try native BarcodeDetector first
    if ('BarcodeDetector' in window) {
      try {
        const bmp = await createImageBitmap(file);
        const detector = new window.BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'code_39', 'itf', 'qr_code'] });
        const codes = await detector.detect(bmp);
        if (bmp.close) bmp.close();
        if (codes && codes.length && codes[0].rawValue) return normDigits(codes[0].rawValue);
      } catch {}
    }
    // Fallback to ZXingBrowser
    const url = URL.createObjectURL(file);
    try {
      const ZX = await loadZXingBrowser();
      const reader = new ZX.BrowserMultiFormatReader();
      const res = await reader.decodeFromImageUrl(url);
      return res && typeof res.getText === 'function' ? normDigits(res.getText()) : '';
    } catch (err) {
      if (err && /not\s*found/i.test(String(err.name || '') + ' ' + String(err.message || ''))) return '';
      throw err;
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  /* ---------- Barcode-Named Image Export Helpers (for Onyx Pro item-images folder) ---------- */
  function sanitizeBarcodeFileBase(raw) {
    const cleaned = String(normDigits(raw || ''))
      .replace(/[\\/:*?"<>|]/g, '_')
      .replace(/\s+/g, '_')
      .replace(/_+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 64);
    return cleaned || 'barcode';
  }

  function dataUrlToUint8(dataUrl) {
    const str = String(dataUrl || '');
    const m = str.match(/^data:([^;]+);base64,(.+)$/);
    if (!m) return null;
    const mime = m[1].toLowerCase();
    const ext = mime.includes('png') ? 'png' : (mime.includes('webp') ? 'webp' : 'jpg');
    const bin = atob(m[2]);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return { bytes, mime, ext };
  }

  async function fetchPhotoBytes(src) {
    const str = String(src || '');
    if (!str) return null;
    if (/^data:/i.test(str)) return dataUrlToUint8(str);
    if (/^https?:\/\//i.test(str)) {
      const res = await fetchWithTimeout(str, {}, 30000);
      if (!res.ok) return null;
      const mime = String(res.headers.get('content-type') || 'image/jpeg').split(';')[0].trim().toLowerCase();
      const buf = await res.arrayBuffer();
      const ext = mime.includes('png') || /\.png(\?|$)/i.test(str)
        ? 'png'
        : (mime.includes('webp') || /\.webp(\?|$)/i.test(str) ? 'webp' : 'jpg');
      return { bytes: new Uint8Array(buf), mime: mime || 'image/jpeg', ext };
    }
    return null;
  }

  function getBarcodePhotoFilename(barcode, dataUrl = '') {
    const base = sanitizeBarcodeFileBase(barcode);
    let ext = 'jpg';
    if (dataUrl && (/^data:image\/png/i.test(dataUrl) || /\.png(\?|$)/i.test(dataUrl))) ext = 'png';
    else if (dataUrl && (/^data:image\/webp/i.test(dataUrl) || /\.webp(\?|$)/i.test(dataUrl))) ext = 'webp';
    return `${base}.${ext}`;
  }

  const CRC32_TABLE = (() => {
    const t = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      t[i] = c >>> 0;
    }
    return t;
  })();

  function crc32(bytes) {
    let c = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) c = CRC32_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }

  function buildStoreZipBytes(files) {
    const enc = new TextEncoder();
    const parts = [];
    const central = [];
    let offset = 0;
    const now = new Date();
    const dosTime = ((now.getHours() & 0x1f) << 11) | ((now.getMinutes() & 0x3f) << 5) | ((now.getSeconds() >> 1) & 0x1f);
    const dosDate = (((Math.max(1980, now.getFullYear()) - 1980) & 0x7f) << 9) | (((now.getMonth() + 1) & 0x0f) << 5) | (now.getDate() & 0x1f);

    for (const f of files) {
      const nameBytes = enc.encode(f.name);
      const data = f.bytes;
      const sum = crc32(data);
      const lfh = new Uint8Array(30 + nameBytes.length);
      const lv = new DataView(lfh.buffer);
      lv.setUint32(0, 0x04034b50, true);
      lv.setUint16(4, 20, true);
      lv.setUint16(6, 0x0800, true); // UTF-8 filename flag
      lv.setUint16(8, 0, true); // STORE (no compression)
      lv.setUint16(10, dosTime, true);
      lv.setUint16(12, dosDate, true);
      lv.setUint32(14, sum, true);
      lv.setUint32(18, data.length, true);
      lv.setUint32(22, data.length, true);
      lv.setUint16(26, nameBytes.length, true);
      lv.setUint16(28, 0, true);
      lfh.set(nameBytes, 30);
      parts.push(lfh, data);

      const cdh = new Uint8Array(46 + nameBytes.length);
      const cv = new DataView(cdh.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, 0x0800, true);
      cv.setUint16(10, 0, true);
      cv.setUint16(12, dosTime, true);
      cv.setUint16(14, dosDate, true);
      cv.setUint32(16, sum, true);
      cv.setUint32(20, data.length, true);
      cv.setUint32(24, data.length, true);
      cv.setUint16(28, nameBytes.length, true);
      cv.setUint16(30, 0, true);
      cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true);
      cv.setUint16(36, 0, true);
      cv.setUint32(38, 0, true);
      cv.setUint32(42, offset, true);
      cdh.set(nameBytes, 46);
      central.push(cdh);

      offset += lfh.length + data.length;
    }

    const cdStart = offset;
    let cdSize = 0;
    for (const c of central) { parts.push(c); cdSize += c.length; }

    const eocd = new Uint8Array(22);
    const ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, files.length, true);
    ev.setUint16(10, files.length, true);
    ev.setUint32(12, cdSize, true);
    ev.setUint32(16, cdStart, true);
    ev.setUint16(20, 0, true);
    parts.push(eocd);

    const totalLen = parts.reduce((s, p) => s + p.length, 0);
    const out = new Uint8Array(totalLen);
    let pos = 0;
    for (const p of parts) { out.set(p, pos); pos += p.length; }
    return out;
  }

  const xmlEsc = (v) => String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

  function cleanOnyxBarcode(raw) {
    return String(normDigits(raw ?? ''))
      .replace(/[\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF\u00A0]/g, '')
      .replace(/\s+/g, '')
      .trim();
  }

  function dedupOnyxItems(list) {
    const map = new Map();
    for (const it of (list || [])) {
      const code = cleanOnyxBarcode(it && it.barcode ? it.barcode : '');
      if (!code) continue;
      const key = code.replace(/^0+/, '') || code;
      const prev = map.get(key);
      if (!prev) {
        map.set(key, { code, name: String(it.name || '').trim() });
      } else {
        // Prefer the longer zero-padded code (e.g. 0015212 over 15212)
        if (code.length > prev.code.length) prev.code = code;
        if (!prev.name && it.name) prev.name = String(it.name).trim();
      }
    }
    return [...map.values()];
  }

  function buildOnyxBarcodeXlsxBytes(list) {
    const enc = new TextEncoder();
    const colLetter = (idx) => String.fromCharCode(65 + idx);
    const cellStr = (r, c, val, style = 2) => `<c r="${colLetter(c)}${r}" t="inlineStr" s="${style}"><is><t xml:space="preserve">${xmlEsc(val)}</t></is></c>`;
    // Exact format required by ONYX Pro ERP -> INV_IMPXLS_AVLQTY (reads from row 2):
    // رقم الصنف - اسم الصنف - الاسم الأجنبي - الوحدة
    const headers = ['رقم الصنف', 'اسم الصنف', 'الاسم الأجنبي', 'الوحدة'];
    const rowsXml = [];
    rowsXml.push(`<row r="1">${headers.map((h, ci) => cellStr(1, ci, h, 1)).join('')}</row>`);
    const uniqueRows = dedupOnyxItems(list);
    let rowNo = 2;
    for (const row of uniqueRows) {
      rowsXml.push(`<row r="${rowNo}">${[
        cellStr(rowNo, 0, row.code, 2),
        cellStr(rowNo, 1, row.name, 2),
        cellStr(rowNo, 2, '', 2),
        cellStr(rowNo, 3, 'حبة', 2),
      ].join('')}</row>`);
      rowNo += 1;
    }

    const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
</Types>`;
    const rootRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;
    const workbook = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets><sheet name="Sheet1" sheetId="1" r:id="rId1"/></sheets>
</workbook>`;
    const wbRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;
    const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <fonts count="2">
    <font><sz val="11"/><name val="Calibri"/></font>
    <font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
  </fonts>
  <fills count="3">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF9C0102"/></patternFill></fill>
  </fills>
  <borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="3">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="49" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
    <xf numFmtId="49" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
  </cellXfs>
</styleSheet>`;
    const sheet1 = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <sheetViews><sheetView rightToLeft="1" workbookViewId="0"/></sheetViews>
  <cols>
    <col min="1" max="1" width="18" customWidth="1"/>
    <col min="2" max="2" width="38" customWidth="1"/>
    <col min="3" max="3" width="22" customWidth="1"/>
    <col min="4" max="4" width="12" customWidth="1"/>
  </cols>
  <sheetData>${rowsXml.join('')}</sheetData>
</worksheet>`;

    return buildStoreZipBytes([
      { name: '[Content_Types].xml', bytes: enc.encode(contentTypes) },
      { name: '_rels/.rels', bytes: enc.encode(rootRels) },
      { name: 'xl/workbook.xml', bytes: enc.encode(workbook) },
      { name: 'xl/_rels/workbook.xml.rels', bytes: enc.encode(wbRels) },
      { name: 'xl/styles.xml', bytes: enc.encode(styles) },
      { name: 'xl/worksheets/sheet1.xml', bytes: enc.encode(sheet1) },
    ]);
  }

  function exportOnyxBarcodeExcel(list) {
    const uniqueRows = dedupOnyxItems(list);
    if (!uniqueRows.length) return toast('لا توجد باركودات في القائمة الحالية للتصدير', 'warning');
    const bytes = buildOnyxBarcodeXlsxBytes(list);
    const fname = `onyx-import-${todayISO()}.xlsx`;
    triggerBlobDownload(new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), fname);
    toast(`تم تصدير ${fmtNum(uniqueRows.length)} صنف فريد (بدون تكرار) إلى ${fname} ✓`, 'success');
    return uniqueRows.length;
  }

  async function copyTextSafe(txt, okMsg = 'تم النسخ ✓') {
    const s = String(txt ?? '');
    if (!s) return false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(s);
      } else {
        const ta = document.createElement('textarea');
        ta.value = s;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      toast(okMsg, 'success');
      return true;
    } catch {
      toast('تعذر النسخ التلقائي — انسخ الرقم يدوياً', 'warning');
      return false;
    }
  }

  function triggerBlobDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      if (a.parentNode) a.parentNode.removeChild(a);
      URL.revokeObjectURL(url);
    }, 1500);
  }

  async function downloadBarcodePhoto(it) {
    if (!it || !it.photo) return toast('لا توجد صورة لهذا الصنف', 'warning');
    const parsed = await fetchPhotoBytes(it.photo);
    if (!parsed) return toast('تعذر قراءة بيانات الصورة', 'error');
    const filename = `${sanitizeBarcodeFileBase(it.barcode)}.${parsed.ext}`;
    triggerBlobDownload(new Blob([parsed.bytes], { type: parsed.mime }), filename);
    toast(`تم حفظ الصورة باسم: ${filename}`, 'success');
  }

  const ONYX_DIR_KEY = 'onyx_dir_handle';
  const AUTO_DEL_BC_KEY = 'forsah_auto_del_bc_photo';
  const barcodePrefs = {
    autoDeletePhotoAfterPrint: (() => { try { return localStorage.getItem(AUTO_DEL_BC_KEY) !== '0'; } catch { return true; } })(),
  };
  let cachedOnyxDirName = '';

  function getBarcodePrintStatsForCode(code) {
    const key = normDigits(code);
    if (!key) return { printCount: 0, totalCopies: 0, lastPrintedAt: '', lastPrintedBy: '' };
    let printCount = 0;
    let totalCopies = 0;
    let lastPrintedAt = '';
    let lastPrintedBy = '';
    for (const x of (state.barcodeQueue || [])) {
      if (!x || normDigits(x.barcode) !== key) continue;
      const pc = Number(x.printCount || (x.status === 'printed' ? 1 : 0));
      const tc = Number(x.totalCopiesPrinted || (x.status === 'printed' ? (Number(x.copies) || 1) : 0));
      printCount += pc;
      totalCopies += tc;
      const ts = String(x.lastPrintedAt || x.printedAt || '');
      if (ts && ts > lastPrintedAt) {
        lastPrintedAt = ts;
        lastPrintedBy = x.printedByName || '';
      }
    }
    return { printCount, totalCopies, lastPrintedAt, lastPrintedBy };
  }

  function recordBarcodePrintStats(it, copiesPrinted, byName, now) {
    if (!it) return;
    const copies = Math.min(100, Math.max(1, Math.floor(Number(copiesPrinted || it.copies) || 1)));
    const prevCount = Number(it.printCount || (it.status === 'printed' && it.printedAt ? 1 : 0));
    const prevTotal = Number(it.totalCopiesPrinted || (it.status === 'printed' && it.printedAt ? (Number(it.copies) || 1) : 0));
    it.printCount = prevCount + 1;
    it.totalCopiesPrinted = prevTotal + copies;
    it.printedAt = now;
    it.lastPrintedAt = now;
    it.printedByName = byName || currentUser?.name || '';
    if (!Array.isArray(it.printHistory)) it.printHistory = [];
    it.printHistory.unshift({ at: now, by: it.printedByName, copies });
    if (it.printHistory.length > 20) it.printHistory = it.printHistory.slice(0, 20);
    it.updatedAt = now;
  }

  function buildBarcodeStatsLineHTML(it) {
    const pc = Number(it.printCount || (it.status === 'printed' ? 1 : 0));
    const tc = Number(it.totalCopiesPrinted || (it.status === 'printed' ? (Number(it.copies) || 1) : 0));
    const lastAt = it.lastPrintedAt || it.printedAt || '';
    if (pc <= 0 && !lastAt) return '';
    return `<div style="font-size:11px;font-weight:700;color:#065f46;background:#ecfdf5;border:1px solid #a7f3d0;border-radius:8px;padding:3px 7px;margin-top:4px">🖨 عدد الطباعات: <strong class="tabular">${fmtNum(pc)}</strong> (${fmtNum(tc)} ملصق)${lastAt ? ` · ${fmtDT(lastAt)}` : ''}</div>`;
  }

  async function downloadAllBarcodePhotosZip(list) {
    // Sort newest first and keep only the latest photo per exact barcode number so extracting replaces old files in Onyx
    const sorted = [...(list || [])].sort((a, b) => String(b.updatedAt || b.createdAt || '').localeCompare(String(a.updatedAt || a.createdAt || '')));
    const seen = new Set();
    const files = [];
    for (const it of sorted) {
      if (!it || !it.photo) continue;
      const base = sanitizeBarcodeFileBase(it.barcode);
      if (seen.has(base)) continue;
      const parsed = await fetchPhotoBytes(it.photo);
      if (!parsed) continue;
      seen.add(base);
      files.push({ name: `${base}.${parsed.ext}`, bytes: parsed.bytes });
    }
    if (!files.length) return toast('لا توجد صور محفوظة في القائمة الحالية', 'warning');
    const zipBytes = buildStoreZipBytes(files);
    const zipName = `onyx-barcode-images-${todayISO()}.zip`;
    triggerBlobDownload(new Blob([zipBytes], { type: 'application/zip' }), zipName);
    toast(`تم تحميل ${fmtNum(files.length)} صورة (استبدال حسب رقم الباركود) داخل ${zipName}`, 'success');
    return files.length;
  }

  async function getOnyxDirHandle(forceRepick = false) {
    if (typeof window.showDirectoryPicker !== 'function') return null;
    let handle = forceRepick ? null : await idbGetKey(ONYX_DIR_KEY);
    if (handle) {
      try {
        const perm = await handle.queryPermission({ mode: 'readwrite' });
        if (perm === 'granted') { cachedOnyxDirName = handle.name || ''; return handle; }
        const req = await handle.requestPermission({ mode: 'readwrite' });
        if (req === 'granted') { cachedOnyxDirName = handle.name || ''; return handle; }
        handle = null;
      } catch {
        handle = null;
      }
    }
    try {
      handle = await window.showDirectoryPicker({ id: 'fursa-onyx-folder', mode: 'readwrite' });
      if (handle) {
        await idbSetKey(ONYX_DIR_KEY, handle);
        cachedOnyxDirName = handle.name || '';
      }
      return handle;
    } catch {
      return null;
    }
  }

  async function saveBarcodePhotosToOnyxFolder(list, { forceRepick = false } = {}) {
    const withPhotos = (list || []).filter((it) => it && it.photo);
    if (!withPhotos.length) {
      toast('لا توجد صور متوفرة للحفظ في القائمة الحالية', 'warning');
      return 0;
    }
    // Keep only newest photo per barcode so old image for same barcode is overwritten cleanly
    const sorted = [...withPhotos].sort((a, b) => String(b.updatedAt || b.createdAt || '').localeCompare(String(a.updatedAt || a.createdAt || '')));
    const unique = [];
    const seen = new Set();
    for (const it of sorted) {
      const base = sanitizeBarcodeFileBase(it.barcode);
      if (seen.has(base)) continue;
      seen.add(base);
      unique.push({ it, base });
    }

    if (typeof window.showDirectoryPicker !== 'function') {
      toast('هذا المتصفح لا يدعم الكتابة المباشرة للمجلد — تم التحويل لملف ZIP (عند فك الضغط اختر «استبدال الكل»).', 'warning');
      return (await downloadAllBarcodePhotosZip(list)) || 0;
    }

    const dirHandle = await getOnyxDirHandle(forceRepick);
    if (!dirHandle) return 0;

    let saved = 0;
    const now = new Date().toISOString();
    for (const { it, base } of unique) {
      const parsed = await fetchPhotoBytes(it.photo);
      if (!parsed) continue;
      try {
        const fname = `${base}.${parsed.ext}`;
        const fileHandle = await dirHandle.getFileHandle(fname, { create: true });
        const writable = await fileHandle.createWritable();
        await writable.write(parsed.bytes);
        await writable.close();
        it.photoName = fname;
        it.photoSavedToOnyxAt = now;
        it.updatedAt = now;
        saved += 1;
      } catch {}
    }
    if (saved > 0) {
      await persistState();
      toast(`تم حفظ واستبدال ${fmtNum(saved)} صورة مباشرة في مجلد أونكس «${dirHandle.name || ''}» ✓`, 'success');
    } else {
      toast('تعذر حفظ الصور داخل المجلد المحدد', 'error');
    }
    return saved;
  }

  function getKnownSections() {
    const s = new Set(['الإدارة', 'المنظفات', 'الأدوات المنزلية', 'المواد الغذائية', 'العطور والتجميل', 'الملابس', 'الألعاب', 'الكهربائيات']);
    (state.users || []).forEach((u) => { if (u.section && u.section.trim()) s.add(u.section.trim()); });
    (state.requestedItems || []).forEach((r) => { if (r.section && r.section.trim()) s.add(r.section.trim()); });
    return [...s].sort((a, b) => a.localeCompare(b, 'ar'));
  }

  /* ---------- شاشة: الأصناف المطلوبة (برقم المجموعة — معزولة لكل مشرف قسم) ---------- */
  function renderRequestedItems(mc) {
    if (!hasPerm('requested_items')) { mc.innerHTML = `<div class="empty-state">ليس لديك صلاحية الأصناف المطلوبة.</div>`; return; }
    if (!Array.isArray(state.requestedItems)) state.requestedItems = [];
    if (!Array.isArray(state.deletedRequestedIds)) state.deletedRequestedIds = [];

    const selectableGroups = getSelectableGroupsForUser();
    const isRestricted = getUserAllowedGroups() !== null;
    if (!reqDraft.groupId) {
      if (selectableGroups.length === 1) reqDraft.groupId = selectableGroups[0].id;
      else if (currentUser?.section) {
        const mg = getGroupByName(currentUser.section);
        if (mg && selectableGroups.some((g) => g.id === mg.id)) reqDraft.groupId = mg.id;
      }
      if (!reqDraft.groupId && selectableGroups[0]) reqDraft.groupId = selectableGroups[0].id;
    }

    const visibleItems = state.requestedItems.filter((x) => canAccessGroup(x));
    const reqStatusOf = (x) => (x.status === 'done' ? 'done' : (x.status === 'unavailable' ? 'unavailable' : 'pending'));
    const pendingCnt = visibleItems.filter((x) => reqStatusOf(x) === 'pending').length;
    const doneCnt = visibleItems.filter((x) => reqStatusOf(x) === 'done').length;
    const unavailCnt = visibleItems.filter((x) => reqStatusOf(x) === 'unavailable').length;

    mc.innerHTML = `
      <div class="panel">
        <div class="panel-header">
          <h3 class="panel-title">6- تسجيل صنف مطلوب</h3>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            ${!isRestricted ? `<button type="button" class="btn btn-outline btn-xs" id="rq-add-grp-btn">+ مجموعة جديدة</button>` : ''}
            <button type="button" class="btn btn-outline btn-sm" id="rq-home-btn">← الرئيسية</button>
          </div>
        </div>
        <div class="panel-body">
          ${isRestricted ? `<div class="notice-box" style="margin-bottom:12px">تُعرض لك فقط الأصناف المطلوبة الخاصة بـ <strong>${esc(selectableGroups.map((g) => `${g.no} - ${g.name}`).join('، '))}</strong> حتى لا تتداخل الأصناف والصور مع الأقسام الأخرى.</div>` : ''}
          <form id="req-item-form">
            <div class="form-grid-3">
              <div class="input-group">
                <label for="rq-group">المجموعة (رقم القسم) *</label>
                <select id="rq-group" class="form-control" required>
                  ${selectableGroups.map((g) => `<option value="${esc(g.id)}" ${reqDraft.groupId === g.id ? 'selected' : ''}>${esc(g.no)} - ${esc(g.name)}</option>`).join('')}
                </select>
              </div>
              <div class="input-group">
                <label for="rq-name">اسم الصنف المطلوب *</label>
                <input id="rq-name" class="form-control" placeholder="مثال: طقم أكواب زجاج" value="${esc(reqDraft.name)}" required />
              </div>
              <div class="input-group">
                <label for="rq-descno">رقم الوصف (إن وجد)</label>
                <input id="rq-descno" class="form-control tabular" dir="ltr" style="text-align:right" placeholder="اختياري — مثال: 4582" value="${esc(reqDraft.descNo)}" />
              </div>
              <div class="input-group">
                <label for="rq-qty">الكمية المطلوبة (اختياري)</label>
                <input id="rq-qty" type="number" min="1" step="1" class="form-control tabular" placeholder="1" value="${esc(reqDraft.qty)}" />
              </div>
              <div class="input-group span-2-desktop">
                <label for="rq-note">ملاحظة (اختياري)</label>
                <input id="rq-note" class="form-control" placeholder="أي تفاصيل إضافية..." value="${esc(reqDraft.note)}" />
              </div>
              <div class="input-group form-full">
                <label>صورة الصنف (اختياري)</label>
                <div class="photo-upload-box">
                  ${reqDraft.photo ? `<img src="${esc(reqDraft.photo)}" class="photo-upload-preview" data-zoom="${esc(reqDraft.photo)}" data-cap="${esc(reqDraft.name || 'صورة الصنف المطلوب')}" />` : `<div class="item-thumb-ph" style="width:68px;height:68px">بدون صورة</div>`}
                  <label class="file-btn">التقاط بالكاميرا<input type="file" accept="image/*" capture="environment" id="rq-cam" /></label>
                  <label class="file-btn">اختيار من المعرض<input type="file" accept="image/*" id="rq-file" /></label>
                  ${reqDraft.photo ? `<button type="button" class="btn btn-danger-outline btn-sm" id="rq-photo-del">حذف</button>` : ''}
                  <button type="submit" class="btn btn-orange" style="margin-right:auto;min-width:170px">+ حفظ الصنف المطلوب</button>
                </div>
              </div>
            </div>
          </form>
        </div>
      </div>

      <div class="inv-status-tabs">
        <button type="button" class="inv-status-tab ${reqState.tab === 'pending' ? 'active-pending' : ''}" data-rq-tab="pending">
          <span>قيد الطلب</span>
          <span class="inv-status-count tabular">${fmtNum(pendingCnt)}</span>
        </button>
        <button type="button" class="inv-status-tab ${reqState.tab === 'done' ? 'active-received' : ''}" data-rq-tab="done" style="${reqState.tab === 'done' ? 'background:linear-gradient(135deg,#059669,#047857);' : ''}">
          <span>تم التوفير</span>
          <span class="inv-status-count tabular">${fmtNum(doneCnt)}</span>
        </button>
        <button type="button" class="inv-status-tab ${reqState.tab === 'unavailable' ? 'active-pending' : ''}" data-rq-tab="unavailable" style="${reqState.tab === 'unavailable' ? 'background:linear-gradient(135deg,#dc2626,#991b1b);' : ''}">
          <span>غير متوفرة في المخازن</span>
          <span class="inv-status-count tabular">${fmtNum(unavailCnt)}</span>
        </button>
        <button type="button" class="inv-status-tab ${reqState.tab === 'all' ? 'active-received' : ''}" data-rq-tab="all">
          <span>الكل</span>
          <span class="inv-status-count tabular">${fmtNum(visibleItems.length)}</span>
        </button>
      </div>

      <div class="panel">
        <div class="panel-header">
          <h3 class="panel-title">قائمة الأصناف المطلوبة (<span id="rq-list-cnt">0</span>)</h3>
          <button type="button" class="btn btn-primary btn-sm" id="rq-pdf-btn">طباعة PDF</button>
        </div>
        <div class="panel-body">
          <div class="folder-search-bar">
            <div class="input-group">
              <label>بحث بالاسم أو رقم الوصف</label>
              <input type="search" class="form-control" id="rq-search" placeholder="ابحث هنا..." value="${esc(reqState.q)}" />
            </div>
            <div class="input-group">
              <label>تصفية حسب المجموعة</label>
              <select class="form-control" id="rq-grp-filter">
                <option value="all">كل المجموعات المتاحة</option>
                ${selectableGroups.map((g) => `<option value="${esc(g.id)}" ${reqState.groupId === g.id ? 'selected' : ''}>${esc(g.no)} - ${esc(g.name)}</option>`).join('')}
              </select>
            </div>
            <button type="button" class="btn btn-outline" id="rq-clear" style="height:44px">عرض الكل</button>
          </div>
        </div>
        <div id="rq-table-host"></div>
      </div>
    `;

    const getFiltered = () => {
      let list = [...visibleItems].sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
      if (reqState.tab === 'pending') list = list.filter((x) => reqStatusOf(x) === 'pending');
      if (reqState.tab === 'done') list = list.filter((x) => reqStatusOf(x) === 'done');
      if (reqState.tab === 'unavailable') list = list.filter((x) => reqStatusOf(x) === 'unavailable');
      if (reqState.groupId !== 'all') {
        const tg = getGroupById(reqState.groupId);
        list = list.filter((x) => x.groupId === reqState.groupId || (tg && !x.groupId && x.section && x.section.trim() === tg.name));
      }
      const q = (reqState.q || '').trim().toLowerCase();
      if (q) list = list.filter((x) => `${x.name || ''} ${x.descNo || ''} ${x.section || ''} ${x.groupName || ''} ${x.note || ''}`.toLowerCase().includes(q));
      return list;
    };

    const drawList = () => {
      const list = getFiltered();
      const cntEl = mc.querySelector('#rq-list-cnt');
      if (cntEl) cntEl.textContent = list.length;
      const host = mc.querySelector('#rq-table-host');
      if (!list.length) {
        host.innerHTML = `<div class="empty-state">لا توجد أصناف في هذه المجموعة حالياً.</div>`;
        return;
      }
      host.innerHTML = `
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>صورة الصنف</th>
                <th>الصنف المطلوب</th>
                <th>المجموعة</th>
                <th>رقم الوصف</th>
                <th>الكمية</th>
                <th>الحالة</th>
                <th>بواسطة / التاريخ</th>
                <th>إجراءات</th>
              </tr>
            </thead>
            <tbody>
              ${list.map((it) => {
                const st = reqStatusOf(it);
                const badge = st === 'done'
                  ? '<span class="badge badge-success">✓ تم التوفير</span>'
                  : (st === 'unavailable'
                    ? '<span class="badge badge-red">غير متوفرة في المخازن</span>'
                    : '<span class="badge badge-warning">قيد الطلب</span>');
                const gLbl = getGroupLabel(it) || it.section || '—';
                return `
                  <tr>
                    <td>${it.photo ? `<img src="${esc(it.photo)}" class="item-thumb-sm" data-zoom="${esc(it.photo)}" data-cap="${esc(it.name)}" />` : `<div class="item-thumb-ph">بدون</div>`}</td>
                    <td><strong>${esc(it.name)}</strong>${it.note ? `<div class="muted" style="font-size:11.5px">${esc(it.note)}</div>` : ''}</td>
                    <td><span class="group-badge">${esc(gLbl)}</span></td>
                    <td class="tabular" style="white-space:nowrap">${it.descNo ? `<span class="badge badge-orange">${esc(it.descNo)}</span>` : '—'}</td>
                    <td class="tabular"><strong>${fmtNum(it.qty || 1)}</strong></td>
                    <td style="white-space:nowrap">${badge}</td>
                    <td style="font-size:11.5px;white-space:nowrap"><strong>${esc(it.createdByName || '')}</strong><div class="muted">${it.createdAt ? fmtDT(it.createdAt) : ''}</div></td>
                    <td>
                      <div style="display:flex;gap:5px;flex-wrap:nowrap">
                        ${st !== 'done' ? `<button type="button" class="btn btn-success btn-xs" data-rq-set="${it.id}" data-rq-st="done">✓ تم التوفير</button>` : ''}
                        ${st !== 'unavailable' ? `<button type="button" class="btn btn-danger-outline btn-xs" data-rq-set="${it.id}" data-rq-st="unavailable">غير متوفرة</button>` : ''}
                        ${st !== 'pending' ? `<button type="button" class="btn btn-outline btn-xs" data-rq-set="${it.id}" data-rq-st="pending">إعادة للطلب</button>` : ''}
                        ${it.photo ? `<button type="button" class="btn btn-wa btn-xs" data-wa-kind="requested" data-wa-id="${esc(it.id)}" title="إرسال الصورة والتفاصيل بالواتساب">📲 واتساب</button>` : ''}
                        <button type="button" class="btn btn-danger-outline btn-xs" data-rq-del="${it.id}">حذف</button>
                      </div>
                    </td>
                  </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>`;
      bindZoom(host);
      host.querySelectorAll('[data-rq-set]').forEach((b) => {
        b.onclick = async () => {
          const it = state.requestedItems.find((x) => x.id === b.dataset.rqSet);
          if (!it) return;
          const nextSt = b.dataset.rqSt;
          const now = new Date().toISOString();
          it.status = nextSt;
          it.updatedAt = now;
          it.statusByName = currentUser.name;
          it.statusAt = now;
          if (nextSt === 'done') { it.doneByName = currentUser.name; it.doneAt = now; }
          const labels = { done: 'تم التوفير', unavailable: 'غير متوفرة في المخازن', pending: 'قيد الطلب' };
          queueOp(`تحديث حالة الصنف «${it.name}» إلى: ${labels[nextSt]}`);
          await persistState();
          toast(`تم نقل «${it.name}» إلى «${labels[nextSt]}»`, nextSt === 'unavailable' ? 'warning' : 'success');
          renderRequestedItems(mc);
        };
      });
      host.querySelectorAll('[data-rq-del]').forEach((b) => {
        b.onclick = async () => {
          const id = b.dataset.rqDel;
          state.requestedItems = state.requestedItems.filter((x) => x.id !== id);
          if (!state.deletedRequestedIds.includes(id)) state.deletedRequestedIds.push(id);
          queueOp('حذف صنف مطلوب');
          await persistState();
          toast('تم حذف الصنف المطلوب', 'warning');
          renderRequestedItems(mc);
        };
      });
    };

    mc.querySelector('#rq-home-btn').onclick = () => go('home');
    const addGrp = mc.querySelector('#rq-add-grp-btn');
    if (addGrp) addGrp.onclick = () => promptAddCustomGroup((g) => { reqDraft.groupId = g.id; renderRequestedItems(mc); });
    mc.querySelector('#rq-group').onchange = (e) => { reqDraft.groupId = e.target.value; };
    mc.querySelector('#rq-name').oninput = (e) => { reqDraft.name = e.target.value; };
    mc.querySelector('#rq-descno').oninput = (e) => { reqDraft.descNo = e.target.value; };
    mc.querySelector('#rq-qty').oninput = (e) => { reqDraft.qty = e.target.value; };
    mc.querySelector('#rq-note').oninput = (e) => { reqDraft.note = e.target.value; };

    const handleReqPhoto = async (e) => {
      const f = e.target.files?.[0]; if (!f) return;
      reqDraft.photo = await compressImg(f, 540, 0.76);
      renderRequestedItems(mc);
      toast('تم إرفاق صورة الصنف المطلوب', 'success');
    };
    mc.querySelector('#rq-cam').onchange = handleReqPhoto;
    mc.querySelector('#rq-file').onchange = handleReqPhoto;
    const rqDelPhoto = mc.querySelector('#rq-photo-del');
    if (rqDelPhoto) rqDelPhoto.onclick = () => { reqDraft.photo = ''; renderRequestedItems(mc); };

    mc.querySelector('#req-item-form').onsubmit = async (e) => {
      e.preventDefault();
      const grp = getGroupById(reqDraft.groupId);
      const name = reqDraft.name.trim();
      if (!grp) { toast('اختر المجموعة', 'warning'); return mc.querySelector('#rq-group').focus(); }
      if (!name) { toast('أدخل اسم الصنف المطلوب', 'warning'); return mc.querySelector('#rq-name').focus(); }
      const now = new Date().toISOString();
      state.requestedItems.unshift({
        id: uid('rq'),
        groupId: grp.id,
        groupName: grp.name,
        section: grp.name,
        name,
        descNo: normDigits(reqDraft.descNo),
        qty: Math.max(1, Math.floor(Number(normDigits(reqDraft.qty)) || 1)),
        note: reqDraft.note.trim(),
        photo: reqDraft.photo || '',
        status: 'pending',
        createdByName: currentUser.name,
        createdAt: now,
        updatedAt: now,
      });
      queueOp(`طلب صنف جديد: ${name} (${grp.no} - ${grp.name})`);
      await persistState();
      reqDraft.name = ''; reqDraft.descNo = ''; reqDraft.qty = '1'; reqDraft.note = ''; reqDraft.photo = '';
      reqState.tab = 'pending';
      toast(`تم حفظ الصنف المطلوب «${name}» في مجموعة ${grp.no} - ${grp.name}`, 'success');
      renderRequestedItems(mc);
    };

    mc.querySelectorAll('[data-rq-tab]').forEach((b) => {
      b.onclick = () => { reqState.tab = b.dataset.rqTab; renderRequestedItems(mc); };
    });
    mc.querySelector('#rq-search').oninput = (e) => { reqState.q = e.target.value; drawList(); };
    mc.querySelector('#rq-grp-filter').onchange = (e) => { reqState.groupId = e.target.value; drawList(); };
    mc.querySelector('#rq-clear').onclick = () => {
      reqState.q = ''; reqState.groupId = 'all';
      mc.querySelector('#rq-search').value = '';
      mc.querySelector('#rq-grp-filter').value = 'all';
      drawList();
    };
    mc.querySelector('#rq-pdf-btn').onclick = () => printRequestedItemsPDF(getFiltered());
    bindZoom(mc);
    drawList();
  }

  function formatLabelDateTime(iso) {
    const d = iso ? new Date(iso) : new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function buildThermalLabelHTML(it, { w = 40, h = 25, showDate = true, isPreview = false } = {}) {
    const code = String(normDigits(it.barcode || '')).trim();
    const name = String(it.name || '').trim();
    const price = String(normDigits(it.price || '')).trim();
    const dtStr = formatLabelDateTime(it.createdAt);
    const barSvg = generateBarcodeSVG(code, { height: 42, barW: 2, showText: false });
    const sizeStyle = isPreview
      ? `width:${w * 5.2}px;height:${h * 5.2}px;`
      : `width:${w}mm;height:${h}mm;`;
    return `
      <div class="tl-label ${isPreview ? 'tl-preview' : ''}" style="${sizeStyle}">
        ${showDate ? `<div class="tl-date" dir="ltr">${esc(dtStr)}</div>` : ''}
        <div class="tl-body">
          <div class="tl-store">مركز فرصة للتخفيضات</div>
          ${name ? `<div class="tl-name">${esc(name)}</div>` : ''}
          <div class="tl-barcode">${barSvg}</div>
          <div class="tl-footer">
            <div class="tl-meta">
              <div class="tl-code" dir="ltr">${esc(code)}</div>
              ${price ? `<div class="tl-price" dir="rtl">السعر : <span dir="ltr">YER ${esc(price)}</span></div>` : ''}
            </div>
          </div>
        </div>
      </div>`;
  }

  function openBarcodeEditModal(it, { resend = false, onSaved } = {}) {
    const root = document.getElementById('modal-root');
    if (!root || !it) return;
    root.innerHTML = `
      <div class="modal-backdrop" id="bc-edit-backdrop">
        <div class="modal" style="max-width:460px">
          <div class="modal-header">
            <h3 class="modal-title">${resend ? 'تعديل وإعادة إرسال للمحاسب' : 'تعديل بيانات الصنف قبل الطباعة'}</h3>
            <button type="button" class="btn btn-outline btn-xs" id="bc-edit-close">إغلاق</button>
          </div>
          <form id="bc-edit-form" class="modal-body">
            <div class="input-group" style="margin-bottom:10px">
              <label for="bce-code">رقم الباركود *</label>
              <input id="bce-code" class="form-control tabular" dir="ltr" style="text-align:right;font-weight:800" value="${esc(it.barcode || '')}" required />
            </div>
            <div class="input-group" style="margin-bottom:10px">
              <label for="bce-name">اسم الصنف</label>
              <input id="bce-name" class="form-control" value="${esc(it.name || '')}" />
            </div>
            <div class="input-group" style="margin-bottom:10px">
              <label for="bce-emp-fp">بصمة الموظف (رقم البصمة / الاسم) *</label>
              <input id="bce-emp-fp" list="bc-emp-fp-list" class="form-control tabular" placeholder="مثال: 105 أو اسم الموظف" value="${esc(it.empFingerprint || '')}" required />
            </div>
            <div class="form-grid-2">
              <div class="input-group">
                <label for="bce-price">السعر *</label>
                <input id="bce-price" type="text" inputmode="decimal" class="form-control tabular" dir="ltr" style="text-align:right;font-weight:800" value="${esc(it.price || '')}" required />
              </div>
              <div class="input-group">
                <label for="bce-copies">عدد الملصقات</label>
                <input id="bce-copies" type="number" min="1" max="100" step="1" class="form-control tabular" value="${esc(it.copies || 1)}" required />
              </div>
            </div>
            <div style="display:flex;gap:8px;margin-top:16px">
              <button type="submit" class="btn btn-primary" style="flex:1">${resend ? 'حفظ وإعادة إرسال للمحاسب' : 'حفظ التعديلات'}</button>
              <button type="button" class="btn btn-outline" id="bc-edit-cancel">إلغاء</button>
            </div>
          </form>
        </div>
      </div>`;
    const close = () => { root.innerHTML = ''; };
    root.querySelector('#bc-edit-close').onclick = close;
    root.querySelector('#bc-edit-cancel').onclick = close;
    root.querySelector('#bc-edit-backdrop').onclick = (e) => { if (e.target.id === 'bc-edit-backdrop') close(); };
    root.querySelector('#bc-edit-form').onsubmit = async (e) => {
      e.preventDefault();
      const barcode = normDigits(root.querySelector('#bce-code').value);
      const name = root.querySelector('#bce-name').value.trim();
      const empFingerprint = normDigits(root.querySelector('#bce-emp-fp').value);
      const price = normDigits(root.querySelector('#bce-price').value);
      const priceNum = Number(price.replace(/,/g, ''));
      const copies = Math.min(100, Math.max(1, Math.floor(Number(normDigits(root.querySelector('#bce-copies').value)) || 1)));
      if (!barcode) return toast('أدخل رقم الباركود', 'warning');
      if (!empFingerprint) return toast('أدخل بصمة الموظف الذي طلب الطباعة', 'warning');
      if (!price || Number.isNaN(priceNum) || priceNum <= 0) return toast('أدخل سعراً صحيحاً أكبر من صفر', 'warning');
      const now = new Date().toISOString();
      it.barcode = barcode;
      it.name = name;
      it.empFingerprint = empFingerprint;
      it.price = price;
      it.copies = copies;
      it.photoName = getBarcodePhotoFilename(barcode, it.photo);
      if (resend) {
        it.status = 'pending';
        it.rejectNote = '';
      }
      it.updatedAt = now;
      queueOp(resend ? `إعادة إرسال باركود ${barcode} للمحاسب` : `تعديل بيانات باركود ${barcode}`);
      await persistState();
      close();
      renderTopNav();
      toast(resend ? `تمت إعادة إرسال ${barcode} إلى شاشة «الطباعة» للمحاسب` : `تم تحديث بيانات الباركود ${barcode}`, 'success');
      if (onSaved) onSaved();
    };
  }

  function openBarcodeRejectModal(it, onDone) {
    const root = document.getElementById('modal-root');
    if (!root || !it) return;
    root.innerHTML = `
      <div class="modal-backdrop" id="bc-rej-backdrop">
        <div class="modal" style="max-width:440px">
          <div class="modal-header">
            <h3 class="modal-title">إرجاع الصنف للتصحيح</h3>
            <button type="button" class="btn btn-outline btn-xs" id="bc-rej-close">إغلاق</button>
          </div>
          <form id="bc-rej-form" class="modal-body">
            <div class="muted" style="font-size:12.5px;margin-bottom:10px">سيُعاد الباركود <strong class="tabular" dir="ltr">${esc(it.barcode)}</strong> إلى المشرف في شاشة «طباعة الباركود» تحت بند <strong>يحتاج تصحيح</strong>.</div>
            <div class="input-group">
              <label for="bcr-note">ملاحظة المحاسب / سبب الإرجاع</label>
              <textarea id="bcr-note" class="form-control" rows="3" placeholder="مثال: السعر في أونكس مختلف أو رقم الباركود غير مطابق...">${esc(it.rejectNote || '')}</textarea>
            </div>
            <div style="display:flex;gap:8px;margin-top:14px">
              <button type="submit" class="btn btn-primary" style="flex:1">إرجاع للتصحيح</button>
              <button type="button" class="btn btn-outline" id="bc-rej-cancel">إلغاء</button>
            </div>
          </form>
        </div>
      </div>`;
    const close = () => { root.innerHTML = ''; };
    root.querySelector('#bc-rej-close').onclick = close;
    root.querySelector('#bc-rej-cancel').onclick = close;
    root.querySelector('#bc-rej-backdrop').onclick = (e) => { if (e.target.id === 'bc-rej-backdrop') close(); };
    root.querySelector('#bc-rej-form').onsubmit = async (e) => {
      e.preventDefault();
      const note = root.querySelector('#bcr-note').value.trim();
      const now = new Date().toISOString();
      it.status = 'rejected';
      it.rejectNote = note || 'يرجى مراجعة البيانات ومطابقتها مع أونكس';
      it.rejectedByName = currentUser.name;
      it.updatedAt = now;
      queueOp(`إرجاع باركود ${it.barcode} للتصحيح`);
      await persistState();
      close();
      renderTopNav();
      toast(`تم إرجاع ${it.barcode} للمشرف للتصحيح`, 'warning');
      if (onDone) onDone();
    };
  }

  /* ---------- شاشة: طباعة الباركود (إرسال الأصناف من المشرف إلى شاشة الطباعة للمحاسب) ---------- */
  function renderBarcodePrint(mc) {
    if (!hasPerm('barcode_print')) { mc.innerHTML = `<div class="empty-state">ليس لديك صلاحية طباعة الباركود.</div>`; return; }
    if (!Array.isArray(state.barcodeQueue)) state.barcodeQueue = [];
    if (!Array.isArray(state.deletedBarcodeIds)) state.deletedBarcodeIds = [];

    const pendingCnt = state.barcodeQueue.filter((x) => x.status !== 'printed' && x.status !== 'rejected').length;
    const rejectedCnt = state.barcodeQueue.filter((x) => x.status === 'rejected').length;
    const printedCnt = state.barcodeQueue.filter((x) => x.status === 'printed').length;
    const canApprove = hasPerm('print_approval');

    mc.innerHTML = `
      <div class="panel">
        <div class="panel-header">
          <h3 class="panel-title">إرسال صنف لشاشة الطباعة</h3>
          <div style="display:flex;flex-wrap:wrap;gap:8px">
            ${canApprove ? `<button type="button" class="btn btn-success btn-sm" id="bc-goto-pq-btn">شاشة الطباعة (${fmtNum(pendingCnt)})</button>` : ''}
            <button type="button" class="btn btn-outline btn-sm" id="bc-home-btn">← الرئيسية</button>
          </div>
        </div>
        <div class="panel-body">
          <div class="bc-scan-actions">
            <button type="button" class="btn btn-primary btn-lg bc-scan-main-btn" id="bc-scan-btn">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><line x1="7" y1="8" x2="7" y2="16"/><line x1="11" y1="8" x2="11" y2="16"/><line x1="14" y1="8" x2="14" y2="16"/><line x1="17" y1="8" x2="17" y2="16"/></svg>
              <span>مسح الباركود بالكاميرا</span>
            </button>
            <label class="btn btn-outline bc-scan-img-btn" title="مسح الباركود من صورة محفوظة أو ملتقطة">
              <span>مسح من صورة</span>
              <input type="file" accept="image/*" id="bc-scan-img-input" style="display:none" />
            </label>
          </div>
          <div class="muted" style="font-size:12px;margin:-4px 0 14px">عند الضغط على <strong>«حفظ وإرسال للطباعة»</strong> ينتقل الصنف تلقائياً إلى شاشة <strong>«الطباعة»</strong> ليراجعه المحاسب ويطابقه مع أونكس ثم يطبعه.</div>

          <form id="bc-add-form">
            <div class="form-grid-4">
              <div class="input-group">
                <label for="bc-code">رقم باركود الصنف *</label>
                <input id="bc-code" class="form-control tabular" dir="ltr" style="text-align:right;font-weight:800" placeholder="مثال: 0025296" value="${esc(bcDraft.barcode)}" required />
              </div>
              <div class="input-group">
                <label for="bc-name">اسم الصنف</label>
                <input id="bc-name" class="form-control" placeholder="مثال: صحون حراري زجاج" value="${esc(bcDraft.name)}" />
              </div>
              <div class="input-group">
                <label for="bc-price">السعر *</label>
                <input id="bc-price" type="text" inputmode="decimal" class="form-control tabular" dir="ltr" style="text-align:right;font-weight:800" placeholder="مثال: 3000" value="${esc(bcDraft.price)}" required />
              </div>
              <div class="input-group">
                <label for="bc-copies">عدد الملصقات</label>
                <input id="bc-copies" type="number" min="1" max="100" step="1" class="form-control tabular" value="${esc(bcDraft.copies || '1')}" />
              </div>
              <div class="input-group form-full">
                <label for="bc-emp-fp">بصمة الموظف الذي طلب الطباعة (رقم البصمة / الاسم) *</label>
                <input id="bc-emp-fp" list="bc-emp-fp-list" class="form-control tabular" placeholder="أدخل رقم بصمة الموظف أو اختر اسمه (مثال: 105)" value="${esc(bcDraft.empFingerprint || '')}" required />
                <datalist id="bc-emp-fp-list">
                  ${[...new Set([
                    ...(state.evalEmployees || []).filter((x) => x && x.active !== false && x.name).map((x) => x.name.trim()),
                    ...(state.users || []).filter((x) => x && x.active !== false && x.name).map((x) => x.userNo ? `${x.userNo} - ${x.name}` : x.name),
                  ])].map((v) => `<option value="${esc(v)}"></option>`).join('')}
                </datalist>
              </div>
              <div id="bc-live-preview" class="form-full ${bcDraft.barcode.trim() ? '' : 'hidden'}"></div>
              <div class="input-group form-full">
                <label>صورة الصنف * <span class="muted" style="font-weight:600;font-size:11.5px">(إلزامي — تُحفظ تلقائياً باسم رقم الباركود لسهولة ربطها في أونكس)</span></label>
                <div class="photo-upload-box">
                  ${bcDraft.photo ? `<img src="${esc(bcDraft.photo)}" class="photo-upload-preview" data-zoom="${esc(bcDraft.photo)}" data-cap="${esc(bcDraft.barcode ? getBarcodePhotoFilename(bcDraft.barcode, bcDraft.photo) : 'صورة الصنف')}" />` : `<div class="item-thumb-ph" style="width:68px;height:68px;border-color:var(--brand-red-border);color:var(--brand-red-dark)">صورة *</div>`}
                  <label class="file-btn">التقاط بالكاميرا<input type="file" accept="image/*" capture="environment" id="bc-cam" /></label>
                  <label class="file-btn">اختيار من المعرض<input type="file" accept="image/*" id="bc-file" /></label>
                  ${bcDraft.photo ? `<button type="button" class="btn btn-danger-outline btn-sm" id="bc-photo-del">حذف</button>` : ''}
                  ${bcDraft.photo ? `<span class="badge badge-neutral tabular" dir="ltr" id="bc-photo-name-pill">${esc(bcDraft.barcode.trim() ? getBarcodePhotoFilename(bcDraft.barcode, bcDraft.photo) : 'barcode.jpg')}</span>` : ''}
                  <button type="submit" class="btn btn-primary" style="margin-right:auto;min-width:185px">حفظ وإرسال للطباعة</button>
                </div>
              </div>
            </div>
          </form>
        </div>
      </div>

      <!-- حالة الأصناف المرسلة لشاشة الطباعة -->
      <div class="inv-status-tabs">
        <button type="button" class="inv-status-tab ${bcState.tab === 'pending' ? 'active-pending' : ''}" data-bc-tab="pending">
          <span>بانتظار المحاسب</span>
          <span class="inv-status-count tabular">${fmtNum(pendingCnt)}</span>
        </button>
        <button type="button" class="inv-status-tab ${bcState.tab === 'rejected' ? 'active-pending' : ''}" data-bc-tab="rejected" style="${bcState.tab === 'rejected' ? 'background:linear-gradient(135deg,#dc2626,#991b1b);' : ''}">
          <span>يحتاج تصحيح</span>
          <span class="inv-status-count tabular">${fmtNum(rejectedCnt)}</span>
        </button>
        <button type="button" class="inv-status-tab ${bcState.tab === 'printed' ? 'active-received' : ''}" data-bc-tab="printed" style="${bcState.tab === 'printed' ? 'background:linear-gradient(135deg,#059669,#047857);' : ''}">
          <span>تمت الطباعة</span>
          <span class="inv-status-count tabular">${fmtNum(printedCnt)}</span>
        </button>
        <button type="button" class="inv-status-tab ${bcState.tab === 'all' ? 'active-received' : ''}" data-bc-tab="all">
          <span>الكل</span>
          <span class="inv-status-count tabular">${fmtNum(state.barcodeQueue.length)}</span>
        </button>
      </div>

      <div class="panel">
        <div class="panel-header">
          <h3 class="panel-title">الأصناف المرسلة إلى شاشة الطباعة (<span id="bc-list-cnt">0</span>)</h3>
        </div>
        <div class="panel-body">
          <div style="margin-bottom:14px;display:flex;gap:8px;flex-wrap:wrap">
            <input type="search" class="form-control" id="bc-search" style="flex:1;min-width:200px" placeholder="بحث بالباركود أو الصنف أو السعر أو بصمة الموظف..." value="${esc(bcState.q)}" />
          </div>
          <div id="bc-grid-host"></div>
        </div>
      </div>
    `;

    const updatePhotoNamePill = () => {
      const pill = mc.querySelector('#bc-photo-name-pill');
      if (pill) pill.textContent = bcDraft.barcode.trim() ? getBarcodePhotoFilename(bcDraft.barcode, bcDraft.photo) : 'barcode.jpg';
    };

    const drawLivePreview = () => {
      updatePhotoNamePill();
      const box = mc.querySelector('#bc-live-preview');
      if (!box) return;
      const code = normDigits(bcDraft.barcode || '');
      if (!code) { box.classList.add('hidden'); box.innerHTML = ''; return; }
      const fmtLabel = getBarcodeFormatLabel(code);
      const dup = state.barcodeQueue.find((x) => x.status !== 'printed' && x.status !== 'rejected' && normDigits(x.barcode) === code);
      const hist = getBarcodePrintStatsForCode(code);
      const sz = getThermalSize();
      box.classList.remove('hidden');
      box.innerHTML = `
        <div class="bc-live-preview-card">
          <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px;margin-bottom:8px">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
              <strong style="font-size:12.5px">معاينة الملصق (${sz.label}):</strong>
              <span class="badge ${fmtLabel === 'EAN-13' ? 'badge-success' : 'badge-neutral'}">${fmtLabel}</span>
            </div>
            ${dup ? `<span class="badge badge-warning">موجود بالفعل بانتظار المحاسب (${fmtNum(dup.copies || 1)} ملصق)</span>` : ''}
            ${hist.printCount > 0 ? `<span class="badge badge-success">🖨 طُبع سابقاً: ${fmtNum(hist.printCount)} مرة (${fmtNum(hist.totalCopies)} ملصق)${hist.lastPrintedAt ? ` · ${fmtDT(hist.lastPrintedAt)}` : ''}</span>` : ''}
          </div>
          <div class="tl-preview-wrap">
            ${buildThermalLabelHTML({ barcode: code, name: bcDraft.name, price: bcDraft.price, createdAt: new Date().toISOString() }, { w: sz.w, h: sz.h, showDate: thermalPrefs.showDate, isPreview: true })}
          </div>
        </div>`;
    };
    drawLivePreview();

    const getFiltered = () => {
      let list = [...state.barcodeQueue].sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
      if (bcState.tab === 'pending') list = list.filter((x) => x.status !== 'printed' && x.status !== 'rejected');
      if (bcState.tab === 'rejected') list = list.filter((x) => x.status === 'rejected');
      if (bcState.tab === 'printed') list = list.filter((x) => x.status === 'printed');
      const q = (bcState.q || '').trim().toLowerCase();
      if (q) list = list.filter((x) => `${x.barcode || ''} ${x.name || ''} ${x.price || ''} ${x.empFingerprint || ''} ${x.photoName || ''}`.toLowerCase().includes(q));
      return list;
    };

    const drawGrid = () => {
      const list = getFiltered();
      const cntEl = mc.querySelector('#bc-list-cnt');
      if (cntEl) cntEl.textContent = list.length;
      const host = mc.querySelector('#bc-grid-host');
      if (!list.length) {
        host.innerHTML = `<div class="empty-state">${bcState.tab === 'rejected' ? 'لا توجد أصناف مرجعة للتصحيح حالياً.' : 'لا توجد أصناف في هذا القسم حالياً — امسح الباركود وأدخل السعر وبصمة الموظف والصورة ثم اضغط «حفظ وإرسال للطباعة».'}</div>`;
        return;
      }
      const sz = getThermalSize();
      host.innerHTML = `
        <div class="barcode-grid">
          ${list.map((it) => {
            const isPrinted = it.status === 'printed';
            const isRej = it.status === 'rejected';
            const fmtLabel = getBarcodeFormatLabel(it.barcode);
            const fname = getBarcodePhotoFilename(it.barcode, it.photo);
            const statusBadge = isPrinted
              ? '<span class="badge badge-success">✓ تمت الطباعة</span>'
              : (isRej ? '<span class="badge badge-red">يحتاج تصحيح</span>' : '<span class="badge badge-warning">بانتظار المحاسب</span>');
            return `
              <div class="barcode-card ${isPrinted ? 'is-printed' : ''}" style="${isRej ? 'border-color:var(--danger-border);background:#fef2f2;' : ''}">
                <div class="barcode-card-top">
                  ${it.photo ? `<img src="${esc(it.photo)}" class="barcode-thumb" data-zoom="${esc(it.photo)}" data-cap="${esc(fname)}" />` : `<div class="item-thumb-ph" style="width:58px;height:58px;flex-shrink:0">بدون</div>`}
                  <div style="min-width:0;flex:1">
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap">
                      <strong class="tabular" dir="ltr" style="font-size:15px;color:var(--brand-red-dark)">${esc(it.barcode)}</strong>
                      ${statusBadge}
                    </div>
                    ${it.name ? `<div style="font-weight:700;font-size:13px;margin-top:2px">${esc(it.name)}</div>` : ''}
                    ${it.price ? `<div style="font-weight:800;font-size:13px;color:var(--ink-900);margin-top:1px">السعر: <span class="tabular" dir="ltr">${esc(it.price)}</span></div>` : ''}
                    ${it.empFingerprint ? `<div style="font-size:11.5px;font-weight:700;color:#1e40af;background:#eff6ff;border:1px solid #bfdbfe;border-radius:7px;padding:2px 7px;margin-top:3px;display:inline-block">🪪 بصمة الموظف: <span class="tabular">${esc(it.empFingerprint)}</span></div>` : ''}
                    ${it.photo ? `<div class="muted tabular" dir="ltr" style="font-size:11px;margin-top:2px;text-align:right">📁 ${esc(fname)}</div>` : (it.photoClearedAt ? `<div class="muted" style="font-size:10.5px;margin-top:2px">تم حذف الصورة بعد الطباعة لتسريع المزامنة</div>` : '')}
                    <div class="muted" style="font-size:11px;margin-top:2px">${fmtLabel} · ${esc(it.createdByName || '')}${it.createdAt ? ` · ${fmtDT(it.createdAt)}` : ''}</div>
                    ${buildBarcodeStatsLineHTML(it)}
                  </div>
                </div>
                ${isRej && it.rejectNote ? `<div class="notice-box" style="margin:0;padding:8px 10px;border-color:var(--danger-border);background:#fee2e2;color:#991b1b;font-size:12px"><strong>ملاحظة المحاسب:</strong> ${esc(it.rejectNote)}</div>` : ''}

                <div class="tl-preview-wrap tl-card-preview">
                  ${buildThermalLabelHTML(it, { w: sz.w, h: sz.h, showDate: thermalPrefs.showDate, isPreview: true })}
                </div>

                ${!isPrinted ? `
                  <div class="barcode-copies-row">
                    <span style="font-size:12px;font-weight:700;color:var(--text-secondary)">عدد الملصقات:</span>
                    <div style="display:flex;align-items:center;gap:6px">
                      <button type="button" class="btn btn-outline btn-xs" data-bc-dec="${it.id}">-</button>
                      <strong class="tabular" style="min-width:24px;text-align:center">${fmtNum(it.copies || 1)}</strong>
                      <button type="button" class="btn btn-outline btn-xs" data-bc-inc="${it.id}">+</button>
                    </div>
                  </div>
                  <div style="display:flex;flex-wrap:wrap;gap:6px">
                    <button type="button" class="btn ${isRej ? 'btn-primary' : 'btn-outline'} btn-xs" style="flex:1" data-bc-edit="${it.id}">${isRej ? 'تعديل وإعادة إرسال' : 'تعديل'}</button>
                    ${it.photo ? `<button type="button" class="btn btn-wa btn-xs" data-wa-kind="barcode" data-wa-id="${esc(it.id)}">📲 واتساب</button>` : ''}
                    <button type="button" class="btn btn-danger-outline btn-xs" data-bc-del="${it.id}">حذف</button>
                  </div>` : `<div style="display:flex;align-items:center;justify-content:center;gap:6px;flex-wrap:wrap"><span class="muted" style="font-size:11.5px;text-align:center">تمت الطباعة بواسطة: <strong>${esc(it.printedByName || 'المحاسب')}</strong>${it.printedAt ? ` · ${fmtDT(it.printedAt)}` : ''}</span>${it.photo ? `<button type="button" class="btn btn-wa btn-xs" data-wa-kind="barcode" data-wa-id="${esc(it.id)}">📲 واتساب</button>` : ''}</div>`}
              </div>`;
          }).join('')}
        </div>`;

      bindZoom(host);
      host.querySelectorAll('[data-bc-inc]').forEach((b) => {
        b.onclick = async () => {
          const it = state.barcodeQueue.find((x) => x.id === b.dataset.bcInc); if (!it) return;
          it.copies = Math.min(100, (Number(it.copies) || 1) + 1);
          it.updatedAt = new Date().toISOString();
          await persistState(); drawGrid();
        };
      });
      host.querySelectorAll('[data-bc-dec]').forEach((b) => {
        b.onclick = async () => {
          const it = state.barcodeQueue.find((x) => x.id === b.dataset.bcDec); if (!it) return;
          it.copies = Math.max(1, (Number(it.copies) || 1) - 1);
          it.updatedAt = new Date().toISOString();
          await persistState(); drawGrid();
        };
      });
      host.querySelectorAll('[data-bc-edit]').forEach((b) => {
        b.onclick = () => {
          const it = state.barcodeQueue.find((x) => x.id === b.dataset.bcEdit);
          if (it) openBarcodeEditModal(it, { resend: it.status === 'rejected', onSaved: () => renderBarcodePrint(mc) });
        };
      });
      host.querySelectorAll('[data-bc-del]').forEach((b) => {
        b.onclick = async () => {
          const id = b.dataset.bcDel;
          state.barcodeQueue = state.barcodeQueue.filter((x) => x.id !== id);
          if (!state.deletedBarcodeIds.includes(id)) state.deletedBarcodeIds.push(id);
          queueOp('حذف باركود');
          await persistState();
          renderTopNav();
          toast('تم حذف الصنف من القائمة', 'warning');
          renderBarcodePrint(mc);
        };
      });
    };

    const applyScannedCode = (code) => {
      bcDraft.barcode = code;
      const inp = mc.querySelector('#bc-code');
      if (inp) inp.value = code;
      drawLivePreview();
      const dup = state.barcodeQueue.find((x) => x.status !== 'printed' && x.status !== 'rejected' && normDigits(x.barcode) === code);
      if (dup) {
        toast(`تم مسح ${code} — هذا الباركود مرسل مسبقاً للمحاسب (${dup.copies || 1} ملصق)`, 'warning');
      } else {
        toast(`تم مسح الباركود بنجاح: ${code}`, 'success');
      }
      const nameInp = mc.querySelector('#bc-name');
      if (nameInp && !bcDraft.name) nameInp.focus();
    };

    mc.querySelector('#bc-scan-btn').onclick = () => openBarcodeScannerModal(applyScannedCode);
    mc.querySelector('#bc-scan-img-input').onchange = async (e) => {
      const f = e.target.files?.[0];
      e.target.value = '';
      if (!f) return;
      try {
        toast('جارٍ قراءة الباركود من الصورة...', 'info');
        const code = await scanBarcodeFromImageFile(f);
        if (code) {
          playScanBeep();
          applyScannedCode(code);
        } else {
          toast('لم يتم العثور على باركود واضح في الصورة — جرّب الاقتراب أكثر أو استخدام المسح المباشر', 'warning');
        }
      } catch (err) {
        toast((err && err.message) ? err.message : 'تعذر قراءة الباركود من الصورة', 'warning');
      }
    };

    const pqShortcut = mc.querySelector('#bc-goto-pq-btn');
    if (pqShortcut) pqShortcut.onclick = () => go('print-queue');
    mc.querySelector('#bc-home-btn').onclick = () => go(getDefaultLandingView());
    mc.querySelector('#bc-code').oninput = (e) => { bcDraft.barcode = e.target.value; drawLivePreview(); };
    mc.querySelector('#bc-name').oninput = (e) => { bcDraft.name = e.target.value; drawLivePreview(); };
    mc.querySelector('#bc-price').oninput = (e) => { bcDraft.price = e.target.value; drawLivePreview(); };
    mc.querySelector('#bc-copies').oninput = (e) => { bcDraft.copies = e.target.value; };
    const empFpInp = mc.querySelector('#bc-emp-fp');
    if (empFpInp) empFpInp.oninput = (e) => { bcDraft.empFingerprint = e.target.value; };

    const handleBcPhoto = async (e) => {
      const f = e.target.files?.[0]; if (!f) return;
      bcDraft.photo = await compressImg(f, 720, 0.82);
      renderBarcodePrint(mc);
      toast(`تم إرفاق صورة الصنف (${bcDraft.barcode.trim() ? getBarcodePhotoFilename(bcDraft.barcode, bcDraft.photo) : 'ستُحفظ باسم الباركود'})`, 'success');
    };
    mc.querySelector('#bc-cam').onchange = handleBcPhoto;
    mc.querySelector('#bc-file').onchange = handleBcPhoto;
    const bcDelPhoto = mc.querySelector('#bc-photo-del');
    if (bcDelPhoto) bcDelPhoto.onclick = () => { bcDraft.photo = ''; renderBarcodePrint(mc); };

    mc.querySelector('#bc-add-form').onsubmit = async (e) => {
      e.preventDefault();
      const barcode = normDigits(bcDraft.barcode);
      const price = normDigits(bcDraft.price);
      const empFingerprint = normDigits(bcDraft.empFingerprint || '');
      const priceNum = Number(price.replace(/,/g, ''));
      if (!barcode) { toast('امسح أو أدخل رقم باركود الصنف', 'warning'); return mc.querySelector('#bc-code').focus(); }
      if (!price || Number.isNaN(priceNum) || priceNum <= 0) {
        toast('يجب إدخال سعر الصنف بشكل صحيح (أكبر من صفر)', 'warning');
        return mc.querySelector('#bc-price').focus();
      }
      if (!empFingerprint) {
        toast('يجب إدخال بصمة الموظف (رقم البصمة أو الاسم) الذي طلب طباعة الباركود', 'warning');
        if (empFpInp) empFpInp.focus();
        return;
      }
      if (!bcDraft.photo) {
        toast('يجب إضافة صورة الصنف أولاً قبل الحفظ والإرسال للطباعة', 'warning');
        return;
      }
      const photoName = getBarcodePhotoFilename(barcode, bcDraft.photo);
      const now = new Date().toISOString();
      state.barcodeQueue.unshift({
        id: uid('bc'),
        barcode,
        name: bcDraft.name.trim(),
        price,
        empFingerprint,
        copies: Math.min(100, Math.max(1, Math.floor(Number(normDigits(bcDraft.copies)) || 1))),
        photo: bcDraft.photo,
        photoName,
        status: 'pending',
        rejectNote: '',
        createdByName: currentUser.name,
        createdAt: now,
        updatedAt: now,
      });
      queueOp(`إرسال باركود ${barcode} (السعر ${price} · بصمة ${empFingerprint}) إلى شاشة الطباعة`);
      await persistState();
      bcDraft.barcode = ''; bcDraft.name = ''; bcDraft.price = ''; bcDraft.copies = '1'; bcDraft.empFingerprint = ''; bcDraft.photo = '';
      bcState.tab = 'pending';
      renderTopNav();
      toast(`تم حفظ الباركود ${barcode} وإرساله إلى شاشة «الطباعة» لمراجعة المحاسب`, 'success');
      renderBarcodePrint(mc);
    };

    mc.querySelectorAll('[data-bc-tab]').forEach((b) => {
      b.onclick = () => { bcState.tab = b.dataset.bcTab; renderBarcodePrint(mc); };
    });
    mc.querySelector('#bc-search').oninput = (e) => { bcState.q = e.target.value; drawGrid(); };
    bindZoom(mc);
    drawGrid();
  }

  /* ---------- شاشة: الطباعة (مراجعة المحاسب ومطابقة أونكس والطباعة المباشرة) ---------- */
  function renderPrintQueue(mc) {
    if (!hasPerm('print_approval')) { mc.innerHTML = `<div class="empty-state">ليس لديك صلاحية شاشة «الطباعة» (مخصصة للمحاسب والإدارة).</div>`; return; }
    if (!Array.isArray(state.barcodeQueue)) state.barcodeQueue = [];
    if (!Array.isArray(state.deletedBarcodeIds)) state.deletedBarcodeIds = [];

    const pendingCnt = state.barcodeQueue.filter((x) => x.status !== 'printed' && x.status !== 'rejected').length;
    const printedCnt = state.barcodeQueue.filter((x) => x.status === 'printed').length;
    const printedPhotosCnt = state.barcodeQueue.filter((x) => x.status === 'printed' && x.photo).length;
    const rejectedCnt = state.barcodeQueue.filter((x) => x.status === 'rejected').length;
    const curSize = getThermalSize();
    const supportsDirPicker = typeof window.showDirectoryPicker === 'function';

    mc.innerHTML = `
      <div class="inv-status-tabs">
        <button type="button" class="inv-status-tab ${pqState.tab === 'pending' ? 'active-pending' : ''}" data-pq-tab="pending">
          <span>بانتظار المراجعة والطباعة</span>
          <span class="inv-status-count tabular">${fmtNum(pendingCnt)}</span>
        </button>
        <button type="button" class="inv-status-tab ${pqState.tab === 'printed' ? 'active-received' : ''}" data-pq-tab="printed" style="${pqState.tab === 'printed' ? 'background:linear-gradient(135deg,#059669,#047857);' : ''}">
          <span>تمت الطباعة</span>
          <span class="inv-status-count tabular">${fmtNum(printedCnt)}</span>
        </button>
        <button type="button" class="inv-status-tab ${pqState.tab === 'rejected' ? 'active-pending' : ''}" data-pq-tab="rejected" style="${pqState.tab === 'rejected' ? 'background:linear-gradient(135deg,#dc2626,#991b1b);' : ''}">
          <span>يحتاج تصحيح</span>
          <span class="inv-status-count tabular">${fmtNum(rejectedCnt)}</span>
        </button>
        <button type="button" class="inv-status-tab ${pqState.tab === 'all' ? 'active-received' : ''}" data-pq-tab="all">
          <span>الكل</span>
          <span class="inv-status-count tabular">${fmtNum(state.barcodeQueue.length)}</span>
        </button>
      </div>

      <div class="panel">
        <div class="panel-header">
          <h3 class="panel-title">الطباعة والتصدير لأونكس (<span id="pq-list-cnt">0</span>)</h3>
          <div style="display:flex;flex-wrap:wrap;gap:8px">
            <button type="button" class="btn btn-primary btn-sm" id="pq-thermal-all-btn">طباعة حرارية للكل</button>
            <button type="button" class="btn btn-success btn-sm" id="pq-export-onyx-xlsx" title="تصدير ملف Excel مطابق لصيغة استيراد أونكس (رقم الصنف - اسم الصنف - الاسم الأجنبي - الوحدة)">📊 Excel لأونكس</button>
            <button type="button" class="btn btn-outline btn-sm" id="pq-copy-all-codes" title="نسخ أرقام الأصناف للّصق السريع">📋 نسخ الأرقام</button>
            <button type="button" class="btn btn-outline btn-sm" id="pq-save-onyx-btn" title="حفظ واستبدال الصور تلقائياً داخل مجلد أونكس بناءً على رقم الباركود">📁 حفظ لأونكس (استبدال)</button>
            <button type="button" class="btn btn-outline btn-sm" id="pq-dl-all-imgs-btn" title="تحميل كل الصور داخل ملف مضغوط ZIP باسم رقم الباركود">ZIP</button>
            <button type="button" class="btn btn-outline btn-sm" id="pq-print-all-btn">A4 PDF</button>
            ${printedPhotosCnt > 0 ? `<button type="button" class="btn btn-danger-outline btn-sm" id="pq-clean-printed-btn" title="حذف صور الباركودات المطبوعة لتسريع المزامنة">🧹 حذف صور المطبوع (${fmtNum(printedPhotosCnt)})</button>` : ''}
            ${pendingCnt > 0 ? `<button type="button" class="btn btn-success btn-sm" id="pq-mark-all-btn">تحديد الكل كمطبوع</button>` : ''}
            <button type="button" class="btn btn-outline btn-sm" id="pq-home-btn">← الرئيسية</button>
          </div>
        </div>
        <div class="panel-body">
          <div class="notice-box" style="margin-bottom:12px">
            للطباعة من <strong>أونكس</strong> بأسعاره الرسمية: اضغط <strong>«📊 Excel لأونكس»</strong> (بنفس الأعمدة الأربعة: <em>رقم الصنف - اسم الصنف - الاسم الأجنبي - الوحدة</em>)، واستورده من شاشة <strong>«إستيراد من ملف إكسل»</strong> ثم اضغط أيقونة الباركود — واضغط <strong>«📁 حفظ لأونكس (استبدال)»</strong> لحفظ الصور تلقائياً!
          </div>
          <div class="tl-settings-bar">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
              <label for="pq-thermal-size" style="font-size:12.5px;font-weight:800;color:var(--ink-900)">مقاس الملصق:</label>
              <select id="pq-thermal-size" class="form-control" style="width:auto;min-width:130px;height:36px;padding:4px 10px;font-size:13px">
                ${THERMAL_SIZES.map((s) => `<option value="${s.key}" ${s.key === curSize.key ? 'selected' : ''}>${s.label}</option>`).join('')}
              </select>
            </div>
            <label class="tl-check-label">
              <input type="checkbox" id="pq-thermal-dt" ${thermalPrefs.showDate ? 'checked' : ''} />
              <span>طباعة التاريخ والوقت</span>
            </label>
            <label class="tl-check-label">
              <input type="checkbox" id="pq-auto-del-photo" ${barcodePrefs.autoDeletePhotoAfterPrint ? 'checked' : ''} />
              <span>حذف الصورة تلقائياً بعد الطباعة</span>
            </label>
            ${supportsDirPicker ? `<button type="button" class="btn btn-outline btn-xs" id="pq-pick-onyx-dir">${cachedOnyxDirName ? `📂 مجلد أونكس: ${esc(cachedOnyxDirName)} (تغيير)` : '📂 تحديد مجلد أونكس'}</button>` : ''}
          </div>
          <div style="margin-bottom:14px;display:flex;gap:8px;flex-wrap:wrap">
            <input type="search" class="form-control" id="pq-search" style="flex:1;min-width:200px" placeholder="بحث بالباركود أو الصنف أو السعر أو بصمة الموظف..." value="${esc(pqState.q)}" />
          </div>
          <div id="pq-grid-host"></div>
        </div>
      </div>
    `;

    const getFiltered = () => {
      let list = [...state.barcodeQueue].sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
      if (pqState.tab === 'pending') list = list.filter((x) => x.status !== 'printed' && x.status !== 'rejected');
      if (pqState.tab === 'printed') list = list.filter((x) => x.status === 'printed');
      if (pqState.tab === 'rejected') list = list.filter((x) => x.status === 'rejected');
      const q = (pqState.q || '').trim().toLowerCase();
      if (q) list = list.filter((x) => `${x.barcode || ''} ${x.name || ''} ${x.price || ''} ${x.empFingerprint || ''} ${x.createdByName || ''} ${x.photoName || ''}`.toLowerCase().includes(q));
      return list;
    };

    const drawGrid = () => {
      const list = getFiltered();
      const cntEl = mc.querySelector('#pq-list-cnt');
      if (cntEl) cntEl.textContent = list.length;
      const host = mc.querySelector('#pq-grid-host');
      if (!list.length) {
        host.innerHTML = `<div class="empty-state">${pqState.tab === 'pending' ? 'لا توجد أصناف بانتظار المراجعة والطباعة حالياً.' : 'لا توجد أصناف في هذا القسم حالياً.'}</div>`;
        return;
      }
      const sz = getThermalSize();
      host.innerHTML = `
        <div class="barcode-grid">
          ${list.map((it) => {
            const isPrinted = it.status === 'printed';
            const isRej = it.status === 'rejected';
            const fmtLabel = getBarcodeFormatLabel(it.barcode);
            const fname = getBarcodePhotoFilename(it.barcode, it.photo);
            const statusBadge = isPrinted
              ? '<span class="badge badge-success">✓ تمت الطباعة</span>'
              : (isRej ? '<span class="badge badge-red">يحتاج تصحيح</span>' : '<span class="badge badge-warning">بانتظار المراجعة</span>');
            return `
              <div class="barcode-card ${isPrinted ? 'is-printed' : ''}" style="${isRej ? 'border-color:var(--danger-border);background:#fef2f2;' : ''}">
                <div class="barcode-card-top">
                  ${it.photo ? `<img src="${esc(it.photo)}" class="barcode-thumb" data-zoom="${esc(it.photo)}" data-cap="${esc(fname)}" />` : `<div class="item-thumb-ph" style="width:58px;height:58px;flex-shrink:0">بدون</div>`}
                  <div style="min-width:0;flex:1">
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap">
                      <strong class="tabular" dir="ltr" style="font-size:15px;color:var(--brand-red-dark)">${esc(it.barcode)}</strong>
                      ${statusBadge}
                    </div>
                    ${it.name ? `<div style="font-weight:700;font-size:13px;margin-top:2px">${esc(it.name)}</div>` : ''}
                    ${it.price ? `<div style="font-weight:800;font-size:13.5px;color:var(--ink-900);margin-top:1px">السعر: <span class="tabular" dir="ltr">${esc(it.price)}</span></div>` : ''}
                    ${it.empFingerprint ? `<div style="font-size:11.5px;font-weight:700;color:#1e40af;background:#eff6ff;border:1px solid #bfdbfe;border-radius:7px;padding:2px 7px;margin-top:3px;display:inline-block">🪪 بصمة الموظف: <span class="tabular">${esc(it.empFingerprint)}</span></div>` : ''}
                    ${it.photo ? `<div class="muted tabular" dir="ltr" style="font-size:11px;margin-top:2px;text-align:right">📁 ${esc(fname)}${it.photoSavedToOnyxAt ? ' ✓ محفوظ بأونكس' : ''}</div>` : (it.photoClearedAt ? `<div class="muted" style="font-size:10.5px;margin-top:2px">تم حذف الصورة بعد الطباعة</div>` : '')}
                    <div class="muted" style="font-size:11px;margin-top:2px">${fmtLabel} · أُرسل بواسطة: ${esc(it.createdByName || '')}</div>
                    ${buildBarcodeStatsLineHTML(it)}
                  </div>
                </div>
                ${isRej && it.rejectNote ? `<div class="notice-box" style="margin:0;padding:8px 10px;border-color:var(--danger-border);background:#fee2e2;color:#991b1b;font-size:12px"><strong>السبب:</strong> ${esc(it.rejectNote)}</div>` : ''}

                <div class="tl-preview-wrap tl-card-preview">
                  ${buildThermalLabelHTML(it, { w: sz.w, h: sz.h, showDate: thermalPrefs.showDate, isPreview: true })}
                </div>

                <div class="barcode-copies-row">
                  <span style="font-size:12px;font-weight:700;color:var(--text-secondary)">عدد الملصقات:</span>
                  <div style="display:flex;align-items:center;gap:6px">
                    <button type="button" class="btn btn-outline btn-xs" data-pq-dec="${it.id}">-</button>
                    <strong class="tabular" style="min-width:24px;text-align:center">${fmtNum(it.copies || 1)}</strong>
                    <button type="button" class="btn btn-outline btn-xs" data-pq-inc="${it.id}">+</button>
                  </div>
                </div>

                <div style="display:flex;flex-wrap:wrap;gap:6px">
                  <button type="button" class="btn btn-primary btn-xs" style="flex:1;min-width:96px" data-pq-thermal="${it.id}">طباعة حرارية</button>
                  <button type="button" class="btn ${isPrinted ? 'btn-outline' : 'btn-success'} btn-xs" style="flex:1" data-pq-toggle="${it.id}">${isPrinted ? 'إرجاع' : '✓ تمت الطباعة'}</button>
                  <button type="button" class="btn btn-outline btn-xs" data-pq-copy="${esc(it.barcode)}" title="نسخ رقم الصنف للّصق في أونكس">📋 نسخ</button>
                  ${it.photo ? `<button type="button" class="btn btn-outline btn-xs" data-pq-dl-img="${it.id}" title="حفظ واستبدال الصورة باسم ${esc(fname)}">حفظ لأونكس</button><button type="button" class="btn btn-wa btn-xs" data-wa-kind="barcode" data-wa-id="${esc(it.id)}">📲 واتساب</button>` : ''}
                  <button type="button" class="btn btn-outline btn-xs" data-pq-edit="${it.id}">تعديل</button>
                  ${!isPrinted && !isRej ? `<button type="button" class="btn btn-danger-outline btn-xs" data-pq-reject="${it.id}">إرجاع للتصحيح</button>` : ''}
                  <button type="button" class="btn btn-danger-outline btn-xs" data-pq-del="${it.id}">حذف</button>
                </div>
              </div>`;
          }).join('')}
        </div>`;

      bindZoom(host);
      host.querySelectorAll('[data-pq-copy]').forEach((b) => {
        b.onclick = () => copyTextSafe(b.dataset.pqCopy, `تم نسخ الرقم ${b.dataset.pqCopy} ✓`);
      });
      host.querySelectorAll('[data-pq-dl-img]').forEach((b) => {
        b.onclick = async () => {
          const it = state.barcodeQueue.find((x) => x.id === b.dataset.pqDlImg);
          if (!it) return;
          if (supportsDirPicker) {
            const n = await saveBarcodePhotosToOnyxFolder([it]);
            if (n > 0) drawGrid();
          } else {
            await downloadBarcodePhoto(it);
            it.photoSavedToOnyxAt = new Date().toISOString();
            it.updatedAt = it.photoSavedToOnyxAt;
            await persistState();
            drawGrid();
          }
        };
      });
      host.querySelectorAll('[data-pq-inc]').forEach((b) => {
        b.onclick = async () => {
          const it = state.barcodeQueue.find((x) => x.id === b.dataset.pqInc); if (!it) return;
          it.copies = Math.min(100, (Number(it.copies) || 1) + 1);
          it.updatedAt = new Date().toISOString();
          await persistState(); drawGrid();
        };
      });
      host.querySelectorAll('[data-pq-dec]').forEach((b) => {
        b.onclick = async () => {
          const it = state.barcodeQueue.find((x) => x.id === b.dataset.pqDec); if (!it) return;
          it.copies = Math.max(1, (Number(it.copies) || 1) - 1);
          it.updatedAt = new Date().toISOString();
          await persistState(); drawGrid();
        };
      });
      host.querySelectorAll('[data-pq-thermal]').forEach((b) => {
        b.onclick = async () => {
          const it = state.barcodeQueue.find((x) => x.id === b.dataset.pqThermal);
          if (!it) return;
          printBarcodesThermal([it]);
          const now = new Date().toISOString();
          recordBarcodePrintStats(it, it.copies || 1, currentUser.name, now);
          queueOp(`طباعة حرارية باركود ${it.barcode} (${it.copies || 1} ملصق)`);
          await persistState();
          setTimeout(() => { if (activeView === 'print-queue') drawGrid(); }, 500);
        };
      });
      host.querySelectorAll('[data-pq-toggle]').forEach((b) => {
        b.onclick = async () => {
          const it = state.barcodeQueue.find((x) => x.id === b.dataset.pqToggle); if (!it) return;
          const now = new Date().toISOString();
          const markingPrinted = it.status !== 'printed';
          let clearedPhoto = false;
          if (markingPrinted) {
            let shouldClear = Boolean(barcodePrefs.autoDeletePhotoAfterPrint && it.photo);
            if (shouldClear && !it.photoSavedToOnyxAt) {
              shouldClear = confirm(`سيتم حذف صورة الصنف (${it.barcode}) من التطبيق بعد تأكيد الطباعة لتسريع المزامنة.\n\n• اضغط «موافق» لحذف الصورة والمتابعة.\n• اضغط «إلغاء» إذا أردت حفظها أولاً لأونكس.`);
              if (!shouldClear) return;
            }
            it.status = 'printed';
            it.rejectNote = '';
            recordBarcodePrintStats(it, it.copies || 1, currentUser.name, now);
            if (shouldClear) {
              it.photo = '';
              it.photoClearedAt = now;
              clearedPhoto = true;
            }
          } else {
            it.status = 'pending';
            it.rejectNote = '';
            it.updatedAt = now;
          }
          queueOp(`${it.status === 'printed' ? 'اعتماد وطباعة' : 'إرجاع'} باركود ${it.barcode}`);
          await persistState();
          renderTopNav();
          toast(
            markingPrinted
              ? `تم اعتماد ${it.barcode} (الطباعة رقم ${it.printCount})${clearedPhoto ? ' وحذف الصورة لتسريع المزامنة ✓' : ''}`
              : `أُعيد ${it.barcode} إلى «بانتظار المراجعة والطباعة»`,
            'success'
          );
          renderPrintQueue(mc);
        };
      });
      host.querySelectorAll('[data-pq-edit]').forEach((b) => {
        b.onclick = () => {
          const it = state.barcodeQueue.find((x) => x.id === b.dataset.pqEdit);
          if (it) openBarcodeEditModal(it, { resend: false, onSaved: () => renderPrintQueue(mc) });
        };
      });
      host.querySelectorAll('[data-pq-reject]').forEach((b) => {
        b.onclick = () => {
          const it = state.barcodeQueue.find((x) => x.id === b.dataset.pqReject);
          if (it) openBarcodeRejectModal(it, () => renderPrintQueue(mc));
        };
      });
      host.querySelectorAll('[data-pq-del]').forEach((b) => {
        b.onclick = async () => {
          const id = b.dataset.pqDel;
          state.barcodeQueue = state.barcodeQueue.filter((x) => x.id !== id);
          if (!state.deletedBarcodeIds.includes(id)) state.deletedBarcodeIds.push(id);
          queueOp('حذف باركود من شاشة الطباعة');
          await persistState();
          renderTopNav();
          toast('تم حذف الباركود', 'warning');
          renderPrintQueue(mc);
        };
      });
    };

    mc.querySelector('#pq-home-btn').onclick = () => go(getDefaultLandingView());
    mc.querySelector('#pq-thermal-size').onchange = (e) => {
      thermalPrefs.sizeKey = e.target.value;
      try { localStorage.setItem('forsah_thermal_size', thermalPrefs.sizeKey); } catch {}
      drawGrid();
    };
    mc.querySelector('#pq-thermal-dt').onchange = (e) => {
      thermalPrefs.showDate = Boolean(e.target.checked);
      try { localStorage.setItem('forsah_thermal_show_dt', thermalPrefs.showDate ? '1' : '0'); } catch {}
      drawGrid();
    };
    const autoDelChk = mc.querySelector('#pq-auto-del-photo');
    if (autoDelChk) autoDelChk.onchange = (e) => {
      barcodePrefs.autoDeletePhotoAfterPrint = Boolean(e.target.checked);
      try { localStorage.setItem(AUTO_DEL_BC_KEY, barcodePrefs.autoDeletePhotoAfterPrint ? '1' : '0'); } catch {}
    };
    const pickOnyxBtn = mc.querySelector('#pq-pick-onyx-dir');
    if (pickOnyxBtn) pickOnyxBtn.onclick = async () => {
      const h = await getOnyxDirHandle(true);
      if (h) { toast(`تم اختيار مجلد أونكس: «${h.name}» — أي حفظ سيستبدل الصور القديمة حسب رقم الباركود ✓`, 'success'); renderPrintQueue(mc); }
    };
    mc.querySelectorAll('[data-pq-tab]').forEach((b) => {
      b.onclick = () => { pqState.tab = b.dataset.pqTab; renderPrintQueue(mc); };
    });
    mc.querySelector('#pq-search').oninput = (e) => { pqState.q = e.target.value; drawGrid(); };
    mc.querySelector('#pq-thermal-all-btn').onclick = async () => {
      const list = getFiltered();
      if (!list.length) return toast('لا توجد باركودات للطباعة', 'warning');
      printBarcodesThermal(list);
      const now = new Date().toISOString();
      list.forEach((it) => recordBarcodePrintStats(it, it.copies || 1, currentUser.name, now));
      queueOp(`طباعة حرارية جماعية (${list.length} صنف)`);
      await persistState();
      setTimeout(() => { if (activeView === 'print-queue') drawGrid(); }, 500);
    };
    mc.querySelector('#pq-export-onyx-xlsx').onclick = () => {
      exportOnyxBarcodeExcel(getFiltered());
    };
    mc.querySelector('#pq-copy-all-codes').onclick = () => {
      const codes = [...new Set(getFiltered().map((x) => String(normDigits(x.barcode || '')).trim()).filter(Boolean))];
      if (!codes.length) return toast('لا توجد أرقام أصناف للنسخ', 'warning');
      copyTextSafe(codes.join('\n'), `تم نسخ ${fmtNum(codes.length)} رقم صنف ✓`);
    };
    mc.querySelector('#pq-save-onyx-btn').onclick = async () => {
      const saved = await saveBarcodePhotosToOnyxFolder(getFiltered());
      if (saved > 0) renderPrintQueue(mc);
    };
    mc.querySelector('#pq-dl-all-imgs-btn').onclick = () => {
      downloadAllBarcodePhotosZip(getFiltered());
    };
    mc.querySelector('#pq-print-all-btn').onclick = () => {
      const list = getFiltered();
      if (!list.length) return toast('لا توجد باركودات للطباعة', 'warning');
      printBarcodesPDF(list);
    };
    const cleanPrintedBtn = mc.querySelector('#pq-clean-printed-btn');
    if (cleanPrintedBtn) cleanPrintedBtn.onclick = async () => {
      const withPhotos = state.barcodeQueue.filter((x) => x.status === 'printed' && x.photo);
      if (!withPhotos.length) return toast('لا توجد صور باركودات مطبوعة للحذف', 'success');
      if (!confirm(`هل تأكدت من حفظ صور الباركودات في أونكس؟\n\nسيتم حذف صور (${withPhotos.length}) باركود مطبوع من التطبيق لتسريع المزامنة فوراً — مع الاحتفاظ بأرقام الباركود وعدد الطباعات والتوقيت!`)) return;
      const now = new Date().toISOString();
      withPhotos.forEach((x) => {
        x.photo = '';
        x.photoClearedAt = now;
        x.updatedAt = now;
      });
      queueOp(`تنظيف صور ${withPhotos.length} باركود مطبوع لتسريع المزامنة`);
      await persistState();
      toast(`تم حذف صور ${fmtNum(withPhotos.length)} باركود مطبوع — المزامنة الآن أسرع بكثير! 🚀`, 'success');
      renderPrintQueue(mc);
    };
    const markAllBtn = mc.querySelector('#pq-mark-all-btn');
    if (markAllBtn) markAllBtn.onclick = async () => {
      const pendingList = state.barcodeQueue.filter((x) => x.status !== 'printed' && x.status !== 'rejected');
      if (!pendingList.length) return;
      const unsavedPhotos = pendingList.filter((x) => x.photo && !x.photoSavedToOnyxAt).length;
      const clearPhotos = Boolean(barcodePrefs.autoDeletePhotoAfterPrint);
      if (clearPhotos && unsavedPhotos > 0) {
        if (!confirm(`يوجد (${unsavedPhotos}) صور لم تُحفظ لمجلد أونكس بعد.\n\nهل تريد تحديد الكل كمطبوع وحذف الصور لتسريع المزامنة؟`)) return;
      }
      const now = new Date().toISOString();
      let cleared = 0;
      pendingList.forEach((x) => {
        x.status = 'printed';
        recordBarcodePrintStats(x, x.copies || 1, currentUser.name, now);
        if (clearPhotos && x.photo) {
          x.photo = '';
          x.photoClearedAt = now;
          cleared += 1;
        }
      });
      queueOp(`اعتماد وتحديد جميع الباركودات كمطبوعة (${pendingList.length})`);
      await persistState();
      renderTopNav();
      toast(`تم اعتماد ${fmtNum(pendingList.length)} باركود${cleared ? ` وحذف ${fmtNum(cleared)} صورة لتسريع المزامنة ✓` : ''}`, 'success');
      renderPrintQueue(mc);
    };
    bindZoom(mc);
    drawGrid();
  }

  /* ---------- شاشة: طباعة أوراق العرض (A4 / نصف A4) بنفس تصميم مركز فرصة ---------- */
  let offerSvgSeq = 0;
  const BUILTIN_OFFER_TEMPLATES = [
    { id: 'classic-red', name: 'فرصة أحمر وذهبي', badge: 'أساسي' },
    { id: 'before-after-x', name: 'قبل وبعد (علامة X)', badge: 'جديد' },
    { id: 'mega-burst', name: 'عرض ناري برتقالي', badge: 'مميز' },
    { id: 'royal-dark', name: 'فاخر أسود وذهبي', badge: 'مميز' },
    { id: 'fresh-green', name: 'سعر خاص أخضر', badge: 'توفير حبر' },
  ];

  function getSelectedOfferTemplate() {
    const built = BUILTIN_OFFER_TEMPLATES.find((t) => t.id === offerDraft.templateId);
    if (built) return { type: 'builtin', ...built };
    const custom = (state.offerTemplates || []).find((t) => t.id === offerDraft.templateId);
    if (custom) return { type: 'custom', ...custom };
    offerDraft.templateId = 'classic-red';
    return { type: 'builtin', ...BUILTIN_OFFER_TEMPLATES[0] };
  }

  function loadCustomOverlayIntoDraft(tpl) {
    if (!tpl || tpl.type !== 'custom') return;
    offerDraft.customY = Number.isFinite(Number(tpl.priceY)) ? Number(tpl.priceY) : 78;
    offerDraft.customSize = Number.isFinite(Number(tpl.priceSize)) ? Number(tpl.priceSize) : 60;
    offerDraft.customColor = tpl.priceColor || '#ffffff';
    offerDraft.customBg = tpl.priceBg || 'red';
    offerDraft.customWidth = Number.isFinite(Number(tpl.priceWidth)) ? Number(tpl.priceWidth) : 74;
  }

  function buildOfferSheetSVG(opts = {}) {
    const {
      templateId = offerDraft.templateId || 'classic-red',
      price = '1900',
      oldPrice = offerDraft.oldPrice || '',
      oldPriceLabel = offerDraft.oldPriceLabel || 'السعر السابق',
      headline = 'تخفيضات',
      sublabel = 'فقط بـ',
      itemNote = '',
      customY = offerDraft.customY,
      customSize = offerDraft.customSize,
      customColor = offerDraft.customColor,
      customBg = offerDraft.customBg,
      customWidth = offerDraft.customWidth,
    } = opts;

    const uidG = `ofs${++offerSvgSeq}`;
    const cleanPrice = String(normDigits(price || '')).trim() || '0';
    const cleanOldPrice = String(normDigits(oldPrice || '')).trim();
    const oldLbl = String(oldPriceLabel || 'السعر السابق').trim();
    const hl = String(headline || 'تخفيضات').trim();
    const sl = String(sublabel || 'فقط بـ').trim();
    const note = String(itemNote || '').trim();
    const plen = cleanPrice.length;
    const priceSize = plen <= 2 ? 78 : (plen === 3 ? 66 : (plen === 4 ? 54 : (plen === 5 ? 44 : (plen === 6 ? 37 : 30))));
    // Conservative font sizes so Arabic headlines stay cleanly INSIDE the ribbon frame on every phone/printer
    const hlSize = hl.length <= 7 ? 29 : (hl.length <= 10 ? 24 : (hl.length <= 14 ? 19.5 : 16));
    const slSize = sl.length <= 7 ? 27 : (sl.length <= 11 ? 22 : (sl.length <= 15 ? 18 : 15));
    const noteSize = note.length <= 22 ? 12 : (note.length <= 34 ? 9.8 : 8.2);

    // Custom uploaded image template
    const customTpl = (state.offerTemplates || []).find((t) => t.id === templateId);
    if (customTpl && customTpl.dataUrl) {
      const yPct = Math.min(89, Math.max(12, Number(customY) || 78));
      const cy = (yPct / 100) * 297;
      const boxW = Math.min(198, Math.max(76, (Math.min(96, Math.max(38, Number(customWidth) || 74)) / 100) * 210));
      const baseSz = Math.min(92, Math.max(24, Number(customSize) || 60));
      const effSz = plen <= 4 ? baseSz : Math.max(22, Math.round(baseSz * (4 / plen) * 1.12));
      const boxH = effSz * 1.28 + (note ? 16 : 8);
      const bx = (210 - boxW) / 2;
      const by = Math.max(4, Math.min(293 - boxH, cy - boxH / 2));
      const textY = by + (note ? boxH * 0.78 : boxH * 0.72);
      const bgMap = {
        none: { fill: 'none', stroke: 'none' },
        red: { fill: '#dc050f', stroke: '#fde047' },
        white: { fill: '#ffffff', stroke: '#dc050f' },
        gold: { fill: '#facc15', stroke: '#92400e' },
        dark: { fill: '#111827', stroke: '#facc15' },
      };
      const bgStyle = bgMap[customBg] || bgMap.red;
      const fg = customColor || '#ffffff';
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 210 297" class="offer-poster-svg" preserveAspectRatio="xMidYMid meet">
        <rect width="210" height="297" fill="#ffffff"/>
        <image href="${esc(customTpl.dataUrl)}" x="0" y="0" width="210" height="297" preserveAspectRatio="xMidYMid slice"/>
        ${bgStyle.fill !== 'none' ? `<rect x="${bx}" y="${by}" width="${boxW}" height="${boxH}" rx="10" fill="${bgStyle.fill}" stroke="${bgStyle.stroke}" stroke-width="2.2"/>` : ''}
        ${note ? `<text x="105" y="${by + 14}" text-anchor="middle" direction="rtl" font-family="'Cairo','Segoe UI',Tahoma,Arial,sans-serif" font-size="${noteSize}" font-weight="800" fill="${fg}">${esc(note)}</text>` : ''}
        <text x="105" y="${textY}" text-anchor="middle" direction="ltr" font-family="'Cairo','Arial Black',Impact,Arial,sans-serif" font-size="${effSz}" font-weight="900" fill="${fg}" letter-spacing="0.5">${esc(cleanPrice)}</text>
      </svg>`;
    }

    // Template 2: Mega Orange-Red Burst
    if (templateId === 'mega-burst') {
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 210 297" class="offer-poster-svg" preserveAspectRatio="xMidYMid meet">
        <defs>
          <linearGradient id="${uidG}-obg" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#ff7a00"/>
            <stop offset="55%" stop-color="#ef4444"/>
            <stop offset="100%" stop-color="#b91c1c"/>
          </linearGradient>
          <linearGradient id="${uidG}-ogold" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#fef08a"/>
            <stop offset="100%" stop-color="#f59e0b"/>
          </linearGradient>
          <filter id="${uidG}-osh" x="-12%" y="-12%" width="124%" height="124%">
            <feDropShadow dx="0" dy="3" stdDeviation="2.5" flood-color="#450a0a" flood-opacity="0.35"/>
          </filter>
        </defs>
        <rect width="210" height="297" fill="url(#${uidG}-obg)"/>
        <!-- Decorative angled white header band -->
        <rect x="0" y="0" width="210" height="68" fill="#ffffff"/>
        <polygon points="0,62 210,50 210,70 0,76" fill="#fef08a"/>
        <image href="assets/logo.png" x="52" y="5" width="106" height="52" preserveAspectRatio="xMidYMid meet"/>
        <!-- Subtle burst rays -->
        <g fill="#ffffff" opacity="0.11">
          <polygon points="105,195 0,90 40,76"/>
          <polygon points="105,195 85,72 125,72"/>
          <polygon points="105,195 170,76 210,90"/>
          <polygon points="105,195 210,160 210,205"/>
          <polygon points="105,195 210,255 180,297"/>
          <polygon points="105,195 30,297 0,255"/>
          <polygon points="105,195 0,205 0,160"/>
        </g>
        <!-- Headline pill -->
        <g filter="url(#${uidG}-osh)">
          <rect x="20" y="88" width="170" height="44" rx="22" fill="#ffffff" stroke="url(#${uidG}-ogold)" stroke-width="2.6"/>
          <text x="105" y="119" text-anchor="middle" direction="rtl" font-family="'Cairo','Segoe UI',Tahoma,Arial,sans-serif" font-size="${hlSize}" font-weight="900" fill="#dc050f">${esc(hl)}</text>
        </g>
        <!-- Sublabel -->
        <text x="105" y="158" text-anchor="middle" direction="rtl" font-family="'Cairo','Segoe UI',Tahoma,Arial,sans-serif" font-size="${slSize}" font-weight="900" fill="#fef08a">${esc(sl)}</text>
        <!-- Giant white circle price badge -->
        <g filter="url(#${uidG}-osh)">
          <circle cx="105" cy="218" r="64" fill="#ffffff" stroke="url(#${uidG}-ogold)" stroke-width="5"/>
          <circle cx="105" cy="218" r="56.5" fill="none" stroke="#ef4444" stroke-width="1.6" stroke-dasharray="4 3"/>
        </g>
        ${note ? `<text x="105" y="186" text-anchor="middle" direction="rtl" font-family="'Cairo','Segoe UI',Tahoma,Arial,sans-serif" font-size="${Math.min(10, noteSize)}" font-weight="800" fill="#b91c1c">${esc(note)}</text>` : ''}
        <text x="105" y="${note ? 236 : 234}" text-anchor="middle" direction="ltr" font-family="'Cairo','Arial Black',Impact,Arial,sans-serif" font-size="${Math.min(priceSize, plen <= 3 ? 62 : (plen === 4 ? 48 : 38))}" font-weight="900" fill="#dc050f">${esc(cleanPrice)}</text>
        <!-- Bottom border stripe -->
        <rect x="0" y="287" width="210" height="10" fill="url(#${uidG}-ogold)"/>
      </svg>`;
    }

    // Template 3: Royal Black & Gold Luxury
    if (templateId === 'royal-dark') {
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 210 297" class="offer-poster-svg" preserveAspectRatio="xMidYMid meet">
        <defs>
          <linearGradient id="${uidG}-dbg" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#1f2937"/>
            <stop offset="50%" stop-color="#0f172a"/>
            <stop offset="100%" stop-color="#030712"/>
          </linearGradient>
          <linearGradient id="${uidG}-dgold" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#fef08a"/>
            <stop offset="50%" stop-color="#f59e0b"/>
            <stop offset="100%" stop-color="#fde047"/>
          </linearGradient>
        </defs>
        <rect width="210" height="297" fill="url(#${uidG}-dbg)"/>
        <rect x="8" y="8" width="194" height="281" rx="10" fill="none" stroke="url(#${uidG}-dgold)" stroke-width="2.4"/>
        <rect x="13" y="13" width="184" height="271" rx="7" fill="none" stroke="#fde047" stroke-opacity="0.45" stroke-width="0.9"/>
        <!-- White logo crest -->
        <rect x="38" y="24" width="134" height="58" rx="12" fill="#ffffff" stroke="url(#${uidG}-dgold)" stroke-width="1.8"/>
        <image href="assets/logo.png" x="52" y="28" width="106" height="50" preserveAspectRatio="xMidYMid meet"/>
        <!-- Divider -->
        <line x1="28" y1="100" x2="182" y2="100" stroke="url(#${uidG}-dgold)" stroke-width="1.2"/>
        <text x="105" y="135" text-anchor="middle" direction="rtl" font-family="'Cairo','Segoe UI',Tahoma,Arial,sans-serif" font-size="${hlSize}" font-weight="900" fill="url(#${uidG}-dgold)">${esc(hl)}</text>
        <text x="105" y="170" text-anchor="middle" direction="rtl" font-family="'Cairo','Segoe UI',Tahoma,Arial,sans-serif" font-size="${slSize}" font-weight="800" fill="#ffffff">${esc(sl)}</text>
        <!-- Gold price frame -->
        <rect x="22" y="190" width="166" height="78" rx="14" fill="#1e293b" stroke="url(#${uidG}-dgold)" stroke-width="2.8"/>
        ${note ? `<text x="105" y="209" text-anchor="middle" direction="rtl" font-family="'Cairo','Segoe UI',Tahoma,Arial,sans-serif" font-size="${noteSize}" font-weight="700" fill="#e2e8f0">${esc(note)}</text>` : ''}
        <text x="105" y="${note ? 252 : 247}" text-anchor="middle" direction="ltr" font-family="'Cairo','Arial Black',Impact,Arial,sans-serif" font-size="${Math.min(priceSize, plen <= 3 ? 66 : (plen === 4 ? 54 : 42))}" font-weight="900" fill="url(#${uidG}-dgold)">${esc(cleanPrice)}</text>
        <line x1="48" y1="278" x2="162" y2="278" stroke="url(#${uidG}-dgold)" stroke-width="1"/>
      </svg>`;
    }

    // Template 4: Fresh Green & White (Ink-saving crisp retail sign)
    if (templateId === 'fresh-green') {
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 210 297" class="offer-poster-svg" preserveAspectRatio="xMidYMid meet">
        <defs>
          <linearGradient id="${uidG}-grn" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#10b981"/>
            <stop offset="100%" stop-color="#047857"/>
          </linearGradient>
        </defs>
        <rect width="210" height="297" fill="#ffffff"/>
        <rect x="8" y="8" width="194" height="281" rx="14" fill="none" stroke="url(#${uidG}-grn)" stroke-width="4.5"/>
        <image href="assets/logo.png" x="50" y="16" width="110" height="54" preserveAspectRatio="xMidYMid meet"/>
        <!-- Emerald header ribbon -->
        <rect x="20" y="80" width="170" height="48" rx="12" fill="url(#${uidG}-grn)"/>
        <text x="105" y="114" text-anchor="middle" direction="rtl" font-family="'Cairo','Segoe UI',Tahoma,Arial,sans-serif" font-size="${hlSize}" font-weight="900" fill="#ffffff">${esc(hl)}</text>
        <text x="105" y="158" text-anchor="middle" direction="rtl" font-family="'Cairo','Segoe UI',Tahoma,Arial,sans-serif" font-size="${slSize}" font-weight="800" fill="#065f46">${esc(sl)}</text>
        ${note ? `<text x="105" y="182" text-anchor="middle" direction="rtl" font-family="'Cairo','Segoe UI',Tahoma,Arial,sans-serif" font-size="${noteSize}" font-weight="800" fill="#374151">${esc(note)}</text>` : ''}
        <!-- Red bold price tag -->
        <rect x="22" y="194" width="166" height="80" rx="16" fill="#dc050f"/>
        <rect x="26" y="198" width="158" height="72" rx="13" fill="none" stroke="#fde047" stroke-width="1.6" stroke-dasharray="5 3"/>
        <text x="105" y="253" text-anchor="middle" direction="ltr" font-family="'Cairo','Arial Black',Impact,Arial,sans-serif" font-size="${Math.min(priceSize, plen <= 3 ? 70 : (plen === 4 ? 56 : 44))}" font-weight="900" fill="#ffffff">${esc(cleanPrice)}</text>
      </svg>`;
    }

    // Template 5: Before / After with bold red X on previous price (Folsah Red & Gold signature look)
    if (templateId === 'before-after-x') {
      const oldShow = cleanOldPrice || '2500';
      const olen = oldShow.length;
      const oldFontSz = olen <= 3 ? 35 : (olen === 4 ? 32 : (olen === 5 ? 27 : 22));
      const xHalfW = Math.min(54, Math.max(22, olen * (oldFontSz * 0.36)));
      const xHalfH = 11;
      const xCy = 156.5;
      const oldNum = Number(cleanOldPrice.replace(/,/g, ''));
      const curNum = Number(cleanPrice.replace(/,/g, ''));
      const discPct = (oldNum > 0 && curNum > 0 && oldNum > curNum)
        ? Math.round(((oldNum - curNum) / oldNum) * 100)
        : 0;
      const baPriceSz = plen <= 2 ? 70 : (plen === 3 ? 60 : (plen === 4 ? 50 : (plen === 5 ? 41 : (plen === 6 ? 34 : 28))));
      const baHlSz = Math.min(hlSize, 24);
      const baSlSz = Math.min(slSize, 21);
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 210 297" class="offer-poster-svg" preserveAspectRatio="xMidYMid meet">
        <defs>
          <radialGradient id="${uidG}-xbg" cx="50%" cy="46%" r="64%">
            <stop offset="0%" stop-color="#ffffff"/>
            <stop offset="72%" stop-color="#ffffff"/>
            <stop offset="100%" stop-color="#f3f4f6"/>
          </radialGradient>
          <linearGradient id="${uidG}-xred" x1="15%" y1="0%" x2="85%" y2="100%">
            <stop offset="0%" stop-color="#ff2929"/>
            <stop offset="48%" stop-color="#e30613"/>
            <stop offset="100%" stop-color="#b80008"/>
          </linearGradient>
          <linearGradient id="${uidG}-xred-dark" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#d4000c"/>
            <stop offset="100%" stop-color="#8f0006"/>
          </linearGradient>
          <linearGradient id="${uidG}-xgold" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#fff3a1"/>
            <stop offset="45%" stop-color="#f59e0b"/>
            <stop offset="100%" stop-color="#fde047"/>
          </linearGradient>
          <filter id="${uidG}-xsh" x="-12%" y="-10%" width="124%" height="124%">
            <feDropShadow dx="0" dy="3.2" stdDeviation="2.6" flood-color="#5c0000" flood-opacity="0.34"/>
          </filter>
          <filter id="${uidG}-xtxtsh" x="-15%" y="-15%" width="130%" height="140%">
            <feDropShadow dx="1.5" dy="2.5" stdDeviation="0.8" flood-color="#520000" flood-opacity="0.9"/>
          </filter>
        </defs>

        <rect width="210" height="297" fill="url(#${uidG}-xbg)"/>
        <image href="assets/logo.png" x="50" y="5" width="110" height="54" preserveAspectRatio="xMidYMid meet"/>

        <!-- Sharp red burst shards left & right -->
        <g fill="#dc050f">
          <polygon points="32,89 10,63 16,60"/>
          <polygon points="37,81 24,61 30,60"/>
          <polygon points="18,112 3,95 6,90"/>
          <polygon points="15,137 2,131 4,125"/>
          <polygon points="15,228 4,244 9,248"/>
          <polygon points="178,84 196,60 201,64"/>
          <polygon points="184,102 205,86 208,92"/>
          <polygon points="188,127 207,121 208,127"/>
          <polygon points="188,231 205,252 200,256"/>
        </g>

        <!-- Stacked background tilted tabs -->
        <g filter="url(#${uidG}-xsh)">
          <polygon points="41,76 156,57 161,88 46,108" fill="url(#${uidG}-xred-dark)" stroke="url(#${uidG}-xgold)" stroke-width="1.3"/>
          <polygon points="43,273 166,262 169,291 45,297" fill="url(#${uidG}-xred-dark)" stroke="url(#${uidG}-xgold)" stroke-width="1.3"/>
        </g>

        <!-- Main jagged stacked red offer ribbon -->
        <g filter="url(#${uidG}-xsh)">
          <polygon points="18,93 196,70 183,193 194,192 182,276 16,287 22,216 9,218"
                   fill="url(#${uidG}-xred)" stroke="#ffffff" stroke-width="1.8" stroke-linejoin="round"/>
          <polygon points="20.5,95.5 193,73.2 180.4,195.2 191.2,194.2 179.5,273.8 18.8,284.4 24.6,213.4 11.8,215.2"
                   fill="none" stroke="url(#${uidG}-xgold)" stroke-width="2.1" stroke-linejoin="round"/>
          <polygon points="24,98.5 189.5,77 177.2,198 187.5,197 176.4,270.8 22.2,281 27.6,210 15.6,211.8"
                   fill="none" stroke="#fff3a1" stroke-opacity="0.7" stroke-width="0.8" stroke-linejoin="round"/>
        </g>

        <!-- Headline -->
        <text x="106" y="114" text-anchor="middle" direction="rtl"
              font-family="'Cairo','Segoe UI',Tahoma,Arial,sans-serif"
              font-size="${baHlSz}" font-weight="900" fill="#ffffff"
              filter="url(#${uidG}-xtxtsh)">${esc(hl)}</text>

        <!-- Previous Price White Card + Sleek Readable Red X Mark -->
        <g filter="url(#${uidG}-xsh)">
          <rect x="38" y="121" width="134" height="53" rx="10" fill="#ffffff" stroke="url(#${uidG}-xgold)" stroke-width="2.2"/>
          <text x="105" y="136" text-anchor="middle" direction="rtl"
                font-family="'Cairo','Segoe UI',Tahoma,Arial,sans-serif"
                font-size="11" font-weight="800" fill="#4b5563">${esc(oldLbl)}</text>
          <text x="105" y="167" text-anchor="middle" direction="ltr"
                font-family="'Cairo','Arial Black',Impact,Arial,sans-serif"
                font-size="${oldFontSz}" font-weight="900" fill="#111827">${esc(oldShow)}</text>
          <!-- Sleek semi-transparent red X so digits remain crisp and unmistakable -->
          <g stroke-linecap="round" stroke="#dc050f" stroke-opacity="0.86" stroke-width="2.3">
            <line x1="${105 - xHalfW}" y1="${xCy - xHalfH}" x2="${105 + xHalfW}" y2="${xCy + xHalfH}"/>
            <line x1="${105 + xHalfW}" y1="${xCy - xHalfH}" x2="${105 - xHalfW}" y2="${xCy + xHalfH}"/>
          </g>
        </g>

        <!-- Auto Discount Badge (when old price > current price) -->
        ${discPct > 0 ? `
        <g filter="url(#${uidG}-xsh)">
          <rect x="66" y="179" width="78" height="17" rx="8.5" fill="url(#${uidG}-xgold)" stroke="#7c2d12" stroke-width="0.9"/>
          <text x="105" y="191.5" text-anchor="middle" direction="rtl"
                font-family="'Cairo','Segoe UI',Tahoma,Arial,sans-serif"
                font-size="11" font-weight="900" fill="#991b1b">خصم ${discPct}%</text>
        </g>` : ''}

        <!-- Sublabel -->
        <text x="103" y="${note ? (discPct > 0 ? 212 : 204) : (discPct > 0 ? 218 : 209)}" text-anchor="middle" direction="rtl"
              font-family="'Cairo','Segoe UI',Tahoma,Arial,sans-serif"
              font-size="${baSlSz}" font-weight="800" fill="#fff7b2"
              filter="url(#${uidG}-xtxtsh)">${esc(sl)}</text>

        ${note ? `
        <text x="103" y="227" text-anchor="middle" direction="rtl"
              font-family="'Cairo','Segoe UI',Tahoma,Arial,sans-serif"
              font-size="${Math.min(noteSize, 10)}" font-weight="800" fill="#ffffff"
              filter="url(#${uidG}-xtxtsh)">${esc(note)}</text>` : ''}

        <!-- MEGA Current Price -->
        <text x="102" y="${note ? 267 : 264}" text-anchor="middle" direction="ltr"
              font-family="'Cairo','Arial Black',Impact,Arial,sans-serif"
              font-size="${baPriceSz}" font-weight="900" fill="#ffffff" letter-spacing="0.8"
              filter="url(#${uidG}-xtxtsh)">${esc(cleanPrice)}</text>
      </svg>`;
    }

    // Template 1 (Default): Classic Red & Gold Folsah Ribbon — FIXED margins so Arabic text NEVER overflows!
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 210 297" class="offer-poster-svg" preserveAspectRatio="xMidYMid meet">
      <defs>
        <radialGradient id="${uidG}-bg" cx="50%" cy="46%" r="64%">
          <stop offset="0%" stop-color="#ffffff"/>
          <stop offset="72%" stop-color="#ffffff"/>
          <stop offset="100%" stop-color="#f3f4f6"/>
        </radialGradient>
        <linearGradient id="${uidG}-red" x1="15%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stop-color="#ff2929"/>
          <stop offset="48%" stop-color="#e30613"/>
          <stop offset="100%" stop-color="#b80008"/>
        </linearGradient>
        <linearGradient id="${uidG}-red-dark" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#d4000c"/>
          <stop offset="100%" stop-color="#8f0006"/>
        </linearGradient>
        <linearGradient id="${uidG}-gold" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#fff3a1"/>
          <stop offset="45%" stop-color="#f59e0b"/>
          <stop offset="100%" stop-color="#fde047"/>
        </linearGradient>
        <filter id="${uidG}-sh" x="-12%" y="-10%" width="124%" height="124%">
          <feDropShadow dx="0" dy="3.2" stdDeviation="2.6" flood-color="#5c0000" flood-opacity="0.34"/>
        </filter>
        <filter id="${uidG}-txtsh" x="-15%" y="-15%" width="130%" height="140%">
          <feDropShadow dx="1.5" dy="2.6" stdDeviation="0.8" flood-color="#520000" flood-opacity="0.9"/>
        </filter>
      </defs>

      <rect width="210" height="297" fill="url(#${uidG}-bg)"/>
      <image href="assets/logo.png" x="50" y="6" width="110" height="56" preserveAspectRatio="xMidYMid meet"/>

      <!-- Sharp red burst shards left -->
      <g fill="#dc050f">
        <polygon points="32,89 10,63 16,60"/>
        <polygon points="37,81 24,61 30,60"/>
        <polygon points="18,112 3,95 6,90"/>
        <polygon points="15,137 2,131 4,125"/>
        <polygon points="14,163 2,164 3,158"/>
        <polygon points="15,228 4,244 9,248"/>
      </g>
      <!-- Sharp red burst shards right -->
      <g fill="#dc050f">
        <polygon points="178,84 196,60 201,64"/>
        <polygon points="184,102 205,86 208,92"/>
        <polygon points="188,127 207,121 208,127"/>
        <polygon points="189,155 208,159 206,165"/>
        <polygon points="188,231 205,252 200,256"/>
      </g>

      <!-- Stacked background tilted tab (top) -->
      <g filter="url(#${uidG}-sh)">
        <polygon points="41,76 156,57 161,88 46,108" fill="url(#${uidG}-red-dark)" stroke="url(#${uidG}-gold)" stroke-width="1.3"/>
      </g>
      <!-- Stacked background tilted tab (bottom) -->
      <g filter="url(#${uidG}-sh)">
        <polygon points="43,273 166,262 169,291 45,297" fill="url(#${uidG}-red-dark)" stroke="url(#${uidG}-gold)" stroke-width="1.3"/>
      </g>

      <!-- Main jagged stacked red offer ribbon (widened safe interior x: 30..180) -->
      <g filter="url(#${uidG}-sh)">
        <polygon points="18,93 196,70 183,193 194,192 182,276 16,287 22,216 9,218"
                 fill="url(#${uidG}-red)" stroke="#ffffff" stroke-width="1.8" stroke-linejoin="round"/>
        <polygon points="20.5,95.5 193,73.2 180.4,195.2 191.2,194.2 179.5,273.8 18.8,284.4 24.6,213.4 11.8,215.2"
                 fill="none" stroke="url(#${uidG}-gold)" stroke-width="2.1" stroke-linejoin="round"/>
        <polygon points="24,98.5 189.5,77 177.2,198 187.5,197 176.4,270.8 22.2,281 27.6,210 15.6,211.8"
                 fill="none" stroke="#fff3a1" stroke-opacity="0.7" stroke-width="0.8" stroke-linejoin="round"/>
      </g>

      <!-- Corner golden sparkles placed cleanly away from text -->
      <g fill="#fff8c5">
        <circle cx="176" cy="96" r="2.2" opacity="0.9"/>
        <circle cx="176" cy="96" r="5" opacity="0.22"/>
        <circle cx="34" cy="212" r="1.9" opacity="0.85"/>
        <circle cx="34" cy="212" r="4.5" opacity="0.2"/>
        <circle cx="168" cy="264" r="1.8" opacity="0.85"/>
      </g>

      <!-- Headline: تخفيضات (safely inside ribbon borders!) -->
      <text x="106" y="131" text-anchor="middle" direction="rtl"
            font-family="'Cairo','Segoe UI',Tahoma,Arial,sans-serif"
            font-size="${hlSize}" font-weight="900" fill="#ffffff"
            filter="url(#${uidG}-txtsh)">${esc(hl)}</text>

      <!-- Sublabel: فقط بـ -->
      <text x="103" y="176" text-anchor="middle" direction="rtl"
            font-family="'Cairo','Segoe UI',Tahoma,Arial,sans-serif"
            font-size="${slSize}" font-weight="800" fill="#ffffff"
            filter="url(#${uidG}-txtsh)">${esc(sl)}</text>

      ${note ? `
      <text x="103" y="203" text-anchor="middle" direction="rtl"
            font-family="'Cairo','Segoe UI',Tahoma,Arial,sans-serif"
            font-size="${noteSize}" font-weight="800" fill="#fff7b2"
            filter="url(#${uidG}-txtsh)">${esc(note)}</text>` : ''}

      <!-- MEGA dynamic price -->
      <text x="102" y="${note ? 259 : 254}" text-anchor="middle" direction="ltr"
            font-family="'Cairo','Arial Black',Impact,Arial,sans-serif"
            font-size="${priceSize}" font-weight="900" fill="#ffffff" letter-spacing="0.8"
            filter="url(#${uidG}-txtsh)">${esc(cleanPrice)}</text>
    </svg>`;
  }

  function printOfferSheets(opts) {
    const {
      templateId = offerDraft.templateId,
      price = '1900',
      oldPrice = offerDraft.oldPrice || '',
      oldPriceLabel = offerDraft.oldPriceLabel || 'السعر السابق',
      price2 = '',
      headline = 'تخفيضات',
      sublabel = 'فقط بـ',
      itemNote = '',
      size = 'a4',
      copies = 1,
      customY = offerDraft.customY,
      customSize = offerDraft.customSize,
      customColor = offerDraft.customColor,
      customBg = offerDraft.customBg,
      customWidth = offerDraft.customWidth,
    } = opts || {};
    const count = Math.min(20, Math.max(1, Math.floor(Number(normDigits(copies)) || 1)));
    const p1 = String(normDigits(price || '')).trim();
    const p2 = String(normDigits(price2 || '')).trim() || p1;
    if (!p1) return toast('أدخل السعر أولاً قبل الطباعة', 'warning');

    const shared = { templateId, oldPrice, oldPriceLabel, headline, sublabel, itemNote, customY, customSize, customColor, customBg, customWidth };
    const pages = [];
    for (let i = 0; i < count; i++) {
      if (size === '2up') {
        pages.push(`
          <div class="offer-print-page offer-print-2up-v">
            <div class="offer-half-slot has-cut"><div class="offer-half-rot">${buildOfferSheetSVG({ ...shared, price: p1 })}</div></div>
            <div class="offer-half-slot"><div class="offer-half-rot">${buildOfferSheetSVG({ ...shared, price: p2 })}</div></div>
          </div>`);
      } else if (size === 'a5') {
        pages.push(`
          <div class="offer-print-page offer-print-2up-v">
            <div class="offer-half-slot has-cut"><div class="offer-half-rot">${buildOfferSheetSVG({ ...shared, price: p1 })}</div></div>
            <div class="offer-half-slot offer-half-blank"></div>
          </div>`);
      } else if (size === 'a5-paper') {
        pages.push(`<div class="offer-print-page offer-print-a5">${buildOfferSheetSVG({ ...shared, price: p1 })}</div>`);
      } else {
        pages.push(`<div class="offer-print-page offer-print-a4">${buildOfferSheetSVG({ ...shared, price: p1 })}</div>`);
      }
    }

    const pageCss = size === 'a5-paper'
      ? '@media print { @page { size: A5 portrait; margin: 0 !important; } html, body { width: 148mm !important; height: 210mm !important; margin: 0 !important; padding: 0 !important; background: #fff !important; } }'
      : '@media print { @page { size: A4 portrait; margin: 0 !important; } html, body { width: 210mm !important; margin: 0 !important; padding: 0 !important; background: #fff !important; } }';

    const labelSize = size === '2up'
      ? 'نصف A4 (ورقتين)'
      : (size === 'a5' ? 'نصف A4 (النصف العلوي)' : (size === 'a5-paper' ? 'ورق A5 مقصوص' : 'A4'));
    printHTML(pages.join(''), `ورقة عرض ${p1} - ${labelSize}`, { offer: true, pageCss });
  }

  function renderOfferSheets(mc) {
    if (!hasPerm('offer_sheets')) { mc.innerHTML = `<div class="empty-state">ليس لديك صلاحية طباعة أوراق العرض.</div>`; return; }
    if (!Array.isArray(state.offerTemplates)) state.offerTemplates = [];
    if (!Array.isArray(state.deletedOfferTemplateIds)) state.deletedOfferTemplateIds = [];

    const selectedTpl = getSelectedOfferTemplate();
    const isCustom = selectedTpl.type === 'custom';
    const allTemplates = [
      ...BUILTIN_OFFER_TEMPLATES.map((t) => ({ type: 'builtin', ...t })),
      ...state.offerTemplates.map((t) => ({ type: 'custom', ...t })),
    ];

    mc.innerHTML = `
      <div class="panel">
        <div class="panel-header">
          <h3 class="panel-title">طباعة أوراق العرض (A4 / نصف A4)</h3>
          <div style="display:flex;flex-wrap:wrap;gap:8px">
            <label class="btn btn-success btn-sm" style="cursor:pointer">
              + رفع نموذج جديد (صورة)
              <input type="file" accept="image/*" id="of-upload-tpl" style="display:none" />
            </label>
            <button type="button" class="btn btn-outline btn-sm" id="of-home-btn">← الرئيسية</button>
          </div>
        </div>
        <div class="panel-body">
          <!-- Template Gallery -->
          <div style="margin-bottom:16px">
            <div style="font-size:12.5px;font-weight:800;color:var(--ink-900);margin-bottom:8px">اختر نموذج ورقة العرض (جاهز أو مرفوع):</div>
            <div class="offer-tpl-grid">
              ${allTemplates.map((tpl) => {
                const active = tpl.id === selectedTpl.id;
                return `
                  <button type="button" class="offer-tpl-card ${active ? 'active' : ''}" data-of-tpl="${esc(tpl.id)}">
                    <span class="offer-tpl-thumb">
                      ${buildOfferSheetSVG({
                        templateId: tpl.id,
                        price: offerDraft.price || '1900',
                        oldPrice: offerDraft.oldPrice || '2500',
                        oldPriceLabel: offerDraft.oldPriceLabel || 'السعر السابق',
                        headline: offerDraft.headline,
                        sublabel: offerDraft.sublabel,
                        customY: tpl.type === 'custom' ? (tpl.priceY ?? 78) : 78,
                        customSize: tpl.type === 'custom' ? (tpl.priceSize ?? 60) : 60,
                        customColor: tpl.type === 'custom' ? (tpl.priceColor || '#ffffff') : '#ffffff',
                        customBg: tpl.type === 'custom' ? (tpl.priceBg || 'red') : 'red',
                        customWidth: tpl.type === 'custom' ? (tpl.priceWidth ?? 74) : 74,
                      })}
                    </span>
                    <span class="offer-tpl-name">${esc(tpl.name)}</span>
                    ${tpl.type === 'custom' ? '<span class="badge badge-orange" style="font-size:10px">مرفوع</span>' : (tpl.badge ? `<span class="badge badge-neutral" style="font-size:10px">${esc(tpl.badge)}</span>` : '')}
                  </button>`;
              }).join('')}
            </div>
          </div>

          <div class="offer-studio">
            <div class="offer-controls-card">
              ${selectedTpl.id === 'before-after-x' ? `
                <div class="form-grid-2">
                  <div class="input-group">
                    <label for="of-oldprice">السعر السابق (عليه علامة ✕) *</label>
                    <input id="of-oldprice" type="text" inputmode="decimal" class="form-control tabular" dir="ltr" style="font-size:20px;font-weight:800;text-align:center;color:#4b5563;height:52px" placeholder="2500" value="${esc(offerDraft.oldPrice || '')}" />
                  </div>
                  <div class="input-group">
                    <label for="of-oldlabel">عبارة السعر السابق</label>
                    <input id="of-oldlabel" class="form-control" style="height:52px" placeholder="السعر السابق" value="${esc(offerDraft.oldPriceLabel || 'السعر السابق')}" />
                  </div>
                </div>` : ''}
              <div class="input-group">
                <label for="of-price">${selectedTpl.id === 'before-after-x' ? 'السعر الحالي بعد التخفيض *' : 'السعر على الورقة * (يتغيّر مباشرة في المعاينة)'}</label>
                <input id="of-price" type="text" inputmode="decimal" class="form-control tabular" dir="ltr" style="font-size:24px;font-weight:900;text-align:center;color:var(--brand-red-dark);height:56px" placeholder="1900" value="${esc(offerDraft.price)}" />
              </div>

              <div class="offer-quick-prices" aria-label="أسعار سريعة">
                ${['500', '1000', '1500', '1900', '2000', '2500', '3000', '5000'].map((q) => `<button type="button" class="offer-quick-chip tabular" data-of-q="${q}">${q}</button>`).join('')}
              </div>

              ${isCustom ? `
                <div class="offer-custom-box">
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
                    <strong style="font-size:12.5px;color:var(--ink-900)">ضبط مكان السعر على النموذج المرفوع</strong>
                    <div style="display:flex;gap:4px">
                      <button type="button" class="btn btn-outline btn-xs" data-of-pos="24">أعلى</button>
                      <button type="button" class="btn btn-outline btn-xs" data-of-pos="52">وسط</button>
                      <button type="button" class="btn btn-outline btn-xs" data-of-pos="79">أسفل</button>
                    </div>
                  </div>
                  <div class="input-group">
                    <label style="font-size:11.5px">الموضع العمودي: <strong id="of-cy-val">${Math.round(offerDraft.customY)}%</strong></label>
                    <input type="range" id="of-cy" min="12" max="88" step="1" value="${Math.round(offerDraft.customY)}" />
                  </div>
                  <div class="form-grid-2">
                    <div class="input-group">
                      <label style="font-size:11.5px">حجم رقم السعر: <strong id="of-cs-val">${Math.round(offerDraft.customSize)}</strong></label>
                      <input type="range" id="of-cs" min="26" max="88" step="2" value="${Math.round(offerDraft.customSize)}" />
                    </div>
                    <div class="input-group">
                      <label style="font-size:11.5px">عرض الشريط: <strong id="of-cw-val">${Math.round(offerDraft.customWidth)}%</strong></label>
                      <input type="range" id="of-cw" min="38" max="94" step="2" value="${Math.round(offerDraft.customWidth)}" />
                    </div>
                  </div>
                  <div class="form-grid-2">
                    <div class="input-group">
                      <label style="font-size:11.5px">خلفية السعر (لتغطية السعر القديم)</label>
                      <select id="of-cbg" class="form-control" style="height:36px;padding:4px 8px;font-size:12.5px">
                        <option value="red" ${offerDraft.customBg === 'red' ? 'selected' : ''}>شريط أحمر بإطار ذهبي</option>
                        <option value="white" ${offerDraft.customBg === 'white' ? 'selected' : ''}>شريط أبيض بإطار أحمر</option>
                        <option value="gold" ${offerDraft.customBg === 'gold' ? 'selected' : ''}>شريط ذهبي</option>
                        <option value="dark" ${offerDraft.customBg === 'dark' ? 'selected' : ''}>شريط أسود فاخر</option>
                        <option value="none" ${offerDraft.customBg === 'none' ? 'selected' : ''}>بدون خلفية</option>
                      </select>
                    </div>
                    <div class="input-group">
                      <label style="font-size:11.5px">لون رقم السعر</label>
                      <select id="of-ccol" class="form-control" style="height:36px;padding:4px 8px;font-size:12.5px">
                        <option value="#ffffff" ${offerDraft.customColor === '#ffffff' ? 'selected' : ''}>أبيض</option>
                        <option value="#dc050f" ${offerDraft.customColor === '#dc050f' ? 'selected' : ''}>أحمر</option>
                        <option value="#111827" ${offerDraft.customColor === '#111827' ? 'selected' : ''}>أسود</option>
                        <option value="#fde047" ${offerDraft.customColor === '#fde047' ? 'selected' : ''}>ذهبي</option>
                      </select>
                    </div>
                  </div>
                  <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px">
                    <button type="button" class="btn btn-success btn-xs" style="flex:1" id="of-save-tpl-pos">حفظ الموضع لهذا النموذج</button>
                    <button type="button" class="btn btn-danger-outline btn-xs" id="of-del-tpl">حذف النموذج</button>
                  </div>
                </div>
              ` : `
                <div class="form-grid-2">
                  <div class="input-group">
                    <label for="of-headline">العنوان الرئيسي</label>
                    <input id="of-headline" class="form-control" value="${esc(offerDraft.headline)}" placeholder="تخفيضات" />
                  </div>
                  <div class="input-group">
                    <label for="of-sublabel">العبارة فوق السعر</label>
                    <input id="of-sublabel" class="form-control" value="${esc(offerDraft.sublabel)}" placeholder="فقط بـ" />
                  </div>
                </div>
              `}

              <div class="input-group">
                <label>مقاس الورقة للطباعة</label>
                <div class="offer-size-grid">
                  <button type="button" class="offer-size-btn ${offerDraft.size === 'a4' ? 'active' : ''}" data-of-size="a4">
                    <span>ورقة A4 كاملة</span>
                    <small>210 × 297 مم</small>
                  </button>
                  <button type="button" class="offer-size-btn ${offerDraft.size === '2up' ? 'active' : ''}" data-of-size="2up">
                    <span>نصف A4 (ورقتين بصفحة A4)</span>
                    <small>تُطبع تلقائياً بأعلى وأسفل A4 عمودي — خط قص بالوسط</small>
                  </button>
                  <button type="button" class="offer-size-btn ${offerDraft.size === 'a5' ? 'active' : ''}" data-of-size="a5">
                    <span>نصف A4 واحدة (بأعلى الورقة)</span>
                    <small>النصف العلوي فقط — والباقي فارغ لإعادة الاستخدام</small>
                  </button>
                  <button type="button" class="offer-size-btn ${offerDraft.size === 'a5-paper' ? 'active' : ''}" data-of-size="a5-paper">
                    <span>ورق A5 مقصوص مسبقاً</span>
                    <small>فقط لو وضعت ورق 148 × 210 مم في الطابعة</small>
                  </button>
                </div>
              </div>

              <div class="input-group ${offerDraft.size === '2up' ? '' : 'hidden'}" id="of-price2-wrap">
                <label for="of-price2">السعر الثاني (اختياري — إذا تركته فارغاً يطبع نفس السعر مرتين)</label>
                <input id="of-price2" type="text" inputmode="decimal" class="form-control tabular" dir="ltr" style="font-size:18px;font-weight:800;text-align:center" placeholder="نفس السعر الأول" value="${esc(offerDraft.price2)}" />
              </div>

              <div class="form-grid-2">
                <div class="input-group">
                  <label for="of-itemnote">اسم الصنف (اختياري)</label>
                  <input id="of-itemnote" class="form-control" value="${esc(offerDraft.itemNote)}" placeholder="اختياري" />
                </div>
                <div class="input-group">
                  <label for="of-copies">عدد الأوراق / النسخ</label>
                  <input id="of-copies" type="number" min="1" max="20" step="1" class="form-control tabular" value="${esc(offerDraft.copies || '1')}" />
                </div>
              </div>

              <button type="button" id="of-print-btn" class="btn btn-primary btn-lg" style="width:100%;margin-top:4px;min-height:54px;font-size:16px">
                ${OPS_ICONS.printer.replace('<svg ', '<svg width="20" height="20" style="vertical-align:middle;margin-left:6px" ')}
                <span>طباعة ورقة العرض الآن</span>
              </button>

              <div class="notice-box" style="margin:0;font-size:12px">
                عند الطباعة: اترك الاتجاه <strong>عمودي (Portrait)</strong> · <strong>الهوامش = بلا (None)</strong> · تفعيل <strong>رسومات الخلفية (Background graphics)</strong> لتملأ نصف A4 الورقة بدون توسط.
              </div>
            </div>

            <div class="offer-preview-stage">
              <div style="font-size:12.5px;font-weight:800;color:var(--text-secondary)" id="of-preview-caption">معاينة حيّة</div>
              <div id="of-preview-host" class="offer-sheet-frame"></div>
            </div>
          </div>
        </div>
      </div>
    `;

    const drawPreview = () => {
      const host = mc.querySelector('#of-preview-host');
      const cap = mc.querySelector('#of-preview-caption');
      const p2Wrap = mc.querySelector('#of-price2-wrap');
      if (p2Wrap) p2Wrap.classList.toggle('hidden', offerDraft.size !== '2up');
      if (!host) return;
      host.className = 'offer-sheet-frame' + ((offerDraft.size === 'a5' || offerDraft.size === 'a5-paper') ? ' is-a5' : (offerDraft.size === '2up' ? ' is-2up' : ''));
      const p1 = normDigits(offerDraft.price || '') || '0';
      const p2 = normDigits(offerDraft.price2 || '') || p1;
      const shared = {
        templateId: selectedTpl.id,
        oldPrice: offerDraft.oldPrice,
        oldPriceLabel: offerDraft.oldPriceLabel,
        headline: offerDraft.headline,
        sublabel: offerDraft.sublabel,
        itemNote: offerDraft.itemNote,
        customY: offerDraft.customY,
        customSize: offerDraft.customSize,
        customColor: offerDraft.customColor,
        customBg: offerDraft.customBg,
        customWidth: offerDraft.customWidth,
      };
      if (offerDraft.size === '2up') {
        if (cap) cap.textContent = `معاينة حيّة (${selectedTpl.name}) — ورقتين نصف A4 (تُطبع بأعلى وأسفل A4 عمودي)`;
        host.innerHTML = `
          <div class="offer-poster-cell">${buildOfferSheetSVG({ ...shared, price: p1 })}</div>
          <div class="offer-poster-cell">${buildOfferSheetSVG({ ...shared, price: p2 })}</div>`;
      } else {
        const sizeLbl = offerDraft.size === 'a5'
          ? 'نصف A4 (تُطبع في النصف العلوي من ورقة A4)'
          : (offerDraft.size === 'a5-paper' ? 'ورق A5 مقصوص مسبقاً' : 'ورقة A4 كاملة');
        if (cap) cap.textContent = `معاينة حيّة (${selectedTpl.name}) — ${sizeLbl}`;
        host.innerHTML = buildOfferSheetSVG({ ...shared, price: p1 });
      }
    };

    mc.querySelector('#of-home-btn').onclick = () => go(getDefaultLandingView());

    // Upload new custom template image (synced via Supabase!)
    mc.querySelector('#of-upload-tpl').onchange = async (e) => {
      const f = e.target.files?.[0];
      e.target.value = '';
      if (!f) return;
      const dataUrl = await compressImg(f, 960, 0.84);
      const cleanName = String(f.name || 'نموذج عرض').replace(/\.[^.]+$/, '').slice(0, 24) || `نموذج ${state.offerTemplates.length + 1}`;
      const now = new Date().toISOString();
      const tpl = {
        id: uid('ot'),
        name: cleanName,
        dataUrl,
        priceY: 78,
        priceSize: 60,
        priceColor: '#ffffff',
        priceBg: 'red',
        priceWidth: 74,
        createdByName: currentUser.name,
        createdAt: now,
        updatedAt: now,
      };
      state.offerTemplates.push(tpl);
      offerDraft.templateId = tpl.id;
      loadCustomOverlayIntoDraft(tpl);
      queueOp(`رفع نموذج عرض جديد: ${tpl.name}`);
      await persistState();
      toast(`تمت إضافة النموذج «${tpl.name}» — اضبط مكان السعر ثم اضغط حفظ الموضع`, 'success');
      renderOfferSheets(mc);
    };

    // Template card switching
    mc.querySelectorAll('[data-of-tpl]').forEach((btn) => {
      btn.onclick = () => {
        offerDraft.templateId = btn.dataset.ofTpl;
        const tpl = getSelectedOfferTemplate();
        if (tpl.type === 'custom') loadCustomOverlayIntoDraft(tpl);
        renderOfferSheets(mc);
      };
    });

    const oldPriceInput = mc.querySelector('#of-oldprice');
    if (oldPriceInput) oldPriceInput.oninput = (e) => { offerDraft.oldPrice = e.target.value; drawPreview(); };
    const oldLabelInput = mc.querySelector('#of-oldlabel');
    if (oldLabelInput) oldLabelInput.oninput = (e) => { offerDraft.oldPriceLabel = e.target.value; drawPreview(); };
    const priceInput = mc.querySelector('#of-price');
    priceInput.oninput = (e) => { offerDraft.price = e.target.value; drawPreview(); };
    mc.querySelector('#of-price2').oninput = (e) => { offerDraft.price2 = e.target.value; drawPreview(); };
    const hlInput = mc.querySelector('#of-headline');
    if (hlInput) hlInput.oninput = (e) => { offerDraft.headline = e.target.value; drawPreview(); };
    const slInput = mc.querySelector('#of-sublabel');
    if (slInput) slInput.oninput = (e) => { offerDraft.sublabel = e.target.value; drawPreview(); };
    mc.querySelector('#of-itemnote').oninput = (e) => { offerDraft.itemNote = e.target.value; drawPreview(); };
    mc.querySelector('#of-copies').oninput = (e) => { offerDraft.copies = e.target.value; };

    // Custom template positioning controls
    if (isCustom) {
      const cy = mc.querySelector('#of-cy');
      const cs = mc.querySelector('#of-cs');
      const cw = mc.querySelector('#of-cw');
      const cbg = mc.querySelector('#of-cbg');
      const ccol = mc.querySelector('#of-ccol');
      cy.oninput = (e) => { offerDraft.customY = Number(e.target.value); mc.querySelector('#of-cy-val').textContent = `${offerDraft.customY}%`; drawPreview(); };
      cs.oninput = (e) => { offerDraft.customSize = Number(e.target.value); mc.querySelector('#of-cs-val').textContent = `${offerDraft.customSize}`; drawPreview(); };
      cw.oninput = (e) => { offerDraft.customWidth = Number(e.target.value); mc.querySelector('#of-cw-val').textContent = `${offerDraft.customWidth}%`; drawPreview(); };
      cbg.onchange = (e) => { offerDraft.customBg = e.target.value; drawPreview(); };
      ccol.onchange = (e) => { offerDraft.customColor = e.target.value; drawPreview(); };
      mc.querySelectorAll('[data-of-pos]').forEach((b) => {
        b.onclick = () => {
          offerDraft.customY = Number(b.dataset.ofPos);
          cy.value = offerDraft.customY;
          mc.querySelector('#of-cy-val').textContent = `${offerDraft.customY}%`;
          drawPreview();
        };
      });
      mc.querySelector('#of-save-tpl-pos').onclick = async () => {
        const tpl = state.offerTemplates.find((x) => x.id === selectedTpl.id);
        if (!tpl) return;
        tpl.priceY = offerDraft.customY;
        tpl.priceSize = offerDraft.customSize;
        tpl.priceColor = offerDraft.customColor;
        tpl.priceBg = offerDraft.customBg;
        tpl.priceWidth = offerDraft.customWidth;
        tpl.updatedAt = new Date().toISOString();
        queueOp(`تحديث موضع السعر لنموذج ${tpl.name}`);
        await persistState();
        toast(`تم حفظ موضع السعر لنموذج «${tpl.name}» ومزامنته لجميع الأجهزة`, 'success');
      };
      mc.querySelector('#of-del-tpl').onclick = async () => {
        const id = selectedTpl.id;
        state.offerTemplates = state.offerTemplates.filter((x) => x.id !== id);
        if (!state.deletedOfferTemplateIds.includes(id)) state.deletedOfferTemplateIds.push(id);
        offerDraft.templateId = 'classic-red';
        queueOp('حذف نموذج عرض مرفوع');
        await persistState();
        toast('تم حذف النموذج المرفوع', 'warning');
        renderOfferSheets(mc);
      };
    }

    mc.querySelectorAll('[data-of-q]').forEach((b) => {
      b.onclick = () => {
        offerDraft.price = b.dataset.ofQ;
        priceInput.value = offerDraft.price;
        drawPreview();
      };
    });
    mc.querySelectorAll('[data-of-size]').forEach((b) => {
      b.onclick = () => {
        offerDraft.size = b.dataset.ofSize;
        mc.querySelectorAll('[data-of-size]').forEach((x) => x.classList.toggle('active', x.dataset.ofSize === offerDraft.size));
        drawPreview();
      };
    });
    mc.querySelector('#of-print-btn').onclick = () => printOfferSheets(offerDraft);

    drawPreview();
  }

  /* ---------- 3- الإدخال: الفواتير المستلمة (فواتير غير مشتغلة / فواتير مشتغلة + عداد وقت + تحفيز) ---------- */
  function renderDataEntry(mc) {
    if (!hasPerm('data_entry')) { mc.innerHTML = `<div class="empty-state">ليس لديك صلاحية قسم الإدخال.</div>`; return; }

    const receivedInvoices = sortInvoicesNewestFirst(state.invoices.filter((i) => invStatus(i) === 'received'));

    if (dataEntryState.openedId) {
      const inv = receivedInvoices.find((i) => i.id === dataEntryState.openedId);
      if (!inv) { dataEntryState.openedId = null; setDocTitleForInvoice(null); return renderDataEntry(mc); }
      setDocTitleForInvoice(inv);
      const rows = state.items.filter((i) => i.invoiceId === inv.id);
      const canPhoto = hasPerm('invoice_photo');
      const canCost = hasPerm('view_cost');
      const totalInvCost = rows.reduce((s, it) => s + ((invCostVal(it) || 0) * Number(it.initialQty || 0)), 0);
      const isDone = invEntryStatus(inv) === 'done';
      const grpLbl = getGroupLabel(inv);
      const waitIso = inv.receivedAt || inv.createdAt;
      const doneDur = (isDone && inv.entryDoneAt && waitIso)
        ? fmtElapsedMs(new Date(inv.entryDoneAt).getTime() - new Date(waitIso).getTime())
        : '';

      mc.innerHTML = `
        <div class="panel">
          <div class="panel-header">
            <div style="display:flex;align-items:center;flex-wrap:wrap;gap:8px">
              <strong style="font-size:16px;color:var(--brand-red-dark)">${esc(inv.invoiceNo)}</strong>
              <span style="font-weight:800">${esc(inv.supplierName)}</span>
              ${grpLbl ? `<span class="group-badge">${esc(grpLbl)}</span>` : ''}
              <span class="badge badge-neutral tabular">${esc(inv.date)}</span>
              ${inv.cartons ? `<span class="badge badge-warning tabular">${fmtNum(inv.cartons)} كرتون</span>` : ''}
              <span class="badge badge-orange tabular">${rows.length} أصناف</span>
              ${canCost && totalInvCost > 0 ? `<span class="badge badge-red tabular">إجمالي التكلفة: ${fmtCost(totalInvCost)}</span>` : ''}
              <span class="badge ${isDone ? 'badge-success' : 'badge-warning'}">${isDone ? '✓ مشتغلة' : 'غير مشتغلة'}</span>
              ${!isDone && waitIso ? `<span class="timer-pill ${elapsedLevel(waitIso)}" data-live-timer="${esc(waitIso)}" data-live-prefix="بانتظار الإدخال منذ ">بانتظار الإدخال منذ ${fmtElapsed(waitIso)}</span>` : ''}
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:8px">
              ${isDone
                ? `<button type="button" class="btn btn-outline btn-sm" id="de-det-undo">إرجاع إلى غير مشتغلة</button>`
                : `<button type="button" class="btn btn-success btn-sm" id="de-det-done">✓ مشتغلة — نقل لفواتير مشتغلة</button>`}
              ${canRevertInvoice() ? `<button type="button" class="btn btn-outline btn-sm" id="de-det-edit">✎ تعديل</button>
              <button type="button" class="btn btn-danger-outline btn-sm" id="de-det-revert">↩ إرجاع لغير مستلمة</button>` : ''}
              ${canDeleteRecords() ? `<button type="button" class="btn btn-danger-outline btn-sm" id="de-det-del">🗑 حذف</button>` : ''}
              <button type="button" class="btn btn-primary btn-sm" id="de-det-pdf">حفظ / طباعة PDF باسم المورد</button>
              <button type="button" class="btn btn-outline btn-sm" id="de-back-btn">← العودة إلى الإدخال</button>
            </div>
          </div>
          <div class="panel-body">
            ${(inv.entryDoneByName && isDone) ? `<div class="muted" style="font-size:12px;margin-bottom:10px">تمت المعالجة بواسطة: <strong>${esc(inv.entryDoneByName)}</strong>${inv.entryDoneAt ? ` · ${fmtDT(inv.entryDoneAt)}` : ''}${doneDur ? ` · <strong>أُنجزت خلال ${doneDur}</strong>` : ''}</div>` : ''}
            ${renderInvoiceDetailBody(inv, rows, canPhoto, canCost)}
          </div>
        </div>
      `;
      mc.querySelector('#de-back-btn').onclick = () => { dataEntryState.openedId = null; setDocTitleForInvoice(null); renderDataEntry(mc); };
      mc.querySelector('#de-det-pdf').onclick = () => printInvoicePDF(inv.id);
      const deEdBtn = mc.querySelector('#de-det-edit');
      if (deEdBtn) deEdBtn.onclick = () => openEditReceivedInvoiceModal(inv.id, () => renderDataEntry(mc));
      const deRevBtn = mc.querySelector('#de-det-revert');
      if (deRevBtn) deRevBtn.onclick = () => openRevertInvoiceModal(inv.id, () => {
        dataEntryState.openedId = null;
        setDocTitleForInvoice(null);
        renderDataEntry(mc);
      });
      const deDelBtn = mc.querySelector('#de-det-del');
      if (deDelBtn) deDelBtn.onclick = () => openDeleteInvoiceModal(inv.id, () => {
        dataEntryState.openedId = null;
        setDocTitleForInvoice(null);
        renderDataEntry(mc);
      });
      const doneBtn = mc.querySelector('#de-det-done');
      if (doneBtn) doneBtn.onclick = async () => {
        const now = new Date().toISOString();
        inv.entryStatus = 'done';
        inv.entryDoneAt = now;
        inv.entryDoneByName = currentUser.name;
        inv.updatedAt = now;
        await persistState();
        queueOp(`تحويل فاتورة ${inv.invoiceNo} إلى مشتغلة`);
        toast(`برافو يا ${currentUser.name}! تم نقل ${inv.invoiceNo} إلى مجلد «فواتير مشتغلة» 🎉`, 'success');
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
        toast(`تم إرجاع الفاتورة ${inv.invoiceNo} إلى «فواتير غير مشتغلة»`, 'warning');
        dataEntryState.statusTab = 'pending';
        dataEntryState.openedId = null;
        renderDataEntry(mc);
      };
      bindInvoiceDetailControls(mc, inv, () => renderDataEntry(mc));
      return;
    }

    if (dataEntryState.docType === 'returns') return renderDataEntryReturns(mc);

    const pendList = receivedInvoices.filter((i) => invEntryStatus(i) === 'pending');
    const pendingTotal = pendList.length;
    const doneTotal = receivedInvoices.length - pendingTotal;
    const retPendTotal = (state.returns || []).filter((r) => retEntryStatus(r) === 'pending').length;
    const oldestWait = oldestIso(pendList, 'receivedAt');

    mc.innerHTML = `
      <div class="sub-tabs" style="margin-bottom:12px">
        <button type="button" class="sub-tab-btn active" data-de-doc="invoices">الفواتير (${fmtNum(pendingTotal)} غير مشتغلة)</button>
        <button type="button" class="sub-tab-btn" data-de-doc="returns">المردودات (${fmtNum(retPendTotal)} غير مشتغلة)</button>
      </div>
      ${pendingTotal > 0 ? `
        <div class="motiv-banner entry">
          <div class="motiv-banner-text">
            <strong>💪 تنبيه قسم الإدخال — ${esc(currentUser?.name || 'موظف الإدخال')}</strong>
            <span>${esc(pickMotiv(MOTIVATION_ENTRY, currentUser?.name, pendingTotal))}</span>
            ${oldestWait ? `<div style="margin-top:4px;font-size:11.5px">⏱ أقدم فاتورة بانتظارك منذ: <strong data-live-timer="${esc(oldestWait)}">${fmtElapsed(oldestWait)}</strong></div>` : ''}
          </div>
          ${dataEntryState.statusTab !== 'pending' ? `<button type="button" class="btn btn-orange btn-sm" id="de-goto-pend">عرض غير المشتغلة (${fmtNum(pendingTotal)})</button>` : ''}
        </div>` : `
        <div class="motiv-banner" style="background:#ecfdf5;border-color:#a7f3d0;color:#065f46">
          <div class="motiv-banner-text">
            <strong>🌟 عمل رائع يا ${esc(currentUser?.name || '')}!</strong>
            <span>لا توجد فواتير غير مشتغلة حالياً — أتممت كل المهام بنجاح!</span>
          </div>
        </div>`}

      <div class="inv-status-tabs">
        <button type="button" class="inv-status-tab ${dataEntryState.statusTab === 'pending' ? 'active-pending' : ''}" data-de-tab="pending">
          <span>فواتير غير مشتغلة</span>
          <span class="inv-status-count tabular">${fmtNum(pendingTotal)}</span>
        </button>
        <button type="button" class="inv-status-tab ${dataEntryState.statusTab === 'done' ? 'active-received' : ''}" data-de-tab="done" style="${dataEntryState.statusTab === 'done' ? 'background:linear-gradient(135deg,#059669,#047857);' : ''}">
          <span>فواتير مشتغلة</span>
          <span class="inv-status-count tabular">${fmtNum(doneTotal)}</span>
        </button>
      </div>

      <div class="panel">
        <div class="panel-header">
          <h3 class="panel-title">2- الإدخال — ${dataEntryState.statusTab === 'pending' ? 'فواتير غير مشتغلة' : 'فواتير مشتغلة'} (<span id="de-cnt">0</span>)</h3>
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
        host.innerHTML = `<div class="panel"><div class="empty-state">${dataEntryState.statusTab === 'pending' ? 'لا توجد فواتير غير مشتغلة حالياً — أي فاتورة تُستلم في المخازن تظهر هنا تلقائياً.' : 'لا توجد فواتير مشتغلة بعد.'}</div></div>`;
        return;
      }

      host.innerHTML = `
        <div class="inv-folders-grid">
          ${list.map((inv) => {
            const itemsCount = state.items.filter((x) => x.invoiceId === inv.id).length;
            const isDone = invEntryStatus(inv) === 'done';
            const grpLbl = getGroupLabel(inv);
            const waitIso = inv.receivedAt || inv.createdAt;
            const doneDur = (isDone && inv.entryDoneAt && waitIso)
              ? fmtElapsedMs(new Date(inv.entryDoneAt).getTime() - new Date(waitIso).getTime())
              : '';
            return `
              <div class="inv-folder-card ${isDone ? '' : 'pending-card'}" style="${isDone ? 'border-color:var(--success-border);background:linear-gradient(180deg,#fff 0%,#f0fdf4 100%);cursor:default;' : ''}">
                <span class="inv-folder-icon ${isDone ? '' : 'pending-icon'}" style="${isDone ? 'background:var(--success-bg);border-color:var(--success-border);color:var(--success);' : ''}">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>
                </span>
                <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:6px">
                  <span class="badge badge-red tabular">${esc(inv.invoiceNo)}</span>
                  <span class="badge ${isDone ? 'badge-success' : 'badge-warning'}">${isDone ? '✓ مشتغلة' : 'غير مشتغلة'}</span>
                  ${!isDone && waitIso ? `<span class="timer-pill ${elapsedLevel(waitIso)}" data-live-timer="${esc(waitIso)}" data-live-prefix="⏱ ">⏱ ${fmtElapsed(waitIso)}</span>` : ''}
                </div>
                <span class="inv-folder-supplier">${esc(inv.supplierName)}</span>
                <span class="inv-folder-meta">
                  ${grpLbl ? `<span class="group-badge">${esc(grpLbl)}</span>` : ''}
                  <span class="badge badge-neutral tabular">${esc(inv.date)}</span>
                  ${inv.cartons ? `<span class="badge badge-warning tabular">${fmtNum(inv.cartons)} كرتون</span>` : ''}
                  <span class="badge badge-orange tabular">${itemsCount} أصناف</span>
                </span>
                ${isDone && inv.entryDoneByName ? `<div class="muted" style="font-size:11px">بواسطة: <strong>${esc(inv.entryDoneByName)}</strong>${inv.entryDoneAt ? ` · ${fmtDT(inv.entryDoneAt)}` : ''}${doneDur ? ` · خلال <strong>${doneDur}</strong>` : ''}</div>` : ''}
                <div style="display:flex;flex-wrap:wrap;gap:6px;width:100%;margin-top:6px">
                  ${isDone
                    ? `<button type="button" class="btn btn-outline btn-sm" style="flex:1;color:var(--success);border-color:var(--success-border);background:var(--success-bg);" data-de-undo="${inv.id}">✓ مشتغلة (تراجع)</button>`
                    : `<button type="button" class="btn btn-success btn-sm" style="flex:1;" data-de-done="${inv.id}">✓ مشتغلة</button>`}
                  <button type="button" class="btn btn-outline btn-sm" data-de-open="${inv.id}">عرض</button>
                  ${canRevertInvoice() ? `<button type="button" class="btn btn-outline btn-sm" data-de-edit="${inv.id}" title="تعديل الفاتورة">✎ تعديل</button>` : ''}
                  ${canRevertInvoice() ? `<button type="button" class="btn btn-danger-outline btn-sm" data-de-rev="${inv.id}" title="استرجاع الفاتورة إلى غير مستلمة">↩ إرجاع</button>` : ''}
                  ${canDeleteRecords() ? `<button type="button" class="btn btn-danger-outline btn-sm" data-de-del="${inv.id}" title="حذف الفاتورة نهائياً">🗑 حذف</button>` : ''}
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
      host.querySelectorAll('[data-de-edit]').forEach((btn) => {
        btn.onclick = () => openEditReceivedInvoiceModal(btn.dataset.deEdit, () => renderDataEntry(mc));
      });
      host.querySelectorAll('[data-de-rev]').forEach((btn) => {
        btn.onclick = () => openRevertInvoiceModal(btn.dataset.deRev, () => renderDataEntry(mc));
      });
      host.querySelectorAll('[data-de-del]').forEach((btn) => {
        btn.onclick = () => openDeleteInvoiceModal(btn.dataset.deDel, () => renderDataEntry(mc));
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
          toast(`برافو يا ${currentUser.name}! تم نقل الفاتورة ${inv.invoiceNo} إلى «فواتير مشتغلة» 🎉`, 'success');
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
          toast(`تم إرجاع الفاتورة ${inv.invoiceNo} إلى «فواتير غير مشتغلة»`, 'warning');
          renderDataEntry(mc);
        };
      });
    };

    mc.querySelectorAll('[data-de-doc]').forEach((b) => {
      b.onclick = () => { dataEntryState.docType = b.dataset.deDoc; dataEntryState.openedId = null; renderDataEntry(mc); };
    });
    const gotoPend = mc.querySelector('#de-goto-pend');
    if (gotoPend) gotoPend.onclick = () => { dataEntryState.statusTab = 'pending'; renderDataEntry(mc); };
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

  function renderDataEntryReturns(mc) {
    const allRets = [...(state.returns || [])].sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
    const pendInvCnt = state.invoices.filter((i) => invStatus(i) === 'received' && invEntryStatus(i) === 'pending').length;
    const pendRets = allRets.filter((r) => retEntryStatus(r) === 'pending');
    const doneRets = allRets.filter((r) => retEntryStatus(r) === 'done');
    const tab = dataEntryState.retStatusTab === 'done' ? 'done' : 'pending';

    mc.innerHTML = `
      <div class="sub-tabs" style="margin-bottom:12px">
        <button type="button" class="sub-tab-btn" data-de-doc="invoices">الفواتير (${fmtNum(pendInvCnt)} غير مشتغلة)</button>
        <button type="button" class="sub-tab-btn active" data-de-doc="returns">المردودات (${fmtNum(pendRets.length)} غير مشتغلة)</button>
      </div>

      <div class="inv-status-tabs">
        <button type="button" class="inv-status-tab ${tab === 'pending' ? 'active-pending' : ''}" data-der-tab="pending">
          <span>مردودات غير مشتغلة</span>
          <span class="inv-status-count tabular">${fmtNum(pendRets.length)}</span>
        </button>
        <button type="button" class="inv-status-tab ${tab === 'done' ? 'active-received' : ''}" data-der-tab="done" style="${tab === 'done' ? 'background:linear-gradient(135deg,#059669,#047857);' : ''}">
          <span>مردودات مشتغلة</span>
          <span class="inv-status-count tabular">${fmtNum(doneRets.length)}</span>
        </button>
      </div>

      <div class="panel">
        <div class="panel-header">
          <h3 class="panel-title">2- الإدخال — ${tab === 'pending' ? 'المردودات غير المشتغلة' : 'المردودات المشتغلة'} (<span id="der-cnt">0</span>)</h3>
          <button type="button" class="btn btn-outline btn-sm" id="der-home-btn">← الرئيسية</button>
        </div>
        <div class="panel-body">
          <div class="folder-search-bar">
            <div class="input-group">
              <label>البحث باسم التاجر / الصنف / الباركود</label>
              <input type="search" class="form-control" id="der-q" placeholder="ابحث..." value="${esc(dataEntryState.supplier)}" />
            </div>
            <div class="input-group">
              <label>البحث بالتاريخ</label>
              <input type="date" class="form-control" id="der-date" value="${esc(dataEntryState.date)}" />
            </div>
            <button type="button" class="btn btn-outline" id="der-clear" style="height:44px">عرض الكل</button>
          </div>
        </div>
      </div>

      <div id="der-host"></div>
    `;

    const draw = () => {
      let list = tab === 'pending' ? pendRets : doneRets;
      const q = (dataEntryState.supplier || '').trim().toLowerCase();
      if (q) {
        list = list.filter((r) =>
          String(r.supplierName || '').toLowerCase().includes(q) ||
          String(r.itemName || '').toLowerCase().includes(q) ||
          String(r.barcode || '').toLowerCase().includes(q)
        );
      }
      if (dataEntryState.date) list = list.filter((r) => String(r.createdAt || '').slice(0, 10) === dataEntryState.date);
      const cntEl = mc.querySelector('#der-cnt');
      if (cntEl) cntEl.textContent = fmtNum(list.length);
      const host = mc.querySelector('#der-host');
      if (!list.length) {
        host.innerHTML = `<div class="panel"><div class="empty-state">${tab === 'pending' ? 'لا توجد مردودات غير مشتغلة حالياً.' : 'لا توجد مردودات مشتغلة بعد.'}</div></div>`;
        return;
      }
      host.innerHTML = `
        <div class="panel">
          <div class="table-wrap">
            <table>
              <thead><tr><th>الصورة</th><th>التاجر / الصنف</th><th>الباركود</th><th>الكمية</th><th>حالة التحميل</th><th>حالة الإدخال</th><th>إجراء</th></tr></thead>
              <tbody>
                ${list.map((r) => {
                  const isDone = retEntryStatus(r) === 'done';
                  const loaded = isReturnLoaded(r);
                  return `
                  <tr>
                    <td>${r.itemPhoto ? `<img src="${esc(r.itemPhoto)}" class="item-thumb-sm" data-zoom="${esc(r.itemPhoto)}" data-cap="${esc(r.itemName || r.supplierName)}" />` : `<div class="item-thumb-ph">بدون</div>`}</td>
                    <td><strong>${esc(r.supplierName || '—')}</strong>${r.itemName ? `<div class="muted" style="font-size:11.5px">${esc(r.itemName)}</div>` : ''}<div class="muted" style="font-size:11px">${fmtDT(r.createdAt)}</div></td>
                    <td class="tabular" dir="ltr" style="text-align:center">${r.barcode ? `<span class="badge badge-neutral">${esc(r.barcode)}</span>` : '—'}</td>
                    <td class="tabular"><span class="badge badge-orange">${fmtNum(r.qty)}</span></td>
                    <td>${loaded ? `<span class="badge badge-success">تم التحميل</span>` : `<span class="badge badge-warning">غير مسلّم</span>`}</td>
                    <td>${isDone ? `<span class="badge badge-success">✓ مشتغل${r.entryDoneByName ? ` — ${esc(r.entryDoneByName)}` : ''}</span>` : `<span class="badge badge-warning">غير مشتغل</span>`}</td>
                    <td>
                      ${isDone
                        ? `<button type="button" class="btn btn-outline btn-xs" data-der-undo="${esc(r.id)}">تراجع</button>`
                        : `<button type="button" class="btn btn-success btn-xs" data-der-done="${esc(r.id)}">✓ مشتغل</button>`}
                    </td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>`;

      host.querySelectorAll('[data-der-done]').forEach((b) => {
        b.onclick = async () => {
          const r = (state.returns || []).find((x) => x.id === b.dataset.derDone);
          if (!r) return;
          const now = new Date().toISOString();
          r.entryStatus = 'done';
          r.entryDoneAt = now;
          r.entryDoneByName = currentUser?.name || '';
          r.updatedAt = now;
          queueOp(`تحويل مردود ${r.supplierName || r.barcode || ''} إلى مشتغل`);
          await persistState();
          toast('تم تحويل المردود إلى «مردودات مشتغلة» ✓', 'success');
          renderDataEntry(mc);
        };
      });
      host.querySelectorAll('[data-der-undo]').forEach((b) => {
        b.onclick = async () => {
          const r = (state.returns || []).find((x) => x.id === b.dataset.derUndo);
          if (!r) return;
          const now = new Date().toISOString();
          r.entryStatus = 'pending';
          r.entryDoneAt = '';
          r.entryDoneByName = '';
          r.updatedAt = now;
          queueOp(`إرجاع مردود ${r.supplierName || r.barcode || ''} إلى غير مشتغل`);
          await persistState();
          toast('تم إرجاع المردود إلى «مردودات غير مشتغلة»', 'warning');
          renderDataEntry(mc);
        };
      });
    };

    mc.querySelectorAll('[data-de-doc]').forEach((b) => {
      b.onclick = () => { dataEntryState.docType = b.dataset.deDoc; dataEntryState.openedId = null; renderDataEntry(mc); };
    });
    mc.querySelectorAll('[data-der-tab]').forEach((b) => {
      b.onclick = () => { dataEntryState.retStatusTab = b.dataset.derTab; renderDataEntry(mc); };
    });
    mc.querySelector('#der-q').oninput = (e) => { dataEntryState.supplier = e.target.value; draw(); };
    mc.querySelector('#der-date').onchange = (e) => { dataEntryState.date = e.target.value; draw(); };
    mc.querySelector('#der-clear').onclick = () => {
      dataEntryState.supplier = ''; dataEntryState.date = '';
      mc.querySelector('#der-q').value = '';
      mc.querySelector('#der-date').value = '';
      draw();
    };
    mc.querySelector('#der-home-btn').onclick = () => go('home');
    draw();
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
    const isRestricted = getUserAllowedGroups() !== null;
    const selectableGroups = getSelectableGroupsForUser();
    const allowedItems = state.items.filter((it) => canAccessGroup(it));
    if (receiveGroupFilter !== 'all' && receiveGroupFilter !== 'none' && !selectableGroups.some((g) => g.id === receiveGroupFilter)) {
      receiveGroupFilter = 'all';
    }
    const list = receiveGroupFilter === 'all'
      ? allowedItems
      : (receiveGroupFilter === 'none'
        ? allowedItems.filter((it) => !it.groupId && !it.groupName)
        : allowedItems.filter((it) => {
          const tg = getGroupById(receiveGroupFilter);
          return it.groupId === receiveGroupFilter || (tg && !it.groupId && it.groupName === tg.name);
        }));

    const bindReceiveActions = (root) => {
      root.querySelectorAll('[data-rec-item-del]').forEach((btn) => {
        btn.onclick = () => confirmDeleteItem(btn.dataset.recItemDel, () => renderReceiveItems(el));
      });
      root.querySelectorAll('[data-recv-inp]').forEach((inp) => {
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
      root.querySelectorAll('[data-recv-btn]').forEach((b) => {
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
          it.updatedAt = new Date().toISOString();
          state.receipts.unshift({
            id: uid('rc'), itemId: it.id, itemNo: it.itemNo, itemName: it.name, itemPhoto: it.photo || '',
            supplierName: it.supplierName, invoiceNo: it.invoiceNo, groupId: it.groupId || '', groupName: it.groupName || '', qty,
            remainingAfter: it.remainingQty, byName: currentUser.name, createdAt: new Date().toISOString(),
          });
          queueOp(`استلام ${qty} من ${it.name}`);
          await persistState();
          toast(`تم الاستلام (${qty}) من «${it.name}» وخصمها مباشرة — المتبقي: ${it.remainingQty}`, 'success');
          renderReceiveItems(el);
        };
      });
    };

    // Group visible items by supplier invoice folder (never includes invoice photo or cost)
    const folderMap = new Map();
    for (const it of list) {
      const invObj = it.invoiceId ? state.invoices.find((x) => x.id === it.invoiceId) : null;
      const key = it.invoiceId || `inv_${it.invoiceNo || ''}|${it.supplierName || ''}`;
      if (!folderMap.has(key)) {
        folderMap.set(key, {
          key,
          invoiceNo: (invObj && invObj.invoiceNo) || it.invoiceNo || 'بدون رقم',
          supplierName: (invObj && invObj.supplierName) || it.supplierName || 'مورد غير محدد',
          date: (invObj && invObj.date) || String(it.createdAt || '').slice(0, 10) || '',
          createdAt: (invObj && invObj.createdAt) || it.createdAt || '',
          items: [],
          groupLabels: new Set(),
        });
      }
      const f = folderMap.get(key);
      f.items.push(it);
      const gl = getGroupLabel(it);
      if (gl) f.groupLabels.add(gl);
    }
    const allFolders = [...folderMap.values()].sort((a, b) => {
      const da = String(a.date || '').slice(0, 10);
      const db = String(b.date || '').slice(0, 10);
      if (db !== da) return db.localeCompare(da);
      return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
    });

    // Opened single supplier invoice folder view (item photos & quantities ONLY — NO invoice photo, NO cost)
    if (receiveViewMode === 'folders' && receiveOpenedInvoiceKey) {
      const folder = folderMap.get(receiveOpenedInvoiceKey);
      if (!folder) {
        receiveOpenedInvoiceKey = null;
      } else {
        const remTotal = folder.items.reduce((s, i) => s + Number(i.remainingQty || 0), 0);
        const recItemsCnt = folder.items.filter((i) => (i.receivedQty || 0) > 0 || i.supervisorConfirmed).length;
        const galleryItems = folder.items.filter((i) => i.photo).map((i) => ({ src: i.photo, cap: `#${i.itemNo} — ${i.name}` }));

        el.innerHTML = `
          <div class="notice-box" style="margin-bottom:10px">
            صور أصناف فاتورة المورد فقط — <strong>صورة الفاتورة والتكلفة مخفية في شاشة استلام المشرفين.</strong>
            اضغط على أي صورة للتكبير، ثم أدخل الكمية الواصلة للقسم واضغط <strong>«استلام»</strong>.
          </div>
          <div class="panel">
            <div class="panel-header">
              <div style="display:flex;align-items:center;flex-wrap:wrap;gap:8px">
                <span class="badge badge-red tabular">${esc(folder.invoiceNo)}</span>
                <strong style="font-size:16px">${esc(folder.supplierName)}</strong>
                ${[...folder.groupLabels].map((gl) => `<span class="group-badge">${esc(gl)}</span>`).join('')}
                ${folder.date ? `<span class="badge badge-neutral tabular">${esc(folder.date)}</span>` : ''}
                <span class="badge badge-orange tabular">${fmtNum(folder.items.length)} أصناف</span>
                <span class="badge ${remTotal === 0 ? 'badge-success' : 'badge-warning'} tabular">${remTotal === 0 ? '✓ مستلمة بالكامل' : `المتبقي: ${fmtNum(remTotal)} (تم ${fmtNum(recItemsCnt)}/${fmtNum(folder.items.length)})`}</span>
              </div>
              <button type="button" class="btn btn-outline btn-sm" id="rec-back-folders">← العودة لمجلدات الفواتير</button>
            </div>
            <div class="panel-body">
              <div class="inv-gallery-grid">
                ${folder.items.map((it) => {
                  const isDone = (it.receivedQty || 0) > 0 || it.supervisorConfirmed;
                  const noStock = Number(it.remainingQty || 0) <= 0;
                  const gLbl = getGroupLabel(it);
                  const gIdx = it.photo ? galleryItems.findIndex((g) => g.src === it.photo && g.cap === `#${it.itemNo} — ${it.name}`) : -1;
                  return `
                    <div class="inv-gallery-card">
                      <div class="inv-gallery-img-wrap">
                        ${it.photo
                          ? `<img src="${esc(it.photo)}" class="inv-gallery-img" alt="${esc(it.name)}" data-rec-zoom="${gIdx}" /><span class="inv-gallery-zoom-hint">اضغط للتكبير</span>`
                          : `<div class="muted" style="font-weight:700;font-size:13px">بدون صورة</div>`}
                      </div>
                      <div class="inv-gallery-body">
                        <div style="display:flex;align-items:center;flex-wrap:wrap;gap:6px">
                          <span class="badge badge-neutral">#${esc(it.itemNo)}</span>
                          ${gLbl ? `<span class="group-badge">${esc(gLbl)}</span>` : ''}
                          ${isDone ? `<span class="badge badge-success">✓ تم الاستلام</span>` : ''}
                        </div>
                        <div class="inv-gallery-title">${esc(it.name)}</div>
                        <div style="display:flex;flex-wrap:wrap;gap:8px;font-size:12.5px;margin:2px 0">
                          <span class="muted">الواصل: <strong class="tabular">${fmtNum(it.initialQty)}</strong></span>
                          <span class="muted">المستلم: <strong class="tabular" style="color:var(--success)">${fmtNum(it.receivedQty || 0)}</strong></span>
                          <span>المتبقي: <strong class="tabular" style="color:${it.remainingQty > 0 ? 'var(--brand-red-dark)' : 'var(--text-muted)'};font-size:14px">${fmtNum(it.remainingQty)}</strong></span>
                        </div>
                        <div class="recv-inline" style="margin-top:4px">
                          <input type="number" min="1" max="${it.remainingQty}" step="1" class="recv-qty-input tabular" id="rq-${it.id}" data-recv-inp="${it.id}" placeholder="${noStock ? '0' : 'الكمية'}" ${noStock ? 'disabled' : ''} />
                          <button type="button" class="btn ${isDone ? 'btn-outline' : 'btn-success'} btn-sm" id="rbtn-${it.id}" data-recv-btn="${it.id}" ${noStock ? 'disabled' : ''} style="${isDone ? 'color:var(--success);border-color:var(--success-border);background:var(--success-bg);' : ''}">${isDone ? '✓ تم الاستلام' : 'استلام'}</button>
                          ${it.photo ? `<button type="button" class="btn btn-wa btn-xs" data-wa-kind="item" data-wa-id="${esc(it.id)}" title="إرسال الصورة بالواتساب">📲</button>` : ''}
                          ${canDeleteRecords() ? `<button type="button" class="btn btn-danger-outline btn-xs" data-rec-item-del="${it.id}" title="حذف الصنف">🗑</button>` : ''}
                        </div>
                      </div>
                    </div>`;
                }).join('')}
              </div>
            </div>
          </div>
        `;

        el.querySelector('#rec-back-folders').onclick = () => {
          receiveOpenedInvoiceKey = null;
          renderReceiveItems(el);
          window.scrollTo({ top: 0, behavior: 'instant' });
        };
        el.querySelectorAll('[data-rec-zoom]').forEach((img) => {
          img.onclick = () => {
            const idx = Number(img.dataset.recZoom);
            if (idx >= 0 && galleryItems[idx]) zoom(galleryItems[idx].src, galleryItems[idx].cap, galleryItems, idx);
          };
        });
        bindReceiveActions(el);
        return;
      }
    }

    el.innerHTML = `
      <div class="notice-box">
        تُعرض الأصناف واسم المورد والكمية الواصلة للمخازن فقط — <strong>صورة الفاتورة والتكلفة مخفية في شاشة استلام المشرفين.</strong>
        اضغط على مجلد أي فاتورة لفتح صور أصنافها واستلامها.
      </div>
      ${isRestricted ? `
        <div class="notice-box" style="margin-top:8px;background:#eef2ff;border-color:#c7d2fe;color:#3730a3">
          أنت تشاهد فقط فواتير وأصناف <strong>${esc(selectableGroups.map((g) => `${g.no} - ${g.name}`).join('، '))}</strong> لمنع تداخل صور الأقسام.
        </div>` : ''}

      <div class="panel">
        <div class="panel-header">
          <div style="display:flex;align-items:center;flex-wrap:wrap;gap:8px">
            <h3 class="panel-title">2- استلام المشرفين (${receiveViewMode === 'folders' ? `${fmtNum(allFolders.length)} فاتورة` : `${fmtNum(list.length)} صنف`})</h3>
            <span class="badge badge-neutral tabular">المتبقي بالمخازن: ${fmtNum(list.reduce((s, i) => s + Number(i.remainingQty || 0), 0))}</span>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">
            <div class="sub-tabs" style="margin:0">
              <button type="button" class="sub-tab-btn ${receiveViewMode === 'folders' ? 'active' : ''}" data-rec-mode="folders">📁 مجلدات الفواتير</button>
              <button type="button" class="sub-tab-btn ${receiveViewMode === 'list' ? 'active' : ''}" data-rec-mode="list">📋 كل الأصناف</button>
            </div>
            <button type="button" class="btn btn-outline btn-sm" id="rec-home-btn">← الرئيسية</button>
          </div>
        </div>
        <div class="panel-body" style="padding-bottom:10px">
          <div class="group-pills">
            <button type="button" class="group-pill ${receiveGroupFilter === 'all' ? 'active' : ''}" data-rec-gf="all">الكل (${fmtNum(allowedItems.length)})</button>
            ${selectableGroups.map((g) => {
              const cnt = allowedItems.filter((it) => it.groupId === g.id || (!it.groupId && it.groupName === g.name)).length;
              return `<button type="button" class="group-pill ${receiveGroupFilter === g.id ? 'active' : ''}" data-rec-gf="${esc(g.id)}">${esc(g.no)} - ${esc(g.name)} (${fmtNum(cnt)})</button>`;
            }).join('')}
            ${!isRestricted ? (() => {
              const noGrpCnt = allowedItems.filter((it) => !it.groupId && !it.groupName).length;
              return noGrpCnt > 0 ? `<button type="button" class="group-pill ${receiveGroupFilter === 'none' ? 'active' : ''}" data-rec-gf="none">بدون مجموعة (${fmtNum(noGrpCnt)})</button>` : '';
            })() : ''}
          </div>
          ${receiveViewMode === 'folders' ? `
            <div style="margin-top:10px;display:flex;flex-wrap:wrap;gap:8px;align-items:center">
              <input type="search" id="rec-folder-q" class="form-control" style="max-width:340px" placeholder="ابحث باسم المورد أو رقم الفاتورة..." value="${esc(receiveFolderSearch)}" />
              ${receiveFolderSearch ? `<button type="button" class="btn btn-outline btn-sm" id="rec-folder-clear">عرض الكل</button>` : ''}
            </div>` : ''}
        </div>
        ${receiveViewMode === 'folders'
          ? `<div class="panel-body" style="padding-top:4px" id="rec-folders-host"></div>`
          : `
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>الصنف</th>
                  <th>المجموعة</th>
                  <th>صورة الصنف</th>
                  <th>اسم المورد</th>
                  <th>الواصل للمخازن</th>
                  <th>المتبقي بالمخزون</th>
                  <th>الكمية الواصلة للقسم / استلام</th>
                </tr>
              </thead>
              <tbody>
                ${list.length === 0 ? `<tr><td colspan="7" class="empty-state">لا توجد أصناف مسجلة في هذه المجموعة حالياً</td></tr>` : list.map((it) => {
                  const isDone = (it.receivedQty || 0) > 0 || it.supervisorConfirmed;
                  const noStock = it.remainingQty <= 0;
                  const gLbl = getGroupLabel(it);
                  return `
                  <tr>
                    <td>
                      <span class="badge badge-neutral">#${esc(it.itemNo)}</span>
                      <strong>${esc(it.name)}</strong>
                      <div class="muted" style="font-size:11px">${esc(it.invoiceNo)}</div>
                    </td>
                    <td>${gLbl ? `<span class="group-badge">${esc(gLbl)}</span>` : '<span class="muted">—</span>'}</td>
                    <td>${it.photo ? `<img src="${esc(it.photo)}" class="item-thumb-sm" data-zoom="${esc(it.photo)}" data-cap="${esc(it.name)}" />` : `<div class="item-thumb-ph">بدون</div>`}</td>
                    <td>${esc(it.supplierName)}</td>
                    <td class="tabular">${fmtNum(it.initialQty)}</td>
                    <td class="tabular"><strong style="color:${it.remainingQty > 0 ? 'var(--brand-red-dark)' : 'var(--text-muted)'};font-size:15px">${fmtNum(it.remainingQty)}</strong></td>
                    <td>
                      <div class="recv-inline">
                        <input type="number" min="1" max="${it.remainingQty}" step="1" class="recv-qty-input tabular" id="rq-${it.id}" data-recv-inp="${it.id}" placeholder="${noStock ? '0' : 'الكمية'}" ${noStock ? 'disabled' : ''} />
                        <button type="button" class="btn ${isDone ? 'btn-outline' : 'btn-success'} btn-sm" id="rbtn-${it.id}" data-recv-btn="${it.id}" ${noStock ? 'disabled' : ''} style="${isDone ? 'color:var(--success);border-color:var(--success-border);background:var(--success-bg);' : ''}">${isDone ? '✓ تم الاستلام' : 'استلام'}</button>
                        ${it.photo ? `<button type="button" class="btn btn-wa btn-xs" data-wa-kind="item" data-wa-id="${esc(it.id)}" title="إرسال الصورة بالواتساب">📲</button>` : ''}
                        ${canDeleteRecords() ? `<button type="button" class="btn btn-danger-outline btn-xs" data-rec-item-del="${it.id}" title="حذف الصنف">🗑 حذف</button>` : ''}
                      </div>
                    </td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>`}
      </div>
    `;

    el.querySelector('#rec-home-btn').onclick = () => go('home');
    el.querySelectorAll('[data-rec-mode]').forEach((btn) => {
      btn.onclick = () => {
        receiveViewMode = btn.dataset.recMode;
        receiveOpenedInvoiceKey = null;
        renderReceiveItems(el);
      };
    });
    el.querySelectorAll('[data-rec-gf]').forEach((btn) => {
      btn.onclick = () => {
        receiveGroupFilter = btn.dataset.recGf;
        receiveOpenedInvoiceKey = null;
        renderReceiveItems(el);
      };
    });

    if (receiveViewMode === 'folders') {
      const fHost = el.querySelector('#rec-folders-host');
      const drawFolders = () => {
        const q = (receiveFolderSearch || '').trim().toLowerCase();
        const filtered = q
          ? allFolders.filter((f) => (f.supplierName || '').toLowerCase().includes(q) || (f.invoiceNo || '').toLowerCase().includes(q))
          : allFolders;
        if (!filtered.length) {
          fHost.innerHTML = `<div class="empty-state">${allFolders.length ? 'لا توجد فواتير مطابقة للبحث.' : 'لا توجد فواتير بأصناف في هذه المجموعة حالياً.'}</div>`;
          return;
        }
        fHost.innerHTML = `
          <div class="inv-folders-grid">
            ${filtered.map((f) => {
              const remTotal = f.items.reduce((s, i) => s + Number(i.remainingQty || 0), 0);
              const pendingItems = f.items.filter((i) => Number(i.remainingQty || 0) > 0).length;
              const isAllDone = remTotal === 0;
              return `
                <div class="inv-folder-card" style="cursor:pointer;${isAllDone ? 'border-color:var(--success-border);background:linear-gradient(180deg,#fff 0%,#f0fdf4 100%);' : ''}" data-rec-open="${esc(f.key)}">
                  <span class="inv-folder-icon" style="${isAllDone ? 'background:var(--success-bg);border-color:var(--success-border);color:var(--success);' : ''}">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>
                  </span>
                  <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:6px">
                    <span class="badge badge-red tabular">${esc(f.invoiceNo)}</span>
                    <span class="badge ${isAllDone ? 'badge-success' : 'badge-warning'}">${isAllDone ? '✓ مكتملة' : `متبقي ${fmtNum(pendingItems)} أصناف`}</span>
                  </div>
                  <span class="inv-folder-supplier">${esc(f.supplierName)}</span>
                  <span class="inv-folder-meta">
                    ${[...f.groupLabels].map((gl) => `<span class="group-badge">${esc(gl)}</span>`).join('')}
                    ${f.date ? `<span class="badge badge-neutral tabular">${esc(f.date)}</span>` : ''}
                    <span class="badge badge-orange tabular">${fmtNum(f.items.length)} أصناف</span>
                  </span>
                  <button type="button" class="btn ${isAllDone ? 'btn-outline' : 'btn-primary'} btn-sm" style="width:100%;margin-top:6px">فتح صور الأصناف (${fmtNum(f.items.length)})</button>
                </div>`;
            }).join('')}
          </div>`;
        fHost.querySelectorAll('[data-rec-open]').forEach((card) => {
          card.onclick = () => {
            receiveOpenedInvoiceKey = card.dataset.recOpen;
            renderReceiveItems(el);
            window.scrollTo({ top: 0, behavior: 'instant' });
          };
        });
      };
      const qInp = el.querySelector('#rec-folder-q');
      if (qInp) qInp.oninput = (e) => { receiveFolderSearch = e.target.value; drawFolders(); };
      const clr = el.querySelector('#rec-folder-clear');
      if (clr) clr.onclick = () => { receiveFolderSearch = ''; renderReceiveItems(el); };
      drawFolders();
    } else {
      bindReceiveActions(el);
      bindZoom(el);
    }
  }

  let returnFilterTab = 'pending'; // pending | loaded | all

  function renderAddReturn(el) {
    let returnPhoto = '';
    const supplierOpts = getSuppliers().map((s) => `<option value="${esc(s)}"></option>`).join('');
    const pendingRets = getPendingReturns();
    const overdueRets = getOverdueReturns();
    const loadedRets = (state.returns || []).filter((r) => isReturnLoaded(r));
    const shownRets = returnFilterTab === 'pending'
      ? pendingRets
      : (returnFilterTab === 'loaded' ? loadedRets : (state.returns || []));

    el.innerHTML = `
      ${pendingRets.length > 0 ? `
        <div class="motiv-banner returns">
          <div class="motiv-banner-text">
            <strong>⚠ تنبيه يومي بالمرتجعات غير المحمّلة للمورد</strong>
            <span>لديك <strong>${fmtNum(pendingRets.length)}</strong> مرتجع لم يُحمّل للمورد بعد${overdueRets.length > 0 ? ` — منها <strong>${fmtNum(overdueRets.length)} متأخرة ليوم أو أكثر!</strong>` : ' (مسجلة اليوم).'}</span>
          </div>
          ${('Notification' in window && Notification.permission === 'default') ? `<button type="button" class="btn btn-outline btn-xs" id="ret-notif-btn">تفعيل تنبيهات الجوال</button>` : ''}
        </div>` : ''}

      <div class="panel">
        <div class="panel-header">
          <h3 class="panel-title">2- إضافة مردود للمورد</h3>
          <button type="button" class="btn btn-outline btn-sm" id="ret-home-btn">← الرئيسية</button>
        </div>
        <div class="panel-body">
          <form id="return-form" class="form-grid-2">
            <div class="input-group form-full">
              <label for="ret-item-link">ربط بصنف من المخزون (اختياري — للتعبئة التلقائية)</label>
              <select id="ret-item-link" class="form-control">
                <option value="">— إدخال حر بدون ربط بصنف —</option>
                ${state.items.map((it) => `<option value="${it.id}">#${esc(it.itemNo)} ${esc(it.name)} — ${esc(it.supplierName)} (المتبقي: ${it.remainingQty})</option>`).join('')}
              </select>
            </div>
            <div class="input-group">
              <label for="ret-supplier">اسم التاجر / المورد *</label>
              <input id="ret-supplier" list="ret-sup-list" class="form-control" placeholder="اكتب اسم التاجر أو المورد" required />
              <datalist id="ret-sup-list">${supplierOpts}</datalist>
            </div>
            <div class="input-group">
              <label for="ret-itemname">اسم الصنف (اختياري)</label>
              <input id="ret-itemname" class="form-control" placeholder="مثال: طقم أكواب / بنطلون" />
            </div>
            <div class="input-group">
              <label for="ret-barcode">رقم الباركود *</label>
              <div style="display:flex;gap:8px;align-items:center">
                <input id="ret-barcode" class="form-control tabular" dir="ltr" style="text-align:right;flex:1" placeholder="امسح أو اكتب رقم الباركود" required />
                <button type="button" class="btn btn-orange btn-sm" id="ret-scan-btn" style="height:44px;white-space:nowrap">📷 مسح</button>
              </div>
            </div>
            <div class="input-group">
              <label for="ret-qty">الكمية المردودة *</label>
              <input id="ret-qty" type="number" min="1" step="1" class="form-control tabular" placeholder="أدخل كمية المرتجع" required />
            </div>
            <div class="input-group">
              <label for="ret-reason">سبب الإرجاع *</label>
              <select id="ret-reason" class="form-control">
                ${RETURN_REASONS.map((r) => `<option value="${esc(r)}">${esc(r)}</option>`).join('')}
              </select>
            </div>
            <div class="input-group">
              <label for="ret-details">تفاصيل إضافية (اختياري)</label>
              <input id="ret-details" class="form-control" placeholder="اكتب توضيحاً أو ملاحظة حول المرتجع" />
            </div>
            <div class="input-group form-full">
              <label>صورة الصنف المردود (اختياري)</label>
              <div class="photo-upload-box">
                <img id="ret-photo-prev" class="photo-upload-preview hidden" />
                <label class="file-btn">التقاط بالكاميرا<input type="file" accept="image/*" capture="environment" id="ret-cam" /></label>
                <label class="file-btn">اختيار من المعرض<input type="file" accept="image/*" id="ret-file" /></label>
                <button type="button" class="btn btn-danger-outline btn-sm hidden" id="ret-photo-del">حذف الصورة</button>
              </div>
            </div>
            <div class="input-group form-full hidden" id="ret-deduct-wrap">
              <label style="display:flex;align-items:center;gap:8px;cursor:pointer">
                <input type="checkbox" id="ret-deduct" checked style="width:18px;height:18px;accent-color:var(--brand-red)" />
                <span>خصم كمية المرتجع من المخزون المتبقي مباشرة</span>
              </label>
            </div>
            <div class="form-full">
              <button type="submit" class="btn btn-primary btn-lg" style="width:100%">حفظ الصنف المردود وتفعيل المتابعة اليومية</button>
            </div>
          </form>
        </div>
      </div>

      <div class="inv-status-tabs">
        <button type="button" class="inv-status-tab ${returnFilterTab === 'pending' ? 'active-pending' : ''}" data-ret-tab="pending" style="${returnFilterTab === 'pending' ? 'background:linear-gradient(135deg,#dc2626,#991b1b);' : ''}">
          <span>لم تُحمّل للمورد</span>
          <span class="inv-status-count tabular">${fmtNum(pendingRets.length)}</span>
        </button>
        <button type="button" class="inv-status-tab ${returnFilterTab === 'loaded' ? 'active-received' : ''}" data-ret-tab="loaded" style="${returnFilterTab === 'loaded' ? 'background:linear-gradient(135deg,#059669,#047857);' : ''}">
          <span>تم التحميل للمورد</span>
          <span class="inv-status-count tabular">${fmtNum(loadedRets.length)}</span>
        </button>
        <button type="button" class="inv-status-tab ${returnFilterTab === 'all' ? 'active-received' : ''}" data-ret-tab="all">
          <span>الكل</span>
          <span class="inv-status-count tabular">${fmtNum((state.returns || []).length)}</span>
        </button>
      </div>

      <div class="panel">
        <div class="panel-header"><h3 class="panel-title">سجل المردودات (${shownRets.length})</h3></div>
        ${shownRets.length === 0 ? `<div class="empty-state">لا توجد مرتجعات في هذا القسم حالياً.</div>` : `
          <div class="table-wrap">
            <table>
              <thead><tr><th>الصورة</th><th>التاجر / الصنف</th><th>الباركود</th><th>الكمية</th><th>سبب الإرجاع</th><th>حالة التحميل للمورد</th><th>إجراء</th></tr></thead>
              <tbody>
                ${shownRets.map((r) => {
                  const loaded = isReturnLoaded(r);
                  const d = daysSince(r.createdAt);
                  const ageBadge = loaded
                    ? `<span class="badge badge-success">✓ تم التحميل للمورد</span>`
                    : (d >= 1
                      ? `<span class="timer-pill urgent">⚠ متأخر ${fmtNum(d)} ${d === 1 ? 'يوم' : 'أيام'}</span>`
                      : `<span class="timer-pill warn">مسجل اليوم — لم يُحمّل</span>`);
                  return `
                  <tr>
                    <td>${r.itemPhoto ? `<img src="${esc(r.itemPhoto)}" class="item-thumb-sm" data-zoom="${esc(r.itemPhoto)}" data-cap="${esc(r.itemName || r.supplierName)}" />` : `<div class="item-thumb-ph">بدون</div>`}</td>
                    <td><strong>${esc(r.supplierName || '—')}</strong>${r.itemName ? `<div class="muted" style="font-size:11.5px">${esc(r.itemName)}</div>` : ''}<div class="muted" style="font-size:11px">${fmtDT(r.createdAt)}</div></td>
                    <td class="tabular" dir="ltr" style="text-align:center">${r.barcode ? `<span class="badge badge-neutral">${esc(r.barcode)}</span>` : '—'}</td>
                    <td class="tabular"><span class="badge badge-orange">${fmtNum(r.qty)}</span></td>
                    <td>${esc(r.reason)}${r.details ? `<div class="muted" style="font-size:11.5px">${esc(r.details)}</div>` : ''}</td>
                    <td style="white-space:nowrap">${ageBadge}${loaded && r.handedOverByName ? `<div class="muted" style="font-size:10.5px">${esc(r.handedOverByName)} · ${fmtDT(r.handedOverAt)}</div>` : ''}</td>
                    <td>
                      <div style="display:flex;flex-wrap:wrap;gap:5px;align-items:center">
                        <button type="button" class="btn ${loaded ? 'btn-outline' : 'btn-success'} btn-xs" data-ret-handover="${r.id}">
                          ${loaded ? 'إرجاع لمعلّق' : '✓ تم التحميل للمورد'}
                        </button>
                        ${canDeleteRecords() ? `<button type="button" class="btn btn-danger-outline btn-xs" data-ret-del="${r.id}" title="حذف المرتجع">🗑 حذف</button>` : ''}
                      </div>
                    </td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>`}
      </div>
    `;

    bindZoom(el);
    el.querySelector('#ret-home-btn').onclick = () => go('home');
    el.querySelectorAll('[data-ret-del]').forEach((b) => {
      b.onclick = () => confirmDeleteReturn(b.dataset.retDel, () => renderAddReturn(el));
    });
    const nb = el.querySelector('#ret-notif-btn');
    if (nb && 'Notification' in window) {
      nb.onclick = async () => {
        try {
          const perm = await Notification.requestPermission();
          toast(perm === 'granted' ? 'تم تفعيل تنبيهات الجوال للمرتجعات اليومية' : 'لم يتم منح إذن التنبيهات', perm === 'granted' ? 'success' : 'warning');
          nb.remove();
        } catch {}
      };
    }

    const linkSel = el.querySelector('#ret-item-link');
    const supInp = el.querySelector('#ret-supplier');
    const nameInp = el.querySelector('#ret-itemname');
    const bcInp = el.querySelector('#ret-barcode');
    const deductWrap = el.querySelector('#ret-deduct-wrap');
    const pv = el.querySelector('#ret-photo-prev');
    const delBtn = el.querySelector('#ret-photo-del');

    linkSel.onchange = () => {
      const it = state.items.find((x) => x.id === linkSel.value);
      deductWrap.classList.toggle('hidden', !it);
      if (it) {
        if (!supInp.value.trim()) supInp.value = it.supplierName || '';
        if (!nameInp.value.trim()) nameInp.value = it.name || '';
        if (it.photo && !returnPhoto) {
          pv.src = it.photo;
          pv.classList.remove('hidden');
          delBtn.classList.remove('hidden');
        }
      }
    };

    el.querySelector('#ret-scan-btn').onclick = () => {
      openBarcodeScannerModal((code) => {
        bcInp.value = normDigits(code);
        toast(`تم قراءة الباركود: ${bcInp.value}`, 'success');
      });
    };

    const onFile = async (e) => {
      const f = e.target.files?.[0]; if (!f) return;
      returnPhoto = await compressImg(f, 540, 0.76);
      pv.src = returnPhoto;
      pv.classList.remove('hidden');
      delBtn.classList.remove('hidden');
    };
    el.querySelector('#ret-cam').onchange = onFile;
    el.querySelector('#ret-file').onchange = onFile;
    delBtn.onclick = () => {
      returnPhoto = '';
      pv.src = '';
      pv.classList.add('hidden');
      delBtn.classList.add('hidden');
    };

    el.querySelectorAll('[data-ret-tab]').forEach((b) => {
      b.onclick = () => { returnFilterTab = b.dataset.retTab; renderAddReturn(el); };
    });

    el.querySelectorAll('[data-ret-handover]').forEach((b) => {
      b.onclick = async () => {
        const r = state.returns.find((x) => x.id === b.dataset.retHandover);
        if (!r) return;
        const now = new Date().toISOString();
        if (isReturnLoaded(r)) {
          r.handoverStatus = 'pending';
          r.handedOverAt = '';
          r.handedOverByName = '';
          toast('تم إرجاع المرتجع إلى قائمة «لم تُحمّل للمورد»', 'warning');
        } else {
          r.handoverStatus = 'loaded';
          r.handedOverAt = now;
          r.handedOverByName = currentUser.name;
          toast(`تم تأكيد تحميل المرتجع للتاجر «${r.supplierName}» ✓`, 'success');
        }
        r.updatedAt = now;
        queueOp(`تحديث حالة تحميل مرتجع: ${r.supplierName} (${r.barcode || ''})`);
        await persistState();
        renderAddReturn(el);
      };
    });

    el.querySelector('#return-form').onsubmit = async (e) => {
      e.preventDefault();
      const it = linkSel.value ? state.items.find((x) => x.id === linkSel.value) : null;
      const supplierName = supInp.value.trim();
      const itemName = nameInp.value.trim() || (it ? it.name : `صنف باركود ${normDigits(bcInp.value).trim()}`);
      const barcode = normDigits(bcInp.value).trim();
      const qty = Math.floor(Number(normDigits(el.querySelector('#ret-qty').value)));
      if (!supplierName) { toast('أدخل اسم التاجر / المورد', 'warning'); return supInp.focus(); }
      if (!barcode) { toast('رقم الباركود إجباري للمرتجع', 'warning'); return bcInp.focus(); }
      if (!qty || qty <= 0) { toast('أدخل كمية صحيحة للمرتجع', 'warning'); return el.querySelector('#ret-qty').focus(); }

      const deduct = Boolean(it && el.querySelector('#ret-deduct').checked);
      if (deduct && qty > it.remainingQty) {
        return toast(`الكمية المردودة أكبر من المتبقي في المخزون (${it.remainingQty})`, 'error');
      }
      const now = new Date().toISOString();
      if (deduct && it) {
        it.remainingQty -= qty;
        it.returnedQty = (it.returnedQty || 0) + qty;
        it.updatedAt = now;
      }
      const reason = el.querySelector('#ret-reason').value;
      const details = el.querySelector('#ret-details').value.trim();
      state.returns.unshift({
        id: uid('rt'),
        itemId: it ? it.id : '',
        itemNo: it ? it.itemNo : '',
        itemName,
        barcode,
        itemPhoto: returnPhoto || (it ? it.photo : '') || '',
        supplierName,
        invoiceNo: it ? it.invoiceNo : '',
        groupId: it ? (it.groupId || '') : '',
        groupName: it ? (it.groupName || '') : '',
        qty,
        reason,
        details,
        deductedFromStock: deduct,
        handoverStatus: 'pending',
        handedOverAt: '',
        handedOverByName: '',
        byName: currentUser.name,
        createdAt: now,
        updatedAt: now,
      });
      queueOp(`مرتجع ${qty} من ${itemName} (${supplierName}) — باركود ${barcode}`);
      await persistState();
      returnFilterTab = 'pending';
      toast('تم تسجيل المرتجع وتفعيل التنبيه اليومي لحين تحميله للمورد', 'success');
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
            ${PERMISSIONS.filter((p) => !p.reportItem).map((p) => {
              const checked = role.permissions.includes(p.key);
              return `
                <label class="perm-card ${checked ? 'checked' : ''} ${p.sensitive ? 'sensitive' : ''}">
                  <span>${esc(p.label)}</span>
                  <input type="checkbox" data-toggle-perm="${p.key}" ${checked ? 'checked' : ''} />
                </label>`;
            }).join('')}
          </div>

          <div style="margin-top:14px;padding:12px;border-radius:14px;border:1.5px solid #93c5fd;background:#f8fbff">
            <div style="font-size:13px;font-weight:800;color:#1d4ed8;margin-bottom:8px">📊 صلاحيات التقارير التفصيلية (اختر التقارير المسموح بهذه الصفة فقط):</div>
            <div class="perm-grid">
              ${PERMISSIONS.filter((p) => p.reportItem).map((p) => {
                const checked = role.permissions.includes(p.key);
                return `
                  <label class="perm-card ${checked ? 'checked' : ''}">
                    <span>${esc(p.label)}</span>
                    <input type="checkbox" data-toggle-perm="${p.key}" ${checked ? 'checked' : ''} />
                  </label>`;
              }).join('')}
            </div>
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
      const now = new Date().toISOString();
      role.permissions = checked;
      role.updatedAt = now;
      const roleUsers = state.users.filter((u) => u.roleId === role.id);
      let appliedCnt = 0;
      if (roleUsers.length && confirm(`هل تريد تطبيق هذه الصلاحيات الجديدة فوراً على جميع المستخدمين الحاليين ضمن «${role.name}» (${fmtNum(roleUsers.length)} مستخدم)؟`)) {
        for (const u of roleUsers) {
          u.permissions = [...checked];
          u.viewInvoicesExplicit = true;
          u.evalPermExplicit = true;
          u.updatedAt = now;
          if (currentUser && currentUser.id === u.id) currentUser = u;
          appliedCnt += 1;
        }
      }
      queueOp(`تحديث صلاحيات: ${role.name}${appliedCnt ? ` (${appliedCnt} مستخدم)` : ''}`);
      await persistState();
      renderTopNav();
      toast(appliedCnt ? `تم حفظ صلاحيات «${role.name}» وتطبيقها على ${fmtNum(appliedCnt)} مستخدم ✓` : `تم حفظ صلاحيات «${role.name}» بنجاح`, 'success');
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

  /* ---------- TOP OPTION 4: التقارير (6 Sub-Tabs — Strictly Per-Report Permissions) ---------- */
  function renderReports(mc) {
    const allowedTabs = getAllowedReportTabs();
    if (!allowedTabs.length) {
      mc.innerHTML = `<div class="panel"><div class="empty-state">لا توجد تقارير مفعّلة لهذا الحساب — يمكنك تفعيل أي تقرير محدد من «المستخدمون والصلاحيات».</div></div>`;
      return;
    }
    if (!allowedTabs.includes(reportTab)) reportTab = allowedTabs[0];

    const canStock = allowedTabs.includes('stock');
    const canRecRep = allowedTabs.includes('rec_status');
    const canInvRep = allowedTabs.includes('invoices');
    const canRetRep = allowedTabs.includes('returns');
    const canEntryRep = allowedTabs.includes('entry_status');
    const canMonthlyRep = allowedTabs.includes('monthly');

    mc.innerHTML = `
      ${allowedTabs.length > 1 ? `
        <div class="sub-tabs">
          ${canStock ? `<button type="button" class="sub-tab-btn ${reportTab === 'stock' ? 'active' : ''}" data-rep="stock">1- تقرير المخزون</button>` : ''}
          ${canRecRep ? `<button type="button" class="sub-tab-btn ${reportTab === 'rec_status' ? 'active' : ''}" data-rep="rec_status">2- الأصناف المستلمة وغير المستلمة</button>` : ''}
          ${canInvRep ? `<button type="button" class="sub-tab-btn ${reportTab === 'invoices' ? 'active' : ''}" data-rep="invoices">3- الفواتير مع صور الأصناف PDF</button>` : ''}
          ${canRetRep ? `<button type="button" class="sub-tab-btn ${reportTab === 'returns' ? 'active' : ''}" data-rep="returns">4- تقرير المردودات</button>` : ''}
          ${canEntryRep ? `<button type="button" class="sub-tab-btn ${reportTab === 'entry_status' ? 'active' : ''}" data-rep="entry_status">5- الفواتير المشتغلة وغير المشتغلة</button>` : ''}
          ${canMonthlyRep ? `<button type="button" class="sub-tab-btn ${reportTab === 'monthly' ? 'active' : ''}" data-rep="monthly">6- التقرير الشهري الموحد</button>` : ''}
        </div>` : ''}
      <div id="rep-body"></div>
    `;
    mc.querySelectorAll('[data-rep]').forEach((b) => {
      b.onclick = () => { reportTab = b.dataset.rep; renderReports(mc); };
    });

    const rb = mc.querySelector('#rep-body');
    if (reportTab === 'monthly' && canMonthlyRep) renderReportMonthlyUnified(rb);
    else if (reportTab === 'stock' && canStock) renderReportStock(rb);
    else if (reportTab === 'rec_status' && canRecRep) renderReportRecStatus(rb);
    else if (reportTab === 'invoices' && canInvRep) renderReportInvoices(rb);
    else if (reportTab === 'entry_status' && canEntryRep) renderReportEntryStatus(rb);
    else if (reportTab === 'returns' && canRetRep) renderReportReturns(rb);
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
            <thead><tr><th>الصنف</th><th>اسم المورد</th><th>الواصل</th><th>المستلم</th><th>المردود</th><th>المتبقي بالمخزون</th>${canCost ? '<th>التكلفة</th><th>قيمة المتبقي</th>' : ''}<th>صورة الصنف</th>${canDeleteRecords() ? '<th>حذف</th>' : ''}</tr></thead>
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
                  ${canDeleteRecords() ? `<td><button type="button" class="btn btn-danger-outline btn-xs" data-rs-del="${it.id}">🗑 حذف</button></td>` : ''}
                </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>`;
    el.querySelector('#rs-q').oninput = (e) => { stockSearch = e.target.value; renderReportStock(el); };
    el.querySelector('#rs-pdf').onclick = () => printStockPDF(list);
    el.querySelectorAll('[data-rs-del]').forEach((b) => {
      b.onclick = () => confirmDeleteItem(b.dataset.rsDel, () => renderReportStock(el));
    });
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
            <thead><tr><th>الصنف</th><th>صورة الصنف</th><th>اسم المورد</th><th>الواصل للمخازن</th><th>المستلم</th><th>المتبقي بالمخزن</th><th>الحالة</th>${canDeleteRecords() ? '<th>حذف</th>' : ''}</tr></thead>
            <tbody>
              ${list.length === 0 ? `<tr><td colspan="${canDeleteRecords() ? 8 : 7}" class="empty-state">لا توجد أصناف في هذا البند.</td></tr>` : list.map((it) => {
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
                    ${canDeleteRecords() ? `<td><button type="button" class="btn btn-danger-outline btn-xs" data-rrs-item-del="${it.id}">🗑 حذف</button></td>` : ''}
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
              <thead><tr><th>الصنف</th><th>المورد</th><th>الكمية المستلمة</th><th>المستلم بواسطة</th><th>التاريخ والوقت</th>${canDeleteRecords() ? '<th>حذف</th>' : ''}</tr></thead>
              <tbody>
                ${state.receipts.map((r) => `
                  <tr>
                    <td><strong>${esc(r.itemName)}</strong></td>
                    <td>${esc(r.supplierName)}</td>
                    <td class="tabular"><span class="badge badge-success">-${fmtNum(r.qty)}</span></td>
                    <td>${esc(r.byName)}</td>
                    <td style="font-size:12px">${fmtDT(r.createdAt)}</td>
                    ${canDeleteRecords() ? `<td><button type="button" class="btn btn-danger-outline btn-xs" data-rrs-rc-del="${r.id}">🗑 حذف</button></td>` : ''}
                  </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>` : ''}
    `;

    el.querySelectorAll('[data-sf]').forEach((b) => {
      b.onclick = () => { recStatusFilter = b.dataset.sf; renderReportRecStatus(el); };
    });
    el.querySelectorAll('[data-rrs-item-del]').forEach((b) => {
      b.onclick = () => confirmDeleteItem(b.dataset.rrsItemDel, () => renderReportRecStatus(el));
    });
    el.querySelectorAll('[data-rrs-rc-del]').forEach((b) => {
      b.onclick = () => confirmDeleteReceipt(b.dataset.rrsRcDel, () => renderReportRecStatus(el));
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
    const pendCnt = getPendingReturns().length;
    el.innerHTML = `
      <div class="panel">
        <div class="panel-header">
          <div style="display:flex;align-items:center;flex-wrap:wrap;gap:8px">
            <h3 class="panel-title">تقرير المردودات وأسباب المرتجع (${state.returns.length})</h3>
            ${pendCnt > 0 ? `<span class="badge badge-red">لم تُحمّل للمورد: ${fmtNum(pendCnt)}</span>` : '<span class="badge badge-success">جميع المرتجعات محمّلة</span>'}
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="ret-pdf-btn">طباعة PDF مع الصور</button>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>الصنف</th><th>الباركود</th><th>صورة الصنف</th><th>اسم التاجر</th><th>الكمية</th><th>أسباب المرتجع</th><th>التحميل للمورد</th><th>بواسطة / التاريخ</th>${canDeleteRecords() ? '<th>حذف</th>' : ''}</tr></thead>
            <tbody>
              ${state.returns.length === 0 ? `<tr><td colspan="${canDeleteRecords() ? 9 : 8}" class="empty-state">لا توجد أصناف مردودة مسجلة</td></tr>` : state.returns.map((r) => {
                const loaded = isReturnLoaded(r);
                const d = daysSince(r.createdAt);
                const stBadge = loaded
                  ? '<span class="badge badge-success">✓ تم التحميل</span>'
                  : (d >= 1 ? `<span class="timer-pill urgent">متأخر ${fmtNum(d)} ${d === 1 ? 'يوم' : 'أيام'}</span>` : '<span class="timer-pill warn">لم يُحمّل بعد</span>');
                return `
                <tr>
                  <td>${r.itemNo ? `<span class="badge badge-neutral">#${esc(r.itemNo)}</span> ` : ''}<strong>${esc(r.itemName)}</strong></td>
                  <td class="tabular" dir="ltr">${r.barcode ? `<span class="badge badge-neutral">${esc(r.barcode)}</span>` : '—'}</td>
                  <td>${r.itemPhoto ? `<img src="${esc(r.itemPhoto)}" class="item-thumb-sm" data-zoom="${esc(r.itemPhoto)}" data-cap="${esc(r.itemName)}" />` : '—'}</td>
                  <td>${esc(r.supplierName)}</td>
                  <td class="tabular"><span class="badge badge-orange">${fmtNum(r.qty)}</span></td>
                  <td><strong>${esc(r.reason)}</strong>${r.details ? `<div class="muted" style="font-size:11.5px">${esc(r.details)}</div>` : ''}</td>
                  <td style="white-space:nowrap">${stBadge}</td>
                  <td style="font-size:12px">${esc(r.byName || '')}<div class="muted">${fmtDT(r.createdAt)}</div></td>
                  ${canDeleteRecords() ? `<td><button type="button" class="btn btn-danger-outline btn-xs" data-rr-del="${r.id}">🗑 حذف</button></td>` : ''}
                </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
    el.querySelector('#ret-pdf-btn').onclick = () => printReturnsPDF();
    el.querySelectorAll('[data-rr-del]').forEach((b) => {
      b.onclick = () => confirmDeleteReturn(b.dataset.rrDel, () => renderReportReturns(el));
    });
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
                    <td class="tabular" style="white-space:nowrap">${esc(inv.date)}</td>
                    <td class="tabular">${fmtNum(inv.cartons || 0)}</td>
                    <td class="tabular">${fmtNum(itemsCount)}</td>
                    <td>${isDone ? '<span class="badge badge-success">✓ مشتغلة</span>' : '<span class="badge badge-warning">غير مشتغلة</span>'}</td>
                    <td style="font-size:12px">${isDone && inv.entryDoneByName ? `${esc(inv.entryDoneByName)}${inv.entryDoneAt ? `<div class="muted">${fmtDT(inv.entryDoneAt)}</div>` : ''}` : '—'}</td>
                    <td>
                      <div style="display:flex;gap:5px;flex-wrap:wrap">
                        <button type="button" class="btn btn-outline btn-xs" data-es-open="${inv.id}">فتح</button>
                        ${canDeleteRecords() ? `<button type="button" class="btn btn-danger-outline btn-xs" data-es-del="${inv.id}">🗑 حذف</button>` : ''}
                      </div>
                    </td>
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
    el.querySelectorAll('[data-es-del]').forEach((b) => {
      b.onclick = () => openDeleteInvoiceModal(b.dataset.esDel, () => renderReportEntryStatus(el));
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

  async function printHTML(html, pdfTitle = '', opts = {}) {
    const safeTitle = sanitizePdfName(pdfTitle);
    // Set title immediately so iOS Safari Print Preview & Share Sheet always pick it up
    if (safeTitle) {
      if (activePdfTitleRestoreTimer) { clearTimeout(activePdfTitleRestoreTimer); activePdfTitleRestoreTimer = null; }
      document.title = safeTitle;
    }

    let dynPage = document.getElementById('dynamic-print-page');
    if (opts && (opts.pageCss || (opts.thermal && opts.w && opts.h))) {
      if (!dynPage) {
        dynPage = document.createElement('style');
        dynPage.id = 'dynamic-print-page';
        document.head.appendChild(dynPage);
      }
      dynPage.textContent = opts.pageCss
        ? opts.pageCss
        : `@media print { @page { size: ${opts.w}mm ${opts.h}mm; margin: 0 !important; } html, body { margin: 0 !important; padding: 0 !important; background: #fff !important; } }`;
    } else if (dynPage) {
      dynPage.textContent = '';
    }

    const sh = document.getElementById('print-sheet');
    sh.classList.toggle('is-thermal-print', Boolean(opts && opts.thermal));
    sh.classList.toggle('is-offer-print', Boolean(opts && opts.offer));
    sh.innerHTML = html;
    const imgs = [...sh.querySelectorAll('img')];
    const svgHrefs = [...new Set([...sh.querySelectorAll('image')].map((el) => el.getAttribute('href') || el.getAttribute('xlink:href')).filter(Boolean))];
    await Promise.all([
      ...imgs.map((i) => i.complete ? Promise.resolve() : new Promise((res) => { i.onload = res; i.onerror = res; })),
      ...svgHrefs.map((src) => new Promise((res) => { const im = new Image(); im.onload = res; im.onerror = res; im.src = src; })),
    ]);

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
        <thead><tr><th>الصنف</th><th>الباركود</th><th>التاجر</th><th>الكمية</th><th>أسباب المرتجع</th><th>حالة التحميل</th><th>الصورة</th><th>التاريخ</th></tr></thead>
        <tbody>
          ${state.returns.map((r) => `<tr><td><strong>${esc(r.itemName)}</strong></td><td>${esc(r.barcode || '—')}</td><td>${esc(r.supplierName)}</td><td>${fmtNum(r.qty)}</td><td>${esc(r.reason)} ${esc(r.details || '')}</td><td><strong>${isReturnLoaded(r) ? 'تم التحميل للمورد' : 'لم يُحمّل بعد'}</strong></td><td>${r.itemPhoto ? `<img src="${esc(r.itemPhoto)}" class="pdf-img"/>` : '—'}</td><td>${fmtDT(r.createdAt)}</td></tr>`).join('')}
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

  function printRequestedItemsPDF(list) {
    printHTML(`
      ${pdfHead('تقرير الأصناف المطلوبة للأقسام')}
      <table class="pdf-tbl">
        <thead><tr><th>صورة الصنف</th><th>اسم الصنف المطلوب</th><th>المجموعة</th><th>رقم الوصف</th><th>الكمية</th><th>الحالة</th><th>الموظف / التاريخ</th></tr></thead>
        <tbody>
          ${list.map((it) => `<tr><td>${it.photo ? `<img src="${esc(it.photo)}" class="pdf-img"/>` : '—'}</td><td><strong>${esc(it.name)}</strong>${it.note ? `<div style="font-size:10px;color:#555">${esc(it.note)}</div>` : ''}</td><td>${esc(getGroupLabel(it) || it.section || '—')}</td><td>${esc(it.descNo || '—')}</td><td>${fmtNum(it.qty || 1)}</td><td><strong>${it.status === 'done' ? 'تم التوفير' : (it.status === 'unavailable' ? 'غير متوفرة في المخازن' : 'قيد الطلب')}</strong></td><td>${esc(it.createdByName || '')}${it.createdAt ? `<div style="font-size:10px;color:#555">${fmtDT(it.createdAt)}</div>` : ''}</td></tr>`).join('')}
        </tbody>
      </table>
      <div class="pdf-footer"><span>مشرف القسم: ______________</span><span>أمين المخازن: ______________</span><span>المدير: ______________</span></div>
    `, `الأصناف المطلوبة - ${todayISO()}`);
  }

  function printBarcodesPDF(list) {
    const labels = [];
    for (const it of list) {
      const count = Math.min(100, Math.max(1, Math.floor(Number(it.copies) || 1)));
      const svg = generateBarcodeSVG(it.barcode, { height: 48, barW: 2, showText: true });
      for (let i = 0; i < count; i++) {
        labels.push(`<div class="pdf-barcode-label">
          ${it.photo ? `<img src="${esc(it.photo)}" class="pdf-barcode-img"/>` : ''}
          ${it.name ? `<div class="pdf-barcode-name">${esc(it.name)}</div>` : ''}
          <div class="pdf-barcode-svg">${svg}</div>
        </div>`);
      }
    }
    printHTML(`
      ${pdfHead(`قسم طباعة البراكيد (${fmtNum(labels.length)} ملصق)`)}
      <div class="pdf-barcode-grid">${labels.join('')}</div>
    `, `طباعة البراكيد - ${todayISO()}`);
  }

  function printBarcodesThermal(list) {
    const sz = getThermalSize();
    const showDate = thermalPrefs.showDate;
    const labels = [];
    for (const it of list) {
      const count = Math.min(100, Math.max(1, Math.floor(Number(it.copies) || 1)));
      const one = buildThermalLabelHTML(it, { w: sz.w, h: sz.h, showDate, isPreview: false });
      for (let i = 0; i < count; i++) labels.push(one);
    }
    if (!labels.length) return toast('لا توجد باركودات للطباعة', 'warning');
    printHTML(labels.join(''), `ملصق باركود - ${todayISO()}`, { thermal: true, w: sz.w, h: sz.h });
  }

  /* ==========================================================================
     v36: 11- تقييم الأداء + لوحة التحكم + شاشة «متميزين فرصة» الكبيرة
     ========================================================================== */
  let starsShowCriteria = true;
  try { starsShowCriteria = localStorage.getItem('forsah_stars_show_crit') !== '0'; } catch {}

  function ensureEvalState() {
    if (!state.evalConfig || typeof state.evalConfig !== 'object') {
      state.evalConfig = { period: 'weekly', scoreMode: 'cumulative', workDays: 7, startDate: '', updatedAt: '' };
    }
    if (!state.evalConfig.scoreMode) state.evalConfig.scoreMode = 'cumulative';
    if (!state.evalConfig.workDays) state.evalConfig.workDays = 7;
    if (!Array.isArray(state.evalSupervisors)) state.evalSupervisors = [];
    if (!Array.isArray(state.evalEmployees)) state.evalEmployees = [];
    if (!Array.isArray(state.evalCriteria)) state.evalCriteria = [];
    if (!Array.isArray(state.evaluations)) state.evaluations = [];
    if (!Array.isArray(state.deletedEvalSupIds)) state.deletedEvalSupIds = [];
    if (!Array.isArray(state.deletedEvalEmpIds)) state.deletedEvalEmpIds = [];
    if (!Array.isArray(state.deletedEvalCritIds)) state.deletedEvalCritIds = [];
    if (!Array.isArray(state.deletedEvalIds)) state.deletedEvalIds = [];
  }

  function getEvalScoreMode() {
    ensureEvalState();
    const p = state.evalConfig.period || 'weekly';
    if (p !== 'weekly') return 'average';
    return state.evalConfig.scoreMode === 'average' ? 'average' : 'cumulative';
  }

  function getEvalWorkDays() {
    ensureEvalState();
    return Number(state.evalConfig.workDays) === 6 ? 6 : 7;
  }

  function shortCritLabel(name) {
    const s = String(name || '').trim();
    return s.length > 18 ? `${s.slice(0, 17)}…` : s;
  }

  function buildCriteriaChipsHTML(criteriaStats = []) {
    if (!Array.isArray(criteriaStats) || !criteriaStats.length) return '';
    return criteriaStats.map((cs) => {
      const cls = cs.pct >= 85 ? 'good' : (cs.pct >= 70 ? 'mid' : 'fail');
      return `<span class="crit-chip ${cls}" title="${esc(cs.name)}: ${cs.pct}%">${esc(shortCritLabel(cs.name))} <strong class="tabular">${cs.pct}%</strong>${cs.pct < 70 ? ' ⚠' : ''}</span>`;
    }).join('');
  }

  function getActiveEvalCriteria() {
    ensureEvalState();
    return state.evalCriteria
      .filter((c) => c && c.active !== false)
      .sort((a, b) => (Number(a.order || 0) - Number(b.order || 0)) || String(a.createdAt || '').localeCompare(String(b.createdAt || '')));
  }

  function getCritMaxScore(count) {
    if (!count || count <= 0) return 0;
    return Math.round((100 / count) * 100) / 100;
  }

  function fmtCritPts(n) {
    const num = Number(n || 0);
    return Number.isInteger(num) ? String(num) : num.toFixed(2).replace(/\.?0+$/, '');
  }

  function getEvalPeriodWindow() {
    ensureEvalState();
    const period = state.evalConfig.period || 'weekly'; // weekly (default) | daily | monthly
    const now = new Date();
    const isoOf = (dt) => {
      const p = (v) => String(v).padStart(2, '0');
      return `${dt.getFullYear()}-${p(dt.getMonth() + 1)}-${p(dt.getDate())}`;
    };
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    let start = new Date(today);
    let end = new Date(today);
    let label = 'الأسبوعي';

    if (period === 'daily') {
      label = 'اليومي';
      start = new Date(today);
      end = new Date(today);
    } else if (period === 'monthly') {
      label = 'الشهري';
      start = new Date(today.getFullYear(), today.getMonth(), 1);
      end = new Date(today.getFullYear(), today.getMonth() + 1, 0);
    } else {
      label = 'الأسبوعي';
      // Yemen week starts Saturday (getDay()===6 -> offset 0, Sun=0 -> offset 1, ..., Fri=5 -> offset 6)
      const customStart = state.evalConfig.startDate;
      if (customStart && /^\d{4}-\d{2}-\d{2}$/.test(customStart)) {
        const [sy, sm, sd] = customStart.split('-').map(Number);
        const anchor = new Date(sy, sm - 1, sd);
        const diffDays = Math.floor((today - anchor) / 86400000);
        const cycleIdx = diffDays >= 0 ? Math.floor(diffDays / 7) : 0;
        start = new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate() + cycleIdx * 7);
        end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6);
      } else {
        const satOffset = (today.getDay() + 1) % 7;
        start = new Date(today.getFullYear(), today.getMonth(), today.getDate() - satOffset);
        end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6);
      }
    }

    const totalDays = Math.max(1, Math.floor((end - start) / 86400000) + 1);
    const elapsedDays = Math.max(1, Math.min(totalDays, Math.floor((today - start) / 86400000) + 1));
    const remainingDays = Math.max(0, Math.floor((end - today) / 86400000));
    return {
      period,
      label,
      startISO: isoOf(start),
      endISO: isoOf(end),
      totalDays,
      elapsedDays,
      remainingDays,
    };
  }

  function getSupervisorGroupsForUser(u = currentUser) {
    ensureEvalState();
    if (!u) return [];
    if (hasPerm('eval_admin')) return null; // unrestricted
    const linked = state.evalSupervisors.filter((s) => s.active !== false && s.userId === u.id && s.groupId).map((s) => s.groupId);
    const allowed = Array.isArray(u.allowedGroups) ? u.allowedGroups : [];
    const merged = [...new Set([...linked, ...allowed])];
    return merged.length ? merged : null;
  }

  function getVisibleEvalEmployees(groupId = 'all', respectUserScope = true) {
    ensureEvalState();
    let list = state.evalEmployees.filter((e) => e && e.active !== false);
    if (respectUserScope) {
      const scope = getSupervisorGroupsForUser();
      if (scope !== null) list = list.filter((e) => scope.includes(e.groupId));
    }
    if (groupId && groupId !== 'all') list = list.filter((e) => e.groupId === groupId);
    return list.sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'ar'));
  }

  function computeStarsLeaderboard(scopeGroupId = 'all') {
    ensureEvalState();
    const win = getEvalPeriodWindow();
    const scoreMode = getEvalScoreMode();
    const workDays = getEvalWorkDays();
    const maxTotal = scoreMode === 'cumulative' ? workDays * 100 : 100;
    const activeCriteria = getActiveEvalCriteria();

    const periodEvals = state.evaluations.filter((ev) => {
      if (!ev || !ev.date) return false;
      const d = String(ev.date).slice(0, 10);
      return d >= win.startISO && d <= win.endISO;
    });
    const emps = state.evalEmployees.filter((e) => e && e.active !== false && (scopeGroupId === 'all' || e.groupId === scopeGroupId));
    const map = new Map();
    const initRow = (base) => ({ ...base, sum: 0, count: 0, avg: 0, pct: 0, displayScore: 0, _crit: {} });
    for (const e of emps) {
      map.set(e.id, initRow({
        employeeId: e.id,
        name: e.name,
        groupId: e.groupId || '',
        groupName: e.groupName || (getGroupById(e.groupId)?.name || ''),
      }));
    }
    for (const ev of periodEvals) {
      if (scopeGroupId !== 'all' && ev.groupId !== scopeGroupId) continue;
      let row = map.get(ev.employeeId);
      if (!row) {
        row = initRow({
          employeeId: ev.employeeId,
          name: ev.employeeName || 'موظف',
          groupId: ev.groupId || '',
          groupName: ev.groupName || '',
        });
        map.set(ev.employeeId, row);
      }
      row.sum += Number(ev.totalScore || 0);
      row.count += 1;
      if (ev.scores && typeof ev.scores === 'object') {
        const scKeys = Object.keys(ev.scores);
        const evMax = Number(ev.maxPerCrit) > 0 ? Number(ev.maxPerCrit) : getCritMaxScore(scKeys.length || activeCriteria.length);
        if (evMax > 0) {
          for (const cid of scKeys) {
            const val = Number(ev.scores[cid]);
            if (Number.isNaN(val)) continue;
            if (!row._crit[cid]) row._crit[cid] = { got: 0, max: 0 };
            row._crit[cid].got += Math.max(0, val);
            row._crit[cid].max += evMax;
          }
        }
      }
    }
    const ranked = [...map.values()].map((r) => {
      const avg = r.count > 0 ? Math.round((r.sum / r.count) * 10) / 10 : 0;
      const pct = r.count > 0
        ? (scoreMode === 'cumulative' ? Math.min(100, Math.round((r.sum / maxTotal) * 1000) / 10) : avg)
        : 0;
      const criteriaStats = activeCriteria
        .filter((c) => r._crit[c.id] && r._crit[c.id].max > 0)
        .map((c) => ({
          id: c.id,
          name: c.name,
          pct: Math.min(100, Math.round((r._crit[c.id].got / r._crit[c.id].max) * 100)),
        }));
      const { _crit, ...clean } = r;
      return {
        ...clean,
        avg,
        pct,
        displayScore: pct,
        criteriaStats,
      };
    }).sort((a, b) => {
      if (b.displayScore !== a.displayScore) return b.displayScore - a.displayScore;
      if (b.sum !== a.sum) return b.sum - a.sum;
      if (b.count !== a.count) return b.count - a.count;
      return String(a.name || '').localeCompare(String(b.name || ''), 'ar');
    });
    return { win, ranked, totalPeriodEvals: periodEvals.length, scoreMode, workDays, maxTotal };
  }

  function starsTrophySVG(rank = 1) {
    const color = rank === 1 ? '#fbbf24' : (rank === 2 ? '#e2e8f0' : '#fb923c');
    const dark = rank === 1 ? '#b45309' : (rank === 2 ? '#64748b' : '#9a3412');
    return `<svg class="podium-trophy" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M18 10H46V26C46 34.8 39.7 42 32 42C24.3 42 18 34.8 18 26V10Z" fill="${color}" stroke="${dark}" stroke-width="2.5"/>
      <path d="M18 14H10C10 24 13 28 18 29" stroke="${color}" stroke-width="4" stroke-linecap="round"/>
      <path d="M46 14H54C54 24 51 28 46 29" stroke="${color}" stroke-width="4" stroke-linecap="round"/>
      <rect x="28" y="42" width="8" height="9" fill="${dark}"/>
      <rect x="19" y="51" width="26" height="6" rx="3" fill="${color}" stroke="${dark}" stroke-width="2"/>
      <text x="32" y="30" text-anchor="middle" font-family="Cairo,Tahoma,sans-serif" font-size="16" font-weight="800" fill="${dark}">${rank}</text>
    </svg>`;
  }

  function getRaceMotivation(row, idx, topScore, scoreMode = 'cumulative', workDays = 7) {
    if (!row.count) return '✨ بانتظار أول تقييم لك هذا الأسبوع — انطلق!';
    const weak = (row.criteriaStats || []).filter((c) => c.pct < 70).sort((a, b) => a.pct - b.pct)[0];
    if (scoreMode === 'cumulative') {
      const gap = Math.round((topScore - row.displayScore) * 10) / 10;
      if (idx === 0) {
        return row.count >= workDays
          ? '🔥 متصدر الأسبوع ومكتمل الأيام — مبروك التميّز!'
          : `🔥 متصدر الأسبوع (${fmtNum(row.count)}/${fmtNum(workDays)} أيام) — واصل لتصل إلى 100%!`;
      }
      if (weak) return `⚡ ركّز على «${shortCritLabel(weak.name)}» (${weak.pct}%) لترفع نسبتك الأسبوعية!`;
      if (gap <= 10 && gap > 0) return `⚡ قريب جداً! باقي ${gap}% فقط على الصدارة — كل يوم يرفعك!`;
      return `💪 استمر بالتقييم اليومي لتتقدم نحو 100% — باقي ${fmtNum(Math.max(0, workDays - row.count))} أيام!`;
    }
    if (idx === 0) return '🔥 متصدر السباق — حافظ على القمة والكأس الذهبي!';
    if (weak) return `⚡ ركّز على «${shortCritLabel(weak.name)}» (${weak.pct}%) لتقفز للصدارة!`;
    const gap = Math.round((topScore - row.avg) * 10) / 10;
    if (gap <= 5 && gap > 0) return `⚡ قريب جداً! باقي ${gap} نقطة فقط للصدارة!`;
    if (gap === 0) return '🏆 متعادل على القمة — تقييم واحد يفصلك عن الانفراد!';
    if (row.avg >= 85) return '🚀 أداء مذهل — أنت في دائرة التتويج!';
    if (row.avg >= 70) return '💪 واصل التقدم — قدها وقدود!';
    return '🌟 الفرصة أمامك — شد حيلك لترتقي للمراكز الأولى!';
  }

  const STARS_TICKER_PHRASES = [
    '🏆 التميز لا يأتي بالصدفة — كل يوم فرصة جديدة لتعتلي منصة التتويج!',
    '🔥 سباق متميزين فرصة مستمر — أبدع في قسمك وحقق العلامة الكاملة!',
    '⭐ الابتسامة، الانضباط، والنظافة هي طريقك نحو الكأس الذهبي!',
    '🚀 معاً نصنع أفضل تجربة تسوق لعملاء مركز فرصة للتخفيضات!',
  ];

  async function requestStarsWakeLock() {
    try {
      if ('wakeLock' in navigator && !starsWakeLock) {
        starsWakeLock = await navigator.wakeLock.request('screen');
        starsWakeLock.addEventListener('release', () => { starsWakeLock = null; });
      }
    } catch {}
  }

  function closeStarsDisplay() {
    starsDisplayActive = false;
    if (starsClockTimer) { clearInterval(starsClockTimer); starsClockTimer = null; }
    if (starsRotateTimer) { clearInterval(starsRotateTimer); starsRotateTimer = null; }
    if (starsSyncTimer) { clearInterval(starsSyncTimer); starsSyncTimer = null; }
    try { if (starsWakeLock) { starsWakeLock.release(); starsWakeLock = null; } } catch {}
    const root = document.getElementById('stars-display-root');
    if (root) { root.classList.add('hidden'); root.innerHTML = ''; }
    try {
      const sp = new URLSearchParams(location.search);
      if (sp.get('display') === 'stars') {
        sp.delete('display');
        const nextUrl = location.pathname + (sp.toString() ? `?${sp}` : '') + location.hash;
        history.replaceState(null, '', nextUrl);
      }
    } catch {}
  }

  function renderStarsDisplayContent() {
    const root = document.getElementById('stars-display-root');
    if (!root || !starsDisplayActive) return;
    ensureEvalState();
    const groupsWithEmps = getGroups().filter((g) => state.evalEmployees.some((e) => e.active !== false && e.groupId === g.id));
    if (starsDisplayScope !== 'all' && !groupsWithEmps.some((g) => g.id === starsDisplayScope)) {
      starsDisplayScope = 'all';
    }
    const { win, ranked, scoreMode, workDays, maxTotal } = computeStarsLeaderboard(starsDisplayScope);
    const isCum = scoreMode === 'cumulative';
    const activeRanked = ranked.filter((r) => r.count > 0);
    const top3 = [0, 1, 2].map((i) => activeRanked[i] || null);
    const topScore = activeRanked[0]?.displayScore || 100;
    const scopeTitle = starsDisplayScope === 'all'
      ? 'أبطال مركز فرصة (الترتيب العام)'
      : `أبطال قسم: ${getGroupLabel(starsDisplayScope)}`;

    const now = new Date();
    const pad = (v) => String(v).padStart(2, '0');
    const clockStr = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
    const dateStr = now.toLocaleDateString('ar-YE', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
    const daysTxt = win.period === 'daily'
      ? `سباق اليوم · ${win.startISO}`
      : (win.remainingDays === 0
        ? `🏁 اليوم الختامي للتتويج (${win.label})`
        : `⏳ باقي ${fmtNum(win.remainingDays)} ${win.remainingDays === 1 ? 'يوم' : (win.remainingDays === 2 ? 'يومان' : (win.remainingDays <= 10 ? 'أيام' : 'يوماً'))} على التتويج`);
    const modeSub = isCum
      ? `تراكمي أسبوعي (${fmtNum(workDays)} أيام · كل يوم نسبة نحو 100%)`
      : 'المتوسط من 100 نقطة';

    const publicPraises = (state.adminMessages || []).filter((m) => isMessageActive(m) && m.type === 'praise' && (m.isPublicPraise || m.targetType === 'all'));
    const tickerText = publicPraises.length
      ? `⭐ ${publicPraises[0].title ? `${publicPraises[0].title}: ` : ''}${publicPraises[0].body}`
      : STARS_TICKER_PHRASES[Math.floor(Date.now() / 12000) % STARS_TICKER_PHRASES.length];

    root.innerHTML = `
      <div class="stars-wrap">
        <div class="stars-topbar">
          <div class="stars-brand">
            <div class="stars-logo-box"><img src="assets/logo.png" alt="فرصة" /></div>
            <div>
              <h1 class="stars-title">متميزين فرصة 🏆</h1>
              <div class="stars-subtitle">${esc(scopeTitle)} · السباق ${esc(win.label)} (${esc(win.startISO)} ← ${esc(win.endISO)})</div>
            </div>
          </div>
          <div class="stars-clock-box">
            <div class="stars-days-pill">${esc(daysTxt)}</div>
            <div class="stars-clock" id="stars-live-clock">${clockStr}</div>
          </div>
          <div class="stars-controls">
            <button type="button" class="stars-ctrl-btn ${starsDisplayScope === 'all' ? 'active' : ''}" data-st-scope="all">الكل</button>
            ${groupsWithEmps.map((g) => `<button type="button" class="stars-ctrl-btn ${starsDisplayScope === g.id ? 'active' : ''}" data-st-scope="${esc(g.id)}">${esc(g.name)}</button>`).join('')}
            <button type="button" class="stars-ctrl-btn ${starsShowCriteria ? 'active' : ''}" id="st-crit-btn">${starsShowCriteria ? '📊 إخفاء المعايير' : '📊 إظهار المعايير'}</button>
            <button type="button" class="stars-ctrl-btn ${starsAutoRotate ? 'active' : ''}" id="st-rot-btn">${starsAutoRotate ? '⟳ تقليب تلقائي' : '⏸ مثبّت'}</button>
            <button type="button" class="stars-ctrl-btn" id="st-fs-btn">⛶ ملء الشاشة</button>
            <button type="button" class="stars-ctrl-btn" id="st-close-btn">✕ خروج</button>
          </div>
        </div>

        <div class="stars-date-strip">${esc(dateStr)} · اليوم ${fmtNum(win.elapsedDays)} من ${fmtNum(win.totalDays)} · ${esc(modeSub)}</div>

        <div class="stars-podium">
          ${[1, 0, 2].map((pos) => {
            const rank = pos + 1;
            const w = top3[pos];
            return `
              <div class="podium-card rank-${rank}">
                ${starsTrophySVG(rank)}
                <span class="podium-rank-badge">${rank === 1 ? '🥇 المركز الأول' : (rank === 2 ? '🥈 المركز الثاني' : '🥉 المركز الثالث')}</span>
                ${w
                  ? `<div class="podium-name">${esc(w.name)}</div>
                     <div class="podium-dept">${esc(w.groupName || 'مركز فرصة')} · ${isCum ? `${fmtNum(w.count)}/${fmtNum(workDays)} أيام · متوسط ${w.avg}` : `${fmtNum(w.count)} ${w.count === 1 ? 'تقييم' : 'تقييمات'}`}</div>
                     <div class="podium-score">${isCum ? `${w.pct}%` : w.avg} <small>${isCum ? `/ ${fmtNum(maxTotal)} نقطة` : '/ 100'}</small></div>`
                  : `<div class="podium-name" style="opacity:0.65">مقعد شاغر</div>
                     <div class="podium-dept">بانتظار تقييمات المشرفين</div>
                     <div class="podium-score" style="opacity:0.5">—</div>`}
              </div>`;
          }).join('')}
        </div>

        <div class="stars-race-panel">
          <div class="stars-race-head">
            <h3>🏁 سباق الأداء المباشر للموظفين</h3>
            <span class="stars-race-sub">${esc(modeSub)}</span>
          </div>
          ${ranked.length === 0 ? `<div class="stars-empty">لم تتم إضافة موظفين أو تقييمات بعد — ابدأ من «لوحة التحكم» داخل بند «11- تقييم الأداء».</div>` : ranked.map((r, idx) => {
            const rank = idx + 1;
            const widthPct = r.count > 0 ? Math.max(8, Math.min(100, r.displayScore)) : 0;
            const fillCls = idx === 0 ? 'r1' : (idx === 1 ? 'r2' : (idx === 2 ? 'r3' : ''));
            const rkCls = idx === 0 ? 'top1' : (idx === 1 ? 'top2' : (idx === 2 ? 'top3' : ''));
            const chipsHTML = (starsShowCriteria && r.criteriaStats && r.criteriaStats.length)
              ? `<div class="race-criteria-row">${buildCriteriaChipsHTML(r.criteriaStats)}</div>`
              : '';
            return `
              <div class="race-row">
                <div class="race-rank ${rkCls}">${r.count > 0 ? rank : '—'}</div>
                <div class="race-emp">
                  <strong>${esc(r.name)}</strong>
                  <small>${esc(r.groupName || '—')} · ${isCum ? `${fmtNum(r.count)}/${fmtNum(workDays)} أيام · متوسط ${r.avg}` : `${fmtNum(r.count)} تقييم`}</small>
                </div>
                <div class="race-bar-col">
                  <div class="race-track">
                    <div class="race-fill ${fillCls}" style="width:${widthPct}%">${widthPct >= 10 ? `<span class="race-runner-ico">${idx === 0 ? '👑' : '🏃'}</span>` : ''}</div>
                  </div>
                  <div class="race-motiv">${esc(getRaceMotivation(r, idx, topScore, scoreMode, workDays))}</div>
                  ${chipsHTML}
                </div>
                <div class="race-score">${r.count > 0 ? (isCum ? `${r.pct}%` : r.avg) : '—'}<small>${isCum ? `${fmtNum(Math.round(r.sum))}/${fmtNum(maxTotal)}` : '/ 100'}</small></div>
              </div>`;
          }).join('')}
          ${starsShowCriteria && activeRanked.length > 0 ? `
            <div class="stars-crit-legend">
              <span class="crit-chip good">85%+ ممتاز</span>
              <span class="crit-chip mid">70–84% متوسط</span>
              <span class="crit-chip fail">أقل من 70% إخفاق ⚠</span>
            </div>` : ''}
        </div>

        <div class="stars-ticker">${esc(tickerText)}</div>
      </div>
    `;

    root.querySelectorAll('[data-st-scope]').forEach((b) => {
      b.onclick = () => { starsDisplayScope = b.dataset.stScope; starsAutoRotate = false; renderStarsDisplayContent(); };
    });
    const critBtn = root.querySelector('#st-crit-btn');
    if (critBtn) critBtn.onclick = () => {
      starsShowCriteria = !starsShowCriteria;
      try { localStorage.setItem('forsah_stars_show_crit', starsShowCriteria ? '1' : '0'); } catch {}
      renderStarsDisplayContent();
    };
    root.querySelector('#st-rot-btn').onclick = () => { starsAutoRotate = !starsAutoRotate; renderStarsDisplayContent(); };
    root.querySelector('#st-fs-btn').onclick = () => {
      if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
      else document.exitFullscreen?.().catch(() => {});
    };
    root.querySelector('#st-close-btn').onclick = closeStarsDisplay;
  }

  function openStarsDisplay(initialScope = 'all') {
    starsDisplayActive = true;
    starsDisplayScope = initialScope || 'all';
    const root = document.getElementById('stars-display-root');
    if (root) root.classList.remove('hidden');
    requestStarsWakeLock();
    renderStarsDisplayContent();

    if (starsClockTimer) clearInterval(starsClockTimer);
    starsClockTimer = setInterval(() => {
      const el = document.getElementById('stars-live-clock');
      if (!el) return;
      const n = new Date();
      const p = (v) => String(v).padStart(2, '0');
      el.textContent = `${p(n.getHours())}:${p(n.getMinutes())}:${p(n.getSeconds())}`;
    }, 1000);

    if (starsRotateTimer) clearInterval(starsRotateTimer);
    starsRotateTimer = setInterval(() => {
      if (!starsDisplayActive || !starsAutoRotate) return;
      const groupsWithEmps = getGroups().filter((g) => state.evalEmployees.some((e) => e.active !== false && e.groupId === g.id));
      const scopes = ['all', ...groupsWithEmps.map((g) => g.id)];
      const idx = scopes.indexOf(starsDisplayScope);
      starsDisplayScope = scopes[(idx + 1) % scopes.length] || 'all';
      renderStarsDisplayContent();
    }, 15000);

    if (starsSyncTimer) clearInterval(starsSyncTimer);
    starsSyncTimer = setInterval(() => {
      if (starsDisplayActive && isOnline() && getActiveSyncMode() !== 'none') {
        pullSyncFromServer(false);
      }
    }, 20000);
  }

  function renderEvalHub(mc) {
    if (!hasPerm('eval_supervise')) { mc.innerHTML = `<div class="empty-state">ليس لديك صلاحية تقييم الأداء.</div>`; return; }
    ensureEvalState();
    const canAdmin = hasPerm('eval_admin');
    if (evalState.tab === 'panel' && !canAdmin) evalState.tab = 'rate';
    const win = getEvalPeriodWindow();
    const myEmpCount = getVisibleEvalEmployees('all', true).length;

    mc.innerHTML = `
      <div class="panel" style="margin-bottom:14px">
        <div class="panel-header">
          <div>
            <h3 class="panel-title">11- تقييم الأداء ومتميزين فرصة</h3>
            <div class="muted" style="font-size:12px">السباق الحالي: <strong>${esc(win.label)}</strong> (${esc(win.startISO)} ← ${esc(win.endISO)}) · باقي <strong>${fmtNum(win.remainingDays)}</strong> أيام على التتويج</div>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:8px">
            <button type="button" class="btn btn-primary btn-sm" id="ev-open-stars">🏆 تشغيل شاشة «متميزين فرصة»</button>
            <button type="button" class="btn btn-outline btn-sm" id="ev-copy-stars">نسخ رابط شاشة الصالة</button>
            <button type="button" class="btn btn-outline btn-sm" id="ev-home-btn">← الرئيسية</button>
          </div>
        </div>
        <div class="panel-body" style="padding-top:10px;padding-bottom:10px">
          <div class="sub-tabs" style="margin:0">
            <button type="button" class="sub-tab-btn ${evalState.tab === 'rate' ? 'active' : ''}" data-ev-tab="rate">تقييم موظف</button>
            <button type="button" class="sub-tab-btn ${evalState.tab === 'employees' ? 'active' : ''}" data-ev-tab="employees">موظفو القسم (+ إضافة) (${fmtNum(myEmpCount)})</button>
            <button type="button" class="sub-tab-btn ${evalState.tab === 'log' ? 'active' : ''}" data-ev-tab="log">سجل التقييمات (${fmtNum(state.evaluations.length)})</button>
            ${canAdmin ? `<button type="button" class="sub-tab-btn ${evalState.tab === 'panel' ? 'active' : ''}" data-ev-tab="panel">لوحة التحكم (المشرفين / المعايير / المدة)</button>` : ''}
          </div>
        </div>
      </div>
      <div id="ev-body"></div>
    `;

    mc.querySelector('#ev-home-btn').onclick = () => go('home');
    mc.querySelector('#ev-open-stars').onclick = () => openStarsDisplay('all');
    mc.querySelector('#ev-copy-stars').onclick = async () => {
      const url = `${location.origin}${location.pathname}?display=stars`;
      try { await navigator.clipboard.writeText(url); toast('تم نسخ رابط شاشة «متميزين فرصة» — افتحه على شاشة الصالة!', 'success'); }
      catch { prompt('انسخ هذا الرابط لشاشة الصالة:', url); }
    };
    mc.querySelectorAll('[data-ev-tab]').forEach((b) => {
      b.onclick = () => { evalState.tab = b.dataset.evTab; renderEvalHub(mc); };
    });

    const body = mc.querySelector('#ev-body');
    if (evalState.tab === 'rate') renderEvalRateTab(body, mc);
    else if (evalState.tab === 'employees') renderEvalEmployeesTab(body, mc);
    else if (evalState.tab === 'log') renderEvalLogTab(body, mc);
    else if (evalState.tab === 'panel' && canAdmin) renderEvalControlPanel(body, mc);
  }

  function renderEvalEmployeesTab(body, hubMc) {
    ensureEvalState();
    const canAdmin = hasPerm('eval_admin');
    const scope = getSupervisorGroupsForUser();
    const availGroups = getGroups().filter((g) => scope === null || scope.includes(g.id));
    const emps = getVisibleEvalEmployees('all', true);
    const mySupRec = state.evalSupervisors.find((s) => s.active !== false && s.userId === currentUser?.id);
    if (!Array.isArray(state.deletedEvalEmpIds)) state.deletedEvalEmpIds = [];

    body.innerHTML = `
      <div class="panel">
        <div class="panel-header">
          <div>
            <h3 class="panel-title">موظفو القسم للتقييم (${fmtNum(emps.length)})</h3>
            <div class="muted" style="font-size:12px">${scope === null ? 'عرض وإدارة موظفي جميع الأقسام' : 'تظهر لك هنا فقط أقسامك المسموح لك الإشراف عليها'}</div>
          </div>
          <button type="button" class="btn btn-outline btn-sm" id="ee-goto-rate">الانتقال لتقييم موظف ←</button>
        </div>
        <div class="panel-body">
          ${availGroups.length === 0 ? `<div class="empty-state">لا توجد أقسام مخصصة لحسابك بعد — تواصل مع الإدارة لتحديد القسم.</div>` : `
            <div class="form-grid-4" style="margin-bottom:14px">
              <div class="input-group"><label>اسم الموظف *</label><input id="es-emp-name" class="form-control" placeholder="اكتب اسم الموظف الكامل" /></div>
              <div class="input-group"><label>القسم / المجموعة *</label><select id="es-emp-grp" class="form-control">${availGroups.map((g) => `<option value="${esc(g.id)}">${esc(g.no)} - ${esc(g.name)}</option>`).join('')}</select></div>
              ${canAdmin
                ? `<div class="input-group"><label>مشرف القسم (اختياري)</label><select id="es-emp-sup" class="form-control"><option value="">— تلقائي حسب القسم —</option>${state.evalSupervisors.map((s) => `<option value="${esc(s.id)}">${esc(s.name)} (${esc(s.groupName || '')})</option>`).join('')}</select></div>`
                : `<div class="input-group"><label>المشرف المسؤول</label><input class="form-control" value="${esc(mySupRec ? mySupRec.name : (currentUser?.name || ''))}" readonly /></div>`}
              <div class="input-group" style="justify-content:flex-end"><button type="button" class="btn btn-success" id="es-emp-add" style="height:44px">+ إضافة موظف</button></div>
            </div>
          `}
          ${emps.length === 0 ? `<div class="empty-state" style="padding:18px">لا يوجد موظفون مضافون في قسمك بعد — أضف أول موظف من الأعلى ليظهر في شاشة التقييم ومتميزين فرصة!</div>` : `
            <div class="table-wrap"><table>
              <thead><tr><th>اسم الموظف</th><th>القسم</th><th>المشرف</th><th>حذف</th></tr></thead>
              <tbody>${emps.map((e) => {
                const sp = e.supervisorId ? state.evalSupervisors.find((x) => x.id === e.supervisorId) : null;
                return `<tr>
                  <td><strong>${esc(e.name)}</strong></td>
                  <td><span class="group-badge">${esc(getGroupLabel(e))}</span></td>
                  <td>${sp ? esc(sp.name) : '—'}</td>
                  <td><button type="button" class="btn btn-danger-outline btn-xs" data-es-edel="${esc(e.id)}">🗑 حذف</button></td>
                </tr>`;
              }).join('')}</tbody>
            </table></div>`}
        </div>
      </div>
    `;

    const gr = body.querySelector('#ee-goto-rate');
    if (gr) gr.onclick = () => { evalState.tab = 'rate'; renderEvalHub(hubMc); };

    const addBtn = body.querySelector('#es-emp-add');
    if (addBtn) addBtn.onclick = async () => {
      const name = body.querySelector('#es-emp-name').value.trim();
      const grpId = body.querySelector('#es-emp-grp').value;
      const grp = getGroupById(grpId);
      if (!name || !grp) return toast('أدخل اسم الموظف والقسم', 'warning');
      if (scope !== null && !scope.includes(grp.id)) return toast('لا يمكنك إضافة موظف خارج قسمك', 'error');
      const supSel = body.querySelector('#es-emp-sup');
      const supervisorId = supSel ? (supSel.value || '') : (mySupRec ? mySupRec.id : '');
      const now = new Date().toISOString();
      state.evalEmployees.push({
        id: uid('ee'),
        name,
        groupId: grp.id,
        groupName: grp.name,
        supervisorId,
        addedById: currentUser?.id || '',
        addedByName: currentUser?.name || '',
        active: true,
        createdAt: now,
        updatedAt: now,
      });
      queueOp(`إضافة موظف للتقييم: ${name} (${grp.name})`);
      await persistState();
      toast(`تمت إضافة الموظف «${name}» لقسم ${grp.name} بنجاح ✓`, 'success');
      renderEvalHub(hubMc);
    };

    body.querySelectorAll('[data-es-edel]').forEach((b) => {
      b.onclick = async () => {
        const id = b.dataset.esEdel;
        const emp = state.evalEmployees.find((x) => x.id === id);
        if (!emp) return;
        if (scope !== null && !scope.includes(emp.groupId)) return toast('لا يمكنك حذف موظف خارج قسمك', 'error');
        if (!confirm(`هل تريد حذف الموظف «${emp.name}» من قائمة التقييم؟`)) return;
        state.evalEmployees = state.evalEmployees.filter((x) => x.id !== id);
        if (!state.deletedEvalEmpIds.includes(id)) state.deletedEvalEmpIds.push(id);
        queueOp(`حذف موظف من التقييم: ${emp.name}`);
        await persistState();
        toast(`تم حذف الموظف «${emp.name}»`, 'warning');
        renderEvalHub(hubMc);
      };
    });
  }

  function renderEvalRateTab(body, hubMc) {
    const criteria = getActiveEvalCriteria();
    const perCrit = getCritMaxScore(criteria.length);
    const scope = getSupervisorGroupsForUser();
    const allEmps = getVisibleEvalEmployees(evalState.groupFilter, true);
    const availGroups = getGroups().filter((g) => scope === null || scope.includes(g.id));

    const hasMyEmps = getVisibleEvalEmployees('all', true).length > 0;
    if (!criteria.length || !hasMyEmps) {
      body.innerHTML = `<div class="panel"><div class="empty-state">
        ${!criteria.length ? 'لم تُضف معايير التقييم بعد. ' : ''}
        ${!hasMyEmps ? 'لم يُضف موظفون في هذا القسم بعد. ' : ''}
        <div style="display:flex;justify-content:center;flex-wrap:wrap;gap:8px;margin-top:12px">
          ${!hasMyEmps ? `<button type="button" class="btn btn-success btn-sm" id="ev-goto-emps">+ إضافة موظف في قسمي الآن</button>` : ''}
          ${hasPerm('eval_admin') && !criteria.length ? `<button type="button" class="btn btn-primary btn-sm" id="ev-goto-panel">إضافة معايير التقييم من لوحة التحكم</button>` : ''}
        </div>
      </div></div>`;
      const ge = body.querySelector('#ev-goto-emps');
      if (ge) ge.onclick = () => { evalState.tab = 'employees'; renderEvalHub(hubMc); };
      const gp = body.querySelector('#ev-goto-panel');
      if (gp) gp.onclick = () => { evalState.tab = 'panel'; renderEvalHub(hubMc); };
      return;
    }

    if (!evalForm.employeeId || !allEmps.some((e) => e.id === evalForm.employeeId)) {
      evalForm.employeeId = allEmps[0]?.id || '';
    }
    const existingEval = state.evaluations.find((ev) => ev.employeeId === evalForm.employeeId && ev.date === evalForm.date);
    // Sync draft scores from existing evaluation for this day if switching employee/date
    const loadKey = `${evalForm.employeeId}|${evalForm.date}`;
    if (evalForm._loadedKey !== loadKey) {
      evalForm._loadedKey = loadKey;
      evalForm.scores = {};
      if (existingEval) {
        for (const c of criteria) evalForm.scores[c.id] = existingEval.scores?.[c.id] ?? '';
        evalForm.note = existingEval.note || '';
      } else {
        for (const c of criteria) evalForm.scores[c.id] = perCrit;
        evalForm.note = '';
      }
    }

    const calcTotal = () => {
      let sum = 0;
      for (const c of criteria) {
        const v = Number(evalForm.scores[c.id]);
        if (!Number.isNaN(v) && v > 0) sum += Math.min(perCrit, v);
      }
      return Math.min(100, Math.round(sum * 10) / 10);
    };

    body.innerHTML = `
      <div class="panel">
        <div class="panel-header">
          <h3 class="panel-title">شاشة تقييم المشرف</h3>
          <span class="group-badge">${criteria.length} معايير · لكل معيار ${fmtCritPts(perCrit)} من 100</span>
        </div>
        <div class="panel-body">
          ${existingEval ? `<div class="notice-box" style="margin-bottom:12px;background:#fffbeb;border-color:#fde68a;color:#92400e">تم تقييم هذا الموظف مسبقاً بتاريخ <strong>${esc(evalForm.date)}</strong> بدرجة <strong>${existingEval.totalScore}/100</strong> — الحفظ الآن سيُحدِّث التقييم.</div>` : ''}
          <form id="eval-rate-form">
            <div class="form-grid-3" style="margin-bottom:14px">
              <div class="input-group">
                <label for="ev-date">تاريخ التقييم *</label>
                <input id="ev-date" type="date" class="form-control tabular" value="${esc(evalForm.date)}" required />
              </div>
              <div class="input-group">
                <label for="ev-gf">القسم / المجموعة</label>
                <select id="ev-gf" class="form-control">
                  <option value="all">كل الأقسام المتاحة</option>
                  ${availGroups.map((g) => `<option value="${esc(g.id)}" ${evalState.groupFilter === g.id ? 'selected' : ''}>${esc(g.no)} - ${esc(g.name)}</option>`).join('')}
                </select>
              </div>
              <div class="input-group">
                <label for="ev-emp">اسم الموظف *</label>
                <select id="ev-emp" class="form-control" required>
                  ${allEmps.map((e) => `<option value="${esc(e.id)}" ${evalForm.employeeId === e.id ? 'selected' : ''}>${esc(e.name)} — ${esc(e.groupName || getGroupById(e.groupId)?.name || '')}</option>`).join('')}
                </select>
              </div>
            </div>

            <div style="display:flex;flex-direction:column;gap:10px;margin-bottom:14px">
              ${criteria.map((c, idx) => {
                const cur = evalForm.scores[c.id] ?? '';
                const presets = [
                  { lbl: 'ممتاز', val: Math.round(perCrit * 100) / 100 },
                  { lbl: 'جيد جداً', val: Math.round(perCrit * 0.85 * 100) / 100 },
                  { lbl: 'جيد', val: Math.round(perCrit * 0.7 * 100) / 100 },
                  { lbl: 'ضعيف', val: Math.round(perCrit * 0.4 * 100) / 100 },
                ];
                return `
                  <div class="eval-crit-row">
                    <div class="eval-crit-head">
                      <span class="eval-crit-title">المعيار ${idx + 1}: ${esc(c.name)}</span>
                      <div style="display:flex;align-items:center;gap:6px">
                        <input type="number" min="0" max="${perCrit}" step="any" class="form-control tabular" style="width:94px;text-align:center;font-weight:800" data-ev-sc="${esc(c.id)}" value="${esc(cur)}" required />
                        <span class="muted" style="font-size:12.5px;font-weight:700">/ ${fmtCritPts(perCrit)}</span>
                      </div>
                    </div>
                    <div class="eval-quick-btns">
                      ${presets.map((p) => `<button type="button" class="eval-quick-btn ${Number(cur) === p.val ? 'active' : ''}" data-ev-q="${esc(c.id)}" data-ev-qv="${p.val}">${p.lbl} (${fmtCritPts(p.val)})</button>`).join('')}
                    </div>
                  </div>`;
              }).join('')}
            </div>

            <div class="input-group" style="margin-bottom:14px">
              <label for="ev-note">ملاحظة / سبب التميز أو الخصم (اختياري)</label>
              <input id="ev-note" class="form-control" placeholder="اكتب ملاحظة قصيرة إن وجدت..." value="${esc(evalForm.note)}" />
            </div>

            <div class="eval-total-box" style="margin-bottom:14px">
              <div>
                <div style="font-size:13px;font-weight:700;opacity:0.9">إجمالي درجة التقييم تلقائياً</div>
                <div style="font-size:12px;opacity:0.8">تُحفظ مباشرة في سباق «متميزين فرصة»</div>
              </div>
              <div class="eval-total-score" id="ev-total-live">${calcTotal()} / 100</div>
            </div>

            <button type="submit" class="btn btn-success btn-lg" style="width:100%">✓ حفظ تقييم المشرف</button>
          </form>
        </div>
      </div>
    `;

    const refreshLive = () => {
      const el = body.querySelector('#ev-total-live');
      if (el) el.textContent = `${calcTotal()} / 100`;
    };
    body.querySelector('#ev-date').onchange = (e) => { evalForm.date = e.target.value; evalForm._loadedKey = ''; renderEvalRateTab(body, hubMc); };
    body.querySelector('#ev-gf').onchange = (e) => { evalState.groupFilter = e.target.value; evalForm._loadedKey = ''; renderEvalRateTab(body, hubMc); };
    body.querySelector('#ev-emp').onchange = (e) => { evalForm.employeeId = e.target.value; evalForm._loadedKey = ''; renderEvalRateTab(body, hubMc); };
    body.querySelector('#ev-note').oninput = (e) => { evalForm.note = e.target.value; };
    body.querySelectorAll('[data-ev-sc]').forEach((inp) => {
      inp.oninput = () => {
        let v = Number(normDigits(inp.value));
        if (Number.isNaN(v)) v = 0;
        if (v > perCrit) { v = perCrit; inp.value = v; }
        if (v < 0) { v = 0; inp.value = 0; }
        evalForm.scores[inp.dataset.evSc] = v;
        refreshLive();
      };
    });
    body.querySelectorAll('[data-ev-q]').forEach((btn) => {
      btn.onclick = () => {
        const cid = btn.dataset.evQ;
        const val = Number(btn.dataset.evQv);
        evalForm.scores[cid] = val;
        const inp = body.querySelector(`[data-ev-sc="${cid}"]`);
        if (inp) inp.value = val;
        body.querySelectorAll(`[data-ev-q="${cid}"]`).forEach((x) => x.classList.toggle('active', x === btn));
        refreshLive();
      };
    });

    body.querySelector('#eval-rate-form').onsubmit = async (e) => {
      e.preventDefault();
      const emp = state.evalEmployees.find((x) => x.id === evalForm.employeeId);
      if (!emp) return toast('اختر الموظف أولاً', 'warning');
      const totalScore = calcTotal();
      const now = new Date().toISOString();
      const cleanScores = {};
      for (const c of criteria) cleanScores[c.id] = Math.max(0, Math.min(perCrit, Number(evalForm.scores[c.id] || 0)));

      if (existingEval) {
        existingEval.scores = cleanScores;
        existingEval.maxPerCrit = perCrit;
        existingEval.totalScore = totalScore;
        existingEval.note = evalForm.note.trim();
        existingEval.supervisorName = currentUser.name;
        existingEval.updatedAt = now;
        queueOp(`تحديث تقييم ${emp.name}: ${totalScore}/100`);
        toast(`تم تحديث تقييم «${emp.name}» بنجاح (${totalScore}/100)`, 'success');
      } else {
        state.evaluations.unshift({
          id: uid('ev'),
          date: evalForm.date,
          employeeId: emp.id,
          employeeName: emp.name,
          groupId: emp.groupId || '',
          groupName: emp.groupName || (getGroupById(emp.groupId)?.name || ''),
          supervisorId: currentUser.id,
          supervisorName: currentUser.name,
          scores: cleanScores,
          maxPerCrit: perCrit,
          totalScore,
          note: evalForm.note.trim(),
          createdById: currentUser.id,
          createdByName: currentUser.name,
          createdAt: now,
          updatedAt: now,
        });
        queueOp(`تقييم ${emp.name}: ${totalScore}/100`);
        toast(`تم حفظ تقييم «${emp.name}» (${totalScore}/100) وتحديث شاشة «متميزين فرصة» 🏆`, 'success');
      }
      await persistState();
      evalForm._loadedKey = '';
      renderEvalRateTab(body, hubMc);
    };
  }

  function renderEvalControlPanel(body, hubMc) {
    const groups = getGroups();
    const criteria = getActiveEvalCriteria();
    const perCrit = getCritMaxScore(criteria.length);
    const cfg = state.evalConfig || { period: 'weekly', scoreMode: 'cumulative', workDays: 7, startDate: '' };
    const curMode = cfg.scoreMode === 'average' ? 'average' : 'cumulative';
    const curDays = Number(cfg.workDays) === 6 ? 6 : 7;
    const { ranked, scoreMode: activeMode } = computeStarsLeaderboard('all');
    const topWinners = ranked.filter((r) => r.count > 0).slice(0, 3);

    body.innerHTML = `
      <div class="panel">
        <div class="panel-header">
          <h3 class="panel-title">إعدادات دورة السباق (أسبوعي تراكمي افتراضياً)</h3>
          ${topWinners.length ? `<button type="button" class="btn btn-orange btn-xs" id="ev-praise-top3">⭐ تهنئة الفائزين الثلاثة في رسائل الإدارة</button>` : ''}
        </div>
        <div class="panel-body">
          <div class="form-grid-4">
            <div class="input-group">
              <label for="ec-period">مدة السباق</label>
              <select id="ec-period" class="form-control">
                <option value="weekly" ${cfg.period === 'weekly' ? 'selected' : ''}>أسبوعي (السبت ← الجمعة)</option>
                <option value="daily" ${cfg.period === 'daily' ? 'selected' : ''}>يومي</option>
                <option value="monthly" ${cfg.period === 'monthly' ? 'selected' : ''}>شهري</option>
              </select>
            </div>
            <div class="input-group">
              <label for="ec-mode">طريقة احتساب الأسبوعي</label>
              <select id="ec-mode" class="form-control">
                <option value="cumulative" ${curMode === 'cumulative' ? 'selected' : ''}>تراكمي (كل يوم نسبة نحو 100%)</option>
                <option value="average" ${curMode === 'average' ? 'selected' : ''}>متوسط التقييمات (من 100)</option>
              </select>
            </div>
            <div class="input-group">
              <label for="ec-workdays">عدد أيام الأسبوع للتراكمي</label>
              <select id="ec-workdays" class="form-control">
                <option value="7" ${curDays === 7 ? 'selected' : ''}>7 أيام (700 نقطة)</option>
                <option value="6" ${curDays === 6 ? 'selected' : ''}>6 أيام عمل (600 نقطة)</option>
              </select>
            </div>
            <div class="input-group">
              <label for="ec-start">تاريخ بداية السباق (اختياري)</label>
              <input id="ec-start" type="date" class="form-control tabular" value="${esc(cfg.startDate || '')}" />
            </div>
            <div class="input-group form-full" style="align-items:flex-start">
              <button type="button" class="btn btn-primary" id="ec-save-cfg" style="height:44px">حفظ إعدادات السباق</button>
            </div>
          </div>
        </div>
      </div>

      <div class="panel">
        <div class="panel-header">
          <h3 class="panel-title">معايير التقييم (تُقسّم تلقائياً من 100)</h3>
          <span class="badge badge-success">${criteria.length ? `لكل معيار: ${fmtCritPts(perCrit)} من 100` : 'لم تُضف معايير بعد'}</span>
        </div>
        <div class="panel-body">
          <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px">
            <input id="ec-crit-name" class="form-control" style="flex:1;min-width:200px" placeholder="اسم المعيار الجديد (مثال: الالتزام بالمواعيد / النظافة / المبيعات)" />
            <button type="button" class="btn btn-orange" id="ec-crit-add">+ إضافة معيار</button>
            ${criteria.length === 0 ? `<button type="button" class="btn btn-outline" id="ec-crit-seed">إضافة 3 معايير جاهزة</button>` : ''}
          </div>
          ${criteria.length === 0 ? `<div class="empty-state" style="padding:16px">أضف معايير التقييم أعلاه ليتم تقسيم الدرجة تلقائياً من 100.</div>` : `
            <div class="table-wrap"><table>
              <thead><tr><th>#</th><th>اسم المعيار</th><th>الوزن التلقائي من 100</th><th>حذف</th></tr></thead>
              <tbody>
                ${criteria.map((c, idx) => `<tr>
                  <td class="tabular"><strong>${idx + 1}</strong></td>
                  <td><strong>${esc(c.name)}</strong></td>
                  <td class="tabular"><span class="badge badge-red">${fmtCritPts(perCrit)} درجة</span></td>
                  <td><button type="button" class="btn btn-danger-outline btn-xs" data-ec-cdel="${esc(c.id)}">حذف</button></td>
                </tr>`).join('')}
              </tbody>
            </table></div>`}
        </div>
      </div>

      <div class="panel">
        <div class="panel-header"><h3 class="panel-title">المشرفين حسب القسم (${state.evalSupervisors.length})</h3></div>
        <div class="panel-body">
          <div class="form-grid-4" style="margin-bottom:12px">
            <div class="input-group"><label>اسم المشرف *</label><input id="ec-sup-name" class="form-control" placeholder="اسم مشرف القسم" /></div>
            <div class="input-group"><label>القسم / المجموعة *</label><select id="ec-sup-grp" class="form-control">${groups.map((g) => `<option value="${esc(g.id)}">${esc(g.no)} - ${esc(g.name)}</option>`).join('')}</select></div>
            <div class="input-group"><label>ربط بحساب مستخدم (اختياري)</label><select id="ec-sup-usr" class="form-control"><option value="">— بدون ربط —</option>${state.users.map((u) => `<option value="${esc(u.id)}">${esc(u.name)} (${esc(u.userNo)})</option>`).join('')}</select></div>
            <div class="input-group" style="justify-content:flex-end"><button type="button" class="btn btn-primary" id="ec-sup-add" style="height:44px">+ إضافة مشرف</button></div>
          </div>
          ${state.evalSupervisors.length === 0 ? `<div class="empty-state" style="padding:14px">لا يوجد مشرفين مضافين بعد.</div>` : `
            <div class="table-wrap"><table>
              <thead><tr><th>المشرف</th><th>القسم</th><th>الحساب المرتبط</th><th>حذف</th></tr></thead>
              <tbody>${state.evalSupervisors.map((s) => {
                const u = s.userId ? state.users.find((x) => x.id === s.userId) : null;
                return `<tr><td><strong>${esc(s.name)}</strong></td><td><span class="group-badge">${esc(getGroupLabel(s))}</span></td><td>${u ? esc(u.name) : '—'}</td><td><button type="button" class="btn btn-danger-outline btn-xs" data-ec-sdel="${esc(s.id)}">حذف</button></td></tr>`;
              }).join('')}</tbody>
            </table></div>`}
        </div>
      </div>

      <div class="panel">
        <div class="panel-header"><h3 class="panel-title">الموظفين حسب القسم (${state.evalEmployees.length})</h3></div>
        <div class="panel-body">
          <div class="form-grid-4" style="margin-bottom:12px">
            <div class="input-group"><label>اسم الموظف *</label><input id="ec-emp-name" class="form-control" placeholder="اسم الموظف" /></div>
            <div class="input-group"><label>القسم / المجموعة *</label><select id="ec-emp-grp" class="form-control">${groups.map((g) => `<option value="${esc(g.id)}">${esc(g.no)} - ${esc(g.name)}</option>`).join('')}</select></div>
            <div class="input-group"><label>مشرف القسم (اختياري)</label><select id="ec-emp-sup" class="form-control"><option value="">— تلقائي حسب القسم —</option>${state.evalSupervisors.map((s) => `<option value="${esc(s.id)}">${esc(s.name)} (${esc(s.groupName || '')})</option>`).join('')}</select></div>
            <div class="input-group" style="justify-content:flex-end"><button type="button" class="btn btn-success" id="ec-emp-add" style="height:44px">+ إضافة موظف</button></div>
          </div>
          ${state.evalEmployees.length === 0 ? `<div class="empty-state" style="padding:14px">لا يوجد موظفين مضافين للتقييم بعد.</div>` : `
            <div class="table-wrap"><table>
              <thead><tr><th>اسم الموظف</th><th>القسم</th><th>المشرف</th><th>حذف</th></tr></thead>
              <tbody>${state.evalEmployees.map((e) => {
                const sp = e.supervisorId ? state.evalSupervisors.find((x) => x.id === e.supervisorId) : null;
                return `<tr><td><strong>${esc(e.name)}</strong></td><td><span class="group-badge">${esc(getGroupLabel(e))}</span></td><td>${sp ? esc(sp.name) : '—'}</td><td><button type="button" class="btn btn-danger-outline btn-xs" data-ec-edel="${esc(e.id)}">حذف</button></td></tr>`;
              }).join('')}</tbody>
            </table></div>`}
        </div>
      </div>
    `;

    body.querySelector('#ec-save-cfg').onclick = async () => {
      state.evalConfig = {
        period: body.querySelector('#ec-period').value,
        scoreMode: body.querySelector('#ec-mode').value === 'average' ? 'average' : 'cumulative',
        workDays: Number(body.querySelector('#ec-workdays').value) === 6 ? 6 : 7,
        startDate: body.querySelector('#ec-start').value || '',
        updatedAt: new Date().toISOString(),
      };
      queueOp(`تحديث إعدادات سباق التقييم (${state.evalConfig.period} / ${state.evalConfig.scoreMode})`);
      await persistState();
      toast('تم حفظ إعدادات فترة وطريقة احتساب السباق بنجاح', 'success');
      renderEvalHub(hubMc);
    };

    const praiseBtn = body.querySelector('#ev-praise-top3');
    if (praiseBtn) praiseBtn.onclick = async () => {
      const names = topWinners.map((w, i) => `${i === 0 ? '🥇' : (i === 1 ? '🥈' : '🥉')} ${w.name} (${activeMode === 'cumulative' ? `${w.pct}%` : `${w.avg}/100`})`).join(' · ');
      const now = new Date().toISOString();
      if (!Array.isArray(state.adminMessages)) state.adminMessages = [];
      state.adminMessages.unshift({
        id: uid('msg'), type: 'praise', title: '🏆 أبطال متميزين فرصة!',
        body: `ألف مبروك لنجومنا المتصدرين هذا السباق: ${names} — شكراً لتميزكم وإبداعكم!`,
        targetType: 'all', targetGroupId: '', targetUserId: '', targetLabel: 'جميع الموظفين',
        isPublicPraise: true, expiresAt: '', active: true,
        createdById: currentUser.id, createdByName: currentUser.name, createdAt: now, updatedAt: now,
        reads: {}, completions: {},
      });
      queueOp('إرسال تهنئة الفائزين الثلاثة في رسائل الإدارة');
      await persistState();
      toast('تم نشر تهنئة الفائزين الثلاثة لجميع الموظفين في الشاشة الرئيسية ⭐', 'success');
    };

    body.querySelector('#ec-crit-add').onclick = async () => {
      const nm = body.querySelector('#ec-crit-name').value.trim();
      if (!nm) return toast('اكتب اسم المعيار', 'warning');
      const now = new Date().toISOString();
      state.evalCriteria.push({ id: uid('cr'), name: nm, order: state.evalCriteria.length + 1, active: true, createdAt: now, updatedAt: now });
      queueOp(`إضافة معيار تقييم: ${nm}`);
      await persistState();
      toast(`تمت إضافة المعيار وتقسيم الدرجة تلقائياً من 100`, 'success');
      renderEvalHub(hubMc);
    };
    const seedBtn = body.querySelector('#ec-crit-seed');
    if (seedBtn) seedBtn.onclick = async () => {
      const now = new Date().toISOString();
      ['الالتزام والانضباط', 'النظافة والترتيب', 'التعاون وخدمة العملاء'].forEach((nm, i) => {
        state.evalCriteria.push({ id: uid('cr'), name: nm, order: i + 1, active: true, createdAt: now, updatedAt: now });
      });
      queueOp('إضافة 3 معايير تقييم افتراضية');
      await persistState();
      toast('تمت إضافة 3 معايير جاهزة (33.33 لكل معيار)', 'success');
      renderEvalHub(hubMc);
    };
    body.querySelectorAll('[data-ec-cdel]').forEach((b) => {
      b.onclick = async () => {
        const id = b.dataset.ecCdel;
        state.evalCriteria = state.evalCriteria.filter((x) => x.id !== id);
        if (!state.deletedEvalCritIds.includes(id)) state.deletedEvalCritIds.push(id);
        queueOp('حذف معيار تقييم');
        await persistState();
        renderEvalHub(hubMc);
      };
    });

    body.querySelector('#ec-sup-add').onclick = async () => {
      const name = body.querySelector('#ec-sup-name').value.trim();
      const grp = getGroupById(body.querySelector('#ec-sup-grp').value);
      const userId = body.querySelector('#ec-sup-usr').value || '';
      if (!name || !grp) return toast('أدخل اسم المشرف والقسم', 'warning');
      const now = new Date().toISOString();
      state.evalSupervisors.push({ id: uid('es'), name, userId, groupId: grp.id, groupName: grp.name, active: true, createdAt: now, updatedAt: now });
      queueOp(`إضافة مشرف تقييم: ${name} (${grp.name})`);
      await persistState();
      toast(`تمت إضافة المشرف «${name}» لقسم ${grp.name}`, 'success');
      renderEvalHub(hubMc);
    };
    body.querySelectorAll('[data-ec-sdel]').forEach((b) => {
      b.onclick = async () => {
        const id = b.dataset.ecSdel;
        state.evalSupervisors = state.evalSupervisors.filter((x) => x.id !== id);
        if (!state.deletedEvalSupIds.includes(id)) state.deletedEvalSupIds.push(id);
        queueOp('حذف مشرف تقييم');
        await persistState();
        renderEvalHub(hubMc);
      };
    });

    body.querySelector('#ec-emp-add').onclick = async () => {
      const name = body.querySelector('#ec-emp-name').value.trim();
      const grp = getGroupById(body.querySelector('#ec-emp-grp').value);
      const supervisorId = body.querySelector('#ec-emp-sup').value || '';
      if (!name || !grp) return toast('أدخل اسم الموظف والقسم', 'warning');
      const now = new Date().toISOString();
      state.evalEmployees.push({ id: uid('ee'), name, groupId: grp.id, groupName: grp.name, supervisorId, active: true, createdAt: now, updatedAt: now });
      queueOp(`إضافة موظف للتقييم: ${name} (${grp.name})`);
      await persistState();
      toast(`تمت إضافة الموظف «${name}» لقسم ${grp.name}`, 'success');
      renderEvalHub(hubMc);
    };
    body.querySelectorAll('[data-ec-edel]').forEach((b) => {
      b.onclick = async () => {
        const id = b.dataset.ecEdel;
        state.evalEmployees = state.evalEmployees.filter((x) => x.id !== id);
        if (!state.deletedEvalEmpIds.includes(id)) state.deletedEvalEmpIds.push(id);
        queueOp('حذف موظف من التقييم');
        await persistState();
        renderEvalHub(hubMc);
      };
    });
  }

  function renderEvalLogTab(body, hubMc) {
    const scope = getSupervisorGroupsForUser();
    const availGroups = getGroups().filter((g) => scope === null || scope.includes(g.id));
    let list = [...state.evaluations].sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')) || String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')));
    if (scope !== null) list = list.filter((ev) => scope.includes(ev.groupId));
    if (evalState.logGroupFilter !== 'all') list = list.filter((ev) => ev.groupId === evalState.logGroupFilter);

    body.innerHTML = `
      <div class="panel">
        <div class="panel-header">
          <h3 class="panel-title">سجل التقييمات (${fmtNum(list.length)})</h3>
          <select id="ev-log-gf" class="form-control" style="max-width:220px">
            <option value="all">كل الأقسام المتاحة</option>
            ${availGroups.map((g) => `<option value="${esc(g.id)}" ${evalState.logGroupFilter === g.id ? 'selected' : ''}>${esc(g.no)} - ${esc(g.name)}</option>`).join('')}
          </select>
        </div>
        ${list.length === 0 ? `<div class="empty-state">لا توجد تقييمات مسجلة بعد.</div>` : `
          <div class="table-wrap"><table>
            <thead><tr><th>التاريخ</th><th>الموظف</th><th>القسم</th><th>الدرجة</th><th>المشرف</th><th>ملاحظة</th><th>حذف</th></tr></thead>
            <tbody>${list.map((ev) => `<tr>
              <td class="tabular" style="white-space:nowrap">${esc(ev.date)}</td>
              <td><strong>${esc(ev.employeeName)}</strong></td>
              <td><span class="group-badge">${esc(getGroupLabel(ev))}</span></td>
              <td class="tabular"><span class="badge ${ev.totalScore >= 85 ? 'badge-success' : (ev.totalScore >= 70 ? 'badge-warning' : 'badge-red')}">${ev.totalScore} / 100</span></td>
              <td>${esc(ev.supervisorName || '—')}</td>
              <td>${esc(ev.note || '—')}</td>
              <td>${hasPerm('eval_admin') ? `<button type="button" class="btn btn-danger-outline btn-xs" data-ev-del="${esc(ev.id)}">حذف</button>` : '—'}</td>
            </tr>`).join('')}</tbody>
          </table></div>`}
      </div>
    `;
    body.querySelector('#ev-log-gf').onchange = (e) => { evalState.logGroupFilter = e.target.value; renderEvalLogTab(body, hubMc); };
    body.querySelectorAll('[data-ev-del]').forEach((b) => {
      b.onclick = async () => {
        const id = b.dataset.evDel;
        if (!confirm('حذف هذا التقييم؟')) return;
        state.evaluations = state.evaluations.filter((x) => x.id !== id);
        if (!state.deletedEvalIds.includes(id)) state.deletedEvalIds.push(id);
        queueOp('حذف تقييم موظف');
        await persistState();
        renderEvalHub(hubMc);
      };
    });
  }

  /* ---------- Auth & Bootstrap ---------- */
  function showApp() {
    document.getElementById('login-screen').classList.add('hidden');
    document.getElementById('app-shell').classList.remove('hidden');
    const role = getRole(currentUser.roleId);
    document.getElementById('header-user-info').textContent = `${currentUser.name} — ${role.name} (${currentUser.userNo})`;
    activeView = getDefaultLandingView();
    renderTopNav();
    renderMain();
    updateNetUI();
    setTimeout(() => maybeSendDailyBrowserReminder(), 700);
  }

  /* ==========================================================================
     v61: 13- إدارة النظام (لوحة المركز · بيانات الموظفين · الهيكل والوصف · تشفير اليومية)
     ========================================================================== */
  function ensureAdminSystemState() {
    ensureEvalState();
    if (!Array.isArray(state.orgPositions)) state.orgPositions = [];
    if (!Array.isArray(state.dailyCodings)) state.dailyCodings = [];
    if (!Array.isArray(state.dailyTaskLogs)) state.dailyTaskLogs = [];
    if (!Array.isArray(state.damagedItems)) state.damagedItems = [];
    if (!Array.isArray(state.suggestions)) state.suggestions = [];
    if (!Array.isArray(state.maintenanceTools)) state.maintenanceTools = [];
    if (!Array.isArray(state.maintenanceLogs)) state.maintenanceLogs = [];
    if (!Array.isArray(state.deletedOrgPosIds)) state.deletedOrgPosIds = [];
    if (!Array.isArray(state.deletedDailyCodingIds)) state.deletedDailyCodingIds = [];
    if (!Array.isArray(state.deletedDailyTaskLogIds)) state.deletedDailyTaskLogIds = [];
    if (!Array.isArray(state.deletedDamagedIds)) state.deletedDamagedIds = [];
    if (!Array.isArray(state.deletedSuggestionIds)) state.deletedSuggestionIds = [];
    if (!Array.isArray(state.deletedMaintToolIds)) state.deletedMaintToolIds = [];
    if (!Array.isArray(state.deletedMaintLogIds)) state.deletedMaintLogIds = [];
  }

  function parseOrgTasksText(txt) {
    return String(txt || '')
      .split(/\r?\n/)
      .map((s) => s.replace(/^[\s•\-–—*\d.)]+/, '').trim())
      .filter(Boolean);
  }

  function getDefaultTasksForOrgTitle(title) {
    const t = String(title || '').trim();
    if (t.includes('مشرف الصال') || t.includes('المشرف العام')) {
      return [
        'جولة الافتتاح والتأكد من جاهزية الأقسام قبل دخول الزبائن',
        'متابعة مواعيد الإنزال والتسليم بين المخزن ومشرفي الأقسام',
        'مراجعة وتقييم إنجاز مهام جميع مشرفي الأقسام يومياً',
        'مراجعة حالات التالف بالصور والتأكد من سبب كل حالة',
        'قفل متابعة اليوم ورفع خلاصة الإخفاقات للإدارة',
      ];
    }
    if (t.includes('أمين المخازن') || t.includes('مخزن') || t.includes('المخازن')) {
      return [
        'استلام الفواتير وتصوير الفاتورة إجبارياً قبل التسليم',
        'تجهيز دفعات الإنزال للصالة في مواعيدها المحددة وبعدد واضح',
        'تسليم البضاعة والفواتير لقسم التصوير والإدخال بدون تأخير',
        'تنظيم المخزن وعزل أي بضاعة تالفة قبل إنزالها للصالة',
      ];
    }
    if (t.includes('التشفير') || t.includes('اليومي')) {
      return [
        'توزيع عمال الأجر اليومي على الأصناف المطلوب تشفيرها',
        'التأكد من وضوح ودقة التشفير وعدم تكرار الأخطاء',
        'تسجيل إنجاز اليوم في شاشة 14- تشفير اليومية قبل نهاية الشفت',
      ];
    }
    if (t.includes('مشرف قسم') || t.includes('قسم')) {
      return [
        'استلام دفعة الإنزال وعدّها وتسجيل أي نقص أو كسر قبل العرض',
        'الترتيب الآمن ومنع التكديس المسبب للتالف (خصوصاً الأواني)',
        'التأكد من وجود التسعيرة والباركود على جميع الأصناف المعروضة',
        'رفع النواقص وطلبات الباركود ومتابعة نظافة المربعات',
        'تصوير وتسجيل أي صنف تالف في 15- التوالف قبل التخلص منه',
      ];
    }
    if (t.includes('تصوير')) {
      return [
        'استلام الفواتير الجاهزة من المخازن وتصوير أصنافها بوضوح',
        'مطابقة الكميات مع الفاتورة وإتمامها في النظام',
      ];
    }
    if (t.includes('محاسب') || t.includes('مدخل')) {
      return [
        'إدخال الفواتير المصوّرة في نظام أونكس بدون تأخير',
        'مراجعة طلبات طباعة الباركود وتصدير ملف الإكسل',
      ];
    }
    return [];
  }

  function getStaffStatusMeta(e) {
    const st = e?.empStatus || (e?.active === false ? 'stopped' : 'active');
    if (st === 'stopped' || e?.active === false) return { key: 'stopped', label: 'موقوف', cls: 'badge-red' };
    if (st === 'leave') return { key: 'leave', label: 'إجازة', cls: 'badge-warning' };
    return { key: 'active', label: 'نشط', cls: 'badge-success' };
  }

  function applyDcPreset(preset) {
    const today = todayISO();
    adminSysState.dcPreset = preset;
    if (preset === 'today') {
      adminSysState.dcFrom = today;
      adminSysState.dcTo = today;
    } else if (preset === 'week') {
      const win = getEvalPeriodWindow();
      const d = new Date();
      const satOff = (d.getDay() + 1) % 7;
      const start = new Date(d.getFullYear(), d.getMonth(), d.getDate() - satOff);
      const p = (v) => String(v).padStart(2, '0');
      adminSysState.dcFrom = win.period === 'weekly'
        ? win.startISO
        : `${start.getFullYear()}-${p(start.getMonth() + 1)}-${p(start.getDate())}`;
      adminSysState.dcTo = today;
    } else if (preset === 'month') {
      adminSysState.dcFrom = `${today.slice(0, 7)}-01`;
      adminSysState.dcTo = today;
    } else if (preset === 'all') {
      adminSysState.dcFrom = '';
      adminSysState.dcTo = '';
    }
  }

  function renderAdminSystem(mc) {
    if (!hasPerm('admin_system')) {
      mc.innerHTML = `<div class="empty-state">ليس لديك صلاحية الوصول إلى شاشة «13- إدارة النظام».</div>`;
      return;
    }
    ensureAdminSystemState();
    if (!['dashboard', 'staff', 'org'].includes(adminSysState.tab)) adminSysState.tab = 'dashboard';

    mc.innerHTML = `
      <div class="panel" style="margin-bottom:14px">
        <div class="panel-header">
          <div>
            <h3 class="panel-title">13- إدارة النظام</h3>
            <div class="muted" style="font-size:12px">لوحة الإدارة · بيانات الموظفين · الهيكل والوصف الوظيفي</div>
          </div>
          <button type="button" class="btn btn-outline btn-sm" id="adm-home-btn">← الرئيسية</button>
        </div>
        <div class="panel-body" style="padding-top:10px;padding-bottom:10px">
          <div class="sub-tabs" style="margin:0">
            <button type="button" class="sub-tab-btn ${adminSysState.tab === 'dashboard' ? 'active' : ''}" data-adm-tab="dashboard">لوحة الإدارة</button>
            <button type="button" class="sub-tab-btn ${adminSysState.tab === 'staff' ? 'active' : ''}" data-adm-tab="staff">بيانات الموظفين (${fmtNum(state.evalEmployees.length)})</button>
            <button type="button" class="sub-tab-btn ${adminSysState.tab === 'org' ? 'active' : ''}" data-adm-tab="org">الهيكل والوصف الوظيفي (${fmtNum(state.orgPositions.length)})</button>
          </div>
        </div>
      </div>
      <div id="adm-body"></div>
    `;

    mc.querySelector('#adm-home-btn').onclick = () => go('home');
    mc.querySelectorAll('[data-adm-tab]').forEach((b) => {
      b.onclick = () => {
        adminSysState.tab = b.dataset.admTab;
        renderAdminSystem(mc);
      };
    });

    const body = mc.querySelector('#adm-body');
    if (adminSysState.tab === 'staff') return renderAdminStaffTab(body, mc);
    if (adminSysState.tab === 'org') return renderAdminOrgTab(body, mc);
    return renderAdminDashboardTab(body, mc);
  }

  function renderAdminDashboardTab(body, hubMc) {
    const today = todayISO();
    const staffAll = state.evalEmployees || [];
    const activeStaffCnt = staffAll.filter((e) => getStaffStatusMeta(e).key === 'active').length;
    const leaveStaffCnt = staffAll.filter((e) => getStaffStatusMeta(e).key === 'leave').length;
    const stoppedStaffCnt = staffAll.filter((e) => getStaffStatusMeta(e).key === 'stopped').length;
    const activeUsersCnt = (state.users || []).filter((u) => u.active !== false).length;
    const orgList = state.orgPositions || [];
    const orgHeadcount = orgList.reduce((s, p) => s + Math.max(1, Number(p.headcount || 1)), 0);

    const todayLogs = (state.dailyTaskLogs || []).filter((x) => String(x.date || '').slice(0, 10) === today);
    const avgTaskPct = todayLogs.length ? Math.round(todayLogs.reduce((s, x) => s + Number(x.pct || 0), 0) / todayLogs.length) : 0;
    const missedTasksToday = todayLogs.reduce((s, x) => s + (x.checks || []).filter((c) => c.status === 'missed' || c.status === 'partial').length, 0);
    const todayDamages = (state.damagedItems || []).filter((x) => String(x.date || '').slice(0, 10) === today);
    const todayDmgPcs = todayDamages.reduce((s, x) => s + Number(x.qty || 0), 0);

    const lb = computeStarsLeaderboard('all');
    const isCum = lb.scoreMode === 'cumulative';
    const top3 = (lb.ranked || []).filter((r) => r.count > 0).slice(0, 3);
    const groups = getGroups();

    body.innerHTML = `
      <div class="adm-kpi-grid">
        <div class="adm-kpi-card good" data-adm-jump="staff">
          <small>الموظفون النشطون</small>
          <strong class="tabular">${fmtNum(activeStaffCnt)}</strong>
          <span>إجازة: ${fmtNum(leaveStaffCnt)} · موقوفون: ${fmtNum(stoppedStaffCnt)} · حسابات: ${fmtNum(activeUsersCnt)}</span>
        </div>
        <div class="adm-kpi-card info" data-adm-jump="org">
          <small>المناصب في الهيكل</small>
          <strong class="tabular">${fmtNum(orgList.length)}</strong>
          <span>إجمالي الشاغلين المطلوب: ${fmtNum(orgHeadcount)}</span>
        </div>
        <div class="adm-kpi-card ${todayLogs.length && avgTaskPct < 80 ? 'warn' : 'good'}" ${hasPerm('tasks_monitor') ? 'data-adm-view="hall-monitor" data-hm-tab="tasks"' : ''}>
          <small>إنجاز مهام اليوم</small>
          <strong class="tabular">${todayLogs.length ? `${avgTaskPct}%` : '—'}</strong>
          <span>مقيّمون: ${fmtNum(todayLogs.length)} · جزئي/لم يتم: ${fmtNum(missedTasksToday)}</span>
        </div>
        <div class="adm-kpi-card ${todayDmgPcs > 0 ? 'warn' : ''}" ${hasPerm('damaged_items') ? 'data-adm-view="hall-monitor" data-hm-tab="damages"' : ''}>
          <small>توالف اليوم</small>
          <strong class="tabular">${fmtNum(todayDmgPcs)} <em style="font-size:12px;font-style:normal">قطعة</em></strong>
          <span>عدد الحالات المصوّرة: ${fmtNum(todayDamages.length)}</span>
        </div>
      </div>

      <div class="adm-two-col">
        <div class="panel" style="margin:0">
          <div class="panel-header">
            <h3 class="panel-title">🏆 متصدرو تقييم الأداء (${esc(lb.win.label)})</h3>
            ${hasPerm('eval_supervise') ? `<button type="button" class="btn btn-outline btn-xs" id="adm-open-eval">فتح 11- تقييم الأداء</button>` : ''}
          </div>
          <div class="panel-body">
            ${top3.length === 0
              ? `<div class="empty-state" style="padding:18px">لا توجد تقييمات مسجلة في الفترة الحالية بعد.</div>`
              : `<div style="display:flex;flex-direction:column;gap:8px">
                  ${top3.map((r, i) => `
                    <div class="adm-rank-item">
                      <span class="adm-rank-medal">${i === 0 ? '🥇' : (i === 1 ? '🥈' : '🥉')}</span>
                      <div style="flex:1;min-width:0">
                        <strong style="display:block;font-size:14px">${esc(r.name)}</strong>
                        <small class="muted">${esc(r.groupName || '—')} · ${isCum ? `${fmtNum(r.count)}/${fmtNum(lb.workDays)} أيام · متوسط ${r.avg}` : `${fmtNum(r.count)} تقييم`}</small>
                      </div>
                      <span class="badge badge-red tabular">${isCum ? `${r.pct}%` : `${r.avg}/100`}</span>
                    </div>`).join('')}
                </div>`}
          </div>
        </div>

        <div class="panel" style="margin:0">
          <div class="panel-header">
            <h3 class="panel-title">توزيع الموظفين على الأقسام</h3>
            <span class="badge badge-neutral tabular">الإجمالي: ${fmtNum(staffAll.length)}</span>
          </div>
          <div class="panel-body">
            <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:14px">
              ${groups.map((g) => {
                const cnt = staffAll.filter((e) => e.groupId === g.id && getStaffStatusMeta(e).key !== 'stopped').length;
                return `<span class="daily-stat-chip">${esc(g.no)} - ${esc(g.name)}: <strong class="tabular">${fmtNum(cnt)}</strong></span>`;
              }).join('')}
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:8px">
              <button type="button" class="btn btn-primary btn-sm" data-adm-jump="staff">بيانات الموظفين</button>
              <button type="button" class="btn btn-orange btn-sm" data-adm-jump="org">الهيكل والمهام اليومية</button>
              ${hasPerm('tasks_monitor') ? `<button type="button" class="btn btn-success btn-sm" data-adm-view="hall-monitor" data-hm-tab="tasks">15- متابعة الصالة</button>` : ''}
              ${hasPerm('damaged_items') ? `<button type="button" class="btn btn-outline btn-sm" data-adm-view="hall-monitor" data-hm-tab="damages">سجل التوالف</button>` : ''}
              ${(() => { const n = (state.suggestions || []).filter((x) => (x.status || 'new') === 'new').length; return `<button type="button" class="btn btn-outline btn-sm" data-adm-view="hall-monitor" data-hm-tab="suggestions">💡 الاقتراحات${n ? ` (${fmtNum(n)} جديد)` : ''}</button>`; })()}
              ${hasPerm('manage_users') ? `<button type="button" class="btn btn-outline btn-sm" data-adm-view="users-perms">4- الصلاحيات</button>` : ''}
            </div>
          </div>
        </div>
      </div>
    `;

    body.querySelectorAll('[data-adm-jump]').forEach((el) => {
      el.onclick = () => { adminSysState.tab = el.dataset.admJump; renderAdminSystem(hubMc); };
    });
    body.querySelectorAll('[data-adm-view]').forEach((el) => {
      el.onclick = () => {
        if (el.dataset.hmTab) hallMonitorState.tab = el.dataset.hmTab;
        go(el.dataset.admView);
      };
    });
    const evBtn = body.querySelector('#adm-open-eval');
    if (evBtn) evBtn.onclick = () => go('eval-hub');
  }

  function openAdminStaffEditModal(empId, onDone) {
    const it = state.evalEmployees.find((x) => x.id === empId);
    if (!it) return;
    const root = document.getElementById('modal-root');
    if (!root) return;
    const groups = getGroups();
    const curSt = getStaffStatusMeta(it).key;
    const close = () => { root.innerHTML = ''; };
    root.innerHTML = `
      <div class="modal-backdrop" id="ast-bg">
        <div class="modal dm-modal-box" style="max-width:500px;width:100%">
          <div class="modal-header">
            <h3 class="modal-title">✎ تعديل بيانات الموظف</h3>
            <button type="button" class="btn btn-outline btn-xs" id="ast-close">إغلاق</button>
          </div>
          <form id="ast-form">
            <div class="modal-body">
              <div class="form-grid-2">
                <div class="input-group form-full"><label for="ast-name">الاسم الكامل *</label><input id="ast-name" class="form-control" value="${esc(it.name || '')}" required /></div>
                <div class="input-group"><label for="ast-grp">القسم / المجموعة *</label><select id="ast-grp" class="form-control">${groups.map((g) => `<option value="${esc(g.id)}" ${it.groupId === g.id ? 'selected' : ''}>${esc(g.no)} - ${esc(g.name)}</option>`).join('')}</select></div>
                <div class="input-group"><label for="ast-job">المسمى الوظيفي</label><input id="ast-job" class="form-control" placeholder="مثال: مشرف قسم" value="${esc(it.jobTitle || '')}" /></div>
                <div class="input-group"><label for="ast-phone">رقم الجوال</label><input id="ast-phone" type="tel" dir="ltr" class="form-control tabular" placeholder="77xxxxxxx" value="${esc(it.phone || '')}" /></div>
                <div class="input-group"><label for="ast-hire">تاريخ المباشرة</label><input id="ast-hire" type="date" class="form-control tabular" value="${esc(it.hireDate || '')}" /></div>
                <div class="input-group"><label for="ast-status">الحالة</label><select id="ast-status" class="form-control"><option value="active" ${curSt === 'active' ? 'selected' : ''}>نشط</option><option value="leave" ${curSt === 'leave' ? 'selected' : ''}>إجازة</option><option value="stopped" ${curSt === 'stopped' ? 'selected' : ''}>موقوف</option></select></div>
                <div class="input-group"><label for="ast-sup">مشرف القسم</label><select id="ast-sup" class="form-control"><option value="">— تلقائي حسب القسم —</option>${(state.evalSupervisors || []).map((s) => `<option value="${esc(s.id)}" ${it.supervisorId === s.id ? 'selected' : ''}>${esc(s.name)} (${esc(s.groupName || '')})</option>`).join('')}</select></div>
              </div>
            </div>
            <div class="modal-footer" style="display:flex;gap:8px;justify-content:flex-end">
              <button type="button" class="btn btn-outline" id="ast-cancel">إلغاء</button>
              <button type="submit" class="btn btn-primary">حفظ التعديل</button>
            </div>
          </form>
        </div>
      </div>`;
    root.querySelector('#ast-bg').onclick = (e) => { if (e.target.id === 'ast-bg') close(); };
    root.querySelector('#ast-close').onclick = close;
    root.querySelector('#ast-cancel').onclick = close;
    root.querySelector('#ast-form').onsubmit = async (e) => {
      e.preventDefault();
      const name = root.querySelector('#ast-name').value.trim();
      if (!name) return toast('أدخل اسم الموظف', 'warning');
      const grp = getGroupById(root.querySelector('#ast-grp').value);
      const stVal = root.querySelector('#ast-status').value;
      it.name = name;
      if (grp) { it.groupId = grp.id; it.groupName = grp.name; }
      it.jobTitle = root.querySelector('#ast-job').value.trim();
      it.phone = normDigits(root.querySelector('#ast-phone').value).trim();
      it.hireDate = root.querySelector('#ast-hire').value || '';
      it.empStatus = stVal;
      it.active = stVal !== 'stopped';
      it.supervisorId = root.querySelector('#ast-sup').value || '';
      it.updatedAt = new Date().toISOString();
      queueOp(`تحديث بيانات الموظف: ${name}`);
      await persistState();
      close();
      toast(`تم تحديث بيانات «${name}» ✓`, 'success');
      if (typeof onDone === 'function') onDone();
    };
  }

  function renderAdminStaffTab(body, hubMc) {
    const groups = getGroups();
    const list = (state.evalEmployees || []).slice().sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'ar'));
    const jobSuggestions = [...new Set((state.orgPositions || []).map((p) => p.title).filter(Boolean))];
    const activeCnt = list.filter((e) => getStaffStatusMeta(e).key === 'active').length;
    const leaveCnt = list.filter((e) => getStaffStatusMeta(e).key === 'leave').length;
    const stoppedCnt = list.filter((e) => getStaffStatusMeta(e).key === 'stopped').length;

    body.innerHTML = `
      <div class="panel">
        <div class="panel-header">
          <h3 class="panel-title">+ إضافة موظف جديد (بيانات أساسية مربوطة بالتقييم)</h3>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <span class="badge badge-success tabular">نشط: ${fmtNum(activeCnt)}</span>
            <span class="badge badge-warning tabular">إجازة: ${fmtNum(leaveCnt)}</span>
            <span class="badge badge-red tabular">موقوف: ${fmtNum(stoppedCnt)}</span>
          </div>
        </div>
        <div class="panel-body">
          <form id="adm-staff-form">
            <div class="form-grid-3">
              <div class="input-group"><label for="asf-name">الاسم الكامل *</label><input id="asf-name" class="form-control" placeholder="اسم الموظف" required /></div>
              <div class="input-group"><label for="asf-grp">القسم / المجموعة *</label><select id="asf-grp" class="form-control">${groups.map((g) => `<option value="${esc(g.id)}">${esc(g.no)} - ${esc(g.name)}</option>`).join('')}</select></div>
              <div class="input-group"><label for="asf-job">المسمى الوظيفي</label><input id="asf-job" list="asf-job-list" class="form-control" placeholder="مثال: بائع / مشرف قسم" /><datalist id="asf-job-list">${jobSuggestions.map((j) => `<option value="${esc(j)}"></option>`).join('')}</datalist></div>
              <div class="input-group"><label for="asf-phone">رقم الجوال</label><input id="asf-phone" type="tel" dir="ltr" class="form-control tabular" placeholder="77xxxxxxx" /></div>
              <div class="input-group"><label for="asf-hire">تاريخ المباشرة</label><input id="asf-hire" type="date" class="form-control tabular" value="${todayISO()}" /></div>
              <div class="input-group"><label for="asf-status">الحالة</label><select id="asf-status" class="form-control"><option value="active">نشط</option><option value="leave">إجازة</option><option value="stopped">موقوف</option></select></div>
              <div class="input-group"><label for="asf-sup">مشرف القسم</label><select id="asf-sup" class="form-control"><option value="">— تلقائي حسب القسم —</option>${(state.evalSupervisors || []).map((s) => `<option value="${esc(s.id)}">${esc(s.name)} (${esc(s.groupName || '')})</option>`).join('')}</select></div>
              <div class="input-group" style="justify-content:flex-end"><button type="submit" class="btn btn-success" style="height:44px">+ حفظ الموظف</button></div>
            </div>
          </form>
        </div>
      </div>

      <div class="panel">
        <div class="panel-header">
          <h3 class="panel-title">سجل بيانات الموظفين (${fmtNum(list.length)})</h3>
          <div style="display:flex;flex-wrap:wrap;gap:6px">
            <select id="asf-fgrp" class="form-control" style="height:34px;padding:4px 8px;width:auto">
              <option value="all">كل الأقسام</option>
              ${groups.map((g) => `<option value="${esc(g.id)}" ${adminSysState.staffGroup === g.id ? 'selected' : ''}>${esc(g.no)} - ${esc(g.name)}</option>`).join('')}
            </select>
            <select id="asf-fst" class="form-control" style="height:34px;padding:4px 8px;width:auto">
              <option value="all" ${adminSysState.staffStatus === 'all' ? 'selected' : ''}>كل الحالات</option>
              <option value="active" ${adminSysState.staffStatus === 'active' ? 'selected' : ''}>نشط</option>
              <option value="leave" ${adminSysState.staffStatus === 'leave' ? 'selected' : ''}>إجازة</option>
              <option value="stopped" ${adminSysState.staffStatus === 'stopped' ? 'selected' : ''}>موقوف</option>
            </select>
            <input id="asf-search" class="form-control" style="height:34px;min-width:170px" placeholder="بحث بالاسم أو الوظيفة أو الجوال..." value="${esc(adminSysState.staffQ)}" />
          </div>
        </div>
        <div class="panel-body" id="asf-table-host"></div>
      </div>
    `;

    const drawTable = () => {
      const host = body.querySelector('#asf-table-host');
      const q = (adminSysState.staffQ || '').trim().toLowerCase();
      const filtered = list.filter((e) => {
        if (adminSysState.staffGroup !== 'all' && e.groupId !== adminSysState.staffGroup) return false;
        if (adminSysState.staffStatus !== 'all' && getStaffStatusMeta(e).key !== adminSysState.staffStatus) return false;
        if (q) {
          const hay = `${e.name || ''} ${e.jobTitle || ''} ${e.phone || ''} ${getGroupLabel(e) || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
      if (!filtered.length) {
        host.innerHTML = `<div class="empty-state">لا توجد بيانات مطابقة للبحث.</div>`;
        return;
      }
      host.innerHTML = `
        <div class="table-wrap"><table>
          <thead><tr><th>الموظف</th><th>القسم</th><th>المسمى الوظيفي</th><th>الجوال</th><th>المباشرة</th><th>الحالة</th><th>المشرف</th><th style="width:128px">إجراءات</th></tr></thead>
          <tbody>
            ${filtered.map((e) => {
              const sm = getStaffStatusMeta(e);
              const sp = e.supervisorId ? (state.evalSupervisors || []).find((x) => x.id === e.supervisorId) : null;
              return `<tr>
                <td><strong>${esc(e.name)}</strong></td>
                <td><span class="group-badge">${esc(getGroupLabel(e) || '—')}</span></td>
                <td>${esc(e.jobTitle || '—')}</td>
                <td class="tabular" dir="ltr" style="text-align:right">${esc(e.phone || '—')}</td>
                <td class="tabular">${esc(e.hireDate || '—')}</td>
                <td><span class="badge ${sm.cls}">${sm.label}</span></td>
                <td>${sp ? esc(sp.name) : '—'}</td>
                <td>
                  <div style="display:flex;gap:5px;flex-wrap:wrap">
                    <button type="button" class="btn btn-outline btn-xs" data-asf-edit="${esc(e.id)}">✎ تعديل</button>
                    <button type="button" class="btn btn-danger-outline btn-xs" data-asf-del="${esc(e.id)}">🗑 حذف</button>
                  </div>
                </td>
              </tr>`;
            }).join('')}
          </tbody>
        </table></div>`;
      host.querySelectorAll('[data-asf-edit]').forEach((b) => {
        b.onclick = () => openAdminStaffEditModal(b.dataset.asfEdit, () => renderAdminSystem(hubMc));
      });
      host.querySelectorAll('[data-asf-del]').forEach((b) => {
        b.onclick = async () => {
          const id = b.dataset.asfDel;
          const emp = state.evalEmployees.find((x) => x.id === id);
          if (!emp || !confirm(`هل تريد حذف الموظف «${emp.name}» من سجل الموظفين والتقييم؟`)) return;
          if (!state.deletedEvalEmpIds.includes(id)) state.deletedEvalEmpIds.push(id);
          state.evalEmployees = state.evalEmployees.filter((x) => x.id !== id);
          queueOp(`حذف موظف: ${emp.name}`);
          await persistState();
          toast(`تم حذف «${emp.name}»`, 'warning');
          renderAdminSystem(hubMc);
        };
      });
    };

    drawTable();
    body.querySelector('#asf-fgrp').onchange = (e) => { adminSysState.staffGroup = e.target.value; drawTable(); };
    body.querySelector('#asf-fst').onchange = (e) => { adminSysState.staffStatus = e.target.value; drawTable(); };
    body.querySelector('#asf-search').oninput = (e) => { adminSysState.staffQ = e.target.value; drawTable(); };
    body.querySelector('#adm-staff-form').onsubmit = async (e) => {
      e.preventDefault();
      const name = body.querySelector('#asf-name').value.trim();
      if (!name) return toast('أدخل اسم الموظف', 'warning');
      const grp = getGroupById(body.querySelector('#asf-grp').value);
      const stVal = body.querySelector('#asf-status').value;
      const now = new Date().toISOString();
      state.evalEmployees.push({
        id: uid('ee'),
        name,
        groupId: grp ? grp.id : '',
        groupName: grp ? grp.name : '',
        jobTitle: body.querySelector('#asf-job').value.trim(),
        phone: normDigits(body.querySelector('#asf-phone').value).trim(),
        hireDate: body.querySelector('#asf-hire').value || '',
        empStatus: stVal,
        supervisorId: body.querySelector('#asf-sup').value || '',
        active: stVal !== 'stopped',
        createdAt: now,
        updatedAt: now,
      });
      queueOp(`إضافة موظف جديد: ${name}`);
      await persistState();
      toast(`تمت إضافة «${name}» وربطه تلقائياً بشاشة التقييم ✓`, 'success');
      renderAdminSystem(hubMc);
    };
  }

  function openOrgPosEditModal(posId, onDone) {
    const it = state.orgPositions.find((x) => x.id === posId);
    if (!it) return;
    const root = document.getElementById('modal-root');
    if (!root) return;
    const groups = getGroups();
    const otherParents = (state.orgPositions || []).filter((p) => p.id !== posId);
    const close = () => { root.innerHTML = ''; };
    root.innerHTML = `
      <div class="modal-backdrop" id="orgm-bg">
        <div class="modal dm-modal-box" style="max-width:540px;width:100%">
          <div class="modal-header">
            <h3 class="modal-title">✎ تعديل المنصب والوصف الوظيفي</h3>
            <button type="button" class="btn btn-outline btn-xs" id="orgm-close">إغلاق</button>
          </div>
          <form id="orgm-form">
            <div class="modal-body">
              <div class="form-grid-2">
                <div class="input-group form-full"><label for="orgm-title">المسمى الوظيفي / المنصب *</label><input id="orgm-title" class="form-control" value="${esc(it.title || '')}" required /></div>
                <div class="input-group"><label for="orgm-grp">القسم / المجموعة</label><select id="orgm-grp" class="form-control"><option value="">— الإدارة / كل الأقسام —</option>${groups.map((g) => `<option value="${esc(g.id)}" ${it.groupId === g.id ? 'selected' : ''}>${esc(g.no)} - ${esc(g.name)}</option>`).join('')}</select></div>
                <div class="input-group"><label for="orgm-parent">يتبع لـ (المنصب الأعلى)</label><select id="orgm-parent" class="form-control"><option value="">— قمة الهيكل (لا يوجد) —</option>${otherParents.map((p) => `<option value="${esc(p.id)}" ${it.parentId === p.id ? 'selected' : ''}>${esc(p.title)}</option>`).join('')}</select></div>
                <div class="input-group"><label for="orgm-count">عدد الشاغلين / الوظائف</label><input id="orgm-count" type="number" min="1" step="1" class="form-control tabular" value="${esc(it.headcount || 1)}" /></div>
                <div class="input-group form-full"><label for="orgm-desc">الوصف الوظيفي العام *</label><textarea id="orgm-desc" class="form-control" rows="3" required>${esc(it.description || '')}</textarea></div>
                ${hasPerm('manage_tasks') ? `<div class="input-group form-full"><label for="orgm-tasks">المهام اليومية للتقييم (مهمة في كل سطر)</label><textarea id="orgm-tasks" class="form-control" rows="5" placeholder="اكتب كل مهمة يومية في سطر منفصل ليتم تقييمها في 15- متابعة الصالة...">${esc((Array.isArray(it.dailyTasks) ? it.dailyTasks : []).join('\n'))}</textarea></div>` : ''}
              </div>
            </div>
            <div class="modal-footer" style="display:flex;gap:8px;justify-content:flex-end">
              <button type="button" class="btn btn-outline" id="orgm-cancel">إلغاء</button>
              <button type="submit" class="btn btn-primary">حفظ التعديل</button>
            </div>
          </form>
        </div>
      </div>`;
    root.querySelector('#orgm-bg').onclick = (e) => { if (e.target.id === 'orgm-bg') close(); };
    root.querySelector('#orgm-close').onclick = close;
    root.querySelector('#orgm-cancel').onclick = close;
    root.querySelector('#orgm-form').onsubmit = async (e) => {
      e.preventDefault();
      const title = root.querySelector('#orgm-title').value.trim();
      const desc = root.querySelector('#orgm-desc').value.trim();
      if (!title || !desc) return toast('أدخل اسم المنصب والوصف الوظيفي', 'warning');
      const grp = getGroupById(root.querySelector('#orgm-grp').value);
      it.title = title;
      it.groupId = grp ? grp.id : '';
      it.groupName = grp ? grp.name : 'الإدارة العامة';
      it.parentId = root.querySelector('#orgm-parent').value || '';
      it.headcount = Math.max(1, Math.floor(Number(normDigits(root.querySelector('#orgm-count').value)) || 1));
      it.description = desc;
      if (hasPerm('manage_tasks')) {
        const tEl = root.querySelector('#orgm-tasks');
        if (tEl) it.dailyTasks = parseOrgTasksText(tEl.value);
      }
      it.updatedAt = new Date().toISOString();
      queueOp(`تحديث الوصف الوظيفي والمهام: ${title}`);
      await persistState();
      close();
      toast(`تم تحديث «${title}» ✓`, 'success');
      if (typeof onDone === 'function') onDone();
    };
  }

  function renderAdminOrgTab(body, hubMc) {
    const groups = getGroups();
    const list = (state.orgPositions || []).slice().sort((a, b) => (Number(a.order || 0) - Number(b.order || 0)) || String(a.createdAt || '').localeCompare(String(b.createdAt || '')));
    const byId = new Map(list.map((p) => [p.id, p]));
    const depthOf = (p, seen = new Set()) => {
      if (!p || !p.parentId || !byId.has(p.parentId) || seen.has(p.id)) return 0;
      seen.add(p.id);
      return Math.min(4, 1 + depthOf(byId.get(p.parentId), seen));
    };
    const orderedTree = [];
    const visited = new Set();
    const walk = (parentId) => {
      for (const p of list) {
        if (visited.has(p.id)) continue;
        const pid = (p.parentId && byId.has(p.parentId)) ? p.parentId : '';
        if (pid === parentId) {
          visited.add(p.id);
          orderedTree.push({ pos: p, depth: depthOf(p) });
          walk(p.id);
        }
      }
    };
    walk('');
    for (const p of list) if (!visited.has(p.id)) orderedTree.push({ pos: p, depth: 0 });

    const canEditTasks = hasPerm('manage_tasks');
    const canManageUsers = hasPerm('manage_users');
    const activeUsers = (state.users || []).filter((u) => u.active !== false);
    const rolesList = (state.roles || []).slice();
    const roleUsersHTML = rolesList.map((r) => {
      const rUsers = activeUsers.filter((u) => u.roleId === r.id);
      const rTasks = Array.isArray(r.dailyTasks) ? r.dailyTasks.filter(Boolean) : [];
      return `
        <div class="auto-role-card">
          <div class="org-node-head">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
              <strong style="font-size:15px">${esc(r.name)}</strong>
              <span class="badge badge-info tabular">${fmtNum(rUsers.length)} مستخدم</span>
              <span class="badge ${rTasks.length ? 'badge-success' : 'badge-neutral'} tabular">${rTasks.length ? `${fmtNum(rTasks.length)} مهام يومية` : 'مهام افتراضية / غير محددة'}</span>
            </div>
            ${canEditTasks ? `<button type="button" class="btn btn-outline btn-xs" data-auto-role-tasks="${esc(r.id)}">✎ مهام الوظيفة</button>` : ''}
          </div>
          ${rUsers.length
            ? `<div class="auto-user-chip-row">
                ${rUsers.map((u) => {
                  const grps = getUserAllowedGroups(u);
                  const grpText = grps && grps.length ? grps.map((g) => getGroupLabel(g)).join('، ') : (u.section || 'كل الأقسام');
                  const uTasks = Array.isArray(u.dailyTasks) ? u.dailyTasks.filter(Boolean) : [];
                  const uPerms = getUserPerms(u);
                  const isAdmUser = uPerms.includes('manage_users');
                  const uCanEditTasks = isAdmUser || uPerms.includes('manage_tasks');
                  return `
                    <div class="auto-user-chip">
                      <strong>${esc(u.name)}</strong>
                      <span class="muted tabular">(${esc(u.userNo || '')})</span>
                      <span class="group-badge">${esc(grpText)}</span>
                      ${canEditTasks ? `<button type="button" class="btn btn-outline btn-xs" data-auto-user-tasks="${esc(u.id)}">✎ مهامه${uTasks.length ? ` (${fmtNum(uTasks.length)})` : ''}</button>` : ''}
                      ${canManageUsers ? `
                        <label style="display:inline-flex;align-items:center;gap:4px;font-size:11.5px;font-weight:700;cursor:${isAdmUser ? 'default' : 'pointer'};padding:2px 7px;border-radius:999px;background:${uCanEditTasks ? '#ecfdf5' : '#fef2f2'};color:${uCanEditTasks ? '#047857' : '#b91c1c'};border:1px solid ${uCanEditTasks ? '#a7f3d0' : '#fecaca'}" title="منح أو منع صلاحية إضافة وتعديل المهام اليومية">
                          <input type="checkbox" data-toggle-mtask="${esc(u.id)}" ${uCanEditTasks ? 'checked' : ''} ${isAdmUser ? 'disabled' : ''} style="margin:0;width:13px;height:13px" />
                          <span>${isAdmUser ? 'تعديل المهام (إدارة)' : (uCanEditTasks ? 'مسموح تعديل المهام' : 'ممنوع تعديل المهام')}</span>
                        </label>` : ''}
                    </div>`;
                }).join('')}
              </div>`
            : `<div class="muted" style="font-size:12px;margin-top:6px">لا يوجد مستخدمون مرتبطون بهذه الوظيفة بعد — اربط مستخدماً من الأعلى.</div>`}
        </div>`;
    }).join('');

    body.innerHTML = `
      <div class="panel">
        <div class="panel-header">
          <div>
            <h3 class="panel-title">الهيكل التلقائي حسب وظائف وصلاحيات المستخدمين</h3>
            <div class="muted" style="font-size:12px">المشرفون ومشرف الصالة والمخازن يظهرون تلقائياً من حسابات التطبيق · يمكنك منح أو منع صلاحية إضافة وتعديل المهام لكل مستخدم</div>
          </div>
          <button type="button" class="btn btn-success btn-sm" id="auto-open-hm">فتح 15- متابعة الصالة ←</button>
        </div>
        <div class="panel-body">
          <div class="adm-two-col" style="margin-bottom:12px">
            <form id="auto-add-role-form" class="adm-sub-box" style="display:flex;gap:6px;flex-wrap:wrap;align-items:flex-end">
              <div class="input-group" style="flex:1;min-width:160px">
                <label for="auto-role-name">إضافة وظيفة جديدة (مثال: مشتريات)</label>
                <input id="auto-role-name" class="form-control" placeholder="اكتب اسم الوظيفة الجديدة..." required />
              </div>
              <button type="submit" class="btn btn-primary btn-sm" style="height:40px">+ إضافة الوظيفة</button>
            </form>
            <form id="auto-link-user-form" class="adm-sub-box" style="display:flex;gap:6px;flex-wrap:wrap;align-items:flex-end">
              <div class="input-group" style="flex:1;min-width:140px">
                <label for="auto-link-user">ربط مستخدم بوظيفة</label>
                <select id="auto-link-user" class="form-control">
                  ${activeUsers.map((u) => `<option value="${esc(u.id)}">${esc(u.name)} (${esc(u.userNo || '')})</option>`).join('')}
                </select>
              </div>
              <div class="input-group" style="flex:1;min-width:130px">
                <label for="auto-link-role">الوظيفة</label>
                <select id="auto-link-role" class="form-control">
                  ${rolesList.map((r) => `<option value="${esc(r.id)}">${esc(r.name)}</option>`).join('')}
                </select>
              </div>
              <button type="submit" class="btn btn-orange btn-sm" style="height:40px">ربط ✓</button>
            </form>
          </div>
          ${roleUsersHTML}
        </div>
      </div>

      <div class="panel">
        <div class="panel-header">
          <h3 class="panel-title">+ إضافة منصب ووصف وظيفي</h3>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            ${list.length === 0 ? `<button type="button" class="btn btn-orange btn-sm" id="org-seed-btn">✨ إضافة الهيكل الافتراضي للمركز</button>` : ''}
            ${canEditTasks && list.some((p) => !Array.isArray(p.dailyTasks) || !p.dailyTasks.length) ? `<button type="button" class="btn btn-success btn-sm" id="org-fill-tasks-btn">✨ تعبئة المهام اليومية الافتراضية</button>` : ''}
            ${list.length > 0 ? `<button type="button" class="btn btn-outline btn-sm" id="org-print-btn">🖨 طباعة الهيكل PDF</button>` : ''}
          </div>
        </div>
        <div class="panel-body">
          <form id="org-add-form">
            <div class="form-grid-3">
              <div class="input-group"><label for="org-title">المسمى الوظيفي / المنصب *</label><input id="org-title" class="form-control" placeholder="مثال: مشرف الصالة" required /></div>
              <div class="input-group"><label for="org-grp">القسم / المجموعة</label><select id="org-grp" class="form-control"><option value="">— الإدارة / كل الأقسام —</option>${groups.map((g) => `<option value="${esc(g.id)}">${esc(g.no)} - ${esc(g.name)}</option>`).join('')}</select></div>
              <div class="input-group"><label for="org-parent">يتبع لـ (المنصب الأعلى)</label><select id="org-parent" class="form-control"><option value="">— قمة الهيكل (لا يوجد) —</option>${list.map((p) => `<option value="${esc(p.id)}">${esc(p.title)}</option>`).join('')}</select></div>
              <div class="input-group"><label for="org-count">العدد (شاغلي المنصب)</label><input id="org-count" type="number" min="1" step="1" class="form-control tabular" value="1" /></div>
              <div class="input-group form-full"><label for="org-desc">الوصف الوظيفي العام *</label><textarea id="org-desc" class="form-control" rows="2" placeholder="اكتب مسؤوليات هذا المنصب بشكل مختصر..." required></textarea></div>
              ${canEditTasks ? `<div class="input-group form-full"><label for="org-tasks">المهام اليومية للتقييم في 15- متابعة الصالة (مهمة في كل سطر)</label><textarea id="org-tasks" class="form-control" rows="4" placeholder="مثال:&#10;استلام دفعة الإنزال وعدّها قبل العرض&#10;الترتيب الآمن ومنع التالف&#10;التأكد من وجود التسعيرة والباركود"></textarea></div>` : ''}
              <div class="input-group"><button type="submit" class="btn btn-primary" style="height:44px">+ حفظ المنصب</button></div>
            </div>
          </form>
        </div>
      </div>

      <div class="panel">
        <div class="panel-header">
          <h3 class="panel-title">الهيكل الإداري والأوصاف والمهام اليومية (${fmtNum(list.length)})</h3>
        </div>
        <div class="panel-body">
          ${orderedTree.length === 0
            ? `<div class="empty-state">لم يُضف هيكل إداري بعد — اضغط <strong>«✨ إضافة الهيكل الافتراضي للمركز»</strong> للبدء بتسلسل: المدير ← مشرف الصالة ← (مشرفو الأقسام · أمين المخازن · عمل التشفير اليومي).</div>`
            : `<div class="org-tree-list">
                ${orderedTree.map(({ pos, depth }) => {
                  const parentObj = pos.parentId ? byId.get(pos.parentId) : null;
                  const tasks = Array.isArray(pos.dailyTasks) ? pos.dailyTasks.filter(Boolean) : [];
                  return `
                    <div class="org-node-card" style="margin-right:${depth * 20}px">
                      <div class="org-node-head">
                        <div>
                          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                            ${depth > 0 ? `<span class="muted" style="font-weight:800">↳</span>` : `<span class="badge badge-red">قيادة</span>`}
                            <strong style="font-size:15px">${esc(pos.title)}</strong>
                            <span class="group-badge">${esc(pos.groupName || 'الإدارة العامة')}</span>
                            <span class="badge badge-neutral tabular">العدد: ${fmtNum(pos.headcount || 1)}</span>
                            <span class="badge ${tasks.length ? 'badge-success' : 'badge-warning'} tabular">${tasks.length ? `${fmtNum(tasks.length)} مهام يومية` : 'بدون مهام يومية'}</span>
                          </div>
                          ${parentObj ? `<div class="muted" style="font-size:11.5px;margin-top:2px">يتبع لـ: <strong>${esc(parentObj.title)}</strong></div>` : ''}
                        </div>
                        <div style="display:flex;gap:5px;flex-wrap:wrap">
                          <button type="button" class="btn btn-outline btn-xs" data-org-edit="${esc(pos.id)}">✎ تعديل</button>
                          <button type="button" class="btn btn-danger-outline btn-xs" data-org-del="${esc(pos.id)}">🗑 حذف</button>
                        </div>
                      </div>
                      <div class="org-node-desc">${esc(pos.description || '').replace(/\n/g, '<br>')}</div>
                      ${tasks.length ? `
                        <div class="org-tasks-preview">
                          <div class="org-tasks-preview-title">المهام اليومية للتقييم:</div>
                          <ol class="org-tasks-list">${tasks.map((t) => `<li>${esc(t)}</li>`).join('')}</ol>
                        </div>` : ''}
                    </div>`;
                }).join('')}
              </div>`}
        </div>
      </div>
    `;

    const autoHmBtn = body.querySelector('#auto-open-hm');
    if (autoHmBtn) autoHmBtn.onclick = () => { hallMonitorState.tab = 'tasks'; go('hall-monitor'); };

    const addRoleForm = body.querySelector('#auto-add-role-form');
    if (addRoleForm) addRoleForm.onsubmit = async (e) => {
      e.preventDefault();
      const name = body.querySelector('#auto-role-name').value.trim();
      if (!name) return toast('أدخل اسم الوظيفة الجديدة', 'warning');
      if (state.roles.some((r) => String(r.name || '').trim() === name)) {
        return toast(`الوظيفة «${name}» موجودة بالفعل`, 'warning');
      }
      const now = new Date().toISOString();
      state.roles.push({ id: uid('r'), name, permissions: ['report_stock'], dailyTasks: [], updatedAt: now });
      queueOp(`إضافة وظيفة جديدة: ${name}`);
      await persistState();
      toast(`تمت إضافة وظيفة «${name}» ✓ — يمكنك تعديل صلاحياتها من 4- المستخدمين والصلاحيات`, 'success');
      renderAdminSystem(hubMc);
    };

    const linkUserForm = body.querySelector('#auto-link-user-form');
    if (linkUserForm) linkUserForm.onsubmit = async (e) => {
      e.preventDefault();
      const uidVal = body.querySelector('#auto-link-user').value;
      const ridVal = body.querySelector('#auto-link-role').value;
      const u = state.users.find((x) => x.id === uidVal);
      const r = state.roles.find((x) => x.id === ridVal);
      if (!u || !r) return;
      u.roleId = r.id;
      u.updatedAt = new Date().toISOString();
      queueOp(`ربط المستخدم ${u.name} بوظيفة ${r.name}`);
      await persistState();
      toast(`تم ربط «${u.name}» بوظيفة «${r.name}» ✓`, 'success');
      renderAdminSystem(hubMc);
    };

    body.querySelectorAll('[data-auto-role-tasks]').forEach((b) => {
      b.onclick = () => {
        const r = state.roles.find((x) => x.id === b.dataset.autoRoleTasks);
        if (!r) return;
        const rTasks = Array.isArray(r.dailyTasks) && r.dailyTasks.length ? r.dailyTasks : getDefaultTasksForOrgTitle(r.name);
        openDailyTasksEditorModal({
          key: `role_${safeKey(r.id)}`,
          roleId: r.id,
          roleTitle: r.name,
          assigneeName: '',
          groupName: '',
          tasks: rTasks,
          isRoleOnly: true,
        }, todayISO(), () => renderAdminSystem(hubMc));
      };
    });

    body.querySelectorAll('[data-auto-user-tasks]').forEach((b) => {
      b.onclick = () => {
        const u = state.users.find((x) => x.id === b.dataset.autoUserTasks);
        if (!u) return;
        const r = getRole(u.roleId);
        const grps = getUserAllowedGroups(u);
        const grpText = grps && grps.length ? grps.map((g) => getGroupLabel(g)).join('، ') : (u.section || '');
        const uTasks = Array.isArray(u.dailyTasks) && u.dailyTasks.length
          ? u.dailyTasks
          : (Array.isArray(r?.dailyTasks) && r.dailyTasks.length ? r.dailyTasks : getDefaultTasksForOrgTitle(r?.name || ''));
        openDailyTasksEditorModal({
          key: `usr_${safeKey(u.id)}`,
          userId: u.id,
          roleId: r?.id || '',
          roleTitle: r?.name || 'موظف',
          assigneeName: u.name,
          groupName: grpText,
          tasks: uTasks,
        }, todayISO(), () => renderAdminSystem(hubMc));
      };
    });

    body.querySelectorAll('[data-toggle-mtask]').forEach((cb) => {
      cb.onchange = async () => {
        if (!hasPerm('manage_users')) return;
        const u = state.users.find((x) => x.id === cb.dataset.toggleMtask);
        if (!u) return;
        const cur = Array.isArray(u.permissions) ? [...u.permissions] : [...(getRole(u.roleId)?.permissions || [])];
        if (cb.checked) {
          if (!cur.includes('manage_tasks')) cur.push('manage_tasks');
        } else {
          const idx = cur.indexOf('manage_tasks');
          if (idx >= 0) cur.splice(idx, 1);
        }
        u.permissions = [...new Set(cur)];
        u.updatedAt = new Date().toISOString();
        queueOp(`${cb.checked ? 'منح' : 'منع'} صلاحية تعديل المهام لـ: ${u.name}`);
        await persistState();
        toast(`${cb.checked ? 'تم السماح' : 'تم المنع'} لـ «${u.name}» ${cb.checked ? 'بإضافة وتعديل المهام ✓' : 'من تعديل المهام'}`, cb.checked ? 'success' : 'warning');
        renderAdminSystem(hubMc);
      };
    });

    const seedBtn = body.querySelector('#org-seed-btn');
    if (seedBtn) seedBtn.onclick = async () => {
      const now = new Date().toISOString();
      const idMgr = uid('org');
      const idHall = uid('org');
      const seeds = [
        {
          id: idMgr, title: 'المدير', parentId: '', headcount: 1, order: 1, groupName: 'الإدارة العامة',
          description: 'الإشراف العام على المركز، اعتماد الصلاحيات والسياسات، ومراجعة تقارير الإنجاز اليومية والتوالف وتقييم الأداء.',
          dailyTasks: [],
        },
        {
          id: idHall, title: 'مشرف الصالة', parentId: idMgr, headcount: 1, order: 2, groupName: 'إدارة الصالة والتشغيل',
          description: 'المسؤول المباشر عن متابعة مشرفي الأقسام وأمين المخازن وعمل التشفير اليومي، والتأكد من إنجاز المهام ومنع الإخفاقات والتوالف.',
          dailyTasks: getDefaultTasksForOrgTitle('مشرف الصالة'),
        },
        {
          id: uid('org'), title: 'مشرف قسم', parentId: idHall, headcount: 4, order: 3, groupName: 'صالة البيع',
          description: 'استلام بضاعة قسمه، الترتيب الآمن، التسعير والباركود، رفع النواقص، وتوثيق أي صنف تالف بالصورة والعدد والسبب.',
          dailyTasks: getDefaultTasksForOrgTitle('مشرف قسم'),
        },
        {
          id: uid('org'), title: 'أمين المخازن', parentId: idHall, headcount: 1, order: 4, groupName: 'المخازن',
          description: 'استلام الفواتير وتصويرها إجبارياً، تجهيز دفعات الإنزال للصالة في مواعيدها، وتنظيم المخزن وعزل التوالف قبل الإنزال.',
          dailyTasks: getDefaultTasksForOrgTitle('أمين المخازن'),
        },
        {
          id: uid('org'), title: 'عمل التشفير اليومي', parentId: idHall, headcount: 1, order: 5, groupName: 'التشفير واليومية',
          description: 'الإشراف على عمال الأجر اليومي وتشفير البضائع وتسجيل الإنجاز اليومي في شاشة 14- تشفير اليومية.',
          dailyTasks: getDefaultTasksForOrgTitle('عمل التشفير اليومي'),
        },
      ];
      for (const s of seeds) state.orgPositions.push({ ...s, groupId: '', createdAt: now, updatedAt: now });
      queueOp('إضافة الهيكل الإداري الافتراضي والمهام اليومية');
      await persistState();
      toast('تمت إضافة الهيكل الافتراضي مع المهام اليومية ✓', 'success');
      renderAdminSystem(hubMc);
    };

    const fillBtn = body.querySelector('#org-fill-tasks-btn');
    if (fillBtn) fillBtn.onclick = async () => {
      const now = new Date().toISOString();
      let updated = 0;
      for (const p of state.orgPositions) {
        if (Array.isArray(p.dailyTasks) && p.dailyTasks.length) continue;
        const defs = getDefaultTasksForOrgTitle(p.title);
        if (defs.length) {
          p.dailyTasks = defs;
          p.updatedAt = now;
          updated += 1;
        }
      }
      if (!updated) return toast('كل المناصب المطابقة لديها مهام — اضغط «✎ تعديل» لإضافة مهام مخصصة لأي منصب آخر', 'info');
      queueOp(`تعبئة المهام اليومية الافتراضية (${updated} مناصب)`);
      await persistState();
      toast(`تمت تعبئة المهام اليومية لـ ${fmtNum(updated)} مناصب ✓`, 'success');
      renderAdminSystem(hubMc);
    };

    const printBtn = body.querySelector('#org-print-btn');
    if (printBtn) printBtn.onclick = () => {
      printHTML(`
        ${pdfHead('الهيكل الإداري والوصف والمهام اليومية')}
        <table class="pdf-tbl">
          <thead><tr><th>#</th><th>المسمى الوظيفي</th><th>القسم</th><th>يتبع لـ</th><th>العدد</th><th>الوصف والمهام اليومية</th></tr></thead>
          <tbody>
            ${orderedTree.map(({ pos }, i) => {
              const tasks = Array.isArray(pos.dailyTasks) ? pos.dailyTasks.filter(Boolean) : [];
              return `
              <tr>
                <td>${i + 1}</td>
                <td><strong>${esc(pos.title)}</strong></td>
                <td>${esc(pos.groupName || 'الإدارة العامة')}</td>
                <td>${esc(pos.parentId && byId.get(pos.parentId) ? byId.get(pos.parentId).title : '—')}</td>
                <td>${fmtNum(pos.headcount || 1)}</td>
                <td style="text-align:right">${esc(pos.description || '').replace(/\n/g, '<br>')}${tasks.length ? `<div style="margin-top:6px"><strong>المهام اليومية:</strong><br>${tasks.map((t, idx) => `${idx + 1}. ${esc(t)}`).join('<br>')}</div>` : ''}</td>
              </tr>`;
            }).join('')}
          </tbody>
        </table>`, `الهيكل الإداري والمهام - مركز فرصة`);
    };

    body.querySelector('#org-add-form').onsubmit = async (e) => {
      e.preventDefault();
      const title = body.querySelector('#org-title').value.trim();
      const desc = body.querySelector('#org-desc').value.trim();
      if (!title || !desc) return toast('أدخل اسم المنصب والوصف الوظيفي', 'warning');
      const grp = getGroupById(body.querySelector('#org-grp').value);
      const now = new Date().toISOString();
      state.orgPositions.push({
        id: uid('org'),
        title,
        groupId: grp ? grp.id : '',
        groupName: grp ? grp.name : 'الإدارة العامة',
        parentId: body.querySelector('#org-parent').value || '',
        headcount: Math.max(1, Math.floor(Number(normDigits(body.querySelector('#org-count').value)) || 1)),
        description: desc,
        dailyTasks: (canEditTasks && body.querySelector('#org-tasks')) ? parseOrgTasksText(body.querySelector('#org-tasks').value) : [],
        order: state.orgPositions.length + 1,
        createdAt: now,
        updatedAt: now,
      });
      queueOp(`إضافة منصب إداري: ${title}`);
      await persistState();
      toast(`تمت إضافة المنصب «${title}» ✓`, 'success');
      renderAdminSystem(hubMc);
    };

    body.querySelectorAll('[data-org-edit]').forEach((b) => {
      b.onclick = () => openOrgPosEditModal(b.dataset.orgEdit, () => renderAdminSystem(hubMc));
    });
    body.querySelectorAll('[data-org-del]').forEach((b) => {
      b.onclick = async () => {
        const id = b.dataset.orgDel;
        const pos = state.orgPositions.find((x) => x.id === id);
        if (!pos || !confirm(`هل تريد حذف المنصب «${pos.title}»؟`)) return;
        if (!state.deletedOrgPosIds.includes(id)) state.deletedOrgPosIds.push(id);
        state.orgPositions = state.orgPositions.filter((x) => x.id !== id);
        queueOp(`حذف منصب إداري: ${pos.title}`);
        await persistState();
        toast(`تم حذف «${pos.title}»`, 'warning');
        renderAdminSystem(hubMc);
      };
    });
  }

  function openDailyCodingEditModal(recId, onDone) {
    const rec = state.dailyCodings.find((x) => x.id === recId);
    if (!rec) return;
    const root = document.getElementById('modal-root');
    if (!root) return;
    const close = () => { root.innerHTML = ''; };
    root.innerHTML = `
      <div class="modal-backdrop" id="dcm-bg">
        <div class="modal dm-modal-box" style="max-width:480px;width:100%">
          <div class="modal-header">
            <h3 class="modal-title">✎ تعديل سجل تشفير اليومية</h3>
            <button type="button" class="btn btn-outline btn-xs" id="dcm-close">إغلاق</button>
          </div>
          <form id="dcm-form">
            <div class="modal-body">
              <div class="form-grid-2">
                <div class="input-group form-full"><label for="dcm-sup">مشرف موظفي الأجر اليومي *</label><input id="dcm-sup" class="form-control" value="${esc(rec.supervisorName || '')}" required /></div>
                <div class="input-group"><label for="dcm-date">تاريخ العمل *</label><input id="dcm-date" type="date" class="form-control tabular" value="${esc(rec.date || todayISO())}" required /></div>
                <div class="input-group"><label for="dcm-qty">العدد *</label><input id="dcm-qty" type="number" min="1" step="1" class="form-control tabular" value="${esc(rec.qty || 1)}" required /></div>
                <div class="input-group form-full"><label for="dcm-worker">اسم الموظف بالأجر اليومي *</label><input id="dcm-worker" class="form-control" value="${esc(rec.workerName || '')}" required /></div>
                <div class="input-group form-full"><label for="dcm-item">الصنف المشفّر *</label><input id="dcm-item" class="form-control" value="${esc(rec.itemName || '')}" required /></div>
              </div>
            </div>
            <div class="modal-footer" style="display:flex;gap:8px;justify-content:flex-end">
              <button type="button" class="btn btn-outline" id="dcm-cancel">إلغاء</button>
              <button type="submit" class="btn btn-primary">حفظ التعديل</button>
            </div>
          </form>
        </div>
      </div>`;
    root.querySelector('#dcm-bg').onclick = (e) => { if (e.target.id === 'dcm-bg') close(); };
    root.querySelector('#dcm-close').onclick = close;
    root.querySelector('#dcm-cancel').onclick = close;
    root.querySelector('#dcm-form').onsubmit = async (e) => {
      e.preventDefault();
      const sup = root.querySelector('#dcm-sup').value.trim();
      const date = root.querySelector('#dcm-date').value || todayISO();
      const worker = root.querySelector('#dcm-worker').value.trim();
      const item = root.querySelector('#dcm-item').value.trim();
      const qty = Math.floor(Number(normDigits(root.querySelector('#dcm-qty').value)));
      if (!sup || !worker || !item || !qty || qty <= 0) return toast('تحقق من تعبئة جميع الحقول بشكل صحيح', 'warning');
      rec.supervisorName = sup;
      rec.date = date;
      rec.workerName = worker;
      rec.itemName = item;
      rec.qty = qty;
      rec.updatedAt = new Date().toISOString();
      queueOp(`تعديل تشفير اليومية: ${worker} (${qty} قطعة)`);
      await persistState();
      close();
      toast('تم تعديل السجل بنجاح ✓', 'success');
      if (typeof onDone === 'function') onDone();
    };
  }

  function renderDailyCodingScreen(mc) {
    if (!hasPerm('daily_coding')) {
      mc.innerHTML = `<div class="empty-state">ليس لديك صلاحية الوصول إلى شاشة «14- تشفير اليومية».</div>`;
      return;
    }
    ensureAdminSystemState();
    mc.innerHTML = `
      <div class="panel" style="margin-bottom:14px">
        <div class="panel-header">
          <div>
            <h3 class="panel-title">14- تشفير اليومية</h3>
            <div class="muted" style="font-size:12px">تسجيل ومتابعة إنجاز موظفي الأجر اليومي في تشفير البضائع</div>
          </div>
          <button type="button" class="btn btn-outline btn-sm" id="dc-home-btn">← الرئيسية</button>
        </div>
      </div>
      <div id="dc-screen-body"></div>
    `;
    mc.querySelector('#dc-home-btn').onclick = () => go('home');
    renderAdminDailyCodingTab(mc.querySelector('#dc-screen-body'), () => renderDailyCodingScreen(mc));
  }

  function renderAdminDailyCodingTab(body, rerender) {
    if (!dailyCodingDraft.supervisorName) dailyCodingDraft.supervisorName = currentUser?.name || '';
    if (!dailyCodingDraft.date) dailyCodingDraft.date = todayISO();

    const allRecords = (state.dailyCodings || []).slice()
      .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')) || String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
    const supSuggestions = [...new Set([
      ...(state.evalSupervisors || []).map((s) => s.name),
      ...(state.users || []).filter((u) => u.active !== false).map((u) => u.name),
      ...allRecords.map((r) => r.supervisorName),
    ].map((x) => String(x || '').trim()).filter(Boolean))];
    const workerSuggestions = [...new Set(allRecords.map((r) => String(r.workerName || '').trim()).filter(Boolean))];
    const itemSuggestions = [...new Set([
      ...allRecords.map((r) => r.itemName),
      ...(state.barcodeQueue || []).slice(0, 80).map((b) => b.name),
      ...(state.items || []).slice(0, 80).map((i) => i.name),
    ].map((x) => String(x || '').trim()).filter(Boolean))];
    const supFilterList = [...new Set(allRecords.map((r) => String(r.supervisorName || '').trim()).filter(Boolean))];
    const approvedCoding = sortDispatchOrders((state.dispatchOrders || []).filter((x) => x.status === 'approved_coding'));

    body.innerHTML = `
      ${approvedCoding.length ? `
        <div class="panel" style="margin-bottom:14px;border-color:#93c5fd;background:#f8fbff">
          <div class="panel-header">
            <h3 class="panel-title">📋 أولوية التشفير المعتمدة (${fmtNum(approvedCoding.length)})</h3>
            ${(hasPerm('dispatch_request') || hasPerm('dispatch_approve')) ? `<button type="button" class="btn btn-outline btn-xs" id="dc-open-orders">إدارة الأوامر</button>` : ''}
          </div>
          <div class="panel-body" style="padding:10px 12px;display:flex;flex-wrap:wrap;gap:8px">
            ${approvedCoding.map((o, idx) => {
              const rem = Math.max(0, Number(o.targetQty || 0) - Number(o.codedQty || 0));
              const isSel = dailyCodingDraft.linkedOrderId === o.id;
              return `<button type="button" class="btn ${isSel ? 'btn-primary' : 'btn-outline'} btn-sm" data-dc-pickord="${esc(o.id)}" style="text-align:right;height:auto;padding:6px 10px">
                <span>${o.urgent ? '🔥 ' : ''}<strong>#${idx + 1}</strong> ${esc(o.itemName)} — باقي <strong class="tabular">${fmtNum(rem)}</strong>/${fmtNum(o.targetQty)}</span>
              </button>`;
            }).join('')}
          </div>
        </div>` : ''}
      <div class="panel">
        <div class="panel-header">
          <h3 class="panel-title">+ تسجيل إنجاز تشفير اليومية</h3>
          <span class="badge badge-success tabular">اليوم: ${esc(todayISO())}</span>
        </div>
        <div class="panel-body">
          <form id="dc-form">
            <div class="form-grid-3">
              <div class="input-group">
                <label for="dc-sup">مشرف موظفي الأجر اليومي *</label>
                <input id="dc-sup" list="dc-sup-list" class="form-control" placeholder="اسم المشرف" value="${esc(dailyCodingDraft.supervisorName)}" required />
                <datalist id="dc-sup-list">${supSuggestions.map((s) => `<option value="${esc(s)}"></option>`).join('')}</datalist>
              </div>
              <div class="input-group">
                <label for="dc-date">تاريخ العمل *</label>
                <input id="dc-date" type="date" class="form-control tabular" value="${esc(dailyCodingDraft.date)}" required />
              </div>
              <div class="input-group">
                <label for="dc-worker">اسم الموظف بالأجر اليومي *</label>
                <input id="dc-worker" list="dc-worker-list" class="form-control" placeholder="اسم عامل اليومية" value="${esc(dailyCodingDraft.workerName)}" required />
                <datalist id="dc-worker-list">${workerSuggestions.map((w) => `<option value="${esc(w)}"></option>`).join('')}</datalist>
              </div>
              <div class="input-group">
                <label for="dc-item">الصنف المشفّر *</label>
                <input id="dc-item" list="dc-item-list" class="form-control" placeholder="اسم أو رقم الصنف" value="${esc(dailyCodingDraft.itemName)}" required />
                <datalist id="dc-item-list">${itemSuggestions.map((i) => `<option value="${esc(i)}"></option>`).join('')}</datalist>
              </div>
              <div class="input-group">
                <label for="dc-qty">العدد *</label>
                <input id="dc-qty" type="number" min="1" step="1" inputmode="numeric" class="form-control tabular" placeholder="عدد القطع" value="${esc(dailyCodingDraft.qty)}" required />
              </div>
              <div class="input-group" style="justify-content:flex-end">
                <button type="submit" class="btn btn-primary" style="height:44px">+ حفظ الإنجاز</button>
              </div>
            </div>
          </form>
        </div>
      </div>

      <div class="panel">
        <div class="panel-header">
          <h3 class="panel-title">التصفية والملخص التلقائي</h3>
          <button type="button" class="btn btn-outline btn-sm" id="dc-print-btn">🖨 طباعة / PDF كشف اليومية</button>
        </div>
        <div class="panel-body">
          <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-bottom:12px">
            <div class="inv-view-toggle">
              <button type="button" class="${adminSysState.dcPreset === 'today' ? 'active' : ''}" data-dc-pre="today">اليوم</button>
              <button type="button" class="${adminSysState.dcPreset === 'week' ? 'active' : ''}" data-dc-pre="week">هذا الأسبوع</button>
              <button type="button" class="${adminSysState.dcPreset === 'month' ? 'active' : ''}" data-dc-pre="month">هذا الشهر</button>
              <button type="button" class="${adminSysState.dcPreset === 'all' ? 'active' : ''}" data-dc-pre="all">الكل</button>
            </div>
            <input type="date" id="dc-from" class="form-control tabular" style="width:auto;height:36px;padding:4px 8px" value="${esc(adminSysState.dcFrom)}" title="من تاريخ" />
            <input type="date" id="dc-to" class="form-control tabular" style="width:auto;height:36px;padding:4px 8px" value="${esc(adminSysState.dcTo)}" title="إلى تاريخ" />
            <select id="dc-fsup" class="form-control" style="width:auto;height:36px;padding:4px 8px">
              <option value="all">كل المشرفين</option>
              ${supFilterList.map((s) => `<option value="${esc(s)}" ${adminSysState.dcSup === s ? 'selected' : ''}>${esc(s)}</option>`).join('')}
            </select>
            <input id="dc-search" class="form-control" style="flex:1;min-width:170px;height:36px" placeholder="بحث باسم العامل أو الصنف أو المشرف..." value="${esc(adminSysState.dcQ)}" />
          </div>
          <div id="dc-results-host"></div>
        </div>
      </div>
    `;

    const getFiltered = () => {
      const q = (adminSysState.dcQ || '').trim().toLowerCase();
      return allRecords.filter((r) => {
        const d = String(r.date || '').slice(0, 10);
        if (adminSysState.dcFrom && d < adminSysState.dcFrom) return false;
        if (adminSysState.dcTo && d > adminSysState.dcTo) return false;
        if (adminSysState.dcSup !== 'all' && String(r.supervisorName || '').trim() !== adminSysState.dcSup) return false;
        if (q) {
          const hay = `${r.supervisorName || ''} ${r.workerName || ''} ${r.itemName || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
    };

    const drawResults = () => {
      const host = body.querySelector('#dc-results-host');
      const rows = getFiltered();
      const today = todayISO();
      const todayTotal = allRecords.filter((r) => String(r.date || '').slice(0, 10) === today).reduce((s, r) => s + Number(r.qty || 0), 0);
      const periodTotal = rows.reduce((s, r) => s + Number(r.qty || 0), 0);
      const wMap = new Map();
      const sMap = new Map();
      for (const r of rows) {
        const wk = String(r.workerName || 'غير محدد').trim();
        if (!wMap.has(wk)) wMap.set(wk, { name: wk, qty: 0, records: 0, days: new Set() });
        const w = wMap.get(wk);
        w.qty += Number(r.qty || 0);
        w.records += 1;
        if (r.date) w.days.add(String(r.date).slice(0, 10));

        const sk = String(r.supervisorName || 'غير محدد').trim();
        if (!sMap.has(sk)) sMap.set(sk, { name: sk, qty: 0, records: 0, workers: new Set() });
        const sp = sMap.get(sk);
        sp.qty += Number(r.qty || 0);
        sp.records += 1;
        sp.workers.add(wk);
      }
      const workerSummary = [...wMap.values()].sort((a, b) => b.qty - a.qty);
      const supSummary = [...sMap.values()].sort((a, b) => b.qty - a.qty);

      host.innerHTML = `
        <div class="adm-kpi-grid" style="margin-bottom:14px">
          <div class="adm-kpi-card good"><small>إجمالي قطع اليوم</small><strong class="tabular">${fmtNum(todayTotal)}</strong><span>${esc(today)}</span></div>
          <div class="adm-kpi-card"><small>إجمالي قطع الفترة</small><strong class="tabular">${fmtNum(periodTotal)}</strong><span>حسب الفلتر الحالي</span></div>
          <div class="adm-kpi-card info"><small>عدد عمّال اليومية</small><strong class="tabular">${fmtNum(workerSummary.length)}</strong><span>مشاركون في الفترة</span></div>
          <div class="adm-kpi-card warn"><small>عدد السجلات</small><strong class="tabular">${fmtNum(rows.length)}</strong><span>مشرفون: ${fmtNum(supSummary.length)}</span></div>
        </div>

        ${rows.length === 0 ? `<div class="empty-state">لا توجد سجلات تشفير في هذه الفترة بعد.</div>` : `
          <div class="adm-two-col" style="margin-bottom:14px">
            <div class="adm-sub-box">
              <div class="adm-sub-title">ملخص حسب الموظف بالأجر اليومي</div>
              <div class="table-wrap"><table>
                <thead><tr><th>العامل</th><th>الأيام</th><th>السجلات</th><th>إجمالي القطع</th><th>معدل اليوم</th></tr></thead>
                <tbody>${workerSummary.map((w) => {
                  const dc = w.days.size || 1;
                  return `<tr><td><strong>${esc(w.name)}</strong></td><td class="tabular">${fmtNum(dc)}</td><td class="tabular">${fmtNum(w.records)}</td><td class="tabular"><strong style="color:var(--brand-red-dark)">${fmtNum(w.qty)}</strong></td><td class="tabular">${fmtNum(Math.round(w.qty / dc))}</td></tr>`;
                }).join('')}</tbody>
              </table></div>
            </div>
            <div class="adm-sub-box">
              <div class="adm-sub-title">ملخص حسب المشرف</div>
              <div class="table-wrap"><table>
                <thead><tr><th>المشرف</th><th>العمال</th><th>السجلات</th><th>إجمالي القطع</th></tr></thead>
                <tbody>${supSummary.map((sp) => `<tr><td><strong>${esc(sp.name)}</strong></td><td class="tabular">${fmtNum(sp.workers.size)}</td><td class="tabular">${fmtNum(sp.records)}</td><td class="tabular"><strong style="color:#047857">${fmtNum(sp.qty)}</strong></td></tr>`).join('')}</tbody>
              </table></div>
            </div>
          </div>

          <div class="adm-sub-box">
            <div class="adm-sub-title">سجل التشفير التفصيلي (${fmtNum(rows.length)})</div>
            <div class="table-wrap"><table>
              <thead><tr><th>تاريخ العمل</th><th>المشرف</th><th>الموظف بالأجر اليومي</th><th>الصنف المشفّر</th><th>العدد</th><th style="width:128px">إجراءات</th></tr></thead>
              <tbody>
                ${rows.map((r) => `<tr>
                  <td class="tabular">${esc(r.date || '—')}</td>
                  <td>${esc(r.supervisorName || '—')}</td>
                  <td><strong>${esc(r.workerName || '—')}</strong></td>
                  <td>${esc(r.itemName || '—')}</td>
                  <td class="tabular"><strong style="color:var(--brand-red-dark);font-size:14.5px">${fmtNum(r.qty)}</strong></td>
                  <td>
                    <div style="display:flex;gap:5px;flex-wrap:wrap">
                      <button type="button" class="btn btn-outline btn-xs" data-dc-edit="${esc(r.id)}">✎ تعديل</button>
                      <button type="button" class="btn btn-danger-outline btn-xs" data-dc-del="${esc(r.id)}">🗑 حذف</button>
                    </div>
                  </td>
                </tr>`).join('')}
              </tbody>
            </table></div>
          </div>`}
      `;

      host.querySelectorAll('[data-dc-edit]').forEach((b) => {
        b.onclick = () => openDailyCodingEditModal(b.dataset.dcEdit, () => rerender());
      });
      host.querySelectorAll('[data-dc-del]').forEach((b) => {
        b.onclick = async () => {
          const id = b.dataset.dcDel;
          const rec = state.dailyCodings.find((x) => x.id === id);
          if (!rec || !confirm(`هل تريد حذف سجل «${rec.workerName} — ${rec.itemName} (${rec.qty})»؟`)) return;
          if (!state.deletedDailyCodingIds.includes(id)) state.deletedDailyCodingIds.push(id);
          state.dailyCodings = state.dailyCodings.filter((x) => x.id !== id);
          queueOp(`حذف سجل تشفير يومية: ${rec.workerName} (${rec.qty})`);
          await persistState();
          toast('تم حذف السجل', 'warning');
          rerender();
        };
      });
    };

    drawResults();
    body.querySelector('#dc-sup').oninput = (e) => { dailyCodingDraft.supervisorName = e.target.value; };
    body.querySelector('#dc-date').onchange = (e) => { dailyCodingDraft.date = e.target.value; };
    body.querySelector('#dc-worker').oninput = (e) => { dailyCodingDraft.workerName = e.target.value; };
    body.querySelector('#dc-item').oninput = (e) => { dailyCodingDraft.itemName = e.target.value; };
    body.querySelector('#dc-qty').oninput = (e) => { dailyCodingDraft.qty = e.target.value; };

    const openOrdBtn = body.querySelector('#dc-open-orders');
    if (openOrdBtn) openOrdBtn.onclick = () => { dispatchOrderState.tab = 'coding'; go('dispatch-orders'); };
    body.querySelectorAll('[data-dc-pickord]').forEach((b) => {
      b.onclick = () => {
        const o = (state.dispatchOrders || []).find((x) => x.id === b.dataset.dcPickord);
        if (!o) return;
        dailyCodingDraft.linkedOrderId = o.id;
        dailyCodingDraft.itemName = o.itemName;
        dailyCodingDraft.qty = String(Math.max(1, Number(o.targetQty || 1) - Number(o.codedQty || 0)));
        rerender();
      };
    });

    body.querySelector('#dc-form').onsubmit = async (e) => {
      e.preventDefault();
      const sup = (dailyCodingDraft.supervisorName || '').trim();
      const date = dailyCodingDraft.date || todayISO();
      const worker = (dailyCodingDraft.workerName || '').trim();
      const item = (dailyCodingDraft.itemName || '').trim();
      const qty = Math.floor(Number(normDigits(dailyCodingDraft.qty)));
      if (!sup) { toast('أدخل اسم مشرف الأجر اليومي', 'warning'); return body.querySelector('#dc-sup').focus(); }
      if (!worker) { toast('أدخل اسم الموظف بالأجر اليومي', 'warning'); return body.querySelector('#dc-worker').focus(); }
      if (!item) { toast('أدخل الصنف المشفّر', 'warning'); return body.querySelector('#dc-item').focus(); }
      if (!qty || qty <= 0) { toast('أدخل العدد بشكل صحيح', 'warning'); return body.querySelector('#dc-qty').focus(); }

      let linkedOrd = dailyCodingDraft.linkedOrderId
        ? (state.dispatchOrders || []).find((x) => x.id === dailyCodingDraft.linkedOrderId && x.status === 'approved_coding')
        : null;
      if (!linkedOrd) {
        linkedOrd = approvedCoding.find((x) => String(x.itemName || '').trim().toLowerCase() === item.toLowerCase()) || null;
      }
      let outsidePlanReason = '';
      if (!linkedOrd && approvedCoding.length > 0 && !hasPerm('dispatch_approve')) {
        const r = prompt('هذا الصنف غير موجود في خطة التشفير المعتمدة.\nاكتب سبب التشفير الاستثنائي (إجباري، سيظهر للمشرف والإدارة):');
        if (!r || !r.trim()) { toast('تم الإلغاء — اختر صنفاً من الأولوية المعتمدة أو اكتب سبب الاستثناء.', 'warning'); return; }
        outsidePlanReason = r.trim();
      }

      const now = new Date().toISOString();
      state.dailyCodings.unshift({
        id: uid('dc'),
        supervisorName: sup,
        date,
        workerName: worker,
        itemName: item,
        qty,
        orderId: linkedOrd ? linkedOrd.id : '',
        outsidePlanReason,
        createdById: currentUser?.id || '',
        createdByName: currentUser?.name || '',
        createdAt: now,
        updatedAt: now,
      });

      let extraMsg = '';
      if (linkedOrd) {
        linkedOrd.codedQty = Number(linkedOrd.codedQty || 0) + qty;
        linkedOrd.updatedAt = now;
        if (linkedOrd.codedQty >= Number(linkedOrd.targetQty || 0)) {
          if (linkedOrd.path === 'both') {
            linkedOrd.status = 'approved_floor';
            extraMsg = ' — اكتمل التشفير ونُقل تلقائياً لأولوية الإنزال للصالة ✓';
          } else {
            linkedOrd.status = 'done';
            extraMsg = ' — اكتمل أمر التشفير بالكامل ✓';
          }
        }
      }

      dailyCodingDraft.itemName = '';
      dailyCodingDraft.qty = '';
      dailyCodingDraft.linkedOrderId = '';
      queueOp(`تشفير يومية: ${worker} — ${item} (${qty} قطعة) / مشرف: ${sup}`);
      await persistState();
      toast(`تم حفظ إنجاز «${worker}» (${fmtNum(qty)} قطعة)${extraMsg}`, 'success');
      rerender();
      const nextItem = document.getElementById('dc-item');
      if (nextItem) nextItem.focus();
    };

    body.querySelectorAll('[data-dc-pre]').forEach((b) => {
      b.onclick = () => {
        applyDcPreset(b.dataset.dcPre);
        rerender();
      };
    });
    body.querySelector('#dc-from').onchange = (e) => { adminSysState.dcFrom = e.target.value; adminSysState.dcPreset = 'custom'; drawResults(); };
    body.querySelector('#dc-to').onchange = (e) => { adminSysState.dcTo = e.target.value; adminSysState.dcPreset = 'custom'; drawResults(); };
    body.querySelector('#dc-fsup').onchange = (e) => { adminSysState.dcSup = e.target.value; drawResults(); };
    body.querySelector('#dc-search').oninput = (e) => { adminSysState.dcQ = e.target.value; drawResults(); };
    body.querySelector('#dc-print-btn').onclick = () => {
      const rows = getFiltered();
      if (!rows.length) return toast('لا توجد سجلات للطباعة في الفترة المختارة', 'warning');
      const total = rows.reduce((s, r) => s + Number(r.qty || 0), 0);
      const periodLbl = (adminSysState.dcFrom || adminSysState.dcTo)
        ? `من ${adminSysState.dcFrom || 'البداية'} إلى ${adminSysState.dcTo || 'اليوم'}`
        : 'جميع السجلات';
      const wMap = new Map();
      for (const r of rows) {
        const wk = String(r.workerName || 'غير محدد').trim();
        if (!wMap.has(wk)) wMap.set(wk, { name: wk, qty: 0, days: new Set() });
        wMap.get(wk).qty += Number(r.qty || 0);
        if (r.date) wMap.get(wk).days.add(String(r.date).slice(0, 10));
      }
      const wRows = [...wMap.values()].sort((a, b) => b.qty - a.qty);
      printHTML(`
        ${pdfHead(`كشف تشفير البضائع للأجر اليومي (${periodLbl})`)}
        <div style="margin-bottom:10px;font-weight:700">الإجمالي العام: <strong>${fmtNum(total)}</strong> قطعة · عدد السجلات: <strong>${fmtNum(rows.length)}</strong></div>
        <h3 style="margin:10px 0 6px;font-size:14px">ملخص حسب الموظف بالأجر اليومي</h3>
        <table class="pdf-tbl">
          <thead><tr><th>#</th><th>الموظف بالأجر اليومي</th><th>أيام العمل</th><th>إجمالي القطع</th></tr></thead>
          <tbody>${wRows.map((w, i) => `<tr><td>${i + 1}</td><td><strong>${esc(w.name)}</strong></td><td>${fmtNum(w.days.size)}</td><td><strong>${fmtNum(w.qty)}</strong></td></tr>`).join('')}</tbody>
        </table>
        <h3 style="margin:12px 0 6px;font-size:14px">التفاصيل</h3>
        <table class="pdf-tbl">
          <thead><tr><th>#</th><th>التاريخ</th><th>المشرف</th><th>الموظف</th><th>الصنف المشفّر</th><th>العدد</th></tr></thead>
          <tbody>${rows.map((r, i) => `<tr><td>${i + 1}</td><td>${esc(r.date || '')}</td><td>${esc(r.supervisorName || '')}</td><td>${esc(r.workerName || '')}</td><td>${esc(r.itemName || '')}</td><td><strong>${fmtNum(r.qty)}</strong></td></tr>`).join('')}</tbody>
        </table>`, `كشف تشفير اليومية - ${todayISO()}`);
    };
  }

  /* ==========================================================================
     v63: 15- متابعة الصالة (المهام اليومية + التوالف بالصور)
     ========================================================================== */
  function safeKey(s) {
    return String(s || 'x').replace(/[^a-zA-Z0-9\u0600-\u06FF_-]/g, '_').slice(0, 60) || 'x';
  }

  function calcPeriodBounds(preset) {
    const today = todayISO();
    if (preset === 'today') return { from: today, to: today, label: `اليوم (${today})` };
    if (preset === 'week') {
      const win = getEvalPeriodWindow();
      const d = new Date();
      const satOff = (d.getDay() + 1) % 7;
      const start = new Date(d.getFullYear(), d.getMonth(), d.getDate() - satOff);
      const p = (v) => String(v).padStart(2, '0');
      const from = win.period === 'weekly'
        ? win.startISO
        : `${start.getFullYear()}-${p(start.getMonth() + 1)}-${p(start.getDate())}`;
      return { from, to: today, label: `هذا الأسبوع (${from} إلى ${today})` };
    }
    if (preset === 'month') {
      const from = `${today.slice(0, 7)}-01`;
      return { from, to: today, label: `هذا الشهر (${from} إلى ${today})` };
    }
    return { from: '', to: '', label: 'جميع السجلات' };
  }

  function applyDmgPreset(preset) {
    const b = calcPeriodBounds(preset);
    hallMonitorState.dmgPreset = preset;
    hallMonitorState.dmgFrom = b.from;
    hallMonitorState.dmgTo = b.to;
  }

  function buildHallMonitorTargets() {
    const positions = (state.orgPositions || []).slice()
      .sort((a, b) => (Number(a.order || 0) - Number(b.order || 0)) || String(a.createdAt || '').localeCompare(String(b.createdAt || '')));
    const deptPos = positions.find((p) => String(p.title || '').includes('مشرف قسم')) || null;
    const findPosByRole = (rName) => {
      const n = String(rName || '').trim();
      if (!n) return null;
      return positions.find((p) => String(p.title || '').trim() === n)
        || (n.includes('مشرف قسم') ? deptPos : null)
        || (n.includes('مخزن') ? positions.find((p) => String(p.title || '').includes('مخزن')) : null)
        || (n.includes('صال') || n.includes('مشرف عام') ? positions.find((p) => String(p.title || '').includes('صال') || String(p.title || '').includes('مشرف عام')) : null)
        || (n.includes('تشفير') ? positions.find((p) => String(p.title || '').includes('تشفير')) : null)
        || null;
    };

    const targets = [];
    const seenUserIds = new Set();
    const seenSupIds = new Set();
    const seenPosIds = new Set();
    const activeSups = (state.evalSupervisors || []).filter((s) => s.active !== false);
    const activeUsers = (state.users || []).filter((u) => u.active !== false);

    const isWarehouseOrOfficeRole = (roleTitleStr) => {
      const n = String(roleTitleStr || '').trim();
      return n.includes('مخزن') || n.includes('مخازن') || n.includes('تصوير') || n.includes('محاسب') || n.includes('مدخل') || n.includes('مراجع') || n.includes('مشتريات');
    };

    // 1. Auto-pull floor/department supervisors from App Users (NO warehouse/back-office!)
    for (const u of activeUsers) {
      const r = getRole(u.roleId);
      const rName = r?.name || 'موظف';
      const perms = getUserPerms(u);
      const isPureAdmin = (u.roleId === 'r_admin' || perms.includes('manage_users')) && !(Array.isArray(u.dailyTasks) && u.dailyTasks.length);
      if (isPureAdmin) continue;
      if (isWarehouseOrOfficeRole(rName) && !perms.includes('section_receive')) continue;
      const uCustom = Array.isArray(u.dailyTasks) ? u.dailyTasks.filter(Boolean) : [];
      const rCustom = Array.isArray(r?.dailyTasks) ? r.dailyTasks.filter(Boolean) : [];
      const linkedSup = activeSups.find((s) => s.userId === u.id) || null;
      const supCustom = (linkedSup && Array.isArray(linkedSup.dailyTasks)) ? linkedSup.dailyTasks.filter(Boolean) : [];
      const isFloorTarget = perms.includes('section_receive') || rName.includes('مشرف قسم') || Boolean(linkedSup) || (uCustom.length > 0 && !isWarehouseOrOfficeRole(rName));
      if (!isFloorTarget) continue;

      const pos = findPosByRole(rName);
      const posTasks = (pos && Array.isArray(pos.dailyTasks)) ? pos.dailyTasks.filter(Boolean) : [];
      const tasks = uCustom.length ? uCustom
        : (supCustom.length ? supCustom
          : (rCustom.length ? rCustom
            : (posTasks.length ? posTasks : getDefaultTasksForOrgTitle(rName))));

      const grps = getUserAllowedGroups(u);
      const grpLabel = grps && grps.length ? grps.map((g) => getGroupLabel(g)).join('، ') : (linkedSup?.groupName || u.section || '');
      const displayTitle = (rName === 'مشرف قسم' || rName.includes('مشرف قسم')) && grps && grps.length
        ? `مشرف قسم ${grps.map((g) => getGroupById(g)?.name || '').filter(Boolean).join('، ')}`
        : rName;

      seenUserIds.add(u.id);
      if (linkedSup) seenSupIds.add(linkedSup.id);
      if (pos) seenPosIds.add(pos.id);

      targets.push({
        key: `usr_${safeKey(u.id)}`,
        userId: u.id,
        roleId: r?.id || '',
        supId: linkedSup?.id || '',
        orgPosId: pos?.id || '',
        roleTitle: displayTitle,
        baseRoleName: rName,
        assigneeName: u.name || displayTitle,
        assigneeUserId: u.id,
        groupId: (grps && grps[0]) || linkedSup?.groupId || '',
        groupName: grpLabel,
        tasks,
        hasCustomTasks: uCustom.length > 0 || supCustom.length > 0,
        isSupervisor: true,
      });
    }

    // 2. Include any evalSupervisors not yet linked to an active app user
    const deptTasks = (deptPos && Array.isArray(deptPos.dailyTasks) && deptPos.dailyTasks.length)
      ? deptPos.dailyTasks.filter(Boolean)
      : getDefaultTasksForOrgTitle('مشرف قسم');
    for (const s of activeSups) {
      if (seenSupIds.has(s.id) || (s.userId && seenUserIds.has(s.userId))) continue;
      const customTasks = Array.isArray(s.dailyTasks) ? s.dailyTasks.filter(Boolean) : [];
      const grpLabel = s.groupName || 'صالة البيع';
      targets.push({
        key: `sup_${safeKey(s.id)}`,
        supId: s.id,
        orgPosId: deptPos ? deptPos.id : '',
        roleTitle: s.groupName ? `مشرف قسم ${s.groupName}` : 'مشرف قسم',
        baseRoleName: 'مشرف قسم',
        assigneeName: s.name || 'مشرف قسم',
        assigneeUserId: s.userId || s.id || '',
        groupId: s.groupId || '',
        groupName: grpLabel,
        tasks: customTasks.length ? customTasks : deptTasks,
        hasCustomTasks: customTasks.length > 0,
        isSupervisor: true,
      });
    }

    // 3. Include remaining floor-supervisor orgPositions only (NO warehouse/admin!)
    for (const p of positions) {
      if (seenPosIds.has(p.id)) continue;
      if (isWarehouseOrOfficeRole(p.title)) continue;
      if (deptPos && p.id === deptPos.id && targets.some((x) => x.baseRoleName === 'مشرف قسم')) continue;
      if (!String(p.title || '').includes('مشرف')) continue;
      if (String(p.title || '').includes('مدير')) continue;
      if (String(p.title || '').includes('الصالة') || String(p.title || '').includes('صالة')) continue;
      const tasks = Array.isArray(p.dailyTasks) ? p.dailyTasks.filter(Boolean) : [];
      const fallbackTasks = tasks.length ? tasks : getDefaultTasksForOrgTitle(p.title);
      const lastRec = (state.dailyTaskLogs || []).find((x) => x.orgPosId === p.id && x.assigneeName);
      targets.push({
        key: `pos_${safeKey(p.id)}`,
        orgPosId: p.id,
        roleTitle: p.title,
        baseRoleName: p.title,
        assigneeName: lastRec ? lastRec.assigneeName : '',
        assigneeUserId: '',
        groupId: p.groupId || '',
        groupName: p.groupName || '',
        tasks: fallbackTasks,
        isSupervisor: true,
      });
    }

    if (!targets.length) {
      targets.push({
        key: `def_${safeKey('مشرف قسم')}`,
        orgPosId: '',
        roleTitle: 'مشرف قسم',
        baseRoleName: 'مشرف قسم',
        assigneeName: '',
        assigneeUserId: '',
        groupId: '',
        groupName: 'صالة البيع',
        tasks: getDefaultTasksForOrgTitle('مشرف قسم'),
        isSupervisor: true,
      });
    }
    return targets;
  }

  function calcChecksPct(checks) {
    if (!Array.isArray(checks) || !checks.length) return 0;
    let sum = 0;
    for (const c of checks) {
      if (c.status === 'done') sum += 100;
      else if (c.status === 'partial') sum += 50;
    }
    return Math.round(sum / checks.length);
  }

  function renderHallMonitor(mc) {
    const canTasks = hasPerm('tasks_monitor');
    const canDmg = hasPerm('damaged_items');
    const canCashier = hasPerm('cashier_needs');
    if (!canTasks && !canDmg && !canCashier) {
      mc.innerHTML = `<div class="empty-state">ليس لديك صلاحية الوصول إلى شاشة «7- متابعة الصالة».</div>`;
      return;
    }
    ensureAdminSystemState();
    const allowedTabs = [];
    if (canTasks) allowedTabs.push('tasks');
    if (canCashier) allowedTabs.push('cashier');
    if (canDmg) allowedTabs.push('damages');
    allowedTabs.push('suggestions');
    if (!allowedTabs.includes(hallMonitorState.tab)) hallMonitorState.tab = allowedTabs[0];

    const todayIso = todayISO();
    const todayDmgCnt = (state.damagedItems || []).filter((x) => String(x.date || '').slice(0, 10) === todayIso && (canTasks || canAccessGroup(x))).length;
    const pendCashierCnt = (state.cashierNeeds || []).filter((x) => x.status !== 'done').length;
    const canReviewSug = canTasks || hasPerm('admin_system') || hasPerm('manage_users');
    const newSugCnt = (state.suggestions || []).filter((x) => (x.status || 'new') === 'new' && (canReviewSug || x.recordedById === currentUser?.id)).length;

    mc.innerHTML = `
      <div class="panel" style="margin-bottom:14px">
        <div class="panel-header">
          <div>
            <h3 class="panel-title">${canTasks ? '7- متابعة الصالة' : (hallMonitorState.tab === 'damages' ? '3- التوالف اليومية' : '7- متابعة الصالة')}</h3>
            <div class="muted" style="font-size:12px">متابعة مهام مشرفي الأقسام والموظفين · احتياجات الكاشير · التوالف · الاقتراحات</div>
          </div>
          <button type="button" class="btn btn-outline btn-sm" id="hm-home-btn">← الرئيسية</button>
        </div>
        <div class="panel-body" style="padding-top:10px;padding-bottom:10px">
          <div class="sub-tabs" style="margin:0">
            ${canTasks ? `<button type="button" class="sub-tab-btn ${hallMonitorState.tab === 'tasks' ? 'active' : ''}" data-hm-tab="tasks">المهام اليومية</button>` : ''}
            ${canCashier ? `<button type="button" class="sub-tab-btn ${hallMonitorState.tab === 'cashier' ? 'active' : ''}" data-hm-tab="cashier">احتياجات الكاشير${pendCashierCnt ? ` (${fmtNum(pendCashierCnt)})` : ''}</button>` : ''}
            ${canDmg ? `<button type="button" class="sub-tab-btn ${hallMonitorState.tab === 'damages' ? 'active' : ''}" data-hm-tab="damages">سجل التوالف (${fmtNum(todayDmgCnt)})</button>` : ''}
            <button type="button" class="sub-tab-btn ${hallMonitorState.tab === 'suggestions' ? 'active' : ''}" data-hm-tab="suggestions">💡 الاقتراحات${newSugCnt ? ` (${fmtNum(newSugCnt)})` : ''}</button>
          </div>
        </div>
      </div>
      <div id="hm-body"></div>
    `;

    mc.querySelector('#hm-home-btn').onclick = () => go('home');
    mc.querySelectorAll('[data-hm-tab]').forEach((b) => {
      b.onclick = () => {
        hallMonitorState.tab = b.dataset.hmTab;
        renderHallMonitor(mc);
      };
    });

    const body = mc.querySelector('#hm-body');
    const rerender = () => renderHallMonitor(mc);
    if (hallMonitorState.tab === 'cashier' && canCashier) return renderCashierNeedsTab(body, rerender);
    if (hallMonitorState.tab === 'damages' && canDmg) return renderDamagedItemsTab(body, rerender);
    if (hallMonitorState.tab === 'suggestions') return renderSuggestionsTab(body, rerender);
    return renderHallTasksTab(body, rerender);
  }

  function renderCashierNeedsTab(body, rerender) {
    if (!Array.isArray(state.cashierNeeds)) state.cashierNeeds = [];
    const listAll = [...state.cashierNeeds].sort((a, b) => {
      if ((a.status === 'done') !== (b.status === 'done')) return a.status === 'done' ? 1 : -1;
      return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
    });
    const filter = hallMonitorState.cashierFilter || 'pending';
    const pendCnt = listAll.filter((x) => x.status !== 'done').length;
    const doneCnt = listAll.length - pendCnt;
    const shown = filter === 'all' ? listAll : (filter === 'done' ? listAll.filter((x) => x.status === 'done') : listAll.filter((x) => x.status !== 'done'));

    body.innerHTML = `
      <div class="panel" style="margin-bottom:14px">
        <div class="panel-header">
          <div>
            <h3 class="panel-title">🧾 تسجيل احتياج جديد للكاشير</h3>
            <div class="muted" style="font-size:12px">أكياس · رول طابعة · فكة نقدية · أدوات تغليف · مستلزمات الكاشير اليومية</div>
          </div>
          <button type="button" class="btn btn-outline btn-sm" id="cn-print-btn">🖨 طباعة / PDF</button>
        </div>
        <div class="panel-body">
          <form id="cn-form" class="form-grid-2">
            <div class="input-group">
              <label for="cn-item">الاحتياج المطلوب *</label>
              <input id="cn-item" class="form-control" list="cn-presets" placeholder="مثال: أكياس وسط / رول فواتير / فكة" required />
              <datalist id="cn-presets">
                <option value="أكياس تسوق صغير"></option>
                <option value="أكياس تسوق وسط"></option>
                <option value="أكياس تسوق كبير"></option>
                <option value="رول ورق طابعة فواتير"></option>
                <option value="فكة نقدية (صرف)"></option>
                <option value="لاصق / سوليتيب"></option>
                <option value="دباسة ودبابيس"></option>
                <option value="معطر / مناديل"></option>
              </datalist>
            </div>
            <div class="input-group">
              <label for="cn-pos">رقم الكاشير / الموقع</label>
              <input id="cn-pos" class="form-control" placeholder="مثال: كاشير 1 أو جميع الكاشيرات" />
            </div>
            <div class="input-group">
              <label for="cn-qty">الكمية</label>
              <input id="cn-qty" class="form-control tabular" type="text" placeholder="مثال: 2 ربطة / 5 رولات" value="1" />
            </div>
            <div class="input-group">
              <label for="cn-prio">الأهمية</label>
              <select id="cn-prio" class="form-control">
                <option value="urgent">عاجل جداً</option>
                <option value="normal" selected>عادي</option>
              </select>
            </div>
            <div class="input-group form-full">
              <label for="cn-note">ملاحظة (اختياري)</label>
              <input id="cn-note" class="form-control" placeholder="أي تفصيل إضافي..." />
            </div>
            <div class="form-full">
              <button type="submit" class="btn btn-primary" style="width:100%">+ تسجيل احتياج الكاشير</button>
            </div>
          </form>
        </div>
      </div>

      <div class="inv-status-tabs" style="margin-bottom:12px">
        <button type="button" class="inv-status-tab ${filter === 'pending' ? 'active-pending' : ''}" data-cn-filter="pending">
          <span>بانتظار التوفير</span>
          <span class="inv-status-count tabular">${fmtNum(pendCnt)}</span>
        </button>
        <button type="button" class="inv-status-tab ${filter === 'done' ? 'active-received' : ''}" data-cn-filter="done" style="${filter === 'done' ? 'background:linear-gradient(135deg,#059669,#047857);' : ''}">
          <span>تم التوفير ✓</span>
          <span class="inv-status-count tabular">${fmtNum(doneCnt)}</span>
        </button>
        <button type="button" class="inv-status-tab ${filter === 'all' ? 'active-received' : ''}" data-cn-filter="all">
          <span>الكل</span>
          <span class="inv-status-count tabular">${fmtNum(listAll.length)}</span>
        </button>
      </div>

      <div class="panel">
        <div class="panel-header"><h3 class="panel-title">سجل احتياجات الكاشير (${fmtNum(shown.length)})</h3></div>
        ${!shown.length ? `<div class="empty-state">لا توجد احتياجات كاشير في هذا القسم حالياً — ممتاز!</div>` : `
          <div class="table-wrap">
            <table>
              <thead><tr><th>الاحتياج</th><th>الكاشير</th><th>الكمية</th><th>الأهمية</th><th>الحالة</th><th>إجراء</th></tr></thead>
              <tbody>
                ${shown.map((x) => {
                  const isDone = x.status === 'done';
                  const canDel = canDeleteRecords() || x.recordedById === currentUser?.id;
                  return `
                    <tr>
                      <td><strong>${esc(x.itemName || '—')}</strong>${x.note ? `<div class="muted" style="font-size:11.5px">${esc(x.note)}</div>` : ''}<div class="muted" style="font-size:11px">${esc(x.date || '')} · ${esc(x.recordedByName || '')}</div></td>
                      <td>${esc(x.cashierPos || 'الجميع')}</td>
                      <td class="tabular">${esc(x.qty || '1')}</td>
                      <td>${x.priority === 'urgent' ? `<span class="badge badge-red">عاجل</span>` : `<span class="badge badge-neutral">عادي</span>`}</td>
                      <td>${isDone ? `<span class="badge badge-success">تم التوفير ✓${x.doneByName ? ` — ${esc(x.doneByName)}` : ''}</span>` : `<span class="badge badge-warning">مطلوب</span>`}</td>
                      <td>
                        <div style="display:flex;gap:6px;flex-wrap:wrap">
                          ${isDone
                            ? `<button type="button" class="btn btn-outline btn-xs" data-cn-undo="${esc(x.id)}">تراجع</button>`
                            : `<button type="button" class="btn btn-success btn-xs" data-cn-done="${esc(x.id)}">✓ تم التوفير</button>`}
                          ${canDel ? `<button type="button" class="btn btn-danger-outline btn-xs" data-cn-del="${esc(x.id)}">حذف</button>` : ''}
                        </div>
                      </td>
                    </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>`}
      </div>
    `;

    body.querySelectorAll('[data-cn-filter]').forEach((b) => {
      b.onclick = () => { hallMonitorState.cashierFilter = b.dataset.cnFilter; rerender(); };
    });
    body.querySelector('#cn-form').onsubmit = async (e) => {
      e.preventDefault();
      const itemName = (body.querySelector('#cn-item').value || '').trim();
      if (!itemName) { toast('اكتب الاحتياج المطلوب', 'warning'); return; }
      const now = new Date().toISOString();
      state.cashierNeeds.unshift({
        id: uid('cn'),
        date: todayISO(),
        itemName,
        cashierPos: (body.querySelector('#cn-pos').value || '').trim(),
        qty: (body.querySelector('#cn-qty').value || '1').trim(),
        priority: body.querySelector('#cn-prio').value || 'normal',
        note: (body.querySelector('#cn-note').value || '').trim(),
        status: 'pending',
        recordedById: currentUser?.id || '',
        recordedByName: currentUser?.name || '',
        createdAt: now,
        updatedAt: now,
      });
      queueOp(`احتياج كاشير: ${itemName}`);
      await persistState();
      toast('تم تسجيل احتياج الكاشير بنجاح ✓', 'success');
      hallMonitorState.cashierFilter = 'pending';
      rerender();
    };
    body.querySelectorAll('[data-cn-done]').forEach((b) => {
      b.onclick = async () => {
        const rec = state.cashierNeeds.find((x) => x.id === b.dataset.cnDone);
        if (!rec) return;
        const now = new Date().toISOString();
        rec.status = 'done';
        rec.doneAt = now;
        rec.doneByName = currentUser?.name || '';
        rec.updatedAt = now;
        queueOp(`توفير احتياج كاشير: ${rec.itemName}`);
        await persistState();
        toast('تم تأكيد توفير الاحتياج ✓', 'success');
        rerender();
      };
    });
    body.querySelectorAll('[data-cn-undo]').forEach((b) => {
      b.onclick = async () => {
        const rec = state.cashierNeeds.find((x) => x.id === b.dataset.cnUndo);
        if (!rec) return;
        rec.status = 'pending';
        rec.doneAt = '';
        rec.doneByName = '';
        rec.updatedAt = new Date().toISOString();
        queueOp(`إعادة فتح احتياج كاشير: ${rec.itemName}`);
        await persistState();
        toast('أُعيد الاحتياج إلى قائمة الانتظار', 'warning');
        rerender();
      };
    });
    body.querySelectorAll('[data-cn-del]').forEach((b) => {
      b.onclick = async () => {
        const id = b.dataset.cnDel;
        if (!confirm('هل تريد حذف هذا السجل نهائياً؟')) return;
        state.cashierNeeds = (state.cashierNeeds || []).filter((x) => x.id !== id);
        if (!Array.isArray(state.deletedCashierNeedIds)) state.deletedCashierNeedIds = [];
        if (!state.deletedCashierNeedIds.includes(id)) state.deletedCashierNeedIds.push(id);
        queueOp('حذف احتياج كاشير');
        await persistState();
        toast('تم حذف السجل', 'info');
        rerender();
      };
    });
    body.querySelector('#cn-print-btn').onclick = () => {
      const sheet = document.getElementById('print-sheet');
      sheet.innerHTML = `
        <div class="print-doc-header">
          <div class="print-brand"><img src="assets/logo.png" class="print-logo" /><div><h2>مركز فرصة للتخفيضات</h2><div>تقرير احتياجات الكاشير — ${esc(todayISO())}</div></div></div>
          <div class="print-meta"><div>بانتظار التوفير: <strong>${fmtNum(pendCnt)}</strong></div><div>تم التوفير: <strong>${fmtNum(doneCnt)}</strong></div></div>
        </div>
        <table class="print-table"><thead><tr><th>الاحتياج</th><th>الكاشير</th><th>الكمية</th><th>الأهمية</th><th>الحالة</th><th>المسجّل</th></tr></thead>
        <tbody>${shown.map((x) => `<tr><td>${esc(x.itemName || '—')}${x.note ? `<br><small>${esc(x.note)}</small>` : ''}</td><td>${esc(x.cashierPos || 'الجميع')}</td><td>${esc(x.qty || '1')}</td><td>${x.priority === 'urgent' ? 'عاجل' : 'عادي'}</td><td>${x.status === 'done' ? 'تم التوفير' : 'مطلوب'}</td><td>${esc(x.recordedByName || '')}</td></tr>`).join('')}</tbody></table>`;
      document.title = `احتياجات_الكاشير_${todayISO()}`;
      setTimeout(() => window.print(), 120);
    };
  }

  function renderHallTasksTab(body, rerender) {
    const selDate = hallMonitorState.date || todayISO();
    const canEditTasks = hasPerm('manage_tasks');
    const targets = buildHallMonitorTargets();
    const allLogs = state.dailyTaskLogs || [];
    const logsOnDate = allLogs.filter((x) => String(x.date || '').slice(0, 10) === selDate);
    const logByKey = new Map(logsOnDate.map((x) => [x.targetKey || x.id, x]));

    const dcOnDate = (state.dailyCodings || []).filter((x) => String(x.date || '').slice(0, 10) === selDate);
    const dcPcs = dcOnDate.reduce((s, x) => s + Number(x.qty || 0), 0);
    const dcWorkers = new Set(dcOnDate.map((x) => String(x.workerName || '').trim()).filter(Boolean)).size;
    const dmgOnDate = (state.damagedItems || []).filter((x) => String(x.date || '').slice(0, 10) === selDate);
    const dmgPcs = dmgOnDate.reduce((s, x) => s + Number(x.qty || 0), 0);

    const avgPct = logsOnDate.length ? Math.round(logsOnDate.reduce((s, x) => s + Number(x.pct || 0), 0) / logsOnDate.length) : 0;
    const issueCnt = logsOnDate.reduce((s, x) => s + (x.checks || []).filter((c) => c.status === 'partial' || c.status === 'missed').length, 0);

    const pBounds = calcPeriodBounds(hallMonitorState.period);
    const pLogs = allLogs.filter((x) => {
      const d = String(x.date || '').slice(0, 10);
      if (pBounds.from && d < pBounds.from) return false;
      if (pBounds.to && d > pBounds.to) return false;
      return true;
    });
    const sumMap = new Map();
    const issuesList = [];
    for (const lg of pLogs) {
      const k = `${lg.roleTitle || ''}__${lg.assigneeName || 'غير محدد'}`;
      if (!sumMap.has(k)) sumMap.set(k, { roleTitle: lg.roleTitle || '—', name: lg.assigneeName || lg.roleTitle || '—', days: new Set(), done: 0, partial: 0, missed: 0, pctSum: 0, count: 0 });
      const st = sumMap.get(k);
      if (lg.date) st.days.add(String(lg.date).slice(0, 10));
      st.pctSum += Number(lg.pct || 0);
      st.count += 1;
      for (const ch of (lg.checks || [])) {
        if (ch.status === 'done') st.done += 1;
        else if (ch.status === 'partial') { st.partial += 1; issuesList.push({ date: lg.date, roleTitle: lg.roleTitle, name: lg.assigneeName || lg.roleTitle, task: ch.task, status: 'partial', reason: ch.reason || '' }); }
        else if (ch.status === 'missed') { st.missed += 1; issuesList.push({ date: lg.date, roleTitle: lg.roleTitle, name: lg.assigneeName || lg.roleTitle, task: ch.task, status: 'missed', reason: ch.reason || '' }); }
      }
    }
    const summaryRows = [...sumMap.values()].sort((a, b) => (a.pctSum / (a.count || 1)) - (b.pctSum / (b.count || 1)));

    const getDraft = (t) => {
      const dk = `${selDate}__${t.key}`;
      const saved = logByKey.get(t.key) || allLogs.find((x) => x.id === `dtl_${selDate}_${safeKey(t.key)}`);
      const existing = hmCardDrafts[dk];
      const serverNewer = saved && existing && String(saved.updatedAt || '') > String(existing.savedAt || '');
      if (!existing || serverNewer) {
        const savedMap = new Map((saved?.checks || []).map((c) => [c.task, c]));
        hmCardDrafts[dk] = {
          assigneeName: saved?.assigneeName || t.assigneeName || '',
          checks: t.tasks.map((task) => {
            const prev = savedMap.get(task);
            return { task, status: prev?.status || '', reason: prev?.reason || '' };
          }),
          savedAt: saved?.updatedAt || '',
        };
      }
      return hmCardDrafts[dk];
    };

    const userSuggestions = [...new Set([
      ...(state.evalSupervisors || []).map((s) => s.name),
      ...(state.users || []).filter((u) => u.active !== false).map((u) => u.name),
      ...(state.evalEmployees || []).map((e) => e.name),
    ].map((x) => String(x || '').trim()).filter(Boolean))];

    body.innerHTML = `
      <datalist id="hm-user-list">${userSuggestions.map((n) => `<option value="${esc(n)}"></option>`).join('')}</datalist>
      ${buildHallCoachBannerHTML()}

      <div class="panel" style="margin-bottom:12px">
        <div class="panel-body" style="padding:12px 14px;display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
            <label for="hm-date" style="font-weight:800;font-size:13px">تاريخ المتابعة:</label>
            <input type="date" id="hm-date" class="form-control tabular" style="width:auto;height:38px" value="${esc(selDate)}" />
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            ${canEditTasks && hasPerm('admin_system') ? `<button type="button" class="btn btn-orange btn-sm" id="hm-edit-org-btn">✎ تعديل المهام والهيكل</button>` : ''}
            <button type="button" class="btn btn-outline btn-sm" id="hm-print-btn">🖨 طباعة / PDF تقرير الإنجاز</button>
          </div>
        </div>
      </div>

      <div class="hm-live-strip">
        <div class="adm-kpi-card info" style="cursor:default">
          <small>المقيّمون في هذا اليوم</small>
          <strong class="tabular">${fmtNum(logsOnDate.length)} / ${fmtNum(targets.length)}</strong>
          <span>مشرفو أقسام الصالة</span>
        </div>
        <div class="adm-kpi-card ${logsOnDate.length && avgPct < 80 ? 'warn' : 'good'}" style="cursor:default">
          <small>متوسط إنجاز المهام</small>
          <strong class="tabular">${logsOnDate.length ? `${avgPct}%` : '—'}</strong>
          <span>جزئي أو لم يتم: ${fmtNum(issueCnt)}</span>
        </div>
        ${hasPerm('daily_coding') ? `
          <div class="adm-kpi-card good" id="hm-go-dc">
            <small>إنجاز تشفير اليومية</small>
            <strong class="tabular">${fmtNum(dcPcs)} <em style="font-size:12px;font-style:normal">قطعة</em></strong>
            <span>عمال: ${fmtNum(dcWorkers)} · سجلات: ${fmtNum(dcOnDate.length)}</span>
          </div>` : ''}
        ${hasPerm('damaged_items') ? `
          <div class="adm-kpi-card ${dmgPcs > 0 ? 'warn' : ''}" id="hm-go-dmg">
            <small>توالف هذا اليوم</small>
            <strong class="tabular">${fmtNum(dmgPcs)} <em style="font-size:12px;font-style:normal">قطعة</em></strong>
            <span>حالات مصوّرة: ${fmtNum(dmgOnDate.length)}</span>
          </div>` : ''}
      </div>

      <div id="hm-cards-host">
        ${targets.map((t, ti) => {
          const dr = getDraft(t);
          const allMarked = dr.checks.length > 0 && dr.checks.every((c) => ['done', 'partial', 'missed'].includes(c.status));
          const pct = allMarked ? calcChecksPct(dr.checks) : (dr.savedAt ? calcChecksPct(dr.checks) : null);
          const cardCls = pct === null ? '' : (pct >= 85 ? 'is-good' : (pct >= 60 ? 'is-warn' : 'is-bad'));
          return `
            <div class="hm-card ${cardCls}" data-hm-card="${ti}" data-hm-key="${esc(t.key)}">
              <div class="hm-card-head">
                <div style="flex:1;min-width:200px">
                  <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                    <strong style="font-size:15px">${esc(t.roleTitle)}</strong>
                    ${t.groupName ? `<span class="group-badge">${esc(t.groupName)}</span>` : ''}
                    ${dr.savedAt ? `<span class="badge badge-success">محفوظ ✓</span>` : `<span class="badge badge-neutral">بانتظار التقييم</span>`}
                  </div>
                  <div style="margin-top:6px;display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                    <label style="font-size:12px;color:var(--text-muted);font-weight:700">اسم المسؤول:</label>
                    <input type="text" list="hm-user-list" class="form-control hm-assignee-input" data-hm-name="${ti}" style="max-width:230px;height:32px;font-size:13px;padding:3px 8px" placeholder="اكتب اسم الموظف..." value="${esc(dr.assigneeName)}" />
                  </div>
                </div>
                <div style="text-align:left">
                  <div class="tabular" style="font-size:22px;font-weight:800;color:${pct === null ? 'var(--text-muted)' : (pct >= 85 ? '#047857' : (pct >= 60 ? '#b45309' : '#b91c1c'))}" data-hm-pct="${ti}">${pct === null ? '—' : `${pct}%`}</div>
                  <div class="muted" style="font-size:11px">نسبة إنجاز اليوم</div>
                </div>
              </div>

              ${!dr.checks.length
                ? `<div class="empty-state" style="padding:12px">لا توجد مهام يومية معرّفة لهذا المشرف — تُضاف وتُعدّل من <strong>إدارة النظام</strong> (الإدارة العليا).</div>`
                : `<div>
                    ${dr.checks.map((ch, ci) => {
                      const needReason = ch.status === 'partial' || ch.status === 'missed';
                      return `
                        <div class="hm-task-row ${ch.status ? `st-${ch.status}` : ''}" data-hm-row="${ti}-${ci}">
                          <div class="hm-task-top">
                            <div class="hm-task-label">${ci + 1}. ${esc(ch.task)}</div>
                            <div class="hm-status-group">
                              <button type="button" class="hm-st-btn ${ch.status === 'done' ? 'active-done' : ''}" data-hm-st="${ti}-${ci}-done">تم ✓</button>
                              <button type="button" class="hm-st-btn ${ch.status === 'partial' ? 'active-partial' : ''}" data-hm-st="${ti}-${ci}-partial">جزئي</button>
                              <button type="button" class="hm-st-btn ${ch.status === 'missed' ? 'active-missed' : ''}" data-hm-st="${ti}-${ci}-missed">لم يتم ✕</button>
                            </div>
                          </div>
                          ${needReason ? `
                            <input type="text" class="hm-reason-input" data-hm-reason="${ti}-${ci}" placeholder="${ch.status === 'partial' ? 'اكتب سبب الإنجاز الجزئي (إجباري) *' : 'اكتب سبب عدم الإنجاز (إجباري) *'}" value="${esc(ch.reason || '')}" />` : ''}
                        </div>`;
                    }).join('')}
                    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-top:8px">
                      ${canEditTasks ? `<button type="button" class="btn btn-outline btn-sm" data-hm-edit-tasks="${ti}">✎ إضافة / تعديل المهام</button>` : '<span></span>'}
                      <button type="button" class="btn btn-primary btn-sm" data-hm-save="${ti}">💾 حفظ تقييم ${esc(t.roleTitle)}</button>
                    </div>
                  </div>`}
            </div>`;
        }).join('')}
      </div>

      <div class="panel">
        <div class="panel-header">
          <h3 class="panel-title">ملخص الإنجاز وأسباب التقصير</h3>
          <div class="inv-view-toggle">
            <button type="button" class="${hallMonitorState.period === 'today' ? 'active' : ''}" data-hm-per="today">اليوم</button>
            <button type="button" class="${hallMonitorState.period === 'week' ? 'active' : ''}" data-hm-per="week">هذا الأسبوع</button>
            <button type="button" class="${hallMonitorState.period === 'month' ? 'active' : ''}" data-hm-per="month">هذا الشهر</button>
            <button type="button" class="${hallMonitorState.period === 'all' ? 'active' : ''}" data-hm-per="all">الكل</button>
          </div>
        </div>
        <div class="panel-body">
          ${!summaryRows.length
            ? `<div class="empty-state" style="padding:18px">لا توجد تقييمات مهام محفوظة في هذه الفترة بعد.</div>`
            : `<div class="table-wrap" style="margin-bottom:${issuesList.length ? '14px' : '0'}"><table>
                <thead><tr><th>المنصب</th><th>المسؤول</th><th>أيام</th><th>تم ✓</th><th>جزئي</th><th>لم يتم ✕</th><th>متوسط الإنجاز</th></tr></thead>
                <tbody>${summaryRows.map((r) => {
                  const avg = Math.round(r.pctSum / (r.count || 1));
                  return `<tr><td><strong>${esc(r.roleTitle)}</strong></td><td>${esc(r.name)}</td><td class="tabular">${fmtNum(r.days.size)}</td><td class="tabular" style="color:#047857;font-weight:700">${fmtNum(r.done)}</td><td class="tabular" style="color:#b45309;font-weight:700">${fmtNum(r.partial)}</td><td class="tabular" style="color:#b91c1c;font-weight:700">${fmtNum(r.missed)}</td><td class="tabular"><span class="badge ${avg >= 85 ? 'badge-success' : (avg >= 60 ? 'badge-warning' : 'badge-red')}">${avg}%</span></td></tr>`;
                }).join('')}</tbody>
              </table></div>`}
          ${issuesList.length ? `
            <div class="adm-sub-box">
              <div class="adm-sub-title">المهام الجزئية / غير المنجزة والأسباب (${fmtNum(issuesList.length)})</div>
              <div class="table-wrap"><table>
                <thead><tr><th>التاريخ</th><th>المنصب / المسؤول</th><th>المهمة</th><th>الحالة</th><th>السبب</th></tr></thead>
                <tbody>${issuesList.slice(0, 60).map((it) => `<tr><td class="tabular">${esc(it.date)}</td><td><strong>${esc(it.name)}</strong><div class="muted" style="font-size:11px">${esc(it.roleTitle)}</div></td><td>${esc(it.task)}</td><td><span class="badge ${it.status === 'missed' ? 'badge-red' : 'badge-warning'}">${it.status === 'missed' ? 'لم يتم' : 'جزئي'}</span></td><td>${esc(it.reason || '—')}</td></tr>`).join('')}</tbody>
              </table></div>
            </div>` : ''}
        </div>
      </div>
    `;

    bindHallCoachBanner(body, rerender);
    body.querySelector('#hm-date').onchange = (e) => {
      hallMonitorState.date = e.target.value || todayISO();
      rerender();
    };
    const editOrgBtn = body.querySelector('#hm-edit-org-btn');
    if (editOrgBtn) editOrgBtn.onclick = () => { adminSysState.tab = 'org'; go('admin-system'); };
    body.querySelectorAll('[data-hm-edit-tasks]').forEach((b) => {
      b.onclick = () => openDailyTasksEditorModal(targets[Number(b.dataset.hmEditTasks)], selDate, rerender);
    });
    const goDc = body.querySelector('#hm-go-dc');
    if (goDc && hasPerm('daily_coding')) goDc.onclick = () => go('daily-coding');
    const goDmg = body.querySelector('#hm-go-dmg');
    if (goDmg && hasPerm('damaged_items')) goDmg.onclick = () => { hallMonitorState.tab = 'damages'; rerender(); };

    body.querySelectorAll('[data-hm-per]').forEach((b) => {
      b.onclick = () => { hallMonitorState.period = b.dataset.hmPer; rerender(); };
    });

    body.querySelectorAll('[data-hm-name]').forEach((inp) => {
      inp.oninput = () => {
        const ti = Number(inp.dataset.hmName);
        const dr = getDraft(targets[ti]);
        dr.assigneeName = inp.value;
      };
    });

    body.querySelectorAll('[data-hm-st]').forEach((btn) => {
      btn.onclick = () => {
        const [tiStr, ciStr, st] = btn.dataset.hmSt.split('-');
        const ti = Number(tiStr);
        const ci = Number(ciStr);
        const dr = getDraft(targets[ti]);
        dr.checks[ci].status = st;
        if (st === 'done') dr.checks[ci].reason = '';
        rerender();
        if (st === 'partial' || st === 'missed') {
          const inp = document.querySelector(`[data-hm-reason="${ti}-${ci}"]`);
          if (inp) inp.focus();
        }
      };
    });

    body.querySelectorAll('[data-hm-reason]').forEach((inp) => {
      inp.oninput = () => {
        const [tiStr, ciStr] = inp.dataset.hmReason.split('-');
        const dr = getDraft(targets[Number(tiStr)]);
        dr.checks[Number(ciStr)].reason = inp.value;
      };
    });

    body.querySelectorAll('[data-hm-save]').forEach((btn) => {
      btn.onclick = async () => {
        const ti = Number(btn.dataset.hmSave);
        const t = targets[ti];
        const dr = getDraft(t);
        for (let ci = 0; ci < dr.checks.length; ci++) {
          const ch = dr.checks[ci];
          if (!['done', 'partial', 'missed'].includes(ch.status)) {
            toast(`اختر حالة المهمة رقم ${ci + 1} (تم / جزئي / لم يتم)`, 'warning');
            return;
          }
          if ((ch.status === 'partial' || ch.status === 'missed') && !String(ch.reason || '').trim()) {
            toast(`اكتب سبب ${ch.status === 'partial' ? 'الإنجاز الجزئي' : 'عدم الإنجاز'} للمهمة رقم ${ci + 1}`, 'warning');
            const inp = body.querySelector(`[data-hm-reason="${ti}-${ci}"]`);
            if (inp) inp.focus();
            return;
          }
        }
        const now = new Date().toISOString();
        const recId = `dtl_${selDate}_${safeKey(t.key)}`;
        const pct = calcChecksPct(dr.checks);
        const assigneeName = String(dr.assigneeName || t.roleTitle).trim();
        const rec = {
          id: recId,
          targetKey: t.key,
          date: selDate,
          orgPosId: t.orgPosId || '',
          roleTitle: t.roleTitle,
          assigneeName,
          assigneeUserId: t.assigneeUserId || '',
          groupId: t.groupId || '',
          groupName: t.groupName || '',
          checks: dr.checks.map((c) => ({ task: c.task, status: c.status, reason: c.status === 'done' ? '' : String(c.reason || '').trim() })),
          pct,
          evaluatedById: currentUser?.id || '',
          evaluatedByName: currentUser?.name || '',
          createdAt: (state.dailyTaskLogs.find((x) => x.id === recId)?.createdAt) || now,
          updatedAt: now,
        };
        const idx = state.dailyTaskLogs.findIndex((x) => x.id === recId);
        if (idx >= 0) state.dailyTaskLogs[idx] = rec;
        else state.dailyTaskLogs.unshift(rec);
        dr.savedAt = now;
        queueOp(`تقييم مهام ${t.roleTitle}: ${assigneeName} (${pct}%)`);
        await persistState();
        toast(`تم حفظ تقييم «${assigneeName}» — نسبة الإنجاز ${pct}% ✓`, 'success');
        rerender();
      };
    });

    body.querySelector('#hm-print-btn').onclick = () => {
      if (!pLogs.length) return toast('لا توجد تقييمات مهام للطباعة في الفترة المختارة', 'warning');
      printHTML(`
        ${pdfHead(`تقرير إنجاز مهام المشرفين والمسؤولين — ${pBounds.label}`)}
        <h3 style="margin:8px 0 6px;font-size:14px">ملخص الأداء</h3>
        <table class="pdf-tbl">
          <thead><tr><th>#</th><th>المنصب</th><th>المسؤول</th><th>أيام</th><th>تم</th><th>جزئي</th><th>لم يتم</th><th>متوسط الإنجاز</th></tr></thead>
          <tbody>${summaryRows.map((r, i) => `<tr><td>${i + 1}</td><td><strong>${esc(r.roleTitle)}</strong></td><td>${esc(r.name)}</td><td>${fmtNum(r.days.size)}</td><td>${fmtNum(r.done)}</td><td>${fmtNum(r.partial)}</td><td>${fmtNum(r.missed)}</td><td><strong>${Math.round(r.pctSum / (r.count || 1))}%</strong></td></tr>`).join('')}</tbody>
        </table>
        ${issuesList.length ? `
          <h3 style="margin:12px 0 6px;font-size:14px">تفاصيل المهام الجزئية / غير المنجزة وأسبابها</h3>
          <table class="pdf-tbl">
            <thead><tr><th>#</th><th>التاريخ</th><th>المنصب / المسؤول</th><th>المهمة</th><th>الحالة</th><th>السبب</th></tr></thead>
            <tbody>${issuesList.map((it, i) => `<tr><td>${i + 1}</td><td>${esc(it.date)}</td><td>${esc(it.name)} (${esc(it.roleTitle)})</td><td style="text-align:right">${esc(it.task)}</td><td>${it.status === 'missed' ? 'لم يتم' : 'جزئي'}</td><td style="text-align:right">${esc(it.reason || '')}</td></tr>`).join('')}</tbody>
          </table>` : ''}`, `تقرير مهام الصالة - ${selDate}`);
    };
  }

  function openDamagedEditModal(recId, onDone) {
    const rec = state.damagedItems.find((x) => x.id === recId);
    if (!rec) return;
    const root = document.getElementById('modal-root');
    if (!root) return;
    const groups = getGroups();
    let draftPhoto = rec.photo || '';
    const close = () => { root.innerHTML = ''; };
    const drawModal = () => {
      root.innerHTML = `
        <div class="modal-backdrop" id="dmgm-bg">
          <div class="modal dm-modal-box" style="max-width:500px;width:100%">
            <div class="modal-header">
              <h3 class="modal-title">✎ تعديل سجل تالف</h3>
              <button type="button" class="btn btn-outline btn-xs" id="dmgm-close">إغلاق</button>
            </div>
            <form id="dmgm-form">
              <div class="modal-body">
                <div class="form-grid-2">
                  <div class="input-group"><label>القسم *</label><select id="dmgm-grp" class="form-control">${groups.map((g) => `<option value="${esc(g.id)}" ${rec.groupId === g.id ? 'selected' : ''}>${esc(g.no)} - ${esc(g.name)}</option>`).join('')}</select></div>
                  <div class="input-group"><label>التاريخ *</label><input id="dmgm-date" type="date" class="form-control tabular" value="${esc(rec.date || todayISO())}" required /></div>
                  <div class="input-group form-full"><label>اسم الصنف التالف *</label><input id="dmgm-item" class="form-control" value="${esc(rec.itemName || '')}" required /></div>
                  <div class="input-group"><label>العدد *</label><input id="dmgm-qty" type="number" min="1" step="1" class="form-control tabular" value="${esc(rec.qty || 1)}" required /></div>
                  <div class="input-group"><label>نوع السبب *</label><select id="dmgm-rtype" class="form-control">${DAMAGE_REASON_TYPES.map((t) => `<option value="${esc(t)}" ${rec.reasonType === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></div>
                  <div class="input-group form-full"><label>تفصيل السبب *</label><input id="dmgm-reason" class="form-control" value="${esc(rec.reason || '')}" required /></div>
                  <div class="input-group form-full">
                    <label>صورة الصنف التالف *</label>
                    <input type="file" id="dmgm-file" accept="image/*" capture="environment" class="form-control" />
                    ${draftPhoto ? `<div class="dmg-preview-box" style="margin-top:6px"><img src="${esc(draftPhoto)}" alt="صورة التالف" /><span class="muted" style="font-size:12px">الصورة مرفقة ✓</span></div>` : ''}
                  </div>
                </div>
              </div>
              <div class="modal-footer" style="display:flex;gap:8px;justify-content:flex-end">
                <button type="button" class="btn btn-outline" id="dmgm-cancel">إلغاء</button>
                <button type="submit" class="btn btn-primary">حفظ التعديل</button>
              </div>
            </form>
          </div>
        </div>`;
      root.querySelector('#dmgm-bg').onclick = (e) => { if (e.target.id === 'dmgm-bg') close(); };
      root.querySelector('#dmgm-close').onclick = close;
      root.querySelector('#dmgm-cancel').onclick = close;
      root.querySelector('#dmgm-file').onchange = async (e) => {
        const f = e.target.files?.[0];
        if (!f) return;
        try {
          draftPhoto = await compressImg(f, 700, 0.72);
          const img = root.querySelector('.dmg-preview-box img');
          if (img) img.src = draftPhoto;
        } catch { toast('تعذر قراءة الصورة', 'danger'); }
      };
      root.querySelector('#dmgm-form').onsubmit = async (e) => {
        e.preventDefault();
        const itemName = root.querySelector('#dmgm-item').value.trim();
        const qty = Math.floor(Number(normDigits(root.querySelector('#dmgm-qty').value)));
        const reason = root.querySelector('#dmgm-reason').value.trim();
        if (!itemName || !qty || qty <= 0 || !reason) return toast('أكمل اسم الصنف والعدد والسبب', 'warning');
        if (!draftPhoto) return toast('صورة الصنف التالف إجبارية', 'warning');
        const grp = getGroupById(root.querySelector('#dmgm-grp').value);
        rec.groupId = grp ? grp.id : rec.groupId;
        rec.groupName = grp ? grp.name : rec.groupName;
        rec.date = root.querySelector('#dmgm-date').value || todayISO();
        rec.itemName = itemName;
        rec.qty = qty;
        rec.reasonType = root.querySelector('#dmgm-rtype').value;
        rec.reason = reason;
        rec.photo = draftPhoto;
        rec.updatedAt = new Date().toISOString();
        queueOp(`تعديل سجل تالف: ${itemName} (${qty})`);
        await persistState();
        close();
        toast('تم تعديل سجل التالف ✓', 'success');
        if (typeof onDone === 'function') onDone();
      };
    };
    drawModal();
  }

  function renderDamagedItemsTab(body, rerender) {
    const canAll = hasPerm('tasks_monitor') || hasPerm('manage_users');
    const allGroups = getGroups();
    const allowedGroups = canAll ? allGroups : allGroups.filter((g) => canAccessGroup({ groupId: g.id }));
    const groupOpts = allowedGroups.length ? allowedGroups : allGroups;
    if (!damagedDraft.groupId || !groupOpts.some((g) => g.id === damagedDraft.groupId)) {
      const kitchen = groupOpts.find((g) => String(g.name || '').includes('أواني'));
      damagedDraft.groupId = kitchen ? kitchen.id : (groupOpts[0]?.id || '');
    }
    if (!damagedDraft.date) damagedDraft.date = todayISO();

    const allRecs = (state.damagedItems || []).filter((x) => canAll || canAccessGroup(x))
      .slice()
      .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')) || String(b.createdAt || '').localeCompare(String(a.createdAt || '')));

    body.innerHTML = `
      <div class="panel">
        <div class="panel-header">
          <h3 class="panel-title">+ تسجيل صنف تالف (بالصورة إجبارياً)</h3>
          <span class="badge badge-red">لا يُرمى قبل التصوير والتسجيل</span>
        </div>
        <div class="panel-body">
          <form id="dmg-form">
            <div class="form-grid-3">
              <div class="input-group">
                <label for="dmg-grp">القسم / المجموعة *</label>
                <select id="dmg-grp" class="form-control">${groupOpts.map((g) => `<option value="${esc(g.id)}" ${damagedDraft.groupId === g.id ? 'selected' : ''}>${esc(g.no)} - ${esc(g.name)}</option>`).join('')}</select>
              </div>
              <div class="input-group">
                <label for="dmg-date">تاريخ التالف *</label>
                <input id="dmg-date" type="date" class="form-control tabular" value="${esc(damagedDraft.date)}" required />
              </div>
              <div class="input-group">
                <label for="dmg-qty">العدد التالف *</label>
                <input id="dmg-qty" type="number" min="1" step="1" inputmode="numeric" class="form-control tabular" value="${esc(damagedDraft.qty || '1')}" required />
              </div>
              <div class="input-group">
                <label for="dmg-item">اسم الصنف التالف *</label>
                <input id="dmg-item" class="form-control" placeholder="مثال: طقم صحون زجاج" value="${esc(damagedDraft.itemName)}" required />
              </div>
              <div class="input-group">
                <label for="dmg-rtype">تصنيف السبب *</label>
                <select id="dmg-rtype" class="form-control">${DAMAGE_REASON_TYPES.map((t) => `<option value="${esc(t)}" ${damagedDraft.reasonType === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>
              </div>
              <div class="input-group">
                <label for="dmg-reason">تفصيل السبب *</label>
                <input id="dmg-reason" class="form-control" placeholder="اشرح سبب التلف باختصار..." value="${esc(damagedDraft.reason)}" required />
              </div>
              <div class="input-group form-full">
                <label for="dmg-photo">صورة الصنف التالف (إجبارية) *</label>
                <input id="dmg-photo" type="file" accept="image/*" capture="environment" class="form-control" />
                <div id="dmg-preview-host" style="margin-top:6px">
                  ${damagedDraft.photo ? `<div class="dmg-preview-box"><img src="${esc(damagedDraft.photo)}" alt="معاينة التالف" /><div style="flex:1"><strong style="font-size:12.5px;color:#047857">تم إرفاق صورة التالف ✓</strong></div><button type="button" class="btn btn-danger-outline btn-xs" id="dmg-remove-photo">حذف الصورة</button></div>` : `<div class="muted" style="font-size:12px">اضغط لاختيار صورة أو التصوير بالكاميرا مباشرة.</div>`}
                </div>
              </div>
              <div class="input-group">
                <button type="submit" class="btn btn-primary" style="height:44px">+ حفظ الصنف التالف</button>
              </div>
            </div>
          </form>
        </div>
      </div>

      <div class="panel">
        <div class="panel-header">
          <h3 class="panel-title">سجل التوالف والتصفية</h3>
          <button type="button" class="btn btn-outline btn-sm" id="dmg-print-btn">🖨 طباعة / PDF كشف التوالف</button>
        </div>
        <div class="panel-body">
          <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-bottom:12px">
            <div class="inv-view-toggle">
              <button type="button" class="${hallMonitorState.dmgPreset === 'today' ? 'active' : ''}" data-dmg-pre="today">اليوم</button>
              <button type="button" class="${hallMonitorState.dmgPreset === 'week' ? 'active' : ''}" data-dmg-pre="week">هذا الأسبوع</button>
              <button type="button" class="${hallMonitorState.dmgPreset === 'month' ? 'active' : ''}" data-dmg-pre="month">هذا الشهر</button>
              <button type="button" class="${hallMonitorState.dmgPreset === 'all' ? 'active' : ''}" data-dmg-pre="all">الكل</button>
            </div>
            <input type="date" id="dmg-from" class="form-control tabular" style="width:auto;height:36px;padding:4px 8px" value="${esc(hallMonitorState.dmgFrom)}" />
            <input type="date" id="dmg-to" class="form-control tabular" style="width:auto;height:36px;padding:4px 8px" value="${esc(hallMonitorState.dmgTo)}" />
            <select id="dmg-fgrp" class="form-control" style="width:auto;height:36px;padding:4px 8px">
              <option value="all">كل الأقسام</option>
              ${groupOpts.map((g) => `<option value="${esc(g.id)}" ${hallMonitorState.dmgGroup === g.id ? 'selected' : ''}>${esc(g.no)} - ${esc(g.name)}</option>`).join('')}
            </select>
            <select id="dmg-frtype" class="form-control" style="width:auto;height:36px;padding:4px 8px">
              <option value="all">كل الأسباب</option>
              ${DAMAGE_REASON_TYPES.map((t) => `<option value="${esc(t)}" ${hallMonitorState.dmgReasonType === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}
            </select>
            <input id="dmg-search" class="form-control" style="flex:1;min-width:160px;height:36px" placeholder="بحث باسم الصنف أو السبب..." value="${esc(hallMonitorState.dmgQ)}" />
          </div>
          <div id="dmg-results-host"></div>
        </div>
      </div>
    `;

    const getFiltered = () => {
      const q = (hallMonitorState.dmgQ || '').trim().toLowerCase();
      return allRecs.filter((r) => {
        const d = String(r.date || '').slice(0, 10);
        if (hallMonitorState.dmgFrom && d < hallMonitorState.dmgFrom) return false;
        if (hallMonitorState.dmgTo && d > hallMonitorState.dmgTo) return false;
        if (hallMonitorState.dmgGroup !== 'all' && r.groupId !== hallMonitorState.dmgGroup) return false;
        if (hallMonitorState.dmgReasonType !== 'all' && r.reasonType !== hallMonitorState.dmgReasonType) return false;
        if (q) {
          const hay = `${r.itemName || ''} ${r.reason || ''} ${r.reasonType || ''} ${r.groupName || ''} ${r.recordedByName || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
    };

    const drawResults = () => {
      const host = body.querySelector('#dmg-results-host');
      const rows = getFiltered();
      const today = todayISO();
      const todayPcs = allRecs.filter((x) => String(x.date || '').slice(0, 10) === today).reduce((s, x) => s + Number(x.qty || 0), 0);
      const periodPcs = rows.reduce((s, x) => s + Number(x.qty || 0), 0);
      const gMap = new Map();
      for (const r of rows) {
        const gn = r.groupName || 'غير محدد';
        gMap.set(gn, (gMap.get(gn) || 0) + Number(r.qty || 0));
      }
      const topGrp = [...gMap.entries()].sort((a, b) => b[1] - a[1])[0];
      const gallery = rows.map((r) => ({ src: r.photo, cap: `${r.itemName} (${r.qty} قطعة) — ${r.groupName || ''} · ${r.reasonType || ''}` })).filter((g) => g.src);

      host.innerHTML = `
        <div class="adm-kpi-grid" style="margin-bottom:14px">
          <div class="adm-kpi-card warn" style="cursor:default"><small>توالف اليوم</small><strong class="tabular">${fmtNum(todayPcs)} <em style="font-size:12px;font-style:normal">قطعة</em></strong><span>${esc(today)}</span></div>
          <div class="adm-kpi-card" style="cursor:default"><small>إجمالي الفترة</small><strong class="tabular">${fmtNum(periodPcs)} <em style="font-size:12px;font-style:normal">قطعة</em></strong><span>حسب التصفية الحالية</span></div>
          <div class="adm-kpi-card info" style="cursor:default"><small>عدد الحالات المصوّرة</small><strong class="tabular">${fmtNum(rows.length)}</strong><span>موثقة بالصورة والسبب</span></div>
          <div class="adm-kpi-card good" style="cursor:default"><small>القسم الأكثر تضرراً</small><strong style="font-size:17px">${topGrp ? esc(topGrp[0]) : '—'}</strong><span>${topGrp ? `${fmtNum(topGrp[1])} قطعة` : 'لا توجد حالات'}</span></div>
        </div>
        ${!rows.length
          ? `<div class="empty-state">لا توجد أصناف تالفة مسجّلة في هذه الفترة.</div>`
          : `<div class="dmg-grid">
              ${rows.map((r) => {
                const canModify = canAll || r.recordedById === currentUser?.id;
                return `
                  <div class="dmg-card">
                    <div class="dmg-photo-wrap" data-dmg-zoom="${esc(r.id)}">
                      ${r.photo ? `<img src="${esc(r.photo)}" alt="${esc(r.itemName)}" loading="lazy" />` : ''}
                      <span class="dmg-qty-pill tabular">${fmtNum(r.qty)} قطعة</span>
                    </div>
                    <div class="dmg-body">
                      <div class="dmg-meta">
                        <span class="group-badge">${esc(r.groupName || '—')}</span>
                        <span class="muted tabular" style="font-size:11.5px">${esc(r.date || '')}</span>
                      </div>
                      <strong style="font-size:14.5px;color:var(--ink-900)">${esc(r.itemName)}</strong>
                      <div style="font-size:11.5px;font-weight:700;color:#b45309">${esc(r.reasonType || '')}</div>
                      <div class="dmg-reason-box">${esc(r.reason || '')}</div>
                      <div class="dmg-meta" style="margin-top:auto;padding-top:6px">
                        <span class="muted" style="font-size:11px">بواسطة: ${esc(r.recordedByName || '—')}</span>
                        ${canModify ? `
                          <div style="display:flex;gap:4px">
                            <button type="button" class="btn btn-outline btn-xs" data-dmg-edit="${esc(r.id)}">✎ تعديل</button>
                            <button type="button" class="btn btn-danger-outline btn-xs" data-dmg-del="${esc(r.id)}">🗑</button>
                          </div>` : ''}
                      </div>
                    </div>
                  </div>`;
              }).join('')}
            </div>`}
      `;

      host.querySelectorAll('[data-dmg-zoom]').forEach((el) => {
        el.onclick = () => {
          const rec = rows.find((x) => x.id === el.dataset.dmgZoom);
          if (!rec || !rec.photo) return;
          const idx = gallery.findIndex((g) => g.src === rec.photo);
          zoom(rec.photo, `${rec.itemName} (${rec.qty} قطعة) — ${rec.reasonType}: ${rec.reason}`, gallery, Math.max(0, idx));
        };
      });
      host.querySelectorAll('[data-dmg-edit]').forEach((b) => {
        b.onclick = () => openDamagedEditModal(b.dataset.dmgEdit, rerender);
      });
      host.querySelectorAll('[data-dmg-del]').forEach((b) => {
        b.onclick = async () => {
          const id = b.dataset.dmgDel;
          const rec = state.damagedItems.find((x) => x.id === id);
          if (!rec || !confirm(`هل تريد حذف سجل التالف «${rec.itemName} (${rec.qty})»؟`)) return;
          if (!state.deletedDamagedIds.includes(id)) state.deletedDamagedIds.push(id);
          state.damagedItems = state.damagedItems.filter((x) => x.id !== id);
          queueOp(`حذف سجل تالف: ${rec.itemName} (${rec.qty})`);
          await persistState();
          toast('تم حذف سجل التالف', 'warning');
          rerender();
        };
      });
    };

    drawResults();
    body.querySelector('#dmg-grp').onchange = (e) => { damagedDraft.groupId = e.target.value; };
    body.querySelector('#dmg-date').onchange = (e) => { damagedDraft.date = e.target.value; };
    body.querySelector('#dmg-qty').oninput = (e) => { damagedDraft.qty = e.target.value; };
    body.querySelector('#dmg-item').oninput = (e) => { damagedDraft.itemName = e.target.value; };
    body.querySelector('#dmg-rtype').onchange = (e) => { damagedDraft.reasonType = e.target.value; };
    body.querySelector('#dmg-reason').oninput = (e) => { damagedDraft.reason = e.target.value; };

    const bindRmPhoto = () => {
      const rm = body.querySelector('#dmg-remove-photo');
      if (rm) rm.onclick = () => { damagedDraft.photo = ''; body.querySelector('#dmg-photo').value = ''; body.querySelector('#dmg-preview-host').innerHTML = `<div class="muted" style="font-size:12px">اضغط لاختيار صورة أو التصوير بالكاميرا مباشرة.</div>`; };
    };
    bindRmPhoto();

    body.querySelector('#dmg-photo').onchange = async (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      try {
        damagedDraft.photo = await compressImg(f, 700, 0.72);
        body.querySelector('#dmg-preview-host').innerHTML = `<div class="dmg-preview-box"><img src="${esc(damagedDraft.photo)}" alt="معاينة التالف" /><div style="flex:1"><strong style="font-size:12.5px;color:#047857">تم إرفاق صورة التالف ✓</strong></div><button type="button" class="btn btn-danger-outline btn-xs" id="dmg-remove-photo">حذف الصورة</button></div>`;
        bindRmPhoto();
      } catch {
        toast('تعذر ضغط الصورة — حاول مرة أخرى', 'danger');
      }
    };

    body.querySelector('#dmg-form').onsubmit = async (e) => {
      e.preventDefault();
      const itemName = (damagedDraft.itemName || '').trim();
      const qty = Math.floor(Number(normDigits(damagedDraft.qty)));
      const reason = (damagedDraft.reason || '').trim();
      if (!itemName) { toast('أدخل اسم الصنف التالف', 'warning'); return body.querySelector('#dmg-item').focus(); }
      if (!qty || qty <= 0) { toast('أدخل العدد التالف بشكل صحيح', 'warning'); return body.querySelector('#dmg-qty').focus(); }
      if (!reason) { toast('اذكر سبب التلف', 'warning'); return body.querySelector('#dmg-reason').focus(); }
      if (!damagedDraft.photo) { toast('تصوير الصنف التالف إجباري قبل الحفظ', 'warning'); return body.querySelector('#dmg-photo').focus(); }
      const grp = getGroupById(damagedDraft.groupId);
      const now = new Date().toISOString();
      state.damagedItems.unshift({
        id: uid('dmg'),
        date: damagedDraft.date || todayISO(),
        groupId: grp ? grp.id : '',
        groupName: grp ? grp.name : 'عام',
        itemName,
        qty,
        reasonType: damagedDraft.reasonType || DAMAGE_REASON_TYPES[0],
        reason,
        photo: damagedDraft.photo,
        recordedById: currentUser?.id || '',
        recordedByName: currentUser?.name || '',
        createdAt: now,
        updatedAt: now,
      });
      damagedDraft.itemName = '';
      damagedDraft.qty = '1';
      damagedDraft.reason = '';
      damagedDraft.photo = '';
      queueOp(`تسجيل تالف: ${itemName} (${qty} قطعة) — ${grp ? grp.name : ''}`);
      await persistState();
      toast(`تم تسجيل تالف «${itemName}» (${fmtNum(qty)} قطعة) ✓`, 'success');
      rerender();
    };

    body.querySelectorAll('[data-dmg-pre]').forEach((b) => {
      b.onclick = () => { applyDmgPreset(b.dataset.dmgPre); rerender(); };
    });
    body.querySelector('#dmg-from').onchange = (e) => { hallMonitorState.dmgFrom = e.target.value; hallMonitorState.dmgPreset = 'custom'; drawResults(); };
    body.querySelector('#dmg-to').onchange = (e) => { hallMonitorState.dmgTo = e.target.value; hallMonitorState.dmgPreset = 'custom'; drawResults(); };
    body.querySelector('#dmg-fgrp').onchange = (e) => { hallMonitorState.dmgGroup = e.target.value; drawResults(); };
    body.querySelector('#dmg-frtype').onchange = (e) => { hallMonitorState.dmgReasonType = e.target.value; drawResults(); };
    body.querySelector('#dmg-search').oninput = (e) => { hallMonitorState.dmgQ = e.target.value; drawResults(); };
    body.querySelector('#dmg-print-btn').onclick = () => {
      const rows = getFiltered();
      if (!rows.length) return toast('لا توجد سجلات توالف للطباعة في الفترة المختارة', 'warning');
      const total = rows.reduce((s, r) => s + Number(r.qty || 0), 0);
      const pLbl = (hallMonitorState.dmgFrom || hallMonitorState.dmgTo) ? `من ${hallMonitorState.dmgFrom || 'البداية'} إلى ${hallMonitorState.dmgTo || 'اليوم'}` : 'جميع السجلات';
      printHTML(`
        ${pdfHead(`كشف التوالف المصوّرة (${pLbl})`)}
        <div style="margin-bottom:10px;font-weight:700">إجمالي القطع التالفة: <strong>${fmtNum(total)}</strong> · عدد الحالات: <strong>${fmtNum(rows.length)}</strong></div>
        <table class="pdf-tbl">
          <thead><tr><th>#</th><th>الصورة</th><th>التاريخ</th><th>القسم</th><th>الصنف</th><th>العدد</th><th>نوع السبب</th><th>التفصيل</th><th>المسجّل</th></tr></thead>
          <tbody>${rows.map((r, i) => `<tr><td>${i + 1}</td><td>${r.photo ? `<img src="${esc(r.photo)}" style="width:52px;height:52px;object-fit:cover;border-radius:4px" />` : '—'}</td><td>${esc(r.date || '')}</td><td>${esc(r.groupName || '')}</td><td><strong>${esc(r.itemName || '')}</strong></td><td><strong>${fmtNum(r.qty)}</strong></td><td>${esc(r.reasonType || '')}</td><td style="text-align:right">${esc(r.reason || '')}</td><td>${esc(r.recordedByName || '')}</td></tr>`).join('')}</tbody>
        </table>`, `كشف التوالف - ${todayISO()}`);
    };
  }

  /* ==========================================================================
     v64: محرر المهام اليومية المباشر + اقتراحات الموظفين والمشرفين
     ========================================================================== */
  function openDailyTasksEditorModal(target, selDate, onDone) {
    if (!hasPerm('manage_tasks')) {
      toast('ليس لديك صلاحية إضافة أو تعديل المهام اليومية', 'warning');
      return;
    }
    if (!target) return;
    const root = document.getElementById('modal-root');
    if (!root) return;
    const userObj = target.userId ? (state.users || []).find((u) => u.id === target.userId) : null;
    const roleObj = target.roleId ? (state.roles || []).find((r) => r.id === target.roleId) : null;
    const supObj = target.supId ? (state.evalSupervisors || []).find((s) => s.id === target.supId) : null;
    const hasPersonalEntity = Boolean(userObj || supObj);
    const canScope = hasPersonalEntity && !target.isRoleOnly;
    const hasPersonalCustom = Boolean(
      (userObj && Array.isArray(userObj.dailyTasks) && userObj.dailyTasks.length)
      || (supObj && Array.isArray(supObj.dailyTasks) && supObj.dailyTasks.length)
    );
    let scope = target.isRoleOnly ? 'role' : (hasPersonalEntity ? (hasPersonalCustom ? 'person' : 'role') : 'role');
    let list = (target.tasks || []).slice();
    const close = () => { root.innerHTML = ''; };

    const draw = () => {
      const personLabel = userObj?.name || supObj?.name || target.assigneeName || 'المستخدم';
      const roleLabel = roleObj?.name || target.baseRoleName || target.roleTitle || 'الوظيفة';
      root.innerHTML = `
        <div class="modal-backdrop" id="tm-bg">
          <div class="modal dm-modal-box" style="max-width:560px;width:100%">
            <div class="modal-header">
              <div>
                <h3 class="modal-title">✎ إضافة وتعديل المهام اليومية</h3>
                <div class="muted" style="font-size:12px">${esc(target.roleTitle)}${target.assigneeName ? ` — ${esc(target.assigneeName)}` : ''}</div>
              </div>
              <button type="button" class="btn btn-outline btn-xs" id="tm-close">إغلاق</button>
            </div>
            <div class="modal-body">
              ${canScope ? `
                <div class="tm-scope-bar">
                  <button type="button" class="btn btn-sm ${scope === 'role' ? 'btn-primary' : 'btn-outline'}" id="tm-scope-role">لكل أصحاب وظيفة «${esc(roleLabel)}»</button>
                  <button type="button" class="btn btn-sm ${scope === 'person' ? 'btn-primary' : 'btn-outline'}" id="tm-scope-person">لـ «${esc(personLabel)}» فقط</button>
                </div>` : ''}
              <div class="tm-list" id="tm-list">
                ${list.length === 0
                  ? `<div class="empty-state" style="padding:12px">لا توجد مهام بعد — أضف أول مهمة بالأسفل.</div>`
                  : list.map((txt, i) => `
                    <div class="tm-row">
                      <span class="tm-idx tabular">${i + 1}</span>
                      <input type="text" class="form-control" data-tm-inp="${i}" value="${esc(txt)}" placeholder="اكتب نص المهمة..." />
                      <button type="button" class="btn btn-outline btn-xs tm-move-btn" data-tm-up="${i}" title="تحريك لأعلى" ${i === 0 ? 'disabled' : ''}>↑</button>
                      <button type="button" class="btn btn-outline btn-xs tm-move-btn" data-tm-dn="${i}" title="تحريك لأسفل" ${i === list.length - 1 ? 'disabled' : ''}>↓</button>
                      <button type="button" class="btn btn-danger-outline btn-xs tm-move-btn" data-tm-del="${i}" title="حذف المهمة">🗑</button>
                    </div>`).join('')}
              </div>
              <div class="tm-add-bar">
                <input type="text" id="tm-new-inp" class="form-control" placeholder="اكتب مهمة جديدة ثم اضغط + إضافة..." />
                <button type="button" class="btn btn-success btn-sm" id="tm-add-btn">+ إضافة</button>
              </div>
              ${canScope && scope === 'person' && hasPersonalCustom
                ? `<div style="margin-top:8px"><button type="button" class="btn btn-outline btn-xs" id="tm-reset-shared">↩ الرجوع إلى المهام المشتركة للوظيفة</button></div>`
                : ''}
            </div>
            <div class="modal-footer" style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap">
              <button type="button" class="btn btn-outline" id="tm-cancel">إلغاء</button>
              <button type="button" class="btn btn-primary" id="tm-save">💾 حفظ المهام</button>
            </div>
          </div>
        </div>`;

      root.querySelector('#tm-bg').onclick = (e) => { if (e.target.id === 'tm-bg') close(); };
      root.querySelector('#tm-close').onclick = close;
      root.querySelector('#tm-cancel').onclick = close;

      const sRole = root.querySelector('#tm-scope-role');
      const sPer = root.querySelector('#tm-scope-person');
      if (sRole) sRole.onclick = () => { scope = 'role'; draw(); };
      if (sPer) sPer.onclick = () => { scope = 'person'; draw(); };

      root.querySelectorAll('[data-tm-inp]').forEach((inp) => {
        inp.oninput = () => { list[Number(inp.dataset.tmInp)] = inp.value; };
      });
      root.querySelectorAll('[data-tm-up]').forEach((b) => {
        b.onclick = () => {
          const i = Number(b.dataset.tmUp);
          if (i <= 0) return;
          [list[i - 1], list[i]] = [list[i], list[i - 1]];
          draw();
        };
      });
      root.querySelectorAll('[data-tm-dn]').forEach((b) => {
        b.onclick = () => {
          const i = Number(b.dataset.tmDn);
          if (i >= list.length - 1) return;
          [list[i], list[i + 1]] = [list[i + 1], list[i]];
          draw();
        };
      });
      root.querySelectorAll('[data-tm-del]').forEach((b) => {
        b.onclick = () => {
          list.splice(Number(b.dataset.tmDel), 1);
          draw();
        };
      });

      const addNew = () => {
        const inp = root.querySelector('#tm-new-inp');
        const val = String(inp?.value || '').trim();
        if (!val) return inp?.focus();
        list.push(val);
        draw();
        const ni = root.querySelector('#tm-new-inp');
        if (ni) ni.focus();
      };
      root.querySelector('#tm-add-btn').onclick = addNew;
      root.querySelector('#tm-new-inp').onkeydown = (e) => {
        if (e.key === 'Enter') { e.preventDefault(); addNew(); }
      };

      const resetBtn = root.querySelector('#tm-reset-shared');
      if (resetBtn) resetBtn.onclick = async () => {
        const now = new Date().toISOString();
        if (userObj) { userObj.dailyTasks = []; userObj.updatedAt = now; }
        if (supObj) { supObj.dailyTasks = []; supObj.updatedAt = now; }
        delete hmCardDrafts[`${selDate}__${target.key}`];
        queueOp(`إرجاع مهام ${personLabel} إلى المهام المشتركة`);
        await persistState();
        close();
        toast(`تم إرجاع مهام «${personLabel}» إلى المهام المشتركة ✓`, 'success');
        if (typeof onDone === 'function') onDone();
      };

      root.querySelector('#tm-save').onclick = async () => {
        const pendingVal = String(root.querySelector('#tm-new-inp')?.value || '').trim();
        if (pendingVal) list.push(pendingVal);
        const cleaned = list.map((x) => String(x || '').trim()).filter(Boolean);
        if (!cleaned.length) return toast('أضف مهمة واحدة على الأقل قبل الحفظ', 'warning');
        const now = new Date().toISOString();

        if (canScope && scope === 'person') {
          if (userObj) { userObj.dailyTasks = cleaned; userObj.updatedAt = now; }
          if (supObj) { supObj.dailyTasks = cleaned; supObj.updatedAt = now; }
          delete hmCardDrafts[`${selDate}__${target.key}`];
          queueOp(`تحديث مهام ${personLabel} الخاصة (${cleaned.length})`);
        } else {
          if (roleObj) {
            roleObj.dailyTasks = cleaned;
            roleObj.updatedAt = now;
          }
          if (target.orgPosId) {
            const pos = state.orgPositions.find((p) => p.id === target.orgPosId);
            if (pos) { pos.dailyTasks = cleaned; pos.updatedAt = now; }
          } else if (!roleObj) {
            let pos = state.orgPositions.find((p) => String(p.title || '').trim() === String(roleLabel).trim());
            if (pos) {
              pos.dailyTasks = cleaned;
              pos.updatedAt = now;
            } else {
              state.orgPositions.push({
                id: uid('org'),
                title: roleLabel,
                groupId: target.groupId || '',
                groupName: target.groupName || 'صالة البيع',
                parentId: '',
                headcount: 1,
                description: `المهام اليومية لمنصب ${roleLabel}`,
                dailyTasks: cleaned,
                order: state.orgPositions.length + 1,
                createdAt: now,
                updatedAt: now,
              });
            }
          }
          Object.keys(hmCardDrafts).forEach((k) => {
            if (k.startsWith(`${selDate}__`)) delete hmCardDrafts[k];
          });
          queueOp(`تحديث المهام اليومية لوظيفة: ${roleLabel} (${cleaned.length})`);
        }
        await persistState();
        close();
        toast(`تم حفظ ${fmtNum(cleaned.length)} مهام يومية ✓`, 'success');
        if (typeof onDone === 'function') onDone();
      };
    };
    draw();
  }

  function getSugStatusMeta(key) {
    return SUGGESTION_STATUSES.find((s) => s.key === key) || SUGGESTION_STATUSES[0];
  }

  function openQuickSuggestionModal(onDone) {
    const root = document.getElementById('modal-root');
    if (!root) return;
    ensureAdminSystemState();
    const groups = getGroups();
    const userGroups = getUserAllowedGroups();
    const defaultGrpId = suggestionDraft.groupId || (userGroups && userGroups[0]) || '';
    const mySugs = (state.suggestions || []).filter((x) => x.recordedById === currentUser?.id).slice(0, 5);
    const close = () => { root.innerHTML = ''; };

    root.innerHTML = `
      <div class="modal-backdrop" id="sgm-bg">
        <div class="modal dm-modal-box" style="max-width:520px;width:100%">
          <div class="modal-header">
            <div>
              <h3 class="modal-title">💡 اقتراح لتطوير العمل</h3>
              <div class="muted" style="font-size:12px">شارك فكرتك أو اقتراح موظفك لتصل مباشرة إلى الإدارة ومشرف الصالة</div>
            </div>
            <button type="button" class="btn btn-outline btn-xs" id="sgm-close">إغلاق</button>
          </div>
          <form id="sgm-form">
            <div class="modal-body">
              <div class="form-grid-2">
                <div class="input-group">
                  <label for="sgm-name">صاحب الاقتراح *</label>
                  <input id="sgm-name" class="form-control" value="${esc(suggestionDraft.senderName || currentUser?.name || '')}" placeholder="اسم الموظف أو المشرف" required />
                </div>
                <div class="input-group">
                  <label for="sgm-grp">القسم / المجموعة</label>
                  <select id="sgm-grp" class="form-control">
                    <option value="">— عام / كل المركز —</option>
                    ${groups.map((g) => `<option value="${esc(g.id)}" ${defaultGrpId === g.id ? 'selected' : ''}>${esc(g.no)} - ${esc(g.name)}</option>`).join('')}
                  </select>
                </div>
                <div class="input-group form-full">
                  <label for="sgm-type">نوع الاقتراح *</label>
                  <select id="sgm-type" class="form-control">
                    ${SUGGESTION_TYPES.map((t) => `<option value="${esc(t)}" ${suggestionDraft.type === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}
                  </select>
                </div>
                <div class="input-group form-full">
                  <label for="sgm-text">نص الاقتراح *</label>
                  <textarea id="sgm-text" class="form-control" rows="4" placeholder="اشرح اقتراحك بوضوح وكيف يساعد في تحسين العمل أو تقليل التالف..." required>${esc(suggestionDraft.text || '')}</textarea>
                </div>
              </div>
              ${mySugs.length ? `
                <div style="margin-top:12px;padding-top:10px;border-top:1px dashed var(--border)">
                  <div style="font-size:12px;font-weight:800;color:var(--text-secondary);margin-bottom:6px">آخر اقتراحاتك وحالتها:</div>
                  <div style="display:flex;flex-direction:column;gap:6px">
                    ${mySugs.map((s) => {
                      const sm = getSugStatusMeta(s.status);
                      return `<div style="padding:7px 9px;border-radius:9px;border:1px solid var(--border);background:#fcfcfd;font-size:12px">
                        <div style="display:flex;justify-content:space-between;gap:6px;flex-wrap:wrap;margin-bottom:2px">
                          <strong>${esc(s.type || '')}</strong>
                          <span class="badge ${sm.cls}">${esc(sm.label)}</span>
                        </div>
                        <div style="color:var(--ink-900)">${esc(s.text)}</div>
                        ${s.adminReply ? `<div class="sug-reply-box" style="margin-top:5px"><strong>رد الإدارة:</strong> ${esc(s.adminReply)}</div>` : ''}
                      </div>`;
                    }).join('')}
                  </div>
                </div>` : ''}
            </div>
            <div class="modal-footer" style="display:flex;gap:8px;justify-content:flex-end">
              <button type="button" class="btn btn-outline" id="sgm-cancel">إلغاء</button>
              <button type="submit" class="btn btn-primary">💡 إرسال الاقتراح</button>
            </div>
          </form>
        </div>
      </div>`;

    root.querySelector('#sgm-bg').onclick = (e) => { if (e.target.id === 'sgm-bg') close(); };
    root.querySelector('#sgm-close').onclick = close;
    root.querySelector('#sgm-cancel').onclick = close;
    root.querySelector('#sgm-form').onsubmit = async (e) => {
      e.preventDefault();
      const senderName = root.querySelector('#sgm-name').value.trim();
      const text = root.querySelector('#sgm-text').value.trim();
      if (!senderName || !text) return toast('أدخل اسم صاحب الاقتراح ونص الاقتراح', 'warning');
      const grp = getGroupById(root.querySelector('#sgm-grp').value);
      const type = root.querySelector('#sgm-type').value || SUGGESTION_TYPES[0];
      const now = new Date().toISOString();
      state.suggestions.unshift({
        id: uid('sug'),
        date: todayISO(),
        senderName,
        groupId: grp ? grp.id : '',
        groupName: grp ? grp.name : 'عام',
        type,
        text,
        status: 'new',
        adminReply: '',
        repliedByName: '',
        recordedById: currentUser?.id || '',
        recordedByName: currentUser?.name || '',
        createdAt: now,
        updatedAt: now,
      });
      suggestionDraft.text = '';
      queueOp(`اقتراح جديد من: ${senderName} (${type})`);
      await persistState();
      close();
      toast('شكراً لك — تم إرسال اقتراحك للإدارة ✓', 'success');
      if (typeof onDone === 'function') onDone();
    };
  }

  function openSuggestionReviewModal(sugId, onDone) {
    const rec = (state.suggestions || []).find((x) => x.id === sugId);
    if (!rec) return;
    const root = document.getElementById('modal-root');
    if (!root) return;
    const close = () => { root.innerHTML = ''; };
    root.innerHTML = `
      <div class="modal-backdrop" id="sgr-bg">
        <div class="modal dm-modal-box" style="max-width:500px;width:100%">
          <div class="modal-header">
            <h3 class="modal-title">متابعة والرد على الاقتراح</h3>
            <button type="button" class="btn btn-outline btn-xs" id="sgr-close">إغلاق</button>
          </div>
          <form id="sgr-form">
            <div class="modal-body">
              <div style="padding:10px;border-radius:10px;background:#f8fafc;border:1px solid var(--border);margin-bottom:12px">
                <div style="font-size:12px;color:var(--text-muted);margin-bottom:4px"><strong>${esc(rec.senderName)}</strong> · ${esc(rec.groupName || 'عام')} · ${esc(rec.type || '')} · ${esc(rec.date || '')}</div>
                <div class="sug-text">${esc(rec.text)}</div>
              </div>
              <div class="input-group" style="margin-bottom:10px">
                <label for="sgr-status">حالة الاقتراح</label>
                <select id="sgr-status" class="form-control">
                  ${SUGGESTION_STATUSES.map((s) => `<option value="${esc(s.key)}" ${(rec.status || 'new') === s.key ? 'selected' : ''}>${esc(s.label)}</option>`).join('')}
                </select>
              </div>
              <div class="input-group">
                <label for="sgr-reply">رد الإدارة / مشرف الصالة</label>
                <textarea id="sgr-reply" class="form-control" rows="3" placeholder="اكتب الرد أو خطة التنفيذ ليراه صاحب الاقتراح...">${esc(rec.adminReply || '')}</textarea>
              </div>
            </div>
            <div class="modal-footer" style="display:flex;gap:8px;justify-content:flex-end">
              <button type="button" class="btn btn-outline" id="sgr-cancel">إلغاء</button>
              <button type="submit" class="btn btn-primary">حفظ الرد والحالة</button>
            </div>
          </form>
        </div>
      </div>`;
    root.querySelector('#sgr-bg').onclick = (e) => { if (e.target.id === 'sgr-bg') close(); };
    root.querySelector('#sgr-close').onclick = close;
    root.querySelector('#sgr-cancel').onclick = close;
    root.querySelector('#sgr-form').onsubmit = async (e) => {
      e.preventDefault();
      rec.status = root.querySelector('#sgr-status').value;
      rec.adminReply = root.querySelector('#sgr-reply').value.trim();
      rec.repliedByName = currentUser?.name || '';
      rec.updatedAt = new Date().toISOString();
      queueOp(`تحديث حالة اقتراح: ${rec.senderName}`);
      await persistState();
      close();
      toast('تم حفظ الرد وتحديث حالة الاقتراح ✓', 'success');
      if (typeof onDone === 'function') onDone();
    };
  }

  function renderSuggestionsTab(body, rerender) {
    const canReview = hasPerm('tasks_monitor') || hasPerm('admin_system') || hasPerm('manage_users');
    const groups = getGroups();
    if (!suggestionDraft.senderName) suggestionDraft.senderName = currentUser?.name || '';
    const allRecs = (state.suggestions || []).filter((x) => canReview || x.recordedById === currentUser?.id)
      .slice()
      .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')) || String(b.createdAt || '').localeCompare(String(a.createdAt || '')));

    const newCnt = allRecs.filter((x) => (x.status || 'new') === 'new').length;
    const revCnt = allRecs.filter((x) => x.status === 'review').length;
    const appCnt = allRecs.filter((x) => x.status === 'approved').length;

    body.innerHTML = `
      <div class="panel">
        <div class="panel-header">
          <h3 class="panel-title">+ إضافة اقتراح جديد (موظف أو مشرف)</h3>
          <span class="badge badge-info">تصل مباشرة للإدارة ومشرف الصالة</span>
        </div>
        <div class="panel-body">
          <form id="sug-form">
            <div class="form-grid-3">
              <div class="input-group">
                <label for="sug-name">صاحب الاقتراح *</label>
                <input id="sug-name" class="form-control" value="${esc(suggestionDraft.senderName)}" placeholder="اسم الموظف أو المشرف" required />
              </div>
              <div class="input-group">
                <label for="sug-grp">القسم / المجموعة</label>
                <select id="sug-grp" class="form-control">
                  <option value="">— عام / كل المركز —</option>
                  ${groups.map((g) => `<option value="${esc(g.id)}" ${suggestionDraft.groupId === g.id ? 'selected' : ''}>${esc(g.no)} - ${esc(g.name)}</option>`).join('')}
                </select>
              </div>
              <div class="input-group">
                <label for="sug-type">تصنيف الاقتراح *</label>
                <select id="sug-type" class="form-control">
                  ${SUGGESTION_TYPES.map((t) => `<option value="${esc(t)}" ${suggestionDraft.type === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}
                </select>
              </div>
              <div class="input-group form-full">
                <label for="sug-text">نص الاقتراح *</label>
                <textarea id="sug-text" class="form-control" rows="3" placeholder="اكتب الفكرة أو الاقتراح لتحسين العمل أو تقليل التالف أو خدمة الزبائن..." required>${esc(suggestionDraft.text)}</textarea>
              </div>
              <div class="input-group">
                <button type="submit" class="btn btn-primary" style="height:44px">💡 حفظ وإرسال الاقتراح</button>
              </div>
            </div>
          </form>
        </div>
      </div>

      <div class="adm-kpi-grid">
        <div class="adm-kpi-card warn" style="cursor:default"><small>اقتراحات جديدة</small><strong class="tabular">${fmtNum(newCnt)}</strong><span>بانتظار المراجعة</span></div>
        <div class="adm-kpi-card info" style="cursor:default"><small>قيد الدراسة</small><strong class="tabular">${fmtNum(revCnt)}</strong><span>جاري التقييم</span></div>
        <div class="adm-kpi-card good" style="cursor:default"><small>تم الاعتماد</small><strong class="tabular">${fmtNum(appCnt)}</strong><span>أفكار مقبولة</span></div>
        <div class="adm-kpi-card" style="cursor:default"><small>الإجمالي</small><strong class="tabular">${fmtNum(allRecs.length)}</strong><span>${canReview ? 'جميع الاقتراحات' : 'اقتراحاتك فقط'}</span></div>
      </div>

      <div class="panel">
        <div class="panel-header">
          <h3 class="panel-title">${canReview ? 'قائمة اقتراحات الموظفين والمشرفين' : 'اقتراحاتي وردود الإدارة'}</h3>
          ${canReview ? `<button type="button" class="btn btn-outline btn-sm" id="sug-print-btn">🖨 طباعة / PDF الاقتراحات</button>` : ''}
        </div>
        <div class="panel-body">
          <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-bottom:12px">
            <select id="sug-fst" class="form-control" style="width:auto;height:36px;padding:4px 8px">
              <option value="all">كل الحالات</option>
              ${SUGGESTION_STATUSES.map((s) => `<option value="${esc(s.key)}" ${hallMonitorState.sugStatus === s.key ? 'selected' : ''}>${esc(s.label)}</option>`).join('')}
            </select>
            <select id="sug-ftype" class="form-control" style="width:auto;height:36px;padding:4px 8px">
              <option value="all">كل التصنيفات</option>
              ${SUGGESTION_TYPES.map((t) => `<option value="${esc(t)}" ${hallMonitorState.sugType === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}
            </select>
            <input id="sug-search" class="form-control" style="flex:1;min-width:170px;height:36px" placeholder="بحث بالاسم أو نص الاقتراح..." value="${esc(hallMonitorState.sugQ)}" />
          </div>
          <div id="sug-results-host"></div>
        </div>
      </div>
    `;

    const getFiltered = () => {
      const q = (hallMonitorState.sugQ || '').trim().toLowerCase();
      return allRecs.filter((r) => {
        if (hallMonitorState.sugStatus !== 'all' && (r.status || 'new') !== hallMonitorState.sugStatus) return false;
        if (hallMonitorState.sugType !== 'all' && r.type !== hallMonitorState.sugType) return false;
        if (q) {
          const hay = `${r.senderName || ''} ${r.groupName || ''} ${r.type || ''} ${r.text || ''} ${r.adminReply || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
    };

    const drawResults = () => {
      const host = body.querySelector('#sug-results-host');
      const rows = getFiltered();
      host.innerHTML = !rows.length
        ? `<div class="empty-state">لا توجد اقتراحات مطابقة حالياً.</div>`
        : `<div class="sug-list">
            ${rows.map((r) => {
              const st = getSugStatusMeta(r.status || 'new');
              const canDel = canReview || r.recordedById === currentUser?.id;
              return `
                <div class="sug-card st-${esc(r.status || 'new')}">
                  <div class="sug-head">
                    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                      <strong style="font-size:14.5px">${esc(r.senderName || '—')}</strong>
                      <span class="group-badge">${esc(r.groupName || 'عام')}</span>
                      <span class="badge badge-neutral">${esc(r.type || '')}</span>
                      <span class="badge ${st.cls}">${esc(st.label)}</span>
                    </div>
                    <span class="muted tabular" style="font-size:11.5px">${esc(r.date || '')}</span>
                  </div>
                  <div class="sug-text">${esc(r.text || '')}</div>
                  ${r.adminReply ? `<div class="sug-reply-box"><strong>رد الإدارة${r.repliedByName ? ` (${esc(r.repliedByName)})` : ''}:</strong> ${esc(r.adminReply)}</div>` : ''}
                  <div style="display:flex;justify-content:flex-end;gap:6px;flex-wrap:wrap;margin-top:8px">
                    ${canReview ? `<button type="button" class="btn btn-primary btn-xs" data-sug-rev="${esc(r.id)}">✎ رد / تغيير الحالة</button>` : ''}
                    ${canDel ? `<button type="button" class="btn btn-danger-outline btn-xs" data-sug-del="${esc(r.id)}">🗑 حذف</button>` : ''}
                  </div>
                </div>`;
            }).join('')}
          </div>`;

      host.querySelectorAll('[data-sug-rev]').forEach((b) => {
        b.onclick = () => openSuggestionReviewModal(b.dataset.sugRev, rerender);
      });
      host.querySelectorAll('[data-sug-del]').forEach((b) => {
        b.onclick = async () => {
          const id = b.dataset.sugDel;
          const rec = state.suggestions.find((x) => x.id === id);
          if (!rec || !confirm(`هل تريد حذف اقتراح «${rec.senderName}»؟`)) return;
          if (!state.deletedSuggestionIds.includes(id)) state.deletedSuggestionIds.push(id);
          state.suggestions = state.suggestions.filter((x) => x.id !== id);
          queueOp(`حذف اقتراح: ${rec.senderName}`);
          await persistState();
          toast('تم حذف الاقتراح', 'warning');
          rerender();
        };
      });
    };

    drawResults();
    body.querySelector('#sug-name').oninput = (e) => { suggestionDraft.senderName = e.target.value; };
    body.querySelector('#sug-grp').onchange = (e) => { suggestionDraft.groupId = e.target.value; };
    body.querySelector('#sug-type').onchange = (e) => { suggestionDraft.type = e.target.value; };
    body.querySelector('#sug-text').oninput = (e) => { suggestionDraft.text = e.target.value; };
    body.querySelector('#sug-fst').onchange = (e) => { hallMonitorState.sugStatus = e.target.value; drawResults(); };
    body.querySelector('#sug-ftype').onchange = (e) => { hallMonitorState.sugType = e.target.value; drawResults(); };
    body.querySelector('#sug-search').oninput = (e) => { hallMonitorState.sugQ = e.target.value; drawResults(); };

    body.querySelector('#sug-form').onsubmit = async (e) => {
      e.preventDefault();
      const senderName = (suggestionDraft.senderName || '').trim();
      const text = (suggestionDraft.text || '').trim();
      if (!senderName) { toast('أدخل اسم صاحب الاقتراح', 'warning'); return body.querySelector('#sug-name').focus(); }
      if (!text) { toast('اكتب نص الاقتراح', 'warning'); return body.querySelector('#sug-text').focus(); }
      const grp = getGroupById(suggestionDraft.groupId);
      const now = new Date().toISOString();
      state.suggestions.unshift({
        id: uid('sug'),
        date: todayISO(),
        senderName,
        groupId: grp ? grp.id : '',
        groupName: grp ? grp.name : 'عام',
        type: suggestionDraft.type || SUGGESTION_TYPES[0],
        text,
        status: 'new',
        adminReply: '',
        repliedByName: '',
        recordedById: currentUser?.id || '',
        recordedByName: currentUser?.name || '',
        createdAt: now,
        updatedAt: now,
      });
      suggestionDraft.text = '';
      queueOp(`اقتراح جديد من: ${senderName}`);
      await persistState();
      toast('تم حفظ وإرسال الاقتراح بنجاح ✓', 'success');
      rerender();
    };

    const printBtn = body.querySelector('#sug-print-btn');
    if (printBtn) printBtn.onclick = () => {
      const rows = getFiltered();
      if (!rows.length) return toast('لا توجد اقتراحات للطباعة', 'warning');
      printHTML(`
        ${pdfHead('كشف اقتراحات الموظفين والمشرفين')}
        <table class="pdf-tbl">
          <thead><tr><th>#</th><th>التاريخ</th><th>الاسم</th><th>القسم</th><th>التصنيف</th><th>الاقتراح</th><th>الحالة</th><th>رد الإدارة</th></tr></thead>
          <tbody>${rows.map((r, i) => `<tr><td>${i + 1}</td><td>${esc(r.date || '')}</td><td><strong>${esc(r.senderName || '')}</strong></td><td>${esc(r.groupName || '')}</td><td>${esc(r.type || '')}</td><td style="text-align:right">${esc(r.text || '')}</td><td>${esc(getSugStatusMeta(r.status).label)}</td><td style="text-align:right">${esc(r.adminReply || '—')}</td></tr>`).join('')}</tbody>
        </table>`, `اقتراحات الموظفين - ${todayISO()}`);
    };
  }

  /* ==========================================================================
     v65: التنبيهات الواضحة والمحفزة لمشرف الصالة + 16- عدة الصيانة وعهدتها
     ========================================================================== */
  function getTimeCheerText() {
    const h = new Date().getHours();
    if (h < 12) return 'صباح الإنجاز والتميّز 💪 بداية منظمة تصنع يوماً ناجحاً للمركز بالكامل!';
    if (h < 17) return 'واصل المتابعة القوية 🚀 خطوة بسيطة منك الآن تمنع الأخطاء والتالف قبل حدوثها!';
    return 'أحسنت في متابعة اليوم ⭐ لقطة سريعة قبل الإغلاق تضمن تسليماً مثالياً!';
  }

  function buildHallCoachReminders() {
    const today = todayISO();
    const targets = buildHallMonitorTargets();
    const todayLogs = (state.dailyTaskLogs || []).filter((x) => String(x.date || '').slice(0, 10) === today);
    const evaluatedKeys = new Set(todayLogs.map((x) => x.targetKey || x.id));
    const list = [];

    // 1. Un-evaluated departments / supervisors today
    for (const t of targets) {
      const done = evaluatedKeys.has(t.key) || todayLogs.some((x) => x.id === `dtl_${today}_${safeKey(t.key)}`);
      if (!done) {
        const who = t.assigneeName ? ` — ${t.assigneeName}` : '';
        list.push({
          id: `pend_${t.key}`,
          msg: `هل تابعت ${t.roleTitle}${who} اليوم؟`,
          cta: 'تقييم ومتابعة الآن ←',
          view: 'hall-monitor',
          hmTab: 'tasks',
          focusKey: t.key,
        });
      }
    }

    // 2. Partial or missed tasks today
    for (const lg of todayLogs) {
      for (const ch of (lg.checks || [])) {
        if (ch.status === 'missed' || ch.status === 'partial') {
          const stLbl = ch.status === 'missed' ? 'لم تتم' : 'جزئية';
          list.push({
            id: `iss_${lg.id}_${safeKey(ch.task)}`,
            msg: `هل تابعت مهمة «${ch.task}» في ${lg.roleTitle || 'القسم'} (${stLbl})؟`,
            cta: 'مراجعة السبب ←',
            view: 'hall-monitor',
            hmTab: 'tasks',
            focusKey: lg.targetKey || '',
          });
        }
      }
    }

    // 3. Employees daily evaluations (11- تقييم الأداء)
    const activeEmps = (state.evalEmployees || []).filter((e) => e.active !== false && getStaffStatusMeta(e).key === 'active');
    if (activeEmps.length > 0 && hasPerm('eval_supervise')) {
      const evaledToday = new Set((state.evaluations || []).filter((ev) => String(ev.date || '').slice(0, 10) === today).map((ev) => ev.employeeId));
      const rem = activeEmps.filter((e) => !evaledToday.has(e.id)).length;
      if (rem > 0) {
        list.push({
          id: 'eval_rem',
          msg: `هل أنجز الموظفون مهامهم اليوم؟ تبقّى تقييم ${fmtNum(rem)} من أصل ${fmtNum(activeEmps.length)} موظف!`,
          cta: 'فتح 11- تقييم الأداء ←',
          view: 'eval-hub',
        });
      }
    }

    // 4. Daily coding check
    const dcToday = (state.dailyCodings || []).filter((x) => String(x.date || '').slice(0, 10) === today);
    if (!dcToday.length && hasPerm('daily_coding')) {
      list.push({
        id: 'dc_rem',
        msg: 'هل تم تسجيل إنجاز «14- تشفير اليومية» لهذا اليوم؟',
        cta: 'متابعة التشفير ←',
        view: 'daily-coding',
      });
    }

    // 5. Today's damaged goods
    const dmgToday = (state.damagedItems || []).filter((x) => String(x.date || '').slice(0, 10) === today);
    if (dmgToday.length > 0 && hasPerm('damaged_items')) {
      const pcs = dmgToday.reduce((s, x) => s + Number(x.qty || 0), 0);
      list.push({
        id: 'dmg_rem',
        msg: `تم تسجيل ${fmtNum(pcs)} قطعة تالفة اليوم — هل راجعت الصور والأسباب؟`,
        cta: 'مراجعة التوالف ←',
        view: 'hall-monitor',
        hmTab: 'damages',
      });
    }

    // 6. Maintenance tools currently checked out
    const outTools = (state.maintenanceTools || []).filter((t) => t.custodyState === 'out');
    if (outTools.length > 0 && hasPerm('maintenance_tools')) {
      list.push({
        id: 'tools_out',
        msg: `يوجد ${fmtNum(outTools.length)} من عُدد الصيانة خارج المخزن (عهدة) — هل تم إرجاعها؟`,
        cta: 'متابعة عدة الصيانة ←',
        view: 'maintenance-tools',
      });
    }

    // 7. New suggestions
    const newSug = (state.suggestions || []).filter((x) => (x.status || 'new') === 'new').length;
    if (newSug > 0) {
      list.push({
        id: 'sug_new',
        msg: `يوجد ${fmtNum(newSug)} اقتراح جديد من الموظفين والمشرفين — هل راجعتها؟`,
        cta: 'عرض الاقتراحات ←',
        view: 'hall-monitor',
        hmTab: 'suggestions',
      });
    }

    return list;
  }

  function buildHallCoachBannerHTML() {
    if (!hasPerm('tasks_monitor')) return '';
    const list = buildHallCoachReminders();
    if (!list.length) {
      return `
        <div class="hm-coach-banner is-done">
          <div class="hm-coach-top">
            <span class="hm-coach-kicker">🏆 إنجاز ممتاز اليوم</span>
            <span class="badge badge-success">كل المتابعات مكتملة ✓</span>
          </div>
          <div class="hm-coach-msg">عمل رائع يا بطل! تمت متابعة جميع الأقسام والمهام اليوم بنجاح — واصل هذا التميّز!</div>
          <div class="hm-coach-cheer">${esc(getTimeCheerText())}</div>
        </div>`;
    }
    const idx = Math.abs(hmCoachState.idx || 0) % list.length;
    const cur = list[idx];
    return `
      <div class="hm-coach-banner" id="hm-coach-banner">
        <div class="hm-coach-top">
          <span class="hm-coach-kicker">🔔 تذكير لمشرف الصالة (${fmtNum(idx + 1)} من ${fmtNum(list.length)})</span>
          <span class="badge badge-warning">متابعة نشطة</span>
        </div>
        <div class="hm-coach-msg">${esc(cur.msg)}</div>
        <div class="hm-coach-cheer">${esc(getTimeCheerText())}</div>
        <div class="hm-coach-actions">
          <button type="button" class="btn btn-primary btn-sm" data-coach-go="${idx}">${esc(cur.cta)}</button>
          ${list.length > 1 ? `
            <button type="button" class="btn btn-outline btn-xs" id="hm-coach-next">التالي ‹</button>
            <button type="button" class="btn btn-outline btn-xs" id="hm-coach-toggle">${hmCoachState.expanded ? 'إخفاء القائمة' : `عرض الكل (${fmtNum(list.length)})`}</button>` : ''}
        </div>
        ${hmCoachState.expanded && list.length > 1 ? `
          <div class="hm-coach-all">
            ${list.map((it, i) => `
              <div class="hm-coach-all-row">
                <span style="flex:1;min-width:180px">${i + 1}. ${esc(it.msg)}</span>
                <button type="button" class="btn btn-outline btn-xs" data-coach-go="${i}">${esc(it.cta)}</button>
              </div>`).join('')}
          </div>` : ''}
      </div>`;
  }

  function bindHallCoachBanner(root, onRerender) {
    const banner = root.querySelector('#hm-coach-banner');
    if (!banner) return;
    const list = buildHallCoachReminders();
    const nxt = banner.querySelector('#hm-coach-next');
    if (nxt) nxt.onclick = () => {
      hmCoachState.idx = ((hmCoachState.idx || 0) + 1) % Math.max(1, list.length);
      if (typeof onRerender === 'function') onRerender();
    };
    const tog = banner.querySelector('#hm-coach-toggle');
    if (tog) tog.onclick = () => {
      hmCoachState.expanded = !hmCoachState.expanded;
      if (typeof onRerender === 'function') onRerender();
    };
    banner.querySelectorAll('[data-coach-go]').forEach((b) => {
      b.onclick = () => {
        const it = list[Number(b.dataset.coachGo)];
        if (!it) return;
        if (it.hmTab) hallMonitorState.tab = it.hmTab;
        if (activeView !== it.view) {
          go(it.view);
        } else if (typeof onRerender === 'function') {
          onRerender();
        }
        if (it.focusKey) {
          setTimeout(() => {
            const el = document.querySelector(`[data-hm-key="${it.focusKey}"]`);
            if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }, 120);
        }
      };
    });
  }

  /* ---------- 16- عدة الصيانة وعهدتها ---------- */
  function getToolStatusMeta(key) {
    return TOOL_STATUSES.find((s) => s.key === key) || TOOL_STATUSES[0];
  }

  function openMaintToolEditModal(toolId, onDone) {
    const tool = state.maintenanceTools.find((x) => x.id === toolId);
    if (!tool) return;
    const root = document.getElementById('modal-root');
    if (!root) return;
    let draftPhoto = tool.photo || '';
    const close = () => { root.innerHTML = ''; };
    root.innerHTML = `
      <div class="modal-backdrop" id="mte-bg">
        <div class="modal dm-modal-box" style="max-width:480px;width:100%">
          <div class="modal-header">
            <h3 class="modal-title">✎ تعديل صنف عدة الصيانة</h3>
            <button type="button" class="btn btn-outline btn-xs" id="mte-close">إغلاق</button>
          </div>
          <form id="mte-form">
            <div class="modal-body">
              <div class="form-grid-2">
                <div class="input-group form-full"><label>اسم قطعة/صنف العدة *</label><input id="mte-name" class="form-control" value="${esc(tool.name || '')}" required /></div>
                <div class="input-group"><label>الرمز / الرقم (اختياري)</label><input id="mte-code" class="form-control tabular" value="${esc(tool.code || '')}" /></div>
                <div class="input-group"><label>الحالة الحالية *</label><select id="mte-status" class="form-control">${TOOL_STATUSES.map((s) => `<option value="${esc(s.key)}" ${tool.status === s.key ? 'selected' : ''}>${esc(s.label)}</option>`).join('')}</select></div>
                <div class="input-group form-full">
                  <label>صورة الصنف *</label>
                  <input type="file" id="mte-file" accept="image/*" capture="environment" class="form-control" />
                  ${draftPhoto ? `<div class="dmg-preview-box" style="margin-top:6px"><img src="${esc(draftPhoto)}" alt="صورة العدة" /><span class="muted" style="font-size:12px">الصورة مرفقة ✓</span></div>` : ''}
                </div>
              </div>
            </div>
            <div class="modal-footer" style="display:flex;gap:8px;justify-content:flex-end">
              <button type="button" class="btn btn-outline" id="mte-cancel">إلغاء</button>
              <button type="submit" class="btn btn-primary">حفظ التعديل</button>
            </div>
          </form>
        </div>
      </div>`;
    root.querySelector('#mte-bg').onclick = (e) => { if (e.target.id === 'mte-bg') close(); };
    root.querySelector('#mte-close').onclick = close;
    root.querySelector('#mte-cancel').onclick = close;
    root.querySelector('#mte-file').onchange = async (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      try {
        draftPhoto = await compressImg(f, 700, 0.72);
        const img = root.querySelector('.dmg-preview-box img');
        if (img) img.src = draftPhoto;
      } catch { toast('تعذر قراءة الصورة', 'danger'); }
    };
    root.querySelector('#mte-form').onsubmit = async (e) => {
      e.preventDefault();
      const name = root.querySelector('#mte-name').value.trim();
      if (!name) return toast('أدخل اسم صنف العدة', 'warning');
      if (!draftPhoto) return toast('صورة الصنف إجبارية', 'warning');
      tool.name = name;
      tool.code = root.querySelector('#mte-code').value.trim();
      tool.status = root.querySelector('#mte-status').value;
      tool.photo = draftPhoto;
      tool.updatedAt = new Date().toISOString();
      queueOp(`تعديل صنف عدة صيانة: ${name}`);
      await persistState();
      close();
      toast('تم تعديل الصنف بنجاح ✓', 'success');
      if (typeof onDone === 'function') onDone();
    };
  }

  function openMaintCheckoutModal(toolId, onDone) {
    const tool = state.maintenanceTools.find((x) => x.id === toolId);
    if (!tool) return;
    const root = document.getElementById('modal-root');
    if (!root) return;
    const suggestions = [...new Set([
      ...(state.users || []).filter((u) => u.active !== false).map((u) => u.name),
      ...(state.evalEmployees || []).map((e) => e.name),
      ...(state.maintenanceLogs || []).map((l) => l.borrowerName),
    ].map((x) => String(x || '').trim()).filter(Boolean))];
    const close = () => { root.innerHTML = ''; };
    root.innerHTML = `
      <div class="modal-backdrop" id="mco-bg">
        <div class="modal dm-modal-box" style="max-width:480px;width:100%">
          <div class="modal-header">
            <div>
              <h3 class="modal-title">📤 تسليم عهدة عدة الصيانة</h3>
              <div class="muted" style="font-size:12px">${esc(tool.name)}${tool.code ? ` (${esc(tool.code)})` : ''}</div>
            </div>
            <button type="button" class="btn btn-outline btn-xs" id="mco-close">إغلاق</button>
          </div>
          <form id="mco-form">
            <div class="modal-body">
              <div class="form-grid-2">
                <div class="input-group form-full">
                  <label for="mco-borrower">اسم المستلم (موظف أو محل) *</label>
                  <input id="mco-borrower" list="mco-blist" class="form-control" placeholder="اكتب اسم الموظف أو المحل..." required />
                  <datalist id="mco-blist">${suggestions.map((s) => `<option value="${esc(s)}"></option>`).join('')}</datalist>
                </div>
                <div class="input-group">
                  <label for="mco-btype">نوع المستلم</label>
                  <select id="mco-btype" class="form-control">
                    <option value="employee">موظف</option>
                    <option value="shop">محل / خارجي</option>
                  </select>
                </div>
                <div class="input-group">
                  <label for="mco-date">تاريخ التسليم *</label>
                  <input id="mco-date" type="date" class="form-control tabular" value="${esc(todayISO())}" required />
                </div>
                <div class="input-group form-full">
                  <label for="mco-cond">حالة القطعة عند التسليم</label>
                  <select id="mco-cond" class="form-control">
                    ${TOOL_STATUSES.map((s) => `<option value="${esc(s.key)}" ${tool.status === s.key ? 'selected' : ''}>${esc(s.label)}</option>`).join('')}
                  </select>
                </div>
                <div class="input-group form-full">
                  <label for="mco-note">ملاحظة / غرض الاستخدام (اختياري)</label>
                  <input id="mco-note" class="form-control" placeholder="مثال: إصلاح باب المخزن..." />
                </div>
              </div>
            </div>
            <div class="modal-footer" style="display:flex;gap:8px;justify-content:flex-end">
              <button type="button" class="btn btn-outline" id="mco-cancel">إلغاء</button>
              <button type="submit" class="btn btn-primary">تأكيد تسليم العهدة</button>
            </div>
          </form>
        </div>
      </div>`;
    root.querySelector('#mco-bg').onclick = (e) => { if (e.target.id === 'mco-bg') close(); };
    root.querySelector('#mco-close').onclick = close;
    root.querySelector('#mco-cancel').onclick = close;
    root.querySelector('#mco-form').onsubmit = async (e) => {
      e.preventDefault();
      const borrower = root.querySelector('#mco-borrower').value.trim();
      if (!borrower) return toast('أدخل اسم الموظف أو المحل المستلم', 'warning');
      const now = new Date().toISOString();
      const logId = uid('mlg');
      const condOut = root.querySelector('#mco-cond').value;
      const bType = root.querySelector('#mco-btype').value;
      const outDate = root.querySelector('#mco-date').value || todayISO();
      const note = root.querySelector('#mco-note').value.trim();
      state.maintenanceLogs.unshift({
        id: logId,
        toolId: tool.id,
        toolName: tool.name,
        toolCode: tool.code || '',
        borrowerName: borrower,
        borrowerType: bType,
        outDate,
        condOut,
        noteOut: note,
        issuedByName: currentUser?.name || '',
        status: 'open',
        returnDate: '',
        condIn: '',
        noteIn: '',
        returnedByName: '',
        createdAt: now,
        updatedAt: now,
      });
      tool.custodyState = 'out';
      tool.activeLogId = logId;
      tool.currentHolder = borrower;
      tool.currentHolderType = bType;
      tool.outDate = outDate;
      tool.status = condOut;
      tool.updatedAt = now;
      queueOp(`تسليم عهدة صيانة: ${tool.name} إلى ${borrower}`);
      await persistState();
      close();
      toast(`تم قيد «${tool.name}» عهدة على «${borrower}» ✓`, 'success');
      if (typeof onDone === 'function') onDone();
    };
  }

  function openMaintReturnModal(toolId, onDone) {
    const tool = state.maintenanceTools.find((x) => x.id === toolId);
    if (!tool) return;
    const log = state.maintenanceLogs.find((l) => l.id === tool.activeLogId)
      || state.maintenanceLogs.find((l) => l.toolId === tool.id && l.status === 'open');
    const root = document.getElementById('modal-root');
    if (!root) return;
    const close = () => { root.innerHTML = ''; };
    root.innerHTML = `
      <div class="modal-backdrop" id="mrt-bg">
        <div class="modal dm-modal-box" style="max-width:480px;width:100%">
          <div class="modal-header">
            <div>
              <h3 class="modal-title">📥 اعتماد تم إرجاع العهدة</h3>
              <div class="muted" style="font-size:12px">${esc(tool.name)} · عند: <strong>${esc(tool.currentHolder || log?.borrowerName || '—')}</strong></div>
            </div>
            <button type="button" class="btn btn-outline btn-xs" id="mrt-close">إغلاق</button>
          </div>
          <form id="mrt-form">
            <div class="modal-body">
              <div class="form-grid-2">
                <div class="input-group">
                  <label for="mrt-date">تاريخ الإرجاع *</label>
                  <input id="mrt-date" type="date" class="form-control tabular" value="${esc(todayISO())}" required />
                </div>
                <div class="input-group">
                  <label for="mrt-cond">حالة القطعة عند الإرجاع *</label>
                  <select id="mrt-cond" class="form-control">
                    ${TOOL_STATUSES.map((s) => `<option value="${esc(s.key)}" ${tool.status === s.key ? 'selected' : ''}>${esc(s.label)}</option>`).join('')}
                  </select>
                </div>
                <div class="input-group form-full">
                  <label for="mrt-note">ملاحظة عند الاستلام (اختياري)</label>
                  <input id="mrt-note" class="form-control" placeholder="مثال: سليمة وكاملة، أو تحتاج شحن/قطعة..." />
                </div>
              </div>
            </div>
            <div class="modal-footer" style="display:flex;gap:8px;justify-content:flex-end">
              <button type="button" class="btn btn-outline" id="mrt-cancel">إلغاء</button>
              <button type="submit" class="btn btn-success">✓ اعتماد تم إرجاع العهدة</button>
            </div>
          </form>
        </div>
      </div>`;
    root.querySelector('#mrt-bg').onclick = (e) => { if (e.target.id === 'mrt-bg') close(); };
    root.querySelector('#mrt-close').onclick = close;
    root.querySelector('#mrt-cancel').onclick = close;
    root.querySelector('#mrt-form').onsubmit = async (e) => {
      e.preventDefault();
      const now = new Date().toISOString();
      const retDate = root.querySelector('#mrt-date').value || todayISO();
      const condIn = root.querySelector('#mrt-cond').value;
      const noteIn = root.querySelector('#mrt-note').value.trim();
      if (log) {
        log.status = 'returned';
        log.returnDate = retDate;
        log.condIn = condIn;
        log.noteIn = noteIn;
        log.returnedByName = currentUser?.name || '';
        log.updatedAt = now;
      }
      tool.custodyState = 'available';
      tool.activeLogId = '';
      tool.currentHolder = '';
      tool.currentHolderType = '';
      tool.outDate = '';
      tool.status = condIn;
      tool.updatedAt = now;
      queueOp(`اعتماد إرجاع عهدة صيانة: ${tool.name}`);
      await persistState();
      close();
      toast(`تم اعتماد إرجاع «${tool.name}» بنجاح ✓`, 'success');
      if (typeof onDone === 'function') onDone();
    };
  }

  function renderMaintenanceTools(mc) {
    if (!hasPerm('maintenance_tools')) {
      mc.innerHTML = `<div class="empty-state">ليس لديك صلاحية الوصول إلى شاشة «16- عدة الصيانة».</div>`;
      return;
    }
    ensureAdminSystemState();
    const outCnt = (state.maintenanceTools || []).filter((t) => t.custodyState === 'out').length;
    mc.innerHTML = `
      <div class="panel" style="margin-bottom:14px">
        <div class="panel-header">
          <div>
            <h3 class="panel-title">16- عدة الصيانة وعهدتها</h3>
            <div class="muted" style="font-size:12px">تسجيل أصناف العدة بصورها وحالتها · قيد العهدة على الموظف أو المحل · اعتماد إرجاع العهدة</div>
          </div>
          <button type="button" class="btn btn-outline btn-sm" id="mt-home-btn">← الرئيسية</button>
        </div>
        <div class="panel-body" style="padding-top:10px;padding-bottom:10px">
          <div class="sub-tabs" style="margin:0">
            <button type="button" class="sub-tab-btn ${maintState.tab === 'tools' ? 'active' : ''}" data-mt-tab="tools">أصناف العدة والحالة (${fmtNum(state.maintenanceTools.length)})</button>
            <button type="button" class="sub-tab-btn ${maintState.tab === 'logs' ? 'active' : ''}" data-mt-tab="logs">سجل العهد والإرجاع${outCnt ? ` (${fmtNum(outCnt)} مفتوحة)` : ''}</button>
          </div>
        </div>
      </div>
      <div id="mt-body"></div>
    `;
    mc.querySelector('#mt-home-btn').onclick = () => go('home');
    mc.querySelectorAll('[data-mt-tab]').forEach((b) => {
      b.onclick = () => { maintState.tab = b.dataset.mtTab; renderMaintenanceTools(mc); };
    });
    const body = mc.querySelector('#mt-body');
    const rerender = () => renderMaintenanceTools(mc);
    if (maintState.tab === 'logs') return renderMaintLogsTab(body, rerender);
    return renderMaintToolsListTab(body, rerender);
  }

  function renderMaintToolsListTab(body, rerender) {
    const tools = (state.maintenanceTools || []).slice();
    const outCnt = tools.filter((t) => t.custodyState === 'out').length;
    const availCnt = tools.length - outCnt;
    const repairCnt = tools.filter((t) => t.status === 'needs_repair' || t.status === 'broken').length;

    body.innerHTML = `
      <div class="panel">
        <div class="panel-header">
          <h3 class="panel-title">+ إضافة صنف عدة صيانة جديد</h3>
          <span class="badge badge-info">مع صورة وحالة الصنف</span>
        </div>
        <div class="panel-body">
          <form id="mt-add-form">
            <div class="form-grid-3">
              <div class="input-group">
                <label for="mt-name">اسم قطعة / صنف العدة *</label>
                <input id="mt-name" class="form-control" placeholder="مثال: دريل كهربائي / سلم / مفكات" value="${esc(maintToolDraft.name)}" required />
              </div>
              <div class="input-group">
                <label for="mt-code">الرمز / الرقم (اختياري)</label>
                <input id="mt-code" class="form-control tabular" placeholder="مثال: T-01" value="${esc(maintToolDraft.code)}" />
              </div>
              <div class="input-group">
                <label for="mt-status">الحالة الحالية *</label>
                <select id="mt-status" class="form-control">
                  ${TOOL_STATUSES.map((s) => `<option value="${esc(s.key)}" ${maintToolDraft.status === s.key ? 'selected' : ''}>${esc(s.label)}</option>`).join('')}
                </select>
              </div>
              <div class="input-group form-full">
                <label for="mt-photo">صورة الصنف (إجبارية) *</label>
                <input id="mt-photo" type="file" accept="image/*" capture="environment" class="form-control" />
                <div id="mt-preview-host" style="margin-top:6px">
                  ${maintToolDraft.photo ? `<div class="dmg-preview-box"><img src="${esc(maintToolDraft.photo)}" alt="معاينة العدة" /><div style="flex:1"><strong style="font-size:12.5px;color:#047857">تم إرفاق صورة العدة ✓</strong></div><button type="button" class="btn btn-danger-outline btn-xs" id="mt-rm-photo">حذف</button></div>` : `<div class="muted" style="font-size:12px">التقط صورة واضحة لقطعة العدة لتمييزها عند التسليم والاستلام.</div>`}
                </div>
              </div>
              <div class="input-group">
                <button type="submit" class="btn btn-primary" style="height:44px">+ حفظ الصنف</button>
              </div>
            </div>
          </form>
        </div>
      </div>

      <div class="adm-kpi-grid">
        <div class="adm-kpi-card info" style="cursor:default"><small>إجمالي أصناف العدة</small><strong class="tabular">${fmtNum(tools.length)}</strong><span>مسجلة بالصور</span></div>
        <div class="adm-kpi-card good" style="cursor:default"><small>متوفرة بالمخزن</small><strong class="tabular">${fmtNum(availCnt)}</strong><span>جاهزة للتسليم</span></div>
        <div class="adm-kpi-card ${outCnt ? 'warn' : ''}" style="cursor:default"><small>خارجية / عهدة حالياً</small><strong class="tabular">${fmtNum(outCnt)}</strong><span>عند موظفين أو محلات</span></div>
        <div class="adm-kpi-card ${repairCnt ? 'warn' : ''}" style="cursor:default"><small>تحتاج صيانة / تالفة</small><strong class="tabular">${fmtNum(repairCnt)}</strong><span>متابعة الحالة</span></div>
      </div>

      <div class="panel">
        <div class="panel-header">
          <h3 class="panel-title">قائمة العُدد وحالتها الحالية</h3>
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
            <div class="inv-view-toggle">
              <button type="button" class="${maintState.filter === 'all' ? 'active' : ''}" data-mt-flt="all">الكل</button>
              <button type="button" class="${maintState.filter === 'available' ? 'active' : ''}" data-mt-flt="available">متوفرة</button>
              <button type="button" class="${maintState.filter === 'out' ? 'active' : ''}" data-mt-flt="out">عهدة الآن</button>
            </div>
          </div>
        </div>
        <div class="panel-body">
          <input id="mt-search" class="form-control" style="margin-bottom:12px" placeholder="بحث باسم العدة أو الرمز أو اسم المستلم..." value="${esc(maintState.q)}" />
          <div id="mt-grid-host"></div>
        </div>
      </div>
    `;

    const drawGrid = () => {
      const host = body.querySelector('#mt-grid-host');
      const q = (maintState.q || '').trim().toLowerCase();
      const rows = tools.filter((t) => {
        if (maintState.filter === 'available' && t.custodyState === 'out') return false;
        if (maintState.filter === 'out' && t.custodyState !== 'out') return false;
        if (q) {
          const hay = `${t.name || ''} ${t.code || ''} ${t.currentHolder || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
      const gallery = rows.map((t) => ({ src: t.photo, cap: `${t.name}${t.code ? ` (${t.code})` : ''} — ${getToolStatusMeta(t.status).label}` })).filter((g) => g.src);
      host.innerHTML = !rows.length
        ? `<div class="empty-state">لا توجد أصناف عدة مطابقة حالياً.</div>`
        : `<div class="tool-grid">
            ${rows.map((t) => {
              const sm = getToolStatusMeta(t.status);
              const isOut = t.custodyState === 'out';
              return `
                <div class="tool-card ${isOut ? 'is-out' : ''}">
                  <div class="dmg-photo-wrap" data-mt-zoom="${esc(t.id)}">
                    ${t.photo ? `<img src="${esc(t.photo)}" alt="${esc(t.name)}" loading="lazy" />` : ''}
                    <span class="dmg-qty-pill" style="background:${isOut ? 'rgba(217,119,6,0.95)' : 'rgba(5,150,105,0.92)'}">${isOut ? 'عهدة خارجية' : 'متوفرة ✓'}</span>
                  </div>
                  <div class="dmg-body">
                    <div class="dmg-meta">
                      <strong style="font-size:15px">${esc(t.name)}</strong>
                      ${t.code ? `<span class="badge badge-neutral tabular">${esc(t.code)}</span>` : ''}
                    </div>
                    <div><span class="badge ${sm.cls}">${esc(sm.label)}</span></div>
                    <div class="tool-custody-bar ${isOut ? 'out' : ''}">
                      ${isOut
                        ? `عند ${t.currentHolderType === 'shop' ? 'محل' : 'الموظف'}: <strong>${esc(t.currentHolder || '—')}</strong><div style="font-size:11px;margin-top:2px">تاريخ التسليم: ${esc(t.outDate || '—')}</div>`
                        : 'موجودة داخل المخزن وجاهزة للاستخدام ✓'}
                    </div>
                    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:auto;padding-top:6px">
                      ${isOut
                        ? `<button type="button" class="btn btn-success btn-sm" style="flex:1" data-mt-return="${esc(t.id)}">📥 اعتماد إرجاع العهدة</button>`
                        : `<button type="button" class="btn btn-primary btn-sm" style="flex:1" data-mt-out="${esc(t.id)}">📤 تسليم عهدة</button>`}
                      <button type="button" class="btn btn-outline btn-xs" data-mt-edit="${esc(t.id)}">✎</button>
                      <button type="button" class="btn btn-danger-outline btn-xs" data-mt-del="${esc(t.id)}">🗑</button>
                    </div>
                  </div>
                </div>`;
            }).join('')}
          </div>`;

      host.querySelectorAll('[data-mt-zoom]').forEach((el) => {
        el.onclick = () => {
          const rec = rows.find((x) => x.id === el.dataset.mtZoom);
          if (!rec || !rec.photo) return;
          const idx = gallery.findIndex((g) => g.src === rec.photo);
          zoom(rec.photo, `${rec.name} — ${getToolStatusMeta(rec.status).label}`, gallery, Math.max(0, idx));
        };
      });
      host.querySelectorAll('[data-mt-out]').forEach((b) => { b.onclick = () => openMaintCheckoutModal(b.dataset.mtOut, rerender); });
      host.querySelectorAll('[data-mt-return]').forEach((b) => { b.onclick = () => openMaintReturnModal(b.dataset.mtReturn, rerender); });
      host.querySelectorAll('[data-mt-edit]').forEach((b) => { b.onclick = () => openMaintToolEditModal(b.dataset.mtEdit, rerender); });
      host.querySelectorAll('[data-mt-del]').forEach((b) => {
        b.onclick = async () => {
          const id = b.dataset.mtDel;
          const rec = state.maintenanceTools.find((x) => x.id === id);
          if (!rec || !confirm(`هل تريد حذف صنف العدة «${rec.name}»؟`)) return;
          if (!state.deletedMaintToolIds.includes(id)) state.deletedMaintToolIds.push(id);
          state.maintenanceTools = state.maintenanceTools.filter((x) => x.id !== id);
          queueOp(`حذف صنف عدة صيانة: ${rec.name}`);
          await persistState();
          toast('تم حذف الصنف', 'warning');
          rerender();
        };
      });
    };

    drawGrid();
    body.querySelector('#mt-name').oninput = (e) => { maintToolDraft.name = e.target.value; };
    body.querySelector('#mt-code').oninput = (e) => { maintToolDraft.code = e.target.value; };
    body.querySelector('#mt-status').onchange = (e) => { maintToolDraft.status = e.target.value; };
    body.querySelector('#mt-search').oninput = (e) => { maintState.q = e.target.value; drawGrid(); };
    body.querySelectorAll('[data-mt-flt]').forEach((b) => {
      b.onclick = () => { maintState.filter = b.dataset.mtFlt; rerender(); };
    });

    const bindRm = () => {
      const rm = body.querySelector('#mt-rm-photo');
      if (rm) rm.onclick = () => {
        maintToolDraft.photo = '';
        body.querySelector('#mt-photo').value = '';
        body.querySelector('#mt-preview-host').innerHTML = `<div class="muted" style="font-size:12px">التقط صورة واضحة لقطعة العدة لتمييزها عند التسليم والاستلام.</div>`;
      };
    };
    bindRm();

    body.querySelector('#mt-photo').onchange = async (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      try {
        maintToolDraft.photo = await compressImg(f, 700, 0.72);
        body.querySelector('#mt-preview-host').innerHTML = `<div class="dmg-preview-box"><img src="${esc(maintToolDraft.photo)}" alt="معاينة العدة" /><div style="flex:1"><strong style="font-size:12.5px;color:#047857">تم إرفاق صورة العدة ✓</strong></div><button type="button" class="btn btn-danger-outline btn-xs" id="mt-rm-photo">حذف</button></div>`;
        bindRm();
      } catch { toast('تعذر قراءة الصورة', 'danger'); }
    };

    body.querySelector('#mt-add-form').onsubmit = async (e) => {
      e.preventDefault();
      const name = (maintToolDraft.name || '').trim();
      if (!name) { toast('أدخل اسم قطعة العدة', 'warning'); return body.querySelector('#mt-name').focus(); }
      if (!maintToolDraft.photo) { toast('صورة الصنف إجبارية قبل الحفظ', 'warning'); return body.querySelector('#mt-photo').focus(); }
      const now = new Date().toISOString();
      state.maintenanceTools.unshift({
        id: uid('tl'),
        name,
        code: (maintToolDraft.code || '').trim(),
        status: maintToolDraft.status || 'excellent',
        photo: maintToolDraft.photo,
        custodyState: 'available',
        activeLogId: '',
        currentHolder: '',
        currentHolderType: '',
        outDate: '',
        createdAt: now,
        updatedAt: now,
      });
      maintToolDraft.name = '';
      maintToolDraft.code = '';
      maintToolDraft.status = 'excellent';
      maintToolDraft.photo = '';
      queueOp(`إضافة صنف عدة صيانة: ${name}`);
      await persistState();
      toast(`تمت إضافة «${name}» إلى عدة الصيانة ✓`, 'success');
      rerender();
    };
  }

  function renderMaintLogsTab(body, rerender) {
    const logs = (state.maintenanceLogs || []).slice()
      .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
    body.innerHTML = `
      <div class="panel">
        <div class="panel-header">
          <h3 class="panel-title">سجل تسليم وإرجاع عهدة الصيانة</h3>
          <button type="button" class="btn btn-outline btn-sm" id="ml-print-btn">🖨 طباعة / PDF سجل العهد</button>
        </div>
        <div class="panel-body">
          <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-bottom:12px">
            <div class="inv-view-toggle">
              <button type="button" class="${maintState.logFilter === 'all' ? 'active' : ''}" data-ml-flt="all">الكل</button>
              <button type="button" class="${maintState.logFilter === 'open' ? 'active' : ''}" data-ml-flt="open">عهد مفتوحة</button>
              <button type="button" class="${maintState.logFilter === 'returned' ? 'active' : ''}" data-ml-flt="returned">تم إرجاعها</button>
            </div>
            <input id="ml-search" class="form-control" style="flex:1;min-width:170px;height:36px" placeholder="بحث باسم العدة أو المستلم أو المحل..." value="${esc(maintState.logQ)}" />
          </div>
          <div id="ml-table-host"></div>
        </div>
      </div>
    `;

    const getFiltered = () => {
      const q = (maintState.logQ || '').trim().toLowerCase();
      return logs.filter((l) => {
        if (maintState.logFilter === 'open' && l.status !== 'open') return false;
        if (maintState.logFilter === 'returned' && l.status !== 'returned') return false;
        if (q) {
          const hay = `${l.toolName || ''} ${l.toolCode || ''} ${l.borrowerName || ''} ${l.noteOut || ''} ${l.noteIn || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
    };

    const drawTable = () => {
      const host = body.querySelector('#ml-table-host');
      const rows = getFiltered();
      host.innerHTML = !rows.length
        ? `<div class="empty-state">لا توجد حركات عهدة مطابقة حالياً.</div>`
        : `<div class="table-wrap"><table>
            <thead><tr><th>العدة</th><th>المستلم</th><th>تسليم</th><th>حالة التسليم</th><th>إرجاع</th><th>حالة الإرجاع</th><th>الحالة</th><th>إجراء</th></tr></thead>
            <tbody>
              ${rows.map((l) => `<tr>
                <td><strong>${esc(l.toolName)}</strong>${l.toolCode ? `<div class="muted tabular" style="font-size:11px">${esc(l.toolCode)}</div>` : ''}</td>
                <td><strong>${esc(l.borrowerName)}</strong><div class="muted" style="font-size:11px">${l.borrowerType === 'shop' ? 'محل / خارجي' : 'موظف'}</div></td>
                <td class="tabular">${esc(l.outDate || '—')}<div class="muted" style="font-size:10.5px">${esc(l.issuedByName || '')}</div></td>
                <td><span class="badge ${getToolStatusMeta(l.condOut).cls}">${esc(getToolStatusMeta(l.condOut).label)}</span></td>
                <td class="tabular">${esc(l.returnDate || '—')}${l.returnedByName ? `<div class="muted" style="font-size:10.5px">اعتماد: ${esc(l.returnedByName)}</div>` : ''}</td>
                <td>${l.condIn ? `<span class="badge ${getToolStatusMeta(l.condIn).cls}">${esc(getToolStatusMeta(l.condIn).label)}</span>` : '—'}</td>
                <td><span class="badge ${l.status === 'returned' ? 'badge-success' : 'badge-warning'}">${l.status === 'returned' ? 'تم الإرجاع ✓' : 'عهدة مفتوحة'}</span></td>
                <td>${l.status === 'open' ? `<button type="button" class="btn btn-success btn-xs" data-ml-ret="${esc(l.toolId)}">اعتماد إرجاع</button>` : '—'}</td>
              </tr>`).join('')}
            </tbody>
          </table></div>`;
      host.querySelectorAll('[data-ml-ret]').forEach((b) => {
        b.onclick = () => openMaintReturnModal(b.dataset.mlRet, rerender);
      });
    };

    drawTable();
    body.querySelectorAll('[data-ml-flt]').forEach((b) => {
      b.onclick = () => { maintState.logFilter = b.dataset.mlFlt; rerender(); };
    });
    body.querySelector('#ml-search').oninput = (e) => { maintState.logQ = e.target.value; drawTable(); };
    body.querySelector('#ml-print-btn').onclick = () => {
      const rows = getFiltered();
      if (!rows.length) return toast('لا توجد سجلات للطباعة', 'warning');
      printHTML(`
        ${pdfHead('سجل عهد وإرجاع عدة الصيانة')}
        <table class="pdf-tbl">
          <thead><tr><th>#</th><th>العدة</th><th>المستلم</th><th>النوع</th><th>تاريخ التسليم</th><th>حالة التسليم</th><th>تاريخ الإرجاع</th><th>حالة الإرجاع</th><th>معتمد الإرجاع</th><th>الحالة</th></tr></thead>
          <tbody>${rows.map((l, i) => `<tr><td>${i + 1}</td><td><strong>${esc(l.toolName)}</strong></td><td>${esc(l.borrowerName)}</td><td>${l.borrowerType === 'shop' ? 'محل' : 'موظف'}</td><td>${esc(l.outDate || '')}</td><td>${esc(getToolStatusMeta(l.condOut).label)}</td><td>${esc(l.returnDate || '—')}</td><td>${l.condIn ? esc(getToolStatusMeta(l.condIn).label) : '—'}</td><td>${esc(l.returnedByName || '—')}</td><td>${l.status === 'returned' ? 'تم الإرجاع' : 'عهدة مفتوحة'}</td></tr>`).join('')}</tbody>
        </table>`, `سجل عدة الصيانة - ${todayISO()}`);
    };
  }

  /* ---------- v69: سجل المخالفات · الترقيات والحوافز والتدريب · التقرير الشهري الموحد ---------- */
  const violState = { month: '', sev: 'all', q: '' };
  const rewState = { month: '', type: 'all', q: '' };
  const monthlyRepState = { month: '' };

  const VIOL_TYPES = ['تنبيه شفهي', 'لفت نظر كتابي', 'مخالفة انضباط', 'تأخير / غياب', 'تقصير في العمل', 'ملاحظة عامة'];
  const VIOL_SEV_META = {
    low: { label: 'بسيط', cls: 'badge-info' },
    medium: { label: 'متوسط', cls: 'badge-warning' },
    high: { label: 'جسيم', cls: 'badge-red' },
  };
  const REW_TYPES = [
    { key: 'bonus', label: 'مكافأة / حافز مالي', cls: 'badge-success' },
    { key: 'promo', label: 'ترقية وظيفية', cls: 'badge-info' },
    { key: 'apprec', label: 'شهادة تقدير', cls: 'badge-warning' },
    { key: 'training', label: 'دورة تدريبية', cls: 'badge-neutral' },
  ];

  function buildStaffNameDatalistOptions() {
    const seen = new Set();
    const names = [];
    for (const e of (state.evalEmployees || [])) {
      const n = String(e.name || '').trim();
      if (n && !seen.has(n)) { seen.add(n); names.push(n); }
    }
    for (const u of (state.users || [])) {
      const n = String(u.name || '').trim();
      if (n && !seen.has(n)) { seen.add(n); names.push(n); }
    }
    return names.sort((a, b) => a.localeCompare(b, 'ar')).map((n) => `<option value="${esc(n)}"></option>`).join('');
  }

  function renderViolationsScreen(mc) {
    if (!hasPerm('violations_log')) {
      mc.innerHTML = `<div class="empty-state">ليس لديك صلاحية الوصول إلى «3- سجل المخالفات والتنبيهات».</div>`;
      return;
    }
    if (!Array.isArray(state.violations)) state.violations = [];
    const curMonth = todayISO().slice(0, 7);
    if (!violState.month) violState.month = curMonth;
    const allGroups = getGroups();
    const nameOpts = buildStaffNameDatalistOptions();

    let list = [...state.violations].sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')) || String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
    if (violState.month && violState.month !== 'all') list = list.filter((x) => String(x.date || '').slice(0, 7) === violState.month);
    if (violState.sev !== 'all') list = list.filter((x) => (x.severity || 'low') === violState.sev);
    const q = (violState.q || '').trim().toLowerCase();
    if (q) list = list.filter((x) => String(x.employeeName || '').toLowerCase().includes(q) || String(x.reason || '').toLowerCase().includes(q) || String(x.type || '').toLowerCase().includes(q));

    const cntLow = list.filter((x) => (x.severity || 'low') === 'low').length;
    const cntMed = list.filter((x) => x.severity === 'medium').length;
    const cntHigh = list.filter((x) => x.severity === 'high').length;

    mc.innerHTML = `
      <div class="panel" style="margin-bottom:14px">
        <div class="panel-header">
          <div>
            <h3 class="panel-title">⚠ سجل المخالفات والتنبيهات والملاحظات</h3>
            <div class="muted" style="font-size:12px">تسجيل المخالفات والتنبيهات وربطها بالموظف والقسم مع طباعة PDF</div>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button type="button" class="btn btn-outline btn-sm" id="vl-print-btn">🖨 طباعة / PDF</button>
            <button type="button" class="btn btn-outline btn-sm" id="vl-home-btn">← الرئيسية</button>
          </div>
        </div>
        <div class="panel-body">
          <form id="vl-form" class="form-grid-2">
            <div class="input-group">
              <label for="vl-emp">اسم الموظف *</label>
              <input id="vl-emp" class="form-control" list="vl-emp-list" placeholder="اختر أو اكتب اسم الموظف" required />
              <datalist id="vl-emp-list">${nameOpts}</datalist>
            </div>
            <div class="input-group">
              <label for="vl-grp">القسم / المجموعة</label>
              <select id="vl-grp" class="form-control">
                <option value="">— غير محدد —</option>
                ${allGroups.map((g) => `<option value="${esc(g.id)}">${esc(g.no)} - ${esc(g.name)}</option>`).join('')}
              </select>
            </div>
            <div class="input-group">
              <label for="vl-type">نوع السجل *</label>
              <select id="vl-type" class="form-control">
                ${VIOL_TYPES.map((t) => `<option value="${esc(t)}">${esc(t)}</option>`).join('')}
              </select>
            </div>
            <div class="input-group">
              <label for="vl-sev">الدرجة</label>
              <select id="vl-sev" class="form-control">
                <option value="low">بسيط (تنبيه)</option>
                <option value="medium">متوسط (لفت نظر)</option>
                <option value="high">جسيم (مخالفة شديدة)</option>
              </select>
            </div>
            <div class="input-group">
              <label for="vl-date">التاريخ *</label>
              <input id="vl-date" type="date" class="form-control tabular" value="${esc(todayISO())}" required />
            </div>
            <div class="input-group">
              <label for="vl-action">الإجراء المتخذ (اختياري)</label>
              <input id="vl-action" class="form-control" placeholder="مثال: تعهد شفهي / خصم / متابعة" />
            </div>
            <div class="input-group form-full">
              <label for="vl-reason">السبب والتفاصيل *</label>
              <textarea id="vl-reason" class="form-control" rows="2" placeholder="اكتب سبب المخالفة أو الملاحظة بوضوح..." required></textarea>
            </div>
            <div class="form-full">
              <button type="submit" class="btn btn-primary" style="width:100%">+ حفظ المخالفة / التنبيه</button>
            </div>
          </form>
        </div>
      </div>

      <div class="adm-kpi-grid" style="margin-bottom:14px">
        <div class="adm-kpi-card info" style="cursor:default"><small>إجمالي السجلات</small><strong class="tabular">${fmtNum(list.length)}</strong><span>الفترة المحددة</span></div>
        <div class="adm-kpi-card good" style="cursor:default"><small>بسيطة / تنبيهات</small><strong class="tabular">${fmtNum(cntLow)}</strong><span>متابعة أولية</span></div>
        <div class="adm-kpi-card warn" style="cursor:default"><small>متوسطة</small><strong class="tabular">${fmtNum(cntMed)}</strong><span>لفت نظر</span></div>
        <div class="adm-kpi-card ${cntHigh > 0 ? 'warn' : ''}" style="cursor:default"><small>جسيمة</small><strong class="tabular" style="${cntHigh > 0 ? 'color:#b91c1c' : ''}">${fmtNum(cntHigh)}</strong><span>إجراء إداري</span></div>
      </div>

      <div class="panel">
        <div class="panel-header" style="flex-wrap:wrap;gap:8px">
          <h3 class="panel-title">السجل (${fmtNum(list.length)})</h3>
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
            <input type="month" id="vl-f-month" class="form-control tabular" style="width:auto;height:36px" value="${esc(violState.month === 'all' ? '' : violState.month)}" />
            <button type="button" class="btn btn-outline btn-xs" id="vl-all-months">${violState.month === 'all' ? 'الشهر الحالي' : 'كل الأشهر'}</button>
            <select id="vl-f-sev" class="form-control" style="width:auto;height:36px">
              <option value="all" ${violState.sev === 'all' ? 'selected' : ''}>كل الدرجات</option>
              <option value="low" ${violState.sev === 'low' ? 'selected' : ''}>بسيط</option>
              <option value="medium" ${violState.sev === 'medium' ? 'selected' : ''}>متوسط</option>
              <option value="high" ${violState.sev === 'high' ? 'selected' : ''}>جسيم</option>
            </select>
            <input type="search" id="vl-f-q" class="form-control" style="width:170px;height:36px" placeholder="بحث..." value="${esc(violState.q)}" />
          </div>
        </div>
        ${!list.length ? `<div class="empty-state">لا توجد مخالفات أو تنبيهات مسجلة في هذه الفترة.</div>` : `
          <div class="table-wrap">
            <table>
              <thead><tr><th>التاريخ</th><th>الموظف / القسم</th><th>النوع</th><th>الدرجة</th><th>السبب / الإجراء</th><th>المسجّل</th><th>إجراء</th></tr></thead>
              <tbody>
                ${list.map((v) => {
                  const sm = VIOL_SEV_META[v.severity] || VIOL_SEV_META.low;
                  const canDel = canDeleteRecords() || v.recordedById === currentUser?.id;
                  return `<tr>
                    <td class="tabular">${esc(v.date || '')}</td>
                    <td><strong>${esc(v.employeeName || '—')}</strong>${v.groupName ? `<div class="muted" style="font-size:11px">${esc(v.groupName)}</div>` : ''}</td>
                    <td>${esc(v.type || '')}</td>
                    <td><span class="badge ${sm.cls}">${esc(sm.label)}</span></td>
                    <td>${esc(v.reason || '')}${v.actionTaken ? `<div class="muted" style="font-size:11.5px"><strong>الإجراء:</strong> ${esc(v.actionTaken)}</div>` : ''}</td>
                    <td class="muted" style="font-size:11.5px">${esc(v.recordedByName || '')}</td>
                    <td>${canDel ? `<button type="button" class="btn btn-danger-outline btn-xs" data-vl-del="${esc(v.id)}">حذف</button>` : '—'}</td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>`}
      </div>
    `;

    mc.querySelector('#vl-home-btn').onclick = () => go('home');
    mc.querySelector('#vl-f-month').onchange = (e) => { violState.month = e.target.value || 'all'; renderViolationsScreen(mc); };
    mc.querySelector('#vl-all-months').onclick = () => { violState.month = violState.month === 'all' ? curMonth : 'all'; renderViolationsScreen(mc); };
    mc.querySelector('#vl-f-sev').onchange = (e) => { violState.sev = e.target.value; renderViolationsScreen(mc); };
    mc.querySelector('#vl-f-q').oninput = (e) => { violState.q = e.target.value; clearTimeout(mc._vlT); mc._vlT = setTimeout(() => renderViolationsScreen(mc), 220); };

    mc.querySelector('#vl-form').onsubmit = async (e) => {
      e.preventDefault();
      const employeeName = (mc.querySelector('#vl-emp').value || '').trim();
      const reason = (mc.querySelector('#vl-reason').value || '').trim();
      if (!employeeName || !reason) { toast('أدخل اسم الموظف والسبب', 'warning'); return; }
      const groupId = mc.querySelector('#vl-grp').value || '';
      const grp = groupId ? getGroupById(groupId) : null;
      const date = mc.querySelector('#vl-date').value || todayISO();
      const now = new Date().toISOString();
      state.violations.unshift({
        id: uid('vl'),
        date,
        employeeName,
        groupId,
        groupName: grp ? `${grp.no} - ${grp.name}` : '',
        type: mc.querySelector('#vl-type').value || VIOL_TYPES[0],
        severity: mc.querySelector('#vl-sev').value || 'low',
        reason,
        actionTaken: (mc.querySelector('#vl-action').value || '').trim(),
        recordedById: currentUser?.id || '',
        recordedByName: currentUser?.name || '',
        createdAt: now,
        updatedAt: now,
      });
      queueOp(`مخالفة/تنبيه: ${employeeName}`);
      await persistState();
      violState.month = date.slice(0, 7);
      toast('تم حفظ السجل بنجاح ✓', 'success');
      renderViolationsScreen(mc);
    };

    mc.querySelectorAll('[data-vl-del]').forEach((b) => {
      b.onclick = async () => {
        const id = b.dataset.vlDel;
        if (!confirm('هل تريد حذف هذا السجل نهائياً؟')) return;
        state.violations = (state.violations || []).filter((x) => x.id !== id);
        if (!Array.isArray(state.deletedViolationIds)) state.deletedViolationIds = [];
        if (!state.deletedViolationIds.includes(id)) state.deletedViolationIds.push(id);
        queueOp('حذف مخالفة/تنبيه');
        await persistState();
        toast('تم حذف السجل', 'info');
        renderViolationsScreen(mc);
      };
    });

    mc.querySelector('#vl-print-btn').onclick = () => {
      const sheet = document.getElementById('print-sheet');
      sheet.innerHTML = `
        <div class="print-doc-header">
          <div class="print-brand"><img src="assets/logo.png" class="print-logo" /><div><h2>مركز فرصة للتخفيضات</h2><div>سجل المخالفات والتنبيهات — ${esc(violState.month === 'all' ? 'الكل' : violState.month)}</div></div></div>
          <div class="print-meta"><div>الإجمالي: <strong>${fmtNum(list.length)}</strong></div><div>جسيمة: <strong>${fmtNum(cntHigh)}</strong></div></div>
        </div>
        <table class="print-table"><thead><tr><th>التاريخ</th><th>الموظف</th><th>القسم</th><th>النوع</th><th>الدرجة</th><th>السبب والإجراء</th><th>المسجّل</th></tr></thead>
        <tbody>${list.map((v) => `<tr><td>${esc(v.date || '')}</td><td>${esc(v.employeeName || '')}</td><td>${esc(v.groupName || '—')}</td><td>${esc(v.type || '')}</td><td>${esc((VIOL_SEV_META[v.severity] || VIOL_SEV_META.low).label)}</td><td>${esc(v.reason || '')}${v.actionTaken ? `<br><small>الإجراء: ${esc(v.actionTaken)}</small>` : ''}</td><td>${esc(v.recordedByName || '')}</td></tr>`).join('')}</tbody></table>`;
      document.title = `سجل_المخالفات_${violState.month}`;
      setTimeout(() => window.print(), 120);
    };
  }

  function renderStaffRewardsScreen(mc) {
    if (!hasPerm('staff_rewards')) {
      mc.innerHTML = `<div class="empty-state">ليس لديك صلاحية الوصول إلى «8- الترقيات والحوافز والتدريب».</div>`;
      return;
    }
    if (!Array.isArray(state.staffRewards)) state.staffRewards = [];
    const curMonth = todayISO().slice(0, 7);
    if (!rewState.month) rewState.month = curMonth;
    const allGroups = getGroups();
    const nameOpts = buildStaffNameDatalistOptions();

    let list = [...state.staffRewards].sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')) || String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
    if (rewState.month && rewState.month !== 'all') list = list.filter((x) => String(x.date || '').slice(0, 7) === rewState.month);
    if (rewState.type !== 'all') list = list.filter((x) => x.rewardType === rewState.type);
    const q = (rewState.q || '').trim().toLowerCase();
    if (q) list = list.filter((x) => String(x.employeeName || '').toLowerCase().includes(q) || String(x.title || '').toLowerCase().includes(q) || String(x.note || '').toLowerCase().includes(q));

    const cntBonus = list.filter((x) => x.rewardType === 'bonus').length;
    const cntPromo = list.filter((x) => x.rewardType === 'promo').length;
    const cntApprec = list.filter((x) => x.rewardType === 'apprec').length;
    const cntTrain = list.filter((x) => x.rewardType === 'training').length;

    mc.innerHTML = `
      <div class="panel" style="margin-bottom:14px">
        <div class="panel-header">
          <div>
            <h3 class="panel-title">🏅 الترقيات والحوافز والتدريب</h3>
            <div class="muted" style="font-size:12px">توثيق المكافآت والحوافز والترقيات وشهادات التقدير والدورات التدريبية</div>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button type="button" class="btn btn-outline btn-sm" id="rw-print-btn">🖨 طباعة / PDF</button>
            <button type="button" class="btn btn-outline btn-sm" id="rw-home-btn">← الرئيسية</button>
          </div>
        </div>
        <div class="panel-body">
          <form id="rw-form" class="form-grid-2">
            <div class="input-group">
              <label for="rw-emp">اسم الموظف *</label>
              <input id="rw-emp" class="form-control" list="rw-emp-list" placeholder="اختر أو اكتب اسم الموظف" required />
              <datalist id="rw-emp-list">${nameOpts}</datalist>
            </div>
            <div class="input-group">
              <label for="rw-grp">القسم / المجموعة</label>
              <select id="rw-grp" class="form-control">
                <option value="">— غير محدد —</option>
                ${allGroups.map((g) => `<option value="${esc(g.id)}">${esc(g.no)} - ${esc(g.name)}</option>`).join('')}
              </select>
            </div>
            <div class="input-group">
              <label for="rw-type">النوع *</label>
              <select id="rw-type" class="form-control">
                ${REW_TYPES.map((t) => `<option value="${esc(t.key)}">${esc(t.label)}</option>`).join('')}
              </select>
            </div>
            <div class="input-group">
              <label for="rw-date">التاريخ *</label>
              <input id="rw-date" type="date" class="form-control tabular" value="${esc(todayISO())}" required />
            </div>
            <div class="input-group form-full">
              <label for="rw-title">التفصيل / القيمة / المسمى الجديد / اسم الدورة *</label>
              <input id="rw-title" class="form-control" placeholder="مثال: حافز تميّز 20,000 / ترقية لمشرف قسم / دورة خدمة عملاء" required />
            </div>
            <div class="input-group form-full">
              <label for="rw-note">ملاحظات (اختياري)</label>
              <input id="rw-note" class="form-control" placeholder="سبب التقدير أو ملاحظة إضافية..." />
            </div>
            <div class="form-full">
              <button type="submit" class="btn btn-success" style="width:100%">+ حفظ السجل</button>
            </div>
          </form>
        </div>
      </div>

      <div class="adm-kpi-grid" style="margin-bottom:14px">
        <div class="adm-kpi-card good" style="cursor:default"><small>مكافآت وحوافز</small><strong class="tabular">${fmtNum(cntBonus)}</strong><span>تحفيز مالي</span></div>
        <div class="adm-kpi-card info" style="cursor:default"><small>ترقيات وظيفية</small><strong class="tabular">${fmtNum(cntPromo)}</strong><span>تدرّج إداري</span></div>
        <div class="adm-kpi-card warn" style="cursor:default"><small>شهادات تقدير</small><strong class="tabular">${fmtNum(cntApprec)}</strong><span>تميّز أداء</span></div>
        <div class="adm-kpi-card" style="cursor:default"><small>دورات تدريبية</small><strong class="tabular">${fmtNum(cntTrain)}</strong><span>تطوير وتأهيل</span></div>
      </div>

      <div class="panel">
        <div class="panel-header" style="flex-wrap:wrap;gap:8px">
          <h3 class="panel-title">السجل (${fmtNum(list.length)})</h3>
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
            <input type="month" id="rw-f-month" class="form-control tabular" style="width:auto;height:36px" value="${esc(rewState.month === 'all' ? '' : rewState.month)}" />
            <button type="button" class="btn btn-outline btn-xs" id="rw-all-months">${rewState.month === 'all' ? 'الشهر الحالي' : 'كل الأشهر'}</button>
            <select id="rw-f-type" class="form-control" style="width:auto;height:36px">
              <option value="all" ${rewState.type === 'all' ? 'selected' : ''}>كل الأنواع</option>
              ${REW_TYPES.map((t) => `<option value="${esc(t.key)}" ${rewState.type === t.key ? 'selected' : ''}>${esc(t.label)}</option>`).join('')}
            </select>
            <input type="search" id="rw-f-q" class="form-control" style="width:170px;height:36px" placeholder="بحث..." value="${esc(rewState.q)}" />
          </div>
        </div>
        ${!list.length ? `<div class="empty-state">لا توجد سجلات ترقيات أو حوافز أو تدريب في هذه الفترة.</div>` : `
          <div class="table-wrap">
            <table>
              <thead><tr><th>التاريخ</th><th>الموظف / القسم</th><th>النوع</th><th>التفصيل / القيمة</th><th>ملاحظات</th><th>المسجّل</th><th>إجراء</th></tr></thead>
              <tbody>
                ${list.map((r) => {
                  const meta = REW_TYPES.find((t) => t.key === r.rewardType) || REW_TYPES[0];
                  const canDel = canDeleteRecords() || r.recordedById === currentUser?.id;
                  return `<tr>
                    <td class="tabular">${esc(r.date || '')}</td>
                    <td><strong>${esc(r.employeeName || '—')}</strong>${r.groupName ? `<div class="muted" style="font-size:11px">${esc(r.groupName)}</div>` : ''}</td>
                    <td><span class="badge ${meta.cls}">${esc(meta.label)}</span></td>
                    <td><strong>${esc(r.title || '')}</strong></td>
                    <td class="muted" style="font-size:12px">${esc(r.note || '—')}</td>
                    <td class="muted" style="font-size:11.5px">${esc(r.recordedByName || '')}</td>
                    <td>${canDel ? `<button type="button" class="btn btn-danger-outline btn-xs" data-rw-del="${esc(r.id)}">حذف</button>` : '—'}</td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>`}
      </div>
    `;

    mc.querySelector('#rw-home-btn').onclick = () => go('home');
    mc.querySelector('#rw-f-month').onchange = (e) => { rewState.month = e.target.value || 'all'; renderStaffRewardsScreen(mc); };
    mc.querySelector('#rw-all-months').onclick = () => { rewState.month = rewState.month === 'all' ? curMonth : 'all'; renderStaffRewardsScreen(mc); };
    mc.querySelector('#rw-f-type').onchange = (e) => { rewState.type = e.target.value; renderStaffRewardsScreen(mc); };
    mc.querySelector('#rw-f-q').oninput = (e) => { rewState.q = e.target.value; clearTimeout(mc._rwT); mc._rwT = setTimeout(() => renderStaffRewardsScreen(mc), 220); };

    mc.querySelector('#rw-form').onsubmit = async (e) => {
      e.preventDefault();
      const employeeName = (mc.querySelector('#rw-emp').value || '').trim();
      const title = (mc.querySelector('#rw-title').value || '').trim();
      if (!employeeName || !title) { toast('أدخل اسم الموظف والتفصيل', 'warning'); return; }
      const groupId = mc.querySelector('#rw-grp').value || '';
      const grp = groupId ? getGroupById(groupId) : null;
      const date = mc.querySelector('#rw-date').value || todayISO();
      const now = new Date().toISOString();
      state.staffRewards.unshift({
        id: uid('rw'),
        date,
        employeeName,
        groupId,
        groupName: grp ? `${grp.no} - ${grp.name}` : '',
        rewardType: mc.querySelector('#rw-type').value || 'bonus',
        title,
        note: (mc.querySelector('#rw-note').value || '').trim(),
        recordedById: currentUser?.id || '',
        recordedByName: currentUser?.name || '',
        createdAt: now,
        updatedAt: now,
      });
      queueOp(`حافز/ترقية/تدريب: ${employeeName}`);
      await persistState();
      rewState.month = date.slice(0, 7);
      toast('تم حفظ السجل بنجاح ✓', 'success');
      renderStaffRewardsScreen(mc);
    };

    mc.querySelectorAll('[data-rw-del]').forEach((b) => {
      b.onclick = async () => {
        const id = b.dataset.rwDel;
        if (!confirm('هل تريد حذف هذا السجل نهائياً؟')) return;
        state.staffRewards = (state.staffRewards || []).filter((x) => x.id !== id);
        if (!Array.isArray(state.deletedStaffRewardIds)) state.deletedStaffRewardIds = [];
        if (!state.deletedStaffRewardIds.includes(id)) state.deletedStaffRewardIds.push(id);
        queueOp('حذف سجل ترقية/حافز/تدريب');
        await persistState();
        toast('تم حذف السجل', 'info');
        renderStaffRewardsScreen(mc);
      };
    });

    mc.querySelector('#rw-print-btn').onclick = () => {
      const sheet = document.getElementById('print-sheet');
      sheet.innerHTML = `
        <div class="print-doc-header">
          <div class="print-brand"><img src="assets/logo.png" class="print-logo" /><div><h2>مركز فرصة للتخفيضات</h2><div>سجل الترقيات والحوافز والتدريب — ${esc(rewState.month === 'all' ? 'الكل' : rewState.month)}</div></div></div>
          <div class="print-meta"><div>الإجمالي: <strong>${fmtNum(list.length)}</strong></div></div>
        </div>
        <table class="print-table"><thead><tr><th>التاريخ</th><th>الموظف</th><th>القسم</th><th>النوع</th><th>التفصيل</th><th>ملاحظات</th></tr></thead>
        <tbody>${list.map((r) => `<tr><td>${esc(r.date || '')}</td><td>${esc(r.employeeName || '')}</td><td>${esc(r.groupName || '—')}</td><td>${esc((REW_TYPES.find((t) => t.key === r.rewardType) || REW_TYPES[0]).label)}</td><td>${esc(r.title || '')}</td><td>${esc(r.note || '—')}</td></tr>`).join('')}</tbody></table>`;
      document.title = `الترقيات_والحوافز_${rewState.month}`;
      setTimeout(() => window.print(), 120);
    };
  }

  function renderReportMonthlyUnified(el) {
    const curMonth = todayISO().slice(0, 7);
    if (!monthlyRepState.month) monthlyRepState.month = curMonth;
    const m = monthlyRepState.month;
    const inMonth = (d) => String(d || '').slice(0, 7) === m;

    const evals = (state.evaluations || []).filter((x) => inMonth(x.date));
    const evalAvg = evals.length ? Math.round(evals.reduce((s, x) => s + Number(x.totalScore || 0), 0) / evals.length) : 0;

    const tLogs = (state.dailyTaskLogs || []).filter((x) => inMonth(x.date));
    const taskAvg = tLogs.length ? Math.round(tLogs.reduce((s, x) => s + Number(x.pct || 0), 0) / tLogs.length) : 0;
    const taskIssues = tLogs.reduce((s, x) => s + (Array.isArray(x.checks) ? x.checks.filter((c) => c.status === 'partial' || c.status === 'missed').length : 0), 0);

    const dmgs = (state.damagedItems || []).filter((x) => inMonth(x.date));
    const dmgPcs = dmgs.reduce((s, x) => s + Number(x.qty || 0), 0);

    const codings = (state.dailyCodings || []).filter((x) => inMonth(x.date));
    const codePcs = codings.reduce((s, x) => s + Number(x.qty || 0), 0);
    const codeWorkers = new Set(codings.map((x) => String(x.workerName || '').trim()).filter(Boolean)).size;

    const viols = (state.violations || []).filter((x) => inMonth(x.date));
    const violHigh = viols.filter((x) => x.severity === 'high').length;

    const rews = (state.staffRewards || []).filter((x) => inMonth(x.date));
    const invs = (state.invoices || []).filter((x) => inMonth(x.date || x.createdAt));
    const invDone = invs.filter((x) => invEntryStatus(x) === 'done').length;
    const rets = (state.returns || []).filter((x) => inMonth(x.createdAt));
    const cashNeeds = (state.cashierNeeds || []).filter((x) => inMonth(x.date || x.createdAt));
    const cashDone = cashNeeds.filter((x) => x.status === 'done').length;

    // Unified per-employee table
    const empMap = new Map();
    const getRow = (name, grp = '') => {
      const key = String(name || '').trim();
      if (!key) return null;
      if (!empMap.has(key)) empMap.set(key, { name: key, group: grp || '', evalSum: 0, evalCnt: 0, taskSum: 0, taskCnt: 0, viols: 0, rews: 0 });
      const row = empMap.get(key);
      if (!row.group && grp) row.group = grp;
      return row;
    };
    for (const e of evals) { const r = getRow(e.employeeName, e.groupName); if (r) { r.evalSum += Number(e.totalScore || 0); r.evalCnt += 1; } }
    for (const t of tLogs) { const r = getRow(t.assigneeName, t.groupName || t.roleTitle); if (r) { r.taskSum += Number(t.pct || 0); r.taskCnt += 1; } }
    for (const v of viols) { const r = getRow(v.employeeName, v.groupName); if (r) r.viols += 1; }
    for (const rw of rews) { const r = getRow(rw.employeeName, rw.groupName); if (r) r.rews += 1; }
    const empRows = [...empMap.values()].sort((a, b) => (b.evalCnt ? b.evalSum / b.evalCnt : -1) - (a.evalCnt ? a.evalSum / a.evalCnt : -1) || a.name.localeCompare(b.name, 'ar'));

    el.innerHTML = `
      <div class="panel" style="margin-bottom:14px">
        <div class="panel-header" style="flex-wrap:wrap;gap:10px">
          <div>
            <h3 class="panel-title">📊 التقرير الشهري الموحد — مركز فرصة</h3>
            <div class="muted" style="font-size:12px">يجمع التقييم والمهام والتوالف وتشفير اليومية والمخالفات والحوافز والفواتير لشهر واحد</div>
          </div>
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
            <input type="month" id="mr-month" class="form-control tabular" style="width:auto;height:38px" value="${esc(m)}" />
            <button type="button" class="btn btn-primary btn-sm" id="mr-print-btn">🖨 طباعة / PDF التقرير الشهري</button>
          </div>
        </div>
      </div>

      <div class="adm-kpi-grid" style="margin-bottom:14px">
        <div class="adm-kpi-card good" style="cursor:default"><small>متوسط تقييم الأداء</small><strong class="tabular">${evals.length ? `${evalAvg}%` : '—'}</strong><span>${fmtNum(evals.length)} تقييم مسجّل</span></div>
        <div class="adm-kpi-card ${tLogs.length && taskAvg < 80 ? 'warn' : 'info'}" style="cursor:default"><small>متوسط إنجاز المهام</small><strong class="tabular">${tLogs.length ? `${taskAvg}%` : '—'}</strong><span>${fmtNum(tLogs.length)} يوم · تقصير: ${fmtNum(taskIssues)}</span></div>
        <div class="adm-kpi-card ${dmgPcs > 0 ? 'warn' : ''}" style="cursor:default"><small>التوالف الشهرية</small><strong class="tabular">${fmtNum(dmgPcs)}</strong><span>${fmtNum(dmgs.length)} حالة مصوّرة</span></div>
        <div class="adm-kpi-card good" style="cursor:default"><small>تشفير اليومية</small><strong class="tabular">${fmtNum(codePcs)}</strong><span>${fmtNum(codeWorkers)} عامل</span></div>
        <div class="adm-kpi-card ${viols.length ? 'warn' : ''}" style="cursor:default"><small>المخالفات والتنبيهات</small><strong class="tabular">${fmtNum(viols.length)}</strong><span>جسيمة: ${fmtNum(violHigh)}</span></div>
        <div class="adm-kpi-card good" style="cursor:default"><small>الترقيات والحوافز والتدريب</small><strong class="tabular">${fmtNum(rews.length)}</strong><span>سجلات تحفيز وتطوير</span></div>
        <div class="adm-kpi-card info" style="cursor:default"><small>الفواتير والمردودات</small><strong class="tabular">${fmtNum(invs.length)} / ${fmtNum(rets.length)}</strong><span>فواتير مشتغلة: ${fmtNum(invDone)}</span></div>
        <div class="adm-kpi-card" style="cursor:default"><small>احتياجات الكاشير</small><strong class="tabular">${fmtNum(cashDone)} / ${fmtNum(cashNeeds.length)}</strong><span>تم توفيرها</span></div>
      </div>

      <div class="panel">
        <div class="panel-header"><h3 class="panel-title">ملخص أداء الموظفين والمشرفين لشهر ${esc(m)} (${fmtNum(empRows.length)})</h3></div>
        ${!empRows.length ? `<div class="empty-state">لا توجد بيانات تقييم أو مهام أو مخالفات أو حوافز مسجلة في هذا الشهر.</div>` : `
          <div class="table-wrap">
            <table>
              <thead><tr><th>الاسم</th><th>القسم / الدور</th><th>متوسط التقييم</th><th>إنجاز المهام</th><th>المخالفات</th><th>الحوافز والترقيات</th></tr></thead>
              <tbody>
                ${empRows.map((r) => {
                  const ea = r.evalCnt ? Math.round(r.evalSum / r.evalCnt) : null;
                  const ta = r.taskCnt ? Math.round(r.taskSum / r.taskCnt) : null;
                  return `<tr>
                    <td><strong>${esc(r.name)}</strong></td>
                    <td>${esc(r.group || '—')}</td>
                    <td class="tabular">${ea === null ? '—' : `<span class="badge ${ea >= 85 ? 'badge-success' : (ea >= 65 ? 'badge-warning' : 'badge-red')}">${ea}% (${r.evalCnt})</span>`}</td>
                    <td class="tabular">${ta === null ? '—' : `<span class="badge ${ta >= 85 ? 'badge-success' : (ta >= 65 ? 'badge-warning' : 'badge-red')}">${ta}% (${r.taskCnt})</span>`}</td>
                    <td class="tabular">${r.viols ? `<span class="badge badge-red">${fmtNum(r.viols)}</span>` : '0'}</td>
                    <td class="tabular">${r.rews ? `<span class="badge badge-success">${fmtNum(r.rews)}</span>` : '0'}</td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>`}
      </div>
    `;

    el.querySelector('#mr-month').onchange = (e) => { monthlyRepState.month = e.target.value || curMonth; renderReportMonthlyUnified(el); };
    el.querySelector('#mr-print-btn').onclick = () => {
      const sheet = document.getElementById('print-sheet');
      sheet.innerHTML = `
        <div class="print-doc-header">
          <div class="print-brand"><img src="assets/logo.png" class="print-logo" /><div><h2>مركز فرصة للتخفيضات</h2><div>التقرير الشهري الموحد للأداء والعمليات — شهر ${esc(m)}</div></div></div>
          <div class="print-meta"><div>تاريخ الطباعة: <strong>${esc(todayISO())}</strong></div></div>
        </div>
        <table class="print-table" style="margin-bottom:14px">
          <thead><tr><th>التقييم</th><th>إنجاز المهام</th><th>التوالف</th><th>تشفير اليومية</th><th>المخالفات</th><th>الحوافز والتدريب</th><th>الفواتير / المردودات</th><th>احتياجات الكاشير</th></tr></thead>
          <tbody><tr>
            <td>${evals.length ? `${evalAvg}% (${evals.length})` : '—'}</td>
            <td>${tLogs.length ? `${taskAvg}% (${tLogs.length})` : '—'}</td>
            <td>${fmtNum(dmgPcs)} قطعة (${dmgs.length})</td>
            <td>${fmtNum(codePcs)} قطعة (${codeWorkers} عامل)</td>
            <td>${fmtNum(viols.length)} (جسيم: ${violHigh})</td>
            <td>${fmtNum(rews.length)}</td>
            <td>${fmtNum(invs.length)} / ${fmtNum(rets.length)}</td>
            <td>${fmtNum(cashDone)} / ${fmtNum(cashNeeds.length)}</td>
          </tr></tbody>
        </table>
        <h3 style="margin:10px 0 6px;font-size:14px">ملخص الموظفين والمشرفين</h3>
        <table class="print-table">
          <thead><tr><th>الاسم</th><th>القسم</th><th>التقييم</th><th>المهام</th><th>المخالفات</th><th>الحوافز والترقيات</th></tr></thead>
          <tbody>${empRows.map((r) => `<tr><td>${esc(r.name)}</td><td>${esc(r.group || '—')}</td><td>${r.evalCnt ? `${Math.round(r.evalSum / r.evalCnt)}% (${r.evalCnt})` : '—'}</td><td>${r.taskCnt ? `${Math.round(r.taskSum / r.taskCnt)}% (${r.taskCnt})` : '—'}</td><td>${fmtNum(r.viols)}</td><td>${fmtNum(r.rews)}</td></tr>`).join('')}</tbody>
        </table>`;
      document.title = `التقرير_الشهري_الموحد_${m}`;
      setTimeout(() => window.print(), 120);
    };
  }

  /* ---------- v70: نزول البضاعة للصالة (تسليم من المخزن عبر الدرج واستلام في الصالة) ---------- */
  const floorTransferState = { tab: 'receive', statusFilter: 'pending', date: '', q: '' };
  const floorTransferDraft = { carrierName: '', itemName: '', qtySent: '1', groupId: '', note: '', photo: '' };

  function buildCarrierDatalistOptions() {
    const seen = new Set();
    const names = [];
    const add = (raw) => {
      const n = String(raw || '').trim();
      if (n && !seen.has(n)) { seen.add(n); names.push(n); }
    };
    (state.floorTransfers || []).slice(0, 40).forEach((x) => add(x.carrierName));
    (state.evalEmployees || []).forEach((e) => add(e.name));
    (state.users || []).forEach((u) => add(u.name));
    return names.sort((a, b) => a.localeCompare(b, 'ar')).map((n) => `<option value="${esc(n)}"></option>`).join('');
  }

  function isTransferLate(rec) {
    if (!rec || (rec.status || 'pending') !== 'pending' || !rec.sentAt) return false;
    return (Date.now() - new Date(rec.sentAt).getTime()) > 15 * 60 * 1000;
  }

  function openFloorDiffModal(rec, onDone) {
    const root = document.getElementById('modal-root');
    root.innerHTML = `<div class="modal-backdrop"><div class="modal">
      <div class="modal-header">
        <h3>⚠ تسجيل استلام بفرق / نقص</h3>
        <button type="button" class="btn btn-outline btn-xs" id="ftd-x">✕</button>
      </div>
      <div class="modal-body">
        <div class="notice-box" style="margin-bottom:12px">
          <div><strong>الموظف الناقل:</strong> ${esc(rec.carrierName || '—')}</div>
          <div><strong>الصنف:</strong> ${esc(rec.itemName || 'صنف مصوّر')}</div>
          <div><strong>الكمية المرسلة من المخزن:</strong> <span class="badge badge-orange tabular">${fmtNum(rec.qtySent)}</span></div>
        </div>
        <div class="input-group">
          <label for="ftd-qty">الكمية المستلمة فعلياً في الصالة *</label>
          <input id="ftd-qty" type="number" min="0" step="1" class="form-control tabular" value="${esc(String(Math.max(0, Number(rec.qtySent || 0) - 1)))}" />
        </div>
        <div class="input-group" style="margin-top:10px">
          <label for="ftd-note">سبب الفرق / الملاحظة *</label>
          <textarea id="ftd-note" class="form-control" rows="2" placeholder="مثال: وصلت قطعتان ناقصتان / سقطت قطعة على الدرج / تم تسليم جزء فقط..."></textarea>
        </div>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-outline" id="ftd-cancel">إلغاء</button>
        <button type="button" class="btn btn-danger" id="ftd-save">اعتماد الاستلام مع الفرق</button>
      </div>
    </div></div>`;
    const close = () => { root.innerHTML = ''; };
    root.querySelector('#ftd-x').onclick = close;
    root.querySelector('#ftd-cancel').onclick = close;
    root.querySelector('#ftd-save').onclick = async () => {
      const qRec = Math.max(0, Math.floor(Number(root.querySelector('#ftd-qty').value)));
      const note = (root.querySelector('#ftd-note').value || '').trim();
      if (!Number.isFinite(qRec) || qRec < 0) { toast('أدخل الكمية المستلمة بشكل صحيح', 'warning'); return; }
      if (qRec !== Number(rec.qtySent || 0) && !note) { toast('اكتب سبب الفرق أو الملاحظة', 'warning'); return; }
      const now = new Date().toISOString();
      rec.qtyReceived = qRec;
      rec.diffNote = note;
      rec.status = qRec === Number(rec.qtySent || 0) ? 'received' : 'short';
      rec.receivedById = currentUser?.id || '';
      rec.receivedByName = currentUser?.name || '';
      rec.receivedAt = now;
      rec.updatedAt = now;
      queueOp(rec.status === 'short'
        ? `استلام بفرق: ${rec.carrierName} (${qRec}/${rec.qtySent})`
        : `استلام كامل: ${rec.carrierName} (${qRec})`);
      await persistState();
      close();
      toast(rec.status === 'short' ? `تم اعتماد الاستلام مع تسجيل الفرق (${fmtNum(qRec)} من ${fmtNum(rec.qtySent)})` : 'تم اعتماد الاستلام كاملاً ✓', rec.status === 'short' ? 'warning' : 'success');
      if (onDone) onDone();
    };
  }

  function renderFloorTransfersScreen(mc) {
    const canDispatch = hasPerm('floor_dispatch');
    const canReceive = hasPerm('floor_receive');
    if (!canDispatch && !canReceive) {
      mc.innerHTML = `<div class="empty-state">ليس لديك صلاحية الوصول إلى شاشة «نزول البضاعة للصالة».</div>`;
      return;
    }
    if (!Array.isArray(state.floorTransfers)) state.floorTransfers = [];
    const allowedTabs = [];
    if (canDispatch) allowedTabs.push('dispatch');
    allowedTabs.push('receive');
    if (!allowedTabs.includes(floorTransferState.tab)) {
      floorTransferState.tab = canReceive && !canDispatch ? 'receive' : allowedTabs[0];
    }

    const all = [...state.floorTransfers].sort((a, b) => String(b.sentAt || '').localeCompare(String(a.sentAt || '')));
    const todayIso = todayISO();
    const pendAll = all.filter((x) => (x.status || 'pending') === 'pending');
    const lateAll = pendAll.filter(isTransferLate);
    const recToday = all.filter((x) => (x.status === 'received' || x.status === 'short') && String(x.receivedAt || x.date || '').slice(0, 10) === todayIso);
    const shortToday = all.filter((x) => x.status === 'short' && String(x.receivedAt || x.date || '').slice(0, 10) === todayIso);

    mc.innerHTML = `
      <div class="panel" style="margin-bottom:14px">
        <div class="panel-header">
          <div>
            <h3 class="panel-title">📦 نزول البضاعة للصالة (تسليم واستلام الناقل)</h3>
            <div class="muted" style="font-size:12px">توثيق سريع بالصورة والكمية واسم الموظف الناقل عبر الدرج حتى استلامها في الصالة</div>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button type="button" class="btn btn-outline btn-sm" id="ft-print-btn">🖨 طباعة / PDF</button>
            <button type="button" class="btn btn-outline btn-sm" id="ft-home-btn">← الرئيسية</button>
          </div>
        </div>
        <div class="panel-body" style="padding-top:10px;padding-bottom:10px">
          <div class="sub-tabs" style="margin:0">
            ${canDispatch ? `<button type="button" class="sub-tab-btn ${floorTransferState.tab === 'dispatch' ? 'active' : ''}" data-ft-tab="dispatch">تسليم نزول للصالة</button>` : ''}
            <button type="button" class="sub-tab-btn ${floorTransferState.tab === 'receive' ? 'active' : ''}" data-ft-tab="receive">${canReceive ? 'استلام من الناقل' : 'متابعة الدفعات'}${pendAll.length ? ` (${fmtNum(pendAll.length)})` : ''}</button>
          </div>
        </div>
      </div>

      <div class="adm-kpi-grid" style="margin-bottom:14px">
        <div class="adm-kpi-card info" style="cursor:default"><small>في الطريق للصالة</small><strong class="tabular">${fmtNum(pendAll.length)}</strong><span>بانتظار الاستلام</span></div>
        <div class="adm-kpi-card ${lateAll.length ? 'warn' : ''}" style="cursor:default"><small>متأخرة (+15 دقيقة)</small><strong class="tabular" style="${lateAll.length ? 'color:#b91c1c' : ''}">${fmtNum(lateAll.length)}</strong><span>تحتاج متابعة فورية</span></div>
        <div class="adm-kpi-card good" style="cursor:default"><small>مُستلمة اليوم</small><strong class="tabular">${fmtNum(recToday.length)}</strong><span>تمت المطابقة</span></div>
        <div class="adm-kpi-card ${shortToday.length ? 'warn' : ''}" style="cursor:default"><small>فروقات / نقص اليوم</small><strong class="tabular" style="${shortToday.length ? 'color:#b91c1c' : ''}">${fmtNum(shortToday.length)}</strong><span>تحتاج مراجعة</span></div>
      </div>

      <div id="ft-body"></div>
    `;

    mc.querySelector('#ft-home-btn').onclick = () => go('home');
    mc.querySelectorAll('[data-ft-tab]').forEach((b) => {
      b.onclick = () => { floorTransferState.tab = b.dataset.ftTab; renderFloorTransfersScreen(mc); };
    });
    mc.querySelector('#ft-print-btn').onclick = () => {
      const targetDate = floorTransferState.date || todayIso;
      const printList = floorTransferState.date ? all.filter((x) => String(x.date || '').slice(0, 10) === targetDate) : all.filter((x) => String(x.date || '').slice(0, 10) === todayIso || (x.status || 'pending') === 'pending');
      const sheet = document.getElementById('print-sheet');
      sheet.innerHTML = `
        <div class="print-doc-header">
          <div class="print-brand"><img src="assets/logo.png" class="print-logo" /><div><h2>مركز فرصة للتخفيضات</h2><div>تقرير نزول البضاعة للصالة — ${esc(targetDate)}</div></div></div>
          <div class="print-meta"><div>في الطريق: <strong>${fmtNum(pendAll.length)}</strong></div><div>فروقات: <strong>${fmtNum(shortToday.length)}</strong></div></div>
        </div>
        <table class="print-table"><thead><tr><th>الوقت</th><th>الموظف الناقل</th><th>الصنف / القسم</th><th>المرسل</th><th>المستلم</th><th>الحالة</th><th>الملاحظة / المستلم</th></tr></thead>
        <tbody>${printList.map((x) => `<tr>
          <td>${esc(fmtDT(x.sentAt))}</td>
          <td>${esc(x.carrierName || '—')}</td>
          <td>${esc(x.itemName || 'صنف مصوّر')}${x.groupName ? `<br><small>${esc(x.groupName)}</small>` : ''}</td>
          <td>${fmtNum(x.qtySent)}</td>
          <td>${x.qtyReceived === null || x.qtyReceived === undefined ? '—' : fmtNum(x.qtyReceived)}</td>
          <td>${x.status === 'received' ? 'مُستلم كامل' : (x.status === 'short' ? 'يوجد فرق' : 'في الطريق')}</td>
          <td>${esc(x.diffNote || x.note || '—')}${x.receivedByName ? `<br><small>استلم: ${esc(x.receivedByName)}</small>` : ''}</td>
        </tr>`).join('')}</tbody></table>`;
      document.title = `نزول_البضاعة_للصالة_${targetDate}`;
      setTimeout(() => window.print(), 120);
    };

    const body = mc.querySelector('#ft-body');
    const allGroups = getGroups();
    const renderCards = (list, hostEl) => {
      if (!list.length) {
        hostEl.innerHTML = `<div class="panel"><div class="empty-state">لا توجد دفعات نزول مطابقة حالياً.</div></div>`;
        return;
      }
      hostEl.innerHTML = `<div class="inv-folders-grid">
        ${list.map((x) => {
          const st = x.status || 'pending';
          const late = isTransferLate(x);
          const canDel = canDeleteRecords() || (st === 'pending' && x.sentById === currentUser?.id);
          const badgeHTML = st === 'received'
            ? `<span class="badge badge-success">✓ مُستلم كامل (${fmtNum(x.qtyReceived ?? x.qtySent)})</span>`
            : (st === 'short'
              ? `<span class="badge badge-red">⚠ يوجد فرق (${fmtNum(x.qtyReceived)} من ${fmtNum(x.qtySent)})</span>`
              : (late
                ? `<span class="timer-pill urgent" data-live-timer="${esc(x.sentAt)}" data-live-prefix="⚠ متأخر منذ ">⚠ متأخر منذ ${fmtElapsed(x.sentAt)}</span>`
                : `<span class="timer-pill warn" data-live-timer="${esc(x.sentAt)}" data-live-prefix="في الطريق منذ ">في الطريق منذ ${fmtElapsed(x.sentAt)}</span>`));
          return `
          <div class="inv-folder-card ${st === 'short' ? 'pending-card' : ''}" style="text-align:right;align-items:stretch;gap:8px;${st === 'short' ? 'border-color:#fca5a5;' : (st === 'received' ? 'border-color:#86efac;' : '')}">
            <div style="display:flex;gap:10px;align-items:center">
              ${x.photo
                ? `<img src="${esc(x.photo)}" data-zoom="${esc(x.photo)}" data-cap="${esc(x.carrierName)} — ${esc(x.itemName || 'صنف')} (${fmtNum(x.qtySent)})" style="width:78px;height:78px;border-radius:12px;object-fit:cover;cursor:zoom-in;border:1px solid var(--border);flex-shrink:0" />`
                : `<div class="item-thumb-ph" style="width:78px;height:78px;flex-shrink:0">بدون صورة</div>`}
              <div style="flex:1;min-width:0">
                <div style="font-size:15px;font-weight:800;color:var(--ink-900)">🚶 ${esc(x.carrierName || '—')}</div>
                <div style="font-size:13px;font-weight:700;color:var(--text-secondary);margin-top:2px">${esc(x.itemName || 'صنف مصوّر')}</div>
                <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px">
                  <span class="badge badge-orange tabular">الكمية المرسلة: ${fmtNum(x.qtySent)}</span>
                  ${x.groupName ? `<span class="group-badge">${esc(x.groupName)}</span>` : ''}
                </div>
              </div>
            </div>
            <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px">
              ${badgeHTML}
              <span class="muted" style="font-size:11px">أرسله: ${esc(x.sentByName || '—')}</span>
            </div>
            ${x.note ? `<div class="muted" style="font-size:12px"><strong>ملاحظة الإرسال:</strong> ${esc(x.note)}</div>` : ''}
            ${x.diffNote ? `<div class="notice-box" style="padding:6px 9px;font-size:12px;background:#fef2f2;border-color:#fecaca;color:#991b1b"><strong>سبب الفرق:</strong> ${esc(x.diffNote)}</div>` : ''}
            ${x.receivedByName ? `<div class="muted" style="font-size:11.5px">استلمها في الصالة: <strong>${esc(x.receivedByName)}</strong> · ${esc(fmtDT(x.receivedAt))}</div>` : ''}
            <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:2px">
              ${st === 'pending' && canReceive ? `
                <button type="button" class="btn btn-success btn-sm" style="flex:1.4" data-ft-ok="${esc(x.id)}">✓ استلام كامل (${fmtNum(x.qtySent)})</button>
                <button type="button" class="btn btn-orange btn-sm" style="flex:1" data-ft-diff="${esc(x.id)}">⚠ يوجد فرق</button>` : ''}
              ${st !== 'pending' && canReceive ? `<button type="button" class="btn btn-outline btn-xs" data-ft-reopen="${esc(x.id)}">↩ إرجاع لفي الطريق</button>` : ''}
              ${canDel ? `<button type="button" class="btn btn-danger-outline btn-xs" data-ft-del="${esc(x.id)}">🗑 حذف</button>` : ''}
            </div>
          </div>`;
        }).join('')}
      </div>`;

      bindZoom(hostEl);
      hostEl.querySelectorAll('[data-ft-ok]').forEach((b) => {
        b.onclick = async () => {
          const rec = state.floorTransfers.find((x) => x.id === b.dataset.ftOk);
          if (!rec) return;
          const now = new Date().toISOString();
          rec.status = 'received';
          rec.qtyReceived = Number(rec.qtySent || 0);
          rec.diffNote = '';
          rec.receivedById = currentUser?.id || '';
          rec.receivedByName = currentUser?.name || '';
          rec.receivedAt = now;
          rec.updatedAt = now;
          queueOp(`استلام دفعة نزول كاملة: ${rec.carrierName} (${rec.qtySent})`);
          await persistState();
          toast(`تم تأكيد استلام الدفعة من «${rec.carrierName}» كاملة ✓`, 'success');
          renderFloorTransfersScreen(mc);
        };
      });
      hostEl.querySelectorAll('[data-ft-diff]').forEach((b) => {
        b.onclick = () => {
          const rec = state.floorTransfers.find((x) => x.id === b.dataset.ftDiff);
          if (rec) openFloorDiffModal(rec, () => renderFloorTransfersScreen(mc));
        };
      });
      hostEl.querySelectorAll('[data-ft-reopen]').forEach((b) => {
        b.onclick = async () => {
          const rec = state.floorTransfers.find((x) => x.id === b.dataset.ftReopen);
          if (!rec) return;
          rec.status = 'pending';
          rec.qtyReceived = null;
          rec.diffNote = '';
          rec.receivedById = '';
          rec.receivedByName = '';
          rec.receivedAt = '';
          rec.updatedAt = new Date().toISOString();
          queueOp(`إرجاع دفعة نزول للانتظار: ${rec.carrierName}`);
          await persistState();
          toast('أُعيدت الدفعة إلى حالة «في الطريق»', 'warning');
          renderFloorTransfersScreen(mc);
        };
      });
      hostEl.querySelectorAll('[data-ft-del]').forEach((b) => {
        b.onclick = async () => {
          const id = b.dataset.ftDel;
          if (!confirm('هل تريد حذف هذه الدفعة نهائياً؟')) return;
          state.floorTransfers = (state.floorTransfers || []).filter((x) => x.id !== id);
          if (!Array.isArray(state.deletedFloorTransferIds)) state.deletedFloorTransferIds = [];
          if (!state.deletedFloorTransferIds.includes(id)) state.deletedFloorTransferIds.push(id);
          queueOp('حذف دفعة نزول للصالة');
          await persistState();
          toast('تم حذف الدفعة', 'info');
          renderFloorTransfersScreen(mc);
        };
      });
    };

    if (floorTransferState.tab === 'dispatch' && canDispatch) {
      const carrierOpts = buildCarrierDatalistOptions();
      const approvedFloor = sortDispatchOrders((state.dispatchOrders || []).filter((x) => x.status === 'approved_floor'));
      body.innerHTML = `
        ${approvedFloor.length ? `
          <div class="panel" style="margin-bottom:14px;border-color:#86efac;background:#f0fdf4">
            <div class="panel-header">
              <h3 class="panel-title">📋 أولوية الإنزال المعتمدة للصالة (${fmtNum(approvedFloor.length)})</h3>
              ${(hasPerm('dispatch_request') || hasPerm('dispatch_approve')) ? `<button type="button" class="btn btn-outline btn-xs" id="ft-open-orders">إدارة الأوامر</button>` : ''}
            </div>
            <div class="panel-body" style="padding:10px 12px;display:flex;flex-wrap:wrap;gap:8px">
              ${approvedFloor.map((o, idx) => {
                const rem = Math.max(0, Number(o.targetQty || 0) - Number(o.dispatchedQty || 0));
                const isSel = floorTransferDraft.linkedOrderId === o.id;
                return `<button type="button" class="btn ${isSel ? 'btn-success' : 'btn-outline'} btn-sm" data-ft-pickord="${esc(o.id)}" style="text-align:right;height:auto;padding:6px 10px">
                  <span>${o.urgent ? '🔥 ' : ''}<strong>#${idx + 1}</strong> ${esc(o.itemName)}${o.invoiceNo ? ` (${esc(o.invoiceNo)})` : ''} — باقي <strong class="tabular">${fmtNum(rem)}</strong>/${fmtNum(o.targetQty)}</span>
                </button>`;
              }).join('')}
            </div>
          </div>` : ''}
        <div class="panel" style="margin-bottom:14px">
          <div class="panel-header"><h3 class="panel-title">تسليم دفعة جديدة للنزول عبر الدرج</h3></div>
          <div class="panel-body">
            <form id="ft-send-form" class="form-grid-2">
              <div class="input-group">
                <label for="ft-carrier">اسم الموظف الناقل *</label>
                <input id="ft-carrier" class="form-control" list="ft-carrier-list" placeholder="اختر أو اكتب اسم الموظف" value="${esc(floorTransferDraft.carrierName)}" required />
                <datalist id="ft-carrier-list">${carrierOpts}</datalist>
              </div>
              <div class="input-group">
                <label for="ft-qty">الكمية المُنزلة *</label>
                <input id="ft-qty" type="number" min="1" step="1" class="form-control tabular" style="font-size:18px;font-weight:800" value="${esc(floorTransferDraft.qtySent)}" required />
              </div>
              <div class="input-group">
                <label for="ft-item">اسم الصنف (اختياري)</label>
                <input id="ft-item" class="form-control" placeholder="مثال: كرتون أطقم شاي / شنط..." value="${esc(floorTransferDraft.itemName)}" />
              </div>
              <div class="input-group">
                <label for="ft-grp">القسم المستلم (اختياري)</label>
                <select id="ft-grp" class="form-control">
                  <option value="">— أي قسم / غير محدد —</option>
                  ${allGroups.map((g) => `<option value="${esc(g.id)}" ${floorTransferDraft.groupId === g.id ? 'selected' : ''}>${esc(g.no)} - ${esc(g.name)}</option>`).join('')}
                </select>
              </div>
              <div class="input-group form-full">
                <label>صورة الصنف / البضاعة (إجبارية) *</label>
                <div class="photo-box" style="display:flex;align-items:center;gap:12px;flex-wrap:wrap">
                  ${floorTransferDraft.photo
                    ? `<img src="${esc(floorTransferDraft.photo)}" data-zoom="${esc(floorTransferDraft.photo)}" data-cap="معاينة صورة الدفعة" style="width:86px;height:86px;object-fit:cover;border-radius:12px;cursor:zoom-in;border:1px solid var(--border)" />`
                    : `<div class="muted" style="font-size:12.5px">صوّر الصنف أو الكرتون الذي سيأخذه الموظف</div>`}
                  <div style="display:flex;gap:8px;flex-wrap:wrap">
                    <label class="file-btn primary">📷 تصوير بالكاميرا<input type="file" accept="image/*" capture="environment" id="ft-cam" /></label>
                    <label class="file-btn">من المعرض<input type="file" accept="image/*" id="ft-file" /></label>
                    ${floorTransferDraft.photo ? `<button type="button" class="btn btn-danger-outline btn-sm" id="ft-del-photo">حذف الصورة</button>` : ''}
                  </div>
                </div>
              </div>
              <div class="input-group form-full">
                <label for="ft-note">ملاحظة (اختياري)</label>
                <input id="ft-note" class="form-control" placeholder="مثال: انتبه قابل للكسر..." value="${esc(floorTransferDraft.note)}" />
              </div>
              <div class="form-full">
                <button type="submit" class="btn btn-primary btn-lg" style="width:100%">📦 تسليم وإرسال للصالة</button>
              </div>
            </form>
          </div>
        </div>
        <div class="panel" style="margin-bottom:10px">
          <div class="panel-header"><h3 class="panel-title">الدفعات في الطريق حالياً (${fmtNum(pendAll.length)})</h3></div>
        </div>
        <div id="ft-pend-host"></div>
      `;

      bindZoom(body);
      body.querySelector('#ft-carrier').oninput = (e) => { floorTransferDraft.carrierName = e.target.value; };
      body.querySelector('#ft-qty').oninput = (e) => { floorTransferDraft.qtySent = e.target.value; };
      body.querySelector('#ft-item').oninput = (e) => { floorTransferDraft.itemName = e.target.value; };
      body.querySelector('#ft-grp').onchange = (e) => { floorTransferDraft.groupId = e.target.value; };
      body.querySelector('#ft-note').oninput = (e) => { floorTransferDraft.note = e.target.value; };
      const onPhoto = async (e) => {
        const f = e.target.files?.[0]; if (!f) return;
        floorTransferDraft.photo = await compressImg(f, 960, 0.78);
        renderFloorTransfersScreen(mc);
        toast('تم إرفاق صورة الصنف ✓', 'success');
      };
      body.querySelector('#ft-cam').onchange = onPhoto;
      body.querySelector('#ft-file').onchange = onPhoto;
      const dp = body.querySelector('#ft-del-photo');
      if (dp) dp.onclick = () => { floorTransferDraft.photo = ''; renderFloorTransfersScreen(mc); };

      const ftOpenOrd = body.querySelector('#ft-open-orders');
      if (ftOpenOrd) ftOpenOrd.onclick = () => { dispatchOrderState.tab = 'floor'; go('dispatch-orders'); };
      body.querySelectorAll('[data-ft-pickord]').forEach((b) => {
        b.onclick = () => {
          const o = (state.dispatchOrders || []).find((x) => x.id === b.dataset.ftPickord);
          if (!o) return;
          floorTransferDraft.linkedOrderId = o.id;
          floorTransferDraft.itemName = o.itemName;
          floorTransferDraft.qtySent = String(Math.max(1, Number(o.targetQty || 1) - Number(o.dispatchedQty || 0)));
          floorTransferDraft.groupId = o.groupId || '';
          if (o.photo) floorTransferDraft.photo = o.photo;
          renderFloorTransfersScreen(mc);
        };
      });

      body.querySelector('#ft-send-form').onsubmit = async (e) => {
        e.preventDefault();
        const carrierName = (floorTransferDraft.carrierName || '').trim();
        const qtySent = Math.floor(Number(floorTransferDraft.qtySent));
        if (!carrierName) { toast('أدخل اسم الموظف الناقل', 'warning'); return body.querySelector('#ft-carrier').focus(); }
        if (!qtySent || qtySent <= 0) { toast('أدخل الكمية بشكل صحيح', 'warning'); return body.querySelector('#ft-qty').focus(); }
        if (!floorTransferDraft.photo) { toast('صورة الصنف إجبارية قبل تسليم الدفعة', 'warning'); return; }

        const itemTxt = (floorTransferDraft.itemName || '').trim();
        let linkedOrd = floorTransferDraft.linkedOrderId
          ? (state.dispatchOrders || []).find((x) => x.id === floorTransferDraft.linkedOrderId && x.status === 'approved_floor')
          : null;
        if (!linkedOrd && itemTxt) {
          linkedOrd = approvedFloor.find((x) => String(x.itemName || '').trim().toLowerCase() === itemTxt.toLowerCase()) || null;
        }
        let outsidePlanReason = '';
        if (!linkedOrd && approvedFloor.length > 0 && !hasPerm('dispatch_approve')) {
          const r = prompt('هذه الدفعة غير محددة ضمن أولوية الإنزال المعتمدة.\nاكتب سبب الإنزال الاستثنائي (إجباري، سيظهر للمشرف والإدارة):');
          if (!r || !r.trim()) { toast('تم الإلغاء — اختر صنفاً من الأولوية المعتمدة أو اكتب سبب الاستثناء.', 'warning'); return; }
          outsidePlanReason = r.trim();
        }

        const grp = floorTransferDraft.groupId ? getGroupById(floorTransferDraft.groupId) : null;
        const now = new Date().toISOString();
        state.floorTransfers.unshift({
          id: uid('ft'),
          date: todayISO(),
          carrierName,
          itemName: itemTxt,
          groupId: grp ? grp.id : '',
          groupName: grp ? `${grp.no} - ${grp.name}` : '',
          qtySent,
          photo: floorTransferDraft.photo,
          note: (floorTransferDraft.note || '').trim(),
          orderId: linkedOrd ? linkedOrd.id : '',
          outsidePlanReason,
          status: 'pending',
          qtyReceived: null,
          diffNote: '',
          sentById: currentUser?.id || '',
          sentByName: currentUser?.name || '',
          sentAt: now,
          receivedById: '',
          receivedByName: '',
          receivedAt: '',
          updatedAt: now,
        });

        let extraMsg = '';
        if (linkedOrd) {
          linkedOrd.dispatchedQty = Number(linkedOrd.dispatchedQty || 0) + qtySent;
          linkedOrd.updatedAt = now;
          if (linkedOrd.dispatchedQty >= Number(linkedOrd.targetQty || 0)) {
            linkedOrd.status = 'done';
            extraMsg = ' — اكتمل أمر الإنزال بالكامل ✓';
          }
        }

        floorTransferDraft.itemName = '';
        floorTransferDraft.qtySent = '1';
        floorTransferDraft.note = '';
        floorTransferDraft.photo = '';
        floorTransferDraft.linkedOrderId = '';
        queueOp(`تسليم نزول للصالة: ${carrierName} (${qtySent})`);
        await persistState();
        toast(`تم تسليم الدفعة للموظف «${carrierName}» وإرسالها لشاشة استلام الصالة${extraMsg}`, 'success');
        renderFloorTransfersScreen(mc);
      };

      renderCards(pendAll, body.querySelector('#ft-pend-host'));
      return;
    }

    // Receive / monitor tab
    const f = floorTransferState.statusFilter || 'pending';
    const recAllCnt = all.filter((x) => x.status === 'received').length;
    const shortAllCnt = all.filter((x) => x.status === 'short').length;
    let shown = all;
    if (f === 'pending') shown = pendAll;
    else if (f === 'received') shown = all.filter((x) => x.status === 'received');
    else if (f === 'short') shown = all.filter((x) => x.status === 'short');
    if (floorTransferState.date) shown = shown.filter((x) => String(x.date || '').slice(0, 10) === floorTransferState.date);
    const q = (floorTransferState.q || '').trim().toLowerCase();
    if (q) shown = shown.filter((x) => String(x.carrierName || '').toLowerCase().includes(q) || String(x.itemName || '').toLowerCase().includes(q) || String(x.groupName || '').toLowerCase().includes(q));

    body.innerHTML = `
      <div class="inv-status-tabs" style="margin-bottom:12px">
        <button type="button" class="inv-status-tab ${f === 'pending' ? 'active-pending' : ''}" data-ft-f="pending">
          <span>في الطريق</span><span class="inv-status-count tabular">${fmtNum(pendAll.length)}</span>
        </button>
        <button type="button" class="inv-status-tab ${f === 'received' ? 'active-received' : ''}" data-ft-f="received" style="${f === 'received' ? 'background:linear-gradient(135deg,#059669,#047857);' : ''}">
          <span>مُستلمة كاملة</span><span class="inv-status-count tabular">${fmtNum(recAllCnt)}</span>
        </button>
        <button type="button" class="inv-status-tab ${f === 'short' ? 'active-pending' : ''}" data-ft-f="short" style="${f === 'short' ? 'background:linear-gradient(135deg,#dc2626,#991b1b);' : ''}">
          <span>فروقات / نقص</span><span class="inv-status-count tabular">${fmtNum(shortAllCnt)}</span>
        </button>
        <button type="button" class="inv-status-tab ${f === 'all' ? 'active-received' : ''}" data-ft-f="all">
          <span>الكل</span><span class="inv-status-count tabular">${fmtNum(all.length)}</span>
        </button>
      </div>
      <div class="panel" style="margin-bottom:12px">
        <div class="panel-body" style="padding:12px">
          <div class="folder-search-bar">
            <div class="input-group">
              <label>بحث باسم الناقل أو الصنف أو القسم</label>
              <input type="search" id="ft-q" class="form-control" placeholder="ابحث..." value="${esc(floorTransferState.q)}" />
            </div>
            <div class="input-group">
              <label>التاريخ</label>
              <input type="date" id="ft-date" class="form-control tabular" value="${esc(floorTransferState.date)}" />
            </div>
            <button type="button" class="btn btn-outline" id="ft-clear" style="height:44px">عرض الكل</button>
          </div>
        </div>
      </div>
      <div id="ft-list-host"></div>
    `;

    body.querySelectorAll('[data-ft-f]').forEach((b) => {
      b.onclick = () => { floorTransferState.statusFilter = b.dataset.ftF; renderFloorTransfersScreen(mc); };
    });
    body.querySelector('#ft-q').oninput = (e) => { floorTransferState.q = e.target.value; clearTimeout(body._ftT); body._ftT = setTimeout(() => renderFloorTransfersScreen(mc), 220); };
    body.querySelector('#ft-date').onchange = (e) => { floorTransferState.date = e.target.value; renderFloorTransfersScreen(mc); };
    body.querySelector('#ft-clear').onclick = () => { floorTransferState.q = ''; floorTransferState.date = ''; renderFloorTransfersScreen(mc); };
    renderCards(shown, body.querySelector('#ft-list-host'));
  }

  /* ---------- v71/v72: أوامر التشفير والإنزال المعتمدة (حجب كامل لصورة الفاتورة والأسعار والكميات) ---------- */
  const dispatchOrderState = { tab: 'invoices', openedInvId: '', q: '' };
  const manualOrderDraft = { itemName: '', qty: '1', path: 'both', groupId: '', invoiceNo: '', supplierName: '', urgent: false, note: '', photo: '' };

  function getInvoicePlainDispatchLines(inv) {
    const seen = new Set();
    const out = [];
    const add = (id, name, groupId = '', groupName = '') => {
      const clean = String(name || '').trim();
      if (!clean) return;
      const k = clean.toLowerCase();
      if (seen.has(k)) return;
      seen.add(k);
      out.push({ id: id || uid('ln'), name: clean, groupId: groupId || inv.groupId || '', groupName: groupName || inv.groupName || '' });
    };
    if (Array.isArray(inv.dispatchLines)) {
      for (const ln of inv.dispatchLines) {
        if (typeof ln === 'string') add('', ln);
        else if (ln && ln.name) add(ln.id, ln.name, ln.groupId, ln.groupName);
      }
    }
    const items = (state.items || []).filter((it) => it.invoiceId === inv.id);
    for (const it of items) {
      add(it.id, it.name || `صنف #${it.itemNo}`, it.groupId, it.groupName);
    }
    return out;
  }

  function openPrepareDispatchLinesModal(inv, onDone) {
    if (!hasPerm('invoice_photo')) {
      toast('ليس لديك صلاحية الاطلاع على صورة الفاتورة لتجهيز البنود.', 'warning');
      return;
    }
    const existingNames = getInvoicePlainDispatchLines(inv).map((x) => x.name);
    const root = document.getElementById('modal-root');
    root.innerHTML = `<div class="modal-backdrop"><div class="modal" style="max-width:660px">
      <div class="modal-header">
        <div>
          <h3>✨ تجهيز بنود الفاتورة للمشرفين</h3>
          <div class="muted" style="font-size:12px">فاتورة ${esc(inv.invoiceNo)} — ${esc(inv.supplierName)} (أسماء فقط — بدون أسعار أو كميات)</div>
        </div>
        <button type="button" class="btn btn-outline btn-xs" id="pdl-x">✕</button>
      </div>
      <div class="modal-body" style="max-height:70vh;overflow-y:auto">
        <div class="notice-box" style="margin-bottom:10px;background:#ecfdf5;border-color:#a7f3d0;color:#065f46;font-size:12px">
          🔒 <strong>حماية الخصوصية:</strong> لن تظهر صورة الفاتورة أو الأسعار أو الكميات للمشرفين — ستظهر لهم <strong>أسماء البنود فقط</strong> كأزرار قابلة للضغط.
        </div>
        ${inv.photo ? `
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px;padding:8px;border:1px solid var(--border);border-radius:12px;background:#fafafa">
            <img src="${esc(inv.photo)}" data-zoom="${esc(inv.photo)}" data-cap="فاتورة ${esc(inv.invoiceNo)}" style="width:74px;height:74px;object-fit:cover;border-radius:10px;cursor:zoom-in;border:1px solid var(--border)" />
            <div style="flex:1;min-width:170px">
              <button type="button" class="btn btn-orange btn-sm" id="pdl-ai-btn" style="width:100%">✨ استخراج أسماء البنود بالذكاء الاصطناعي</button>
              <div class="muted" style="font-size:11px;margin-top:4px" id="pdl-ai-status">يقرأ الأسماء فقط من الصورة ثم يمكنك تعديل أي حرف قبل الحفظ</div>
            </div>
          </div>` : `<div class="notice-box" style="margin-bottom:10px">لا توجد صورة مرفقة لهذه الفاتورة — اكتب أسماء البنود بالأسفل يدوياً.</div>`}
        <div class="input-group">
          <label for="pdl-txt">أسماء البنود (صنف واحد في كل سطر — بدون كميات أو أسعار) *</label>
          <textarea id="pdl-txt" class="form-control" rows="7" placeholder="مثال:&#10;فستان ناعم طويل&#10;قميص ولادي قطن&#10;بنطلون جينز شبابي">${esc(existingNames.join('\n'))}</textarea>
        </div>
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-outline" id="pdl-cancel">إلغاء</button>
        <button type="button" class="btn btn-primary" id="pdl-save">💾 حفظ البنود وإظهارها للمشرفين</button>
      </div>
    </div></div>`;

    bindZoom(root);
    const close = () => { root.innerHTML = ''; };
    root.querySelector('#pdl-x').onclick = close;
    root.querySelector('#pdl-cancel').onclick = close;

    const aiBtn = root.querySelector('#pdl-ai-btn');
    if (aiBtn && inv.photo) {
      aiBtn.onclick = async () => {
        const stEl = root.querySelector('#pdl-ai-status');
        const txtEl = root.querySelector('#pdl-txt');
        aiBtn.disabled = true;
        aiBtn.textContent = 'جاري قراءة صورة الفاتورة...';
        if (stEl) stEl.textContent = 'يرجى الانتظار بضع ثوانٍ...';
        try {
          const resp = await fetch('/api/extract-invoice-lines', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ image: inv.photo }),
          });
          const data = await resp.json().catch(() => ({}));
          if (!resp.ok) {
            const msg = data.error || 'تعذر الاتصال بخدمة القراءة الذكية.';
            if (stEl) stEl.textContent = msg;
            toast(msg, 'warning');
          } else if (Array.isArray(data.lines) && data.lines.length) {
            const prev = txtEl.value.split('\n').map((s) => s.trim()).filter(Boolean);
            const merged = [...new Set([...prev, ...data.lines])];
            txtEl.value = merged.join('\n');
            if (stEl) stEl.textContent = `✓ تم استخراج ${fmtNum(data.lines.length)} بند — راجع الأسماء ثم اضغط حفظ.`;
            toast(`تم استخراج ${fmtNum(data.lines.length)} بند ✓`, 'success');
          } else {
            if (stEl) stEl.textContent = 'لم يتم العثور على أسطر واضحة — يمكنك كتابتها يدوياً بالأسفل.';
            toast('لم تُستخرج أسطر واضحة من الصورة', 'warning');
          }
        } catch {
          if (stEl) stEl.textContent = 'تعذر الاتصال بالخدمة حالياً — اكتب الأسماء يدوياً بالأسفل.';
          toast('تعذر الاتصال بخدمة القراءة الذكية', 'warning');
        } finally {
          aiBtn.disabled = false;
          aiBtn.textContent = '✨ استخراج أسماء البنود بالذكاء الاصطناعي';
        }
      };
    }

    root.querySelector('#pdl-save').onclick = async () => {
      const raw = (root.querySelector('#pdl-txt').value || '').split('\n');
      const seen = new Set();
      const lines = [];
      for (const r of raw) {
        const clean = r.replace(/^\s*[\d٠-٩]+[\s\-.)،:]+/, '').trim();
        if (clean && !seen.has(clean.toLowerCase())) {
          seen.add(clean.toLowerCase());
          lines.push({ id: uid('ln'), name: clean });
        }
      }
      if (!lines.length) { toast('اكتب بنداً واحداً على الأقل قبل الحفظ', 'warning'); return; }
      inv.dispatchLines = lines;
      inv.updatedAt = new Date().toISOString();
      queueOp(`تجهيز ${lines.length} بند للفاتورة ${inv.invoiceNo} للمشرفين`);
      await persistState();
      close();
      toast(`تم حفظ ${fmtNum(lines.length)} بند — أصبحت ظاهرة للمشرفين بدون صورة أو أسعار ✓`, 'success');
      if (onDone) onDone();
    };
  }

  const DISPATCH_PATH_META = {
    coding: { label: 'تشفير فقط', cls: 'badge-info' },
    floor: { label: 'إنزال للصالة فقط', cls: 'badge-warning' },
    both: { label: 'تشفير ← ثم إنزال', cls: 'badge-success' },
  };
  const DISPATCH_STATUS_META = {
    pending_approval: { label: 'بانتظار الاعتماد', cls: 'badge-warning' },
    approved_coding: { label: 'معتمد للتشفير', cls: 'badge-info' },
    approved_floor: { label: 'معتمد للإنزال للصالة', cls: 'badge-success' },
    done: { label: 'مكتمل ✓', cls: 'badge-neutral' },
    rejected: { label: 'مرفوض', cls: 'badge-red' },
  };

  function sortDispatchOrders(list) {
    return [...(list || [])].sort((a, b) =>
      (Number(Boolean(b.urgent)) - Number(Boolean(a.urgent))) ||
      (Number(xVal(a.priorityOrder, 9999)) - Number(xVal(b.priorityOrder, 9999))) ||
      String(a.createdAt || '').localeCompare(String(b.createdAt || ''))
    );
    function xVal(v, d) { return (v === null || v === undefined || v === '') ? d : v; }
  }

  function nextDispatchPriority() {
    const arr = state.dispatchOrders || [];
    let maxP = 0;
    for (const x of arr) {
      const n = Number(x.priorityOrder || 0);
      if (n > maxP && n < 9000) maxP = n;
    }
    return maxP + 1;
  }

  function openInvoiceDispatchOrderModal(inv, rows, onDone) {
    const canApprove = hasPerm('dispatch_approve');
    const plainLines = getInvoicePlainDispatchLines(inv);
    if (!plainLines.length) {
      toast('لم تُجهّز أسماء البنود لهذه الفاتورة بعد — استخدم «تجهيز بنود الفاتورة للمشرفين» أو أضفها يدوياً.', 'warning');
      return;
    }
    const root = document.getElementById('modal-root');
    root.innerHTML = `<div class="modal-backdrop"><div class="modal" style="max-width:680px">
      <div class="modal-header">
        <div>
          <h3>📋 اختيار بنود الفاتورة</h3>
          <div class="muted" style="font-size:12px">${esc(inv.supplierName)} · فاتورة ${esc(inv.invoiceNo)}</div>
        </div>
        <button type="button" class="btn btn-outline btn-xs" id="ido-x">✕</button>
      </div>
      <div class="modal-body" style="max-height:68vh;overflow-y:auto">
        <div class="form-grid-2" style="margin-bottom:12px">
          <div class="input-group">
            <label for="ido-path">مسار التنفيذ للبنود المختارة</label>
            <select id="ido-path" class="form-control">
              <option value="both">تشفير أولاً ← ثم إنزال للصالة</option>
              <option value="floor">إنزال للصالة فقط (مشفّر مسبقاً)</option>
              <option value="coding">تشفير فقط (يبقى في المخزن)</option>
            </select>
          </div>
          <div class="input-group" style="justify-content:center">
            <label style="display:flex;align-items:center;gap:8px;cursor:pointer;margin-top:18px">
              <input type="checkbox" id="ido-urgent" style="width:18px;height:18px;accent-color:var(--brand-red)" />
              <span style="font-weight:800;color:#b91c1c">🔥 أولوية عاجلة</span>
            </label>
          </div>
        </div>
        <div class="muted" style="font-size:12px;margin-bottom:8px">اضغط على أي بند لتحديده، ثم اكتب <strong>الكمية المطلوبة يدوياً</strong>:</div>
        <div style="display:flex;flex-direction:column;gap:8px">
          ${plainLines.map((ln, idx) => `
            <div class="do-line-row" data-ido-row="${idx}">
              <input type="checkbox" class="ido-chk" data-ido-i="${idx}" style="width:19px;height:19px;accent-color:var(--brand-red);flex-shrink:0" />
              <div class="do-line-name">${esc(ln.name)}</div>
              <input type="number" min="1" step="1" inputmode="numeric" placeholder="الكمية" class="form-control tabular ido-qty" data-ido-q="${idx}" style="width:86px;height:36px;padding:4px 6px;font-weight:800;flex-shrink:0" />
            </div>`).join('')}
        </div>
        ${canApprove ? `<div class="notice-box" style="margin-top:12px;background:#ecfdf5;border-color:#a7f3d0;color:#065f46">لديك صلاحية الاعتماد — سيتم اعتماد وترتيب البنود المختارة فوراً وإرسالها لعمال التشفير / المخزن.</div>` : `<div class="notice-box" style="margin-top:12px">ستُرسل البنود المختارة بحالة <strong>«بانتظار الاعتماد»</strong> حتى يعتمدها مشرف الصالة أو الإدارة.</div>`}
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-outline" id="ido-cancel">إلغاء</button>
        <button type="button" class="btn btn-primary" id="ido-save">${canApprove ? '✓ اعتماد وإرسال للتنفيذ' : 'رفع الطلب للاعتماد'}</button>
      </div>
    </div></div>`;

    const close = () => { root.innerHTML = ''; };
    root.querySelector('#ido-x').onclick = close;
    root.querySelector('#ido-cancel').onclick = close;
    root.querySelectorAll('[data-ido-row]').forEach((rowEl) => {
      const idx = rowEl.dataset.idoRow;
      const chk = rowEl.querySelector('.ido-chk');
      const qtyInp = rowEl.querySelector('.ido-qty');
      rowEl.onclick = (e) => {
        if (e.target === qtyInp || e.target === chk) return;
        chk.checked = !chk.checked;
        rowEl.classList.toggle('selected', chk.checked);
        if (chk.checked) qtyInp.focus();
      };
      chk.onchange = () => rowEl.classList.toggle('selected', chk.checked);
      qtyInp.oninput = () => {
        if (Number(qtyInp.value) > 0 && !chk.checked) {
          chk.checked = true;
          rowEl.classList.add('selected');
        }
      };
    });

    root.querySelector('#ido-save').onclick = async () => {
      const checked = [...root.querySelectorAll('.ido-chk:checked')];
      if (!checked.length) { toast('اختر بنداً واحداً على الأقل', 'warning'); return; }
      const itemsToAdd = [];
      for (const ch of checked) {
        const idx = Number(ch.dataset.idoI);
        const ln = plainLines[idx];
        const qInp = root.querySelector(`[data-ido-q="${idx}"]`);
        const tQty = Math.floor(Number(qInp?.value || 0));
        if (!tQty || tQty <= 0) {
          toast(`اكتب الكمية المطلوبة يدوياً للبند «${ln.name}»`, 'warning');
          if (qInp) qInp.focus();
          return;
        }
        itemsToAdd.push({ ln, tQty });
      }
      const path = root.querySelector('#ido-path').value || 'both';
      const urgent = Boolean(root.querySelector('#ido-urgent').checked);
      const now = new Date().toISOString();
      if (!Array.isArray(state.dispatchOrders)) state.dispatchOrders = [];
      let prio = nextDispatchPriority();
      const targetStatus = canApprove ? (path === 'floor' ? 'approved_floor' : 'approved_coding') : 'pending_approval';
      for (const { ln, tQty } of itemsToAdd) {
        state.dispatchOrders.push({
          id: uid('ord'),
          source: 'invoice',
          invoiceId: inv.id,
          invoiceNo: inv.invoiceNo || '',
          supplierName: inv.supplierName || '',
          itemId: ln.id || '',
          itemName: ln.name,
          groupId: ln.groupId || inv.groupId || '',
          groupName: ln.groupName || inv.groupName || '',
          photo: '',
          targetQty: tQty,
          codedQty: 0,
          dispatchedQty: 0,
          path,
          urgent,
          priorityOrder: prio++,
          status: targetStatus,
          note: '',
          requestedById: currentUser?.id || '',
          requestedByName: currentUser?.name || '',
          approvedById: canApprove ? (currentUser?.id || '') : '',
          approvedByName: canApprove ? (currentUser?.name || '') : '',
          approvedAt: canApprove ? now : '',
          createdAt: now,
          updatedAt: now,
        });
      }
      queueOp(`أمر تشفير/إنزال (${itemsToAdd.length} بند) من فاتورة ${inv.invoiceNo}`);
      await persistState();
      close();
      toast(canApprove ? `تم اعتماد وإرسال ${fmtNum(itemsToAdd.length)} بنود للتنفيذ ✓` : `تم رفع طلب ${fmtNum(itemsToAdd.length)} بنود بانتظار الاعتماد`, 'success');
      if (onDone) onDone();
    };
  }

  function renderDispatchOrdersScreen(mc) {
    const canReq = hasPerm('dispatch_request');
    const canApprove = hasPerm('dispatch_approve');
    if (!canReq && !canApprove) {
      mc.innerHTML = `<div class="empty-state">ليس لديك صلاحية الوصول إلى شاشة «أوامر التشفير والإنزال المعتمدة».</div>`;
      return;
    }
    if (!Array.isArray(state.dispatchOrders)) state.dispatchOrders = [];
    const all = sortDispatchOrders(state.dispatchOrders);
    const recInvs = sortInvoicesNewestFirst((state.invoices || []).filter((i) => invStatus(i) === 'received'));
    const pendApp = all.filter((x) => x.status === 'pending_approval');
    const appCoding = all.filter((x) => x.status === 'approved_coding');
    const appFloor = all.filter((x) => x.status === 'approved_floor');
    const doneList = all.filter((x) => x.status === 'done' || x.status === 'rejected');

    const tabs = [
      { id: 'invoices', label: `الفواتير المستلمة (${fmtNum(recInvs.length)})` },
      { id: 'pending', label: `بانتظار الاعتماد (${fmtNum(pendApp.length)})` },
      { id: 'coding', label: `أولوية التشفير (${fmtNum(appCoding.length)})` },
      { id: 'floor', label: `أولوية الإنزال (${fmtNum(appFloor.length)})` },
      { id: 'done', label: `مكتملة / مرفوضة (${fmtNum(doneList.length)})` },
      { id: 'manual', label: '+ صنف قديم / يدوي' },
    ];
    if (!tabs.some((t) => t.id === dispatchOrderState.tab)) dispatchOrderState.tab = 'invoices';

    const exceptionsToday = [
      ...(state.dailyCodings || []).filter((x) => x.outsidePlanReason && String(x.date || '').slice(0, 10) === todayISO()).map((x) => ({ kind: 'تشفير خارج الخطة', name: x.itemName, by: x.supervisorName, reason: x.outsidePlanReason, at: x.createdAt })),
      ...(state.floorTransfers || []).filter((x) => x.outsidePlanReason && String(x.date || '').slice(0, 10) === todayISO()).map((x) => ({ kind: 'إنزال خارج الخطة', name: x.itemName || x.carrierName, by: x.sentByName, reason: x.outsidePlanReason, at: x.sentAt })),
    ];

    mc.innerHTML = `
      <div class="panel" style="margin-bottom:12px">
        <div class="panel-header" style="flex-wrap:wrap;gap:8px">
          <div style="flex:1;min-width:190px">
            <h3 class="panel-title">📋 أوامر التشفير والإنزال المعتمدة</h3>
            <div class="muted" style="font-size:12px">اختر الفاتورة المستلمة ← اضغط على أسماء البنود (بدون صورة أو أسعار) ← اكتب الكمية يدوياً</div>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button type="button" class="btn btn-outline btn-sm" id="do-print-btn">🖨 PDF</button>
            <button type="button" class="btn btn-outline btn-sm" id="do-home-btn">← الرئيسية</button>
          </div>
        </div>
        <div class="panel-body" style="padding:10px 12px">
          <div class="sub-tabs" style="margin:0">
            ${tabs.map((t) => `<button type="button" class="sub-tab-btn ${dispatchOrderState.tab === t.id ? 'active' : ''}" data-do-tab="${t.id}">${esc(t.label)}</button>`).join('')}
          </div>
        </div>
      </div>

      ${exceptionsToday.length ? `
        <div class="notice-box" style="margin-bottom:12px;background:#fef2f2;border-color:#fecaca;color:#991b1b">
          <strong>⚠ استثناءات اليوم خارج الخطة المعتمدة (${fmtNum(exceptionsToday.length)}):</strong>
          <div style="margin-top:4px;font-size:12px">
            ${exceptionsToday.slice(0, 5).map((ex) => `<div>• <strong>${esc(ex.kind)}:</strong> ${esc(ex.name)} — ${esc(ex.by)} (السبب: ${esc(ex.reason)})</div>`).join('')}
          </div>
        </div>` : ''}

      <div id="do-body"></div>
    `;

    mc.querySelector('#do-home-btn').onclick = () => go('home');
    mc.querySelectorAll('[data-do-tab]').forEach((b) => {
      b.onclick = () => {
        dispatchOrderState.tab = b.dataset.doTab;
        if (b.dataset.doTab !== 'invoices') dispatchOrderState.openedInvId = '';
        renderDispatchOrdersScreen(mc);
      };
    });
    mc.querySelector('#do-print-btn').onclick = () => {
      const sheet = document.getElementById('print-sheet');
      const printable = [...appCoding, ...appFloor, ...pendApp];
      sheet.innerHTML = `
        <div class="print-doc-header">
          <div class="print-brand"><img src="assets/logo.png" class="print-logo" /><div><h2>مركز فرصة للتخفيضات</h2><div>خطة أوامر التشفير والإنزال المعتمدة — ${esc(todayISO())}</div></div></div>
          <div class="print-meta"><div>للتشفير: <strong>${fmtNum(appCoding.length)}</strong></div><div>للإنزال: <strong>${fmtNum(appFloor.length)}</strong></div></div>
        </div>
        <table class="print-table"><thead><tr><th>#</th><th>الصنف / الفاتورة</th><th>القسم</th><th>المسار</th><th>الكمية</th><th>المنجز</th><th>الحالة</th></tr></thead>
        <tbody>${printable.map((x, i) => `<tr>
          <td>${x.urgent ? '🔥 ' : ''}${i + 1}</td>
          <td>${esc(x.itemName || '—')}${x.invoiceNo ? `<br><small>فاتورة: ${esc(x.invoiceNo)} — ${esc(x.supplierName || '')}</small>` : '<br><small>بضاعة قديمة / يدوي</small>'}</td>
          <td>${esc(x.groupName || '—')}</td>
          <td>${esc((DISPATCH_PATH_META[x.path] || DISPATCH_PATH_META.both).label)}</td>
          <td>${fmtNum(x.targetQty)}</td>
          <td>تشفير: ${fmtNum(x.codedQty || 0)} · إنزال: ${fmtNum(x.dispatchedQty || 0)}</td>
          <td>${esc((DISPATCH_STATUS_META[x.status] || DISPATCH_STATUS_META.pending_approval).label)}</td>
        </tr>`).join('')}</tbody></table>`;
      document.title = `أوامر_التشفير_والإنزال_${todayISO()}`;
      setTimeout(() => window.print(), 120);
    };

    const body = mc.querySelector('#do-body');
    const allGroups = getGroups();

    if (dispatchOrderState.tab === 'invoices') {
      if (dispatchOrderState.openedInvId) {
        const inv = recInvs.find((i) => i.id === dispatchOrderState.openedInvId);
        if (!inv) { dispatchOrderState.openedInvId = ''; return renderDispatchOrdersScreen(mc); }
        const plainLines = getInvoicePlainDispatchLines(inv);
        const canPrep = hasPerm('invoice_photo');
        body.innerHTML = `
          <div class="panel">
            <div class="panel-header" style="flex-wrap:wrap;gap:8px">
              <div>
                <h3 class="panel-title">📁 ${esc(inv.supplierName)}</h3>
                <div class="muted" style="font-size:12px">فاتورة ${esc(inv.invoiceNo)} · ${esc(inv.date || '')} · <strong>${fmtNum(plainLines.length)}</strong> بند جاهز</div>
              </div>
              <div style="display:flex;gap:6px;flex-wrap:wrap">
                ${canPrep ? `<button type="button" class="btn btn-success btn-sm" id="doi-prep">✨ تجهيز / تعديل البنود</button>` : ''}
                <button type="button" class="btn btn-outline btn-sm" id="doi-back">← كل الفواتير</button>
              </div>
            </div>
            <div class="panel-body">
              ${!plainLines.length
                ? `<div class="empty-state" style="padding:18px">لم تُجهّز أسماء البنود لهذه الفاتورة بعد.<div class="muted" style="font-size:12px;margin-top:6px">حرصاً على سرية الفاتورة لا تظهر صورتها هنا — يجهّز أمين المخزن/المصوّر أسماء البنود فقط من داخل الفاتورة لتظهر هنا كأزرار قابلة للضغط.</div></div>`
                : `
                  <div class="form-grid-2" style="margin-bottom:12px">
                    <div class="input-group">
                      <label for="doi-path">المسار</label>
                      <select id="doi-path" class="form-control">
                        <option value="both">تشفير أولاً ← ثم إنزال للصالة</option>
                        <option value="floor">إنزال للصالة فقط</option>
                        <option value="coding">تشفير فقط</option>
                      </select>
                    </div>
                    <div class="input-group" style="justify-content:center">
                      <label style="display:flex;align-items:center;gap:8px;cursor:pointer;margin-top:18px">
                        <input type="checkbox" id="doi-urgent" style="width:18px;height:18px;accent-color:var(--brand-red)" />
                        <span style="font-weight:800;color:#b91c1c">🔥 أولوية عاجلة</span>
                      </label>
                    </div>
                  </div>
                  <div class="muted" style="font-size:12px;margin-bottom:8px">اضغط على البند المطلوب واكتب <strong>الكمية يدوياً</strong> (بدون إظهار أي صورة أو سعر):</div>
                  <div style="display:flex;flex-direction:column;gap:8px">
                    ${plainLines.map((ln, idx) => `
                      <div class="do-line-row" data-doi-row="${idx}">
                        <input type="checkbox" class="doi-chk" data-doi-i="${idx}" style="width:19px;height:19px;accent-color:var(--brand-red);flex-shrink:0" />
                        <div class="do-line-name">${esc(ln.name)}</div>
                        <input type="number" min="1" step="1" inputmode="numeric" placeholder="الكمية" class="form-control tabular doi-qty" data-doi-q="${idx}" style="width:86px;height:36px;padding:4px 6px;font-weight:800;flex-shrink:0" />
                      </div>`).join('')}
                  </div>
                  <button type="button" class="btn btn-primary btn-lg" id="doi-submit" style="width:100%;margin-top:14px">${canApprove ? '✓ اعتماد وإرسال البنود المختارة' : 'رفع البنود المختارة للاعتماد'}</button>
                `}
            </div>
          </div>`;

        body.querySelector('#doi-back').onclick = () => { dispatchOrderState.openedInvId = ''; renderDispatchOrdersScreen(mc); };
        const pBtn = body.querySelector('#doi-prep');
        if (pBtn) pBtn.onclick = () => openPrepareDispatchLinesModal(inv, () => renderDispatchOrdersScreen(mc));
        body.querySelectorAll('[data-doi-row]').forEach((rowEl) => {
          const chk = rowEl.querySelector('.doi-chk');
          const qtyInp = rowEl.querySelector('.doi-qty');
          rowEl.onclick = (e) => {
            if (e.target === qtyInp || e.target === chk) return;
            chk.checked = !chk.checked;
            rowEl.classList.toggle('selected', chk.checked);
            if (chk.checked) qtyInp.focus();
          };
          chk.onchange = () => rowEl.classList.toggle('selected', chk.checked);
          qtyInp.oninput = () => {
            if (Number(qtyInp.value) > 0 && !chk.checked) {
              chk.checked = true;
              rowEl.classList.add('selected');
            }
          };
        });
        const subBtn = body.querySelector('#doi-submit');
        if (subBtn) subBtn.onclick = async () => {
          const checked = [...body.querySelectorAll('.doi-chk:checked')];
          if (!checked.length) { toast('اضغط على بند واحد على الأقل لاختياره', 'warning'); return; }
          const picked = [];
          for (const ch of checked) {
            const idx = Number(ch.dataset.doiI);
            const ln = plainLines[idx];
            const qInp = body.querySelector(`[data-doi-q="${idx}"]`);
            const tQty = Math.floor(Number(qInp?.value || 0));
            if (!tQty || tQty <= 0) {
              toast(`اكتب الكمية يدوياً للبند «${ln.name}»`, 'warning');
              if (qInp) qInp.focus();
              return;
            }
            picked.push({ ln, tQty });
          }
          const path = body.querySelector('#doi-path').value || 'both';
          const urgent = Boolean(body.querySelector('#doi-urgent').checked);
          const now = new Date().toISOString();
          let prio = nextDispatchPriority();
          const st = canApprove ? (path === 'floor' ? 'approved_floor' : 'approved_coding') : 'pending_approval';
          for (const { ln, tQty } of picked) {
            state.dispatchOrders.push({
              id: uid('ord'),
              source: 'invoice',
              invoiceId: inv.id,
              invoiceNo: inv.invoiceNo || '',
              supplierName: inv.supplierName || '',
              itemId: ln.id || '',
              itemName: ln.name,
              groupId: ln.groupId || inv.groupId || '',
              groupName: ln.groupName || inv.groupName || '',
              photo: '',
              targetQty: tQty,
              codedQty: 0,
              dispatchedQty: 0,
              path,
              urgent,
              priorityOrder: prio++,
              status: st,
              note: '',
              requestedById: currentUser?.id || '',
              requestedByName: currentUser?.name || '',
              approvedById: canApprove ? (currentUser?.id || '') : '',
              approvedByName: canApprove ? (currentUser?.name || '') : '',
              approvedAt: canApprove ? now : '',
              createdAt: now,
              updatedAt: now,
            });
          }
          queueOp(`أمر تشفير/إنزال (${picked.length} بند) من فاتورة ${inv.invoiceNo}`);
          await persistState();
          dispatchOrderState.openedInvId = '';
          dispatchOrderState.tab = canApprove ? (path === 'floor' ? 'floor' : 'coding') : 'pending';
          toast(canApprove ? `تم اعتماد وإرسال ${fmtNum(picked.length)} بنود للتنفيذ ✓` : `تم رفع طلب ${fmtNum(picked.length)} بنود بانتظار الاعتماد`, 'success');
          renderDispatchOrdersScreen(mc);
        };
        return;
      }

      if (!recInvs.length) {
        body.innerHTML = `<div class="panel"><div class="empty-state">لا توجد فواتير مستلمة في المخازن حالياً.</div></div>`;
        return;
      }
      body.innerHTML = `
        <div class="do-folders-grid">
          ${recInvs.map((inv) => {
            const cnt = getInvoicePlainDispatchLines(inv).length;
            return `<button type="button" class="do-folder-card" data-do-openinv="${esc(inv.id)}">
              <span class="hm-icon ${cnt ? 'emerald' : 'slate'}" style="width:44px;height:44px;border-radius:14px">${OPS_ICONS.receive}</span>
              <span class="do-folder-sup">${esc(inv.supplierName)}</span>
              <span class="badge badge-neutral tabular">${esc(inv.invoiceNo)}</span>
              <span class="muted tabular" style="font-size:11px">${esc(inv.date || '')}</span>
              <span class="badge ${cnt ? 'badge-success' : 'badge-warning'}">${cnt ? `${fmtNum(cnt)} بند جاهز` : 'بانتظار تجهيز البنود'}</span>
            </button>`;
          }).join('')}
        </div>`;
      body.querySelectorAll('[data-do-openinv]').forEach((b) => {
        b.onclick = () => { dispatchOrderState.openedInvId = b.dataset.doOpeninv; renderDispatchOrdersScreen(mc); };
      });
      return;
    }

    if (dispatchOrderState.tab === 'manual') {
      const invOpts = (state.invoices || []).filter((i) => invStatus(i) === 'received').slice(0, 60);
      body.innerHTML = `
        <div class="panel">
          <div class="panel-header">
            <div>
              <h3 class="panel-title">+ إضافة صنف قديم / بدون فاتورة (أو طلب سريع)</h3>
              <div class="muted" style="font-size:12px">مناسب للبضاعة المخزّنة قبل استخدام التطبيق أو أي طلب تشفير/إنزال مباشر</div>
            </div>
          </div>
          <div class="panel-body">
            <form id="do-man-form" class="form-grid-2">
              <div class="input-group">
                <label for="dom-name">اسم الصنف / الوصف *</label>
                <input id="dom-name" class="form-control" placeholder="مثال: كراتين فناجين قديمة / ملابس شتوي..." value="${esc(manualOrderDraft.itemName)}" required />
              </div>
              <div class="input-group">
                <label for="dom-qty">الكمية المطلوبة *</label>
                <input id="dom-qty" type="number" min="1" step="1" class="form-control tabular" value="${esc(manualOrderDraft.qty)}" required />
              </div>
              <div class="input-group">
                <label for="dom-path">المسار المطلوب</label>
                <select id="dom-path" class="form-control">
                  <option value="both" ${manualOrderDraft.path === 'both' ? 'selected' : ''}>تشفير أولاً ← ثم إنزال للصالة</option>
                  <option value="floor" ${manualOrderDraft.path === 'floor' ? 'selected' : ''}>إنزال للصالة فقط</option>
                  <option value="coding" ${manualOrderDraft.path === 'coding' ? 'selected' : ''}>تشفير فقط</option>
                </select>
              </div>
              <div class="input-group">
                <label for="dom-grp">القسم / المجموعة (اختياري)</label>
                <select id="dom-grp" class="form-control">
                  <option value="">— غير محدد —</option>
                  ${allGroups.map((g) => `<option value="${esc(g.id)}" ${manualOrderDraft.groupId === g.id ? 'selected' : ''}>${esc(g.no)} - ${esc(g.name)}</option>`).join('')}
                </select>
              </div>
              <div class="input-group">
                <label for="dom-inv">رقم الفاتورة إن وُجد (اختياري)</label>
                <input id="dom-inv" list="dom-inv-list" class="form-control" placeholder="اتركه فارغاً للبضاعة القديمة" value="${esc(manualOrderDraft.invoiceNo)}" />
                <datalist id="dom-inv-list">${invOpts.map((i) => `<option value="${esc(i.invoiceNo)}">${esc(i.supplierName)}</option>`).join('')}</datalist>
              </div>
              <div class="input-group">
                <label for="dom-sup">المورد (اختياري)</label>
                <input id="dom-sup" class="form-control" placeholder="اسم المورد إن عُرف" value="${esc(manualOrderDraft.supplierName)}" />
              </div>
              <div class="input-group form-full">
                <label>صورة الصنف (اختياري لكن مفضّل للتعرف السريع)</label>
                <div class="photo-box" style="display:flex;align-items:center;gap:12px;flex-wrap:wrap">
                  ${manualOrderDraft.photo ? `<img src="${esc(manualOrderDraft.photo)}" data-zoom="${esc(manualOrderDraft.photo)}" style="width:76px;height:76px;border-radius:10px;object-fit:cover;cursor:zoom-in" />` : `<div class="muted" style="font-size:12px">أضف صورة إن لم يكن الصنف مسجلاً في التطبيق</div>`}
                  <div style="display:flex;gap:8px;flex-wrap:wrap">
                    <label class="file-btn primary">📷 كاميرا<input type="file" accept="image/*" capture="environment" id="dom-cam" /></label>
                    <label class="file-btn">من المعرض<input type="file" accept="image/*" id="dom-file" /></label>
                    ${manualOrderDraft.photo ? `<button type="button" class="btn btn-danger-outline btn-sm" id="dom-del-ph">حذف</button>` : ''}
                  </div>
                </div>
              </div>
              <div class="input-group">
                <label for="dom-note">ملاحظة (اختياري)</label>
                <input id="dom-note" class="form-control" placeholder="أي توضيح..." value="${esc(manualOrderDraft.note)}" />
              </div>
              <div class="input-group" style="justify-content:center">
                <label style="display:flex;align-items:center;gap:8px;cursor:pointer;margin-top:18px">
                  <input type="checkbox" id="dom-urgent" ${manualOrderDraft.urgent ? 'checked' : ''} style="width:18px;height:18px;accent-color:var(--brand-red)" />
                  <span style="font-weight:800;color:#b91c1c">🔥 أولوية عاجلة</span>
                </label>
              </div>
              <div class="form-full">
                <button type="submit" class="btn btn-primary btn-lg" style="width:100%">${canApprove ? '✓ إضافة واعتماد فوراً' : 'رفع الطلب للاعتماد'}</button>
              </div>
            </form>
          </div>
        </div>`;

      bindZoom(body);
      body.querySelector('#dom-name').oninput = (e) => { manualOrderDraft.itemName = e.target.value; };
      body.querySelector('#dom-qty').oninput = (e) => { manualOrderDraft.qty = e.target.value; };
      body.querySelector('#dom-path').onchange = (e) => { manualOrderDraft.path = e.target.value; };
      body.querySelector('#dom-grp').onchange = (e) => { manualOrderDraft.groupId = e.target.value; };
      body.querySelector('#dom-inv').oninput = (e) => { manualOrderDraft.invoiceNo = e.target.value; };
      body.querySelector('#dom-sup').oninput = (e) => { manualOrderDraft.supplierName = e.target.value; };
      body.querySelector('#dom-note').oninput = (e) => { manualOrderDraft.note = e.target.value; };
      body.querySelector('#dom-urgent').onchange = (e) => { manualOrderDraft.urgent = e.target.checked; };
      const onP = async (e) => { const f = e.target.files?.[0]; if (!f) return; manualOrderDraft.photo = await compressImg(f, 900, 0.78); renderDispatchOrdersScreen(mc); };
      body.querySelector('#dom-cam').onchange = onP;
      body.querySelector('#dom-file').onchange = onP;
      const dp = body.querySelector('#dom-del-ph');
      if (dp) dp.onclick = () => { manualOrderDraft.photo = ''; renderDispatchOrdersScreen(mc); };
      body.querySelector('#do-man-form').onsubmit = async (e) => {
        e.preventDefault();
        const itemName = (manualOrderDraft.itemName || '').trim();
        const qty = Math.max(1, Math.floor(Number(manualOrderDraft.qty)));
        if (!itemName) { toast('اكتب اسم الصنف', 'warning'); return; }
        const grp = manualOrderDraft.groupId ? getGroupById(manualOrderDraft.groupId) : null;
        const path = manualOrderDraft.path || 'both';
        const now = new Date().toISOString();
        const st = canApprove ? (path === 'floor' ? 'approved_floor' : 'approved_coding') : 'pending_approval';
        state.dispatchOrders.push({
          id: uid('ord'),
          source: 'manual',
          invoiceId: '',
          invoiceNo: (manualOrderDraft.invoiceNo || '').trim(),
          supplierName: (manualOrderDraft.supplierName || '').trim(),
          itemId: '',
          itemName,
          groupId: grp ? grp.id : '',
          groupName: grp ? `${grp.no} - ${grp.name}` : '',
          photo: manualOrderDraft.photo || '',
          targetQty: qty,
          codedQty: 0,
          dispatchedQty: 0,
          path,
          urgent: Boolean(manualOrderDraft.urgent),
          priorityOrder: nextDispatchPriority(),
          status: st,
          note: (manualOrderDraft.note || '').trim(),
          requestedById: currentUser?.id || '',
          requestedByName: currentUser?.name || '',
          approvedById: canApprove ? (currentUser?.id || '') : '',
          approvedByName: canApprove ? (currentUser?.name || '') : '',
          approvedAt: canApprove ? now : '',
          createdAt: now,
          updatedAt: now,
        });
        manualOrderDraft.itemName = '';
        manualOrderDraft.qty = '1';
        manualOrderDraft.invoiceNo = '';
        manualOrderDraft.supplierName = '';
        manualOrderDraft.note = '';
        manualOrderDraft.urgent = false;
        manualOrderDraft.photo = '';
        queueOp(`أمر تشفير/إنزال يدوي: ${itemName} (${qty})`);
        await persistState();
        dispatchOrderState.tab = canApprove ? (path === 'floor' ? 'floor' : 'coding') : 'pending';
        toast(canApprove ? 'تمت الإضافة والاعتماد فوراً ✓' : 'تم رفع الطلب بانتظار الاعتماد ✓', 'success');
        renderDispatchOrdersScreen(mc);
      };
      return;
    }

    const listMap = { pending: pendApp, coding: appCoding, floor: appFloor, done: doneList };
    const shown = listMap[dispatchOrderState.tab] || [];
    if (!shown.length) {
      body.innerHTML = `<div class="panel"><div class="empty-state">لا توجد أوامر في هذا القسم حالياً.</div></div>`;
      return;
    }
    body.innerHTML = `<div style="display:flex;flex-direction:column;gap:10px">
      ${shown.map((o, idx) => {
        const pm = DISPATCH_PATH_META[o.path] || DISPATCH_PATH_META.both;
        const sm = DISPATCH_STATUS_META[o.status] || DISPATCH_STATUS_META.pending_approval;
        const canDel = canDeleteRecords() || canApprove || (o.status === 'pending_approval' && o.requestedById === currentUser?.id);
        return `<div class="panel" style="${o.urgent ? 'border-color:#fca5a5;' : ''}">
          <div class="panel-body" style="padding:12px;display:flex;gap:12px;flex-wrap:wrap;align-items:center">
            ${o.photo ? `<img src="${esc(o.photo)}" data-zoom="${esc(o.photo)}" style="width:64px;height:64px;border-radius:10px;object-fit:cover;cursor:zoom-in;flex-shrink:0" />` : `<div class="item-thumb-ph" style="width:64px;height:64px;font-size:10px;flex-shrink:0">${o.source === 'manual' ? 'يدوي' : 'بدون'}</div>`}
            <div style="flex:1;min-width:200px">
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                <span class="badge badge-neutral tabular">#${idx + 1}</span>
                ${o.urgent ? `<span class="badge badge-red">🔥 عاجل</span>` : ''}
                <strong style="font-size:15px">${esc(o.itemName)}</strong>
                <span class="badge ${pm.cls}">${esc(pm.label)}</span>
                <span class="badge ${sm.cls}">${esc(sm.label)}</span>
              </div>
              <div class="muted" style="font-size:12px;margin-top:4px">
                ${o.invoiceNo ? `فاتورة <strong>${esc(o.invoiceNo)}</strong>${o.supplierName ? ` — ${esc(o.supplierName)}` : ''}` : '<strong>بضاعة قديمة / إدخال يدوي</strong>'}
                ${o.groupName ? ` · ${esc(o.groupName)}` : ''}
                · الكمية المطلوبة: <strong class="tabular">${fmtNum(o.targetQty)}</strong>
                ${(o.path === 'coding' || o.path === 'both') ? ` · مشفّر: <strong class="tabular">${fmtNum(o.codedQty || 0)}/${fmtNum(o.targetQty)}</strong>` : ''}
                ${(o.path === 'floor' || o.path === 'both') ? ` · مُنزَل: <strong class="tabular">${fmtNum(o.dispatchedQty || 0)}/${fmtNum(o.targetQty)}</strong>` : ''}
              </div>
              <div class="muted" style="font-size:11px;margin-top:2px">رفعه: ${esc(o.requestedByName || '—')}${o.approvedByName ? ` · اعتمده: <strong>${esc(o.approvedByName)}</strong>` : ''}${o.note ? ` · ملاحظة: ${esc(o.note)}` : ''}</div>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
              ${canApprove && o.status === 'pending_approval' ? `
                <button type="button" class="btn btn-success btn-sm" data-do-app="${esc(o.id)}">✓ اعتماد</button>
                <button type="button" class="btn btn-danger-outline btn-xs" data-do-rej="${esc(o.id)}">✕ رفض</button>` : ''}
              ${canApprove && (o.status === 'approved_coding' || o.status === 'approved_floor') ? `
                <button type="button" class="btn btn-outline btn-xs" data-do-up="${esc(o.id)}" title="رفع الأولوية">↑</button>
                <button type="button" class="btn btn-outline btn-xs" data-do-dn="${esc(o.id)}" title="خفض الأولوية">↓</button>
                <button type="button" class="btn btn-outline btn-xs" data-do-urg="${esc(o.id)}">${o.urgent ? 'إلغاء عاجل' : '🔥 عاجل'}</button>` : ''}
              ${o.status === 'approved_coding' && hasPerm('daily_coding') ? `<button type="button" class="btn btn-primary btn-xs" data-do-gocode="${esc(o.id)}">بدء التشفير ←</button>` : ''}
              ${o.status === 'approved_floor' && hasPerm('floor_dispatch') ? `<button type="button" class="btn btn-primary btn-xs" data-do-gofl="${esc(o.id)}">تسليم للصالة ←</button>` : ''}
              ${canDel ? `<button type="button" class="btn btn-danger-outline btn-xs" data-do-del="${esc(o.id)}">🗑</button>` : ''}
            </div>
          </div>
        </div>`;
      }).join('')}
    </div>`;

    bindZoom(body);
    body.querySelectorAll('[data-do-app]').forEach((b) => {
      b.onclick = async () => {
        const o = state.dispatchOrders.find((x) => x.id === b.dataset.doApp);
        if (!o) return;
        const now = new Date().toISOString();
        o.status = o.path === 'floor' ? 'approved_floor' : 'approved_coding';
        o.approvedById = currentUser?.id || '';
        o.approvedByName = currentUser?.name || '';
        o.approvedAt = now;
        o.updatedAt = now;
        queueOp(`اعتماد أمر: ${o.itemName}`);
        await persistState();
        toast(`تم اعتماد «${o.itemName}» وإرساله للتنفيذ ✓`, 'success');
        renderDispatchOrdersScreen(mc);
      };
    });
    body.querySelectorAll('[data-do-rej]').forEach((b) => {
      b.onclick = async () => {
        const o = state.dispatchOrders.find((x) => x.id === b.dataset.doRej);
        if (!o) return;
        o.status = 'rejected';
        o.updatedAt = new Date().toISOString();
        queueOp(`رفض أمر: ${o.itemName}`);
        await persistState();
        toast('تم رفض الطلب', 'warning');
        renderDispatchOrdersScreen(mc);
      };
    });
    body.querySelectorAll('[data-do-urg]').forEach((b) => {
      b.onclick = async () => {
        const o = state.dispatchOrders.find((x) => x.id === b.dataset.doUrg);
        if (!o) return;
        o.urgent = !o.urgent;
        o.updatedAt = new Date().toISOString();
        await persistState();
        renderDispatchOrdersScreen(mc);
      };
    });
    const swapPrio = async (id, dir) => {
      const idx = shown.findIndex((x) => x.id === id);
      const swapIdx = idx + dir;
      if (idx < 0 || swapIdx < 0 || swapIdx >= shown.length) return;
      const a = shown[idx], b = shown[swapIdx];
      const pa = Number(a.priorityOrder || (idx + 1));
      const pb = Number(b.priorityOrder || (swapIdx + 1));
      a.priorityOrder = pa === pb ? pb + dir : pb;
      b.priorityOrder = pa === pb ? pa : pa;
      a.updatedAt = b.updatedAt = new Date().toISOString();
      await persistState();
      renderDispatchOrdersScreen(mc);
    };
    body.querySelectorAll('[data-do-up]').forEach((b) => { b.onclick = () => swapPrio(b.dataset.doUp, -1); });
    body.querySelectorAll('[data-do-dn]').forEach((b) => { b.onclick = () => swapPrio(b.dataset.doDn, 1); });
    body.querySelectorAll('[data-do-gocode]').forEach((b) => {
      b.onclick = () => {
        const o = state.dispatchOrders.find((x) => x.id === b.dataset.doGocode);
        if (o) {
          dailyCodingDraft.itemName = o.itemName;
          dailyCodingDraft.qty = String(Math.max(1, Number(o.targetQty || 1) - Number(o.codedQty || 0)));
          dailyCodingDraft.linkedOrderId = o.id;
        }
        go('daily-coding');
      };
    });
    body.querySelectorAll('[data-do-gofl]').forEach((b) => {
      b.onclick = () => {
        const o = state.dispatchOrders.find((x) => x.id === b.dataset.doGofl);
        if (o) {
          floorTransferDraft.itemName = o.itemName;
          floorTransferDraft.qtySent = String(Math.max(1, Number(o.targetQty || 1) - Number(o.dispatchedQty || 0)));
          floorTransferDraft.groupId = o.groupId || '';
          if (o.photo) floorTransferDraft.photo = o.photo;
          floorTransferDraft.linkedOrderId = o.id;
        }
        floorTransferState.tab = 'dispatch';
        go('floor-transfers');
      };
    });
    body.querySelectorAll('[data-do-del]').forEach((b) => {
      b.onclick = async () => {
        const id = b.dataset.doDel;
        if (!confirm('هل تريد حذف هذا الأمر نهائياً؟')) return;
        state.dispatchOrders = (state.dispatchOrders || []).filter((x) => x.id !== id);
        if (!Array.isArray(state.deletedDispatchOrderIds)) state.deletedDispatchOrderIds = [];
        if (!state.deletedDispatchOrderIds.includes(id)) state.deletedDispatchOrderIds.push(id);
        queueOp('حذف أمر تشفير/إنزال');
        await persistState();
        toast('تم حذف الأمر', 'info');
        renderDispatchOrdersScreen(mc);
      };
    });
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

    // Auto-pull latest shared data from Supabase, custom syncUrl, or local LAN server
    const canTrySync = () => !simOffline && getActiveSyncMode() !== 'none' && (isOnline() || getActiveSyncMode() === 'local-lan');
    if (canTrySync()) {
      if (state.syncQueue.length > 0) {
        pushSyncToServer(true).then(() => { if (currentUser && !isEditingForm()) { renderTopNav(); renderMain(); } });
      } else {
        pullSyncFromServer(false);
      }
    }

    // Keep phones automatically in sync when app returns to foreground or periodically
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && canTrySync()) {
        if (state.syncQueue.length > 0) pushSyncToServer(true);
        else pullSyncFromServer(false);
      }
    });
    const syncPollMs = getActiveSyncMode() === 'local-lan' ? 10000 : 30000;
    setInterval(() => {
      if (document.visibilityState === 'visible' && canTrySync() && !syncInFlight) {
        if (state.syncQueue.length > 0) pushSyncToServer(true);
        else pullSyncFromServer(false);
      }
    }, syncPollMs);
    // Live timer updater (updates elapsed wait badges in place without touching forms)
    setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      document.querySelectorAll('[data-live-timer]').forEach((el) => {
        const iso = el.dataset.liveTimer;
        if (!iso) return;
        const prefix = el.dataset.livePrefix || '';
        el.textContent = `${prefix}${fmtElapsed(iso)}`;
        if (el.classList.contains('timer-pill')) {
          el.classList.remove('ok', 'warn', 'urgent');
          el.classList.add(elapsedLevel(iso));
        }
      });
    }, 30000);

    const lvBadge = document.getElementById('login-version-badge');
    const avBadge = document.getElementById('app-version-badge');
    if (lvBadge) lvBadge.textContent = `v${APP_VERSION}`;
    if (avBadge) avBadge.textContent = `v${APP_VERSION}`;
    const lUpdBtn = document.getElementById('login-update-btn');
    const aUpdBtn = document.getElementById('app-update-btn');
    if (lUpdBtn) lUpdBtn.onclick = () => forceAppUpdate(false);
    if (aUpdBtn) aUpdBtn.onclick = () => forceAppUpdate(false);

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
          if (document.visibilityState === 'visible' && navigator.onLine) {
            reg.update().catch(() => {});
            checkServerVersion();
          }
        });
      }).catch(() => {});
    }
    setTimeout(() => checkServerVersion(), 1500);
    setInterval(() => {
      if (document.visibilityState === 'visible' && navigator.onLine) {
        checkServerVersion();
        maybeRunPendingAutoUpdate();
      }
    }, 120000);
    setTimeout(() => sendPresenceHeartbeat(true), 3000);
    setInterval(() => {
      if (document.visibilityState === 'visible' && currentUser && navigator.onLine) {
        sendPresenceHeartbeat(false);
      }
    }, 60000);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && currentUser && navigator.onLine) {
        schedulePresenceUpdate();
      }
    });
    document.addEventListener('click', (ev) => {
      const btn = ev.target && ev.target.closest ? ev.target.closest('[data-wa-kind]') : null;
      if (!btn) return;
      ev.preventDefault();
      ev.stopPropagation();
      const kind = btn.dataset.waKind;
      const id = btn.dataset.waId;
      if (kind === 'invoice') {
        const inv = (state.invoices || []).find((x) => x.id === id);
        if (!inv) return;
        const txt = `📄 فاتورة رقم: ${inv.invoiceNo || ''}\nالمورد: ${inv.supplierName || ''}${inv.date ? `\nالتاريخ: ${inv.date}` : ''}${inv.cartonCount ? `\nعدد الكراتين: ${inv.cartonCount}` : ''}`;
        shareImageToWhatsApp({ imgUrl: inv.photo || '', title: `فاتورة ${inv.invoiceNo || ''}`, text: txt });
      } else if (kind === 'item') {
        const it = (state.items || []).find((x) => x.id === id);
        if (!it) return;
        const inv = (state.invoices || []).find((x) => x.id === it.invoiceId);
        const grp = getGroupLabel(it);
        const txt = `📦 صنف #${it.itemNo || ''}: ${it.name || ''}${inv ? `\nالمورد: ${inv.supplierName || ''} · فاتورة: ${inv.invoiceNo || ''}` : ''}${grp ? `\nالمجموعة: ${grp}` : ''}\nالكمية الواصلة: ${fmtNum(it.initialQty || 0)} · المتبقي: ${fmtNum(it.remainingQty || 0)}`;
        shareImageToWhatsApp({ imgUrl: it.photo || '', title: it.name || 'صنف', text: txt });
      } else if (kind === 'requested') {
        const rq = (state.requestedItems || []).find((x) => x.id === id);
        if (!rq) return;
        const stLbl = reqStatusOf(rq) === 'done' ? 'تم التوفير ✓' : (reqStatusOf(rq) === 'unavailable' ? 'غير متوفرة في المخازن' : 'قيد الطلب');
        const txt = `🛒 صنف مطلوب: ${rq.name || ''}\nالمجموعة: ${getGroupLabel(rq) || rq.section || '—'}\nالكمية: ${fmtNum(rq.qty || 1)}\nالحالة: ${stLbl}${rq.note ? `\nملاحظة: ${rq.note}` : ''}`;
        shareImageToWhatsApp({ imgUrl: rq.photo || '', title: rq.name || 'صنف مطلوب', text: txt });
      } else if (kind === 'barcode') {
        const bc = (state.barcodeQueue || []).find((x) => x.id === id);
        if (!bc) return;
        const txt = `🏷 باركود: ${bc.barcode || ''}${bc.name ? `\nالصنف: ${bc.name}` : ''}${bc.price ? `\nالسعر: ${bc.price}` : ''}${bc.empFingerprint ? `\n🪪 بصمة الموظف: ${bc.empFingerprint}` : ''}`;
        shareImageToWhatsApp({ imgUrl: bc.photo || '', title: bc.name || bc.barcode || 'باركود', text: txt });
      }
    });
    window.addEventListener('online', async () => {
      updateNetUI();
      checkServerVersion();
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
    document.getElementById('sync-status-btn').onclick = async () => {
      if (state.syncQueue.length > 0 && (isOnline() || getActiveSyncMode() === 'local-lan') && !simOffline) {
        toast('جاري رفع العمليات المعلّقة الآن...', 'warning');
        await pushSyncToServer(false);
        return;
      }
      if (hasPerm('manage_users')) { usersPermsTab = 'permissions'; go('users-perms'); return; }
      if ((isOnline() || getActiveSyncMode() === 'local-lan') && !simOffline && getActiveSyncMode() !== 'none') {
        toast('جاري التحقق من آخر التحديثات...', 'warning');
        const ok = await pullSyncFromServer(true);
        toast(ok ? 'متصل ومحدّث بآخر البيانات ✓' : 'تعذر التحديث الآن — تحقق من الإنترنت', ok ? 'success' : 'error');
      } else {
        toast('وضع بدون إنترنت — الحفظ محلياً وسيتم الرفع عند عودة الاتصال', 'warning');
      }
    };

    // Support direct Hall TV Display launch: ?display=stars (read-only, auto-synced)
    let isStarsKiosk = false;
    try {
      const sp = new URLSearchParams(location.search);
      if (sp.get('display') === 'stars') isStarsKiosk = true;
    } catch {}
    if (isStarsKiosk) {
      openStarsDisplay('all');
      if (isOnline() && getActiveSyncMode() !== 'none') pullSyncFromServer(false).then(() => renderStarsDisplayContent());
    }

    const saved = localStorage.getItem(SESSION_KEY);
    if (saved) {
      const u = state.users.find((x) => x.id === saved && x.active);
      if (u) { currentUser = u; showApp(); }
    }
    updateNetUI();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
