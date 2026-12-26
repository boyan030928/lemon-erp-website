---
order: 3
---

# 密钥、配置与文件

## 配置从哪里加载

`lemon-admin/src/main/resources/application.yml` 提供公共配置，默认激活 `dev`。开发和生产差异分别在 `application-dev.yml`、`application-prod.yml`。服务端口默认 `8080`，Servlet 上下文为 `/api`。本文后续接口路径均**省略 `/api` 前缀**。浏览器请求、网关转发和健康检查要保留这个前缀。

| 配置 | 作用与注意点 |
| --- | --- |
| `DB_URL`、`DB_USERNAME`、`DB_PASSWORD` | 生产环境显式注入。核对库名、字符集、时区和 `nullCatalogMeansCurrent=true`。Flowable 启动时维护引擎表，部署前检查账号权限。 |
| `REDIS_HOST`、`REDIS_PORT`、`REDIS_PASSWORD`、`REDIS_DATABASE` | 生产缓存连接。不同环境隔离缓存数据，确认会话和缓存使用预期实例。 |
| `LEMON_TENANT_ENABLED`、`LEMON_DEMO_ENABLED` | 默认均为 `false`。前者控制多租户，后者限制演示环境写操作。真实权限仍由服务端决定。 |
| `UPLOAD_PATH`、`LEMON_UPLOAD_ATTACHMENTPATH` | 分别对应公开文件和业务附件。开发默认 `./uploads` 与 `./attachments`。生产配置要求 `UPLOAD_PATH`，附件目录也建议显式持久化。 |
| `LEMON_KEYS_DIR` | 默认 `./.lemon-keys`。指定后端专用的持久化目录，不得位于上传目录、附件目录或静态站点内。 |
| `JWT_SECRET`、`LEMON_AI_SECRET_KEY`、`LEMON_SECRET_KEY` | 分别用于登录签名、AI 配置和平台配置保护。前两项缺省时独立生成，不能相同。平台密钥未单设时依赖 JWT 密钥。 |
| `LEMON_MINIAPP_APP_ID`、`LEMON_MINIAPP_APP_SECRET`、`LEMON_MINIAPP_SUBSCRIBE_TEMPLATE_ID` | 小程序登录与订阅提醒。前端应用标识须和后端配置匹配，应用密钥仅由后端持有。 |

## 密钥与文件迁移

`META-INF/spring.factories` 注册 `DeploymentKeys`，在 Spring 绑定属性前解析密钥。`LegacySecretMigration` 在符合迁移条件时处理旧版加密配置。**已有部署要延用原有环境变量及密钥目录。** 新机器启动前先恢复原配置并验证权限。丢失旧密钥时先恢复备份，单纯生成新文件无法恢复旧配置。多实例必须保持同一套有效配置。

头像、商品图片等公开资源与合同、票据、私信附件分开管理。业务附件使用授权下载接口。切到对象存储前确认桶、访问范围、历史文件迁移和回退方案。后端单文件上限为 100 MB，整个请求上限为 105 MB，系统参数可设更低的业务上限。排查上传失败需同时看组件限制、业务参数、Spring 及代理。
