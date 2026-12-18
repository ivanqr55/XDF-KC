# -*- coding: utf-8 -*-
"""
招生资源库 · 静态站同步脚本

作用：
  1. 从 WorkBuddy 后台的公开只读接口拉取「已发布」的分类 / 资源 / 站点设置；
  2. 找出其中引用的库内图片（dbimg:<id>），只下载新增的图片，
     压缩生成 WebP 缩略图与原图，写入 site/media/ 目录；
  3. 生成 site/data.json（前台页面只读这一个文件，不再访问云服务）。

日常使用：
  在后台「管理员入口」改完内容并保存后，双击项目根目录的「发布更新.bat」即可。
  只改文字/排序不会下载图片，同步很快；上传了新图片时只下载新增的那几张。
"""
import base64
import io
import json
import os
import sys
import time
import urllib.error
import urllib.request
import http.cookiejar

from PIL import Image, ImageOps

BASE = "https://robot-admissions-library.app.workbuddy.host"
SHARECODE = "UHOBKT5WNT"
PUBLISHABLE_KEY = "wbpk_ddQC4OZZfW2Qk59Qd5XDUh_AklppXdKGK60E3Tbbfd81cssnYC4bfhz"
API = BASE + "/.cloud/database/rest"

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = os.path.join(ROOT, "site")
MEDIA_THUMB = os.path.join(SITE, "media", "thumb")
MEDIA_FULL = os.path.join(SITE, "media", "full")
DATA_FILE = os.path.join(SITE, "data.json")

FULL_MAX_SIDE = 1600   # 原图最长边，超过则等比缩小
THUMB_MAX_SIDE = 480   # 缩略图最长边（卡片/图标用）
FULL_QUALITY = 82
THUMB_QUALITY = 72

CATEGORY_FIELDS = "id,slug,name,icon,description,theme,sort_order"
RESOURCE_FIELDS = ("id,category_slug,title,subtitle,image_url,image_full_url,target_url,"
                   "tag,emoji,theme,cover_kind,cover_art,hide_badge,parent_id,gallery,sort_order")


def build_opener():
    jar = http.cookiejar.CookieJar()
    opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(jar))
    req = urllib.request.Request(BASE + "/?sharecode=" + SHARECODE, headers={
        "User-Agent": "Mozilla/5.0 (static-sync)",
    })
    with opener.open(req, timeout=60) as resp:
        resp.read()
    return opener


def api_get(opener, path):
    req = urllib.request.Request(API + "/" + path, headers={
        "x-wb-webapp-access-key": PUBLISHABLE_KEY,
        "Accept": "application/json",
        "User-Agent": "Mozilla/5.0 (static-sync)",
    })
    with opener.open(req, timeout=120) as resp:
        return json.loads(resp.read().decode("utf-8"))


def api_rpc(opener, fn, payload):
    body = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(API + "/rpc/" + fn, data=body, headers={
        "x-wb-webapp-access-key": PUBLISHABLE_KEY,
        "Accept": "application/json",
        "Content-Type": "application/json",
        "User-Agent": "Mozilla/5.0 (static-sync)",
    })
    with opener.open(req, timeout=180) as resp:
        return json.loads(resp.read().decode("utf-8"))


def dbimg_id(value):
    if isinstance(value, str) and value.startswith("dbimg:"):
        return value[6:].strip()
    return None


def collect_ids(categories, resources, settings):
    ids = []

    def add(v):
        i = dbimg_id(v)
        if i and i.isdigit() and i not in ids:
            ids.append(i)

    for c in categories:
        add(c.get("icon"))
    for r in resources:
        add(r.get("image_url"))
        add(r.get("image_full_url"))
        add(r.get("emoji"))
        add(r.get("cover_art"))
        gallery = r.get("gallery") or []
        if isinstance(gallery, list):
            for g in gallery:
                add(g)
    for v in settings.values():
        add(v)
    return ids


def to_webp(img, max_side, quality, out_path):
    """把 PIL 图片按最长边限制缩放并保存为 WebP（保留透明通道）。"""
    img = ImageOps.exif_transpose(img)
    has_alpha = img.mode in ("RGBA", "LA") or (img.mode == "P" and "transparency" in img.info)
    if has_alpha:
        img = img.convert("RGBA")
    else:
        img = img.convert("RGB")
    w, h = img.size
    longest = max(w, h)
    if longest > max_side:
        scale = max_side / float(longest)
        img = img.resize((max(1, round(w * scale)), max(1, round(h * scale))), Image.LANCZOS)
    img.save(out_path, "WEBP", quality=quality, method=4)
    return img.size


def fetch_media(opener, media_id, manifest, refresh):
    """下载并转换单张库内图片；返回 manifest 条目（失败返回 None）。"""
    entry = manifest.get(media_id)
    thumb_rel = "media/thumb/%s.webp" % media_id
    full_rel = "media/full/%s.webp" % media_id
    thumb_abs = os.path.join(SITE, thumb_rel.replace("/", os.sep))
    full_abs = os.path.join(SITE, full_rel.replace("/", os.sep))

    if not refresh and entry and os.path.exists(thumb_abs) and os.path.exists(full_abs):
        return entry

    try:
        res = api_rpc(opener, "media_public_read_full", {"p_id": int(media_id)})
    except Exception as exc:  # noqa: BLE001
        print("  ! 图片 %s 读取失败：%s" % (media_id, exc))
        return None

    data = None
    if isinstance(res, dict):
        if isinstance(res.get("data"), str):
            data = res["data"]
        elif isinstance(res.get(media_id), dict):
            data = res[media_id].get("data")
    if not data:
        print("  ! 图片 %s 不在素材库中（可能已被删除），跳过" % media_id)
        return None

    try:
        raw = base64.b64decode(data)
        img = Image.open(io.BytesIO(raw))
        img.load()
    except Exception as exc:  # noqa: BLE001
        print("  ! 图片 %s 解码失败：%s" % (media_id, exc))
        return None

    os.makedirs(MEDIA_THUMB, exist_ok=True)
    os.makedirs(MEDIA_FULL, exist_ok=True)
    to_webp(img, FULL_MAX_SIDE, FULL_QUALITY, full_abs)
    to_webp(img, THUMB_MAX_SIDE, THUMB_QUALITY, thumb_abs)
    print("  + 图片 %s 已处理（原图 %.1f KB -> 缩略图 %.1f KB / 原图 %.1f KB）" % (
        media_id,
        len(raw) / 1024.0,
        os.path.getsize(thumb_abs) / 1024.0,
        os.path.getsize(full_abs) / 1024.0,
    ))
    return {"thumb": thumb_rel, "full": full_rel, "mime": "image/webp"}


def load_manifest():
    if not os.path.exists(DATA_FILE):
        return {}
    try:
        with open(DATA_FILE, "r", encoding="utf-8") as f:
            return json.load(f).get("media") or {}
    except Exception:  # noqa: BLE001
        return {}


def main():
    refresh = "--refresh" in sys.argv
    t0 = time.time()
    print("读取 WorkBuddy 后台已发布内容…")
    opener = build_opener()

    categories = api_get(opener, "categories?select=%s&is_published=eq.true&order=sort_order.asc" % CATEGORY_FIELDS)
    resources = api_get(opener, "resources?select=%s&is_published=eq.true&order=sort_order.asc" % RESOURCE_FIELDS)
    settings_rows = api_get(opener, "site_settings?select=key,value")
    settings = {}
    for row in settings_rows or []:
        if isinstance(row, dict) and "key" in row:
            settings[row["key"]] = row.get("value")

    # 兼容 gallery 为 null 的情况，统一为数组
    for r in resources:
        if not isinstance(r.get("gallery"), list):
            r["gallery"] = []

    ids = collect_ids(categories, resources, settings)
    old_manifest = load_manifest()
    manifest = {}
    new_count = 0
    print("分类 %d 个，资源 %d 条，引用库内图片 %d 张" % (len(categories), len(resources), len(ids)))
    if ids:
        print("检查图片（已有且未变化的不重新下载）…")
    for media_id in ids:
        existed = media_id in old_manifest
        entry = fetch_media(opener, media_id, old_manifest, refresh)
        if entry:
            manifest[media_id] = entry
            if not existed:
                new_count += 1

    data = {
        "generated_at": time.strftime("%Y-%m-%d %H:%M:%S"),
        "categories": categories,
        "resources": resources,
        "settings": settings,
        "media": manifest,
    }

    # 内容（除 generated_at 时间戳外）没有任何变化时，不改写 data.json，
    # 这样自动同步任务能通过 git diff 判断是否真的需要发布。
    old_data = None
    if os.path.exists(DATA_FILE):
        try:
            with open(DATA_FILE, "r", encoding="utf-8") as f:
                old_data = json.load(f)
        except Exception:  # noqa: BLE001
            old_data = None
    if isinstance(old_data, dict):
        old_cmp = {k: v for k, v in old_data.items() if k != "generated_at"}
        new_cmp = {k: v for k, v in data.items() if k != "generated_at"}
        if old_cmp == new_cmp:
            print("内容无变化，data.json 保持不变（新增处理图片 %d 张，共 %d 张），用时 %.1f 秒" % (
                new_count, len(manifest), time.time() - t0))
            return

    tmp_file = DATA_FILE + ".tmp"
    with open(tmp_file, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
    os.replace(tmp_file, DATA_FILE)

    print("完成：data.json 已更新（新增处理图片 %d 张，共 %d 张），用时 %.1f 秒" % (
        new_count, len(manifest), time.time() - t0))
    print("下一步：执行发布命令上传 site 目录，或直接双击「发布更新.bat」。")


if __name__ == "__main__":
    main()