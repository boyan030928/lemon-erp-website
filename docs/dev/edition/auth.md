---
order: 4
---

# 身份、扫码与权限

## 登录到打开业务页

1. 电脑端 `src/api/auth.js` 调用 `GET /auth/config`，根据配置获取验证码。账号登录使用 `POST /auth/login`，授权成功后读取 `GET /auth/info` 和 `GET /auth/menus`。用户退出调用 `POST /auth/logout`。
2. 电脑端请求封装是 `lemon-web/src/utils/request.js`，手机端是 `lemon-mp/src/utils/request.js`。统一处理授权头、语言及错误。Web 普通请求默认 15 秒，文件、报表和流式对话另查各自调用方式。
3. 后端 `SecurityConfig` 定义访问规则，`JwtAuthenticationFilter` 调用会话服务，按有效在线会话设置租户并加载用户。角色菜单经 `SysMenuService` 等服务取回，前端根据菜单构建路由。
4. 业务控制器做参数和权限校验，服务层检查记录归属、当前状态和业务约束，Mapper 或受控的 JDBC 查询完成读写。统一响应 `R<T>`，成功时 `code` 为 `200`，客户端通常已解包为 `data`。分页对象为 `records` 和 `total`。

例如销售订单列表的完整请求是 `GET /api/scm/sales/order?current=1&size=10`。前端 `pageOrder('sales', params)` 只传 `/scm/sales/order`，`ScmOrderController` 接收分页、筛选和排序参数。业务失败要结合 HTTP 状态与 `code`、`msg` 判断。文件响应另外区分二进制内容和 JSON 错误，已标记 `handled` 的错误避免二次弹窗。

## 权限分层

| 层次 | 实现及核对重点 |
| --- | --- |
| 功能授权 | `sys_menu` 中的目录、页面、按钮类型为 `M`、`C`、`F`。通过角色分配权限，多租户还受套餐范围约束。后端常用 `@PreAuthorize("@ss.hasPerm('sys:user:list')")`，前端 `v-perm` 和行操作的 `perm` 控制显示。 |
| 数据范围 | `SysDataScopeResolver` 解析全部、指定部门、本部门、本部门及以下、本人。列表可用 `@DataPermission`，详情和写操作按业务使用 `DataScopes` 或显式范围检查。分页计数、合计、导出、下拉和 AI 查询要保持相同可见范围。 |
| 租户隔离 | `TenantContext` 保存租户，`LemonTenantLineHandler` 对参与隔离的 MyBatis SQL 补租户条件。原生 JDBC 要显式写入租户约束。流程引擎表使用自身租户字段，跨线程、后台任务和缓存键也要明确租户。 |
| 特殊业务 | 日报按部门负责人和分享规则判断，私信按参与者及隐藏状态判断，门户按绑定的供应商或客户判断。通用数据范围不能替代这些业务检查。 |

`@DataPermission` 依赖 Spring AOP，同类内部调用不会自动经过代理。局部范围可按已有实现使用 `DataPermissionContext.execute`。唯一性检查和库存守恒校验不能因列表范围过滤而漏掉其他业务记录。新增敏感字段时，同时检查详情、打印、导出、缓存和工具输出。

## 其他登录方式

电脑扫码由 `MobileQrLoginController` 和 `MobileQrLoginService` 处理。电脑调用 `/auth/qr/start`、`poll`、`close`，手机在已登录状态调用同一前缀的 `scan`、`confirm`、`cancel`。当前挑战有效期为 3 分钟。检查过期、取消、手机确认及电脑页面关闭场景，测试入口见 `MobileQrLoginTest`。第三方授权和微信小程序分别从 `ImAuthController`、`MiniappAuthController` 进入。
