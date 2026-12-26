---
order: 6
---

# 双端菜单与页面接入

## 电脑端路由与列表

1. `lemon-web/src/router/index.js` 使用 `import.meta.glob('../views/**/*.vue')` 收集组件。动态页面按 `sys_menu.component` 匹配，例如 `scm/sales/index` 对应 `lemon-web/src/views/scm/sales/index.vue`。组件配置不写扩展名，部署到区分大小写的系统前核对实际文件名。
2. `src/store/user.js` 处理登录后的菜单、翻译与 AI 页面扩展。`src/router/workspace.js` 维护常驻路由。工作站包含工作区、工作日报、站内信、私信、个人中心，门户账号会过滤内部入口。不要用新增数据库菜单重复注册常驻路由。
3. 业务请求放 `src/api/<模块>/`。参考 `views/system/user/index.vue`，用 `useTable` 对接分页、筛选和导出，用 `useColumns` 管列宽、顺序、排序和视图。每个列表指定独立、稳定的存储键。行操作使用 `components/common/TableActions.vue`，工具栏按权限使用 `v-perm`。
4. 通用表格请求为 `current`、`size` 及筛选条件，列排序使用 `sortField`、`sortOrder`。当前 `useTable` 的通用前端导出最多取 20 页，每页 500 条。超量先缩小范围，专用导出按模块另查。金额导出保留数值，字典列核对标签。
5. 工作区布局和快捷入口通过 `/profile/settings/{key}` 存取，标识为 `workbench`、`workbenchShortcuts`，演示环境走浏览器本地保存。界面主题设置通过 `/profile/settings/ui`，列表偏好通过 `/profile/table-settings`。改路由时同时处理旧捷径、通知链接和已打开标签。

## 手机端按功能接入

| 文件或目录 | 修改点 |
| --- | --- |
| `lemon-mp/src/pages.json` | 主包、分包、标题和底栏。主入口为工作站、审批、私信、站内信、我的。新页面要登记到对应包。 |
| `src/config/entries/catalog.js`、`mobilePages.js` | 根据当前用户可见菜单选择手机页面，处理业务链接、搜索、专用页和动态 AI 菜单。 |
| `src/pkg-business/resources.js` | 登记通用查询接口、筛选及详情映射。菜单路径和接口不一致时明确配置。通用页从可见菜单解析 ID。 |
| `src/pkg-pm`、`src/pkg-studio` | 日报、项目工时、会话详情及 AI 业务页面。新增写操作要分别处理校验、提交中状态、结果刷新及返回导航。 |
| `src/utils/request.js`、`vite.config.js` | H5 默认走同源 `/api`，开发代理目标来自 `VITE_PROXY_TARGET`。`@web` 引用同仓 Web 代码。只在注册的适用页面注入小柠入口。 |

页面可打开只说明入口可用。每个新增菜单要分别核对查询、详情、录入、审核、导出、扫码和附件能力。通用查询页不会自动获得电脑端表单。维护 `docs/mobile-coverage.md` 时注明实际支持的动作。H5 真机访问不能把手机自己的 `localhost` 当开发电脑地址，实时扫码需设备信任的 HTTPS 和相机权限。局域网辅助脚本及证书操作见 `lemon-mp/README.md`。

## 小程序与预览包

将 `VITE_API_BASE` 改为已登记的 HTTPS 服务根地址并包含 `/api`。校验 `src/manifest.json` 的应用配置，使用 `npm.cmd --prefix lemon-mp run dev:mp-weixin` 后导入 `lemon-mp/dist/dev/mp-weixin`。正式构建使用 `build:mp-weixin` 及 `dist/build/mp-weixin`。`build:preview` 和 `build:preview:mp-weixin` 使用合成数据，产物在 `dist/preview`，联调和生产需使用正常构建。
