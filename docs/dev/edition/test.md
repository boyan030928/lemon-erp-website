---
order: 12
---

# 构建与业务验收

## 可复用的检查命令

以下命令从根目录执行，前提是依赖已安装。CI 的 Java、Node 版本及运行步骤以 `.github/workflows/ci.yml` 为准。PowerShell 中逐项检查退出码，前一项失败后不要把最后一项的成功当作全部通过。

```powershell
.\gradlew.bat --no-daemon build
python -X utf8 scripts/check_i18n.py
npm.cmd --prefix lemon-web run i18n:check
npm.cmd --prefix lemon-web run build
npm.cmd --prefix lemon-mp run i18n:check
npm.cmd --prefix lemon-mp run build:mp-weixin
npm.cmd --prefix lemon-mp run build:h5
```

Web 检查还比较后端枚举与生成文件。后端枚举变化后运行 `npm.cmd --prefix lemon-web run gen:enums`，检查差异并重新验证。前端中英文资源分别在两端 `src/locales`，服务端资源在各模块 `src/main/resources/i18n`。H5 构建作为手机网页的补充验收。


## 按变更范围运行测试

```powershell
.\gradlew.bat :lemon-modules:lemon-dashboard:test --tests '*DailyServiceTest'
.\gradlew.bat :lemon-modules:lemon-pm:test --tests '*DirectServiceTest'
.\gradlew.bat :lemon-modules:lemon-ai:test --tests '*ApiFormatTest' --tests '*ReportSelectionTest'
.\gradlew.bat :lemon-admin:test --tests '*HrShiftWeekTest' --tests '*MobileQrLoginTest' --tests '*DeploymentKeysTest'
```

报表默认在各子工程的 `build/reports/tests/test/index.html`。若只执行 `:lemon-admin:test`，不会自动包含全部子工程的独立测试。涉及数据库方言、升级、库存锁或时区的改动还要在可丢弃的 MySQL 测试库验证。

`scripts/test-daily-studio.mjs` 会写入真实的测试日报、回复、私信和提醒。仅在全新、可丢弃的本地环境运行。通过进程环境变量 `DAILY_TEST_FIXTURE` 提供 JSON 对象，包含指向本机且带 `/api` 的 `base`、需要时的 `tenantName`、`boss` 和 `employee`。两个用户对象包含各自的 `id`、`username`、`password`。主管需具备相应部门管理关系，员工当天未提交日报。执行 `node scripts/test-daily-studio.mjs`，不得把测试凭据提交到仓库。

## 发布前的业务验收

| 场景 | 验证标准 |
| --- | --- |
| 销售订单 100 件，分两批出库 | 首批 60 件后核对剩余 40 件。第二批完成后核对整单优惠尾差、库存变动与应收合计。另测退货和并发审核。 |
| 员工、同事、负责人、外部门账号 | 默认日报只向授权范围展示，团队分享不泄露反馈，编辑发生版本冲突时保留输入。私信删除只改变当前用户视图。 |
| 审批发布前后 | 同类单据分别走直接审核和已发布流程。拒绝、撤回、终止和成功回调后单据状态正确，下游单据只生成一次。 |
| 班次规则跨日生效 | 选生效日前后两个日期，覆盖休息日、调休和跨天请假，再核对月度考勤。 |
| 报告与个人任务 | 核对来源选择、权限不足、历史快照、自动报告排除日报及个人执行结果隔离。外部服务测试只使用获准的测试数据。 |
| 双端一致性 | 对照员工和管理账号检查菜单、页面、接口、消息跳转及结果。分别测试 H5 和小程序，记录需要真机相机或企业平台的场景。 |
