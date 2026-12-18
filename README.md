# 科创招生资源库 · 独立静态站

前台页面已从 WorkBuddy 云服务迁出，改为**纯静态站**，托管在 Cloudflare 免费套餐（不消耗 WorkBuddy 资源点）。同一份 `site\` 目录同时发布到两处，并推送到 GitHub 备份：

| 位置 | 地址 / 说明 |
| --- | --- |
| 主站（Cloudflare Worker：`xdf-kc`） | https://xdf-kc.ivanqr.workers.dev （**国内多数网络无法直连，需绑自定义域名，见下方说明**） |
| 备用（Cloudflare Pages：`robot-admissions-library`） | https://robot-admissions-library.pages.dev |
| GitHub 仓库（`ivanqr55/XDF-KC`，main 分支） | https://github.com/ivanqr55/XDF-KC |
| 内容管理后台（仍在 WorkBuddy） | https://robot-admissions-library.app.workbuddy.host/admin.html?sharecode=UHOBKT5WNT |
| Cloudflare 账号 | ivanqr@163.com（Account ID `42600af898e652d5c75a093bb374d7c6`） |
| 当前内容 | 6 个分类 / 46 条资源 / 73 张图片，站点总计约 12.5 MB |

## 日常更新：改完后台，双击一个文件

1. 打开「管理员入口」（页面右上角，或上表的后台地址），在 WorkBuddy 后台里修改文字、排序、增删资源或上传新图片，保存。
2. 双击本目录的 **`发布更新.bat`**，它会自动做 4 件事：
   - **[1/4]** `tools\sync.py` 从 WorkBuddy 的公开只读接口拉取已发布内容，生成 `site\data.json`；只下载**新增**的图片并压缩成 WebP（原图最长边 1600px，缩略图 480px）。
   - **[2/4]** `wrangler deploy` 把 `site\` 作为静态资源发布到 Worker **xdf-kc**。
   - **[3/4]** `wrangler pages deploy` 同步更新 Pages 上的备用站。
   - **[4/4]** `git add / commit / push` 把本次改动推到 GitHub 仓库 `ivanqr55/XDF-KC`。
3. 看到 `Done!` 即完成（一般几秒内生效）。Worker 与 Pages 都可访问；如果 GitHub 推送失败，不影响网站已经上线，稍后手动 `git push` 即可。

> 只改文字/排序/链接时不会重新下载图片，同步通常只需几秒；换图只需在后台重新上传图片并保存。

## 自动同步（GitHub Actions，已启用）

仓库里的 `.github/workflows/auto-sync.yml` 会**每 15 分钟**自动检查一次 WorkBuddy 后台：

- 内容没变化：什么都不做，直接结束；
- 有变化（文字、排序、新增图片等）：自动提交到 GitHub → 发布 Worker `xdf-kc` → 更新 Pages 备用站。
- 因此后台保存后**不用双击任何文件**，最多等 15 分钟左右（GitHub 定时可能有几分钟延迟）就会自动上线；电脑关机也生效。
- 部署凭证保存在 GitHub 仓库的加密 Secret `CLOUDFLARE_API_TOKEN`（Cloudflare API 令牌，权限为 Workers 脚本编辑 + Cloudflare Pages 编辑，可在 Cloudflare 后台 → 个人资料 → API 令牌 中查看或撤销）。
- 在 GitHub 仓库的 **Actions** 页面可以查看每次运行记录，也可以点 **Run workflow** 手动立即执行一次。
- 急着看效果时仍可双击 `发布更新.bat`（同步 → 发布 Worker → 更新 Pages → 推送 GitHub，约 15 秒）。

## 重要说明：workers.dev 域名在国内打不开

- 实测本机网络：`robot-admissions-library.pages.dev` 可以正常打开；`xdf-kc.ivanqr.workers.dev` **连接超时**（DNS 被污染，解析到 `128.242.240.253`，不是 Cloudflare 的真实 IP）。家长/顾问在国内直接打开 workers.dev 基本不可用。
- 解决办法：**给 Worker 绑一个托管在 Cloudflare 的自定义域名**：Cloudflare Dashboard → Workers 和 Pages → `xdf-kc` → 设置 → 域和路由 → 添加 → 自定义域，填写域名即可（自动 HTTPS）。绑定后国内访问走 Cloudflare 国内可达的 Anycast IP，稳定得多。
- 在绑定自定义域名之前，对外分享请继续使用 Pages 地址 https://robot-admissions-library.pages.dev 。

## 目录结构

```
robot-admissions-library\
├─ 发布更新.bat          一键同步 + 发布 Worker + 发布 Pages + 推送 GitHub
├─ wrangler.jsonc        Worker xdf-kc 的配置（静态资源目录 = ./site）
├─ site\                 真正被部署的网站目录（全部静态文件）
│  ├─ index.html
│  ├─ data.json          由同步脚本生成：分类 / 资源 / 设置 / 图片清单
│  ├─ assets\            app.js、样式、图标等
│  └─ media\
│     ├─ thumb\*.webp    缩略图（480px）
│     └─ full\*.webp     大图（1600px，灯箱/查看大图用）
├─ tools\sync.py         同步脚本（Python 3 + Pillow）
├─ node_modules\         本地安装的 wrangler（发布用，不提交 GitHub）
├─ package.json
└─ unused-assets-backup\ 旧工程里未被引用的图片备份（不提交 GitHub，可删）
```

## 手动命令（可选）

在 PowerShell 中进入本目录：

```powershell
# 只同步内容，不发布
$env:PYTHONUTF8='1'; py -3 tools\sync.py

# 强制重新下载并压缩全部图片（图片压缩参数调整后使用）
$env:PYTHONUTF8='1'; py -3 tools\sync.py --refresh

# 只发布 Worker xdf-kc（读取 wrangler.jsonc）
$env:CLOUDFLARE_ACCOUNT_ID='42600af898e652d5c75a093bb374d7c6'
.\node_modules\.bin\wrangler.cmd deploy

# 只发布 Pages 备用站
.\node_modules\.bin\wrangler.cmd pages deploy site --project-name=robot-admissions-library --branch=main --commit-dirty=true

# 推送到 GitHub
git add -A; git commit -m "Update site content"; git push
```

## 注意事项

- **管理员后台继续消耗的只是你打开后台编辑时的少量云服务用量**；所有访客访问前台走 Cloudflare 免费套餐，不占 WorkBuddy 资源点。
- Cloudflare Workers 免费套餐：**静态资源请求免费且不限量**，存储静态资源不额外收费；免费版每个 Worker 版本最多 20,000 个文件、单文件 25 MiB（本站 168 个文件 / 约 12.5 MB，远低于上限）；Worker 脚本本身每天 10 万次请求（本站没有脚本逻辑，请求全部命中静态资源）。
- 仓库 `ivanqr55/XDF-KC` 是公开仓库，里面只有本来就对外公开的网站文件与公开只读 key；Cloudflare 登录令牌保存在本机 `C:\Users\ivanq\AppData\Roaming\xdg.config\.wrangler\config\default.toml`，不在仓库中。
- GitHub 登录凭证由 Git Credential Manager 存在 Windows 凭据管理器；若推送要求重新登录，在弹出的 GitHub 授权页点 Authorize 即可。
- 若 `wrangler` 登录令牌失效，在项目目录运行 `npx wrangler login` 重新授权。
- 如果在后台删除了某条资源，`site\media\` 里它的旧图片不会自动清理（不会被页面引用，不影响访问，只是会随站点一起上传，无副作用）。
- `tools\sync.py` 中写死了当前 WorkBuddy 站的访问地址与公开只读 key；若以后重建 WorkBuddy 应用，需要同步修改文件顶部的 `BASE / SHARECODE / PUBLISHABLE_KEY`。
- 若以后想在推送 GitHub 后由 Cloudflare 自动构建部署（Workers Builds），仓库根目录已有 `wrangler.jsonc`，`npx wrangler deploy` 即可完成发布；目前以本地 `发布更新.bat` 直传为准。