// kc.jerrykc.online 招生资源库后台数据层与统一管理员兼容接口
// 状态保存在 D1（kc_state 单行 JSON），素材元数据在 D1（kc_media），素材文件在 KV（KC_MEDIA）
// 状态不做跨请求内存缓存：保证管理员保存后前台刷新立即生效（不同边缘节点不会读到旧状态）

function jsonResponse(data, status) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function nowIso() { return new Date().toISOString(); }

function normalizeState(raw) {
  raw = raw && typeof raw === 'object' ? raw : {};
  const categories = Array.isArray(raw.categories) ? raw.categories : [];
  const resources = Array.isArray(raw.resources) ? raw.resources : [];
  const settings = raw.settings && typeof raw.settings === 'object' ? raw.settings : {};
  const media = raw.media && typeof raw.media === 'object' ? raw.media : {};
  categories.forEach(function (c) {
    if (c.is_published === undefined || c.is_published === null) c.is_published = true;
    if (c.sort_order === undefined || c.sort_order === null) c.sort_order = 0;
  });
  resources.forEach(function (r) {
    if (r.is_published === undefined || r.is_published === null) r.is_published = true;
    if (!Array.isArray(r.gallery)) r.gallery = [];
    if (r.parent_id === undefined || r.parent_id === null || r.parent_id === '') r.parent_id = null;
    else r.parent_id = Number(r.parent_id);
    if (r.sort_order === undefined || r.sort_order === null) r.sort_order = 0;
  });
  return {
    version: raw.version || 1,
    updated_at: raw.updated_at || Date.now(),
    categories: categories,
    resources: resources,
    settings: settings,
    media: media,
  };
}

async function ensureSchema(env) {
  await env.DB.batch([
    env.DB.prepare('CREATE TABLE IF NOT EXISTS kc_state (id INTEGER PRIMARY KEY CHECK (id = 1), data TEXT NOT NULL, updated_at INTEGER NOT NULL)'),
    env.DB.prepare("CREATE TABLE IF NOT EXISTS kc_media (id INTEGER PRIMARY KEY, name TEXT, mime TEXT, bytes INTEGER DEFAULT 0, created_at INTEGER, storage TEXT DEFAULT 'static', has_thumb INTEGER DEFAULT 1)"),
  ]);
}

async function seedStateFromStatic(env, origin) {
  let raw = { categories: [], resources: [], settings: {}, media: {} };
  try {
    const dres = await env.ASSETS.fetch(new Request(origin + '/data.json', { headers: { 'Accept': 'application/json' } }));
    if (dres.ok) raw = await dres.json();
  } catch (e) { /* 忽略，使用空状态 */ }
  const state = normalizeState(raw);
  state.categories.forEach(function (c) { c.is_published = c.is_published !== false; });
  state.resources.forEach(function (r) { r.is_published = r.is_published !== false; });
  state.updated_at = Date.now();
  await saveState(env, state);
  const now = Date.now();
  const stmts = [];
  Object.keys(state.media).forEach(function (id) {
    const m = state.media[id] || {};
    stmts.push(env.DB.prepare(
      'INSERT OR IGNORE INTO kc_media (id, name, mime, bytes, created_at, storage, has_thumb) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).bind(Number(id), '素材 ' + id, m.mime || 'image/webp', 0, now, 'static', 1));
  });
  for (let i = 0; i < stmts.length; i += 50) {
    await env.DB.batch(stmts.slice(i, i + 50));
  }
  return state;
}

async function getState(env, opts) {
  opts = opts || {};
  let row = null;
  try {
    row = await env.DB.prepare('SELECT data, updated_at FROM kc_state WHERE id = 1').first();
  } catch (e) {
    await ensureSchema(env);
    row = null;
  }
  if (!row) {
    return seedStateFromStatic(env, opts.origin || 'https://kc.jerrykc.online');
  }
  let state;
  try {
    state = normalizeState(JSON.parse(row.data));
  } catch (e) {
    state = normalizeState({});
  }
  if (row.updated_at) state.updated_at = row.updated_at;
  return state;
}

async function saveState(env, state) {
  state.updated_at = Date.now();
  const text = JSON.stringify(state);
  await env.DB.prepare(
    'INSERT INTO kc_state (id, data, updated_at) VALUES (1, ?, ?) ON CONFLICT(id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at'
  ).bind(text, state.updated_at).run();
}

function invalidateStateCache() { /* 无内存缓存 */ }

/** 前台公开数据：过滤隐藏的分类与资源，保留 settings / media */
function buildPublicData(state) {
  const categories = (state.categories || []).filter(function (c) { return c.is_published !== false; });
  const resources = (state.resources || []).filter(function (r) { return r.is_published !== false; });
  const media = {};
  Object.keys(state.media || {}).forEach(function (id) {
    const m = state.media[id] || {};
    media[id] = { thumb: m.thumb, full: m.full, mime: m.mime || 'image/webp' };
  });
  return {
    generated_at: new Date(state.updated_at || Date.now()).toISOString(),
    categories: categories,
    resources: resources,
    settings: state.settings || {},
    media: media,
  };
}

/* ── 二进制 / base64 工具 ─────────────────────────────── */
function b64ToBytes(input) {
  const s = String(input || '').replace(/^data:[^;]+;base64,/, '').replace(/\s+/g, '');
  const bin = atob(s);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
function bytesToB64(bytes) {
  let bin = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return btoa(bin);
}
function detectMime(bytes) {
  if (!bytes || bytes.length < 12) return '';
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return 'image/png';
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
  if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46) return 'image/gif';
  if (bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
      bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50) return 'image/webp';
  return '';
}

async function getMediaBytes(env, origin, state, id, kind) {
  const sid = String(id);
  const m = (state.media || {})[sid] || null;
  // 优先读取 KV（旧素材迁移后也在 KV）
  try {
    if (env.KC_MEDIA) {
      const v = await env.KC_MEDIA.get(kind + '/' + sid, 'arrayBuffer');
      if (v && v.byteLength) {
        const bytes = new Uint8Array(v);
        let mime = detectMime(bytes);
        if (kind === 'full') mime = (m && m.mime) || mime || 'image/jpeg';
        else mime = mime || (m && m.mime) || 'image/webp';
        return { bytes: bytes, mime: mime };
      }
    }
  } catch (e) { /* KV 读取失败时回退静态文件 */ }
  try {
    const res = await env.ASSETS.fetch(new Request(origin + '/media/' + kind + '/' + sid + '.webp'));
    if (res.ok) {
      const bytes = new Uint8Array(await res.arrayBuffer());
      let mime = kind === 'thumb' ? 'image/webp' : ((m && m.mime) || 'image/webp');
      if (kind === 'full' && (!m || !m.mime)) mime = detectMime(bytes) || 'image/webp';
      return { bytes: bytes, mime: mime };
    }
  } catch (e) { /* ignore */ }
  return null;
}

async function readMediaMetaRows(env) {
  try {
    const res = await env.DB.prepare('SELECT id, name, mime, bytes, created_at, storage, has_thumb FROM kc_media ORDER BY id DESC').all();
    return (res && res.results) || [];
  } catch (e) {
    await ensureSchema(env);
    return [];
  }
}

async function readMediaMetaRow(env, id) {
  try {
    return await env.DB.prepare('SELECT id, name, mime, bytes, created_at, storage, has_thumb FROM kc_media WHERE id = ?').bind(Number(id)).first();
  } catch (e) {
    return null;
  }
}

/* ── 引用统计 ─────────────────────────────────────────── */
function countMediaRefs(state) {
  const refs = new Map();
  function add(value, fromSettings) {
    if (value == null) return;
    const s = String(value);
    const re = /dbimg:(\d+)/g;
    let m;
    while ((m = re.exec(s))) {
      const id = m[1];
      const cur = refs.get(id) || { count: 0, settings: false };
      cur.count += 1;
      if (fromSettings) cur.settings = true;
      refs.set(id, cur);
    }
  }
  (state.resources || []).forEach(function (r) {
    add(r.image_url, false);
    add(r.image_full_url, false);
    add(r.emoji, false);
    add(r.cover_art, false);
    (r.gallery || []).forEach(function (g) { add(g, false); });
  });
  (state.categories || []).forEach(function (c) { add(c.icon, false); });
  Object.keys(state.settings || {}).forEach(function (k) { add(state.settings[k], true); });
  return refs;
}

function usedMediaIds(state) {
  return new Set(Array.from(countMediaRefs(state).keys()));
}

/* ── 资源 / 分类字段处理 ─────────────────────────────── */
function maxId(list) {
  let mx = 0;
  (list || []).forEach(function (x) { const n = Number(x.id); if (Number.isFinite(n) && n > mx) mx = n; });
  return mx;
}
function maxSortOrder(list) {
  let mx = 0;
  (list || []).forEach(function (x) { const n = Number(x.sort_order); if (Number.isFinite(n) && n > mx) mx = n; });
  return mx;
}
function hasOwn(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }

function applyResourceFields(target, p, isInsert) {
  if (hasOwn(p, 'category_slug')) target.category_slug = p.category_slug ? String(p.category_slug) : null;
  if (hasOwn(p, 'parent_id')) target.parent_id = (p.parent_id === null || p.parent_id === undefined || p.parent_id === '') ? null : Number(p.parent_id);
  if (hasOwn(p, 'title')) target.title = String(p.title == null ? '' : p.title).trim();
  if (hasOwn(p, 'subtitle')) target.subtitle = (p.subtitle == null || p.subtitle === '') ? null : String(p.subtitle);
  if (hasOwn(p, 'image_url')) target.image_url = String(p.image_url == null ? '' : p.image_url);
  if (hasOwn(p, 'image_full_url')) target.image_full_url = String(p.image_full_url == null ? '' : p.image_full_url);
  if (hasOwn(p, 'target_url')) target.target_url = p.target_url ? String(p.target_url) : null;
  if (hasOwn(p, 'tag')) target.tag = p.tag ? String(p.tag) : null;
  if (hasOwn(p, 'hide_badge')) target.hide_badge = !!p.hide_badge;
  if (hasOwn(p, 'emoji')) target.emoji = p.emoji ? String(p.emoji) : null;
  if (hasOwn(p, 'theme')) target.theme = String(p.theme || '#4f46e5');
  if (hasOwn(p, 'cover_kind')) target.cover_kind = String(p.cover_kind || 'photo');
  if (hasOwn(p, 'cover_art')) target.cover_art = p.cover_art ? String(p.cover_art) : null;
  if (hasOwn(p, 'gallery')) target.gallery = Array.isArray(p.gallery) ? p.gallery.slice(0, 12).map(function (x) { return String(x); }) : [];
  if (hasOwn(p, 'is_published')) target.is_published = p.is_published !== false;
  if (hasOwn(p, 'sort_order')) target.sort_order = Number(p.sort_order) || 0;
  if (hasOwn(p, 'updated_at')) target.updated_at = p.updated_at || nowIso();
  if (isInsert) {
    if (!hasOwn(p, 'sort_order')) target.sort_order = 0;
    if (!hasOwn(p, 'is_published')) target.is_published = true;
    if (!hasOwn(p, 'gallery')) target.gallery = [];
    if (!hasOwn(p, 'image_full_url')) target.image_full_url = target.image_url || '';
    if (!target.updated_at) target.updated_at = nowIso();
    if (!target.created_at) target.created_at = nowIso();
  }
}

function isDescendant(resources, candidateId, id) {
  let cur = Number(candidateId);
  const seen = new Set();
  while (cur != null && !Number.isNaN(cur) && !seen.has(cur)) {
    if (cur === Number(id)) return true;
    seen.add(cur);
    const node = resources.find(function (r) { return Number(r.id) === cur; });
    cur = node && node.parent_id != null ? Number(node.parent_id) : null;
  }
  return false;
}

/* ── RPC 实现 ─────────────────────────────────────────── */
async function handleRpc(env, origin, fn, body, user) {
  body = body || {};
  const state = await getState(env, { fresh: true, origin: origin });

  if (fn === 'admin_token_valid') return jsonResponse(true);

  if (fn === 'admin_read_all') {
    return jsonResponse({
      ok: true,
      categories: state.categories,
      resources: state.resources,
      admins: [],
      settings: state.settings,
    });
  }

  if (fn === 'admin_exec') {
    const table = String(body.p_table || '');
    const op = String(body.p_op || '');
    const p = body.p_payload && typeof body.p_payload === 'object' ? body.p_payload : {};

    if (table === 'resources') {
      if (op === 'insert') {
        const r = { id: maxId(state.resources) + 1 };
        applyResourceFields(r, p, true);
        if (!r.title) return jsonResponse({ ok: false, error: '资源标题不能为空' });
        if (r.parent_id != null) {
          const parent = state.resources.find(function (x) { return Number(x.id) === Number(r.parent_id); });
          if (!parent) return jsonResponse({ ok: false, error: '上级资源不存在' });
        }
        if (!hasOwn(p, 'sort_order')) r.sort_order = maxSortOrder(state.resources) + 10;
        state.resources.push(r);
        await saveState(env, state);
        return jsonResponse({ ok: true, id: r.id });
      }
      if (op === 'update') {
        const id = Number(p.id);
        const target = state.resources.find(function (x) { return Number(x.id) === id; });
        if (!target) return jsonResponse({ ok: false, error: '资源不存在或已被删除' });
        if (hasOwn(p, 'parent_id') && p.parent_id != null && p.parent_id !== '') {
          const pid = Number(p.parent_id);
          if (pid === id) return jsonResponse({ ok: false, error: '不能把资源设为自己的子级' });
          if (!state.resources.some(function (x) { return Number(x.id) === pid; })) return jsonResponse({ ok: false, error: '上级资源不存在' });
          if (isDescendant(state.resources, pid, id)) return jsonResponse({ ok: false, error: '不能把资源移动到自己的子级下' });
        }
        applyResourceFields(target, p, false);
        target.updated_at = nowIso();
        await saveState(env, state);
        return jsonResponse({ ok: true, id: id });
      }
      if (op === 'delete') {
        const ids = Array.isArray(p.ids) ? p.ids.map(Number) : (p.id != null ? [Number(p.id)] : []);
        if (!ids.length) return jsonResponse({ ok: false, error: '缺少要删除的资源' });
        const removed = [];
        state.resources = state.resources.filter(function (r) {
          if (ids.indexOf(Number(r.id)) !== -1) { removed.push(Number(r.id)); return false; }
          return true;
        });
        const removedSet = new Set(removed);
        state.resources.forEach(function (r) {
          if (r.parent_id != null && removedSet.has(Number(r.parent_id))) r.parent_id = null;
        });
        await saveState(env, state);
        return jsonResponse({ ok: true, ids: removed });
      }
      if (op === 'bulk_publish') {
        const ids = Array.isArray(p.ids) ? p.ids.map(Number) : [];
        const val = p.is_published !== false;
        let n = 0;
        state.resources.forEach(function (r) {
          if (ids.indexOf(Number(r.id)) !== -1) { r.is_published = val; r.updated_at = nowIso(); n++; }
        });
        await saveState(env, state);
        return jsonResponse({ ok: true, ids: ids.slice(0, n) });
      }
      if (op === 'bulk_category') {
        const ids = Array.isArray(p.ids) ? p.ids.map(Number) : [];
        const slug = p.category_slug ? String(p.category_slug) : null;
        let n = 0;
        state.resources.forEach(function (r) {
          if (ids.indexOf(Number(r.id)) !== -1) { r.category_slug = slug; r.updated_at = nowIso(); n++; }
        });
        await saveState(env, state);
        return jsonResponse({ ok: true, ids: ids.slice(0, n) });
      }
      if (op === 'reparent') {
        const id = Number(p.id);
        const pid = (p.parent_id === null || p.parent_id === undefined || p.parent_id === '') ? null : Number(p.parent_id);
        const target = state.resources.find(function (x) { return Number(x.id) === id; });
        if (!target) return jsonResponse({ ok: false, error: '资源不存在' });
        if (pid != null) {
          if (pid === id) return jsonResponse({ ok: false, error: '不能把资源设为自己的子级' });
          if (!state.resources.some(function (x) { return Number(x.id) === pid; })) return jsonResponse({ ok: false, error: '目标资源不存在' });
          if (isDescendant(state.resources, pid, id)) return jsonResponse({ ok: false, error: '不能把资源移动到自己的子级下' });
        }
        target.parent_id = pid;
        target.updated_at = nowIso();
        await saveState(env, state);
        return jsonResponse({ ok: true, ids: [id] });
      }
      if (op === 'reorder') {
        const ids = Array.isArray(p.ids) ? p.ids.map(Number) : [];
        const byId = new Map(state.resources.map(function (r) { return [Number(r.id), r]; }));
        ids.forEach(function (id, i) {
          const r = byId.get(id);
          if (r) { r.sort_order = (i + 1) * 10; r.updated_at = nowIso(); }
        });
        await saveState(env, state);
        return jsonResponse({ ok: true, ids: ids });
      }
      return jsonResponse({ ok: false, error: '不支持的资源操作：' + op });
    }

    if (table === 'categories') {
      if (op === 'insert') {
        const slug = String(p.slug || '').trim().toLowerCase();
        if (!/^[a-z0-9-]+$/.test(slug)) return jsonResponse({ ok: false, error: '分类标识只能包含小写字母、数字和连字符' });
        if (state.categories.some(function (c) { return c.slug === slug; })) return jsonResponse({ ok: false, error: '分类标识已存在' });
        const name = String(p.name || '').trim();
        if (!name) return jsonResponse({ ok: false, error: '分类名称不能为空' });
        const c = {
          id: maxId(state.categories) + 1,
          slug: slug,
          name: name,
          icon: p.icon ? String(p.icon) : '📁',
          description: p.description ? String(p.description) : null,
          theme: p.theme ? String(p.theme) : '#6366f1',
          sort_order: hasOwn(p, 'sort_order') ? (Number(p.sort_order) || 0) : (maxSortOrder(state.categories) + 10),
          is_published: p.is_published !== false,
          created_at: nowIso(),
          updated_at: p.updated_at || nowIso(),
        };
        state.categories.push(c);
        await saveState(env, state);
        return jsonResponse({ ok: true, id: c.id });
      }
      if (op === 'update') {
        const id = Number(p.id);
        const target = state.categories.find(function (c) { return Number(c.id) === id; });
        if (!target) return jsonResponse({ ok: false, error: '分类不存在或已被删除' });
        if (hasOwn(p, 'name')) {
          const name = String(p.name || '').trim();
          if (!name) return jsonResponse({ ok: false, error: '分类名称不能为空' });
          target.name = name;
        }
        if (hasOwn(p, 'icon')) target.icon = p.icon ? String(p.icon) : '📁';
        if (hasOwn(p, 'description')) target.description = p.description ? String(p.description) : null;
        if (hasOwn(p, 'theme')) target.theme = String(p.theme || '#6366f1');
        if (hasOwn(p, 'sort_order')) target.sort_order = Number(p.sort_order) || 0;
        if (hasOwn(p, 'is_published')) target.is_published = p.is_published !== false;
        target.updated_at = nowIso();
        await saveState(env, state);
        return jsonResponse({ ok: true, id: id });
      }
      if (op === 'delete') {
        const id = Number(p.id != null ? p.id : (Array.isArray(p.ids) ? p.ids[0] : NaN));
        const target = state.categories.find(function (c) { return Number(c.id) === id; });
        if (!target) return jsonResponse({ ok: false, error: '分类不存在' });
        state.categories = state.categories.filter(function (c) { return Number(c.id) !== id; });
        state.resources.forEach(function (r) {
          if (r.category_slug === target.slug) r.category_slug = null;
        });
        await saveState(env, state);
        return jsonResponse({ ok: true, id: id, ids: [id] });
      }
      if (op === 'reorder') {
        const ids = Array.isArray(p.ids) ? p.ids.map(Number) : [];
        const byId = new Map(state.categories.map(function (c) { return [Number(c.id), c]; }));
        ids.forEach(function (id, i) {
          const c = byId.get(id);
          if (c) { c.sort_order = (i + 1) * 10; c.updated_at = nowIso(); }
        });
        await saveState(env, state);
        return jsonResponse({ ok: true, ids: ids });
      }
      return jsonResponse({ ok: false, error: '不支持的分类操作：' + op });
    }

    if (table === 'settings') {
      const key = String(p.key || '').trim();
      if (!key) return jsonResponse({ ok: false, error: '设置键不能为空' });
      if (op === 'set') {
        state.settings = state.settings || {};
        state.settings[key] = p.value == null ? '' : String(p.value);
        await saveState(env, state);
        return jsonResponse({ ok: true, key: key });
      }
      if (op === 'unset') {
        state.settings = state.settings || {};
        delete state.settings[key];
        await saveState(env, state);
        return jsonResponse({ ok: true, key: key });
      }
      return jsonResponse({ ok: false, error: '不支持的设置操作：' + op });
    }

    return jsonResponse({ ok: false, error: '未知数据表：' + table });
  }

  if (fn === 'admin_exec2') {
    const op = String(body.p_op || '');
    const p = body.p_payload && typeof body.p_payload === 'object' ? body.p_payload : {};
    if (op === 'toggle_resource') {
      const id = Number(p.id);
      const target = state.resources.find(function (r) { return Number(r.id) === id; });
      if (!target) return jsonResponse({ ok: false, error: '资源不存在' });
      target.is_published = target.is_published === false;
      target.updated_at = nowIso();
      await saveState(env, state);
      return jsonResponse({ ok: true, id: id, is_published: target.is_published });
    }
    if (op === 'toggle_category') {
      const id = Number(p.id);
      const target = state.categories.find(function (c) { return Number(c.id) === id; });
      if (!target) return jsonResponse({ ok: false, error: '分类不存在' });
      target.is_published = target.is_published === false;
      target.updated_at = nowIso();
      await saveState(env, state);
      return jsonResponse({ ok: true, id: id, is_published: target.is_published });
    }
    if (op === 'logout') {
      invalidateStateCache();
      return jsonResponse({ ok: true });
    }
    if (op === 'set_invite_code') {
      return jsonResponse({ ok: false, error: '账号与权限统一在主站管理员工作台管理' });
    }
    return jsonResponse({ ok: false, error: '不支持的操作：' + op });
  }

  if (fn === 'admin_media_list') {
    const rows = await readMediaMetaRows(env);
    const map = new Map();
    rows.forEach(function (r) { map.set(String(r.id), r); });
    Object.keys(state.media || {}).forEach(function (id) {
      if (!map.has(String(id))) {
        const m = state.media[id] || {};
        map.set(String(id), { id: Number(id), name: '素材 ' + id, mime: m.mime || 'image/webp', bytes: 0, created_at: state.updated_at || Date.now(), storage: 'static', has_thumb: 1 });
      }
    });
    const refs = countMediaRefs(state);
    const items = Array.from(map.values()).map(function (r) {
      const sid = String(r.id);
      const ref = refs.get(sid) || { count: 0, settings: false };
      const m = (state.media || {})[sid] || {};
      return {
        id: Number(r.id),
        name: r.name || ('素材 ' + sid),
        mime: r.mime || m.mime || 'image/webp',
        bytes: Number(r.bytes) || 0,
        created_at: r.created_at ? new Date(Number(r.created_at)).toISOString() : null,
        ref_count: ref.count,
        used_in_settings: ref.settings,
        has_thumb: r.has_thumb !== 0,
      };
    }).sort(function (a, b) { return b.id - a.id; });
    return jsonResponse({ ok: true, items: items });
  }

  if (fn === 'media_public_read_thumbs' || fn === 'media_public_read_full' || fn === 'media_public_read') {
    let ids = [];
    if (Array.isArray(body.p_ids)) ids = body.p_ids;
    else if (body.p_ids != null && body.p_ids !== '') ids = String(body.p_ids).split(',');
    else if (body.p_id != null) ids = [body.p_id];
    ids = ids.map(function (x) { return String(x).trim(); }).filter(Boolean).slice(0, 120);
    const kind = fn === 'media_public_read_thumbs' ? 'thumb' : 'full';
    const out = {};
    for (let i = 0; i < ids.length; i += 12) {
      const batch = ids.slice(i, i + 12);
      await Promise.all(batch.map(async function (id) {
        if (!state.media || !state.media[id]) return;
        const got = await getMediaBytes(env, origin, state, id, kind);
        if (!got || !got.bytes || !got.bytes.length) return;
        const b64 = bytesToB64(got.bytes);
        if (kind === 'thumb') out[id] = { mime: got.mime || 'image/webp', thumb: b64 };
        else out[id] = { mime: got.mime || 'image/jpeg', data: b64 };
      }));
    }
    return jsonResponse(out);
  }

  if (fn === 'admin_upload_media') {
    if (!env.KC_MEDIA) return jsonResponse({ ok: false, error: '媒体存储（KV）未配置' });
    let fullBytes, thumbBytes;
    try {
      fullBytes = b64ToBytes(body.p_data);
      thumbBytes = body.p_thumb ? b64ToBytes(body.p_thumb) : new Uint8Array(0);
    } catch (e) {
      return jsonResponse({ ok: false, error: '图片数据格式不正确' });
    }
    if (!fullBytes.length) return jsonResponse({ ok: false, error: '图片内容为空' });
    if (fullBytes.length > 12 * 1024 * 1024) return jsonResponse({ ok: false, error: '图片过大（上限 12MB）' });
    if (thumbBytes.length > 3 * 1024 * 1024) return jsonResponse({ ok: false, error: '缩略图过大' });
    const fullMime = String(body.p_mime || '') || detectMime(fullBytes) || 'image/jpeg';
    const thumbMime = thumbBytes.length ? (detectMime(thumbBytes) || 'image/webp') : '';
    const rows = await readMediaMetaRows(env);
    let maxMediaId = maxId(rows);
    Object.keys(state.media || {}).forEach(function (id) { const n = Number(id); if (Number.isFinite(n) && n > maxMediaId) maxMediaId = n; });
    const id = maxMediaId + 1;
    const fullKey = 'full/' + id;
    const thumbKey = 'thumb/' + id;
    try {
      await env.KC_MEDIA.put(fullKey, fullBytes.buffer.slice(fullBytes.byteOffset, fullBytes.byteOffset + fullBytes.byteLength), { metadata: { mime: fullMime } });
      if (thumbBytes.length) {
        await env.KC_MEDIA.put(thumbKey, thumbBytes.buffer.slice(thumbBytes.byteOffset, thumbBytes.byteOffset + thumbBytes.byteLength), { metadata: { mime: thumbMime } });
      }
    } catch (e) {
      return jsonResponse({ ok: false, error: '素材写入失败，请重试' });
    }
    const name = String(body.p_name || '').trim().slice(0, 120) || ('素材 ' + id);
    const now = Date.now();
    try {
      await env.DB.prepare(
        'INSERT OR REPLACE INTO kc_media (id, name, mime, bytes, created_at, storage, has_thumb) VALUES (?, ?, ?, ?, ?, ?, ?)'
      ).bind(id, name, fullMime, fullBytes.length, now, 'kv', thumbBytes.length ? 1 : 0).run();
    } catch (e) {
      await ensureSchema(env);
      await env.DB.prepare(
        'INSERT OR REPLACE INTO kc_media (id, name, mime, bytes, created_at, storage, has_thumb) VALUES (?, ?, ?, ?, ?, ?, ?)'
      ).bind(id, name, fullMime, fullBytes.length, now, 'kv', thumbBytes.length ? 1 : 0).run();
    }
    state.media = state.media || {};
    state.media[String(id)] = { thumb: 'media/thumb/' + id + '.webp', full: 'media/full/' + id + '.webp', mime: fullMime, storage: 'kv' };
    await saveState(env, state);
    return jsonResponse({ ok: true, id: id });
  }

  if (fn === 'admin_media_set_thumb') {
    if (!env.KC_MEDIA) return jsonResponse({ ok: false, error: '媒体存储（KV）未配置' });
    const id = Number(body.p_id);
    if (!id || !state.media || !state.media[String(id)]) return jsonResponse({ ok: false, error: '素材不存在' });
    let thumbBytes;
    try { thumbBytes = b64ToBytes(body.p_thumb); } catch (e) { return jsonResponse({ ok: false, error: '缩略图数据格式不正确' }); }
    if (!thumbBytes.length) return jsonResponse({ ok: false, error: '缩略图为空' });
    if (thumbBytes.length > 3 * 1024 * 1024) return jsonResponse({ ok: false, error: '缩略图过大' });
    try {
      await env.KC_MEDIA.put('thumb/' + id, thumbBytes.buffer.slice(thumbBytes.byteOffset, thumbBytes.byteOffset + thumbBytes.byteLength), { metadata: { mime: detectMime(thumbBytes) || 'image/webp' } });
    } catch (e) {
      return jsonResponse({ ok: false, error: '缩略图写入失败' });
    }
    const row = await readMediaMetaRow(env, id);
    if (row) {
      await env.DB.prepare('UPDATE kc_media SET has_thumb = 1 WHERE id = ?').bind(id).run();
    } else {
      const m = state.media[String(id)] || {};
      const now = Date.now();
      await env.DB.prepare(
        'INSERT OR REPLACE INTO kc_media (id, name, mime, bytes, created_at, storage, has_thumb) VALUES (?, ?, ?, ?, ?, ?, ?)'
      ).bind(id, '素材 ' + id, m.mime || 'image/webp', 0, now, 'kv', 1).run();
    }
    return jsonResponse({ ok: true });
  }

  if (fn === 'admin_media_exec') {
    const op = String(body.p_op || '');
    const p = body.p_payload && typeof body.p_payload === 'object' ? body.p_payload : {};
    if (op === 'rename') {
      const id = Number(p.id);
      const name = String(p.name || '').trim().slice(0, 120);
      if (!id || !name) return jsonResponse({ ok: false, error: '素材名称不能为空' });
      if (!state.media || !state.media[String(id)]) return jsonResponse({ ok: false, error: '素材不存在' });
      const row = await readMediaMetaRow(env, id);
      if (row) {
        await env.DB.prepare('UPDATE kc_media SET name = ? WHERE id = ?').bind(name, id).run();
      } else {
        const m = state.media[String(id)] || {};
        await env.DB.prepare(
          'INSERT OR REPLACE INTO kc_media (id, name, mime, bytes, created_at, storage, has_thumb) VALUES (?, ?, ?, ?, ?, ?, ?)'
        ).bind(id, name, m.mime || 'image/webp', 0, Date.now(), 'static', 1).run();
      }
      return jsonResponse({ ok: true });
    }
    if (op === 'delete') {
      const id = Number(p.id);
      if (!id) return jsonResponse({ ok: false, error: '缺少素材编号' });
      if (state.media) delete state.media[String(id)];
      try { await env.DB.prepare('DELETE FROM kc_media WHERE id = ?').bind(id).run(); } catch (e) { await ensureSchema(env); }
      try {
        if (env.KC_MEDIA) {
          await env.KC_MEDIA.delete('thumb/' + id);
          await env.KC_MEDIA.delete('full/' + id);
        }
      } catch (e) { /* 忽略存储删除失败 */ }
      await saveState(env, state);
      return jsonResponse({ ok: true, deleted: 1 });
    }
    if (op === 'delete_unused') {
      const used = usedMediaIds(state);
      const rows = await readMediaMetaRows(env);
      const candidates = new Set();
      rows.forEach(function (r) { candidates.add(String(r.id)); });
      Object.keys(state.media || {}).forEach(function (id) { candidates.add(String(id)); });
      let deleted = 0;
      for (const sid of Array.from(candidates)) {
        if (used.has(sid)) continue;
        const id = Number(sid);
        if (state.media) delete state.media[sid];
        try { await env.DB.prepare('DELETE FROM kc_media WHERE id = ?').bind(id).run(); } catch (e) { /* ignore */ }
        try {
          if (env.KC_MEDIA) {
            await env.KC_MEDIA.delete('thumb/' + sid);
            await env.KC_MEDIA.delete('full/' + sid);
          }
        } catch (e) { /* ignore */ }
        deleted++;
      }
      if (deleted) await saveState(env, state);
      return jsonResponse({ ok: true, deleted: deleted });
    }
    return jsonResponse({ ok: false, error: '不支持的素材操作：' + op });
  }

  return jsonResponse({ ok: false, error: '未知操作：' + fn });
}

export async function handleAdminApi(request, env, user, origin) {
  const url = new URL(request.url);
  if (!user) return jsonResponse({ ok: false, error: '请先登录' }, 401);
  if (user.role !== 'admin') return jsonResponse({ ok: false, error: '需要管理员权限' }, 403);
  const pathname = url.pathname;
  if (request.method === 'GET' && pathname === '/api/kc-admin/rest/site_settings') {
    const state = await getState(env, { fresh: true, origin: origin || url.origin });
    const settings = state.settings || {};
    const rows = Object.keys(settings).sort().map(function (k) { return { key: k, value: settings[k] }; });
    return jsonResponse(rows);
  }
  const m = pathname.match(/^\/api\/kc-admin\/rest\/rpc\/([a-z0-9_]+)$/);
  if (m && request.method === 'POST') {
    let body = {};
    try { body = await request.json(); } catch (e) { body = {}; }
    try {
      return await handleRpc(env, origin || url.origin, m[1], body, user);
    } catch (e) {
      return jsonResponse({ ok: false, error: '服务异常：' + ((e && e.message) || '请重试') }, 500);
    }
  }
  return jsonResponse({ ok: false, error: '接口不存在' }, 404);
}

export { getState, buildPublicData, getMediaBytes };

/** 校验并读取 /media/(thumb|full)/<id> 请求 */
export async function handleMediaRequest(request, env, state, origin, match) {
  const kind = match[1];
  const id = String(match[2]);
  if (!state.media || !state.media[id]) {
    return new Response('Not Found', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }
  const got = await getMediaBytes(env, origin, state, id, kind);
  if (!got || !got.bytes || !got.bytes.length) {
    return new Response('Not Found', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  }
  const headers = {
    'Content-Type': got.mime || (kind === 'thumb' ? 'image/webp' : 'image/jpeg'),
    'Content-Length': String(got.bytes.length),
    'Cache-Control': 'public, max-age=604800, stale-while-revalidate=86400',
    'X-Content-Type-Options': 'nosniff',
  };
  return new Response(request.method === 'HEAD' ? null : got.bytes, { status: 200, headers: headers });
}