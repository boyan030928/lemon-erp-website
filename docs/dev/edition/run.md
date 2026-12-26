---
order: 2
---

# 本地安装与首次运行

## 检查环境

在仓库根目录打开 PowerShell。确认 `java` 与 `JAVA_HOME` 指向所需 JDK，MySQL 客户端、Redis 服务和 Node 可用。首次运行 Wrapper 和安装前端依赖需要访问相应依赖源。

```powershell
java -version
.\gradlew.bat --version
node --version
npm.cmd --version
mysql --version
```

## 只为全新空库导入初始化脚本

**`sql/init.sql` 含删表和重建语句。已有业务库直接转[升级与历史数据处理](./upgrade)。** 下例在仓库根目录进入 MySQL 客户端，使用独立的开发库名。若建库提示同名库已经存在，停止操作并核实目标，不能继续导入。运行账号按本地数据库授权单独配置。

```powershell
mysql --default-character-set=utf8mb4 -u root -p
```

在刚才的 MySQL 客户端中逐条执行，先确认选中的库为空。`SOURCE` 是客户端命令，由启动客户端时的工作目录解析相对路径。

```sql
CREATE DATABASE lemon_erp_dev CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
USE lemon_erp_dev;
SELECT DATABASE();
SHOW TABLES;
```

确认结果后再导入并检查。新库不需要把历史升级脚本重新跑一遍。

```sql
SOURCE sql/init.sql
SELECT COUNT(*) AS menu_rows FROM sys_menu;
SELECT COUNT(*) AS tenant_rows FROM sys_tenant;
```

## 启动后端

在独立终端中准备当前进程的 `DB_USERNAME`、`DB_PASSWORD`。使用 Redis 时按本机配置提供 `REDIS_HOST`、`REDIS_PORT`、`REDIS_PASSWORD` 和可选的 `REDIS_DATABASE`。敏感值通过开发机环境或本地运行配置注入，避免写入受版本控制的文件。下例默认使用本机 Redis，数据库名与上文一致。

```powershell
$env:SPRING_PROFILES_ACTIVE = 'dev'
$env:DB_URL = 'jdbc:mysql://localhost:3306/lemon_erp_dev?useUnicode=true&characterEncoding=utf8&serverTimezone=Asia/Shanghai&nullCatalogMeansCurrent=true'
if (-not $env:DB_USERNAME -or -not $env:DB_PASSWORD) { throw '请先配置开发库账号和密码' }
.\gradlew.bat :lemon-admin:bootRun
```

`bootRun` 的工作目录是仓库根目录。仅本地单实例联调、没有 Redis 时，可在启动前设置 `$env:LEMON_CACHE_TYPE = 'memory'`。内存模式重启会丢失会话和缓存，不能用于多实例共用会话。另开终端检查公开配置，预期业务码为 `200`。

```powershell
$result = Invoke-RestMethod -Uri 'http://localhost:8080/api/auth/config'
$result.code
$result.data | Select-Object systemName,tenantEnabled,captchaMode
```

## 启动电脑端和手机端

各用一个终端，均从仓库根目录执行。`npm ci` 按锁文件重建对应工程的本地依赖，日常未变更依赖时可只运行启动命令。

```powershell
npm.cmd --prefix lemon-web ci
npm.cmd --prefix lemon-web run dev
```

电脑端默认 `http://localhost:5173`。手机 H5 使用独立端口，实际地址以命令行提示为准。下例仅在手机开发终端设置代理。

```powershell
$env:VITE_API_BASE = '/api'
$env:VITE_PROXY_TARGET = 'http://localhost:8080'
npm.cmd --prefix lemon-mp ci
npm.cmd --prefix lemon-mp run dev:h5 -- --port 5174
```

首次登录使用管理员提供的开发账号，新库的初始账号说明在根目录 `README.md`。登录后先改初始密码，检查工作区、角色菜单和列表查询。再用普通员工账号验证数据范围。请勿将演示账号、配置文件或测试数据带入生产。
