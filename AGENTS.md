# AGENTS.md — ai-tools 开发约定

本文件帮助后续开发者（或编码助手）快速上手：项目结构、常用命令、必须遵守的契约与易错点。

## 项目概览

- `backend/`：Fastify 5 + TypeScript（ESM / NodeNext）+ better-sqlite3（SQLite + FTS5 trigram），监听 3000。
- `frontend/`：React 19 + Vite 6 + Tailwind CSS 4 + Radix UI + react-router-dom 7 单页应用；生产由 Nginx 托管并同源反代 `/api`、`/uploads`、`/healthz` 到 `backend:3000`。
- 包管理：pnpm 10（`packageManager` 已锁定为 `pnpm@10.33.2`），Node ≥ 22.17。
- 部署：根目录 `docker-compose.yml`（两个服务）+ `.env.example`；数据卷 `./data:/app/data`。
- 详细设计见 `docs/技术方案.md`。**不要提交 `.env`、`data/` 或任何密钥/密码值。**

## 常用命令

| 位置 | 命令 | 用途 |
| --- | --- | --- |
| `backend/` | `pnpm dev` | 开发模式（tsx watch），需提供 `HT_ADMIN_PASSWORD` |
| `backend/` | `pnpm test` / `pnpm typecheck` / `pnpm build` | 测试（10 文件 121 条）/ 类型检查 / 编译到 `dist/` |
| `frontend/` | `pnpm dev` | 开发服务器 127.0.0.1:5173（Vite 代理到 3000） |
| `frontend/` | `pnpm test` / `pnpm build` | 测试（10 文件 66 条）/ `tsc --noEmit` + vite 构建 |
| 根目录 | `docker compose up -d --build` | 构建并启动生产环境（需设置 `HT_ADMIN_PASSWORD`） |

本地后端启动 `backend/src/index.ts` 会依次读取环境变量、`backend/.env`、根目录 `.env`（环境变量优先）。

## 后端（`backend/`）

分层：`src/modules/<domain>/{routes,service,repo}.ts`、`src/core/`（auth/csrf/response/validate 等）、`src/db/`、`src/shared/`（schema/types/defaults/categories/icons）。

必须遵守：

1. **ESM 相对导入带 `.js` 后缀**：源码是 `.ts`，运行时是 `dist/*.js`，例如 `import { ok } from "../core/response.js"`。
2. **统一响应封装**：成功 `return ok(data)`；业务失败 `throw new AppError(statusCode, "中文提示")` → 默认 HTTP 200 + `{ success:false, statusCode, alertMsg }`。
   - 真实 HTTP 401 只用于未登录访问管理接口（`ctx.requireAdmin`）；
   - 真实 HTTP 403 用于 CSRF 来源校验失败（`core/csrf.ts`：非安全方法的 `/api/*` 请求，带 Origin/Referer 时其 host 必须等于 Host 头；无来源头的 curl/脚本放行）；
   - 未知异常统一 HTTP 500 +「服务暂时不可用，请稍后重试」；`/healthz` 返回裸 `{ status:"ok", uptime }`。
3. **输入校验用 zod**：schema 集中在 `src/shared/schema.ts`，路由里通过 `core/validate.ts` 校验；新增字段时同步检查前端 `api-services/types/api-htools.d.ts` 与 `src/lib/validation.ts`。
4. **管理接口**一律加 `{ preHandler: ctx.requireAdmin }`。
5. **数据库变更**：在 `migrations/` 新增编号文件（如 `0003_xxx.sql`），不要修改已发布的迁移；`migrate()` 运行时从 `dist/db/migrate.js` 向上两级读取 `migrations/`，Dockerfile 已单独拷贝该目录。
6. **时间**统一使用 `src/shared/time.ts` 的 ISO UTC 字符串。
7. **上传**：`POST /api/admin/uploads` 是 multipart，字段名 `file`；仅接受 PNG / JPG / WebP / GIF / ICO（通过魔数识别，拒绝 SVG）；返回 `{ url, size }`；文件存 `HT_UPLOAD_DIR/YYYY/MM/`。
8. **分类**：42 个内置分类在 `src/shared/categories.ts`，内置分类 `label` 为空串表示使用内置文案；自定义分类标签必填；仍有工具的分类不可删除（409）；`GET/PUT /api/admin/categories` 整表提交 `{ items, order, add, remove }`，返回 `{ items }`。
9. **访问统计**（`modules/visits/`，方案见 `docs/访问统计方案.md`、`docs/技术方案.md` §3.12）：每次页面访问一条流水（`visits` 表，迁移 `0004_visits.sql`），不按访客聚合；`POST /api/visits` 为公开埋点（关闭采集 / bot / 后台路径 / 限流时静默丢弃，恒 `ok(null)`）；`GET /api/admin/visits/{overview,records,stats}` 走 `requireAdmin`。归属地用 `geo.ts` 读取 `backend/resources/ip2region_v{4,6}.xdb`（目录可用 `HT_GEOIP_DATA_DIR` 覆盖，文件缺失时返回空归属地）。`visits` 相关 env：`HT_TRACK_ENABLED`、`HT_TRACK_RETENTION_DAYS`（默认 180）、`HT_STATS_TIMEZONE`（默认 `Asia/Shanghai`）、`HT_TRACK_IP_MODE`（默认 `full`，可选 `masked`/`hash`）、`HT_TRACK_MAX_PER_MINUTE`（默认 60）、`HT_GEOIP_DATA_DIR`；过期清理在 `index.ts` 启动时 + 每 6 小时（`unref`）。
10. **测试**：`tests/helpers.ts` 的 `createTestContext()` 用 `:memory:` 数据库 + 临时上传目录构建 app，`app.inject()` 直接调接口；新增或修改接口时在 `tests/*.test.ts` 补用例。

## 前端（`frontend/`）

分层：`src/pages/`（页面）、`src/layouts/`（含 `layouts/components/` 布局专属组件）、`src/components/`（仅跨页复用的组合组件 + `ui/` 基础件）、`src/hooks/`、`src/api-services/modules/`、`src/router/`、`src/lib/`、`src/utils/`。各目录统一以 `index.ts` 作为出口。

必须遵守：

1. **路由**集中在 `src/router/index.tsx`。`/admin/*` 由 `RequireAuth` 保护，`/admin/login` 由 `RequireGuest` 保护；登录成功回跳 `location.state.from`，否则 `/admin/tools`。
2. **API 调用**只用 `src/api-services/modules/*` 封装好的函数，底层是 `src/utils/request` 的 `request` 实例：
   - 变更类请求（POST/PUT/PATCH/DELETE）传 `{ cacheRequest: false }`；
   - GET 默认开启去重（`cacheRequestFn: 'cancel'`：取消前一个相同请求）；
   - 业务失败（HTTP 200 + `success:false`）与真实 HTTP 错误已由请求层弹 toast 并 reject：`Error.message` 即中文提示，`errorStatus(err)` 取状态码，`alreadyReported(err)` 判断是否已提示，`isCancelled(err)` 识别被去重取消的请求（应静默忽略）。
3. **数据加载**用 `useAsyncData(loader, deps)`：自动处理 loading/error/取消，不会主动清空旧数据。
4. **表单校验**规则写在 `src/lib/validation.ts`，与后端 zod 规则保持一致；展示错误用 `Field` 组件的 `error` 属性。
5. **UI**：基础组件在 `src/components/ui/*`（shadcn 风格自写，勿引新组件库）；组合组件从 `@/components` 导入（仅 `src/components/index.ts` 导出的跨页共享项）；图标用 `lucide-react`，分类图标统一走 `CategoryIcon` + `src/lib/icon-map.ts`（未知名称兜底 `tags`）。全局组件内部互相引用保持直接路径（`@/components/ui/x`、`@/components/Spinner`），避免 barrel 循环导入。
6. **组件拆分（参考 cls-aggregator，单文件控制在 500 行以内）**：
   - 页面专属组件放 `src/pages/<Page>/components/<Name>/index.tsx`（一个组件一个文件夹），由 `pages/<Page>/components/index.ts` 统一出口，页面从 `./components` 导入；只在本页使用的组件不进全局 `src/components`。
   - 页面内的纯逻辑、常量、校验、类型放 `src/pages/<Page>/lib/<name>.ts`，页面 `index.tsx` 只保留状态编排与组合；页面和组件统一从 `@/components` 导入 UI 组件。
   - 布局专属组件放 `src/layouts/components/<Name>/index.tsx`，由 `layouts/components/index.ts` 统一出口。
7. **主题**：`useTheme`，持久化键 `localStorage['theme']`，无存储时跟随系统。
8. **访问统计埋点**：`usePageViewTracker` 只在 `AppLayout` 调用（`/admin/*` 不上报）；`localStorage['ht_vid']` 存匿名访客 ID、`sessionStorage['ht_sid']` 存 30 分钟滑动会话；`sendBeacon` 失败降级 `fetch keepalive`，失败静默；后台页 `src/pages/Admin/Visits/index.tsx`（路由 `/admin/visits`，侧栏最前），API 在 `api-services/modules/adminVisits.ts`。注意：前端单测在 jsdom（`http://localhost:3000`）下渲染 `AppLayout` 会经 Node `fetch` 真实 POST 到本地 3000 后端的 `/api/visits`，属测试副产物，无后端时静默失败不影响用例。
9. **测试**：Vitest + Testing Library（jsdom），`src/test/setup.ts` 自动 cleanup / 清理 storage 与 `.dark`；请求层测试通过 `request.instance.defaults.adapter` 注入 mock。

## 关键契约速查

- 包裹：`{ success, data, alertMsg, statusCode, errorMsg?, traceLogId? }`
- 公开：`GET /api/site-settings`（直接返回 SiteSettings）、`GET /api/categories`、`GET /api/tools?page&limit&category&featured&q&sort` → `{ items, total, page, limit, hasMore, stats:{ tools, categories } }`、`GET /api/tools/:id` → `{ tool, related }`、`GET /api/articles?page&limit&category&tag&q` → `{ items, total, page, limit, hasMore, categories }`、`GET /api/articles/:slug` → `{ article, prev, next }`、`POST /api/visits`（埋点上报，恒 `ok(null)`）
- 认证：`POST /api/auth/login { password }`（密码错误 401 业务错；连续失败锁定 423）、`POST /api/auth/logout`、`GET /api/auth/me`
- 管理：`/api/admin/tools` CRUD；`/api/admin/articles`（list 支持 `q/status: all|published|draft/category` + get/create/update/remove）；`/api/admin/categories`、`/api/admin/site-settings`、`/api/admin/uploads`；`/api/admin/visits/overview?range=today|7d|30d`、`/api/admin/visits/records?date&page&limit&device&source&q`、`/api/admin/visits/stats?range`

## 部署要点

- `backend/Dockerfile`：`node:22-bookworm-slim` 多阶段构建，`pnpm install --frozen-lockfile` → `pnpm build && pnpm prune --prod` → 运行时只拷贝 `package.json`、`node_modules`、`dist`、`migrations`、`resources`（ip2region xdb 离线归属地库）。
- `frontend/Dockerfile`：`node:22-alpine` 构建 → `nginx:1.27-alpine`。
- `frontend/nginx.conf`：反代必须 `proxy_set_header Host $http_host;`（保留端口），否则后端 CSRF 校验不通过；`client_max_body_size 4m` 需与 `HT_MAX_UPLOAD_MB` 同步调整。前面再套一层反代（如共享 nginx）时，依赖其中 `real_ip_header X-Real-IP` + `set_real_ip_from` 私有网段还原真实客户端 IP，否则后端拿到的全是内网地址（影响访问统计归属地与登录限流）。
- `HT_ADMIN_PASSWORD` 至少 10 位且为必填，任何情况下都不要写入仓库、文档或示例文件的真实值。

## 修改后自检

1. 后端：`cd backend && pnpm test && pnpm build`
2. 前端：`cd frontend && pnpm test && pnpm build`
3. 涉及接口契约或数据表：同步更新 `frontend/src/api-services/types/api-htools.d.ts`、`docs/技术方案.md`；新增迁移文件而非改旧迁移。
