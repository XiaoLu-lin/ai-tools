# ai-tools · 后端镜像（Fastify + better-sqlite3）
FROM node:22-bookworm-slim AS build

WORKDIR /app

RUN corepack enable

# Debian 基础镜像（glibc）下 better-sqlite3 优先下载预编译包；
# 预编译包不可用时回退现场编译，需要工具链。只装在构建阶段，不进最终镜像。
RUN apt-get update && \
    apt-get install -y --no-install-recommends python3 make g++ && \
    rm -rf /var/lib/apt/lists/*

# .npmrc（node-linker=hoisted）必须和 package.json 一起 COPY，否则安装时读不到
COPY package.json pnpm-lock.yaml .npmrc ./
RUN pnpm install --frozen-lockfile

COPY . .
RUN pnpm build && pnpm prune --prod

FROM node:22-bookworm-slim AS runtime

ENV NODE_ENV=production

WORKDIR /app

COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
# 迁移 SQL 在运行时读取（dist/db/migrate.js → ../../migrations）
COPY --from=build /app/migrations ./migrations
# ip2region 离线归属地库（dist/modules/visits/geo.js → ../../../resources）
COPY --from=build /app/resources ./resources

# 数据卷默认挂载点；未挂卷时也能启动，上传目录按年/月自动创建
RUN mkdir -p /app/data/uploads

EXPOSE 3000

CMD ["node", "dist/index.js"]
