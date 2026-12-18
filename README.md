# 科创招生资源库 · 独立静态站

前台页面已从 WorkBuddy 云服务迁出，改为**纯静态站**，部署在 Cloudflare Pages 免费托管上（不消耗 WorkBuddy 资源点）。

| 项目 | 地址 / 数值 |
| --- | --- |
| 线上访问地址 | https://robot-admissions-library.pages.dev |
| 内容管理后台（仍在 WorkBuddy） | https://robot-admissions-library.app.workbuddy.host/admin.html?sharecode=UHOBKT5WNT |
| Cloudflare Pages 项目名 | `robot-admissions-library` |
| Cloudflare 账号 | ivanqr@163.com（Account ID `42600af898e652d5c75a093bb374d7c6`） |
| 当前内容 | 6 个分类 / 46 条资源 / 73 张图片，站点总计约 12.5 MB |

## 日常更新：改完后台，双击一个文件

1. 打开「管理员入口」（页面右上角，或上表的后台地址），在 WorkBuddy 后台里修改文字、排序、增删资源或上传新图片，保存。
2. 双击本目录的 **`发布更新.bat`**。
   - 第 1 步：`tools\sync.py` 从 WorkBuddy 的公开只读接口拉取已发布内容，生成 `site\data.json`；只下载**新增**的图片并自动压缩成 WebP（原图最长边 1600px，缩略图 480px）。
   - 第 2 步：用项目内的 wrangler 把 `site\` 目录上传到 Cloudflare Pages（约 10 秒）。
3. 看到 `Done!` 后刷新 https://robot-admissions-library.pages.dev 即可（一般几秒内生效）。

> 只改文字/排序/链接时不会重新下载图片，同步通常只需几秒；换图只需在后台重新上传图片并保存。

## 目录结构

```
robot-admissions-library\
├─ 发布更新.bat          一键同步 + 发布
├─ site\                 真正被部署的网站目录（全部静态文件）
│  ├─ index.html
│  ├─ data.json          由同步脚本生成：分类 / 资源 / 设置 / 图片清单
│  ├─ assets\            app.js、样式、图标等
│  └─ media\
│     ├─ thumb\*.webp    缩略图（480px）
│     └─ full\*.webp     大图（1600px，灯箱/查看大图用）
├─ tools\sync.py         同步脚本（Python 3 + Pillow）
├─ node_modules\         本地安装的 wrangler（发布用）
├─ package.json
└─ unused-assets-backup\ 旧工程里未被引用的图片备份（可删）
```

## 手动命令（可选）

在 PowerShell 中进入本目录：

```powershell
# 只同步内容，不发布
$env:PYTHONUTF8='1'; py -3 tools\sync.py

# 强制重新下载并压缩全部图片（图片压缩参数调整后使用）
$env:PYTHONUTF8='1'; py -3 tools\sync.py --refresh

# 只发布（不重新同步）
$env:CLOUDFLARE_ACCOUNT_ID='42600af898e652d5c75a093bb374d7c6'
.\node_modules\.bin\wrangler.cmd pages deploy site --project-name=robot-admissions-library --branch=main --commit-dirty=true
```

## 注意事项

- **管理员后台继续消耗的只是你打开后台编辑时的少量云服务用量**；所有访客访问前台走 Cloudflare 免费套餐，不占 WorkBuddy 资源点。
- 后台保存后**不会自动**更新到 pages.dev，需要运行一次 `发布更新.bat`。
- Cloudflare 登录凭证保存在 `C:\Users\ivanq\AppData\Roaming\xdg.config\.wrangler\config\default.toml`；若令牌失效，在项目目录运行 `npx wrangler login` 重新授权即可。
- `*.pages.dev` 在中国大陆部分网络下可能打不开或不稳定。**建议绑定自定义域名**：在 Cloudflare Dashboard → Workers & Pages → `robot-admissions-library` → Custom domains 添加一个已托管在 Cloudflare 的域名，即可获得稳定的 HTTPS 访问。
- 如果在后台删除了某条资源，`site\media\` 里它的旧图片不会自动清理（不会被页面引用，不影响访问，只是会随站点一起上传，无副作用）；`unused-assets-backup\` 是旧工程的冗余图片备份，确认无用可直接删除。
- `tools\sync.py` 中写死了当前 WorkBuddy 站的访问地址与公开只读 key；若以后重建 WorkBuddy 应用，需要同步修改文件顶部的 `BASE / SHARECODE / PUBLISHABLE_KEY`。