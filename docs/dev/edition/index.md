---
order: 1
---

# 定制版开发

当前站点记录的是以 1.3.1 为基础的企业定制版。下表链接到本版开发和运维步骤。其余章节提供通用模块的详细参考。

- [本地安装与首次运行](./run)
- [密钥、配置与文件](./config)
- [身份、扫码与权限](./auth)
- [订单交期筛选示例](./extension)
- [双端菜单与页面接入](./client)
- [订单、库存与财务联动](./trade)
- [工作站、日报、私信和班次](./collaboration)
- [流程、打印与定时任务](./flow)
- [AI 服务与工具](./assistant)
- [智能报告与定时执行](./reports)
- [构建与业务验收](./test)
- [升级与历史数据处理](./upgrade)
- [发布和故障定位](./release)

柠檬 ERP 采用多模块单体架构。后端由 Gradle 组装成一个 Spring Boot 应用，电脑端和手机端分别构建，访问同一组 `/api` 接口。菜单分组与 Java 模块不是一一对应关系。排查问题时先找请求路径，再找控制器及写入服务。

| 目录 | 维护内容 | 建议先读 |
| --- | --- | --- |
| `lemon-admin` | 启动、运行配置、部署密钥及跨模块测试 | `LemonErpApplication.java`、`src/main/resources/application.yml`、`build.gradle` |
| `lemon-common` | 基础实体、结果结构、异常和通用类型 | `BaseEntity`、`R`、`PageResult`、`BizException` |
| `lemon-framework` | 认证、租户、数据权限、缓存、审批、文件及 AI 扩展接口 | `framework/config`、`security`、`tenant`、`workflow`、`ai` |
| `lemon-modules` | 13 个业务子工程，分别维护接口、服务、实体、Mapper 和资源 | 各子工程的 `build.gradle` 与 `src/main` |
| `lemon-web` | Vue 3 电脑端、移动作业及双端共用工具 | `src/router`、`store`、`api`、`views`、`components`、`composables` |
| `lemon-mp` | uni-app 手机网页与微信小程序 | `src/pages.json`、`config/entries`、`pkg-business`、`pkg-studio` |
| `sql`、`docker`、`scripts` | 建库与增量升级、容器、代理、检查和联调脚本 | `sql/upgrade/README.md`、`docker/docker-compose.yml`、`.github/workflows/ci.yml` |

## 构建依据

后端采用 JDK 17 和仓库自带 Gradle Wrapper 9.7.1。`gradle/libs.versions.toml` 声明 Spring Boot 4.1.3、MyBatis-Plus 3.5.17、Flowable 8.0.0，公共编译约定位于 `gradle/build-logic`。运行数据环境采用 MySQL 8 和 Redis，仓库 Compose 使用 MySQL 8.0 和 Redis 7。当前启动模块声明 MySQL 运行驱动，安装和升级使用 MySQL 脚本。

前端按 CI 选 Node.js 22，两个工程各自使用 `package-lock.json` 和 `npm ci`。Web 使用 Vue 3、Ant Design Vue、Vite、Pinia、Vue Router、Axios 和 ECharts 6。手机工程使用 uni-app，部分逻辑通过 `@web` 指向 `lemon-web/src`。单独复制 `lemon-mp` 可能导致模块解析失败。

## 后端依赖速查

下表省略 `lemon-` 前缀，右列按当前子工程的 `api project(...)` 列出直接依赖。`admin` 显式装配全部业务模块，`framework` 依赖 `common`。

| 模块 | 业务归属 | 直接项目依赖 |
| --- | --- | --- |
| `system` | 用户、租户、组织、认证、消息、个人设置、打印及任务调度 | `framework` |
| `monitor` | 日志、在线用户、缓存及运行监控 | `system` |
| `workflow` | 流程模型、Flowable、审批任务及实例 | `framework` |
| `dashboard` | 工作区待办、日报、日报权限与工作报告来源 | `monitor` |
| `wms` | 物料、库存、库位、库存单据、单号生成 | `framework` |
| `scm` | 采购、销售、定价、发运和往来单位 | `wms` |
| `mes` | 计划、工单、设备、质量检验与不良处理 | `scm`、`wms` |
| `fin` | 应收应付、结算、成本、凭证与期间 | `mes`、`scm`、`wms` |
| `hr` | 员工、班次、假勤、薪资及人事异动 | `fin`、`system`、`wms` |
| `crm` | 客户经营、线索、商机、合同与服务 | `fin`、`scm`、`wms` |
| `pm` | 项目、任务、工时、项目核算与私信 | `fin`、`hr`、`scm`、`wms` |
| `bi` | 数据仓库、经营分析、多维报表及大屏 | `fin`、`scm` |
| `ai` | 模型、对话、定时任务、工具注册、智能录入和报告 | `framework` |

质量管理的 Web 页面分布在 `views/qms` 和 `views/mes/inspection`，后端归 `lemon-mes`。日报代码在 `dashboard`，私信仍在 `pm`。AI 通过框架接口接收业务模块注册的能力，避免在 AI 模块逐个依赖业务实现。
