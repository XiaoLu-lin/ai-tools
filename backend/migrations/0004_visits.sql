-- schema_migrations 由 migrate.ts 负责创建，此处只建业务表

-- 访问流水：每次页面访问记录一行，不按访客聚合
CREATE TABLE visits (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  visitor_id TEXT NOT NULL,
  session_id TEXT NOT NULL DEFAULT '',
  visited_at TEXT NOT NULL,
  visit_date TEXT NOT NULL,
  path TEXT NOT NULL,
  title TEXT NOT NULL DEFAULT '',
  referrer_host TEXT NOT NULL DEFAULT '',
  referrer_path TEXT NOT NULL DEFAULT '',
  source TEXT NOT NULL DEFAULT 'direct',
  ip TEXT NOT NULL DEFAULT '',
  country TEXT NOT NULL DEFAULT '',
  province TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT '',
  isp TEXT NOT NULL DEFAULT '',
  device_type TEXT NOT NULL DEFAULT 'desktop',
  browser TEXT NOT NULL DEFAULT '',
  os TEXT NOT NULL DEFAULT '',
  language TEXT NOT NULL DEFAULT '',
  screen TEXT NOT NULL DEFAULT '',
  timezone TEXT NOT NULL DEFAULT '',
  user_agent TEXT NOT NULL DEFAULT '',
  is_new_visitor INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE INDEX idx_visits_date_time ON visits(visit_date, visited_at DESC);
CREATE INDEX idx_visits_visitor_time ON visits(visitor_id, visited_at DESC);
CREATE INDEX idx_visits_date_path ON visits(visit_date, path);
