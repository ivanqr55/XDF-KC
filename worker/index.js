// kc.jerrykc.online（科创招生资源库）门禁 Worker
// 允许角色：teacher / ops / admin（CodeStar 统一登录，Cookie cs_session 在 *.jerrykc.online 共享）
// 未登录 → 302 到统一登录页；其他角色 → 302 回各自首页（学员去课堂，其他去门户）
// 管理员后台：/admin/（仅 admin），数据存 D1 kc_state / kc_media，素材文件存 KV KC_MEDIA
import {
  handleAdminApi,
  handleMediaRequest,
  getState,
  buildPublicData,
} from './kc_admin.js';

const LOGIN_URL = 'https://jerrykc.online/login';
const SITE_URL = 'https://kc.jerrykc.online/';
const COOKIE_NAME = 'cs_session';
const ALLOWED_ROLES = ['teacher', 'ops', 'admin'];
const CACHE_TTL = 15000;

// 全站统一安全响应头
const SECURITY_HEADERS = {
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
  'Content-Security-Policy': "frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
};
function secHeaders(extra) {
  return Object.assign({}, SECURITY_HEADERS, extra || {});
}
function withSecurity(res) {
  const headers = new Headers(res.headers);
  Object.keys(SECURITY_HEADERS).forEach(function (k) { headers.set(k, SECURITY_HEADERS[k]); });
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers: headers });
}

function parseCookies(request) {
  const out = {};
  const raw = request.headers.get('Cookie') || '';
  raw.split(';').forEach(function (part) {
    const i = part.indexOf('=');
    if (i < 0) return;
    const k = part.slice(0, i).trim();
    const v = part.slice(i + 1).trim();
    if (k) out[k] = decodeURIComponent(v);
  });
  return out;
}

function clearCookies(request) {
  const host = new URL(request.url).hostname;
  const base = COOKIE_NAME + '=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax';
  const list = [base + '; Domain=jerrykc.online'];
  if (host === 'jerrykc.online' || host.endsWith('.jerrykc.online')) list.push(base);
  return list;
}

async function getAuthUser(request, env) {
  const token = parseCookies(request)[COOKIE_NAME];
  if (!token) return null;
  const now = Date.now();
  const hit = authCache.get(token);
  if (hit && hit.exp > now) return hit.user;
  try {
    const row = await env.DB.prepare(
      'SELECT s.expires_at, u.id, u.role, u.username, u.display_name, u.disabled FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ?'
    ).bind(token).first();
    if (!row) { authCache.delete(token); return null; }
    if (!row.expires_at || row.expires_at < now || row.disabled) {
      authCache.delete(token);
      try { await env.DB.prepare('DELETE FROM sessions WHERE token = ?').bind(token).run(); } catch (e) { /* ignore */ }
      return null;
    }
    const user = { role: row.role, username: row.username, displayName: row.display_name || row.username };
    if (authCache.size > 500) authCache.clear();
    authCache.set(token, { user: user, exp: now + CACHE_TTL });
    return user;
  } catch (e) {
    return null;
  }
}

const authCache = new Map();

function logoutInjectHtml() {
  return '<a id="jkLogout" href="/logout" title="退出登录" style="position:fixed;right:16px;bottom:16px;z-index:2147483000;display:inline-flex;align-items:center;gap:6px;padding:9px 14px;border-radius:999px;background:rgba(16,19,34,.86);color:#fff;font:600 12.5px/1 -apple-system,\'PingFang SC\',\'Microsoft YaHei\',sans-serif;text-decoration:none;box-shadow:0 10px 24px -10px rgba(16,19,34,.5)">退出登录</a>';
}

function homeForRole(role) {
  return role === 'student' ? 'https://class.jerrykc.online/' : 'https://jerrykc.online/';
}

function loginRedirect(url, request) {
  let next = SITE_URL;
  if (url.pathname.startsWith('/admin')) next = url.origin + '/admin/';
  return new Response(null, {
    status: 302,
    headers: secHeaders({ Location: LOGIN_URL + '?next=' + encodeURIComponent(next), 'Cache-Control': 'no-store' }),
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === '/logout') {
      const token = parseCookies(request)[COOKIE_NAME];
      if (token) {
        authCache.delete(token);
        try { await env.DB.prepare('DELETE FROM sessions WHERE token = ?').bind(token).run(); } catch (e) { /* ignore */ }
      }
      const res = new Response(null, {
        status: 302,
        headers: secHeaders({ Location: LOGIN_URL + '?next=' + encodeURIComponent(SITE_URL), 'Cache-Control': 'no-store' }),
      });
      clearCookies(request).forEach(function (c) { res.headers.append('Set-Cookie', c); });
      return res;
    }

    const user = await getAuthUser(request, env);

    // 后台管理 API：一律先校验统一登录会话与 admin 角色
    if (url.pathname.startsWith('/api/kc-admin/')) {
      const apiRes = await handleAdminApi(request, env, user, url.origin);
      return withSecurity(apiRes);
    }

    if (!user) return loginRedirect(url, request);

    if (ALLOWED_ROLES.indexOf(user.role) === -1) {
      // 不需要看资源库的角色（学员）不显示提示页，直接送回 CodeStar 课堂
      return new Response(null, {
        status: 302,
        headers: secHeaders({ Location: homeForRole(user.role), 'Cache-Control': 'no-store' }),
      });
    }

    // 后台页面：仅管理员可进入
    if (url.pathname === '/admin' || url.pathname === '/admin/' || url.pathname === '/admin/index.html') {
      if (user.role !== 'admin') {
        return new Response(null, {
          status: 302,
          headers: secHeaders({ Location: homeForRole(user.role), 'Cache-Control': 'no-store' }),
        });
      }
      if (url.pathname === '/admin') {
        return new Response(null, {
          status: 302,
          headers: secHeaders({ Location: '/admin/', 'Cache-Control': 'no-store' }),
        });
      }
      const pageRes = await env.ASSETS.fetch(new Request(url.origin + '/admin/index.html', { headers: { 'Accept': 'text/html' } }));
      if (!pageRes.ok) return withSecurity(new Response('Not Found', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }));
      let html = await pageRes.text();
      const authInfo = JSON.stringify({ role: user.role, username: user.username, displayName: user.displayName }).replace(/</g, '\\u003c');
      const authTag = '<script>window.__KC_ADMIN_AUTH__=' + authInfo + ';</script>';
      if (html.indexOf('</head>') !== -1) html = html.replace('</head>', authTag + '</head>');
      else html = authTag + html;
      const headers = new Headers(pageRes.headers);
      Object.keys(SECURITY_HEADERS).forEach(function (k) { headers.set(k, SECURITY_HEADERS[k]); });
      headers.set('Cache-Control', 'no-store');
      headers.delete('Content-Length');
      headers.delete('ETag');
      return new Response(request.method === 'HEAD' ? null : html, { status: pageRes.status, headers: headers });
    }

    // 媒体文件：优先 KV，缺失时回退旧静态文件
    const mediaMatch = url.pathname.match(/^\/media\/(thumb|full)\/(\d+)(?:\.webp)?$/);
    if (mediaMatch) {
      try {
        const state = await getState(env, { origin: url.origin });
        const mediaRes = await handleMediaRequest(request, env, state, url.origin, mediaMatch);
        return withSecurity(mediaRes);
      } catch (e) {
        const fallback = await env.ASSETS.fetch(request);
        return withSecurity(fallback);
      }
    }

    const res = await env.ASSETS.fetch(request);
    const ct = res.headers.get('content-type') || '';
    if (res.ok && ct.includes('text/html') && (request.method === 'GET' || request.method === 'HEAD')) {
      let html = await res.text();

      // 管理员入口仅管理员可见，非管理员从页面源码中直接移除
      if (user.role !== 'admin') {
        html = html.replace(/<a\b[^>]*\bid="adminEntry"[^>]*>[\s\S]*?<\/a>/, '');
      }

      // 把后台数据（D1 实时状态，隐藏项已过滤）内联进页面，首帧同步渲染，避免 CLS 且省掉 fetch
      try {
        const state = await getState(env, { origin: url.origin });
        const dt = JSON.stringify(buildPublicData(state));
        const safe = dt.replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
        const tag = '<script>window.__KC_DATA__=' + safe + ';</script>';
        const marker = '<script src="assets/palette.js';
        if (html.indexOf(marker) !== -1) html = html.replace(marker, tag + marker);
        else html = html.replace('</body>', tag + '</body>');
      } catch (e) {
        try {
          const dres = await env.ASSETS.fetch(new Request(url.origin + '/data.json', { headers: { 'Accept': 'application/json' } }));
          if (dres.ok) {
            const dt = await dres.text();
            const safe = dt.replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
            const tag = '<script>window.__KC_DATA__=' + safe + ';</script>';
            const marker = '<script src="assets/palette.js';
            if (html.indexOf(marker) !== -1) html = html.replace(marker, tag + marker);
            else html = html.replace('</body>', tag + '</body>');
          }
        } catch (e2) { /* 内联失败时前端会自动回退到 fetch data.json */ }
      }

      html = html.replace('</body>', logoutInjectHtml() + '</body>');
      const headers = new Headers(res.headers);
      Object.keys(SECURITY_HEADERS).forEach(function (k) { headers.set(k, SECURITY_HEADERS[k]); });
      headers.set('Cache-Control', 'no-store');
      headers.delete('Content-Length');
      headers.delete('ETag');
      return new Response(request.method === 'HEAD' ? null : html, { status: res.status, headers: headers });
    }
    return withSecurity(res);
  },
};