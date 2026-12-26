---
order: 8
---

# 工作站、日报、私信和班次

![工作日报的管理范围与提交进度](/images/edition/team.jpg)

## 当前入口与兼容关系

| 功能 | Web 页面或路由 | 服务端入口和数据 |
| --- | --- | --- |
| 工作区 | `/dashboard`，`views/dashboard/index.vue` | 工作提醒 `/dashboard/todos`，审批和站内信分别使用各模块接口。布局保存在 `sys_user_setting`。 |
| 工作日报 | `/workspace/daily`，`utils/dailyBoard.js` | `lemon-dashboard` 的 `DailyController`、`DailyService`、`DailyScope`。保留 `/pm/daily` 接口与 `pm_daily`、`pm_daily_reply` 表。 |
| 私信 | `/messages/direct`，`views/pm/direct`、`utils/directMessages.js` | `lemon-pm` 的 `DirectController`、`DirectService`。使用 `/pm/direct`、`pm_direct`、`pm_direct_state`、`pm_direct_removed`。 |
| 站内信与公告 | `/messages`，`views/message` | `SysMessageService` 及公告相关服务。旧 `/notices` 转到站内信公告页签。 |
| 本人任务 | `/pm/my-tasks`，`views/pm/timesheet/index.vue` | `GET /pm/my/tasks`，进度和工时分别由 `PmTaskService`、`PmTimesheetService` 处理。 |

旧页面 `/pm/daily`、`/pm/direct` 重定向到新页面。旧 `/pm/collab` 仅在 `scope=TASKS` 时转本人任务并携带 `taskId`，其他情况回工作区。历史项目动态和协助事项已下线，新功能不得依赖这些已移除的数据表。

## 日报接口示例

`GET /pm/daily` 默认取服务端当天。可传 `day`、`team`、`person`、`page`、`deptId`、`shared`。查询组内分享时使用 `team=true&shared=true`，按管理范围查部门时使用 `team=true&deptId=...`。日期使用 `YYYY-MM-DD`。以下为当日提交 `POST /pm/daily` 的示例请求体，测试前确认使用隔离数据。

```json
{
  "completed": "完成 A 区盘点并复查差异",
  "plan": "核对 B 区在途数量",
  "blocker": "",
  "visibility": "MANAGERS"
}
```

- `completed`、`plan` 必填，长度上限分别为 2,000、1,000。`blocker` 可为空字符串，不可为 `null`，上限 600。选择 `TEAM` 时按当前返回的组传 `teamDeptId`，新版表单显式传 `shareRisks: true`。旧分享记录的风险字段要按兼容规则处理。
- 每人每天仅一份，由 `uk_daily_day (tenant_id, work_day, author_id)` 约束。编辑使用 `PUT /pm/daily/{id}?revision={当前版本}`，条件包含租户、作者、记录和版本。版本冲突应保留当前输入并重新读取原文，不能覆盖另一个设备已保存的修改。
- 反馈使用 `GET` 或 `POST /pm/daily/{id}/replies`，提交字段为 `body`。共享视图不提供反馈。`DailyScope` 根据有效部门、现任负责人及直属部门计算管理范围，兼顾上级负责人、调岗、旧权限和无有效部门等情况。不要把普通管理员权限直接等同于全员日报阅读权。

## 私信与项目

`GET /pm/direct` 查联系人，`/pm/direct/departments` 查组织树，`GET /pm/direct/{peer}` 查会话。发送文字用 `POST /pm/direct/{peer}`，上传走 `/{peer}/files`，已读回执走 `/{peer}/read/{through}`，会话操作走 `/{peer}/state`。后面三条均相对 `/pm/direct`。双端共用游标和前台增量刷新。删除、隐藏及已读状态依本人记录处理，不应改掉对方历史，也不能让站内信提醒包含私信正文。

项目任务使用 `PUT /pm/task/{id}/progress`，请求带 `progress` 和 `expectedProgress`。填报工时使用 `/pm/my/timesheet`，审核使用 `/pm/timesheet/review`。日报不会回写任务和工时。`PmProjectService.changeStatus` 在项目锁下检查状态、待审批工时、待开票款项及未完成任务，例外完结需记录原因。调整项目月结时复核人工成本、项目费用和凭证状态。

## 班次与考勤

`HrCalendarService` 按员工班次和日期读取 `hr_shift_week`。未指定班次使用默认班次，无周规则时沿用周一至周五，具体节假日或调休优先。每个班次最多保留一条未来生效规则，过去生效的规则用于历史计算。变更时一起验证打卡、月度汇总、跨天请假及默认班次重复保存。相关回归在 `HrShiftWeekTest`。
