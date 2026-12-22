-- قاعدة بيانات Cloudflare D1 لتطبيق مخازن مركز فرصة للتخفيضات
CREATE TABLE IF NOT EXISTS app_state (
  id TEXT PRIMARY KEY,
  payload TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sync_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  device_note TEXT,
  operations_count INTEGER DEFAULT 0,
  created_at TEXT NOT NULL
);
