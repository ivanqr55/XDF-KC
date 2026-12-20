# 科创招生资源库 · 统一登录 + 云端后台版

招生资源库前台与后台均运行在 Cloudflare Worker **xdf-kc** 上，访问需要 `jerrykc.online` 统一账号登录（与门户、课堂、GESP 共用会话）。

| 位置 | 地址 / 说明 |
| --- | --- |
| 前台（需登录） | **https://kc.jerrykc.online/** |
| 管理后台（仅管理员） | **https://kc.jerrykc.online/admin/**（也可从门户管理员工作台或资源库首页「管理员入口」进入） |
| GitHub 仓库 | https://github.com/ivanqr55/XDF-KC（`main` 分支） |
| Cloudflare 账号 | ivanqr@163.com（Account ID `42600af898e652d5c75a093bb374d7c6`） |
| 当前内容 | 6 个分类 / 46 条资源 / 73 张图片 |

## 账号与权限

- 所有页面（含前台、后台与媒体文件）都先校验统一登录会话，未登录会跳转 `https://jerrykc.online/login`。
- 允许访问资源库的角色：`teacher` 老师、`ops` 运营、`admin` 管理员；学员账号会被送回课堂。
- 管理后台 `/admin/` 与 `/api/kc-admin/*` 仅 `admin` 可访问，非管理员会被重定向或返回 403。
- 账号管理统一在门户管理员工作台 **https://jerrykc.online/admin/** 维护。

## 日常更新（后台在线修改，实时生效）

1. 用管理员账号登录统一入口，进入 **https://kc.jerrykc.online/admin/**。
2. 在后台直接管理资源（增删改、排序、显示/隐藏）、分类、素材库（上传图片）和站点设置。
3. 点击保存后，前台刷新即可看到最新内容，无需运行任何本地脚本，也不依赖 WorkBuddy 或 GitHub Actions。
4. 隐藏的资源/分类只从公开页面剔除，仍保留在后台可随时恢复发布。

## 数据与存储

- **状态数据**：Cloudflare D1 数据库 `codestar-accounts` 的 `kc_state` 表（单行 JSON：分类 / 资源 / 站点设置 / 素材索引），隐藏项带 `is_published` 标记。
- **素材元数据**：同库 `kc_media` 表（名称、原始 MIME、大小、时间、存储位置）。
- **素材文件**：Cloudflare KV 命名空间 `KC_MEDIA`（Worker 绑定名 `KC_MEDIA`，ID `cedd507faf84487cb69672aafbd711e7`），键为 `thumb/<id>` 与 `full/<id>`。
- 旧 73 张图片已迁移到 KV；`site/media/` 中的静态 webp 仅保留作兜底，新上传只写 KV。
- 后台 API 兼容层位于 `worker/kc_admin.js`，路由 `/api/kc-admin/rest/*`；前台 HTML 由 Worker 内联当前 D1 数据，首帧渲染无布局抖动。

## 目录结构

```
robot-admissions-library\
├─ wrangler.jsonc        Worker xdf-kc 配置（ASSETS + D1 + KV KC_MEDIA）
├─ worker\
│  ├─ index.js           登录门禁、安全响应头、页面注入、媒体路由
│  └─ kc_admin.js        D1/KV 数据层与管理员兼容接口
├─ site\
│  ├─ index.html         前台首页
│  ├─ data.json          初始种子 / 静态兜底数据
│  ├─ admin\index.html   管理后台页面（仅 admin）
│  ├─ assets\            前台与后台脚本、样式、图标
│  └─ media\             旧静态图片兜底（thumb / full）
├─ 发布更新.bat          仅代码更新后部署 Worker（日常改内容不需要运行）
└─ node_modules\         本地 wrangler 依赖
```

## 手动发布（仅修改 Worker 或页面代码后需要）

```powershell
$env:CLOUDFLARE_ACCOUNT_ID='42600af898e652d5c75a093bb374d7c6'
.\node_modules\.bin\wrangler.cmd deploy
```

> 已移除旧的 `tools/sync.py`、`发布更新.bat` 中的 WorkBuddy 同步步骤以及 GitHub Actions 定时同步工作流，避免旧流程覆盖线上数据。