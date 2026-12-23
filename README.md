# ai-tools

轻量的 AI 工具导航站：**工具导航 + 文章 + 关于 + 后台管理**，单机 Docker Compose 一键部署。

- 后端：Node.js（≥22.17）+ Fastify 5 + TypeScript + SQLite（better-sqlite3 + FTS5 trigram）
- 前端：React 19 + Vite 6 + TypeScript + Tailwind CSS 4 + Radix UI + react-markdown
- 部署：`backend` 容器（API + 数据卷） + `frontend` 容器（Nginx 托管静态资源并同源反代 `/api`、`/uploads`、`/healthz`）

详细设计见 [`docs/技术方案.md`](docs/技术方案.md)。

## 功能

**前台**

- 首页：Hero 标题/副标题、搜索（防抖）、分类与精选筛选、排序（最近收录 / 名称）、工具卡片网格、分页、最新文章区块；筛选状态写入 URL，刷新与分享链接可还原。
- 工具详情 `/tools/:id`：基本信息、标签、访问网站 / 查看演示、复制链接、相关工具。
- 文章列表 `/articles` 与详情 `/articles/:slug`：分类 / 标签 / 搜索筛选、分页、Markdown 渲染（GFM 表格、任务列表、代码块，危险 HTML 净化）、上一篇 / 下一篇。
- 关于 `/about`：后台可编辑的 Markdown 内容。
- 访问统计埋点：每次页面浏览（含 SPA 路由切换）通过 `sendBeacon` 静默上报路径、来源、设备、语言、屏幕、时区；访客以本地匿名 ID 区分（无 Cookie、无第三方脚本），后台页面不计入，上报失败不影响页面。
- 亮 / 暗主题（默认跟随系统，可手动切换并记忆）、响应式布局、404 页面。

**后台 `/admin`**

- 管理员密码登录：HttpOnly Cookie 会话、同 IP 登录失败限流锁定、写接口 CSRF 来源校验。
- 工具管理：增删改查、搜索 / 分类 / 精选筛选、分页、图标与预览图上传。
- 文章管理：Markdown 编辑与预览、草稿 / 发布、slug 自动生成（可手改）、封面上传、摘要与标签。
- 分类与图标：42 个内置分类 + 自定义分类；新增 / 删除 / 排序 / 隐藏 / 重命名；图标支持默认、Lucide 图标库、图片 URL、内联 SVG。
- 访问统计（侧栏最前）：今天 / 近 7 天 / 近 30 天概览（UV、PV、新访客、会话数及环比）、按天趋势柱状图、来源渠道 / 热门页面 / 设备类型 / 浏览器 / 热门城市分布；访客流水按每次页面访问一条记录展示，按天查看，支持设备 / 来源筛选、关键词搜索（访客 ID / IP / 城市 / 页面等）与分页，IP 自动解析归属地到城市（ip2region 离线库）。
- 站点设置：站点名称与图标、首页 Hero 文案、关于页 Markdown、页脚描述 / 版权 / 外链。
- 图片上传：PNG / JPG / WebP / GIF / ICO（不支持 SVG），按年月存放于 `uploads/`。

## 目录结构

```
ai-tools/
├── backend/               # Fastify API + SQLite（src/、migrations/、tests/、resources/ 离线归属地库、Dockerfile）
├── frontend/              # React SPA（src/、nginx.conf、Dockerfile）
├── docs/                  # 技术方案.md（架构、数据库、API 契约、部署设计）、访问统计方案.md
├── data/                  # 运行数据（htools.db 与 uploads/，已 gitignore）
├── docker-compose.yml
├── .env.example
└── AGENTS.md              # 面向开发者的项目约定
```

## 快速开始（Docker Compose）

```bash
cp .env.example .env
# 编辑 .env，设置 HT_ADMIN_PASSWORD（至少 10 位）；可用下面的命令生成随机密码：
#   openssl rand -base64 24
docker compose up -d --build
```

- 前台：<http://localhost:8080>
- 后台：<http://localhost:8080/admin>（使用 `.env` 中的管理员密码登录）
- 健康检查：<http://localhost:8080/healthz>

首次启动会自动建表并写入默认站点设置与 42 个内置分类，不包含示例工具或文章，登录后台即可开始添加。

**数据持久化与备份**：SQLite 数据库和上传图片都在 `./data`（`htools.db`、`uploads/`），`docker compose restart` 或重新构建镜像后数据仍在。备份时复制 `data/htools.db`（建议停服，或使用 `sqlite3 data/htools.db ".backup ..."`) 与 `data/uploads/`。

**升级**：更新代码后执行 `docker compose up -d --build`，后端启动时会自动执行新增的数据库迁移。

## 环境变量

复制 `.env.example` 为 `.env`，按需修改。所有变量均以 `HT_` 开头：

| 变量 | 默认值 | 必填 | 说明 |
| --- | --- | --- | --- |
| `HT_HTTP_PORT` | `8080` | 否 | 宿主机对外端口 |
| `HT_ADMIN_PASSWORD` | — | **是** | 管理员密码，至少 10 位；留空时 compose 与后端都会拒绝启动 |
| `HT_COOKIE_SECURE` | `false` | 否 | HTTPS 部署设 `true`，让登录 Cookie 只走加密连接；纯 HTTP 访问保持 `false` |
| `HT_SESSION_DAYS` | `7` | 否 | 后台登录会话有效期（天） |
| `HT_LOGIN_MAX_ATTEMPTS` / `HT_LOGIN_LOCK_MINUTES` | `5` / `15` | 否 | 同 IP 连续登录失败阈值 / 锁定时长 |
| `HT_MAX_UPLOAD_MB` | `2` | 否 | 图片上传上限（MB，1~20） |
| `HT_TRACK_ENABLED` | `true` | 否 | 是否记录前台访问；`false` 时采集接口静默忽略，后台显示「访问统计采集已关闭」 |
| `HT_TRACK_RETENTION_DAYS` | `180` | 否 | 访问流水保留天数（0~3650），`0` 表示永久；启动时 + 每 6 小时自动清理过期流水 |
| `HT_STATS_TIMEZONE` | `Asia/Shanghai` | 否 | 访问统计「今天」所用时区（影响按天归类与后台默认日期） |
| `HT_TRACK_IP_MODE` | `full` | 否 | IP 存储模式：`full`（完整 IP，默认）/ `masked`（IPv4 末段置 0、IPv6 保留前 3 段）/ `hash`（sha256 前 16 位）；归属地解析不受影响 |
| `HT_TRACK_MAX_PER_MINUTE` | `60` | 否 | 单 IP 每分钟最多上报条数（内存限流，超限静默丢弃） |
| `HT_GEOIP_DATA_DIR` | 空 | 否 | ip2region 离线归属地库（xdb）目录；留空使用内置 `backend/resources/`（镜像内 `/app/resources`） |
| `HT_LOG_LEVEL` | `info` | 否 | 后端日志级别（`fatal`~`silent`） |
| `HT_CORS_ORIGINS` | 空 | 否 | 仅前后端分域部署时填写，多个用逗号分隔；同源反代留空 |
| `HT_TRUST_PROXY` | compose 内 `true` | 否 | 信任反代转发的 `X-Real-IP` / `X-Forwarded-For`（用于登录限流识别真实 IP） |
| `HT_HOST` / `HT_PORT` | `0.0.0.0` / `3000` | 否 | 后端监听地址与端口（容器内） |
| `HT_DB_PATH` / `HT_UPLOAD_DIR` | `./data/htools.db` / `./data/uploads` | 否 | 数据库文件与上传目录（容器内为 `/app/data/*`） |

**部署注意**

- 调大 `HT_MAX_UPLOAD_MB` 时需同步调大 `frontend/nginx.conf` 中的 `client_max_body_size`（默认 `4m` 对应 2MB 上限）。
- 若前面还有一层反向代理（如宿主机 Nginx / Caddy），需透传原始 `Host`（含端口）：`proxy_set_header Host $http_host;`，否则后台写操作会因 CSRF 来源校验返回 403。
- 不要把 `.env` 提交到仓库或发到公开渠道。

## 本地开发

```bash
# 终端 1：后端（http://127.0.0.1:3000）
cd backend
pnpm install
HT_ADMIN_PASSWORD=dev-password-123 pnpm dev

# 终端 2：前端（http://127.0.0.1:5173，Vite 代理 /api、/uploads、/healthz → 127.0.0.1:3000）
cd frontend
pnpm install
pnpm dev
```

后端启动时会依次读取环境变量、`backend/.env`、根目录 `.env`（环境变量优先）。根目录 `.env` 可同时被本地开发与 Docker Compose 复用。

## 测试与构建

```bash
cd backend  && pnpm test && pnpm build    # 10 个测试文件 / 121 条用例；tsc 编译到 dist/
cd frontend && pnpm test && pnpm build    # 10 个测试文件 / 66 条用例；tsc --noEmit + vite build
```

## API 一览

所有 `/api/*` 接口统一返回 `{ success, data, alertMsg, statusCode, errorMsg?, traceLogId? }`：

- 成功：`{ success: true, data, alertMsg: "", statusCode: 200 }`
- 业务失败：HTTP 200 + `success: false` + 中文 `alertMsg` + 业务 `statusCode`（400/401/404/409/423 等）
- 未登录访问管理接口：真实 HTTP 401；写请求来源（Origin/Referer）与 Host 不一致：真实 HTTP 403；服务端异常：HTTP 500

| 分类 | 方法与路径 | 说明 |
| --- | --- | --- |
| 公开 | `GET /api/site-settings` | 站点设置（名称、Hero、关于页、页脚等） |
| 公开 | `GET /api/categories` | 可见分类列表（仅未隐藏且已收录工具的分类，含图标与工具数量） |
| 公开 | `GET /api/tools` | 工具列表：`page/limit/category/featured/q/sort(created\|name)` |
| 公开 | `GET /api/tools/:id` | 工具详情 + 相关工具 |
| 公开 | `GET /api/articles` | 文章列表：`page/limit/category/tag/q`，含各分类计数 |
| 公开 | `GET /api/articles/:slug` | 已发布文章详情 + 上一篇/下一篇 |
| 公开 | `POST /api/visits` | 前台访问埋点上报（匿名访客 ID / 会话 ID / 路径 / 标题 / 来源 / 语言 / 屏幕 / 时区），恒返回成功；bot、后台路径与超限请求静默丢弃 |
| 认证 | `POST /api/auth/login` / `POST /api/auth/logout` / `GET /api/auth/me` | 后台登录、退出、查询会话 |
| 管理 | `GET/POST /api/admin/tools`、`GET/PUT/DELETE /api/admin/tools/:id` | 工具增删改查 |
| 管理 | `GET/POST /api/admin/articles`、`GET/PUT/DELETE /api/admin/articles/:id` | 文章增删改查（含草稿） |
| 管理 | `GET/PUT /api/admin/categories` | 分类整表保存（名称、图标、排序、隐藏、增删） |
| 管理 | `GET/PUT /api/admin/site-settings` | 站点设置读取与保存 |
| 管理 | `POST /api/admin/uploads` | 图片上传（multipart 字段名 `file`），返回 `{ url, size }` |
| 管理 | `GET /api/admin/visits/overview` | 访问概览：`range=today\|7d\|30d`，含 UV / PV / 会话数 / 新访客、上期对比与逐日趋势 |
| 管理 | `GET /api/admin/visits/records` | 访问流水（每次访问一条）：`date&page&limit&device&source&q`，返回 `{ items, total, page, limit, summary }` |
| 管理 | `GET /api/admin/visits/stats` | 分布统计：`range=today\|7d\|30d`，返回来源 / 页面 / 设备 / 浏览器 / 城市 Top 列表 |
| 其他 | `GET /healthz`、`GET /uploads/*` | 健康检查（裸 JSON）、上传图片静态访问 |

完整字段与校验规则见 [`docs/技术方案.md`](docs/技术方案.md) 与 `backend/src/shared/schema.ts`。

## 本期未包含（P1 预留）

- GitHub 仓库信息读取（`HT_GITHUB_TOKEN`）
- AI 生成简介 / 摘要 / 标签（OpenAI 兼容接口）
- `sitemap.xml` / `rss.xml` / `robots.txt`
- JSON 导入导出（兼容 HTools 的 `htools.json`）
- 工具提交、评论、多语言、SSR
