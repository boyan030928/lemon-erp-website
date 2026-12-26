---
order: 5
---

# 订单交期筛选示例

## 从现有模块增加一个功能

优先在业务归属明确的模块内实现。以增加一个“按交期查询销售订单”的筛选条件为例，当前 `OrderQuery.beginDate` 和 `endDate` 对应订单日期，`ScmOrderMapper.xml` 中的 `deliveryDate` 只参与排序。若要按交货日期筛选，可在保留订单日期原意的前提下按以下步骤扩展。

1. **约定输入。** 统一日期字段含义、起止是否包含、空值行为和最大查询范围。采购和销售共用实现时明确两种 `kind` 的差异。
2. **查询和授权。** 沿 `ScmOrderController.page → ScmOrderService.page → ScmOrderMapper` 跟踪。将参数绑定到查询对象，在当前查询实现补充过滤，排序沿用 `SortParam` 和服务端字段白名单。核对分页、总数和导出是否共同使用筛选条件。
3. **界面接线。** 在 `components/scm/OrderPage.vue` 检查共用查询表单和 `api/scm/order.js` 的参数传递。更新中英文文案、重置行为、保存视图及手机端查询适配。改动已有字段时兼容旧视图。
4. **验证。** 用跨月交期、首尾日、空条件、权限不同的两个岗位检查结果。验证排序翻页后条件仍在，清空后恢复默认，Excel 与列表记录一致。

下面是建议新增的查询片段，供二次开发演示。先给 `OrderQuery` 增加可空的 `LocalDate deliveryFrom` 与 `LocalDate deliveryTo`，沿用现有日期绑定注解，再加到 `ScmOrderMapper.xml` 的 `selectPageList` 中，位置在现有日期条件后、排序前。同步更新显式构造该记录的调用点。

```xml
<if test="q.deliveryFrom != null">
    AND o.delivery_date &gt;= #{q.deliveryFrom}
</if>
<if test="q.deliveryTo != null">
    AND o.delivery_date &lt;= #{q.deliveryTo}
</if>
```

例如一张 11 月 28 日创建、12 月 5 日交货的订单，按 12 月订单日期筛选应排除，按 12 月交期筛选应命中。两组日期都传时取交集，交货日期为空的记录在指定交期范围时排除。这里的新增参数和 SQL 仅用于说明改法，当前版本尚未提供此筛选条件。

## 新建独立模块时

在 `settings.gradle` 增加模块名，新建 `lemon-modules/lemon-<模块>/build.gradle` 并应用 `lemon.java-conventions`，按需依赖框架和已有业务模块。在 `lemon-admin/build.gradle` 增加装配依赖。避免业务模块反向引用启动工程，跨模块使用已有接口或事件消除循环依赖。

- Java 包为 `com.lemon.erp.modules.<模块>`，按 `controller`、`dto`、`service`、`entity`、`mapper` 等组织。入口扫描 `com.lemon.erp.modules.*.mapper`，XML 放 `src/main/resources/mapper/<模块>/`。普通实体可沿用 `BaseEntity`，Mapper 可继承 `BaseMapper`。
- 新增、修改使用请求 DTO 和校验注解。业务异常使用消息键和 `BizException`。有副作用的操作记录 `@OperLog`，关键字段变更按现有 `ChangeLogger` 记录。状态变更在事务中检查原状态及受影响行数，防止并发重复执行。
- 同时准备建库 SQL、增量升级、菜单、按钮权限、角色和套餐映射。需要新租户默认数据时实现 `TenantInitializer`，参考 `FinTenantInitializer` 或 `HrTenantInitializer`。平台模板复制要重新生成主键、映射关联角色，不可直接沿用平台业务主键。
- 业务开关查看 `BizRuleProvider`、`BizRules` 和 Web 的 `useBizRules`。自定义字段先登记后端业务对象和校验，再接入 `useCustomFields`、`CustomFieldsForm` 和 `CustomFieldsView`。需要纳入账套初始化的数据，评估 `tenant/reset` 的清理范围和依赖顺序。
