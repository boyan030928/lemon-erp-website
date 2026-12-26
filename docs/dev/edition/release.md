---
order: 14
---

# 发布和故障定位

## 容器部署

在仓库根目录执行。仅首次创建 `docker/.env`，保留已部署环境的配置。先填写数据库和 Redis 凭据，核对外部端口、密钥与存储卷，再启动服务。

```powershell
Set-Location .\docker
if (-not (Test-Path -LiteralPath .env)) { Copy-Item -LiteralPath .env.example -Destination .env }
```

完成配置并确认目标环境后，在同一目录执行。`config --quiet` 只校验配置，避免把展开后的敏感值打印到日志。

```powershell
docker compose config --quiet
docker compose up -d --build
docker compose ps
docker compose logs --tail 100 backend
```

Compose 启动 `mysql`、`redis`、`backend`、`web`。空 MySQL 数据卷首次启动才自动导入 `sql/init.sql`，重建镜像不会替已有数据库执行升级。`WEB_PORT` 默认 80。`mysql-data`、`redis-data` 和 `lemon-files` 分别保存数据库、缓存和后端文件。镜像将 `/data/uploads`、`/data/attachments`、`/data/.lemon-keys` 放在持久卷内。不要通过移除数据卷处理普通启动问题。

部署新变量时检查 Compose 的 `backend.environment`。例如本版本 `application.yml` 支持 `LEMON_AI_SEARCH_ENDPOINTS`，仓库所附 Compose 未显式转发此项，仅在 `.env` 中填写不会自动传给后端。确需启用时通过部署覆盖配置注入，并重新创建相应服务。

## 独立部署和反向代理

从仓库根目录构建。生产主机准备[配置说明](./config)的 `prod` 环境变量、可写持久目录及打印所需的中文字体。后端可执行包由 `lemon-admin/build.gradle` 固定命名。

```powershell
.\gradlew.bat :lemon-admin:bootJar
npm.cmd --prefix lemon-web run build
java -jar .\lemon-admin\build\libs\lemon-erp.jar --spring.profiles.active=prod
```

将 `lemon-web/dist` 部署到静态站点，手机 H5 和微信小程序另行发布。以 `docker/nginx.conf` 为模板，独立部署需把 Compose 服务名 `backend` 改为真实后端地址。保留 `/api` 前缀，前端 history 路由刷新回退到 `index.html`。`/api/ai/` 关闭代理缓冲和缓存，读写超时按当前参考配置为 300 秒，普通接口读取超时为 120 秒。上传请求上限与后端保持一致。生产使用 HTTPS，核实可信代理、真实地址和协议转发。

## 故障定位表

| 现象 | 推荐检查顺序 |
| --- | --- |
| 页面打开但接口全是 404 | 先查后端 `/api/auth/config`，再查代理是否保留 `/api`，最后看前端有无重复前缀。深层页面刷新 404 另查静态站点回退。 |
| 登录后没有菜单 | 核对 `auth/info` 和 `auth/menus` 返回、租户套餐、部门、角色、用户权限缓存，再核对组件路径和工作站、AI 动态菜单。 |
| 列表正常，详情或导出缺数据 | 对比查询参数、表别名、租户、数据范围、成本权限、默认视图和分页上限。 |
| 手机能查不能办 | 从 `catalog.js` 看目标是专用页还是通用查询，检查动作权限和状态，最后确认使用的是真实构建包。 |
| 消息能收到，点击无法进入 | 核对持久化的业务链接、路由重定向、手机链接解析及当前记录权限，特别是旧项目协作链接。 |
| 报告一直生成中或对话一次性返回 | 分开排查模型测试、协议路径、使用额度、后台任务日志、代理缓冲及超时。非流式客户端按整轮显示。 |
| 重启后存储或 AI 配置无法读取 | 核对原密钥来源、目录挂载、运行用户、环境名称和迁移日志。保留原始密文与备份，不要反复覆盖配置。 |
| 新单据已生效而驾驶舱未更新 | 先查原单与实时进销存报表，再查 `BiEtlJob`、最近一次同步日志和统计日期。 |
