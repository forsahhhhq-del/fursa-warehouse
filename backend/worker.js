/**
 * مركز فرصة للتخفيضات — خادم المزامنة المشتركة بين أجهزة الموظفين
 * Cloudflare Workers + D1 (مجاني وسريع)
 *
 * نقاط الوصول:
 *   GET  /health  -> فحص حالة الخادم
 *   GET  /sync    -> جلب أحدث نسخة محفوظة من البيانات
 *   POST /sync    -> رفع العمليات المعلقة ودمجها وحفظ النسخة المحدثة وإرجاعها
 */

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...CORS_HEADERS },
  });
}

function mergeById(serverArr = [], clientArr = []) {
  const map = new Map();
  for (const item of serverArr) {
    if (item && item.id) map.set(item.id, item);
  }
  for (const item of clientArr) {
    if (!item || !item.id) continue;
    const prev = map.get(item.id);
    if (!prev) {
      map.set(item.id, item);
    } else {
      // Keep whichever record has the newer timestamp, or merge item quantities safely
      const tPrev = String(prev.updatedAt || prev.createdAt || '');
      const tNew = String(item.updatedAt || item.createdAt || '');
      if (tNew >= tPrev) {
        map.set(item.id, item);
      }
    }
  }
  return [...map.values()];
}

function mergeInvoices(serverArr = [], clientArr = []) {
  const map = new Map();
  for (const inv of serverArr) {
    if (inv && inv.id) map.set(inv.id, inv);
  }
  for (const inv of clientArr) {
    if (!inv || !inv.id) continue;
    const prev = map.get(inv.id);
    if (!prev) {
      map.set(inv.id, inv);
      continue;
    }
    const prevStatus = prev.status === 'pending' ? 'pending' : 'received';
    const nextStatus = inv.status === 'pending' ? 'pending' : 'received';
    if (nextStatus === 'received' && prevStatus === 'pending') {
      map.set(inv.id, inv);
    } else if (nextStatus === prevStatus) {
      const tPrev = String(prev.updatedAt || prev.entryDoneAt || prev.receivedAt || prev.createdAt || '');
      const tNew = String(inv.updatedAt || inv.entryDoneAt || inv.receivedAt || inv.createdAt || '');
      if (tNew > tPrev || (tNew === tPrev && inv.entryStatus === 'done' && prev.entryStatus !== 'done')) {
        map.set(inv.id, inv);
      }
    }
  }
  return [...map.values()];
}

function mergeSnapshots(serverSnap, clientSnap) {
  if (!serverSnap) return clientSnap;
  if (!clientSnap) return serverSnap;

  const mergedInvoices = mergeInvoices(serverSnap.invoices, clientSnap.invoices)
    .sort((a, b) => {
      const da = String(a.date || '').slice(0, 10);
      const db = String(b.date || '').slice(0, 10);
      if (db !== da) return db.localeCompare(da);
      return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
    });

  const mergedReceipts = mergeById(serverSnap.receipts, clientSnap.receipts)
    .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));

  const mergedReturns = mergeById(serverSnap.returns, clientSnap.returns)
    .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));

  // Recompute item received/returned/remaining accurately from merged receipts & returns
  const baseItems = mergeById(serverSnap.items, clientSnap.items);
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
    const rec = recTotals.get(it.id) ?? Number(it.receivedQty || 0);
    const ret = retTotals.get(it.id) ?? Number(it.returnedQty || 0);
    const init = Number(it.initialQty || 0);
    const rem = Math.max(0, init - rec - ret);
    return {
      ...it,
      receivedQty: rec,
      returnedQty: ret,
      remainingQty: rem,
      supervisorConfirmed: Boolean(it.supervisorConfirmed || rec > 0),
    };
  });

  return {
    roles: mergeById(serverSnap.roles, clientSnap.roles),
    users: mergeById(serverSnap.users, clientSnap.users),
    invoices: mergedInvoices,
    items: mergedItems,
    receipts: mergedReceipts,
    returns: mergedReturns,
  };
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const url = new URL(request.url);
    if (url.pathname === '/health') {
      return json({ ok: true, service: 'fursa-warehouse-sync', time: new Date().toISOString() });
    }

    if (url.pathname !== '/sync') {
      return json({ ok: false, error: 'Not Found' }, 404);
    }

    try {
      if (request.method === 'GET') {
        const row = await env.DB.prepare('SELECT payload, updated_at FROM app_state WHERE id = ?').bind('main').first();
        return json({
          ok: true,
          updatedAt: row ? row.updated_at : null,
          snapshot: row ? JSON.parse(row.payload) : null,
        });
      }

      if (request.method === 'POST') {
        const body = await request.json();
        const clientSnap = body && body.snapshot ? body.snapshot : null;
        const queue = Array.isArray(body?.queue) ? body.queue : [];

        const row = await env.DB.prepare('SELECT payload FROM app_state WHERE id = ?').bind('main').first();
        const serverSnap = row ? JSON.parse(row.payload) : null;

        const merged = mergeSnapshots(serverSnap, clientSnap);
        const now = new Date().toISOString();

        await env.DB.prepare(
          'INSERT INTO app_state (id, payload, updated_at) VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET payload = excluded.payload, updated_at = excluded.updated_at'
        ).bind('main', JSON.stringify(merged), now).run();

        if (queue.length > 0) {
          await env.DB.prepare(
            'INSERT INTO sync_log (device_note, operations_count, created_at) VALUES (?, ?, ?)'
          ).bind('mobile-sync', queue.length, now).run();
        }

        return json({ ok: true, updatedAt: now, snapshot: merged });
      }

      return json({ ok: false, error: 'Method Not Allowed' }, 405);
    } catch (err) {
      return json({ ok: false, error: String(err?.message || err) }, 500);
    }
  },
};
