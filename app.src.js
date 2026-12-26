import { VideoSampleSource as GkVSS, VideoSample as GkVS } from "mediabunny";

// ================= phones and tablets: keep a private copy of your media =================
// Chrome on Android asks "Allow this site to view..." every time a saved file is reopened. On touch devices we keep
// a copy of each video and sound you open inside the app's own storage, so reopening never asks again.
(() => {
  if (typeof FileSystemFileHandle === "undefined" || !navigator.storage || !navigator.storage.getDirectory) return;
  const P = FileSystemFileHandle.prototype, oQ = P.queryPermission, oR = P.requestPermission, oG = P.getFile;
  if (!oG || P.__gkLib) return; P.__gkLib = true;
  const touch = () => document.body && document.body.classList.contains("m");
  let dbp; const db = () => dbp || (dbp = new Promise((res, rej) => { const r = indexedDB.open("gk-lib", 1); r.onupgradeneeded = () => r.result.createObjectStore("e", { keyPath: "id" }); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }));
  const tx = async (mode, f) => { const d = await db(); return new Promise((res, rej) => { const t = d.transaction("e", mode), st = t.objectStore("e"), q = f(st); t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error); }); };
  const all = () => tx("readonly", (st) => st.getAll()).catch(() => []);
  const dir = async () => (await navigator.storage.getDirectory()).getDirectoryHandle("library", { create: true });
  async function find(h) { for (const e of await all()) { try { if (e.handle && await e.handle.isSameEntry(h)) return e; } catch {} } return null; }
  async function copyOf(h) {
    const e = await find(h); if (!e || !e.done) return null;
    try { const f = await (await (await dir()).getFileHandle(e.opfs)).getFile(); if (f.size !== e.size) return null; e.used = Date.now(); tx("readwrite", (st) => st.put(e)).catch(() => {}); return new File([f], e.name, { type: e.type || f.type, lastModified: e.lastModified || f.lastModified }); } catch { return null; }
  }
  const busy = new Set();
  async function add(h, file) {
    if (!touch() || !file || file.size < 1 || file.size > 6e9 || !/^(video|audio)\//.test(file.type || "") && !/\.(mp4|mov|m4v|webm|mkv|mp3|wav|m4a|aac|flac|ogg|opus)$/i.test(file.name)) return;
    const key = `${file.name}|${file.size}|${file.lastModified}`; if (busy.has(key)) return;
    if (await find(h)) return; busy.add(key);
    // wait until the smooth copy is done, so the tablet is never doing two heavy jobs at once
    while (typeof vn !== "undefined" && (vn.busy || vn.queue.length)) await new Promise((z) => setTimeout(z, 3000));
    try {
      try { navigator.storage.persist && await navigator.storage.persist(); } catch {}
      const est = navigator.storage.estimate ? await navigator.storage.estimate() : null;
      if (est && est.quota && est.usage + file.size > est.quota * 0.8) await evict(file.size, est);
      const id = key, opfs = "m-" + Math.random().toString(36).slice(2) + "-" + file.name.replace(/[^\w.-]+/g, "_");
      const fh = await (await dir()).getFileHandle(opfs, { create: true }), w = await fh.createWritable();
      await file.stream().pipeTo(w);
      await tx("readwrite", (st) => st.put({ id, handle: h, opfs, name: file.name, size: file.size, type: file.type, lastModified: file.lastModified, used: Date.now(), done: true }));
    } catch (e) { console.warn("library copy", e); } finally { busy.delete(key); }
  }
  async function evict(need, est) {
    const list = (await all()).sort((a, b) => (a.used || 0) - (b.used || 0)); let free = est.quota * 0.8 - est.usage;
    for (const e of list) { if (free >= need) break; try { await (await dir()).removeEntry(e.opfs); } catch {} await tx("readwrite", (st) => st.delete(e.id)).catch(() => {}); free += e.size; }
  }
  P.queryPermission = async function (o) { const r = await oQ.call(this, o); if (r === "granted" || !touch()) return r; return (await copyOf(this)) ? "granted" : r; };
  P.requestPermission = async function (o) { if (touch()) { const st = await oQ.call(this, o); if (st !== "granted" && await copyOf(this)) return "granted"; } return oR.call(this, o); };
  P.getFile = async function () {
    if (touch() && await oQ.call(this, { mode: "read" }) !== "granted") { const c = await copyOf(this); if (c) return c; }
    const f = await oG.call(this); add(this, f); return f;
  };
})();
var pp = (e) => Math.max(0, Math.min(1, e)), Wa = [["smooth", "Smooth", "Eases in, moves at one steady speed, eases out"], ["out", "Fast start", "Leaves quickly, settles gently"], ["in", "Slow start", "Builds up, ends fast"], ["snappy", "Snappy", "A quick snap and a long soft settle"], ["back", "Overshoot", "Goes a little past, then settles"], ["linear", "Steady", "The same speed the whole way"], ["hold", "Jump", "No motion: jumps to the next value"]];
function hp(e) {
  let t = (o) => o * o * o - o * o * o * o / 2;
  return e <= 0.28 ? 0.28 * t(e / 0.28) / 0.72 : e >= 1 - 0.28 ? 1 - 0.28 * t((1 - e) / 0.28) / 0.72 : (0.28 * 0.5 + (e - 0.28)) / 0.72;
}
function wo(e, t) {
  switch (t = pp(t), e) {
    case "linear":
      return t;
    case "in":
      return t * t * t;
    case "out":
      return 1 - Math.pow(1 - t, 3);
    case "snappy":
      return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t);
    case "back": {
      let a = t - 1;
      return 1 + (1.4 + 1) * a * a * a + 1.4 * a * a;
    }
    case "hold":
      return t >= 1 ? 1 : 0;
    default:
      return hp(t);
  }
}
function fd(e) {
  let t = "";
  for (let o = 0; o <= 20; o++) {
    let a = o / 20, s = e === "hold" ? o < 20 ? 0 : 1 : wo(e, a);
    t += (o ? "L" : "M") + (3 + a * 18).toFixed(1) + " " + (20 - s * 16).toFixed(1);
  }
  return `<svg viewBox="0 0 24 24" class="ease-ic"><path d="${t}"/></svg>`;
}
function nn(e, t) {
  if (!e || !e.length) return null;
  let o = (d) => ({ x: d.x || 0, y: d.y || 0, s: d.s ?? 1, r: d.r || 0, o: d.o ?? 1 });
  if (t <= e[0].t) return o(e[0]);
  let a = e[e.length - 1];
  if (t >= a.t) return o(a);
  let s = 0;
  for (; s < e.length - 2 && e[s + 1].t <= t; ) s++;
  let i = o(e[s]), r = o(e[s + 1]), l = wo(e[s].e || "smooth", (t - e[s].t) / Math.max(1, e[s + 1].t - e[s].t)), c = (d, f) => d + (f - d) * l;
  return { x: c(i.x, r.x), y: c(i.y, r.y), s: i.s > 0 && r.s > 0 ? i.s * Math.pow(r.s / i.s, l) : c(i.s, r.s), r: c(i.r, r.r), o: c(i.o, r.o) };
}
function md(e) {
  return [{ start: 0, end: e }];
}
function rn(e, t, o) {
  if (o <= t) return e;
  let a = [];
  for (let s of e) {
    if (o <= s.start || t >= s.end) {
      a.push(s);
      continue;
    }
    t > s.start && a.push({ ...s, start: s.start, end: t }), o < s.end && a.push({ ...s, start: o, end: s.end });
  }
  return a.filter((s) => s.end - s.start >= 30);
}
function gd(e, t, o) {
  if (o <= t) return e;
  let a = e.map((l, c) => l.start <= o && l.end >= t ? c : -1).filter((l) => l >= 0);
  if (!a.length) {
    let l = 0, c = -1 / 0;
    e.forEach((f, u) => {
      f.end <= t && f.end > c && (c = f.end, l = u + 1);
    });
    let d = e.map((f) => ({ ...f }));
    return d.splice(l, 0, { start: t, end: o }), d;
  }
  let s = a[0], i = { ...e[s] };
  for (let l of a) i.start = Math.min(i.start, e[l].start), i.end = Math.max(i.end, e[l].end);
  i.start = Math.min(i.start, t), i.end = Math.max(i.end, o);
  let r = [];
  return e.forEach((l, c) => {
    c === s ? r.push(i) : a.includes(c) || r.push({ ...l });
  }), r;
}
function yd(e) {
  for (let t = 1; t < e.length; t++) if (e[t].start < e[t - 1].start) return true;
  return false;
}
function ii(e, t) {
  let o = 0;
  for (let a = 0; a < e.length; a++) {
    let s = e[a].end - e[a].start;
    if (t < o + s) return a;
    o += s;
  }
  return e.length - 1;
}
function Pr(e, t) {
  let o = [];
  for (let a of e) t > a.start + 30 && t < a.end - 30 ? o.push({ ...a, start: a.start, end: t }, { ...a, fx: a.fx ? { ...a.fx } : void 0, adj: a.adj ? { ...a.adj } : void 0, kf: a.kf ? a.kf.map((s) => ({ ...s })) : void 0, start: t, end: a.end }) : o.push(a);
  return o;
}
function ri(e) {
  return e.reduce((t, o) => t + o.end - o.start, 0);
}
function pe(e, t) {
  let o = 0, a = -1, s = 1 / 0;
  for (let i of e) {
    if (t >= i.start && t < i.end) return o + t - i.start;
    i.start > t && i.start < s && (s = i.start, a = o), o += i.end - i.start;
  }
  return a >= 0 ? a : o;
}
function Xe(e, t) {
  let o = 0;
  for (let s of e) {
    let i = s.end - s.start;
    if (t < o + i) return s.start + Math.max(0, t - o);
    o += i;
  }
  let a = e[e.length - 1];
  return a ? a.end - 1 : 0;
}
function rt(e, t) {
  for (let o = 0; o < e.length; o++) if (t >= e[o].start && t < e[o].end) return o;
  return -1;
}
function zr(e, t) {
  if (rt(e, t) >= 0) return null;
  for (let o of e) if (o.start > t) return o.start;
  return 1 / 0;
}
function Gn(e, t) {
  let o = false;
  for (let a of e) for (let s of a.words) {
    let i = t.length ? Math.max(...t.map((c) => c.end)) : 0, r = Math.min((s.start + Math.max(s.start + 1, s.end)) / 2, Math.max(s.start + 1, i - 1)), l = rt(t, r) < 0;
    !!s.cut !== l && (s.cut = l, o = true);
  }
  return o;
}
function bd(e, t, o = 600, a = 140) {
  let s = e.filter((l) => !l.cut).sort((l, c) => l.start - c.start), i = [];
  if (!s.length) return i;
  s[0].start > o && i.push([0, s[0].start - a]);
  for (let l = 1; l < s.length; l++) s[l].start - s[l - 1].end > o && i.push([s[l - 1].end + a, s[l].start - a]);
  let r = s[s.length - 1];
  return t - r.end > o && i.push([r.end + a * 2, t]), i.filter(([l, c]) => c - l > 60);
}
function Br(e, t) {
  let o = [];
  for (let a of e) {
    if (a.hidden) continue;
    let s = a.words.filter((l) => !l.cut).map((l) => ({ ...l, start: pe(t, l.start), end: pe(t, l.end - 1) + 1 }));
    if (!s.length) continue;
    let i = Math.max(pe(t, a.start), 0), r = pe(t, a.end - 1) + 1;
    r <= i || (s[0].start = Math.max(s[0].start, i), o.push({ start: i, end: r, words: s }));
  }
  o.sort((a, s) => a.start - s.start);
  for (let a = 0; a < o.length - 1; a++) o[a].end > o[a + 1].start && (o[a].end = o[a + 1].start);
  return o.filter((a) => a.end > a.start);
}
var ud = (e) => e <= 0 ? 0 : e >= 1 ? 1 : e < 0.5 ? 4 * e * e * e : 1 - Math.pow(-2 * e + 2, 3) / 2, Er = (e) => e <= 0 ? 0 : e >= 1 ? 1 : -(Math.cos(Math.PI * e) - 1) / 2;
function Ir(e, t, o, a) {
  if (t < 0 || a <= 1) return 1;
  let s = e[t], i = s.words.find((c) => c.accent && !c.cut);
  if (!i || o < i.start - 120) return 1;
  let r = ud((o - i.start + 120) / 420), l = ud((o - (s.end - 380)) / 480);
  return 1 + (a - 1) * r * (1 - l);
}
var xo = { none: { name: "None", amt: 0 }, push: { name: "Slow zoom in", amt: 0.08 }, pull: { name: "Slow zoom out", amt: 0.08 }, panL: { name: "Pan left", amt: 0.1 }, panR: { name: "Pan right", amt: 0.1 }, drift: { name: "Gentle drift", amt: 0.05 }, follow: { name: "Follow me", amt: 0.18 }, board: { name: "Follow me at the board", amt: 0.12 } };
function Eo(e, t) {
  if (!e || !e.x || !e.x.length) return null;
  let o = t / 1e3 * e.rate, a = Math.floor(o), s = o - a, i = Math.max(0, Math.min(e.x.length - 1, a)), r = Math.max(0, Math.min(e.x.length - 1, a + 1));
  return { x: e.x[i] + (e.x[r] - e.x[i]) * s, y: e.y[i] + (e.y[r] - e.y[i]) * s };
}
var pa = ["full", "me", "meClose", "board", "boardClose"], Po = { full: "Full frame", me: "Me", meClose: "Me close", board: "Board", boardClose: "Board close" }, eo = (e, t = 0, o = 1) => Math.max(t, Math.min(o, e));
function Un(e, t, o) {
  let a = o / t, s = e ? e.h : 1, i = s * a;
  i > 1 && (i = 1, s = i / a), s > 1 && (s = 1, i = s * a);
  let r = e ? e.cx : 0.5, l = e ? e.cy : 0.5;
  return { x: eo(r - i / 2, 0, 1 - i), y: eo(l - s / 2, 0, 1 - s), w: i, h: s };
}
function si(e, t, o, a, s = o, i = a) {
  let r = e.w / t, l = e.h / t;
  return { x: eo(o - s * r, 0, 1 - r), y: eo(a - i * l, 0, 1 - l), w: r, h: l };
}
var pd = Object.fromEntries(Wa.map(([e]) => [e, (t) => wo(e, t)])), Or = Object.fromEntries(Wa.map(([e, t]) => [e, t]));
function mp(e, t) {
  if (!e || !e.length) return null;
  if (t <= e[0].t) return e[0];
  let o = e[e.length - 1];
  if (t >= o.t) return o;
  let a = 0;
  for (; a < e.length - 2 && e[a + 1].t <= t; ) a++;
  let s = e[a], i = e[a + 1], r = (pd[s.ease] || pd.smooth)((t - s.t) / Math.max(1, i.t - s.t)), l = s.z || 1, c = i.z || 1;
  return { x: (s.x || 0) + ((i.x || 0) - (s.x || 0)) * r, y: (s.y || 0) + ((i.y || 0) - (s.y || 0)) * r, z: l * Math.pow(c / l, r) };
}
var Rr = (e, t) => (e && e.kf && e.kf.length ? mp(e.kf, t) : e && e.adj) || null, li = [{ id: "slowIn", name: "Slow push in", icon: "M3 18C9 18 13 6 21 6", at: "clip", make: (e, t, o, a) => [{ t: e, ...a, ease: "smooth" }, { t, ...a, z: a.z * 1.15 }] }, { id: "slowOut", name: "Slow pull out", icon: "M3 6C9 6 13 18 21 18", at: "clip", make: (e, t, o, a) => [{ t: e, ...a, z: a.z * 1.15, ease: "smooth" }, { t, ...a }] }, { id: "punch", name: "Punch in", icon: "M3 18h7c1 0 1-12 3-12h8", at: "here", make: (e, t, o, a) => [{ t: o, ...a, ease: "out" }, { t: o + 220, ...a, z: a.z * 1.28 }] }, { id: "snap", name: "Snap zoom", icon: "M3 18h9V6h9", at: "here", make: (e, t, o, a) => [{ t: o, ...a, ease: "hold" }, { t: o + 1, ...a, z: a.z * 1.32 }] }, { id: "pulse", name: "In and back", icon: "M3 18h4c2 0 2-12 5-12s3 12 5 12h4", at: "here", make: (e, t, o, a) => [{ t: o, ...a, ease: "smooth" }, { t: o + 450, ...a, z: a.z * 1.22, ease: "linear" }, { t: o + 1500, ...a, z: a.z * 1.22, ease: "smooth" }, { t: o + 1950, ...a }] }, { id: "double", name: "Double punch", icon: "M3 19h5c1 0 1-6 2-6h4c1 0 1-7 2-7h5", at: "here", make: (e, t, o, a) => [{ t: o, ...a, ease: "out" }, { t: o + 180, ...a, z: a.z * 1.15, ease: "hold" }, { t: o + 800, ...a, z: a.z * 1.15, ease: "out" }, { t: o + 980, ...a, z: a.z * 1.34 }] }, { id: "reveal", name: "Zoom out reveal", icon: "M3 6c3 0 4 12 9 12h9", at: "clip", make: (e, t, o, a) => [{ t: e, ...a, z: a.z * 1.5, ease: "out" }, { t: Math.min(t, e + 700), ...a }] }, { id: "drift", name: "Ken Burns", icon: "M3 16c6-1 12-5 18-9", at: "clip", make: (e, t, o, a) => [{ t: e, ...a, x: (a.x || 0) - 0.05, z: a.z * 1.08, ease: "linear" }, { t, ...a, x: (a.x || 0) + 0.05, z: a.z * 1.18 }] }];
function gp(e, t) {
  if (!e) return null;
  if (!e.bx || !e.bx.length) {
    let c = Eo(e, t);
    return c ? c.x : null;
  }
  let o = t / 1e3 * e.rate, a = Math.floor(o), s = o - a, i = e.bx.length - 1, r = Math.max(0, Math.min(i, a)), l = Math.max(0, Math.min(i, a + 1));
  return e.bx[r] + (e.bx[l] - e.bx[r]) * s;
}
var sn = /* @__PURE__ */ new Map();
function yp(e, t) {
  let o = t.start + ":" + t.end;
  if (sn.get("track") !== e && (sn.clear(), sn.set("track", e)), sn.has(o)) return sn.get(o);
  let a = [], s = [];
  for (let l = t.start; l < t.end; l += 250) {
    let c = Eo(e, l);
    c && (a.push(c.x), s.push(c.y));
  }
  let i = (l) => (l.sort((c, d) => c - d), l[l.length >> 1]), r = a.length ? { x: i(a), y: i(s) } : null;
  return sn.set(o, r), r;
}
var hd = 0.36;
function bp(e, t, o) {
  let a = 1 + o, s = e.h / Math.max(0.05, (1 - t.y) / (1 - hd));
  a = Math.min(2.2, Math.max(a, s * 1.02));
  let i = e.w / a, r = e.h / a;
  return { x: eo(t.x - 0.5 * i, 0, 1 - i), y: eo(t.y - hd * r, 0, 1 - r), w: i, h: r };
}
function Kn(e, t, o, a, s, i, r) {
  let l = rt(t, e), c = t[l >= 0 ? l : 0] || {}, d = Un(c.shot && c.shot !== "full" && s ? s[c.shot] : null, i, r), f = c.fx || { move: "none" }, u = d.x + d.w / 2, h = f.amt ?? (xo[f.move] || xo.none).amt, p = f.move === "follow" && o ? yp(o, c) : null;
  p && (d = bp(d, p, h));
  let m = Rr(c, e);
  if (m) {
    let x = m.z || 1, C = d.x + d.w / 2 + (m.x || 0) * d.w, T = d.y + d.h / 2 + (m.y || 0) * d.h, k = d.w / x, $ = d.h / x;
    if (k > 1 || $ > 1) {
      let M = Math.max(k, $);
      k /= M, $ /= M;
    }
    d = { x: eo(C - k / 2, 0, 1 - k), y: eo(T - $ / 2, 0, 1 - $), w: k, h: $ };
  }
  let y = c.end ? eo((e - c.start) / Math.max(1, c.end - c.start)) : 0, v = d.x + d.w / 2, w = d.y + d.h * 0.45;
  switch (f.move) {
    case "push":
      d = si(d, 1 + h * Er(y), v, w, 0.5, 0.45);
      break;
    case "pull":
      d = si(d, 1 + h * (1 - Er(y)), v, w, 0.5, 0.45);
      break;
    case "panL":
    case "panR": {
      let x = 1 + h, C = d.w / x, T = d.w - C, k = Er(y);
      d = { x: f.move === "panR" ? d.x + T * k : d.x + T * (1 - k), y: d.y + (d.h - d.h / x) / 2, w: C, h: d.h / x };
      break;
    }
    case "drift": {
      let x = 1 + h, C = e / 1e3, T = d.w / x, k = d.h / x, $ = Math.sin(C * 2 * Math.PI / 9) * (d.w - T) * 0.35, M = Math.sin(C * 2 * Math.PI / 13 + 1) * (d.h - k) * 0.3;
      d = { x: d.x + (d.w - T) / 2 + $, y: d.y + (d.h - k) / 2 + M, w: T, h: k };
      break;
    }
    case "follow": {
      let x = Eo(o, e);
      x && p ? d = { ...d, x: eo(d.x + (x.x - p.x), 0, 1 - d.w), y: eo(d.y + (x.y - p.y) * 0.7, 0, 1 - d.h) } : p || (d = si(d, 1 + h, v, w, 0.5, 0.45));
      break;
    }
    case "board": {
      let x = 1 + h, C = d.w / x, T = d.h / x, k = o ? gp(o, e) : null, $ = k != null ? k + (d.x + d.w / 2 - u) : d.x + d.w / 2;
      d = { x: eo($ - C / 2, 0, 1 - C), y: eo(d.y + (d.h - T) * 0.35, 0, 1 - T), w: C, h: T };
      break;
    }
  }
  return a && a !== 1 && (d = si(d, a, d.x + d.w / 2, d.y + d.h * 0.42, 0.5, 0.42)), d;
}
function ci(e, t, o) {
  let a = t / e.w, s = o / e.h;
  return { dx: -e.x * a, dy: -e.y * s, dw: a, dh: s };
}
function vd(e, t, o) {
  let a = new Uint8Array(t * o);
  for (let c = 0; c < t * o; c++) {
    let d = e[c * 4], f = e[c * 4 + 1], u = e[c * 4 + 2], h = Math.max(d, f, u), p = Math.min(d, f, u), m = (h + p) / 510, y = h ? (h - p) / h : 0;
    a[c] = m > 0.55 && y < 0.22 ? 1 : 0;
  }
  let s = new Uint8Array(t * o), i = null, r = 0, l = [];
  for (let c = 0; c < t * o; c++) {
    if (!a[c] || s[c]) continue;
    let d = 0, f = t, u = o, h = 0, p = 0;
    for (l.push(c), s[c] = 1; l.length; ) {
      let y = l.pop(), v = y % t, w = y / t | 0;
      d++, v < f && (f = v), v > h && (h = v), w < u && (u = w), w > p && (p = w);
      for (let x of [y - 1, y + 1, y - t, y + t]) x < 0 || x >= t * o || s[x] || !a[x] || x === y - 1 && v === 0 || x === y + 1 && v === t - 1 || (s[x] = 1, l.push(x));
    }
    let m = d / ((h - f + 1) * (p - u + 1));
    d > r && m > 0.45 && (r = d, i = { x: f / t, y: u / o, w: (h - f + 1) / t, h: (p - u + 1) / o });
  }
  return i && r > t * o * 0.04 ? i : null;
}
function wd(e, t, o, a) {
  let s = {}, i = (r, l, c) => {
    let d = Un({ cx: r, cy: l, h: c }, o, a);
    return { cx: d.x + d.w / 2, cy: d.y + d.h / 2, h: d.h };
  };
  if (e) {
    let r = e.x + e.w / 2, l = e.y + e.h / 2, c = Math.min(1, Math.max(e.h * 5.5, 0.55)), d = Math.min(1, Math.max(e.h * 2.8, 0.3));
    s.me = i(r, l + c * (0.5 - 0.32), c), s.meClose = i(r, l + d * (0.5 - 0.4), d);
  }
  if (t) {
    let r = t.x + t.w / 2, l = t.y + t.h / 2, c = a / o, d = Math.max(t.h * 1.08, t.w * 1.08 / c);
    s.board = i(r, l, Math.min(1, d)), s.boardClose = i(r, l, Math.min(1, Math.max(t.h * 0.75, s.board.h * 0.62)));
  }
  return s;
}
function Hr(e, t, o = 0.9) {
  let a = e.length, s = new Float32Array(a), i = new Float32Array(a), r = null;
  for (let p = 0; p < a; p++) e[p] && (r = e[p]), s[p] = r ? r.x : NaN, i[p] = r ? r.y : NaN;
  let l = null;
  for (let p = a - 1; p >= 0; p--) e[p] && (l = e[p]), isNaN(s[p]) && (s[p] = l ? l.x : 0.5, i[p] = l ? l.y : 0.42);
  let c = Math.max(1, o * t), d = Math.ceil(c * 2.5), f = [];
  for (let p = -d; p <= d; p++) f.push(Math.exp(-(p * p) / (2 * c * c)));
  let u = (p, m) => m < 0 ? 2 * p[0] - p[Math.min(a - 1, -m)] : m >= a ? 2 * p[a - 1] - p[Math.max(0, 2 * (a - 1) - m)] : p[m], h = (p) => Array.from(p, (m, y) => {
    let v = 0, w = 0;
    for (let x = -d; x <= d; x++) v += u(p, y + x) * f[x + d], w += f[x + d];
    return Math.round(Math.max(0, Math.min(1, v / w)) * 1e3) / 1e3;
  });
  return { rate: t, x: h(s), y: h(i) };
}
var vp = /* @__PURE__ */ new Set(["um", "umm", "uh", "uhh", "uhm", "er", "erm", "ah", "hmm", "mm", "mhm"]), Ya = (e) => (e || "").toLowerCase().replace(/[^\p{L}\p{N}']/gu, ""), ua = (e) => vp.has(Ya(e)), wp = /* @__PURE__ */ new Set(["i", "the", "a", "an", "to", "and", "so", "we", "you", "it", "my", "is", "that", "in", "of", "this", "but", "if", "i'm", "it's", "they", "he", "she", "what", "when", "because", "just", "for", "on", "at", "be", "are", "your", "me", "do", "not", "how", "why", "there", "then", "with"]), xp = [["you", "know"], ["i", "mean"], ["kind", "of"], ["sort", "of"], ["like"], ["basically"], ["literally"], ["actually"]], xd = (e) => e.filter((t) => !t.cut).sort((t, o) => t.start - o.start), kp = (e, t) => {
  let o = Array(t.length + 1).fill(0);
  for (let a of e) {
    let s = 0;
    for (let i = 1; i <= t.length; i++) {
      let r = o[i];
      o[i] = a === t[i - 1] ? s + 1 : Math.max(o[i], o[i - 1]), s = r;
    }
  }
  return o[t.length];
};
function kd(e, t) {
  let o = xd(e), a = [], s = (c, d = 4) => o.slice(Math.max(0, c - d), c).map((f) => f.text).join(" "), i = (c, d = 4) => o.slice(c, c + d).map((f) => f.text).join(" ");
  o.forEach((c, d) => {
    if (!ua(c.text)) return;
    let f = o[d + 1], u = o[d - 1];
    a.push({ kind: "filler", start: Math.max(u ? u.end - 10 : 0, c.start - 30), end: f ? Math.min(f.start - 20, c.end + 220) : c.end + 120, text: c.text, ctx: `${s(d)} [${c.text}] ${i(d + 1, 3)}`, on: true });
  });
  let r = o.filter((c) => !ua(c.text));
  if (t && t.data && t.data.length) {
    let c = (u) => t.data[Math.max(0, Math.min(t.data.length - 1, Math.round(u / 1e3 * t.rate)))] || 0, d = [];
    for (let u of r) for (let h = u.start; h < u.end; h += 20) d.push(c(h));
    d.sort((u, h) => u - h);
    let f = d[Math.floor(d.length * 0.5)] || 0;
    if (f > 0.02) for (let u = 0; u < r.length - 1; u++) {
      let h = r[u].end + 60, p = r[u + 1].start - 60;
      if (p - h < 220 || o.some((x) => ua(x.text) && x.start < p && x.end > h)) continue;
      let m = 0, y = 0, v = 0, w = 0;
      for (let x = h; x < p; x += 10) {
        let C = c(x);
        y++, C > f * 0.5 ? (m++, v++, w = Math.max(w, v)) : v = 0;
      }
      if (w * 10 >= 160 && m / y > 0.35) {
        let x = o.indexOf(r[u]);
        a.push({ kind: "gap", start: r[u].end + 30, end: r[u + 1].start - 30, text: "(sound)", ctx: `${s(x + 1, 4)} [ \u2026 ] ${r[u + 1].text}`, on: true });
      }
    }
  }
  for (let c = 0; c < r.length; c++) for (let d = 6; d >= 1; d--) {
    if (c + 2 * d > r.length) continue;
    let f = r.slice(c, c + d).map((p) => Ya(p.text)), u = r.slice(c + d, c + 2 * d).map((p) => Ya(p.text));
    if (f.join(" ") !== u.join(" ") || !f.join("") || d === 1 && !wp.has(f[0]) || r[c + d].start - r[c + d - 1].end > 1200) continue;
    let h = o.indexOf(r[c]);
    a.push({ kind: "repeat", start: r[c].start - 20, end: r[c + d].start - 20, text: r.slice(c, c + d).map((p) => p.text).join(" "), ctx: `${s(h, 3)} [${r.slice(c, c + d).map((p) => p.text).join(" ")}] ${i(o.indexOf(r[c + d]), 4)}`, on: true }), c += d - 1;
    break;
  }
  for (let c of Mp(r)) a.push({ kind: "retake", start: c.start, end: c.end, text: c.text, ctx: `[${c.text}] ${c.redo}`, on: true });
  for (let c = 0; c < r.length; c++) for (let d of xp) {
    if (r.slice(c, c + d.length).map((m) => Ya(m.text)).join(" ") !== d.join(" ")) continue;
    let u = r[c + d.length - 1], h = r[c + d.length], p = o.indexOf(r[c]);
    a.push({ kind: "soft", start: r[c].start - 20, end: h ? Math.min(h.start - 20, u.end + 150) : u.end + 80, text: r.slice(c, c + d.length).map((m) => m.text).join(" "), ctx: `${s(p, 4)} [${r.slice(c, c + d.length).map((m) => m.text).join(" ")}] ${i(o.indexOf(r[c]) + d.length, 3)}`, on: false });
    break;
  }
  a.sort((c, d) => c.start - d.start || d.end - c.end);
  let l = [];
  for (let c of a) {
    let d = l[l.length - 1];
    d && c.start < d.end - 30 && c.end <= d.end + 30 || c.end - c.start > 40 && l.push(c);
  }
  return l;
}
function Mp(e, t = 320) {
  let o = xd(e).filter((r) => !ua(r.text)), a = [], s = [];
  o.forEach((r, l) => {
    s.push(r);
    let c = o[l + 1];
    (!c || /[.!?]$/.test(r.text) || c.start - r.end > t || /,$/.test(r.text) && c.start - r.end > 150) && (a.push(s), s = []);
  });
  let i = [];
  for (let r = 0; r < a.length - 1; r++) {
    let l = a[r].map((f) => Ya(f.text)), c = false;
    for (let f = r + 1; f <= Math.min(r + 2, a.length - 1) && !c; f++) {
      let u = a[f].map((y) => Ya(y.text));
      if (a[f][0].start - a[f - 1][a[f - 1].length - 1].end > 4e3) break;
      let h = u[0] === l[0] || u[1] && u[1] === l[0] || l[1] && u[0] === l[1], p = kp(l, u.slice(0, l.length + 2)) / l.length;
      h && (l.length >= 3 ? p >= 0.6 : l.length === 2 && u[0] === l[0] && u[1] === l[1] && u.length > 2) && u.length >= Math.min(l.length, 3) && (i.push({ start: a[r][0].start - 20, end: a[f][0].start - 20, text: a.slice(r, f).flat().map((y) => y.text).join(" "), redo: "Kept: " + a[f].map((y) => y.text).slice(0, 7).join(" ") + "\u2026" }), r = f - 1, c = true);
    }
    if (c) continue;
    let d = a[r + 1].map((f) => Ya(f.text));
    for (let f = Math.min(4, l.length - 1, d.length - 1); f >= 2; f--) if (l.slice(l.length - f).join(" ") === d.slice(0, f).join(" ")) {
      let u = a[r][l.length - f];
      i.push({ start: u.start - 20, end: a[r + 1][0].start - 20, text: a[r].slice(l.length - f).map((h) => h.text).join(" "), redo: "Kept: " + a[r + 1].map((h) => h.text).slice(0, 7).join(" ") + "\u2026" });
      break;
    }
  }
  return i;
}
import { Input as Ro, Output as Ds, Conversion as fu, ALL_FORMATS as Ho, BlobSource as Do, BufferTarget as sr, StreamTarget as sh, Mp4OutputFormat as qs, CanvasSource as Kl, CanvasSink as uu, AudioSampleSource as pu, AudioSample as hu, VideoSampleSink as ih, AudioSampleSink as ys, QUALITY_HIGH as mu, canEncodeVideo as Li, canEncodeAudio as gu } from "mediabunny";
var Sp = new Set("a an the and or but so if then than that this these those to of in on at by for from with as is am are was were be been being it its it's i i'm i've i'll i'd me my we we're our us you you're your he she his her him they them their there here what which who whom whose do does did doing have has had having will would could should can may might must shall just like also even still yet into about up out over under again very really too not no yes oh uh um okay ok yeah gonna wanna let's don't can't won't didn't doesn't isn't wasn't aren't".split(/\s+/)), Cp = new Set("never always every everything nothing everyone nobody must need stop start now today tomorrow real truth true fact wrong right best worst only first last most more less zero win wins winning fail failure lose change changed choose decide discipline focus mind money power pain growth hope fear love hate life time work works build broke broken break rise wake fight push quit finish finished done dead free fast hard easy enough worth ready proof prove trust earn lead show secret problem problems answer answers future present past dream dreams goal goals god faith heart soul mistake mistakes lie lies dangerous powerful important impossible possible simple massive huge million billion thousand hundred forever action actions results".split(/\s+/)), Dr = (e) => (e || "").toLowerCase().replace(/[^\p{L}\p{N}']/gu, "");
function qr(e, { maxWords: t = 3, maxChars: o = 18, breakGap: a = 380, maxDur: s = 2800 } = {}) {
  let i = [], r = [], l = () => {
    r.length && (i.push({ words: r }), r = []);
  };
  for (let d of e) {
    let f = { text: d.text, start: Math.round(d.start), end: Math.round(d.end), c: d.c ?? 1, accent: !!d.accent, manual: !!d.manual };
    if (r.length) {
      let u = r[r.length - 1], h = r.reduce((p, m) => p + m.text.length + 1, 0) + f.text.length;
      (r.length >= t || /[.!?;:,…]["'”’)\]]*$/.test(u.text) || f.start - u.end > a || h > o && r.length > 0 || f.end - r[0].start > s) && l();
    }
    r.push(f);
  }
  l();
  let c = /* @__PURE__ */ new Set(["a", "an", "the", "to", "of", "in", "on", "at", "for", "with", "and", "or", "but", "my", "your", "our", "their", "his", "her", "its", "i", "we", "you", "is", "are", "was", "be"]);
  for (let d = 0; d < i.length - 1; d++) {
    let f = i[d].words, u = i[d + 1].words;
    for (; f.length > 1 && c.has(Dr(f[f.length - 1].text)) && !/[.!?;:,…]["'”’)\]]*$/.test(f[f.length - 1].text) && u[0].start - f[f.length - 1].end < a && u.length < t + 1 && u.length < 6 && f.slice(0, -1).some((h) => !c.has(Dr(h.text))); ) u.unshift(f.pop());
  }
  return Tp(i);
}
function Tp(e, { hold: t = 260, bridge: o = 650, minDur: a = 220 } = {}) {
  for (let s of e) s.start = s.words[0].start, s.end = s.words[s.words.length - 1].end;
  for (let s = 0; s < e.length; s++) {
    let i = e[s], r = e[s + 1], l = r ? r.start : 1 / 0;
    r && r.start - i.end < o ? i.end = r.start : i.end = Math.min(i.end + t, l), i.end - i.start < a && (i.end = Math.min(i.start + a, l)), i.end <= i.start && (i.end = i.start + 1);
  }
  return e;
}
function At(e) {
  e.sort((t, o) => t.start - o.start);
  for (let t of e) {
    t.start = Math.round(t.start), t.end = Math.round(t.end);
    for (let o of t.words) o.start = Math.round(o.start), o.end = Math.round(o.end);
  }
  for (let t = 0; t < e.length; t++) {
    let o = e[t], a = e[t + 1];
    a && o.end > a.start && (o.end = a.start), o.end <= o.start && (o.end = o.start + 40), o.words.sort((s, i) => s.start - i.start);
    for (let s of o.words) s.start = Math.max(o.start, Math.min(s.start, o.end - 1)), s.end < s.start && (s.end = s.start);
  }
  return e;
}
var Vn = (e) => e.flatMap((t) => t.words.map((o) => ({ ...o })));
function $p(e) {
  let t = Dr(e.text);
  if (!t || Sp.has(t)) return -9;
  let o = 1;
  Cp.has(t) && (o += 1.6), t.length >= 6 && (o += 0.6);
  let a = (e.end - e.start) / Math.max(1, t.length);
  return o += Math.max(0, Math.min(1.5, (a - 75) / 45)), (e.c ?? 1) < 0.5 && (o -= 1), o;
}
function ma(e, t = "some") {
  let o = false;
  for (let a of e) {
    if (a.words.some((c) => c.manual)) {
      o = a.words.some((c) => c.accent);
      continue;
    }
    for (let c of a.words) c.accent = false;
    if (t === "off") {
      o = false;
      continue;
    }
    let i = null, r = -1 / 0;
    for (let c of a.words) {
      let d = $p(c);
      d > r && (r = d, i = c);
    }
    i && r >= (t === "more" ? 1 : o ? 3.1 : 2.3) ? (i.accent = true, o = true) : o = false;
  }
  return e;
}
function di(e, t) {
  let o = t.trim().split(/\n+/), a = [], s = [];
  if (o.forEach((f, u) => {
    let h = f.trim().split(/\s+/).filter(Boolean);
    h.forEach((p, m) => {
      a.push(p), s.push(m === h.length - 1 && u < o.length - 1);
    });
  }), !a.length) return false;
  let i = e.words;
  if (a.length === i.length) return i.forEach((f, u) => {
    f.text = a[u], s[u] ? f.br = true : delete f.br;
  }), true;
  let r = i[0].start, l = Math.max(i[i.length - 1].end, r + 50), c = a.reduce((f, u) => f + u.length + 1, 0), d = r;
  return e.words = a.map((f) => {
    let u = (l - r) * (f.length + 1) / c, h = { text: f, start: Math.round(d), end: Math.round(d + u), c: 1, accent: false, manual: false };
    return d += u, h;
  }), e.words.forEach((f, u) => {
    s[u] && (f.br = true);
  }), true;
}
function zo(e, t) {
  let o = 0, a = e.length - 1;
  for (; o <= a; ) {
    let s = o + a >> 1, i = e[s];
    if (t < i.start) a = s - 1;
    else if (t >= i.end) o = s + 1;
    else return s;
  }
  return -1;
}
var ha = (e, t = 2) => String(e).padStart(t, "0");
function Md(e) {
  return e = Math.max(0, Math.round(e)), `${ha(Math.floor(e / 36e5))}:${ha(Math.floor(e / 6e4) % 60)}:${ha(Math.floor(e / 1e3) % 60)},${ha(e % 1e3, 3)}`;
}
function Sd(e) {
  return e = Math.max(0, Math.round(e)), `${Math.floor(e / 36e5)}:${ha(Math.floor(e / 6e4) % 60)}:${ha(Math.floor(e / 1e3) % 60)}.${ha(Math.floor(e % 1e3 / 10))}`;
}
function Wr(e, t) {
  return t === "upper" ? e.toUpperCase() : t === "lower" ? e.toLowerCase() : t === "title" ? e.replace(new RegExp("(^|\\s)(\\p{L})", "gu"), (o, a, s) => a + s.toUpperCase()) : e;
}
function fi(e, t) {
  return t === "stops" ? e.replace(/^[,;:]+/, "").replace(/[,;:]+$/, "") : t !== "clean" ? e : e.replace(/^[.,;:…"“”]+/, "").replace(/[.,;:…"“”]+$/, "");
}
function Cd(e) {
  return e.words.map((t, o) => ({ start: o === 0 ? e.start : t.start, end: o < e.words.length - 1 ? e.words[o + 1].start : e.end, upto: o })).filter((t) => t.end > t.start);
}
function Td(e, { wordByWord: t = false, punct: o = "keep", offset: a = 0 } = {}) {
  let s = [], i = (r) => r.map((l) => fi(l.text, o)).filter(Boolean).join(" ");
  for (let r of e) if (t) for (let l of Cd(r)) s.push([l.start, l.end, i(r.words.slice(0, l.upto + 1))]);
  else s.push([r.start, r.end, i(r.words)]);
  return s.filter((r) => r[2]).map((r, l) => `${l + 1}
${Md(r[0] + a)} --> ${Md(r[1] + a)}
${r[2]}
`).join(`
`);
}
function ln(e, t = 0) {
  let o = (e || "#ffffff").replace("#", ""), a = o.slice(0, 2), s = o.slice(2, 4), i = o.slice(4, 6);
  return `&H${ha(Math.round(t * 255).toString(16).toUpperCase())}${i}${s}${a}`.toUpperCase();
}
function $d(e, t, o, a, s = 0) {
  let i = Math.min(o, a) / 1080, r = Math.round(t.size * i), l = `[Script Info]
ScriptType: v4.00+
PlayResX: ${o}
PlayResY: ${a}
WrapStyle: 0
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,${t.font},${r},${ln(t.color)},${ln(t.color)},${ln(t.strokeColor)},${ln("#000000", 0.45)},-1,${t.italic ? -1 : 0},0,0,100,100,0,0,1,${(t.stroke * i).toFixed(1)},${t.shadow > 0 ? 2 : 0},5,20,20,20,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`, c = `{\\an5\\pos(${Math.round(o * t.posX)},${Math.round(a * t.posY)})}`, d = (h, p) => {
    let m = Wr(fi(h.text, t.punct), h.accent ? t.accentCase : t.case).replace(/[{}]/g, "");
    return m ? p ? `{\\c${ln(t.activeColor)}}${m}{\\r}` : h.accent ? `{\\fn${t.accentFont}\\fs${Math.round(r * t.accentScale)}\\c${ln(t.accentColor)}${t.accentItalic ? "\\i1" : ""}}${m}{\\r}` : m : "";
  }, f = [], u = (h, p, m) => f.push(`Dialogue: 0,${Sd(h + s)},${Sd(p + s)},Default,,0,0,0,,${c}${m}`);
  for (let h of e) {
    if (t.mode === "phrase") {
      u(h.start, h.end, h.words.map((p) => d(p)).filter(Boolean).join(" "));
      continue;
    }
    for (let p of Cd(h)) {
      let m = t.mode === "reveal" ? h.words.slice(0, p.upto + 1) : h.words;
      u(p.start, p.end, m.map((y, v) => d(y, t.mode === "karaoke" && v === p.upto)).filter(Boolean).join(" "));
    }
  }
  return l + f.join(`
`) + `
`;
}
var jr = ["Clean", "Bold", "Condensed", "Display", "Handwritten", "Serif", "Mono"], St = [["Helvetica", 400, true, "Clean", "Heros"], ["Helvetica Bold", 700, true, "Clean", "Heros"], ["Inter Medium", 500, false, "Clean", "Inter"], ["Inter Semibold", 600, false, "Clean", "Inter"], ["Inter Bold", 700, false, "Clean", "Inter"], ["Montserrat Semibold", 600, false, "Clean", "Montserrat"], ["Montserrat Bold", 700, false, "Clean", "Montserrat"], ["Poppins Medium", 500, false, "Clean", "Poppins"], ["Poppins Semibold", 600, false, "Clean", "Poppins"], ["Poppins Bold", 700, false, "Clean", "Poppins"], ["Figtree Bold", 700, false, "Clean", "Figtree"], ["Plus Jakarta Semibold", 600, false, "Clean", "Plus Jakarta Sans"], ["Plus Jakarta Bold", 700, false, "Clean", "Plus Jakarta Sans"], ["Outfit Semibold", 600, false, "Clean", "Outfit"], ["Sora Semibold", 600, false, "Clean", "Sora"], ["Urbanist Bold", 700, false, "Clean", "Urbanist"], ["Manrope Semibold", 600, false, "Clean", "Manrope"], ["Manrope Bold", 700, false, "Clean", "Manrope"], ["League Spartan Bold", 700, false, "Clean", "League Spartan"], ["Work Sans Semibold", 600, false, "Clean", "Work Sans"], ["Rubik Semibold", 600, false, "Clean", "Rubik"], ["Lexend Medium", 500, false, "Clean", "Lexend"], ["Space Grotesk Medium", 500, false, "Clean", "Space Grotesk"], ["Archivo Bold", 700, false, "Clean", "Archivo"], ["Montserrat", 900, true, "Bold"], ["Poppins", 800, true, "Bold"], ["Inter", 900, true, "Bold"], ["Figtree", 900, true, "Bold"], ["Archivo Black", 400, false, "Bold"], ["Bricolage Grotesque", 800, false, "Bold"], ["Kanit", 900, true, "Bold"], ["Rubik", 900, true, "Bold"], ["Outfit", 900, false, "Bold"], ["Sora", 800, false, "Bold"], ["Urbanist", 900, true, "Bold"], ["Lexend", 900, false, "Bold"], ["Plus Jakarta Sans", 800, true, "Bold"], ["Manrope", 800, false, "Bold"], ["Work Sans", 900, true, "Bold"], ["Nunito", 900, true, "Bold"], ["Raleway", 900, true, "Bold"], ["Roboto", 900, true, "Bold"], ["Lato", 900, true, "Bold"], ["Open Sans", 800, true, "Bold"], ["League Spartan", 900, false, "Bold"], ["Space Grotesk", 700, false, "Bold"], ["Syne", 800, false, "Bold"], ["Unbounded", 900, false, "Bold"], ["Archivo", 900, true, "Bold"], ["Anton", 400, false, "Condensed"], ["Bebas Neue", 400, false, "Condensed"], ["Barlow Condensed", 900, true, "Condensed"], ["Oswald", 700, false, "Condensed"], ["Teko", 700, false, "Condensed"], ["Fjalla One", 400, false, "Condensed"], ["Big Shoulders Display", 900, false, "Condensed"], ["Antonio", 700, false, "Condensed"], ["League Gothic", 400, false, "Condensed"], ["Saira Condensed", 900, false, "Condensed"], ["Lilita One", 400, false, "Display"], ["Luckiest Guy", 400, false, "Display"], ["Bangers", 400, false, "Display"], ["Bungee", 400, false, "Display"], ["Titan One", 400, false, "Display"], ["Fredoka", 700, false, "Display"], ["Chewy", 400, false, "Display"], ["Paytone One", 400, false, "Display"], ["Passion One", 900, false, "Display"], ["Righteous", 400, false, "Display"], ["Russo One", 400, false, "Display"], ["Shrikhand", 400, false, "Display"], ["Alfa Slab One", 400, false, "Display"], ["Abril Fatface", 400, false, "Display"], ["Bowlby One", 400, false, "Display"], ["Rubik Mono One", 400, false, "Display"], ["Permanent Marker", 400, false, "Handwritten"], ["Caveat", 700, false, "Handwritten"], ["Kalam", 700, false, "Handwritten"], ["Patrick Hand", 400, false, "Handwritten"], ["Gochi Hand", 400, false, "Handwritten"], ["Rock Salt", 400, false, "Handwritten"], ["Pacifico", 400, false, "Handwritten"], ["Dancing Script", 700, false, "Handwritten"], ["Shadows Into Light", 400, false, "Handwritten"], ["Gloria Hallelujah", 400, false, "Handwritten"], ["Instrument Serif", 400, true, "Serif"], ["Playfair Display", 900, true, "Serif"], ["DM Serif Display", 400, true, "Serif"], ["Fraunces", 900, true, "Serif"], ["Merriweather", 900, true, "Serif"], ["Lora", 700, true, "Serif"], ["Libre Baskerville", 700, true, "Serif"], ["Cormorant Garamond", 700, true, "Serif"], ["EB Garamond", 800, true, "Serif"], ["Bodoni Moda", 900, true, "Serif"], ["Space Mono", 700, true, "Mono"], ["JetBrains Mono", 800, true, "Mono"], ["IBM Plex Mono", 700, true, "Mono"], ["EB Garamond Medium", 500, false, "Serif", "EB Garamond"], ["Lora Medium", 500, false, "Serif", "Lora"]], dn = Object.fromEntries(St.map(([e, t, o, , a]) => [e, { w: t, it: o, fam: a }])), Xn = (e) => dn[e] && dn[e].fam || e;
function Pd(e, t = 400) {
  return dn[e] ? false : (St.push([e, t, false, "Yours"]), dn[e] = { w: t, it: false }, true);
}
function Ye(e, t, o) {
  let a = dn[e] || { w: 800 };
  return `${t ? "italic " : ""}${a.w} ${o.toFixed(2)}px "${a.fam || e}", sans-serif`;
}
var Yr = /* @__PURE__ */ new Map();
function wt(e, t) {
  let o = e + (t ? ":i" : "");
  return Yr.has(o) || Yr.set(o, document.fonts.load(Ye(e, t, 40), "AaBb").catch(() => {
  })), Yr.get(o);
}
var Bo = (e) => Promise.all([wt(e.font, e.italic), wt(e.accentFont, e.accentItalic)]), zd = 1, We = () => {
  zd++;
}, Fd = /* @__PURE__ */ new WeakMap();
function Fp(e, t, o, a, s) {
  let i = Math.min(a, s) / 1080, r = o.size * i, l = [];
  for (let T of t.words) {
    if (T.cut || ua(T.text)) continue;
    let k = !!T.accent, $ = Wr(fi(T.text, o.punct), k ? o.accentCase : o.case);
    if (!$) continue;
    let WS = T.ws || null, M = r * (k ? o.accentScale : 1) * (WS && WS.scale || 1), E = Ye(WS && WS.font || (k ? o.accentFont : o.font), WS && WS.italic != null ? WS.italic : k ? o.accentItalic : o.italic, M);
    e.font = E;
    let O = M * (o.charSp || 0) / 100;
    e.letterSpacing = O + "px", l.push({ w: T, acc: k, text: $, size: M, font: E, ls: O, width: Math.max(1, e.measureText($).width - O), br: !!T.br });
  }
  e.letterSpacing = "0px";
  let c = r * (o.wordGap + Math.max(0, o.charSp || 0) / 100), d = a * o.maxWidth, f = [], u = [], h = 0, p = l.some((T) => T.br);
  for (let T of l) {
    let k = (u.length ? c : 0) + T.width;
    u.length && h + k > d && (f.push({ items: u, width: h }), u = [], h = 0), h += (u.length ? c : 0) + T.width, u.push(T), T.br && (f.push({ items: u, width: h }), u = [], h = 0);
  }
  if (u.length && f.push({ items: u, width: h }), !p && f.length === 2 && f[1].items.length === 1 && f[0].items.length > 2) {
    let T = f[0].items.pop();
    f[1].items.unshift(T);
    for (let k of f) k.width = k.items.reduce(($, M, E) => $ + M.width + (E ? c : 0), 0);
  }
  let m = 0;
  for (let T of f) T.max = Math.max(...T.items.map((k) => k.size)), T.h = T.max * Math.max(0.4, o.lineHeight + (o.lineSp || 0) / 100), m += T.h;
  let y = s * o.posY - m / 2, v = 1 / 0, w = -1 / 0;
  for (let T of f) {
    let k = a * o.posX - T.width / 2, $ = y + T.h / 2;
    for (let M of T.items) M.cx = k + M.width / 2, M.cy = $, k += M.width + c;
    v = Math.min(v, a * o.posX - T.width / 2), w = Math.max(w, a * o.posX + T.width / 2), y += T.h;
  }
  let x = r * 0.32, C = s * o.posY - m / 2;
  return { items: l, sc: i, base: r, box: { x: v - x, y: C - x * 0.6, w: w - v + x * 2, h: m + x * 1.2 } };
}
function Ap(e, t, o, a, s) {
  let i = zd + "|" + a + "|" + s + "|" + (t.style ? JSON.stringify(t.style) : "") + "|" + o.size + "|" + t.words.map((w) => w.ws ? JSON.stringify(w.ws) : "").join(","), r = Fd.get(t);
  return (!r || r.key !== i) && (r = Fp(e, t, o, a, s), r.key = i, Fd.set(t, r)), r;
}
var ga = (e) => e < 0 ? 0 : e > 1 ? 1 : e, Nr = (e) => 1 + 2.70158 * Math.pow(e - 1, 3) + 1.70158 * Math.pow(e - 1, 2), cn = (e) => 1 - Math.pow(1 - e, 3);
function Ad(e, t, o) {
  if (t >= 1 || e === "none") return { s: 1, a: 1, dy: 0 };
  if (e === "pop") return { s: 0.6 + 0.4 * Nr(t), a: ga(t * 2.4), dy: 0 };
  if (e === "slide") return { s: 1, a: ga(t * 1.6), dy: (1 - cn(t)) * o * 0.4 };
  if (e === "drop") return { s: 1, a: ga(t * 2.2), dy: -(1 - Nr(t)) * o * 0.55 };
  if (e === "zoom") return { s: 1 + 0.7 * (1 - cn(t)), a: ga(t * 1.8), dy: 0 };
  if (e === "blur") return { s: 1.06 - 0.06 * cn(t), a: cn(t), dy: 0, blur: (1 - cn(t)) * o * 0.18 };
  if (e === "bounce") {
    let a = Nr(t);
    return { s: 0.4 + 0.6 * a, a: ga(t * 3), dy: (1 - a) * o * 0.25 };
  }
  return { s: 1, a: cn(t), dy: 0 };
}
function Na(e, t, o, a, s, i) {
  i = Math.max(0, Math.min(i, a / 2, s / 2)), e.beginPath(), e.moveTo(t + i, o), e.arcTo(t + a, o, t + a, o + s, i), e.arcTo(t + a, o + s, t, o + s, i), e.arcTo(t, o + s, t, o, i), e.arcTo(t, o, t + a, o, i), e.closePath();
}
function Lp(e, t) {
  let o = e.replace("#", "");
  return `rgba(${parseInt(o.slice(0, 2), 16)},${parseInt(o.slice(2, 4), 16)},${parseInt(o.slice(4, 6), 16)},${t})`;
}
function Bd(e, t, o, a, s, i) {
  let r = zo(s, a);
  return r < 0 ? null : ja(e, t, o, a, s[r], i, r);
}
function Ep(e) {
  let t = (e || "#000").replace("#", ""), o = t.length === 3 ? t.split("").map((r) => r + r).join("") : t.slice(0, 6), a = parseInt(o.slice(0, 2), 16) / 255, s = parseInt(o.slice(2, 4), 16) / 255, i = parseInt(o.slice(4, 6), 16) / 255;
  return 0.2126 * a + 0.7152 * s + 0.0722 * i > 0.55 ? "#111111" : "#FFFFFF";
}
var Pp = (e) => 1 - Math.pow(1 - e, 3), _r = (e) => e.accentFx || (e.accentBox ? "box" : "color");
function ja(e, t, o, a, s, i, r = 0) {
  s.style && (i = { ...i, ...s.style }), i.__noBlend && (i = { ...i, blend: "normal" }), i.sizeVar && i.sizeVar !== "off" && (i = gkSizeVar(s, i));
  let l = Ap(e, s, i, t, o), c = _r(i), d = i.lead, f = i.animMs, u = ga((a - s.start + d) / f), h = -1;
  for (let m = 0; m < l.items.length; m++) a >= l.items[m].w.start - 20 && (h = m);
  if (i.box === "caption" && i.blend !== "difference" && i.__only !== "diff") {
    let m = Ad(i.anim === "pop" ? "fade" : i.anim, u, l.base).a;
    if (e.save(), i.rot) {
      let y = t * i.posX, v = o * i.posY;
      e.translate(y, v), e.rotate(i.rot * Math.PI / 180), e.translate(-y, -v);
    }
    e.fillStyle = Lp(i.boxColor, i.boxOpacity * m), Na(e, l.box.x, l.box.y, l.box.w, l.box.h, l.base * i.boxRadius), e.fill(), e.restore();
  }
  e.textAlign = "center", e.textBaseline = "middle";
  let p = (i.rot || 0) * Math.PI / 180;
  if (p) {
    e.save();
    let m = t * i.posX, y = o * i.posY;
    e.translate(m, y), e.rotate(p), e.translate(-m, -y);
  }
  for (let m = 0; m < l.items.length; m++) {
    let y = l.items[m], v;
    if (i.__only && (i.__only === "diff") !== !!(y.w.ws && y.w.ws.blend)) continue;
    if (i.mode === "reveal") {
      if (a < y.w.start - d && m > 0) continue;
      v = m === 0 ? u : ga((a - y.w.start + d) / f);
    } else v = u;
    let w = Ad(i.anim, v, y.size), x = i.mode === "karaoke" && m === h, C = w.s * (x ? i.activeScale : 1), T = x ? i.activeColor : y.acc && (c === "color" || c === "box") ? i.accentColor : i.color, k = i.blend === "difference" || !!(y.w.ws && y.w.ws.blend && !i.__noBlend);
    y.w.ws && y.w.ws.color && !x && (T = y.w.ws.color);
    let gfx = 0; if (y.w.ws && y.w.ws.fx) { const r1 = gkFx(y.w.ws.fx, a - y.w.start, y.size); w = { ...w, a: w.a * r1.a, dy: w.dy + (r1.dy || 0), dx: r1.dx || 0 }; C *= r1.s; gfx = r1.g || 0; }
    if (e.save(), e.globalAlpha = w.a * (i.mode === "karaoke" && i.dimAhead && m > h ? 0.38 : 1), k && (e.globalCompositeOperation = "difference"), w.blur > 0.3 && (e.filter = `blur(${w.blur.toFixed(1)}px)`), e.translate(y.cx + (w.dx || 0), y.cy + w.dy), C !== 1 && e.scale(C, C), x && i.activeBox && !k) {
      let q = y.size * 0.22, Y = y.size * 0.1;
      e.fillStyle = i.activeBoxColor, Na(e, -y.width / 2 - q, -y.size * 0.56 - Y, y.width + q * 2, y.size * 1.12 + Y * 2, y.size * 0.18), e.fill();
    }
    let $ = null;
    if (y.acc && !k && !x && c !== "color") {
      let q = y.size * 0.16, Y = y.size * 0.06, R = -y.width / 2 - q, ne = -y.size * 0.52 - Y, Q = y.width + q * 2, fe = y.size * 1.04 + Y * 2, ve = i.accentBoxColor || "#FFE14D";
      if (c === "box") e.fillStyle = ve, Na(e, R, ne, Q, fe, y.size * 0.12), e.fill();
      else {
        let de = Pp(ga((a - y.w.start + d) / (i.glideMs || 280)));
        c === "glide" ? (de > 0 && (e.fillStyle = ve, Na(e, R, ne, Math.max(y.size * 0.1, Q * de), fe, y.size * 0.12), e.fill()), $ = { x: R, y: ne, w: Q * de, h: fe, col: Ep(ve) }) : c === "under" && de > 0 && (e.fillStyle = ve, Na(e, R + q * 0.6, y.size * 0.42, (Q - q * 1.2) * de, y.size * 0.13, y.size * 0.06), e.fill());
      }
    }
    e.font = y.font, e.letterSpacing = (y.ls || 0) + "px";
    let M = (y.ls || 0) / 2, E = i.stroke * l.sc * 2 * (y.size / l.base), O = !k && E > 0 && (!y.acc || i.accentStroke);
    !k && i.glow && (y.acc || x) ? (e.shadowColor = T, e.shadowBlur = y.size * 0.45) : i.shadow > 0 && !k && (e.shadowColor = `rgba(0,0,0,${i.shadowAlpha})`, e.shadowBlur = i.shadow * l.sc, e.shadowOffsetY = i.shadow * l.sc * 0.12);
    gfx > 0 && !k && (e.shadowColor = T, e.shadowBlur = y.size * 0.6 * gfx, e.shadowOffsetY = 0);
    let A = y.size * 0.04;
    // a tight dark edge under the letters (as CapCut and Captions do), so words read solid instead of floating in a soft haze
    if (i.shadow > 0 && !k && !(i.glow && (y.acc || x)) && !O && e.globalAlpha > 0.98 && i.blend !== "difference") { e.save(); e.shadowColor = `rgba(0,0,0,${Math.min(0.85, (+i.shadowAlpha || 0.5) + 0.25)})`; e.shadowBlur = Math.max(1, y.size * 0.03); e.shadowOffsetY = y.size * 0.022; e.fillStyle = T; e.fillText(y.text, M, A); e.restore(); }
    if (O && (e.lineJoin = "round", e.miterLimit = 2, e.lineWidth = E, e.strokeStyle = i.strokeColor, e.strokeText(y.text, M, A), e.shadowColor = "transparent"), e.fillStyle = T, i.gradOn && !k && (!y.acc || i.gradAcc) && !x) {
      let q = i.gradDir === "h" ? e.createLinearGradient(-y.width / 2, 0, y.width / 2, 0) : e.createLinearGradient(0, -y.size * 0.42, 0, y.size * 0.42);
      q.addColorStop(0, i.grad1 || "#ffffff"), q.addColorStop(1, i.grad2 || "#f5b94a"), e.fillStyle = q;
    }
    if (y.w.ws && y.w.ws.g1 && !k) { const q = y.w.ws.gd === "h" ? e.createLinearGradient(-y.width / 2, 0, y.width / 2, 0) : e.createLinearGradient(0, -y.size * 0.42, 0, y.size * 0.42); q.addColorStop(0, y.w.ws.g1); q.addColorStop(1, y.w.ws.g2 || y.w.ws.g1); e.fillStyle = q; }
    e.fillText(y.text, M, A), $ && $.w > 0 && (e.shadowColor = "transparent", e.beginPath(), e.rect($.x, $.y, $.w, $.h), e.clip(), e.fillStyle = $.col, e.fillText(y.text, M, A)), e.restore();
  }
  return p && e.restore(), l.box;
}
var Uo = { font: "Montserrat", italic: false, size: 78, case: "upper", color: "#FFFFFF", stroke: 0, strokeColor: "#000000", shadow: 12, shadowAlpha: 0.4, glow: false, rot: 0, accentFont: "Montserrat", accentItalic: false, accentColor: "#FFD43B", accentScale: 1.15, accentCase: "upper", accentStroke: true, mode: "reveal", anim: "pop", activeColor: "#FFD43B", activeBox: false, activeBoxColor: "#7C4DFF", activeScale: 1, box: "none", boxColor: "#000000", boxOpacity: 0.55, boxRadius: 0.35, blend: "normal", posX: 0.5, posY: 0.7, maxWidth: 0.84, lineHeight: 1.12, wordGap: 0.26, punct: "stops", charSp: 0, lineSp: 0, gradOn: false, grad1: "#ffffff", grad2: "#f5b94a", gradDir: "v", gradAcc: false, lead: 60, animMs: 150, maxWords: 3, maxChars: 18, dimAhead: false, accentBox: false, accentBoxColor: "#FFE14D", accentFx: "", glideMs: 280 }, Jn = [{ id: "p_soft", name: "Soft", accent: "off", style: { font: "Inter Semibold", accentFont: "Inter Semibold", size: 58, case: "asis", accentCase: "asis", shadow: 14, shadowAlpha: 0.35, mode: "karaoke", dimAhead: true, activeColor: "#FFFFFF", accentColor: "#FFFFFF", accentScale: 1, activeScale: 1, anim: "fade", animMs: 180, maxWords: 5, maxChars: 26, wordGap: 0.24, lineHeight: 1.1, punct: "stops" } }, { id: "p_serifmix", name: "Serif Mix", accent: "some", style: { font: "Plus Jakarta Semibold", accentFont: "Instrument Serif", accentItalic: true, size: 60, case: "lower", accentCase: "lower", color: "#FFFFFF", accentColor: "#FFFFFF", accentScale: 1.42, accentStroke: false, shadow: 16, shadowAlpha: 0.32, mode: "reveal", anim: "fade", animMs: 200, maxWords: 4, maxChars: 22, wordGap: 0.22, lineHeight: 1 } }, { id: "p_pill", name: "Pill", accent: "off", style: { font: "Inter Bold", accentFont: "Inter Bold", size: 60, case: "asis", accentCase: "asis", shadow: 12, shadowAlpha: 0.3, mode: "karaoke", activeBox: true, activeBoxColor: "#FFFFFF", activeColor: "#111111", accentColor: "#FFFFFF", accentScale: 1, activeScale: 1, anim: "fade", maxWords: 4, maxChars: 22, wordGap: 0.3 } }, { id: "p_gold", name: "Gold Word", accent: "some", style: { font: "Montserrat Bold", accentFont: "Montserrat Bold", size: 64, case: "asis", accentCase: "asis", shadow: 14, shadowAlpha: 0.38, accentColor: "#E8C26A", accentScale: 1.06, accentStroke: false, mode: "reveal", anim: "fade", animMs: 170, maxWords: 4, maxChars: 22 } }, { id: "p_glass", name: "Glass", accent: "off", style: { font: "Figtree Bold", accentFont: "Figtree Bold", size: 54, case: "asis", shadow: 0, box: "caption", boxColor: "#0E0E10", boxOpacity: 0.55, boxRadius: 0.45, mode: "phrase", anim: "fade", animMs: 160, accentColor: "#FFFFFF", accentScale: 1, maxWords: 6, maxChars: 30, posY: 0.76, punct: "keep" } }, { id: "p_minimal", name: "Minimal", accent: "off", style: { font: "Urbanist Bold", accentFont: "Urbanist Bold", size: 56, case: "lower", accentCase: "lower", shadow: 10, shadowAlpha: 0.3, mode: "reveal", anim: "fade", animMs: 220, accentColor: "#FFFFFF", accentScale: 1, maxWords: 4, maxChars: 22 } }, { id: "p_spot", name: "Spotlight", accent: "off", style: { font: "Montserrat Bold", accentFont: "Montserrat Bold", size: 66, case: "upper", accentCase: "upper", shadow: 14, shadowAlpha: 0.35, mode: "karaoke", dimAhead: true, activeColor: "#FFFFFF", activeScale: 1.04, accentColor: "#FFFFFF", accentScale: 1, anim: "fade", maxWords: 3, maxChars: 18 } }, { id: "p_under", name: "Underline", accent: "some", style: { font: "Outfit Semibold", accentFont: "Outfit Semibold", size: 62, case: "asis", accentCase: "asis", shadow: 12, shadowAlpha: 0.32, accentFx: "under", accentBoxColor: "#E8C26A", accentColor: "#FFFFFF", accentStroke: false, accentScale: 1, mode: "reveal", anim: "fade", maxWords: 4, maxChars: 22 } }, { id: "p_cream", name: "Cream", accent: "some", style: { font: "Sora Semibold", accentFont: "Caveat", size: 58, case: "lower", accentCase: "lower", color: "#F6EFE3", accentColor: "#F2C46D", accentScale: 1.55, accentStroke: false, shadow: 14, shadowAlpha: 0.35, mode: "reveal", anim: "fade", animMs: 200, maxWords: 4, maxChars: 22 } }, { id: "p_journal", name: "Journal", accent: "some", style: { font: "EB Garamond Medium", accentFont: "EB Garamond", accentItalic: true, size: 70, case: "asis", accentCase: "asis", shadow: 14, shadowAlpha: 0.4, accentColor: "#FFFFFF", accentScale: 1.1, accentStroke: false, mode: "reveal", anim: "fade", animMs: 240, maxWords: 4, maxChars: 24, punct: "keep" } }, { id: "p_block", name: "Block", accent: "some", style: { font: "Archivo Bold", accentFont: "Archivo Bold", size: 66, case: "upper", accentCase: "upper", shadow: 10, shadowAlpha: 0.3, accentFx: "glide", accentBoxColor: "#FFFFFF", accentColor: "#FFFFFF", accentStroke: false, accentScale: 1, mode: "reveal", anim: "fade", maxWords: 3, maxChars: 18 } }, { id: "p_tall", name: "Tall", accent: "some", style: { font: "Big Shoulders Display", accentFont: "Big Shoulders Display", size: 104, case: "upper", accentCase: "upper", shadow: 14, shadowAlpha: 0.35, accentColor: "#E8C26A", accentScale: 1, mode: "reveal", anim: "slide", animMs: 180, maxWords: 3, maxChars: 18, lineHeight: 0.95, wordGap: 0.2 } }, { id: "p_quiet", name: "Quiet", accent: "off", style: { font: "Poppins Medium", accentFont: "Poppins Medium", size: 46, case: "asis", shadow: 10, shadowAlpha: 0.45, mode: "phrase", anim: "fade", animMs: 200, accentColor: "#FFFFFF", accentScale: 1, maxWords: 7, maxChars: 34, posY: 0.82, punct: "keep", wordGap: 0.22 } }, { id: "p_paper", name: "Paper", accent: "off", style: { font: "Manrope Bold", accentFont: "Manrope Bold", size: 54, case: "asis", color: "#111111", shadow: 0, box: "caption", boxColor: "#FFFFFF", boxOpacity: 0.95, boxRadius: 0.4, mode: "karaoke", dimAhead: true, activeColor: "#111111", accentColor: "#111111", accentScale: 1, anim: "fade", maxWords: 5, maxChars: 26, posY: 0.75, punct: "keep" } }, { id: "story", name: "Story", accent: "some", style: { font: "Montserrat", size: 66, case: "lower", shadow: 18, accentFont: "Instrument Serif", accentItalic: true, accentColor: "#6CCBFF", accentScale: 1.75, accentCase: "asis", accentStroke: false, mode: "reveal", anim: "pop", maxWords: 4, maxChars: 22, wordGap: 0.24, lineHeight: 1.05 } }, { id: "flip", name: "Flip", accent: "some", style: { font: "Anton", accentFont: "Anton", size: 118, case: "upper", accentCase: "upper", color: "#FFFFFF", accentColor: "#FFFFFF", accentScale: 1.18, stroke: 0, shadow: 0, blend: "difference", mode: "reveal", anim: "pop", maxWords: 2, maxChars: 14, posY: 0.55, lineHeight: 0.98, wordGap: 0.22 } }, { id: "hormozi", name: "Bold Highlight", accent: "some", style: { font: "Montserrat", size: 82, case: "upper", stroke: 6, shadow: 0, accentColor: "#3BF07A", accentScale: 1.08, mode: "karaoke", activeColor: "#FFE14D", activeScale: 1.06, maxWords: 3, maxChars: 16 } }, { id: "box", name: "Box Pop", accent: "off", style: { font: "Poppins", size: 76, case: "upper", shadow: 12, mode: "karaoke", activeBox: true, activeBoxColor: "#7C4DFF", activeColor: "#FFFFFF", accentColor: "#FFFFFF", accentScale: 1, maxWords: 3, maxChars: 18 } }, { id: "beast", name: "One Word", accent: "some", style: { font: "Luckiest Guy", accentFont: "Luckiest Guy", size: 112, case: "upper", stroke: 9, shadow: 0, accentColor: "#FFE14D", accentScale: 1.12, mode: "reveal", anim: "pop", maxWords: 1, maxChars: 14, posY: 0.62 } }, { id: "clean", name: "Clean Subtitle", accent: "off", style: { font: "Figtree", size: 50, case: "asis", shadow: 0, box: "caption", boxOpacity: 0.6, mode: "phrase", anim: "fade", accentScale: 1, accentColor: "#FFFFFF", maxWords: 7, maxChars: 34, posY: 0.8, punct: "keep", wordGap: 0.22 } }, { id: "editorial", name: "Editorial", accent: "some", style: { font: "DM Serif Display", accentFont: "DM Serif Display", size: 76, case: "asis", shadow: 18, accentItalic: true, accentColor: "#E9C46A", accentScale: 1.25, accentCase: "asis", accentStroke: false, mode: "reveal", anim: "slide", maxWords: 4, maxChars: 22 } }, { id: "neon", name: "Neon", accent: "some", style: { font: "Kanit", italic: true, accentFont: "Kanit", accentItalic: true, size: 80, case: "upper", shadow: 0, glow: true, accentColor: "#22E6FF", mode: "karaoke", activeColor: "#22E6FF", activeScale: 1.05, maxWords: 3, maxChars: 16 } }, { id: "stack", name: "Stack", accent: "more", style: { font: "Anton", accentFont: "Anton", size: 98, case: "upper", shadow: 20, accentColor: "#FF5A36", accentScale: 1.3, mode: "reveal", anim: "pop", maxWords: 2, maxChars: 14, lineHeight: 1 } }, { id: "lowkey", name: "Lowkey", accent: "some", style: { font: "Bricolage Grotesque", accentFont: "Bricolage Grotesque", size: 68, case: "lower", accentCase: "lower", shadow: 18, accentColor: "#C6FF3D", accentScale: 1.1, mode: "reveal", anim: "slide", maxWords: 4, maxChars: 22 } }, { id: "glowread", name: "Read Along", accent: "off", style: { font: "Montserrat", size: 74, case: "upper", shadow: 22, shadowAlpha: 0.7, mode: "karaoke", dimAhead: true, activeColor: "#FFFFFF", accentColor: "#FFFFFF", accentScale: 1, activeScale: 1.04, maxWords: 4, maxChars: 22, anim: "fade" } }, { id: "glidebox", name: "Glide Box", accent: "some", style: { font: "Montserrat", accentFont: "Montserrat", size: 74, case: "upper", accentCase: "upper", shadow: 14, accentFx: "glide", accentBoxColor: "#FFD43B", accentStroke: false, accentScale: 1.04, mode: "reveal", anim: "pop", maxWords: 3, maxChars: 18 } }, { id: "sweep", name: "Underline Sweep", accent: "some", style: { font: "Poppins", accentFont: "Poppins", size: 70, case: "lower", accentCase: "lower", shadow: 16, accentFx: "under", accentBoxColor: "#4DE1FF", accentStroke: false, accentScale: 1.02, mode: "reveal", anim: "slide", maxWords: 4, maxChars: 22 } }, { id: "marker", name: "Highlighter", accent: "some", style: { font: "Poppins", accentFont: "Poppins", size: 72, case: "lower", accentCase: "lower", shadow: 14, accentBox: true, accentBoxColor: "#FFE14D", accentColor: "#111111", accentStroke: false, accentScale: 1.04, mode: "reveal", anim: "pop", maxWords: 4, maxChars: 22 } }, { id: "drop", name: "Drop In", accent: "some", style: { font: "Bebas Neue", accentFont: "Bebas Neue", size: 120, case: "upper", accentCase: "upper", shadow: 18, stroke: 0, accentColor: "#FF8A3D", accentScale: 1.15, mode: "reveal", anim: "drop", maxWords: 3, maxChars: 16, lineHeight: 0.95, wordGap: 0.18 } }, { id: "impact", name: "Impact", accent: "some", style: { font: "Archivo Black", accentFont: "Archivo Black", size: 92, case: "upper", stroke: 7, shadow: 0, accentColor: "#FF3B5C", accentScale: 1.12, mode: "reveal", anim: "zoom", maxWords: 2, maxChars: 14 } }, { id: "softblur", name: "Soft Focus", accent: "some", style: { font: "Figtree", accentFont: "Instrument Serif", accentItalic: true, size: 64, case: "lower", accentCase: "asis", shadow: 20, accentColor: "#F4E3C1", accentScale: 1.5, accentStroke: false, mode: "reveal", anim: "blur", animMs: 260, maxWords: 4, maxChars: 24 } }, { id: "podcast", name: "Podcast", accent: "off", style: { font: "Inter", size: 66, case: "asis", shadow: 10, mode: "karaoke", activeBox: true, activeBoxColor: "#1DB954", activeColor: "#FFFFFF", accentColor: "#FFFFFF", accentScale: 1, maxWords: 4, maxChars: 24, anim: "fade", punct: "keep" } }, { id: "comic", name: "Comic", accent: "some", style: { font: "Bangers", accentFont: "Bangers", size: 104, case: "upper", stroke: 8, shadow: 0, accentColor: "#FF4136", accentScale: 1.2, mode: "reveal", anim: "bounce", maxWords: 3, maxChars: 16, wordGap: 0.2 } }, { id: "marker2", name: "Handwritten", accent: "some", style: { font: "Permanent Marker", accentFont: "Permanent Marker", size: 78, case: "asis", accentCase: "asis", shadow: 16, stroke: 0, accentColor: "#FFE14D", accentScale: 1.15, mode: "reveal", anim: "pop", maxWords: 3, maxChars: 18 } }, { id: "luxe", name: "Luxe", accent: "some", style: { font: "Playfair Display", accentFont: "Playfair Display", accentItalic: true, size: 70, case: "asis", accentCase: "asis", shadow: 18, accentColor: "#D9B26A", accentScale: 1.18, accentStroke: false, mode: "phrase", anim: "fade", animMs: 240, maxWords: 5, maxChars: 26, punct: "keep" } }, { id: "tall", name: "Tall", accent: "some", style: { font: "Barlow Condensed", accentFont: "Barlow Condensed", size: 116, case: "upper", accentCase: "upper", shadow: 16, accentColor: "#4DE1FF", accentScale: 1.1, mode: "reveal", anim: "slide", maxWords: 3, maxChars: 18, lineHeight: 0.95, wordGap: 0.2 } }, { id: "bubbly", name: "Bubbly", accent: "some", style: { font: "Lilita One", accentFont: "Lilita One", size: 96, case: "lower", accentCase: "lower", stroke: 7, shadow: 0, accentColor: "#FF7AD9", accentScale: 1.15, mode: "reveal", anim: "bounce", maxWords: 3, maxChars: 16 } }, { id: "paper", name: "Paper Box", accent: "off", style: { font: "Inter", size: 58, case: "asis", color: "#111111", shadow: 0, box: "caption", boxColor: "#FFFFFF", boxOpacity: 0.96, boxRadius: 0.3, mode: "phrase", anim: "pop", accentColor: "#111111", accentScale: 1, maxWords: 5, maxChars: 26, posY: 0.74, punct: "keep" } }, { id: "anton", name: "Headline", accent: "some", style: { font: "Anton", accentFont: "Anton", size: 104, case: "upper", accentCase: "upper", shadow: 22, shadowAlpha: 0.7, stroke: 0, accentColor: "#FF4D4D", accentScale: 1.12, mode: "reveal", anim: "slide", maxWords: 3, maxChars: 16, lineHeight: 1, wordGap: 0.2 } }, { id: "kanit", name: "Street", accent: "some", style: { font: "Kanit", italic: true, accentFont: "Kanit", accentItalic: true, size: 86, case: "upper", accentCase: "upper", stroke: 6, shadow: 0, accentColor: "#C6FF3D", accentScale: 1.14, mode: "reveal", anim: "bounce", maxWords: 3, maxChars: 16 } }, { id: "difftall", name: "Invert", accent: "off", style: { font: "Bebas Neue", size: 128, case: "upper", blend: "difference", shadow: 0, stroke: 0, accentScale: 1, mode: "reveal", anim: "pop", maxWords: 2, maxChars: 14, lineHeight: 0.92 } }, { id: "oswald", name: "Documentary", accent: "off", style: { font: "Oswald", size: 58, case: "upper", shadow: 0, box: "caption", boxColor: "#000000", boxOpacity: 0.72, boxRadius: 0.15, mode: "phrase", anim: "fade", accentScale: 1, accentColor: "#FFFFFF", maxWords: 5, maxChars: 28, posY: 0.78, wordGap: 0.22 } }, { id: "bricolage", name: "Modern", accent: "some", style: { font: "Bricolage Grotesque", accentFont: "Bricolage Grotesque", size: 74, case: "lower", accentCase: "lower", shadow: 18, accentColor: "#FFB54D", accentScale: 1.12, accentStroke: false, mode: "reveal", anim: "slide", maxWords: 3, maxChars: 18 } }, { id: "minimal", name: "Minimal", accent: "off", style: { font: "Inter", size: 52, case: "asis", shadow: 14, shadowAlpha: 0.6, mode: "phrase", anim: "fade", accentScale: 1, accentColor: "#FFFFFF", maxWords: 6, maxChars: 32, posY: 0.8, punct: "keep", wordGap: 0.24 } }, { id: "fraunces", name: "Book", accent: "some", style: { font: "Fraunces", accentFont: "Fraunces", accentItalic: true, size: 70, case: "lower", accentCase: "asis", shadow: 18, accentColor: "#F2C48D", accentScale: 1.2, accentStroke: false, mode: "reveal", anim: "fade", animMs: 240, maxWords: 4, maxChars: 22 } }, { id: "dmserif", name: "Magazine", accent: "some", style: { font: "DM Serif Display", accentFont: "DM Serif Display", accentItalic: true, size: 76, case: "asis", accentCase: "asis", shadow: 16, accentColor: "#FF8A7A", accentScale: 1.15, accentStroke: false, mode: "reveal", anim: "blur", maxWords: 4, maxChars: 22, punct: "keep" } }, { id: "purplebox", name: "Purple Pop", accent: "off", style: { font: "Poppins", size: 70, case: "upper", shadow: 12, mode: "karaoke", activeBox: true, activeBoxColor: "#7C4DFF", activeColor: "#FFFFFF", activeScale: 1.06, accentColor: "#FFFFFF", accentScale: 1, maxWords: 3, maxChars: 18, anim: "pop" } }, { id: "redbox", name: "Red Box", accent: "off", style: { font: "Montserrat", size: 72, case: "upper", stroke: 5, shadow: 0, mode: "karaoke", activeBox: true, activeBoxColor: "#FF2D55", activeColor: "#FFFFFF", activeScale: 1.08, accentColor: "#FFFFFF", accentScale: 1, maxWords: 3, maxChars: 18, anim: "bounce" } }, { id: "yellowread", name: "Yellow Read", accent: "off", style: { font: "Montserrat", size: 74, case: "upper", stroke: 5, shadow: 0, mode: "karaoke", dimAhead: true, activeColor: "#FFD43B", activeScale: 1.08, accentColor: "#FFD43B", accentScale: 1, maxWords: 4, maxChars: 22, anim: "fade" } }, { id: "mint", name: "Mint Marker", accent: "some", style: { font: "Inter", accentFont: "Inter", size: 66, case: "lower", accentCase: "lower", shadow: 12, accentBox: true, accentBoxColor: "#6BFFB8", accentColor: "#0B0B0B", accentStroke: false, accentScale: 1.02, mode: "reveal", anim: "pop", maxWords: 4, maxChars: 22 } }, { id: "pinkmark", name: "Pink Marker", accent: "some", style: { font: "Poppins", accentFont: "Poppins", size: 70, case: "upper", accentCase: "upper", shadow: 12, accentBox: true, accentBoxColor: "#FF7AD9", accentColor: "#1A0B16", accentStroke: false, accentScale: 1.04, mode: "reveal", anim: "bounce", maxWords: 3, maxChars: 18 } }, { id: "cartoon", name: "Cartoon", accent: "some", style: { font: "Luckiest Guy", accentFont: "Luckiest Guy", size: 92, case: "upper", stroke: 9, shadow: 0, accentColor: "#4DE1FF", accentScale: 1.18, mode: "reveal", anim: "bounce", maxWords: 3, maxChars: 16, wordGap: 0.2 } }], Id = [["top", "Top picks"], ["all", "All"], ["mine", "Saved"], ["bold", "Bold"], ["clean", "Clean"], ["highlight", "Highlight"], ["karaoke", "Karaoke"], ["fun", "Fun"], ["elegant", "Elegant"]], Od = { p_soft: "top", p_serifmix: "top", p_pill: "top", p_gold: "top", p_glass: "top", p_minimal: "top", p_spot: "top", p_under: "top", p_cream: "top", p_journal: "top", p_block: "top", p_tall: "top", p_quiet: "top", p_paper: "top", hormozi: "bold", beast: "bold", impact: "bold", drop: "bold", tall: "bold", stack: "bold", anton: "bold", kanit: "bold", difftall: "bold", flip: "bold", clean: "clean", lowkey: "clean", paper: "clean", oswald: "clean", bricolage: "clean", minimal: "clean", marker: "highlight", glidebox: "highlight", sweep: "highlight", mint: "highlight", pinkmark: "highlight", box: "highlight", glowread: "karaoke", podcast: "karaoke", purplebox: "karaoke", redbox: "karaoke", yellowread: "karaoke", comic: "fun", bubbly: "fun", marker2: "fun", cartoon: "fun", neon: "fun", story: "elegant", editorial: "elegant", luxe: "elegant", softblur: "elegant", fraunces: "elegant", dmserif: "elegant" }, Ld = { glass: { fg: "#FFFFFF", bg: "rgba(16,16,20,0.78)", stroke: 0 }, cream: { fg: "#141414", bg: "#F4F1EA", stroke: 0 }, gold: { fg: "#17140A", bg: "#F0C64A", stroke: 0 }, red: { fg: "#FFFFFF", bg: "#E5383B", stroke: 0 }, mint: { fg: "#0B2A21", bg: "#9BF2D0", stroke: 0 }, sky: { fg: "#FFFFFF", bg: "#2F6BFF", stroke: 0 }, box: { fg: "#111111", bg: "#FFFFFF", stroke: 0 }, dark: { fg: "#FFFFFF", bg: "#000000", stroke: 0 }, yellow: { fg: "#111111", bg: "#FFD43B", stroke: 0 }, clean: { fg: "#FFFFFF", bg: null, stroke: 0, shadow: true }, outline: { fg: "#FFFFFF", bg: null, stroke: 7 } }, Ed = { tl: [0.06, 0.07, 0], tr: [0.94, 0.07, 1], bl: [0.06, 0.93, 0], br: [0.94, 0.93, 1], mid: [0.5, 0.5, 0.5] };
function ui(e, t, o, a, s) {
  if (!s || !s.on || !s.text || !s.text.trim()) return;
  let i = Math.min(t, o) / 1080, r = (s.size || 34) * i, l = s.pos || "br", c = 1;
  if (l === "move") {
    let C = ["br", "tl", "bl", "tr"], k = Math.floor(a / 6e3), $ = a - k * 6e3;
    l = C[k % C.length], c = Math.min(1, $ / 400, (6e3 - $) / 400);
  }
  let [d, f, u] = Ed[l] || Ed.br;
  e.save(), e.globalAlpha = (s.opacity ?? 0.7) * Math.max(0, c), e.font = s.font && dn[s.font] ? Ye(s.font, false, r) : `800 ${r}px "${s.font || "Montserrat"}", sans-serif`, e.textBaseline = "middle", e.textAlign = "left";
  let h = s.text.trim(), p = e.measureText(h).width, m = r * 0.55, y = r * 1.7, v = p + (s.style === "pill" ? m * 2 : 0), w = d * t - u * v, x = f * o;
  f < 0.5 ? x = Math.max(x, y / 2 + 8 * i) : f > 0.5 && (x = Math.min(x, o - y / 2 - 8 * i)), s.style === "pill" ? (e.fillStyle = "rgba(0,0,0,0.45)", Na(e, w, x - y / 2, v, y, y / 2), e.fill(), e.fillStyle = "#FFFFFF", e.fillText(h, w + m, x + r * 0.04)) : (e.shadowColor = "rgba(0,0,0,0.55)", e.shadowBlur = r * 0.35, e.shadowOffsetY = r * 0.06, e.fillStyle = "#FFFFFF", e.fillText(h, w, x + r * 0.04)), e.restore();
}
function pi(e, t, o, a, s) {
  if (!s || !s.on || !s.text.trim() || a < 0 || a > s.secs * 1e3) return null;
  let i = Ld[s.look] || Ld.box, r = Math.min(t, o) / 1080, l = s.size * r, c = t * 0.84, d = Math.min(1, a / 220), f = Math.min(1, (s.secs * 1e3 - a) / 220), u = Math.min(d * 1.6, f, 1), h = 0.86 + 0.14 * (1 - Math.pow(1 - d, 3));
  e.save(), e.font = Ye(s.font || "Montserrat", false, l);
  let p = s.upper ? s.text.toUpperCase() : s.text, m = [];
  for (let k of p.split(`
`)) {
    let $ = "";
    for (let M of k.split(/\s+/).filter(Boolean)) {
      let E = $ ? $ + " " + M : M;
      $ && e.measureText(E).width > c ? (m.push($), $ = M) : $ = E;
    }
    $ && m.push($);
  }
  let y = Math.max(...m.map((k) => e.measureText(k).width)) + l * 0.7, v = l * 1.18, w = m.length * v, x = Math.min(Math.max(t * (s.posX ?? 0.5), y / 2), t - y / 2), C = o * s.posY - w / 2, T = { x: x - y / 2, y: C - l * 0.12, w: y, h: w + l * 0.24 };
  return e.globalAlpha = u, e.translate(x, o * s.posY), e.scale(h, h), e.translate(-x, -o * s.posY), e.textAlign = "center", e.textBaseline = "middle", m.forEach((k, $) => {
    let M = C + v * $ + v / 2, E = e.measureText(k).width;
    if (i.bg) {
      let O = l * 0.32, z = l * 0.12;
      e.fillStyle = i.bg, Na(e, x - E / 2 - O, M - v / 2 - z / 2 + 1, E + O * 2, v + z, l * 0.2), e.fill();
    }
    i.shadow && (e.shadowColor = "rgba(0,0,0,.6)", e.shadowBlur = l * 0.35, e.shadowOffsetY = l * 0.06), i.stroke && (e.lineJoin = "round", e.lineWidth = i.stroke * r * 2, e.strokeStyle = "#000", e.strokeText(k, x, M + l * 0.04)), e.fillStyle = i.fg, e.fillText(k, x, M + l * 0.04), e.shadowColor = "transparent";
  }), e.restore(), T;
}
import { Input as zp, ALL_FORMATS as Bp, BlobSource as Ip, AudioSampleSink as Op } from "mediabunny";
async function Ko(e, t = 0, o = 1 / 0, a) {
  let s = new zp({ source: new Ip(e), formats: Bp }), i = await s.getPrimaryAudioTrack();
  if (!i) throw new Error(`"${e.name}" has no sound in it.`);
  let r = Math.max(0, await s.getFirstTimestamp()), l = await s.computeDuration();
  o = Math.min(o, l), t = Math.max(0, t);
  let c = Math.max(1, Math.ceil((o - t) * 1e3)), d = new Float32Array(c), f = new Uint16Array(c), u = new Op(i), h = new Float32Array(0);
  for await (let p of u.samples(t + r, o + r)) {
    let m = p.sampleRate, y = p.numberOfFrames, v = p.numberOfChannels;
    h.length < y && (h = new Float32Array(y));
    let w = p.timestamp - r - t;
    for (let x = 0; x < Math.min(v, 2); x++) {
      p.copyTo(h.subarray(0, y), { planeIndex: x, format: "f32-planar" });
      for (let C = 0; C < y; C += 2) {
        let T = Math.floor((w + C / m) * 1e3);
        T < 0 || T >= c || (d[T] += Math.abs(h[C]), f[T]++);
      }
    }
    p.close(), a && a(Math.min(1, (w + y / m) / (o - t)));
  }
  for (let p = 0; p < c; p++) f[p] && (d[p] /= f[p]);
  return { env: d, from: t, dur: l };
}
function hi(e, t) {
  let o = Math.floor(e.length / t), a = new Float32Array(o);
  for (let c = 0; c < o; c++) {
    let d = 0;
    for (let f = 0; f < t; f++) d += e[c * t + f];
    a[c] = Math.log1p(200 * d / t);
  }
  let s = Math.max(3, Math.round(400 / t)), i = new Float32Array(o), r = 0, l = [];
  for (let c = 0; c < o + s; c++) {
    c < o && (r += a[c], l.push(a[c])), l.length > 2 * s + 1 && (r -= l.shift());
    let d = c - s;
    d >= 0 && d < o && (i[d] = a[d] - r / l.length);
  }
  return i;
}
function Gr(e, t, o) {
  let a = e.length;
  for (let s = 1, i = 0; s < a; s++) {
    let r = a >> 1;
    for (; i & r; r >>= 1) i ^= r;
    if (i ^= r, s < i) {
      let l = e[s];
      e[s] = e[i], e[i] = l, l = t[s], t[s] = t[i], t[i] = l;
    }
  }
  for (let s = 2; s <= a; s <<= 1) {
    let i = (o ? 2 : -2) * Math.PI / s, r = Math.cos(i), l = Math.sin(i);
    for (let c = 0; c < a; c += s) {
      let d = 1, f = 0;
      for (let u = 0; u < s / 2; u++) {
        let h = c + u, p = h + s / 2, m = e[p] * d - t[p] * f, y = e[p] * f + t[p] * d;
        e[p] = e[h] - m, t[p] = t[h] - y, e[h] += m, t[h] += y;
        let v = d * r - f * l;
        f = d * l + f * r, d = v;
      }
    }
  }
}
function Zn(e, t) {
  let o = hi(e.env, 10), a = hi(t.env, 10), s = 1;
  for (; s < o.length + a.length; ) s <<= 1;
  let i = new Float64Array(s), r = new Float64Array(s), l = new Float64Array(s), c = new Float64Array(s);
  i.set(o), l.set(a), Gr(i, r, false), Gr(l, c, false);
  for (let x = 0; x < s; x++) {
    let C = l[x] * i[x] + c[x] * r[x], T = c[x] * i[x] - l[x] * r[x];
    l[x] = C, c[x] = T;
  }
  Gr(l, c, true);
  let d = -1 / 0, f = 0, u = (x) => l[(x + s) % s];
  for (let x = -o.length + 1; x < a.length; x++) {
    let C = u(x);
    C > d && (d = C, f = x);
  }
  let h = -1 / 0;
  for (let x = -o.length + 1; x < a.length; x++) Math.abs(x - f) > 50 && (h = Math.max(h, u(x)));
  let p = d > 0 ? Math.max(0, Math.min(1, 1 - h / d)) : 0, m = hi(e.env, 1), y = hi(t.env, 1), v = -1 / 0, w = f * 10;
  for (let x = f * 10 - 15; x <= f * 10 + 15; x++) {
    let C = 0;
    for (let T = 0; T < m.length; T += 2) {
      let k = x + T;
      k >= 0 && k < y.length && (C += m[T] * y[k]);
    }
    C > v && (v = C, w = x);
  }
  return { offset: Math.round(t.from * 1e3 + w - e.from * 1e3), confidence: p };
}
async function _a(e, t, o, a, s) {
  let i = Math.max(0, Math.round((a - o) * s)), r = new Float32Array(i), l = new Float32Array(i);
  if (!i || a <= 0) return [r, l];
  let c = new Float32Array(0);
  for await (let d of e.samples(Math.max(0, o) + t, a + t)) {
    let f = d.sampleRate, u = d.numberOfFrames, h = d.numberOfChannels, p = d.timestamp - t;
    c.length < u * 2 && (c = new Float32Array(u * 2));
    let m = c.subarray(0, u), y = c.subarray(u, u * 2);
    d.copyTo(m, { planeIndex: 0, format: "f32-planar" }), h > 1 ? d.copyTo(y, { planeIndex: 1, format: "f32-planar" }) : y.set(m), d.close();
    let v = Math.max(0, Math.ceil((p - o) * s)), w = Math.min(i, Math.ceil((p + u / f - o) * s));
    for (let x = v; x < w; x++) {
      let C = (o + x / s - p) * f, T = Math.floor(C), k = C - T;
      if (T < 0 || T >= u) continue;
      let $ = Math.min(u - 1, T + 1);
      r[x] = m[T] + (m[$] - m[T]) * k, l[x] = y[T] + (y[$] - y[T]) * k;
    }
  }
  return [r, l];
}
var Ur = [["none", "None"], ["ios", "Smooth"], ["fade", "Fade"], ["zoom", "Zoom"], ["slide", "Slide"], ["pop", "Pop"], ["wipe", "Wipe"]], Rd = (e) => (e = Vo(e), 1 - Math.exp(-6.5 * e) * Math.cos(e * 7.2)), Kr = { none: '<path d="M5 12h14"/>', fade: '<circle cx="12" cy="12" r="7" stroke-dasharray="2.5 2.5"/>', zoom: '<path d="M4 9V4h5M20 15v5h-5M4 4l6 6M20 20l-6-6"/>', slide: '<path d="M4 12h14m0 0l-5-5m5 5l-5 5"/><path d="M4 6v12"/>', pop: '<path d="M12 3v3M12 18v3M3 12h3M18 12h3M6 6l2 2M16 16l2 2M6 18l2-2M16 8l2-2"/><circle cx="12" cy="12" r="2.5"/>', wipe: '<rect x="4" y="5" width="16" height="14" rx="2"/><path d="M12 5v14"/>' }, Vr = [["fill", "Full screen", '<rect x="6" y="2" width="12" height="20" rx="2" fill="currentColor" opacity=".55"/><rect x="6" y="2" width="12" height="20" rx="2"/>'], ["fit", "Fit, blurred", '<rect x="6" y="2" width="12" height="20" rx="2" fill="currentColor" opacity=".18"/><rect x="6" y="9" width="12" height="7" fill="currentColor" opacity=".7"/><rect x="6" y="2" width="12" height="20" rx="2"/>'], ["top", "Top half", '<rect x="6" y="2" width="12" height="10" fill="currentColor" opacity=".6"/><rect x="6" y="2" width="12" height="20" rx="2"/>'], ["bottom", "Bottom half", '<rect x="6" y="12" width="12" height="10" fill="currentColor" opacity=".6"/><rect x="6" y="2" width="12" height="20" rx="2"/>'], ["card", "Card", '<rect x="7" y="7" width="10" height="6" rx="1.2" fill="currentColor" opacity=".7"/><rect x="6" y="2" width="12" height="20" rx="2"/>'], ["pip", "Corner", '<rect x="11" y="4" width="6" height="4" rx="1" fill="currentColor" opacity=".7"/><rect x="6" y="2" width="12" height="20" rx="2"/>']], Xr = { tl: [0.27, 0.22], tr: [0.73, 0.22], mid: [0.5, 0.5], bl: [0.27, 0.62], br: [0.73, 0.62] }, Vo = (e) => Math.max(0, Math.min(1, e)), jt = (e) => 1 - Math.pow(1 - e, 3), Rp = (e) => 1 + (1.6 + 1) * Math.pow(e - 1, 3) + 1.6 * Math.pow(e - 1, 2);
function _t(e, t, o, a, s, i) {
  return { id: e, kind: t, name: o, size: a, t: s, dur: i, srcIn: 0, fit: "fill", pip: { x: 0.73, y: 0.3, w: 0.46 }, in: "zoom", out: "fade", ms: 380, kb: t === "image" };
}
function Jr(e, t, o, a, s) {
  let i = a && s ? a / s : 1.7777777777777777, r = Math.min(t, o) * 0.035;
  if (e.fit === "top") return { x: 0, y: 0, w: t, h: o * (e.split || 0.5), r: 0 };
  let l = e.split || 0.5;
  if (e.fit === "bottom") return { x: 0, y: o * (1 - l), w: t, h: o * l, r: 0 };
  if (e.fit === "left") return { x: 0, y: 0, w: t * l, h: o, r: 0 };
  if (e.fit === "ftop") {
    let u = Math.min(t, o) * 0.035;
    return { x: u, y: u, w: t - u * 2, h: o * l - u * 1.5, r: u * 0.9, blurBg: true };
  }
  if (e.fit === "fit") {
    let u = t, h = t / i;
    return h > o && (h = o, u = o * i), { x: (t - u) / 2, y: (o - h) / 2, w: u, h, r: 0, blurBg: true };
  }
  if (e.fit === "card") {
    let u = t * 0.88, h = u / i;
    return h > o * 0.6 && (h = o * 0.6, u = h * i), { x: (t - u) / 2, y: o * (e.pip.y < 0.5 ? 0.36 : 0.5) - h / 2, w: u, h, r };
  }
  if (e.fit === "free") return { x: e.pip.x * t - a / 2, y: e.pip.y * o - s / 2, w: a, h: s, r: 0 };
  if (e.fit !== "pip") return { x: 0, y: 0, w: t, h: o, r: 0 };
  let c = e.pip.w * t, d = c / i;
  d > o * 0.62 && (d = o * 0.62, c = d * i);
  let f = Math.min(t, o) * 0.035;
  return { x: e.pip.x * t - c / 2, y: e.pip.y * o - d / 2, w: c, h: d, r: f };
}
function Hd(e, t, o, a, s, i) {
  i = Math.min(i, a / 2, s / 2), e.beginPath(), e.moveTo(t + i, o), e.arcTo(t + a, o, t + a, o + s, i), e.arcTo(t + a, o + s, t, o + s, i), e.arcTo(t, o + s, t, o, i), e.arcTo(t, o, t + a, o, i), e.closePath();
}
function Zr(e, t, o, a, s, i, r, l, c, d) {
  if (!r || !l || !c) return null;
  let f = i - s, u = a.dur, h = Math.min(a.ms || 380, u / 2), p = Vo(f / h), m = Vo((u - f) / h), y = 1, v = 1, w = 0, x = 0, C = 0, T = 0, k = 1;
  switch (a.in) {
    case "ios":
      v *= 0.9 + 0.1 * Rd(p), y *= jt(Vo(p * 1.6)), x += (1 - Rd(p)) * o * 0.035, C += (1 - jt(p)) * 14;
      break;
    case "fade":
      y *= jt(p);
      break;
    case "zoom":
      v *= 1 + 0.16 * (1 - jt(p)), y *= Vo(p * 1.8);
      break;
    case "slide":
      w += (1 - jt(p)) * t;
      break;
    case "pop":
      v *= 0.55 + 0.45 * Rp(p), y *= Vo(p * 3);
      break;
    case "wipe":
      k = jt(p);
      break;
  }
  switch (a.out) {
    case "ios":
      v *= 0.94 + 0.06 * jt(m), y *= jt(m), C += (1 - jt(m)) * 10;
      break;
    case "fade":
      y *= jt(m);
      break;
    case "zoom":
      v *= 1 + 0.1 * (1 - jt(m)), y *= Vo(m * 1.8);
      break;
    case "slide":
      w -= (1 - jt(m)) * t;
      break;
    case "pop":
      v *= 0.55 + 0.45 * jt(m), y *= Vo(m * 3);
      break;
    case "wipe":
      T = 1 - jt(m);
      break;
  }
  let $ = nn(a.kf, f), M = a.rot || 0;
  if ($ && (w += $.x * t, x += $.y * o, v *= $.s, y *= Math.max(0, Math.min(1, $.o)), M += $.r), y <= 1e-3 || k <= T) return null;
  let E = Jr(a, t, o, l, c), O = a.kb ? 1 + 0.08 * Vo(f / u) : 1, z = E.w / E.h, A = l / c, q = l, Y = c;
  A > z ? q = c * z : Y = l / z;
  let R = a.crop || {}, ne = Math.max(1, R.z || 1);
  q /= O * ne, Y /= O * ne;
  let Q = (l - q) / 2 * (1 + Math.max(-1, Math.min(1, R.x || 0))), fe = (c - Y) / 2 * (1 + Math.max(-1, Math.min(1, R.y || 0)));
  if (a.cbox) {
    let { x: Ae, y: ke, w: Te, h: Me } = a.cbox, W = Ae + Te / 2, B = ke + Me / 2, H = z / (Te / Me * (l / c));
    H > 1 ? (Te *= H, Te > 1 && (Me /= Te, Te = 1)) : (Me /= H, Me > 1 && (Te /= Me, Me = 1)), Ae = Math.max(0, Math.min(1 - Te, W - Te / 2)), ke = Math.max(0, Math.min(1 - Me, B - Me / 2)), Q = Ae * l, fe = ke * c, q = Te * l / O, Y = Me * c / O;
  }
  let ve = E.x + E.w / 2 + w, de = E.y + E.h / 2 + x;
  if (d) {
    let Ae = E.w * v, ke = E.h * v;
    d(e, { x: ve - Ae / 2, y: de - ke / 2, w: Ae, h: ke, r: (E.r || 0) * v }, y);
  }
  if (E.blurBg) {
    e.save(), e.globalAlpha = y;
    let Ae = t / o, ke = l, Te = c;
    A > Ae ? ke = c * Ae : Te = l / Ae, e.filter = `blur(${Math.round(Math.min(t, o) * 0.035)}px) brightness(0.62)`, e.drawImage(r, (l - ke) / 2, (c - Te) / 2, ke, Te, -t * 0.05 + w, -o * 0.05, t * 1.1, o * 1.1), e.restore();
  }
  return e.save(), e.globalAlpha = y, e.translate(ve, de), M && e.rotate(M * Math.PI / 180), e.scale(v, v), E.r && !(a.card && a.card.bg && a.card.bg !== "solid") && (e.shadowColor = "rgba(0,0,0,.45)", e.shadowBlur = Math.min(t, o) * 0.04, e.shadowOffsetY = Math.min(t, o) * 0.01, Hd(e, -E.w / 2, -E.h / 2, E.w, E.h, E.r), e.fillStyle = "#000", e.fill(), e.shadowColor = "transparent"), Hd(e, -E.w / 2, -E.h / 2, E.w, E.h, E.r), e.clip(), (T > 0 || k < 1) && (e.beginPath(), e.rect(-E.w / 2 + E.w * T, -E.h / 2, E.w * (k - T), E.h), e.clip()), e.imageSmoothingQuality = "high", C > 0.3 && (e.filter = `blur(${(C * Math.min(t, o) / 1080).toFixed(2)}px)`), e.drawImage(r, Q, fe, q, Y, -E.w / 2, -E.h / 2, E.w, E.h), e.restore(), { x: ve - E.w * v / 2, y: de - E.h * v / 2, w: E.w * v, h: E.h * v };
}
var Dd = (e) => Math.max(0, Math.min(1, e));
var Hp = (e) => (e = Dd(e), e < 0.5 ? 4 * e * e * e : 1 - Math.pow(-2 * e + 2, 3) / 2), Dp = (e) => (e = Dd(e), 1 - Math.exp(-6.5 * e) * Math.cos(e * 8.2));
function qd(e, t, o, a) {
  let s = e.getContext("2d"), i = (t.w || 100) * o, r = (t.h || 20) * o, l = t.shape === "glass", c = Math.ceil((l ? 40 : 14) * o) + 2, d = Math.ceil(i + c * 2), f = Math.ceil(r + c * 2);
  e.width !== d && (e.width = d), e.height !== f && (e.height = f), s.clearRect(0, 0, d, f), s.save(), s.translate(c, c);
  let u = Hp(a / (t.ms || 520)), h = t.color || "#ffffff", p = Math.min(i, r) * (t.r ?? 0.5), m = (y) => {
    s.save(), s.beginPath();
    let v = t.reveal || "left";
    v === "left" ? s.rect(-c, -c, (i + c) * u + c * (u > 0.99 ? 1 : 0), r + c * 2) : v === "right" ? s.rect(i - (i + c) * u, -c, (i + c) * u + c, r + c * 2) : v === "center" ? s.rect(i / 2 - (i / 2 + c) * u, -c, (i + c * 2) * u, r + c * 2) : v === "up" ? s.rect(-c, r - (r + c) * u, i + c * 2, (r + c) * u + c) : s.rect(-c, -c, i + c * 2, r + c * 2), s.clip(), y(), s.restore();
  };
  if (t.shape === "bar" || t.shape === "line") m(() => {
    s.fillStyle = h, s.beginPath(), s.roundRect(0, 0, i, r, p), s.fill();
  });
  else if (l) m(() => {
    s.shadowColor = "rgba(0,0,0,.35)", s.shadowBlur = 30 * o, s.shadowOffsetY = 8 * o, s.fillStyle = t.color || "rgba(16,16,20,.62)", s.beginPath(), s.roundRect(0, 0, i, r, Math.min(r / 2, (t.r ?? 0.3) * r)), s.fill(), s.shadowColor = "transparent";
    let y = s.createLinearGradient(0, 0, 0, r);
    y.addColorStop(0, "rgba(255,255,255,.32)"), y.addColorStop(1, "rgba(255,255,255,.06)"), s.strokeStyle = y, s.lineWidth = Math.max(1, 2 * o), s.stroke();
  });
  else if (t.shape === "ring") s.strokeStyle = h, s.lineWidth = (t.lw || 10) * o, s.lineCap = "round", s.shadowColor = "rgba(0,0,0,.3)", s.shadowBlur = 12 * o, s.beginPath(), s.arc(i / 2, r / 2, Math.min(i, r) / 2 - s.lineWidth / 2, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * u), s.stroke();
  else if (t.shape === "dot") {
    let y = Dp(a / 480);
    y > 1e-3 && (s.fillStyle = h, s.beginPath(), s.arc(i / 2, r / 2, Math.min(i, r) / 2 * y, 0, Math.PI * 2), s.fill());
  }
  return s.restore(), { w: d, h: f, ox: c };
}
var Ze = (e, t, o = {}) => ({ k: "text", role: o.role || "Text", x: o.x || 0, y: o.y || 0, at: o.at || 0, anchor: o.anchor || "center", text: { str: e, font: o.font || "F", size: t, color: o.color || "#ffffff", look: o.look || "shadow", boxColor: o.box || "#000000", upper: !!o.upper, align: o.anchor === "left" ? "left" : "center", anim: o.anim || "rise", charSp: o.sp || 0 } }), ko = (e, t, o = {}) => ({ k: "icon", x: o.x || 0, y: o.y || 0, at: o.at || 0, anchor: o.anchor || "center", size: t, icon: e }), Io = (e, t = {}) => ({ k: "shape", x: t.x || 0, y: t.y || 0, at: t.at || 0, anchor: t.anchor || "center", shape: { shape: e, w: t.w, h: t.h, color: t.color, reveal: t.reveal, r: t.r, lw: t.lw, ms: t.ms } }), fn = [{ id: "name", name: "Name tag", cat: "Lower third", y: 0.74, dur: 4500, kids: () => [Io("bar", { x: -300, y: 0, w: 12, h: 150, color: "acc", reveal: "up", anchor: "left", r: 0.5, ms: 420 }), Ze("Eugene Obo", 72, { role: "Name", x: -268, y: -34, at: 140, anchor: "left", anim: "rise" }), Ze("Founder, On It With Genie", 40, { role: "Title", x: -268, y: 40, at: 360, anchor: "left", anim: "rise", color: "#d6d6dc" })] }, { id: "glasstag", name: "Glass tag", cat: "Lower third", y: 0.74, dur: 4500, kids: () => [Io("glass", { x: -330, y: 0, w: 660, h: 170, anchor: "left", reveal: "left", ms: 560 }), Io("dot", { x: -270, y: 0, w: 22, h: 22, color: "acc", at: 260 }), Ze("Eugene Obo", 60, { role: "Name", x: -232, y: -26, at: 320, anchor: "left", anim: "rise", look: "plain" }), Ze("Personal development coach", 36, { role: "Title", x: -232, y: 32, at: 480, anchor: "left", anim: "blur", look: "plain", color: "#cfcfd6" })] }, { id: "bigtitle", name: "Big title", cat: "Titles", y: 0.42, dur: 4e3, kids: () => [Ze("THE TRUTH IS", 36, { role: "Kicker", y: -96, anim: "track", color: "acc", sp: 18 }), Ze("Nobody is coming", 104, { role: "Title", y: 0, at: 220, anim: "rise" }), Io("line", { y: 88, w: 320, h: 9, color: "acc", reveal: "center", at: 620, ms: 520 })] }, { id: "chapter", name: "Chapter", cat: "Titles", y: 0.42, dur: 4e3, kids: () => [Ze("01", 150, { role: "Number", y: -120, anim: "pop", color: "acc", look: "plain" }), Io("line", { y: -22, w: 200, h: 6, color: "#ffffff", reveal: "center", at: 320 }), Ze("The first step", 78, { role: "Title", y: 60, at: 460, anim: "type" })] }, { id: "slam", name: "Slam word", cat: "Titles", y: 0.42, dur: 3e3, kids: () => [Ze("STOP", 170, { role: "Word", anim: "slam", look: "shadow" }), ko({ kind: "mark", shape: "underline", color: "acc", th: 1.4, ar: 5, seed: 7 }, 190, { y: 105, at: 380 })] }, { id: "circleword", name: "Circled word", cat: "Titles", y: 0.42, dur: 3500, kids: () => [Ze("CONSISTENCY", 104, { role: "Word", anim: "pop" }), ko({ kind: "mark", shape: "circle", color: "acc", th: 1.2, ar: 3.4, seed: 11 }, 300, { at: 420 })] }, { id: "quote", name: "Quote", cat: "Quotes", y: 0.45, dur: 5e3, kids: () => [ko({ name: "quote", style: "line", color: "acc", burst: false }, 80, { y: -170 }), Ze("Discipline is a decision you make every day.", 62, { role: "Quote", y: 0, at: 220, anim: "rise" }), Ze("\u2014 Genie", 40, { role: "Who", y: 150, at: 1e3, anim: "blur", color: "#cfcfd6" })] }, { id: "stat", name: "Big number", cat: "Numbers", y: 0.42, dur: 4e3, kids: () => [Io("ring", { w: 380, h: 380, color: "acc", lw: 12, ms: 900 }), Ze("87%", 140, { role: "Number", at: 200, anim: "slam", look: "plain" }), Ze("of people quit in week one", 40, { role: "Label", y: 245, at: 650, anim: "rise", color: "#e6e6ea" })] }, { id: "follow", name: "Follow", cat: "Call to action", y: 0.78, dur: 4e3, kids: () => [Io("glass", { x: -290, w: 580, h: 150, anchor: "left", reveal: "center", ms: 520 }), ko({ name: "bell", style: "badge", color: "acc", burst: true }, 90, { x: -205, at: 200 }), Ze("Follow for more", 56, { role: "Main", x: -140, y: -20, at: 320, anchor: "left", anim: "rise", look: "plain" }), Ze("New videos every week", 32, { role: "Small", x: -140, y: 34, at: 480, anchor: "left", anim: "blur", look: "plain", color: "#cfcfd6" })] }, { id: "dodont", name: "Do this, not that", cat: "Lists", y: 0.5, dur: 5e3, kids: () => [ko({ name: "check", style: "badge", burst: true }, 82, { x: -280, y: -80 }), Ze("Plan your day the night before", 50, { role: "Do", x: -220, y: -80, at: 150, anchor: "left", anim: "rise" }), ko({ name: "cross", style: "badge", burst: true }, 82, { x: -280, y: 80, at: 700 }), Ze("Wait until you feel ready", 50, { role: "Don't", x: -220, y: 80, at: 850, anchor: "left", anim: "rise" })] }, { id: "steps3", name: "Three steps", cat: "Lists", y: 0.48, dur: 5500, kids: () => [0, 1, 2].flatMap((e) => [Io("dot", { x: -300, y: -120 + e * 120, w: 70, h: 70, color: "acc", at: e * 420 }), Ze(String(e + 1), 40, { role: "n", x: -300, y: -120 + e * 120, at: e * 420 + 120, anim: "pop", look: "plain" }), Ze(["Decide what matters", "Do it before noon", "Show your proof"][e], 52, { role: "Step " + (e + 1), x: -240, y: -120 + e * 120, at: e * 420 + 160, anchor: "left", anim: "rise" })]) }, { id: "tip", name: "Pro tip", cat: "Call to action", y: 0.7, dur: 4500, kids: () => [Io("glass", { x: -380, w: 760, h: 220, anchor: "left", reveal: "left", ms: 560 }), ko({ name: "bulb", style: "badge", color: "#f59e0b", burst: true }, 100, { x: -290, at: 180 }), Ze("PRO TIP", 32, { role: "Kicker", x: -215, y: -48, at: 260, anchor: "left", anim: "track", color: "acc", look: "plain", sp: 16 }), Ze("Do the hardest thing first", 52, { role: "Tip", x: -215, y: 14, at: 420, anchor: "left", anim: "rise", look: "plain" })] }, { id: "warning", name: "Warning", cat: "Call to action", y: 0.42, dur: 3500, kids: () => [ko({ name: "warn", style: "badge", burst: true }, 130, { y: -140 }), Ze("Don't do this", 104, { role: "Text", y: 30, at: 260, anim: "slam" })] }, { id: "place", name: "Location", cat: "Lower third", y: 0.2, dur: 4e3, kids: () => [ko({ name: "pin", style: "badge", burst: true }, 84, { x: -200 }), Ze("Abuja, Nigeria", 62, { role: "Place", x: -140, y: -14, at: 220, anchor: "left", anim: "type" }), Io("line", { x: -140, y: 42, w: 380, h: 5, color: "acc", anchor: "left", reveal: "left", at: 360, ms: 640 })] }, { id: "question", name: "Question hook", cat: "Titles", y: 0.4, dur: 3500, kids: () => [ko({ name: "question", style: "glass", burst: false }, 110, { y: -150 }), Ze("Why do you keep starting over?", 76, { role: "Question", y: 20, at: 200, anim: "glitch" })] }, { id: "versus", name: "This vs that", cat: "Lists", y: 0.45, dur: 4500, kids: () => [Ze("Motivation", 78, { role: "Left", y: -110, anim: "rise", color: "#9a9aa4" }), ko({ kind: "mark", shape: "strike", color: "#ff3b30", th: 1.3, ar: 6, seed: 3 }, 160, { y: -104, at: 520 }), Ze("vs", 40, { role: "vs", y: -10, at: 700, anim: "pop", color: "acc", look: "plain" }), Ze("Discipline", 96, { role: "Right", y: 90, at: 860, anim: "slam" })] }], Kg = [...new Set(fn.map((e) => e.cat))];
var Qr = "2026-12-26k", Xo = [{ id: "stack", title: "Stack layers around the captions", tab: null, target: "#tl", text: "The caption row is now part of the stack. Rows above it show in front of the captions, rows below show behind. Drag a text or picture onto the top half of the caption row to bring it in front, the bottom half to send it behind." }, { id: "wordfx", title: "Word effects and picking several words", tab: null, target: "#inspector", text: "In a caption, tap a word to highlight it (the accent look) and double-tap to style it. Ctrl-click (or Pick several) to change more than one at once. The Effect tab has Difference blend and animations: Flicker, Neon flicker, Glow, Pulse, Pop, Rise and Shake. Caption timing and Sound are now folded away to keep the panel tidy." }, { id: "oneword", title: "Change one word", tab: null, target: "#inspector", text: "Pick a caption: under its words there is Change one word. Tap a word to nudge its timing, make it bigger or smaller, give it a colour or gradient, or a different font. Spread the words evenly fixes timing after you change the words." }, { id: "frontcap", title: "Text in front of or behind captions", tab: null, target: "#inspector", text: "Every text now has Order: Behind captions or In front of captions. You can also drag a text bar onto the caption row on the timeline to bring it in front." }, { id: "hooktpl", title: "Hook title templates", tab: "effects", target: "#hookTpls", text: "The hook title now starts in Plus Jakarta Sans, and there are 10 templates to pick from: Glass, Clean white, Cream serif, Gold, Loud, Mint, Blue, Shadow only, Tall and Elegant." }, { id: "sizevar", title: "Size variety and new looks", tab: "captions", target: "#sizeVarField", text: "Captions tab, Caption settings: Size variety makes some caption blocks bigger than others (lines with a highlighted word first). Works with any look. Plus 8 more clean looks in Top picks, some with size variety built in: Rhythm, Serif Rhythm, Hero Line, Stacked, Fresh, Luxe, Mono Tone, Soft Tag." }, { id: "colours", title: "True colours", tab: null, target: "#exportTop", text: "Exports and the smooth playback copy now use standard video colours (the same as CapCut and camera files), so nothing looks darker or more saturated on phones and TikTok." }, { id: "capbar", title: "Caption bar and movable icons", tab: null, target: "#mRail", text: "Tap a caption and a caption bar appears: Previous, Style, Words, Split, Join next, Delete, Next. It stays above the keyboard while you type. The side icons now sit next to the video: drag the dotted handle to move them, hold an icon and slide it to swap places. The on-screen bar can be switched back on with the pill button next to full screen." }, { id: "msize", title: "Resize panels and the timeline", tab: null, target: "#mTlGrip", text: "On phones and tablets: drag the corner of a floating panel to make it bigger or smaller; it keeps that size. Drag the small bar on top of the timeline up to make it taller; the tracks get bigger too, so clips and captions are easier to see and touch." }, { id: "mfloat", title: "Tools float over the video", tab: null, target: "#mRail", text: "On phones and tablets, the tool icons now sit down the side of the video. Tap one and its panel floats over the screen. Drag the panel by its top bar to put it anywhere; it remembers. The square button docks it at the bottom instead. The on-screen bar buttons open their settings right there too." }, { id: "capgen", title: "Generate captions from the Captions tab", tab: "captions", target: "#capGen", text: "The Captions tab now has a Generate captions button at the top. There are also 8 new clean caption looks in Top picks." }, { id: "txalign", title: "Line up text from the Text tab", tab: "text", target: "#txQuick", text: "Pick a text and the Text tab shows Line up (left, centre, right) and Place on screen, right under Add text. The weak text style presets are gone." }, { id: "touchintent", title: "Touch that reads what you mean", tab: null, target: "#tl", text: "On a phone or tablet: swipe anywhere on the timeline to slide along it, up and down too. Tap to pick a clip or caption. Once picked, drag to move, trim or change its volume. Or press and hold about half a second to pick and grab in one go. On the video, drag moves only what you picked." }, { id: "simple", title: "Simple layout on phones and tablets", tab: null, target: "#mBar", text: "On a phone or tablet you now get a clean screen: big video, a slim timeline with Undo, Split and Delete, and one row of buttons at the bottom. Tap a button to open that tool. When you pick something, Edit lights up: tap it for its settings. Want the full editor instead? Settings, Screen layout." }, { id: "tablet", title: "Works on your tablet", tab: null, target: "#stage", text: "Open GenieKutz in Chrome on your tab. Pinch the video to zoom in, two fingers to look around. Pinch the timeline to zoom it, two fingers to slide. Hold a clip for its menu. Standing up (portrait), the video and timeline sit on top with your panels below. Tip: in Chrome tap the menu, then Add to Home screen, to open it like an app." }, { id: "sharpex", title: "Sharper exports", tab: null, target: "#exportTop", text: "Exports now use a much higher bit rate (about 19 Mbps for 1080p, 60 Mbps for 4K) and never go below your original, so the video keeps its detail. Captions get a tight edge shadow so words look solid. For the crispest text on TikTok, export at 2K or 4K even from a 1080p video." }, { id: "vzoom", title: "Zoom into the screen", tab: null, target: "#vzBar", text: "Use the zoom slider under the video, or Ctrl + scroll on the video, to look closely at any detail. While zoomed in, scroll or hold Space and drag to move around, or drag the box on the small map. Click the % to go back to fit. Your export is not affected." }, { id: "knock", title: "Make room for captions", tab: null, target: "#inspector", text: "Pick a text you added and turn on Make room for captions. Where a caption crosses the text, the text cuts away around the caption words with a small space, so both read cleanly. Set the space with the slider." }, { id: "txblend", title: "Difference blend on your text", tab: null, target: "#inspector", text: "Text you add now has Blend: Normal or Difference, the same flip-over-the-video look your captions have." }, { id: "capblend", title: "Blend on one caption", tab: null, target: "#diffToggle", text: "Difference now follows Apply to all. Turn Apply to all off, pick a caption, and only that one changes." }, { id: "waves", title: "Bigger sound waves", tab: null, target: "#waveBtn", text: "Click the wave button above the timeline for Big, then Huge. The video and mic rows get taller, and soft words and the gaps between words show clearly, so you can cut right on the word." }, { id: "board", title: "Follow me at the board", tab: null, target: "#inspector", text: "Pick a clip, open Animation, choose Follow me at the board. A wider, steady frame slides with your whole body as you walk and write, even with your back to the camera. Follow me now keeps you too when you turn away." }, { id: "addany", title: "One + for any file", tab: "media", target: "#addAny", text: "The yellow + in Media adds anything: videos join the timeline, pictures become B-roll, and for sound files it asks if it is your mic, music or a sound effect." }, { id: "slip", title: "Slide your mic sound", tab: null, target: "#tl", text: "Drag the green mic piece left or right to line it up with your mouth. If the sound drifts in the middle, split there (Ctrl+B) and line up each part. Right-click a piece for Line up by sound. Alt+, and Alt+. nudge one frame." }, { id: "pickboth", title: "Pick video and sound together", tab: null, target: "#tl", text: "Ctrl-click or Shift-click a clip and its mic piece to pick both, or drag a box over both rows." }, { id: "smooth", title: "Smoother playback", tab: null, target: "#tl", text: "Big 4K camera files now get a light copy made once in the background, just for playback. You will see a small progress note at the bottom. Export still uses your full-quality files." }, { id: "vline", title: "Volume lines on clips", tab: null, target: "#tl", text: "Every clip, the mic track and music have a thin line across them. Drag it up or down to change the volume, like CapCut. Hold Shift for small steps, double-click to reset. With several clips picked, they all move together." }, { id: "boost", title: "Voice boost", tab: null, target: "#inspector", text: "Pick a clip, open its sound: Voice boost has Light, Strong and Max. It lifts quiet parts more than loud ones, so your voice is loud and even without crackling. Music and sound effects are left alone. Volume now goes up to +30 dB." }, { id: "compound2", title: "Compound clips", tab: null, target: "#tl", text: "Pick two or more clips and press Ctrl+G. They become one compound clip with its own volume on top, so you can still turn it up after merging. Ctrl+Shift+G ungroups." }, { id: "blank", title: "Start empty, or open many clips", tab: null, target: "#whatsNewBtn", text: "On the home screen: pick several clips at once (hold Ctrl or Shift) and they open as one project in name order. Open a folder the same way. Or press Start empty for a blank timeline in 9:16, 16:9, 1:1 or 4:5, then add clips, text and cards. Your first clips take the black clip's place." }, { id: "dots", title: "Marker dots", tab: "text", target: "#iconShelf .dots-shelf", text: "Hand-drawn dots for counting. Pick how many, then how many to take away: fade them, cross them out, make them hollow or drop them. Turn on the number and it counts along." }, { id: "guides", title: "Smart guides and lining up", tab: null, target: "#gridToggle", text: "Drag a layer on the video and it snaps to the centre, thirds, safe margins and other layers. Blue lines are the frame, pink lines are other layers. Hold Ctrl to place freely. This button shows a layout grid. Pick several layers to line them up or space them evenly." }, { id: "textside", title: "Resize a text box from the sides", tab: null, target: "#frame", text: "Pick a text layer and drag the bars on its left or right edge. The box gets wider or narrower and the words wrap inside it, like CapCut." }, { id: "dupmany", title: "Copy and duplicate anything", tab: null, target: "#tl", text: "Ctrl+C and Ctrl+V, Ctrl+D or Alt+drag now work on every layer, and on several at once. Box-select or Shift-click them first." }, { id: "roll", title: "Pull a clip edge both ways", tab: null, target: "#tl", text: "At a cut between two clips, grab the side you want. Pull a clip longer and it takes the time from the clip next to it. Push it in and the rest closes up." }, { id: "kf", title: "Keyframes on any layer", tab: null, target: "#inspector", text: "Pick a text, card, icon or picture and open the Keyframes tab. Move the playhead, change position, scale, rotation or opacity, and it glides between your keyframes. Pick how each move eases. Quick moves set it up in one click." }, { id: "zoom2", title: "Zoom in that stays", tab: null, target: "#myTools [data-tool=zoom]", text: 'A new zoom now goes in and stays there. Want to come back out? Use Zoom out, or "+ Zoom back out after this" in the zoom panel. Pick the feel: Smooth, Fast start, Slow start, Snappy, Overshoot or Steady.' }, { id: "sfxlib", title: "320 real sound effects", tab: null, target: "#myTools [data-tool=sounds]", text: "Whooshes, risers, cinematic hits, sub drops, pops, typing and more, all made by a sound designer and matched in loudness. Search them by name in any sound list." }, { id: "rclick", title: "Right-click for the right tools", tab: null, target: "#tl", text: "Right-click a layer on the timeline or on the video. You only see what fits that thing: zoom moves for a zoom, words and colours for a card, keyframes, sound, split, copy, front and back." }, { id: "qbar2", title: "Hide or move the on-screen bar", tab: null, target: "#qbToggle", text: "Drag the dots on the bar to park it anywhere. Click \xD7 or this button (Shift+H) to hide it and see your video clearly." }, { id: "cards2", title: "Motion cards, redone", tab: "text", target: "#iconShelf .card-shelf", text: "Headline, statement, name tag, percent ring, compare bars, timeline, post, messages, search bar and film title. Click one to add it at the playhead, then change the words in the right panel. Statement words land as you say them." }, { id: "ptype", title: "Tell it what you are making", tab: null, target: "#ptypeChip", text: "Reel, trailer, YouTube video or talking head. It sets the frame and puts the right tools on your bar. Click this to change it any time." }, { id: "sounds", title: "Sounds on everything", tab: null, target: "#myTools [data-tool=sounds]", text: 'Click the note to add a fitting sound to every card, icon, zoom and cut in one go. Turn caption sounds on for all, some or none. New trailer sounds: deep hits, low piano, braams, risers that end right on the cut. Bring your own with "+ Add your own".' }, { id: "qbar", title: "Change things right on the video", tab: null, target: "#frame", text: "Pause and click anything on the video. A small bar shows up on it: sound, colour, animation, type on it, or open all its settings. Double-click text to type straight on it." }, { id: "find", title: "Find any tool", tab: null, target: "#findBtn", text: 'Press Ctrl+K (or this button) and type what you want: "zoom", "circle", "gradient", "undo". Press Enter to use it.' }, { id: "capgroup", title: "Style many captions at once", tab: null, target: "#tl", text: "Click a caption, then Shift-click another (or drag a box) to pick a run of them. Colour, font, size, gradient and looks now change only those." }, { id: "zoom", title: "Point and zoom", tab: null, prep: "clip", target: "#zoomHere", text: 'Click a clip, then "Zoom to a spot here". Drag the teal box onto the spot, pull a corner to zoom more. It eases in and out by itself.', act: "zoom" }, { id: "templates", title: "Motion templates", tab: "text", target: "#iconShelf .tpl-grid", text: "Name tags, titles, quotes, numbers, lists. Click one, then retype its words in the right panel." }, { id: "group", title: "Group layers", tab: null, target: "#tl", text: "Drag a box around layers on the timeline (or Shift-click them), then press Ctrl+G. Use the Animation tab to animate the group as one." }, { id: "marks", title: "Circle it, underline it", tab: "text", target: "#iconShelf .mark-grid", text: "Hand-drawn circle, underline, box, highlighter and more. They draw themselves. Drag onto what you want to point out.", act: "circle" }, { id: "callout", title: "Call-outs", tab: "text", target: "#iconShelf [data-qco]", text: "Words with an arrow, for what someone said off camera. Pick box, words and arrow colours, and when the arrow comes in.", act: "callout" }, { id: "icons", title: "Animated icons", tab: "text", target: "#iconShelf .callouts", text: '"Do this" and "Not this", plus 59 icons. Click one on the video, then tap another icon to swap it.' }, { id: "textanim", title: "Animated text", tab: "text", target: "#addTextTop", text: 'Add a text, then pick "Animate the words": Rise, Pop, Typewriter, Slam, Glitch and more. There is a Speed slider too.' }, { id: "gradient", title: "Gradient captions", tab: "captions", target: "#styleControls .grad-ctl", text: "Tap a gradient under Colour. Text layers have the same Gradient row." }, { id: "transitions", title: "Transitions at cuts", tab: null, prep: "clip2", target: ".tr-grid", text: 'Click the clip after a cut, pick a transition. "Use this on every cut" does them all at once.' }, { id: "react", title: "Reaction videos", tab: "media", target: "#impReact", text: "Bring in the clip you are reacting to. Pick a layout, double-click on yourself or the clip to frame it exactly.", act: "react" }, { id: "timelines", title: "More than one timeline", tab: null, target: "#tlTabs", text: "The + here makes a copy of your edit to try another version. Double-click a tab to rename it." }, { id: "folder", title: "Import a whole folder", tab: "media", target: "#impFolder", text: "Every video and picture in it, in name order. Ctrl+Shift+I." }, { id: "define", title: "Define a word", tab: "text", target: "#defineTop", text: "Puts a definition card on the word under the playhead and fills in the meaning for you." }, { id: "bar", title: "Your own toolbar", tab: null, target: "#toolShelfBtn", text: "Drag any tool from this + list onto the bar above the timeline. Drag it off to remove it." }, { id: "copy", title: "Copy and duplicate", tab: null, target: null, text: "Ctrl+C and Ctrl+V copy a layer to the playhead. Hold Alt and drag a layer to leave a copy behind." }];
var Jo = (e) => Math.max(0, Math.min(1, e)), qp = (e) => (e = Jo(e) - 1, 1 + 2.4 * e * e * e + 1.4 * e * e), Wd = (e) => 1 - Math.pow(1 - Jo(e), 3);
function Yd(e) {
  let t = e >>> 0 || 7;
  return () => (t = t * 1664525 + 1013904223 >>> 0, t / 4294967296);
}
var Nd = [["row", "One row"], ["two", "Two rows"], ["grid", "Grid"], ["ten", "Tens frame"], ["circle", "Circle"], ["scatter", "Scattered"]], jd = [["fade", "Fade them"], ["cross", "Cross them out"], ["hollow", "Make them hollow"], ["drop", "Drop them away"]];
function Wp(e, t, o) {
  let a = [], s;
  if (t === "row" ? s = e : t === "two" ? s = Math.ceil(e / 2) : t === "ten" ? s = 5 : s = Math.ceil(Math.sqrt(e * 1.5)), t === "circle") {
    let c = Math.max(1.2, e * 1.55 / (2 * Math.PI));
    for (let d = 0; d < e; d++) {
      let f = -Math.PI / 2 + d / e * Math.PI * 2;
      a.push([c + Math.cos(f) * c, c + Math.sin(f) * c]);
    }
    return { pts: a, w: c * 2, h: c * 2 };
  }
  let i = t === "ten" ? 1.7 : 1.55;
  for (let c = 0; c < e; c++) {
    let d = Math.floor(c / s), f = c % s, u = t === "scatter" ? 0.55 : 0.08;
    a.push([f * i + (o() - 0.5) * u, d * i + (o() - 0.5) * u]);
  }
  let r = a.map((c) => c[0]), l = a.map((c) => c[1]);
  return { pts: a, w: Math.max(...r), h: Math.max(...l), cols: s, g: i };
}
function el(e, t, o, a, s) {
  let i = Yd(s), r = 2 + Math.floor(i() * 2), l = i() * 6.3, c = i() * 6.3, d = 0.05 + i() * 0.05, f = 0.03 + i() * 0.03, u = 1 + (i() - 0.5) * 0.14, h = i() * 6.3;
  e.beginPath();
  for (let p = 0; p <= 36; p++) {
    let m = p / 36 * Math.PI * 2, y = a * (1 + d * Math.sin(r * m + l) + f * Math.sin(5 * m + c)), v = Math.cos(m) * y * u, w = Math.sin(m) * y, x = v * Math.cos(h) - w * Math.sin(h), C = v * Math.sin(h) + w * Math.cos(h);
    p ? e.lineTo(t + x, o + C) : e.moveTo(t + x, o + C);
  }
  e.closePath();
}
function _d(e, t, o, a, s) {
  let i = Math.max(1, Math.min(60, t.n || 10)), r = Math.max(0, Math.min(i, t.off ?? 0)), l = Yd(1234 + i * 7), c = Wp(i, t.layout || "row", l), d = o / 2, f = o * 0.9, u = t.count, h = o * 1.25, p = t.font || "Permanent Marker", m = e.getContext("2d");
  m.font = Ye(p, false, h);
  let y = u ? Math.ceil(m.measureText(String(i) + "00").width) : 0, v = Math.ceil(c.w * o + o + f * 2 + (u ? h * 0.6 + y : 0)), w = Math.ceil(Math.max(c.h * o + o, u ? h * 1.3 : 0) + f * 2);
  e.width !== v && (e.width = v), e.height !== w && (e.height = w), m.clearRect(0, 0, v, w);
  let x = t.stagger ?? Math.max(45, Math.min(140, 1100 / i)), C = (i - 1) * x + 350, T = t.offAt ?? C + 450, k = Math.max(60, Math.min(180, 900 / Math.max(1, r))), $ = s ? Jo((s - a) / 280) : 1, M = t.color || "#ffd400", E = (w - (c.h * o + o)) / 2, O = 0, z = 0;
  for (let A = 0; A < i; A++) {
    let q = A * x, Y = Jo((a - q) / 320);
    if (Y <= 0) continue;
    O++;
    let R = f + d + c.pts[A][0] * o, ne = E + d + c.pts[A][1] * o, Q = A >= i - r, fe = i - 1 - A, ve = Q ? Jo((a - T - fe * k) / 420) : 0, de = Wd(ve);
    de > 0.5 && z++, m.save(), m.globalAlpha = $;
    let Ae = qp(Y) * (t.offStyle === "drop" ? 1 - de * 0.3 : 1);
    m.translate(R, ne + (t.offStyle === "drop" ? de * o * 1.6 : 0)), m.scale(Ae, Ae), m.rotate((1 - Wd(Y)) * 0.6);
    let ke = t.offStyle || "fade";
    (ke === "fade" || ke === "drop") && (m.globalAlpha *= 1 - de * (ke === "drop" ? 1 : 0.62));
    let Te = ke === "fade" && de > 0 ? Yp(M, t.offColor || "#9a9a9a", de * 0.75) : M;
    if (ke === "hollow" && de >= 1 || (el(m, 0, 0, d, A * 97 + 11), m.fillStyle = Te, m.globalAlpha *= ke === "hollow" ? 1 - de : 1, m.fill(), m.globalAlpha /= ke === "hollow" ? Math.max(1e-3, 1 - de) : 1, el(m, d * 0.06, d * 0.05, d * 0.9, A * 97 + 53), m.fillStyle = "rgba(0,0,0,.10)", (ke !== "hollow" || de < 1) && m.fill(), m.beginPath(), m.ellipse(-d * 0.3, -d * 0.32, d * 0.28, d * 0.16, -0.6, 0, Math.PI * 2), m.fillStyle = "rgba(255,255,255,.28)", m.fill()), ke === "hollow" && de > 0 && (el(m, 0, 0, d * 0.92, A * 97 + 11), m.lineWidth = d * 0.22, m.strokeStyle = Te, m.globalAlpha = $ * Jo(de * 1.5), m.stroke()), ke === "cross" && de > 0) {
      m.globalAlpha = $, m.strokeStyle = t.offColor || "#ff3b3b", m.lineWidth = d * 0.26, m.lineCap = "round";
      let Me = Jo(de * 2), W = Jo(de * 2 - 1);
      m.beginPath(), m.moveTo(-d * 1.05, -d * 0.95), m.lineTo(-d * 1.05 + d * 2.1 * Me, -d * 0.95 + d * 1.95 * Me), m.stroke(), W > 0 && (m.beginPath(), m.moveTo(d * 1, -d * 1), m.lineTo(d * 1 - d * 2.05 * W, -d * 1 + d * 2.05 * W), m.stroke());
    }
    m.restore();
  }
  if (u) {
    let A = O - z;
    m.save(), m.globalAlpha = $ * Jo(a / 250), m.font = Ye(p, false, h), m.textBaseline = "middle", m.textAlign = "left", m.fillStyle = t.countColor || "#ffffff", m.shadowColor = "rgba(0,0,0,.45)", m.shadowBlur = h * 0.15, m.fillText(String(A), v - f - y, w / 2), m.restore();
  }
  return { w: v, h: w, ox: f };
}
function Yp(e, t, o) {
  let a = (s) => {
    let i = s.replace("#", "");
    return [0, 2, 4].map((r) => parseInt(i.slice(r, r + 2), 16));
  };
  try {
    let s = a(e), i = a(t);
    return "#" + s.map((r, l) => Math.round(r + (i[l] - r) * o).toString(16).padStart(2, "0")).join("");
  } catch {
    return e;
  }
}
var Qn = { cats: [{ id: "whooshes", n: "Whooshes" }, { id: "swishes-and-zips", n: "Swishes and zips" }, { id: "swipes", n: "Swipes" }, { id: "reverse-whooshes", n: "Reverse whooshes" }, { id: "risers-and-fallers", n: "Risers and fallers" }, { id: "bounce-spin-zoom", n: "Bounce, spin and zoom" }, { id: "impacts", n: "Impacts" }, { id: "cinematic-hits", n: "Cinematic hits" }, { id: "booms-and-bass", n: "Booms and bass" }, { id: "pops", n: "Pops" }, { id: "appear-and-vanish", n: "Appear and vanish" }, { id: "shape-changes", n: "Shape changes" }, { id: "interface", n: "Interface" }, { id: "keyboard", n: "Keyboard" }, { id: "writing-and-drawing", n: "Writing and drawing" }, { id: "phone", n: "Phone" }, { id: "mechanical", n: "Mechanical" }, { id: "foley", n: "Foley" }, { id: "everyday-props", n: "Everyday props" }, { id: "notifications", n: "Notifications" }, { id: "tones", n: "Tones" }, { id: "shimmers", n: "Shimmers" }, { id: "logo-stings", n: "Logo stings" }, { id: "celebration", n: "Celebration" }, { id: "time", n: "Time" }, { id: "money", n: "Money" }, { id: "digital", n: "Digital" }, { id: "data", n: "Data" }], sounds: [{ id: "whoosh-fast-hard", n: "Whoosh, fast and hard", c: "whooshes", d: 0.252, at: 0.092, vo: -4, lufs: -17 }, { id: "whoosh-fast-medium", n: "Whoosh, fast and medium", c: "whooshes", d: 0.252, at: 0.096, vo: -3, lufs: -20.5 }, { id: "whoosh-fast-soft", n: "Whoosh, fast and soft", c: "whooshes", d: 0.25, at: 0.099, vo: -2, lufs: -24 }, { id: "whoosh-medium-hard", n: "Whoosh, medium and hard", c: "whooshes", d: 0.55, at: 0.201, vo: -4, lufs: -17 }, { id: "whoosh-medium-medium", n: "Whoosh, medium and medium", c: "whooshes", d: 0.517, at: 0.209, vo: -3, lufs: -20.5 }, { id: "whoosh-medium-soft", n: "Whoosh, medium and soft", c: "whooshes", d: 0.543, at: 0.229, vo: -2, lufs: -24 }, { id: "whoosh-slow-hard", n: "Whoosh, slow and hard", c: "whooshes", d: 1.016, at: 0.403, vo: -4, lufs: -17 }, { id: "whoosh-slow-medium", n: "Whoosh, slow and medium", c: "whooshes", d: 1.002, at: 0.438, vo: -3, lufs: -20.5 }, { id: "whoosh-slow-soft", n: "Whoosh, slow and soft", c: "whooshes", d: 1.049, at: 0.452, vo: -2, lufs: -24 }, { id: "swish-hard", n: "Swish, hard", c: "swishes-and-zips", d: 0.175, at: 0.054, vo: -4, lufs: -18 }, { id: "swish-medium", n: "Swish, medium", c: "swishes-and-zips", d: 0.201, at: 0.076, vo: -3, lufs: -21 }, { id: "swish-soft", n: "Swish, soft", c: "swishes-and-zips", d: 0.223, at: 0.085, vo: -2, lufs: -24 }, { id: "zip-in-hard", n: "Zip in, hard", c: "swishes-and-zips", d: 0.284, at: 0.188, vo: -4, lufs: -18 }, { id: "zip-in-medium", n: "Zip in, medium", c: "swishes-and-zips", d: 0.349, at: 0.233, vo: -3, lufs: -21 }, { id: "zip-in-soft", n: "Zip in, soft", c: "swishes-and-zips", d: 0.414, at: 0.294, vo: -2, lufs: -24 }, { id: "zip-out-hard", n: "Zip out, hard", c: "swishes-and-zips", d: 0.199, at: 0.011, vo: -4, lufs: -18 }, { id: "zip-out-medium", n: "Zip out, medium", c: "swishes-and-zips", d: 0.256, at: 0.023, vo: -3, lufs: -21 }, { id: "zip-out-soft", n: "Zip out, soft", c: "swishes-and-zips", d: 0.307, at: 0.032, vo: -2, lufs: -24 }, { id: "swipe-fast-firm", n: "Swipe, fast and firm", c: "swipes", d: 0.199, at: 0, vo: -1, lufs: -24.5 }, { id: "swipe-fast-soft", n: "Swipe, fast and soft", c: "swipes", d: 0.206, at: 0, vo: -1, lufs: -27 }, { id: "swipe-medium-firm", n: "Swipe, medium and firm", c: "swipes", d: 0.279, at: 0, vo: -1, lufs: -24.5 }, { id: "swipe-medium-soft", n: "Swipe, medium and soft", c: "swipes", d: 0.293, at: 0, vo: -1, lufs: -27 }, { id: "swipe-slow-firm", n: "Swipe, slow and firm", c: "swipes", d: 0.414, at: 0, vo: -1, lufs: -24.5 }, { id: "swipe-slow-soft", n: "Swipe, slow and soft", c: "swipes", d: 0.431, at: 0, vo: -1, lufs: -27 }, { id: "reverse-whoosh-long-soft", n: "Reverse whoosh, long and soft", c: "reverse-whooshes", d: 1.353, at: 1.192, vo: -3, lufs: -24 }, { id: "reverse-whoosh-long-strong", n: "Reverse whoosh, long and strong", c: "reverse-whooshes", d: 1.358, at: 1.165, vo: -5, lufs: -20 }, { id: "reverse-whoosh-medium-soft", n: "Reverse whoosh, medium and soft", c: "reverse-whooshes", d: 0.861, at: 0.679, vo: -3, lufs: -24 }, { id: "reverse-whoosh-medium-strong", n: "Reverse whoosh, medium and strong", c: "reverse-whooshes", d: 0.836, at: 0.682, vo: -5, lufs: -20 }, { id: "reverse-whoosh-short-soft", n: "Reverse whoosh, short and soft", c: "reverse-whooshes", d: 0.509, at: 0.336, vo: -3, lufs: -24 }, { id: "reverse-whoosh-short-strong", n: "Reverse whoosh, short and strong", c: "reverse-whooshes", d: 0.499, at: 0.34, vo: -5, lufs: -20 }, { id: "faller-1s-soft", n: "Faller, 1 s, soft", c: "risers-and-fallers", d: 0.862, at: 0.01, vo: -3, lufs: -24 }, { id: "faller-1s-strong", n: "Faller, 1 s, strong", c: "risers-and-fallers", d: 0.88, at: 0.015, vo: -5, lufs: -20 }, { id: "faller-2s-soft", n: "Faller, 2 s, soft", c: "risers-and-fallers", d: 1.831, at: 0.011, vo: -3, lufs: -24 }, { id: "faller-2s-strong", n: "Faller, 2 s, strong", c: "risers-and-fallers", d: 1.882, at: 0.034, vo: -5, lufs: -20 }, { id: "faller-4s-soft", n: "Faller, 4 s, soft", c: "risers-and-fallers", d: 3.859, at: 0.07, vo: -3, lufs: -24 }, { id: "faller-4s-strong", n: "Faller, 4 s, strong", c: "risers-and-fallers", d: 3.87, at: 0.01, vo: -5, lufs: -20 }, { id: "riser-1s-soft", n: "Riser, 1 s, soft", c: "risers-and-fallers", d: 1.19, at: 0.982, vo: -3, lufs: -24 }, { id: "riser-1s-strong", n: "Riser, 1 s, strong", c: "risers-and-fallers", d: 1.216, at: 0.984, vo: -5, lufs: -20 }, { id: "riser-2s-soft", n: "Riser, 2 s, soft", c: "risers-and-fallers", d: 2.189, at: 1.994, vo: -3, lufs: -24 }, { id: "riser-2s-strong", n: "Riser, 2 s, strong", c: "risers-and-fallers", d: 2.195, at: 1.978, vo: -5, lufs: -20 }, { id: "riser-4s-soft", n: "Riser, 4 s, soft", c: "risers-and-fallers", d: 4.184, at: 3.945, vo: -3, lufs: -24 }, { id: "riser-4s-strong", n: "Riser, 4 s, strong", c: "risers-and-fallers", d: 4.191, at: 3.977, vo: -5, lufs: -20 }, { id: "move-bounce", n: "Ball bouncing", c: "bounce-spin-zoom", d: 0.926, at: 0.011, vo: -3, lufs: -24 }, { id: "move-spin", n: "Spin", c: "bounce-spin-zoom", d: 1.138, at: 7e-3, vo: -3, lufs: -24 }, { id: "move-spring", n: "Spring boing", c: "bounce-spin-zoom", d: 0.899, at: 0, vo: -3, lufs: -24 }, { id: "move-zoom-in", n: "Zoom in", c: "bounce-spin-zoom", d: 0.566, at: 0.489, vo: -3, lufs: -22 }, { id: "move-zoom-out", n: "Zoom out", c: "bounce-spin-zoom", d: 0.547, at: 0, vo: -3, lufs: -22 }, { id: "impact-deep-firm", n: "Impact, deep, on a firm surface", c: "impacts", d: 1.145, at: 0.01, vo: -7, lufs: -19 }, { id: "impact-deep-hard", n: "Impact, deep, on a hard surface", c: "impacts", d: 1.205, at: 0.01, vo: -7, lufs: -19 }, { id: "impact-deep-soft", n: "Impact, deep, on a soft surface", c: "impacts", d: 1.276, at: 0.045, vo: -7, lufs: -19 }, { id: "impact-heavy-firm", n: "Impact, heavy, on a firm surface", c: "impacts", d: 0.3, at: 0.011, vo: -4, lufs: -19 }, { id: "impact-heavy-hard", n: "Impact, heavy, on a hard surface", c: "impacts", d: 0.3, at: 0.01, vo: -4, lufs: -19 }, { id: "impact-heavy-soft", n: "Impact, heavy, on a soft surface", c: "impacts", d: 0.32, at: 0.018, vo: -4, lufs: -19 }, { id: "impact-light-firm", n: "Impact, light, on a firm surface", c: "impacts", d: 0.099, at: 0.011, vo: -2, lufs: -25 }, { id: "impact-light-hard", n: "Impact, light, on a hard surface", c: "impacts", d: 0.087, at: 0.01, vo: -2, lufs: -25 }, { id: "impact-light-soft", n: "Impact, light, on a soft surface", c: "impacts", d: 0.166, at: 0.012, vo: -2, lufs: -25 }, { id: "impact-medium-firm", n: "Impact, medium, on a firm surface", c: "impacts", d: 0.175, at: 0.012, vo: -3, lufs: -22 }, { id: "impact-medium-hard", n: "Impact, medium, on a hard surface", c: "impacts", d: 0.162, at: 0.01, vo: -3, lufs: -22 }, { id: "impact-medium-soft", n: "Impact, medium, on a soft surface", c: "impacts", d: 0.21, at: 0.013, vo: -3, lufs: -22 }, { id: "cinematic-drum-big", n: "Cinematic drum hit, big", c: "cinematic-hits", d: 2.178, at: 0.011, vo: -8, lufs: -20 }, { id: "cinematic-drum-massive", n: "Cinematic drum hit, massive", c: "cinematic-hits", d: 3.335, at: 0.034, vo: -8, lufs: -17.5 }, { id: "cinematic-metal-big", n: "Cinematic metal hit, big", c: "cinematic-hits", d: 2.115, at: 0.03, vo: -8, lufs: -20 }, { id: "cinematic-metal-massive", n: "Cinematic metal hit, massive", c: "cinematic-hits", d: 3.22, at: 0.015, vo: -8, lufs: -17.5 }, { id: "cinematic-slam-big", n: "Cinematic slam, big", c: "cinematic-hits", d: 2.225, at: 0.011, vo: -8, lufs: -20 }, { id: "cinematic-slam-massive", n: "Cinematic slam, massive", c: "cinematic-hits", d: 3.143, at: 0.084, vo: -8, lufs: -17.5 }, { id: "cinematic-thunder-big", n: "Cinematic thunderclap, big", c: "cinematic-hits", d: 3.813, at: 0.011, vo: -8, lufs: -20 }, { id: "cinematic-thunder-massive", n: "Cinematic thunderclap, massive", c: "cinematic-hits", d: 4.939, at: 0.012, vo: -8, lufs: -17.5 }, { id: "bass-808-long", n: "808-style bass, long", c: "booms-and-bass", d: 2.554, at: 0.011, vo: -8, lufs: -19 }, { id: "bass-808-medium", n: "808-style bass, medium", c: "booms-and-bass", d: 1.469, at: 0.011, vo: -8, lufs: -19 }, { id: "bass-808-short", n: "808-style bass, short", c: "booms-and-bass", d: 0.683, at: 0.011, vo: -8, lufs: -19 }, { id: "bass-rumble-long", n: "Rumble, long", c: "booms-and-bass", d: 4.679, at: 0.052, vo: -8, lufs: -24 }, { id: "bass-rumble-medium", n: "Rumble, medium", c: "booms-and-bass", d: 2.805, at: 0.017, vo: -8, lufs: -24 }, { id: "bass-rumble-short", n: "Rumble, short", c: "booms-and-bass", d: 1.528, at: 3e-3, vo: -8, lufs: -24 }, { id: "bass-sub-drop-long", n: "Sub drop, long", c: "booms-and-bass", d: 3.909, at: 0.021, vo: -8, lufs: -21 }, { id: "bass-sub-drop-medium", n: "Sub drop, medium", c: "booms-and-bass", d: 2.154, at: 0.021, vo: -8, lufs: -21 }, { id: "bass-sub-drop-short", n: "Sub drop, short", c: "booms-and-bass", d: 1.175, at: 0.021, vo: -8, lufs: -21 }, { id: "boom-drop-medium", n: "Boom drop, medium", c: "booms-and-bass", d: 3.441, at: 0.052, vo: -8, lufs: -24.5 }, { id: "boom-drop-soft", n: "Boom drop, soft", c: "booms-and-bass", d: 2.905, at: 0.019, vo: -8, lufs: -27 }, { id: "boom-drop-strong", n: "Boom drop, strong", c: "booms-and-bass", d: 4.293, at: 0.095, vo: -8, lufs: -22 }, { id: "boom-hit-medium", n: "Boom hit, medium", c: "booms-and-bass", d: 1.301, at: 0.038, vo: -8, lufs: -24.5 }, { id: "boom-hit-soft", n: "Boom hit, soft", c: "booms-and-bass", d: 1.02, at: 0.031, vo: -8, lufs: -27 }, { id: "boom-hit-strong", n: "Boom hit, strong", c: "booms-and-bass", d: 1.693, at: 0.047, vo: -8, lufs: -22 }, { id: "pop-large-bubble", n: "Bubble pop, large", c: "pops", d: 0.208, at: 0.011, vo: -2, lufs: -20 }, { id: "pop-large-in", n: "Pop in, large", c: "pops", d: 0.112, at: 0.011, vo: -2, lufs: -20 }, { id: "pop-large-out", n: "Pop out, large", c: "pops", d: 0.11, at: 0.012, vo: -2, lufs: -20 }, { id: "pop-medium-bubble", n: "Bubble pop, medium", c: "pops", d: 0.126, at: 0.011, vo: -2, lufs: -22.5 }, { id: "pop-medium-in", n: "Pop in, medium", c: "pops", d: 0.06, at: 0.011, vo: -2, lufs: -22.5 }, { id: "pop-medium-out", n: "Pop out, medium", c: "pops", d: 0.069, at: 0.012, vo: -2, lufs: -22.5 }, { id: "pop-small-bubble", n: "Bubble pop, small", c: "pops", d: 0.081, at: 0.01, vo: -2, lufs: -25 }, { id: "pop-small-in", n: "Pop in, small", c: "pops", d: 0.04, at: 0.01, vo: -2, lufs: -25 }, { id: "pop-small-out", n: "Pop out, small", c: "pops", d: 0.051, at: 0.011, vo: -2, lufs: -25 }, { id: "appear-burst", n: "Burst", c: "appear-and-vanish", d: 1.005, at: 0.01, vo: -3, lufs: -21 }, { id: "appear-dissolve", n: "Dissolve", c: "appear-and-vanish", d: 1.15, at: 0, vo: -3, lufs: -25 }, { id: "appear-flip-quick", n: "Flip, quick", c: "appear-and-vanish", d: 0.178, at: 0.155, vo: -3, lufs: -24 }, { id: "appear-flip-slow", n: "Flip, slow", c: "appear-and-vanish", d: 0.437, at: 0.407, vo: -3, lufs: -24 }, { id: "appear-materialise", n: "Materialise", c: "appear-and-vanish", d: 1.209, at: 0.026, vo: -3, lufs: -25 }, { id: "appear-poof", n: "Poof", c: "appear-and-vanish", d: 0.62, at: 0.026, vo: -3, lufs: -23 }, { id: "transform-deflate", n: "Deflate", c: "shape-changes", d: 0.891, at: 0, vo: -3, lufs: -25 }, { id: "transform-empty", n: "Empty", c: "shape-changes", d: 0.952, at: 3e-3, vo: -3, lufs: -25 }, { id: "transform-fill", n: "Fill", c: "shape-changes", d: 1.218, at: 3e-3, vo: -3, lufs: -25 }, { id: "transform-grow", n: "Grow", c: "shape-changes", d: 0.693, at: 3e-3, vo: -3, lufs: -24 }, { id: "transform-inflate", n: "Inflate", c: "shape-changes", d: 0.891, at: 1e-3, vo: -3, lufs: -25 }, { id: "transform-morph", n: "Morph", c: "shape-changes", d: 0.803, at: 2e-3, vo: -3, lufs: -24 }, { id: "transform-shrink", n: "Shrink", c: "shape-changes", d: 0.604, at: 0, vo: -3, lufs: -24 }, { id: "transform-stretch", n: "Stretch", c: "shape-changes", d: 0.599, at: 0, vo: -3, lufs: -25 }, { id: "click-button-firm", n: "Button click, firm", c: "interface", d: 0.02, at: 9e-3, vo: -1, lufs: -25 }, { id: "click-button-medium", n: "Button click, medium", c: "interface", d: 0.017, at: 9e-3, vo: -1, lufs: -27 }, { id: "click-button-soft", n: "Button click, soft", c: "interface", d: 0.016, at: 9e-3, vo: -1, lufs: -29 }, { id: "click-clap-firm", n: "Hand clap, firm", c: "interface", d: 0.149, at: 9e-3, vo: -1, lufs: -23.5 }, { id: "click-clap-medium", n: "Hand clap, medium", c: "interface", d: 0.166, at: 0.01, vo: -1, lufs: -24.5 }, { id: "click-clap-soft", n: "Hand clap, soft", c: "interface", d: 0.177, at: 0.01, vo: -1, lufs: -26 }, { id: "click-clip-firm", n: "Spring clip, firm", c: "interface", d: 0.056, at: 9e-3, vo: -1, lufs: -25 }, { id: "click-clip-medium", n: "Spring clip, medium", c: "interface", d: 0.049, at: 9e-3, vo: -1, lufs: -27 }, { id: "click-clip-soft", n: "Spring clip, soft", c: "interface", d: 0.046, at: 9e-3, vo: -1, lufs: -29 }, { id: "click-hover-firm", n: "Hover tick, firm", c: "interface", d: 0.015, at: 9e-3, vo: -1, lufs: -28 }, { id: "click-hover-medium", n: "Hover tick, medium", c: "interface", d: 0.014, at: 8e-3, vo: -1, lufs: -30 }, { id: "click-hover-soft", n: "Hover tick, soft", c: "interface", d: 0.014, at: 7e-3, vo: -1, lufs: -32 }, { id: "click-latch-firm", n: "Push latch, firm", c: "interface", d: 0.038, at: 0.021, vo: -1, lufs: -25 }, { id: "click-latch-medium", n: "Push latch, medium", c: "interface", d: 0.038, at: 0.021, vo: -1, lufs: -27 }, { id: "click-latch-soft", n: "Push latch, soft", c: "interface", d: 0.038, at: 0.011, vo: -1, lufs: -29 }, { id: "click-mouse-firm", n: "Mouse click, firm", c: "interface", d: 0.094, at: 9e-3, vo: -1, lufs: -25 }, { id: "click-mouse-medium", n: "Mouse click, medium", c: "interface", d: 0.092, at: 9e-3, vo: -1, lufs: -27 }, { id: "click-mouse-soft", n: "Mouse click, soft", c: "interface", d: 0.099, at: 9e-3, vo: -1, lufs: -29 }, { id: "click-rocker-firm", n: "Rocker switch, firm", c: "interface", d: 0.046, at: 0.021, vo: -1, lufs: -25 }, { id: "click-rocker-medium", n: "Rocker switch, medium", c: "interface", d: 0.045, at: 0.021, vo: -1, lufs: -27 }, { id: "click-rocker-soft", n: "Rocker switch, soft", c: "interface", d: 0.04, at: 0.021, vo: -1, lufs: -29 }, { id: "click-snap-firm", n: "Finger snap, firm", c: "interface", d: 0.125, at: 0.015, vo: -1, lufs: -23 }, { id: "click-snap-medium", n: "Finger snap, medium", c: "interface", d: 0.128, at: 0.015, vo: -1, lufs: -25 }, { id: "click-snap-soft", n: "Finger snap, soft", c: "interface", d: 0.148, at: 0.015, vo: -1, lufs: -27 }, { id: "click-tap-firm", n: "Tap, firm", c: "interface", d: 0.024, at: 9e-3, vo: -1, lufs: -25 }, { id: "click-tap-medium", n: "Tap, medium", c: "interface", d: 0.022, at: 9e-3, vo: -1, lufs: -27 }, { id: "click-tap-soft", n: "Tap, soft", c: "interface", d: 0.016, at: 9e-3, vo: -1, lufs: -29 }, { id: "click-toggle-firm", n: "Toggle switch, firm", c: "interface", d: 0.044, at: 0.031, vo: -1, lufs: -25 }, { id: "click-toggle-medium", n: "Toggle switch, medium", c: "interface", d: 0.042, at: 0.031, vo: -1, lufs: -27 }, { id: "click-toggle-off-firm", n: "Toggle off, firm", c: "interface", d: 0.054, at: 0.035, vo: -1, lufs: -25 }, { id: "click-toggle-off-medium", n: "Toggle off, medium", c: "interface", d: 0.051, at: 0.035, vo: -1, lufs: -27 }, { id: "click-toggle-off-soft", n: "Toggle off, soft", c: "interface", d: 0.052, at: 0.04, vo: -1, lufs: -29 }, { id: "click-toggle-on-firm", n: "Toggle on, firm", c: "interface", d: 0.038, at: 0.025, vo: -1, lufs: -25 }, { id: "click-toggle-on-medium", n: "Toggle on, medium", c: "interface", d: 0.034, at: 0.025, vo: -1, lufs: -27 }, { id: "click-toggle-on-soft", n: "Toggle on, soft", c: "interface", d: 0.038, at: 0.03, vo: -1, lufs: -29 }, { id: "click-toggle-soft", n: "Toggle switch, soft", c: "interface", d: 0.046, at: 0.037, vo: -1, lufs: -29 }, { id: "keyboard-letter-firm", n: "Letter key, firm", c: "keyboard", d: 0.081, at: 9e-3, vo: -1, lufs: -25 }, { id: "keyboard-letter-medium", n: "Letter key, medium", c: "keyboard", d: 0.083, at: 9e-3, vo: -1, lufs: -27.5 }, { id: "keyboard-letter-soft", n: "Letter key, soft", c: "keyboard", d: 0.089, at: 9e-3, vo: -1, lufs: -30 }, { id: "keyboard-return-firm", n: "Return key, firm", c: "keyboard", d: 0.09, at: 9e-3, vo: -1, lufs: -25 }, { id: "keyboard-return-medium", n: "Return key, medium", c: "keyboard", d: 0.1, at: 9e-3, vo: -1, lufs: -27.5 }, { id: "keyboard-return-soft", n: "Return key, soft", c: "keyboard", d: 0.106, at: 9e-3, vo: -1, lufs: -30 }, { id: "keyboard-space-firm", n: "Space bar, firm", c: "keyboard", d: 0.116, at: 9e-3, vo: -1, lufs: -25 }, { id: "keyboard-space-medium", n: "Space bar, medium", c: "keyboard", d: 0.103, at: 9e-3, vo: -1, lufs: -27.5 }, { id: "keyboard-space-soft", n: "Space bar, soft", c: "keyboard", d: 0.116, at: 9e-3, vo: -1, lufs: -30 }, { id: "keyboard-typing-quick-long", n: "Typing, quick, long", c: "keyboard", d: 3.152, at: 0, vo: -1, lufs: -27 }, { id: "keyboard-typing-quick-medium", n: "Typing, quick, medium", c: "keyboard", d: 1.656, at: 0, vo: -1, lufs: -27 }, { id: "keyboard-typing-quick-short", n: "Typing, quick, short", c: "keyboard", d: 0.73, at: 0, vo: -1, lufs: -27 }, { id: "keyboard-typing-steady-long", n: "Typing, steady, long", c: "keyboard", d: 3.076, at: 0, vo: -1, lufs: -27 }, { id: "keyboard-typing-steady-medium", n: "Typing, steady, medium", c: "keyboard", d: 1.532, at: 0, vo: -1, lufs: -27 }, { id: "keyboard-typing-steady-short", n: "Typing, steady, short", c: "keyboard", d: 0.788, at: 0, vo: -1, lufs: -27 }, { id: "writing-chalk-draw", n: "Chalk drawing", c: "writing-and-drawing", d: 1.008, at: 0, vo: -1, lufs: -25 }, { id: "writing-chalk-tick", n: "Chalk tick", c: "writing-and-drawing", d: 0.238, at: 0.165, vo: -1, lufs: -25 }, { id: "writing-chalk-write", n: "Chalk writing", c: "writing-and-drawing", d: 1.372, at: 0, vo: -1, lufs: -25 }, { id: "writing-eraser", n: "Eraser", c: "writing-and-drawing", d: 0.764, at: 0, vo: -1, lufs: -27 }, { id: "writing-highlighter", n: "Highlighter", c: "writing-and-drawing", d: 0.381, at: 0, vo: -1, lufs: -27 }, { id: "writing-marker-draw", n: "Whiteboard marker drawing", c: "writing-and-drawing", d: 1.063, at: 0, vo: -1, lufs: -25 }, { id: "writing-marker-tick", n: "Whiteboard marker tick", c: "writing-and-drawing", d: 0.243, at: 0.15, vo: -1, lufs: -25 }, { id: "writing-marker-write", n: "Whiteboard marker writing", c: "writing-and-drawing", d: 1.341, at: 0, vo: -1, lufs: -25 }, { id: "writing-pen-draw", n: "Pen drawing", c: "writing-and-drawing", d: 1.269, at: 0, vo: -1, lufs: -27 }, { id: "writing-pen-tick", n: "Pen tick", c: "writing-and-drawing", d: 0.242, at: 0.155, vo: -1, lufs: -27 }, { id: "writing-pen-write", n: "Pen writing", c: "writing-and-drawing", d: 1.328, at: 0, vo: -1, lufs: -27 }, { id: "writing-pencil-draw", n: "Pencil drawing", c: "writing-and-drawing", d: 1.448, at: 0, vo: -1, lufs: -26 }, { id: "writing-pencil-tick", n: "Pencil tick", c: "writing-and-drawing", d: 0.242, at: 0.157, vo: -1, lufs: -26 }, { id: "writing-pencil-write", n: "Pencil writing", c: "writing-and-drawing", d: 1.191, at: 0, vo: -1, lufs: -26 }, { id: "writing-scribble", n: "Scribble", c: "writing-and-drawing", d: 0.997, at: 0, vo: -1, lufs: -25 }, { id: "writing-wipe", n: "Whiteboard wipe", c: "writing-and-drawing", d: 0.736, at: 1e-3, vo: -1, lufs: -27 }, { id: "phone-keypad", n: "Keypad tones", c: "phone", d: 1.116, at: 0, vo: -4, lufs: -25 }, { id: "phone-ring-classic", n: "Classic phone ring", c: "phone", d: 2.906, at: 0, vo: -4, lufs: -22 }, { id: "phone-ring-modern", n: "Ringtone", c: "phone", d: 2.079, at: 0, vo: -4, lufs: -22 }, { id: "phone-vibrate-hand", n: "Phone vibrating in the hand", c: "phone", d: 0.344, at: 0, vo: -4, lufs: -27 }, { id: "phone-vibrate-table", n: "Phone vibrating on a table", c: "phone", d: 1.116, at: 0, vo: -4, lufs: -24 }, { id: "mechanical-latch-heavy", n: "Latch, heavy", c: "mechanical", d: 0.191, at: 0.078, vo: -3, lufs: -22.5 }, { id: "mechanical-latch-light", n: "Latch, light", c: "mechanical", d: 0.112, at: 0.052, vo: -2, lufs: -25 }, { id: "mechanical-lock-heavy", n: "Lock, heavy", c: "mechanical", d: 0.464, at: 0.331, vo: -3, lufs: -22.5 }, { id: "mechanical-lock-light", n: "Lock, light", c: "mechanical", d: 0.293, at: 0.21, vo: -2, lufs: -25 }, { id: "mechanical-ratchet-heavy", n: "Ratchet, heavy", c: "mechanical", d: 0.532, at: 0, vo: -3, lufs: -22.5 }, { id: "mechanical-ratchet-light", n: "Ratchet, light", c: "mechanical", d: 0.398, at: 0, vo: -2, lufs: -25 }, { id: "mechanical-shutter-heavy", n: "Shutter, heavy", c: "mechanical", d: 0.184, at: 0.01, vo: -3, lufs: -22.5 }, { id: "mechanical-shutter-light", n: "Shutter, light", c: "mechanical", d: 0.11, at: 0.01, vo: -2, lufs: -25 }, { id: "mechanical-slider-heavy", n: "Slider, heavy", c: "mechanical", d: 0.734, at: 0.615, vo: -3, lufs: -22.5 }, { id: "mechanical-slider-light", n: "Slider, light", c: "mechanical", d: 0.439, at: 0.424, vo: -2, lufs: -25 }, { id: "mechanical-switch-heavy", n: "Switch, heavy", c: "mechanical", d: 0.099, at: 0.021, vo: -3, lufs: -22.5 }, { id: "mechanical-switch-light", n: "Switch, light", c: "mechanical", d: 0.032, at: 0.01, vo: -2, lufs: -25 }, { id: "foley-card-slide", n: "Card slide", c: "foley", d: 0.362, at: 0, vo: -2, lufs: -25 }, { id: "foley-card-touch", n: "Card touch", c: "foley", d: 0.05, at: 0.01, vo: -2, lufs: -24 }, { id: "foley-fabric-slide", n: "Fabric slide", c: "foley", d: 0.44, at: 6e-3, vo: -2, lufs: -25 }, { id: "foley-fabric-touch", n: "Fabric touch", c: "foley", d: 0.265, at: 0.022, vo: -2, lufs: -24 }, { id: "foley-glass-slide", n: "Glass slide", c: "foley", d: 0.645, at: 2e-3, vo: -2, lufs: -25 }, { id: "foley-glass-touch", n: "Glass touch", c: "foley", d: 0.47, at: 0.011, vo: -2, lufs: -24 }, { id: "foley-paper-slide", n: "Paper slide", c: "foley", d: 0.492, at: 6e-3, vo: -2, lufs: -25 }, { id: "foley-paper-touch", n: "Paper touch", c: "foley", d: 0.31, at: 0.022, vo: -2, lufs: -24 }, { id: "foley-plastic-slide", n: "Plastic slide", c: "foley", d: 0.407, at: 6e-3, vo: -2, lufs: -25 }, { id: "foley-plastic-touch", n: "Plastic touch", c: "foley", d: 0.079, at: 0.01, vo: -2, lufs: -24 }, { id: "foley-wood-slide", n: "Wood slide", c: "foley", d: 0.585, at: 0.01, vo: -2, lufs: -25 }, { id: "foley-wood-touch", n: "Wood touch", c: "foley", d: 0.128, at: 0.012, vo: -2, lufs: -24 }, { id: "props-book-close", n: "Book closing", c: "everyday-props", d: 0.204, at: 0.052, vo: -3, lufs: -24 }, { id: "props-box-open", n: "Box opening", c: "everyday-props", d: 0.688, at: 0, vo: -3, lufs: -25 }, { id: "props-doorbell", n: "Doorbell", c: "everyday-props", d: 1.712, at: 0, vo: -3, lufs: -22 }, { id: "props-drip", n: "Drips", c: "everyday-props", d: 1.417, at: 0, vo: -3, lufs: -26 }, { id: "props-page-turn", n: "Page turn", c: "everyday-props", d: 0.54, at: 0, vo: -3, lufs: -26 }, { id: "props-scissors", n: "Scissors", c: "everyday-props", d: 0.19, at: 0.158, vo: -3, lufs: -25 }, { id: "props-shop-bell", n: "Shop door bell", c: "everyday-props", d: 1.415, at: 0, vo: -3, lufs: -23 }, { id: "props-splash", n: "Splash", c: "everyday-props", d: 0.673, at: 0.013, vo: -3, lufs: -23 }, { id: "props-tape", n: "Tape off the roll", c: "everyday-props", d: 0.608, at: 0, vo: -3, lufs: -24 }, { id: "props-zip", n: "Zip", c: "everyday-props", d: 0.611, at: 0, vo: -3, lufs: -25 }, { id: "notification-alert-clear", n: "Alert, clear", c: "notifications", d: 0.657, at: 0, vo: -3, lufs: -21 }, { id: "notification-alert-soft", n: "Alert, soft", c: "notifications", d: 0.458, at: 0, vo: -3, lufs: -24 }, { id: "notification-attention-clear", n: "Attention, clear", c: "notifications", d: 0.548, at: 0, vo: -3, lufs: -21 }, { id: "notification-attention-soft", n: "Attention, soft", c: "notifications", d: 0.328, at: 0, vo: -3, lufs: -24 }, { id: "notification-error-clear", n: "Error, clear", c: "notifications", d: 0.905, at: 0, vo: -3, lufs: -21 }, { id: "notification-error-soft", n: "Error, soft", c: "notifications", d: 0.567, at: 0, vo: -3, lufs: -24 }, { id: "notification-failure-deflate", n: "Failure, deflate", c: "notifications", d: 0.541, at: 2e-3, vo: -3, lufs: -23.5 }, { id: "notification-failure-fall", n: "Failure, fall", c: "notifications", d: 1.318, at: 0, vo: -3, lufs: -23.5 }, { id: "notification-failure-knock", n: "Failure, knock", c: "notifications", d: 0.318, at: 0, vo: -3, lufs: -23.5 }, { id: "notification-failure-low", n: "Failure, low", c: "notifications", d: 0.703, at: 0, vo: -3, lufs: -23.5 }, { id: "notification-failure-minor", n: "Failure, minor", c: "notifications", d: 0.748, at: 0, vo: -3, lufs: -23.5 }, { id: "notification-failure-pluck", n: "Failure, pluck", c: "notifications", d: 0.319, at: 0, vo: -3, lufs: -23.5 }, { id: "notification-failure-thud", n: "Failure, thud", c: "notifications", d: 0.982, at: 0, vo: -3, lufs: -23.5 }, { id: "notification-failure-wobble", n: "Failure, wobble", c: "notifications", d: 0.535, at: 0, vo: -3, lufs: -23.5 }, { id: "notification-message-in-clear", n: "Message arriving, clear", c: "notifications", d: 0.607, at: 0.041, vo: -3, lufs: -21 }, { id: "notification-message-in-soft", n: "Message arriving, soft", c: "notifications", d: 0.423, at: 0.046, vo: -3, lufs: -24 }, { id: "notification-message-out-clear", n: "Message sent, clear", c: "notifications", d: 0.568, at: 0.052, vo: -3, lufs: -21 }, { id: "notification-message-out-soft", n: "Message sent, soft", c: "notifications", d: 0.283, at: 0.061, vo: -3, lufs: -24 }, { id: "notification-success-bubble", n: "Success, bubble", c: "notifications", d: 0.636, at: 0.045, vo: -3, lufs: -22.5 }, { id: "notification-success-chime", n: "Success, chime", c: "notifications", d: 0.963, at: 0, vo: -3, lufs: -22.5 }, { id: "notification-success-clear", n: "Success, clear", c: "notifications", d: 0.606, at: 0, vo: -3, lufs: -21 }, { id: "notification-success-ding-ding", n: "Success, ding-ding", c: "notifications", d: 0.987, at: 0, vo: -3, lufs: -22.5 }, { id: "notification-success-fanfare", n: "Success, fanfare", c: "notifications", d: 0.524, at: 0, vo: -3, lufs: -22.5 }, { id: "notification-success-flourish", n: "Success, flourish", c: "notifications", d: 0.535, at: 0, vo: -3, lufs: -22.5 }, { id: "notification-success-pluck", n: "Success, pluck", c: "notifications", d: 1.161, at: 0, vo: -3, lufs: -22.5 }, { id: "notification-success-soft", n: "Success, soft", c: "notifications", d: 0.53, at: 0, vo: -3, lufs: -24 }, { id: "notification-success-sparkle", n: "Success, sparkle", c: "notifications", d: 0.632, at: 0, vo: -3, lufs: -22.5 }, { id: "notification-success-warm", n: "Success, warm", c: "notifications", d: 0.68, at: 0, vo: -3, lufs: -22.5 }, { id: "tone-ding-high", n: "Ding, high", c: "tones", d: 0.812, at: 0, vo: -3, lufs: -23 }, { id: "tone-ding-low", n: "Ding, low", c: "tones", d: 1.14, at: 0, vo: -3, lufs: -23 }, { id: "tone-ding-mid", n: "Ding, middle", c: "tones", d: 1.064, at: 0, vo: -3, lufs: -23 }, { id: "tone-step-1", n: "Step 1 of 5", c: "tones", d: 0.513, at: 0, vo: -2, lufs: -26 }, { id: "tone-step-2", n: "Step 2 of 5", c: "tones", d: 0.445, at: 0, vo: -2, lufs: -26 }, { id: "tone-step-3", n: "Step 3 of 5", c: "tones", d: 0.403, at: 0, vo: -2, lufs: -26 }, { id: "tone-step-4", n: "Step 4 of 5", c: "tones", d: 0.372, at: 0, vo: -2, lufs: -26 }, { id: "tone-step-5", n: "Step 5 of 5", c: "tones", d: 0.347, at: 0, vo: -2, lufs: -26 }, { id: "shimmer-long-bright", n: "Shimmer, long, bright", c: "shimmers", d: 2.072, at: 0.01, vo: -3, lufs: -23.5 }, { id: "shimmer-long-soft", n: "Shimmer, long, soft", c: "shimmers", d: 1.923, at: 0.01, vo: -3, lufs: -25 }, { id: "shimmer-long-sparkle", n: "Shimmer, long, sparkle", c: "shimmers", d: 1.854, at: 0.01, vo: -3, lufs: -22.5 }, { id: "shimmer-medium-bright", n: "Shimmer, medium, bright", c: "shimmers", d: 1.109, at: 0.011, vo: -3, lufs: -23.5 }, { id: "shimmer-medium-soft", n: "Shimmer, medium, soft", c: "shimmers", d: 1.13, at: 0.011, vo: -3, lufs: -25 }, { id: "shimmer-medium-sparkle", n: "Shimmer, medium, sparkle", c: "shimmers", d: 1.105, at: 0.011, vo: -3, lufs: -22.5 }, { id: "shimmer-short-bright", n: "Shimmer, short, bright", c: "shimmers", d: 0.511, at: 0.013, vo: -3, lufs: -23.5 }, { id: "shimmer-short-soft", n: "Shimmer, short, soft", c: "shimmers", d: 0.478, at: 0.012, vo: -3, lufs: -25 }, { id: "shimmer-short-sparkle", n: "Shimmer, short, sparkle", c: "shimmers", d: 0.53, at: 0.012, vo: -3, lufs: -22.5 }, { id: "sting-airy-long", n: "Logo sting, airy, long", c: "logo-stings", d: 4.649, at: 0.861, vo: -6, lufs: -24 }, { id: "sting-airy-short", n: "Logo sting, airy, short", c: "logo-stings", d: 3.14, at: 0.148, vo: -6, lufs: -24 }, { id: "sting-bold-long", n: "Logo sting, bold, long", c: "logo-stings", d: 2.627, at: 1.041, vo: -6, lufs: -20.5 }, { id: "sting-bold-short", n: "Logo sting, bold, short", c: "logo-stings", d: 1.708, at: 0.304, vo: -6, lufs: -20.5 }, { id: "sting-bright-long", n: "Logo sting, bright, long", c: "logo-stings", d: 3.206, at: 0.919, vo: -6, lufs: -22 }, { id: "sting-bright-short", n: "Logo sting, bright, short", c: "logo-stings", d: 1.53, at: 0.139, vo: -6, lufs: -22 }, { id: "sting-minimal-long", n: "Logo sting, minimal, long", c: "logo-stings", d: 2.222, at: 0.797, vo: -6, lufs: -24 }, { id: "sting-minimal-short", n: "Logo sting, minimal, short", c: "logo-stings", d: 1.263, at: 0.1, vo: -6, lufs: -24 }, { id: "sting-playful-long", n: "Logo sting, playful, long", c: "logo-stings", d: 2.028, at: 0.871, vo: -6, lufs: -22.5 }, { id: "sting-playful-short", n: "Logo sting, playful, short", c: "logo-stings", d: 1.237, at: 0.131, vo: -6, lufs: -22.5 }, { id: "sting-tech-long", n: "Logo sting, tech, long", c: "logo-stings", d: 4.357, at: 0.926, vo: -6, lufs: -22 }, { id: "sting-tech-short", n: "Logo sting, tech, short", c: "logo-stings", d: 3.143, at: 0.155, vo: -6, lufs: -22 }, { id: "sting-warm-long", n: "Logo sting, warm, long", c: "logo-stings", d: 2.476, at: 0.782, vo: -6, lufs: -23 }, { id: "sting-warm-short", n: "Logo sting, warm, short", c: "logo-stings", d: 1.672, at: 0.107, vo: -6, lufs: -23 }, { id: "celebration-applause-big", n: "Applause, a crowd", c: "celebration", d: 4.577, at: 0, vo: -5, lufs: -22 }, { id: "celebration-applause-small", n: "Applause, a few people", c: "celebration", d: 2.938, at: 0, vo: -5, lufs: -24 }, { id: "celebration-confetti", n: "Confetti burst", c: "celebration", d: 2.05, at: 0.166, vo: -5, lufs: -27 }, { id: "celebration-fireworks", n: "Firework", c: "celebration", d: 3.334, at: 0.989, vo: -5, lufs: -20 }, { id: "celebration-popper", n: "Party popper", c: "celebration", d: 0.953, at: 0.01, vo: -5, lufs: -21 }, { id: "time-alarm", n: "Alarm clock", c: "time", d: 2.314, at: 0, vo: -3, lufs: -21 }, { id: "time-clock", n: "Clock ticking", c: "time", d: 3.037, at: 0, vo: -1, lufs: -27 }, { id: "time-clock-fast", n: "Fast ticking", c: "time", d: 2.534, at: 0, vo: -1, lufs: -25 }, { id: "time-countdown", n: "3-2-1 countdown", c: "time", d: 3.604, at: 0, vo: -3, lufs: -22 }, { id: "time-stopwatch", n: "Stopwatch", c: "time", d: 1.628, at: 0, vo: -3, lufs: -26 }, { id: "time-timer", n: "Timer done", c: "time", d: 1.102, at: 0.139, vo: -3, lufs: -22 }, { id: "money-card-tap", n: "Card payment tap", c: "money", d: 0.274, at: 0.113, vo: -3, lufs: -24 }, { id: "money-coin-drop", n: "Coin drop", c: "money", d: 0.681, at: 0.01, vo: -3, lufs: -24 }, { id: "money-coin-spin", n: "Coin spinning", c: "money", d: 2.065, at: 1.672, vo: -3, lufs: -25 }, { id: "money-coin-stack", n: "Coins stacking", c: "money", d: 0.865, at: 0, vo: -3, lufs: -25 }, { id: "money-coins-pour", n: "Coins pouring", c: "money", d: 1.125, at: 0, vo: -3, lufs: -23 }, { id: "money-notes", n: "Counting notes", c: "money", d: 0.808, at: 0, vo: -3, lufs: -25 }, { id: "money-register", n: "Cash register", c: "money", d: 0.912, at: 0.093, vo: -3, lufs: -22 }, { id: "digital-blip-clear", n: "Blip, clear", c: "digital", d: 0.163, at: 0.011, vo: -2, lufs: -22 }, { id: "digital-blip-subtle", n: "Blip, subtle", c: "digital", d: 0.137, at: 0.011, vo: -2, lufs: -26 }, { id: "digital-breach", n: "Security breach", c: "digital", d: 0.924, at: 0, vo: -4, lufs: -22 }, { id: "digital-corrupt", n: "Data corrupting", c: "digital", d: 0.649, at: 0, vo: -4, lufs: -24 }, { id: "digital-decrypt", n: "Decrypted", c: "digital", d: 1.262, at: 0.659, vo: -4, lufs: -24 }, { id: "digital-denied", n: "Access denied", c: "digital", d: 0.35, at: 0, vo: -4, lufs: -22 }, { id: "digital-glitch-clear", n: "Glitch, clear", c: "digital", d: 0.24, at: 0.018, vo: -2, lufs: -22 }, { id: "digital-glitch-subtle", n: "Glitch, subtle", c: "digital", d: 0.164, at: 0.02, vo: -2, lufs: -26 }, { id: "digital-hacker", n: "Hacker chatter", c: "digital", d: 1.569, at: 0, vo: -4, lufs: -24 }, { id: "digital-interference", n: "Interference", c: "digital", d: 0.866, at: 0, vo: -4, lufs: -24 }, { id: "digital-power-down", n: "Power down", c: "digital", d: 0.882, at: 0, vo: -4, lufs: -23 }, { id: "digital-power-up", n: "Power up", c: "digital", d: 1.131, at: 0, vo: -4, lufs: -23 }, { id: "digital-process-clear", n: "Process, clear", c: "digital", d: 1.098, at: 0.071, vo: -2, lufs: -22 }, { id: "digital-process-subtle", n: "Process, subtle", c: "digital", d: 1.119, at: 0.093, vo: -2, lufs: -26 }, { id: "digital-radio", n: "Radio tuning", c: "digital", d: 1.625, at: 0, vo: -4, lufs: -24 }, { id: "digital-scan-clear", n: "Scan, clear", c: "digital", d: 0.837, at: 0, vo: -2, lufs: -22 }, { id: "digital-scan-subtle", n: "Scan, subtle", c: "digital", d: 0.841, at: 0, vo: -2, lufs: -26 }, { id: "digital-scramble", n: "Scramble", c: "digital", d: 0.955, at: 0, vo: -4, lufs: -24 }, { id: "digital-signal-drop", n: "Signal drop", c: "digital", d: 0.793, at: 0, vo: -4, lufs: -24 }, { id: "digital-static", n: "TV static", c: "digital", d: 0.646, at: 0, vo: -4, lufs: -24 }, { id: "data-bar-grow", n: "Bar growing", c: "data", d: 0.35, at: 0.328, vo: -2, lufs: -23 }, { id: "data-chart-reveal", n: "Chart reveal", c: "data", d: 0.833, at: 7e-3, vo: -2, lufs: -23 }, { id: "data-countup-long", n: "Count-up, long", c: "data", d: 2.219, at: 0, vo: -2, lufs: -25 }, { id: "data-countup-medium", n: "Count-up, medium", c: "data", d: 1.222, at: 0, vo: -2, lufs: -25 }, { id: "data-countup-short", n: "Count-up, short", c: "data", d: 0.621, at: 0, vo: -2, lufs: -25 }, { id: "data-decrease-long", n: "Count-down, long", c: "data", d: 2.221, at: 0, vo: -2, lufs: -25 }, { id: "data-decrease-medium", n: "Count-down, medium", c: "data", d: 1.221, at: 0, vo: -2, lufs: -25 }, { id: "data-decrease-short", n: "Count-down, short", c: "data", d: 0.62, at: 0, vo: -2, lufs: -25 }, { id: "data-number-land", n: "Number landing", c: "data", d: 0.233, at: 0.011, vo: -2, lufs: -22 }, { id: "data-progress-long", n: "Progress fill, long", c: "data", d: 1.976, at: 8e-3, vo: -2, lufs: -25 }, { id: "data-progress-short", n: "Progress fill, short", c: "data", d: 0.992, at: 7e-3, vo: -2, lufs: -25 }, { id: "data-tick", n: "Count tick", c: "data", d: 0.018, at: 8e-3, vo: -2, lufs: -28 }] };
var Ud = new Map(Qn.sounds.map((e) => [e.id, e])), jp = Object.fromEntries(Qn.cats.map((e) => [e.id, e.n])), es = Qn.sounds.map((e) => [e.id, e.n, jp[e.c] || e.c]), Kd = Qn.cats.map((e) => e.n), Vd = ["whoosh-medium-soft", "whoosh-slow-medium", "swish-medium", "reverse-whoosh-medium-soft", "riser-2s-soft", "cinematic-drum-big", "cinematic-slam-big", "boom-hit-medium", "bass-sub-drop-medium", "impact-deep-firm", "pop-small-in", "pop-medium-in", "move-zoom-in", "click-hover-soft", "keyboard-typing-quick-short", "shimmer-medium-soft", "tone-ding-mid", "digital-glitch-subtle", "writing-marker-draw", "notification-success-soft"], Xd = { hit: "cinematic-drum-big", boom: "boom-hit-strong", subdrop: "bass-sub-drop-medium", braam: "cinematic-metal-big", piano: "tone-ding-low", riser: "riser-2s-soft", swell: "reverse-whoosh-medium-soft", tapestop: "bass-sub-drop-short", heartbeat: "impact-deep-soft", drone: "bass-rumble-long", clock: "time-clock", whoosh: "whoosh-medium-soft", air: "whoosh-slow-soft", whip: "whoosh-fast-medium", glitch: "digital-glitch-clear", tick: "click-hover-soft", click: "click-mouse-medium", pop: "pop-small-in", type: "keyboard-typing-quick-short", scribble: "writing-marker-draw", shutter: "mechanical-shutter-light", thud: "impact-medium-soft", ping: "tone-ding-high", glass: "tone-ding-mid", shimmer: "shimmer-medium-soft", yes: "notification-success-soft", no: "notification-failure-minor", swoosh: "whoosh-slow-soft", suck: "reverse-whoosh-short-soft", bubble: "pop-medium-bubble", ding: "tone-ding-mid", chime: "shimmer-medium-bright", success: "notification-success-clear", notify: "notification-attention-soft", error: "notification-error-soft", impact: "impact-deep-firm" }, un = (e) => Xd[e] || e, ya = Object.fromEntries(es.map(([e, t]) => [e, t]));
for (let [e, t] of Object.entries(Xd)) ya[e] = ya[t];
var ol = (e) => Ud.get(un(e)), ts = /* @__PURE__ */ new Map();
function Jd(e, t, o, a, s) {
  ts.set(e, { name: t, L: o, R: a, sr: s }), ya[e] = t;
  for (let i of [...Oo.keys()]) i.startsWith(e + "|") && Oo.delete(i);
}
function Zd(e) {
  ts.delete(e), delete ya[e];
}
var Qd = () => [...ts.entries()].map(([e, t]) => [e, t.name, "Mine"]), tl = /* @__PURE__ */ new Map(), mi = /* @__PURE__ */ new Map(), Gd = null, _p = () => Gd || (Gd = new OfflineAudioContext(2, 1, 48e3));
function os(e) {
  return e = un(e), !e || tl.has(e) || ts.has(e) || !Ud.has(e) ? Promise.resolve() : (mi.has(e) || mi.set(e, fetch(`sfx/${e}.ogg`).then((t) => {
    if (!t.ok) throw new Error("missing " + e);
    return t.arrayBuffer();
  }).then((t) => _p().decodeAudioData(t)).then((t) => {
    tl.set(e, { L: t.getChannelData(0), R: t.numberOfChannels > 1 ? t.getChannelData(1) : t.getChannelData(0), sr: t.sampleRate });
    for (let o of [...Oo.keys()]) o.startsWith(e + "|") && Oo.delete(o);
  }).catch((t) => {
    mi.delete(e), console.warn(t);
  })), mi.get(e));
}
var al = (e) => Promise.all([...new Set(e)].map(os));
var Oo = /* @__PURE__ */ new Map();
function Gp(e, t) {
  e = un(e);
  let o = e + "|" + t;
  if (Oo.has(o)) return Oo.get(o);
  let a = ts.get(e) || tl.get(e);
  if (!a) return null;
  let s = a.L, i = a.R;
  if (a.sr !== t) {
    let l = a.sr / t, c = Math.floor(a.L.length / l);
    s = new Float32Array(c), i = new Float32Array(c);
    for (let d = 0; d < c; d++) {
      let f = d * l, u = Math.floor(f), h = f - u, p = Math.min(a.L.length - 1, u + 1);
      s[d] = a.L[u] + (a.L[p] - a.L[u]) * h, i[d] = a.R[u] + (a.R[p] - a.R[u]) * h;
    }
  }
  let r = [s, i];
  return Oo.set(o, r), r;
}
function ef(e, t = 48e3, o = 1) {
  let a = ol(e);
  return a ? a.at / (o || 1) : 0;
}
function gi(e, t = 48e3, o = 1, a = 0) {
  let s = un(e) + "|" + t + "|" + o.toFixed(2) + "|" + a.toFixed(2);
  if (Oo.has(s)) return Oo.get(s);
  let i = Gp(e, t);
  if (!i) return os(e), null;
  let [r, l] = i, c = Math.max(1, Math.floor(r.length / o)), d = new Float32Array(c), f = new Float32Array(c);
  if (o === 1) d.set(r), f.set(l);
  else for (let h = 0; h < c; h++) {
    let p = h * o, m = Math.floor(p), y = p - m, v = Math.min(r.length - 1, m + 1);
    d[h] = r[m] + (r[v] - r[m]) * y, f[h] = l[m] + (l[v] - l[m]) * y;
  }
  if (a) {
    let h = Math.exp(-2 * Math.PI * (a < 0 ? 700 + 6e3 * (1 + a) : 2500) / t), p = 0, m = 0;
    for (let y = 0; y < c; y++) p = p * h + d[y] * (1 - h), m = m * h + f[y] * (1 - h), a < 0 ? (d[y] = p, f[y] = m) : (d[y] += (d[y] - p) * a * 1.2, f[y] += (f[y] - m) * a * 1.2);
  }
  let u = [d, f];
  return Oo.set(s, u), u;
}
function Zo(e, t) {
  if (e === "caption") return "click-hover-soft";
  if (e === "transition") return { zoom: "move-zoom-in", punch: "impact-deep-firm", whipL: "whoosh-fast-medium", whipR: "whoosh-fast-medium", whipUp: "whoosh-fast-medium", spin: "move-spin", flash: "cinematic-drum-big", leak: "whoosh-slow-soft", blur: "whoosh-medium-soft", dip: "reverse-whoosh-medium-soft", shake: "boom-hit-medium", glitch: "digital-glitch-clear" }[t] || "whoosh-medium-soft";
  if (!t) return "pop-small-in";
  if (t.kind === "zoom") {
    let o = t.zoom || {};
    return o.style === "snappy" ? "whoosh-fast-soft" : o.out === false ? "whoosh-slow-soft" : "move-zoom-in";
  }
  if (t.group) return "whoosh-medium-soft";
  if (t.icon) {
    let o = t.icon;
    return o.kind === "callout" ? "pop-medium-in" : o.kind === "mark" ? o.shape === "highlight" ? "writing-highlighter" : "writing-marker-draw" : { check: "notification-success-soft", cross: "notification-failure-minor", warn: "notification-attention-soft", bell: "tone-ding-mid", star: "shimmer-short-sparkle", sparkle: "shimmer-short-sparkle", trophy: "shimmer-medium-bright", money: "money-register", fire: "whoosh-fast-hard", bolt: "impact-heavy-firm", clock: "time-timer", heart: "pop-medium-bubble" }[o.name] || "pop-small-in";
  }
  if (t.kind === "text") {
    let o = t.text && t.text.anim;
    return { type: "keyboard-typing-quick-short", slam: "cinematic-slam-big", glitch: "digital-glitch-clear", pop: "pop-medium-in", bounce: "move-bounce", cascade: "whoosh-medium-soft" }[o] || "pop-small-in";
  }
  if (t.kind === "card") {
    let o = t.card && t.card.tpl, a = { headline: "cinematic-drum-big", kinetic: "impact-deep-firm", lower3: "whoosh-medium-soft", ring: "data-countup-medium", bars: "data-chart-reveal", timeline: "whoosh-slow-soft", post: "appear-flip-quick", chat: "notification-message-in-soft", search: "keyboard-typing-quick-medium", film: "cinematic-thunder-big" }[o];
    return a || (o === "define" ? "tone-ding-low" : o === "chapter" ? "cinematic-drum-big" : o === "metric" ? "data-countup-short" : "whoosh-medium-soft");
  }
  return t.kind === "image" || t.kind === "video" ? t.react ? null : "whoosh-medium-soft" : "pop-small-in";
}
var Ot = (e) => Math.max(0, Math.min(1, e)), Je = (e) => 1 - Math.pow(1 - Ot(e), 3), pn = (e) => Math.pow(Ot(e), 3), yi = (e) => (e = Ot(e), e < 0.5 ? 4 * e * e * e : 1 - Math.pow(-2 * e + 2, 3) / 2), of = (e) => {
  e = Ot(e);
  let t = 1.7;
  return 1 + (t + 1) * Math.pow(e - 1, 3) + t * Math.pow(e - 1, 2);
}, af = (e) => (e = Ot(e), 1 - Math.exp(-6.5 * e) * Math.cos(e * 8.2)), bi = [["none", "None"], ["zoom", "Zoom through"], ["punch", "Punch in"], ["whipL", "Whip left"], ["whipR", "Whip right"], ["whipUp", "Whip up"], ["spin", "Spin"], ["flash", "Flash"], ["leak", "Light leak"], ["blur", "Blur"], ["dip", "Dip to black"], ["shake", "Shake"], ["glitch", "Glitch"]], nf = { zoom: '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="7.5" stroke-dasharray="2 2.4"/>', punch: '<rect x="5" y="5" width="14" height="14" rx="2"/><path d="M9 9l6 6M15 9v6H9"/>', whipL: '<path d="M19 12H5M9 8l-4 4 4 4M19 8h-4M19 16h-4"/>', whipR: '<path d="M5 12h14M15 8l4 4-4 4M5 8h4M5 16h4"/>', whipUp: '<path d="M12 19V5M8 9l4-4 4 4M8 19v-4M16 19v-4"/>', spin: '<path d="M19 12a7 7 0 11-2-5M19 4v4h-4"/>', flash: '<path d="M13 3L5 13.5h6L10 21l8-10.5h-6z"/>', leak: '<circle cx="9" cy="9" r="4"/><path d="M14 14l5 5M16 9h4M9 16v4"/>', blur: '<circle cx="12" cy="12" r="7" stroke-dasharray="1.5 2"/><circle cx="12" cy="12" r="3"/>', dip: '<rect x="4" y="5" width="16" height="14" rx="2" fill="currentColor" opacity=".5"/>', shake: '<path d="M4 12l3-4 3 8 3-8 3 8 3-4"/>', glitch: '<path d="M4 7h10M8 12h12M4 17h9"/>', none: '<circle cx="12" cy="12" r="8"/><path d="M6.5 17.5l11-11"/>' };
function nl(e, t, o) {
  let a = { s: 1, x: 0, y: 0, r: 0, blur: 0, wash: 0, washCol: "#ffffff", rgb: 0 }, s = t === "out", i = s ? pn(o) : 1 - Je(o);
  switch (e) {
    case "zoom":
      a.s = s ? 1 + 0.7 * pn(o) : 1 + 0.7 * (1 - Je(o)), a.blur = 0.03 * i;
      break;
    case "punch":
      s || (a.s = 1 + 0.22 * (1 - of(o)) * -1 + 0.22 * (1 - Je(o)) * 1.6, a.s = 1 + 0.25 * (1 - Je(o)), a.blur = 6e-3 * (1 - Je(o * 1.5)));
      break;
    case "whipL":
      a.x = s ? -0.9 * pn(o) : 0.9 * (1 - Je(o)), a.s = 1 + 0.12 * i, a.blur = 0.045 * i, a.dir = "x";
      break;
    case "whipR":
      a.x = s ? 0.9 * pn(o) : -0.9 * (1 - Je(o)), a.s = 1 + 0.12 * i, a.blur = 0.045 * i, a.dir = "x";
      break;
    case "whipUp":
      a.y = s ? -0.9 * pn(o) : 0.9 * (1 - Je(o)), a.s = 1 + 0.12 * i, a.blur = 0.045 * i, a.dir = "y";
      break;
    case "spin":
      a.r = s ? 35 * pn(o) : -35 * (1 - Je(o)), a.s = 1 + 0.45 * i, a.blur = 0.025 * i;
      break;
    case "flash":
      a.wash = s ? Math.pow(Ot(o), 2) : Math.pow(1 - Ot(o), 1.6), a.s = 1 + 0.06 * i;
      break;
    case "leak":
      a.wash = 0.85 * (s ? Math.pow(Ot(o), 1.5) : Math.pow(1 - Ot(o), 1.3)), a.washCol = "leak", a.s = 1 + 0.05 * i;
      break;
    case "blur":
      a.blur = 0.035 * i, a.s = 1 + 0.08 * i;
      break;
    case "dip":
      a.wash = s ? yi(o) : 1 - yi(o), a.washCol = "#000000";
      break;
    case "shake":
      if (!s) {
        let r = (1 - Je(o)) * 0.035;
        a.x = r * Math.sin(o * 47), a.y = r * Math.cos(o * 39), a.r = r * 40 * Math.sin(o * 31), a.s = 1 + 0.08 * (1 - Je(o));
      }
      break;
    case "glitch": {
      let r = i, l = Math.floor(o * 9);
      a.x = r * 0.05 * (l * 7919 % 13 / 6.5 - 1), a.rgb = r, a.s = 1 + 0.05 * r, l % 3 === 0 && (a.wash = 0.12 * r);
      break;
    }
  }
  return a;
}
var sf = (e) => ({ pre: e * 0.42, post: e * 0.58 }), sl = [["none", "None"], ["rise", "Rise"], ["pop", "Pop"], ["type", "Typewriter"], ["cascade", "Cascade"], ["blur", "Blur in"], ["track", "Spread"], ["swing", "Swing"], ["slam", "Slam"], ["wave", "Wave"], ["glitch", "Glitch"], ["bounce", "Bounce"]], il = { rise: { unit: "word", gap: 70, dur: 560, clip: true }, pop: { unit: "word", gap: 85, dur: 520 }, type: { unit: "char", gap: 38, dur: 1 }, cascade: { unit: "char", gap: 26, dur: 460 }, blur: { unit: "word", gap: 90, dur: 620 }, track: { unit: "char", gap: 0, dur: 900 }, swing: { unit: "word", gap: 90, dur: 640 }, slam: { unit: "word", gap: 130, dur: 420 }, wave: { unit: "char", gap: 22, dur: 380 }, glitch: { unit: "char", gap: 14, dur: 520 }, bounce: { unit: "char", gap: 32, dur: 620 } };
function vi(e, t) {
  let o = il[e];
  return o ? o.gap * Math.max(0, t - 1) + o.dur : 0;
}
var rf = (e) => (il[e] || {}).unit || "word";
function lf(e, t, o, a, s) {
  let i = il[e];
  if (!i) return { a: 1, dx: 0, dy: 0, s: 1, r: 0, blur: 0 };
  let r = Ot((a - t * i.gap) / i.dur), l = { a: 1, dx: 0, dy: 0, s: 1, r: 0, blur: 0, clip: i.clip, rgb: 0 };
  switch (e) {
    case "rise":
      l.dy = (1 - Je(r)) * 1.05, l.a = Ot(r * 3);
      break;
    case "pop":
      l.s = af(r), l.a = Ot(r * 4);
      break;
    case "type":
      l.a = a >= t * i.gap ? 1 : 0;
      break;
    case "cascade":
      l.dy = -(1 - Je(r)) * 0.7, l.r = -(1 - Je(r)) * 14, l.a = Je(r);
      break;
    case "blur":
      l.blur = (1 - Je(r)) * 0.28, l.s = 1.12 - 0.12 * Je(r), l.a = Je(r);
      break;
    case "track":
      l.dx = (t - (o - 1) / 2) / Math.max(1, o - 1) * 1.6 * (1 - yi(r)), l.a = Je(r * 1.4), l.blur = (1 - Je(r)) * 0.06;
      break;
    case "swing":
      l.r = -(1 - of(r)) * 40, l.dy = (1 - Je(r)) * 0.25, l.a = Je(r * 1.6), l.pivot = "bl";
      break;
    case "slam":
      l.s = 1 + 1.4 * (1 - Je(r)), l.a = Ot(r * 3), l.r = (1 - Je(r)) * (t % 2 ? 6 : -6);
      break;
    case "wave":
      l.dy = Math.sin(a / 230 + t * 0.55) * 0.1 * Ot((a - t * i.gap) / 300) - (1 - Je(r)) * 0.4, l.a = Je(r);
      break;
    case "glitch": {
      let c = Math.floor(a / 55), d = 1 - Je(r);
      l.dx = d * 0.25 * ((c * 31 + t * 17) % 11 / 5.5 - 1), l.dy = d * 0.08 * ((c * 13 + t * 7) % 9 / 4.5 - 1), l.a = r > 0 ? d > 0.1 && (c + t) % 4 === 0 ? 0.35 : 1 : 0, l.rgb = d;
      break;
    }
    case "bounce": {
      let c = 1 - Math.abs(Math.cos(r * Math.PI * 2.5)) * Math.pow(1 - r, 2);
      l.dy = -(1 - c) * 0.8 * (r < 1 ? 1 : 0), l.a = Ot(r * 5);
      break;
    }
  }
  return l;
}
var hn = [["circle", "Circle"], ["underline", "Underline"], ["box", "Box"], ["highlight", "Highlighter"], ["strike", "Cross out"], ["cross", "X"], ["burst", "Emphasis"], ["arrow", "Arrow"], ["scribble", "Scribble"]], rl = { circle: '<ellipse cx="12" cy="12" rx="9" ry="6" transform="rotate(-8 12 12)"/><path d="M19.5 9.4c1 1.6.4 3-.6 4"/>', underline: '<path d="M6 9h12M4 17c5-2.6 11-2.8 16-1"/>', box: '<path d="M4.5 6.2L19.6 5.6 19 18.3 4.8 18.6z"/>', highlight: '<rect x="3" y="9" width="18" height="7" rx="1.5" fill="currentColor" opacity=".45" stroke="none"/><path d="M6 12.5h12"/>', strike: '<path d="M6 12h12M3.5 13.2c6-1.6 11-2 17-1.4"/>', cross: '<path d="M6 6l12 12M18 6L6 18"/>', burst: '<path d="M12 3v4M5.5 5.5l2.8 2.8M18.5 5.5l-2.8 2.8M3 12h4M17 12h4"/>', arrow: '<path d="M4 18c4-1 9-5 12-11M11.5 6.5L16 7l.4 4.6"/>', scribble: '<path d="M4 15c3-6 4 3 7-3s4 4 6-2 3 2 3 2"/>' }, tf = (e) => {
  let t = Math.sin(e * 127.1 + 311.7) * 43758.5453;
  return t - Math.floor(t);
};
function Up(e, t, o) {
  let a = e.seed || 1, s = [], i = (r) => s.push(r);
  if (e.shape === "circle") {
    let r = t / 2, l = o / 2, c = t / 2, d = o / 2, f = -2.35 + tf(a) * 0.4, u = 1.12, h = 90, p = [];
    for (let m = 0; m <= h; m++) {
      let y = m / h, v = f + y * Math.PI * 2 * u, w = 1 + 0.035 * Math.sin(v * 3 + a) - 0.05 * y;
      p.push({ x: c + Math.cos(v) * r * w, y: d + Math.sin(v) * l * w * (1 + 0.02 * y) });
    }
    i(p);
  } else if (e.shape === "underline") {
    let r = [];
    for (let l = 0; l <= 40; l++) {
      let c = l / 40;
      r.push({ x: c * t, y: o * 0.62 + Math.sin(c * Math.PI) * -o * 0.12 + (c > 0.9 ? -(c - 0.9) * o * 2.2 : 0) });
    }
    i(r);
  } else if (e.shape === "box") {
    let r = (d) => (tf(a + d) - 0.5) * Math.min(t, o) * 0.06, l = [[r(1), r(2)], [t + r(3), r(4)], [t + r(5), o + r(6)], [r(7), o + r(8)], [r(9) + t * 0.06, r(10) - o * 0.02]], c = [];
    for (let d = 0; d < 4; d++) {
      let [f, u] = l[d], [h, p] = l[d + 1];
      for (let m = 0; m <= 14; m++) {
        let y = m / 14;
        c.push({ x: f + (h - f) * y, y: u + (p - u) * y });
      }
    }
    i(c);
  } else if (e.shape === "strike") {
    let r = [];
    for (let l = 0; l <= 30; l++) {
      let c = l / 30;
      r.push({ x: -t * 0.03 + c * t * 1.06, y: o * 0.55 - c * o * 0.1 + Math.sin(c * 7 + a) * o * 0.02 });
    }
    i(r);
  } else if (e.shape === "cross") i([{ x: 0, y: 0 }, { x: t, y: o }]), i([{ x: t, y: 0 }, { x: 0, y: o }]);
  else if (e.shape === "burst") {
    let r = t / 2, l = o * 0.9, c = Math.min(t, o * 1.6) * 0.42;
    for (let d of [-150, -120, -90, -60, -30]) {
      let f = d * Math.PI / 180;
      i([{ x: r + Math.cos(f) * c * 0.62, y: l + Math.sin(f) * c * 0.62 }, { x: r + Math.cos(f) * c, y: l + Math.sin(f) * c }]);
    }
  } else if (e.shape === "arrow") {
    let r = [];
    for (let l = 0; l <= 30; l++) {
      let c = l / 30;
      r.push({ x: c * t * 0.92, y: o - Math.pow(c, 1.6) * o * 0.85 });
    }
    i(r);
  } else if (e.shape === "scribble") {
    let r = [];
    for (let l = 0; l <= 80; l++) {
      let c = l / 80;
      r.push({ x: c * t, y: o / 2 + Math.sin(c * Math.PI * 9) * o * 0.38 * (0.7 + 0.3 * Math.sin(c * 5 + a)) });
    }
    i(r);
  }
  return s;
}
function cf(e, t, o, a, s) {
  let i = e.getContext("2d"), r = t.ar || (t.shape === "underline" || t.shape === "strike" ? 5 : t.shape === "burst" ? 1.6 : 1.7), l = o * 3 * (t.shape === "burst" ? 0.6 : 1), c = l / r, d = o * 0.075 * (t.th || 1), f = d * 3 + o * 0.2, u = Math.ceil(l + f * 2), h = Math.ceil(c + f * 2);
  e.width !== u && (e.width = u), e.height !== h && (e.height = h), i.clearRect(0, 0, u, h);
  let p = s ? Ot((a - (s - 260)) / 260) : 0, m = t.color || (t.shape === "highlight" ? "#ffe14d" : "#ff3b30");
  if (i.save(), i.translate(f, f), i.globalAlpha = 1 - Je(p), t.shape === "highlight") {
    let x = Je((a - 40) / 520), C = c * 0.62, T = (c - C) / 2;
    return i.globalAlpha *= 0.55, i.fillStyle = m, i.beginPath(), i.moveTo(0, T + C * 0.08), i.lineTo(l * x, T), i.lineTo(l * x - C * 0.12, T + C), i.lineTo(C * 0.06, T + C * 0.95), i.closePath(), i.fill(), i.restore(), { w: u, h };
  }
  let y = Up(t, l, c), v = t.shape === "circle" ? 620 : 420, w = t.shape === "burst" ? 70 : t.shape === "cross" ? 260 : 0;
  return i.strokeStyle = m, i.lineWidth = d, i.lineCap = "round", i.lineJoin = "round", i.shadowColor = "rgba(0,0,0,.35)", i.shadowBlur = d * 1.4, i.shadowOffsetY = d * 0.3, y.forEach((x, C) => {
    let T = yi(Ot((a - 60 - C * w) / v));
    if (T <= 0) return;
    let k = 0, $ = [];
    for (let A = 1; A < x.length; A++) {
      let q = Math.hypot(x[A].x - x[A - 1].x, x[A].y - x[A - 1].y);
      $.push(q), k += q;
    }
    let M = k * T, E = 0;
    i.beginPath(), i.moveTo(x[0].x, x[0].y);
    let O = x[0], z = x[0];
    for (let A = 1; A < x.length; A++) {
      let q = $[A - 1];
      if (E + q >= M) {
        let Y = (M - E) / q;
        z = x[A - 1], O = { x: x[A - 1].x + (x[A].x - x[A - 1].x) * Y, y: x[A - 1].y + (x[A].y - x[A - 1].y) * Y }, i.lineTo(O.x, O.y);
        break;
      }
      E += q, z = x[A - 1], O = x[A], i.lineTo(O.x, O.y);
    }
    if (i.stroke(), t.shape === "arrow" && T > 0.96) {
      let A = O.x - z.x, q = O.y - z.y, Y = Math.hypot(A, q) || 1, R = A / Y, ne = q / Y, Q = o * 0.34 * af((a - 60 - v) / 380);
      i.beginPath(), i.moveTo(O.x - R * Q - ne * Q * 0.7, O.y - ne * Q + R * Q * 0.7), i.lineTo(O.x, O.y), i.lineTo(O.x - R * Q + ne * Q * 0.7, O.y - ne * Q - R * Q * 0.7), i.stroke();
    }
  }), i.restore(), { w: u, h };
}
var as = { check: "M6.2 12.6l3.9 3.9 7.7-8.6", cross: "M7.5 7.5l9 9M16.5 7.5l-9 9", warn: "M12 8.6v4.6M12 16.6v.1", info: "M12 11v5.6M12 7.6v.1", question: "M9.4 9.4a2.7 2.7 0 115.2 1c0 1.8-2.6 2.2-2.6 3.8M12 16.8v.1", heart: "M12 18.6s-6.4-3.8-6.4-8.4A3.5 3.5 0 0112 8.1a3.5 3.5 0 016.4 2.1c0 4.6-6.4 8.4-6.4 8.4z", star: "M12 5.6l1.95 4 4.4.64-3.18 3.1.75 4.37L12 15.65l-3.92 2.06.75-4.37-3.18-3.1 4.4-.64z", like: "M9.2 17.6H7a1 1 0 01-1-1v-5.2a1 1 0 011-1h2.2M9.2 17.6v-7.2l2.9-4.6c1.2 0 1.9.9 1.6 2l-.6 2.4h3.5a1.4 1.4 0 011.4 1.7l-1 4.6a1.5 1.5 0 01-1.5 1.1z", dislike: "M14.8 6.4H17a1 1 0 011 1v5.2a1 1 0 01-1 1h-2.2M14.8 6.4v7.2l-2.9 4.6c-1.2 0-1.9-.9-1.6-2l.6-2.4H7.4A1.4 1.4 0 016 12.1l1-4.6a1.5 1.5 0 011.5-1.1z", fire: "M12 18.8c-2.9 0-4.8-1.9-4.8-4.5 0-2.4 1.6-3.7 2.6-5.3.4 1.3 1.2 2 2 2.3-.3-2.3.5-4.4 2.4-6 0 2.6 2.6 4 2.6 7.6 0 3.2-1.9 5.9-4.8 5.9z", bulb: "M10 17.6h4M10.6 19.6h2.8M12 5.4a4.6 4.6 0 00-2.8 8.3c.5.4.8 1 .8 1.7h4c0-.7.3-1.3.8-1.7A4.6 4.6 0 0012 5.4z", bolt: "M13 5.2l-5.4 7.4h4.2l-.8 6.2 5.4-7.4h-4.2z", arrow: "M6 12h11.4M13 7.6l4.4 4.4-4.4 4.4", down: "M12 6v11.4M7.6 13l4.4 4.4 4.4-4.4", up: "M6.4 15.6l4.2-4.2 2.8 2.8 4.4-4.6M14.4 9.6h3.4V13", lock: "M8 11.2h8a1 1 0 011 1v5a1 1 0 01-1 1H8a1 1 0 01-1-1v-5a1 1 0 011-1zM9.4 11.2V9.2a2.6 2.6 0 015.2 0v2", bell: "M8 15.6V11a4 4 0 018 0v4.6l1.2 1.4H6.8zM10.6 18.8a1.6 1.6 0 002.8 0", clock: "M12 18.4a6.4 6.4 0 100-12.8 6.4 6.4 0 000 12.8zM12 8.8V12l2.2 1.6", money: "M12 5.8v12.4M14.8 8.6c-.5-.8-1.5-1.3-2.8-1.3-1.6 0-2.7.8-2.7 2 0 2.7 5.6 1.4 5.6 4.2 0 1.2-1.1 2-2.9 2-1.4 0-2.5-.5-3-1.4", target: "M12 18.4a6.4 6.4 0 100-12.8 6.4 6.4 0 000 12.8zM12 15.2a3.2 3.2 0 100-6.4 3.2 3.2 0 000 6.4zM12 12.2v-.4", rocket: "M13.6 6.6c2.6-.8 4-.8 4-.8s0 1.4-.8 4l-4.4 4.4-3.2-3.2zM9.2 11l-2.6.4-1 1.8 2.8.7M13 14.8l-.4 2.6-1.8 1-.7-2.8", eye: "M4.8 12s2.6-4.6 7.2-4.6 7.2 4.6 7.2 4.6-2.6 4.6-7.2 4.6S4.8 12 4.8 12zM12 13.9a1.9 1.9 0 100-3.8 1.9 1.9 0 000 3.8z", trophy: "M8.4 5.8h7.2v3.6a3.6 3.6 0 01-7.2 0zM8.4 7.2H6.2a2 2 0 002.2 2.6M15.6 7.2h2.2a2 2 0 01-2.2 2.6M12 13v2.6M9.4 18.4h5.2l-.6-2.8h-4z", play: "M9.6 7.4v9.2l7.2-4.6z", pin: "M12 18.6s-4.6-4.4-4.6-8a4.6 4.6 0 019.2 0c0 3.6-4.6 8-4.6 8zM12 12.2a1.6 1.6 0 100-3.2 1.6 1.6 0 000 3.2z", plus: "M12 6.6v10.8M6.6 12h10.8", minus: "M6.6 12h10.8", sparkle: "M12 5.4c.5 3.4 1.6 4.6 5 5.1-3.4.5-4.5 1.7-5 5.1-.5-3.4-1.6-4.6-5-5.1 3.4-.5 4.5-1.7 5-5.1zM17.4 15.4c.2 1.4.7 1.9 2 2.1-1.3.2-1.8.7-2 2.1-.2-1.4-.7-1.9-2-2.1 1.3-.2 1.8-.7 2-2.1z", mic: "M12 14.2a2.6 2.6 0 002.6-2.6V8.2a2.6 2.6 0 00-5.2 0v3.4a2.6 2.6 0 002.6 2.6zM7.4 11.4a4.6 4.6 0 009.2 0M12 16v2.6", chat: "M6 8a1.6 1.6 0 011.6-1.6h8.8A1.6 1.6 0 0118 8v6.2a1.6 1.6 0 01-1.6 1.6H10l-4 2.8z", calendar: "M7 7.4h10a1 1 0 011 1v9a1 1 0 01-1 1H7a1 1 0 01-1-1v-9a1 1 0 011-1zM6 10.6h12M9.4 5.6v3M14.6 5.6v3", user: "M12 11.8a3 3 0 100-6 3 3 0 000 6zM6.8 18.4c.8-2.6 2.8-4 5.2-4s4.4 1.4 5.2 4", stop: "M8 8h8v8H8z", enter: "M17.5 6.5v5a2.5 2.5 0 01-2.5 2.5H7M10.5 10.5L7 14l3.5 3.5", speech: "M5.5 7.5a2 2 0 012-2h9a2 2 0 012 2v6a2 2 0 01-2 2H11l-4 3v-3a2 2 0 01-1.5-2zM9 10.6v.1M12 10.6v.1M15 10.6v.1", ear: "M8.5 9.5a4 4 0 118 0c0 2.4-2.2 3-2.6 5-.3 1.7-1.3 3-3 3a2.4 2.4 0 01-2.4-2.4M11 9.6a1.6 1.6 0 013.2 0", megaphone: "M5.5 10.2v3.6h2.6l7.4 4V6.2l-7.4 4zM8.1 13.8l1 4.2M17.8 9.6a3 3 0 010 4.8", volume: "M5.5 10v4h3l4 3.4V6.6l-4 3.4zM15.4 9.4a3.6 3.6 0 010 5.2M17.6 7.4a6.4 6.4 0 010 9.2", quote: "M10 8.4c-2.3.7-3.6 2.4-3.6 4.8v2.6h3.4v-3.3H8M17.6 8.4c-2.3.7-3.6 2.4-3.6 4.8v2.6h3.4v-3.3h-1.8", smile: "M12 19a7 7 0 100-14 7 7 0 000 14zM9 13.4a3.6 3.6 0 006 0M9.6 10v.1M14.4 10v.1", laugh: "M12 19a7 7 0 100-14 7 7 0 000 14zM8.6 12.6h6.8a3.4 3.4 0 01-6.8 0zM9.2 9.6l1.1.7M14.8 9.6l-1.1.7", wow: "M12 19a7 7 0 100-14 7 7 0 000 14zM12 16.4a1.6 1.6 0 100-3.2 1.6 1.6 0 000 3.2zM9.6 9.8v.1M14.4 9.8v.1", sad: "M12 19a7 7 0 100-14 7 7 0 000 14zM9 15.4a3.6 3.6 0 016 0M9.6 10v.1M14.4 10v.1", hand: "M8.6 12.4V7.6a1.2 1.2 0 012.4 0v4M11 11.4V6.2a1.2 1.2 0 012.4 0v5.2M13.4 11.6V7.4a1.2 1.2 0 012.4 0v6c0 3.2-2 5.4-5 5.4-2 0-3.2-1-4.2-2.6l-1.8-3a1.2 1.2 0 012-1.2l1.2 1.4", crown: "M5.5 16.5l-1-8.5 4.4 3.4L12 6.2l3.1 5.2 4.4-3.4-1 8.5zM6.5 19h11", diamond: "M8 5.5h8l3 4-7 9-7-9zM5 9.5h14M10 5.5l-1 4 3 9 3-9-1-4", shield: "M12 4.5l6.5 2.4v4.8c0 4-2.8 6.8-6.5 8-3.7-1.2-6.5-4-6.5-8V6.9zM9.2 12l2 2 3.6-3.8", flag: "M6.5 19.5v-14M6.5 6h9.5l-2 3.2 2 3.3H6.5", search: "M10.8 16.6a5.8 5.8 0 100-11.6 5.8 5.8 0 000 11.6zM15 15l4.5 4.5", link: "M10.2 13.8a3.2 3.2 0 004.6 0l2.6-2.6a3.2 3.2 0 00-4.6-4.6l-1 1M13.8 10.2a3.2 3.2 0 00-4.6 0l-2.6 2.6a3.2 3.2 0 004.6 4.6l1-1", home: "M5 11.2l7-6 7 6M7 9.6v9h10v-9M10.4 18.6v-4.4h3.2v4.4", camera: "M5.5 8.6a1.4 1.4 0 011.4-1.4h1.8l1.3-1.8h4l1.3 1.8h1.8a1.4 1.4 0 011.4 1.4v8.2a1.4 1.4 0 01-1.4 1.4H6.9a1.4 1.4 0 01-1.4-1.4zM12 15.4a3 3 0 100-6 3 3 0 000 6z", music: "M9.5 17.2V6.6l9-1.8v10.4M9.5 17.2a2.2 2.2 0 11-4.4 0 2.2 2.2 0 014.4 0zM18.5 15.2a2.2 2.2 0 11-4.4 0 2.2 2.2 0 014.4 0z", mail: "M5.5 7.5h13a1 1 0 011 1v8a1 1 0 01-1 1h-13a1 1 0 01-1-1v-8a1 1 0 011-1zM4.8 8.2L12 13l7.2-4.8", hourglass: "M7.5 4.8h9M7.5 19.2h9M8.4 4.8c0 4 7.2 4.4 7.2 7.2s-7.2 3.2-7.2 7.2M15.6 4.8c0 4-7.2 4.4-7.2 7.2s7.2 3.2 7.2 7.2", sun: "M12 15.5a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM12 4v1.6M12 18.4V20M4 12h1.6M18.4 12H20M6.3 6.3l1.1 1.1M16.6 16.6l1.1 1.1M6.3 17.7l1.1-1.1M16.6 7.4l1.1-1.1", moon: "M17.8 14.2A6.4 6.4 0 019.8 6.2a6.4 6.4 0 108 8z", coffee: "M6 9.4h9.6v4.4a4 4 0 01-4 4H10a4 4 0 01-4-4zM15.6 10.4h1.2a2 2 0 010 4h-1.2M9 4.8v2M12.4 4.8v2", gift: "M5.5 10h13v3h-13zM6.5 13h11v6h-11zM12 10v9M12 10c-1.6 0-3.6-.6-3.6-2.2 0-1.2 1-1.8 1.8-1.6 1 .3 1.8 2.3 1.8 3.8zM12 10c1.6 0 3.6-.6 3.6-2.2 0-1.2-1-1.8-1.8-1.6-1 .3-1.8 2.3-1.8 3.8z" }, pf = { check: ["#4ade80", "#16a34a"], cross: ["#fb7185", "#e11d48"], warn: ["#fcd34d", "#f59e0b"], info: ["#7dd3fc", "#2563eb"], question: ["#c4b5fd", "#7c3aed"], heart: ["#fda4af", "#e11d48"], star: ["#fde68a", "#f59e0b"], like: ["#7dd3fc", "#2563eb"], dislike: ["#fda4af", "#e11d48"], fire: ["#fdba74", "#ea580c"], bulb: ["#fde68a", "#eab308"], bolt: ["#fde68a", "#f59e0b"], arrow: ["#e5e7eb", "#111827"], down: ["#e5e7eb", "#111827"], up: ["#86efac", "#16a34a"], lock: ["#cbd5e1", "#334155"], bell: ["#fdba74", "#ea580c"], clock: ["#a5b4fc", "#4f46e5"], money: ["#86efac", "#15803d"], target: ["#fca5a5", "#dc2626"], rocket: ["#c4b5fd", "#7c3aed"], eye: ["#a5f3fc", "#0891b2"], trophy: ["#fde68a", "#d97706"], play: ["#fca5a5", "#dc2626"], pin: ["#fca5a5", "#dc2626"], plus: ["#86efac", "#16a34a"], minus: ["#fda4af", "#e11d48"], sparkle: ["#fde68a", "#f59e0b"], mic: ["#e5e7eb", "#111827"], chat: ["#a5b4fc", "#4f46e5"], calendar: ["#fdba74", "#ea580c"], user: ["#cbd5e1", "#334155"], stop: ["#fca5a5", "#dc2626"], enter: ["#e5e7eb", "#111827"], speech: ["#a5b4fc", "#4f46e5"], ear: ["#fdba74", "#ea580c"], megaphone: ["#fca5a5", "#dc2626"], volume: ["#a5b4fc", "#4f46e5"], quote: ["#e5e7eb", "#111827"], smile: ["#fde68a", "#eab308"], laugh: ["#fde68a", "#eab308"], wow: ["#fde68a", "#f59e0b"], sad: ["#93c5fd", "#2563eb"], hand: ["#fde68a", "#f59e0b"], crown: ["#fde68a", "#d97706"], diamond: ["#a5f3fc", "#0891b2"], shield: ["#86efac", "#16a34a"], flag: ["#fca5a5", "#dc2626"], search: ["#cbd5e1", "#334155"], link: ["#a5b4fc", "#4f46e5"], home: ["#fdba74", "#ea580c"], camera: ["#cbd5e1", "#334155"], music: ["#f0abfc", "#c026d3"], mail: ["#93c5fd", "#2563eb"], hourglass: ["#fde68a", "#d97706"], sun: ["#fde68a", "#f59e0b"], moon: ["#c4b5fd", "#6d28d9"], coffee: ["#d6b48a", "#7c4a1e"], gift: ["#f9a8d4", "#db2777"] }, hf = /* @__PURE__ */ new Set(["heart", "star", "play", "bolt", "fire"]), dl = Object.keys(as), mf = [["badge", "Badge"], ["glass", "Glass"], ["sticker", "Sticker"], ["line", "Line"]], ba = (e) => Math.max(0, Math.min(1, e)), Gt = (e) => 1 - Math.pow(1 - ba(e), 3), cl = (e) => (e = ba(e), 1 - Math.exp(-7 * e) * Math.cos(e * 8.4)), df = {}, ll = {}, ff = (e) => df[e] || (df[e] = new Path2D(as[e] || as.check));
function Kp(e) {
  if (ll[e]) return ll[e];
  let t = 40;
  try {
    let o = document.createElementNS("http://www.w3.org/2000/svg", "path");
    o.setAttribute("d", as[e] || ""), t = o.getTotalLength() || 40;
  } catch {
  }
  return ll[e] = t;
}
var Vp = (e, t) => {
  let o = e.replace("#", "");
  return "#" + [0, 2, 4].map((s) => parseInt(o.slice(s, s + 2), 16)).map((s) => Math.round(t > 0 ? s + (255 - s) * t : s * (1 + t)).toString(16).padStart(2, "0")).join("");
}, uf = (e, t) => {
  let o = e.replace("#", "");
  return `rgba(${parseInt(o.slice(0, 2), 16)},${parseInt(o.slice(2, 4), 16)},${parseInt(o.slice(4, 6), 16)},${t})`;
};
function wi(e) {
  let t = pf[e.name] || ["#e5e7eb", "#111827"];
  return e.color ? [Vp(e.color, 0.35), e.color] : t;
}
function xi(e, t, o, a, s) {
  let i = t.speed || 1;
  if (a *= i, s && (s *= i), t.kind === "callout") return Jp(e, t, o, a, s);
  if (t.kind === "mark") return cf(e, t, o, a, s);
  if (t.kind === "dots") return _d(e, t, o * 0.8, a, s);
  let r = e.getContext("2d"), l = o, c = Math.ceil(l * 0.5), d = t.font || "Inter", f = 0, u = 0, h = l * 0.44;
  t.label && (r.font = Ye(d, false, h), f = Math.ceil(r.measureText(t.label).width + h * 1.5), u = Math.ceil(h * 2));
  let p = t.label ? l * 0.22 : 0, m = Math.ceil(c * 2 + l + p + f), y = Math.ceil(c * 2 + l);
  e.width !== m && (e.width = m), e.height !== y && (e.height = y), r.clearRect(0, 0, m, y);
  let v = c + l / 2, w = y / 2, x = l / 2, C = t.style || "badge", [T, k] = wi(t), $ = s ? ba((a - (s - 260)) / 260) : 0, M = cl(a / 520), E = Gt(a / 160), O = 1 + 0.018 * Math.sin(a / 520) * ba((a - 600) / 400), z = Math.max(1e-3, M * O * (1 - 0.35 * Gt($))), A = E * (1 - Gt($));
  r.save(), r.globalAlpha = A;
  let q = ba((a - 90) / 520);
  if (q > 0 && q < 1 && t.burst !== false && (r.save(), r.globalAlpha = A * (1 - q) * 0.7, r.strokeStyle = C === "line" ? k : T, r.lineWidth = l * 0.05 * (1 - q) + 1, r.beginPath(), r.arc(v, w, x * (1 + 0.7 * Gt(q)), 0, Math.PI * 2), r.stroke(), r.restore()), t.burst !== false) {
    let Q = ba((a - 160) / 560);
    if (Q > 0 && Q < 1) for (let fe = 0; fe < 8; fe++) {
      let ve = fe / 8 * Math.PI * 2 + 0.35, de = x * (1.15 + 0.6 * Gt(Q)), Ae = l * 0.03 * (1 - Q);
      r.save(), r.globalAlpha = A * (1 - Q), r.fillStyle = fe % 2 ? T : k, r.beginPath(), r.arc(v + Math.cos(ve) * de, w + Math.sin(ve) * de, Math.max(0.5, Ae), 0, Math.PI * 2), r.fill(), r.restore();
    }
  }
  if (r.save(), r.translate(v, w), r.scale(z, z), C === "sticker" && r.rotate(-0.06), C === "badge") {
    r.shadowColor = uf(k, 0.45), r.shadowBlur = l * 0.22, r.shadowOffsetY = l * 0.07;
    let Q = r.createLinearGradient(0, -x, 0, x);
    Q.addColorStop(0, T), Q.addColorStop(1, k), r.fillStyle = Q, r.beginPath(), r.arc(0, 0, x, 0, Math.PI * 2), r.fill(), r.shadowColor = "transparent";
    let fe = r.createLinearGradient(0, -x, 0, x * 0.1);
    fe.addColorStop(0, "rgba(255,255,255,.42)"), fe.addColorStop(1, "rgba(255,255,255,0)"), r.fillStyle = fe, r.beginPath(), r.ellipse(0, -x * 0.38, x * 0.78, x * 0.52, 0, 0, Math.PI * 2), r.fill(), r.strokeStyle = "rgba(255,255,255,.35)", r.lineWidth = Math.max(1, l * 0.018), r.beginPath(), r.arc(0, 0, x - l * 0.012, 0, Math.PI * 2), r.stroke();
  } else if (C === "glass") {
    r.shadowColor = "rgba(0,0,0,.28)", r.shadowBlur = l * 0.25, r.shadowOffsetY = l * 0.06, r.fillStyle = "rgba(255,255,255,.2)", r.beginPath(), r.arc(0, 0, x, 0, Math.PI * 2), r.fill(), r.shadowColor = "transparent";
    let Q = r.createLinearGradient(0, -x, 0, x);
    Q.addColorStop(0, "rgba(255,255,255,.75)"), Q.addColorStop(1, "rgba(255,255,255,.15)"), r.strokeStyle = Q, r.lineWidth = Math.max(1, l * 0.025), r.beginPath(), r.arc(0, 0, x - l * 0.012, 0, Math.PI * 2), r.stroke();
  } else if (C === "sticker") {
    r.shadowColor = "rgba(0,0,0,.35)", r.shadowBlur = l * 0.16, r.shadowOffsetY = l * 0.06, r.fillStyle = "#ffffff", r.beginPath(), r.arc(0, 0, x, 0, Math.PI * 2), r.fill(), r.shadowColor = "transparent";
    let Q = r.createLinearGradient(0, -x, 0, x);
    Q.addColorStop(0, T), Q.addColorStop(1, k), r.fillStyle = Q, r.beginPath(), r.arc(0, 0, x * 0.84, 0, Math.PI * 2), r.fill();
  }
  let Y = Gt((a - 200) / 420), R = t.name || "check", ne = (C === "line" ? l * 1.05 : C === "sticker" ? l * 0.74 : l * 0.86) / 24;
  if (Y > 0) {
    r.save(), r.scale(ne, ne), r.translate(-12, -12);
    let Q = C === "line" || C === "glass" ? k : "#ffffff", fe = Kp(R);
    r.lineCap = "round", r.lineJoin = "round", r.lineWidth = C === "line" ? 2.6 : 2.4, r.strokeStyle = Q, (C === "line" || C === "glass") && (r.shadowColor = C === "line" ? uf(k, 0.55) : "rgba(0,0,0,.25)", r.shadowBlur = l * 0.12 / ne), C === "glass" && !t.color && (r.strokeStyle = Q), r.setLineDash([fe, fe]), r.lineDashOffset = fe * (1 - Y), r.stroke(ff(R)), hf.has(R) && (r.setLineDash([]), r.globalAlpha *= Gt((a - 520) / 260), r.fillStyle = Q, r.fill(ff(R))), r.restore();
  }
  if (r.restore(), t.label) {
    let Q = Gt((a - 360) / 420), fe = c + l + p, ve = f * Q;
    if (ve > 2) {
      r.save(), r.beginPath(), r.rect(fe - 2, 0, ve + l, y), r.clip(), r.translate(-(1 - Q) * l * 0.3, 0);
      let de = w - u / 2;
      r.shadowColor = "rgba(0,0,0,.25)", r.shadowBlur = l * 0.16, r.shadowOffsetY = l * 0.04, r.fillStyle = t.labelBg || "#ffffff", r.beginPath(), r.roundRect(fe, de, f, u, u / 2), r.fill(), r.shadowColor = "transparent", r.font = Ye(d, false, h), r.textBaseline = "middle", r.textAlign = "center", r.fillStyle = t.labelFg || "#111111", r.fillText(t.label, fe + f / 2, w + h * 0.04), r.restore();
    }
  }
  return r.restore(), { w: m, h: y, ox: c };
}
function va(e, t = "badge") {
  let [o, a] = pf[e] || ["#e5e7eb", "#111827"], s = "g" + e, i = t === "line" ? "" : `<defs><linearGradient id="${s}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${o}"/><stop offset="1" stop-color="${a}"/></linearGradient></defs><circle cx="12" cy="12" r="11" fill="url(#${s})"/>`, r = t === "line" ? a : "#fff", l = hf.has(e) ? r : "none";
  return `<svg viewBox="0 0 24 24">${i}<g transform="translate(12 12) scale(${t === "line" ? 1 : 0.86}) translate(-12 -12)"><path d="${as[e]}" fill="${l}" stroke="${r}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/></g></svg>`;
}
var gf = [["bubble", "Bubble"], ["glass", "Glass"], ["marker", "Marker"], ["tag", "Colour"]], yf = [["bend", "\u21B3 Bend"], ["curve", "\u2937 Curve"], ["straight", "\u2198 Straight"]], bf = [["ul", "\u2196"], ["ur", "\u2197"], ["dl", "\u2199"], ["dr", "\u2198"]];
function Xp(e, t, o) {
  let a = [];
  for (let s of String(t || "").split(`
`)) {
    let i = "";
    for (let r of s.split(/\s+/).filter(Boolean)) {
      let l = i ? i + " " + r : r;
      i && e.measureText(l).width > o ? (a.push(i), i = r) : i = l;
    }
    a.push(i);
  }
  return a.filter((s, i, r) => s || r.length === 1);
}
function Jp(e, t, o, a, s) {
  let i = e.getContext("2d"), r = t.style || "bubble", l = r === "marker", c = l ? t.font && t.fontHand ? t.font : "Caveat" : t.font || "Inter", d = o * (l ? 0.62 : 0.42), f = o * 0.22, u = t.color || (r === "tag" ? "#e8540f" : "#ffffff");
  i.font = Ye(c, false, d);
  let h = Xp(i, t.text || "What they said", o * (l ? 5.2 : 4.6)), p = Math.max(...h.map((N) => i.measureText(N).width), 10), m = l ? 0 : d * 0.75, y = l ? 0 : d * 0.5, v = d * 1.22;
  i.font = Ye(t.font || "Inter", false, f);
  let w = t.sub ? i.measureText(t.sub.toUpperCase()).width + f * 0.12 * t.sub.length : 0, x = t.sub ? f * 1.7 : 0, C = Math.max(p, w) + m * 2, T = h.length * v + y * 2 + x - (l ? 0 : d * 0.12), k = t.dir || "dr", $ = k[1] === "r" ? 1 : -1, M = k[0] === "d" ? 1 : -1, E = t.shape || "bend", O = t.len || 1, z = o * 1 * O, A = o * 1.5 * O, q = { x: $ > 0 ? C + o * 0.22 : -o * 0.22, y: T / 2 }, Y = { x: q.x + $ * z, y: q.y + M * A }, R = [];
  if (E === "straight") for (let N = 0; N <= 24; N++) R.push({ x: q.x + (Y.x - q.x) * N / 24, y: q.y + (Y.y - q.y) * N / 24 });
  else if (E === "curve") {
    let N = { x: Y.x, y: q.y };
    for (let ae = 0; ae <= 40; ae++) {
      let te = ae / 40;
      R.push({ x: (1 - te) ** 2 * q.x + 2 * (1 - te) * te * N.x + te * te * Y.x, y: (1 - te) ** 2 * q.y + 2 * (1 - te) * te * N.y + te * te * Y.y });
    }
  } else {
    let N = Math.min(z, A) * 0.4, ae = { x: Y.x, y: q.y };
    R.push(q, { x: ae.x - $ * N, y: ae.y });
    for (let te = 1; te <= 12; te++) {
      let ce = te / 12 * Math.PI / 2;
      R.push({ x: ae.x - $ * N + $ * N * Math.sin(ce), y: ae.y + M * N * (1 - Math.cos(ce)) });
    }
    R.push(Y);
  }
  let ne = o * (l ? 0.36 : 0.3), Q = o * (l ? 0.085 : 0.07), fe = [0, C, ...R.map((N) => N.x)], ve = [0, T, ...R.map((N) => N.y)], de = o * 0.45 + ne, Ae = Math.min(...fe) - de, ke = Math.min(...ve) - de, Te = Math.ceil(Math.max(...fe) - Ae + de), Me = Math.ceil(Math.max(...ve) - ke + de);
  e.width !== Te && (e.width = Te), e.height !== Me && (e.height = Me), i.clearRect(0, 0, Te, Me), i.save(), i.translate(-Ae, -ke);
  let W = s ? ba((a - (s - 280)) / 280) : 0, B = Gt(a / 180) * (1 - Gt(W));
  i.globalAlpha = B;
  let H = cl(a / 520) * (1 - 0.1 * Gt(W)), K = C / 2, F = T / 2;
  if (i.save(), i.translate(K, F), i.scale(0.88 + 0.12 * H, 0.88 + 0.12 * H), i.translate(-K, -F), !l) {
    let N = t.boxColor || (r === "glass" ? "rgba(18,18,22,.58)" : r === "tag" ? u : "#ffffff");
    i.shadowColor = "rgba(0,0,0,.32)", i.shadowBlur = o * 0.3, i.shadowOffsetY = o * 0.08, i.fillStyle = N, i.beginPath(), i.roundRect(0, 0, C, T, Math.min(T / 2, d * 0.9)), i.fill(), i.shadowColor = "transparent", r === "glass" && (i.strokeStyle = "rgba(255,255,255,.28)", i.lineWidth = Math.max(1, o * 0.02), i.stroke());
  }
  let I = () => {
    if (!t.boxColor) return r === "bubble" ? "#111114" : "#ffffff";
    let N = t.boxColor.replace("#", "");
    return (0.2126 * parseInt(N.slice(0, 2), 16) + 0.7152 * parseInt(N.slice(2, 4), 16) + 0.0722 * parseInt(N.slice(4, 6), 16)) / 255 > 0.6 ? "#111114" : "#ffffff";
  }, V = t.textColor || (l ? u : I());
  t.sub && (i.globalAlpha = B * Gt((a - 60) / 260), i.font = Ye(t.font || "Inter", false, f), i.letterSpacing = f * 0.12 + "px", i.textBaseline = "middle", i.textAlign = "left", i.fillStyle = l ? "rgba(255,255,255,.75)" : r === "bubble" ? t.color || "#e8540f" : "rgba(255,255,255,.75)", l && (i.shadowColor = "rgba(0,0,0,.6)", i.shadowBlur = o * 0.12), i.fillText(t.sub.toUpperCase(), m, y + f * 0.6), i.letterSpacing = "0px", i.shadowColor = "transparent"), i.font = Ye(c, false, d), i.textBaseline = "middle", i.textAlign = "left";
  let X = 0;
  h.forEach((N, ae) => {
    let te = m, ce = y + x + v * ae + v / 2, j = i.measureText(" ").width;
    for (let be of N.split(" ")) {
      let ue = Gt((a - 120 - X * 65) / 220);
      X++, ue > 0.01 && (i.globalAlpha = B * ue, l && (i.shadowColor = "rgba(0,0,0,.65)", i.shadowBlur = o * 0.16, i.shadowOffsetY = o * 0.03), i.fillStyle = V, i.fillText(be, te, ce + (1 - ue) * d * 0.25), i.shadowColor = "transparent"), te += i.measureText(be).width + j;
    }
  }), i.restore(), i.globalAlpha = B;
  let Z = (t.arrowAt ?? 260) * (t.speed || 1), ee = Gt((a - Z) / 560), _ = 0, oe = [];
  for (let N = 1; N < R.length; N++) {
    let ae = Math.hypot(R[N].x - R[N - 1].x, R[N].y - R[N - 1].y);
    oe.push(ae), _ += ae;
  }
  let U = _ * ee, se = t.arrowColor || (l ? u : r === "tag" ? t.boxColor || u : r === "glass" ? "#ffffff" : t.color || "#ffffff");
  if (U > 0.5) {
    i.save(), i.strokeStyle = se, i.lineWidth = Q, i.lineCap = "round", i.lineJoin = "round", i.shadowColor = "rgba(0,0,0,.45)", i.shadowBlur = o * 0.14, i.shadowOffsetY = o * 0.03, i.beginPath(), i.moveTo(R[0].x, R[0].y);
    let N = 0, ae = R[0], te = { x: $, y: 0 };
    for (let j = 1; j < R.length; j++) {
      let be = oe[j - 1];
      if (N + be >= U) {
        let ue = (U - N) / be;
        ae = { x: R[j - 1].x + (R[j].x - R[j - 1].x) * ue, y: R[j - 1].y + (R[j].y - R[j - 1].y) * ue }, te = { x: R[j].x - R[j - 1].x, y: R[j].y - R[j - 1].y }, i.lineTo(ae.x, ae.y);
        break;
      }
      N += be, i.lineTo(R[j].x, R[j].y), ae = R[j], te = { x: R[j].x - R[j - 1].x, y: R[j].y - R[j - 1].y };
    }
    i.stroke();
    let ce = cl((a - Z - 380) / 420);
    if (ce > 0.01) {
      let j = Math.sin(a / 380) * o * 0.04 * ba((a - Z - 840) / 400), be = Math.hypot(te.x, te.y) || 1, ue = te.x / be, Se = te.y / be, we = ae.x + ue * j, re = ae.y + Se * j, $e = ne * ce;
      i.beginPath(), i.moveTo(we - ue * $e - Se * $e * 0.75, re - Se * $e + ue * $e * 0.75), i.lineTo(we, re), i.lineTo(we - ue * $e + Se * $e * 0.75, re - Se * $e - ue * $e * 0.75), i.stroke();
    }
    i.restore();
  }
  return i.restore(), { w: Te, h: Me };
}
var ns = (e) => `<rect x="6" y="2" width="12" height="20" rx="2"/>${e}`, vf = [["top", "Clip on top", ns('<rect x="6" y="2" width="12" height="10" fill="currentColor" opacity=".7"/><circle cx="12" cy="16.5" r="2"/>')], ["bottom", "You on top", ns('<rect x="6" y="12" width="12" height="10" fill="currentColor" opacity=".7"/><circle cx="12" cy="6.5" r="2"/>')], ["side", "Side by side", ns('<rect x="6" y="2" width="6" height="20" fill="currentColor" opacity=".7"/><circle cx="15" cy="11" r="1.8"/>')], ["big", "Clip big", ns('<rect x="6" y="2" width="12" height="20" rx="2" fill="currentColor" opacity=".45"/><circle cx="14.5" cy="6" r="2.4" fill="var(--p2,#222)"/><circle cx="14.5" cy="6" r="2.4"/>')], ["framed", "Framed", '<rect x="6" y="2" width="12" height="20" rx="2" fill="currentColor" opacity=".22"/><rect x="7.3" y="3.3" width="9.4" height="8.4" rx="1.4" fill="currentColor" opacity=".8"/><rect x="7.3" y="12.6" width="9.4" height="8.1" rx="1.4"/><circle cx="12" cy="16.2" r="1.6"/>'], ["small", "Clip card", ns('<rect x="8.5" y="4" width="7" height="6" rx="1.4" fill="currentColor" opacity=".7"/><circle cx="12" cy="15" r="2.2"/>')]], mn = /* @__PURE__ */ new Set(["big", "framed"]), ss = /* @__PURE__ */ new Set(["top", "bottom", "side", "framed"]), fl = { top: "top", bottom: "bottom", side: "left", big: "fill", small: "pip", framed: "ftop" }, wf = [["tl", "\u2196"], ["tr", "\u2197"], ["bl", "\u2199"], ["br", "\u2198"]];
function Qo(e, t, o, a = {}, s = 0.5) {
  if (e === "top") return { x: 0, y: o * s, w: t, h: o * (1 - s) };
  if (e === "bottom") return { x: 0, y: 0, w: t, h: o * (1 - s) };
  if (e === "side") return { x: t * s, y: 0, w: t * (1 - s), h: o };
  if (e === "framed") {
    let i = Math.min(t, o) * 0.035, r = o * s + i / 2;
    return { x: i, y: r, w: t - i * 2, h: o - i - r, rr: i * 0.9 };
  }
  if (e === "big") {
    let i = Math.min(t, o) * 0.05, r = Math.min(t, o) * (a.s || 0.36), l = a.c || "tr", c = a.x != null ? a.x * t - r / 2 : l[1] === "l" ? i : t - i - r, d = a.y != null ? a.y * o - r / 2 : l[0] === "t" ? i * 1.6 : o * 0.62 - r / 2;
    return a.shape === "round" ? { x: c, y: d, w: r, h: r, rr: r * 0.24, ring: true } : { x: c, y: d, w: r, h: r, round: true };
  }
  return null;
}
var ki = (e, t) => t && (t.round ? Math.hypot(e.x - (t.x + t.w / 2), e.y - (t.y + t.h / 2)) <= t.w / 2 : e.x >= t.x && e.x <= t.x + t.w && e.y >= t.y && e.y <= t.y + t.h);
function is(e, t, o) {
  let { x: a, y: s, w: i, h: r } = e, l = a + i / 2, c = s + r / 2, d = t / (i / r * o);
  return d > 1 ? (i = i * d, i > 1 && (r = r / i, i = 1)) : (r = r / d, r > 1 && (i = i / r, r = 1)), { x: Math.max(0, Math.min(1 - i, l - i / 2)), y: Math.max(0, Math.min(1 - r, c - r / 2)), w: i, h: r };
}
function Ga(e, t, o, a, s, i = {}) {
  if (i.box) {
    let w = o / a * (e.h / e.w), x = is(i.box, t.w / t.h, w), C = t.w / x.w, T = t.h / x.h;
    return { dx: t.x - x.x * C, dy: t.y - x.y * T, dw: C, dh: T, box: x };
  }
  let r = t.w / t.h / (o / a), l = (t.round || t.ring ? 2.1 : 1) * (i.z || 1), c = e.w, d = e.h;
  r >= 1 ? d = e.h / r : c = e.w * r, c /= l, d /= l;
  let f = (w, x) => Math.max(0, Math.min(x, w)), u = (s ? s.x : e.x + e.w / 2) + (i.px || 0), h = (s ? s.y : e.y + e.h * 0.27) + (i.py || 0), p = f(u - c / 2, 1 - c), m = f(h - d * (t.round || t.ring ? 0.48 : 0.4), 1 - d), y = t.w / c, v = t.h / d;
  return { dx: t.x - p * y, dy: t.y - m * v, dw: y, dh: v };
}
function Mi(e, t) {
  e.beginPath(), t.round ? e.arc(t.x + t.w / 2, t.y + t.h / 2, t.w / 2, 0, Math.PI * 2) : t.rr ? e.roundRect(t.x, t.y, t.w, t.h, t.rr) : e.rect(t.x, t.y, t.w, t.h), e.clip();
}
function ul(e, t) {
  !t.round && !t.ring || (e.save(), e.lineWidth = Math.max(2, t.w * 0.022), e.strokeStyle = "rgba(255,255,255,.92)", e.shadowColor = "rgba(0,0,0,.4)", e.shadowBlur = t.w * 0.06, e.beginPath(), t.round ? e.arc(t.x + t.w / 2, t.y + t.h / 2, t.w / 2, 0, Math.PI * 2) : e.roundRect(t.x, t.y, t.w, t.h, t.rr), e.stroke(), e.restore());
}
function pl(e, t) {
  !t.rr || t.ring || (e.save(), e.shadowColor = "rgba(0,0,0,.45)", e.shadowBlur = t.w * 0.05, e.shadowOffsetY = t.w * 0.012, e.fillStyle = "#000", e.beginPath(), e.roundRect(t.x, t.y, t.w, t.h, t.rr), e.fill(), e.restore());
}
function hl(e, t, o, a, s) {
  if (!o || !t) return;
  let i = Math.min(a, s) / 1080, r = 26 * i, l = 14 * i, c = 18 * i;
  e.save(), e.textAlign = "left", e.font = `600 ${r}px Inter, "Inter Medium", system-ui, sans-serif`, e.textBaseline = "middle";
  let d = e.measureText(o).width, f = d + l * 2, u = r * 1.7, h = t.x + c, p = t.y + t.h - c - u;
  e.fillStyle = "rgba(0,0,0,.5)", e.beginPath(), e.roundRect(h, p, f, u, u / 2), e.fill(), e.fillStyle = "#fff", e.fillText(o, h + l, p + u / 2 + r * 0.04), e.restore();
}
var Ce = (e) => Math.max(0, Math.min(1, e)), Lt = (e) => e >= 1 ? 1 : 1 - Math.pow(2, -10 * e), Si = (e) => e <= 0 ? 0 : Math.pow(2, 10 * e - 10), Et = (e) => e <= 0 ? 0 : e >= 1 ? 1 : e < 0.5 ? Math.pow(2, 20 * e - 10) / 2 : (2 - Math.pow(2, -20 * e + 10)) / 2, wa = (e, t = 1.9) => (e = Ce(e) - 1, 1 + (t + 1) * e * e * e + t * e * e), Zp = (e) => (e = Ce(e), 1 - Math.exp(-7.5 * e) * Math.cos(e * 9)), Ut = Math.PI * 2;
function Qp(e) {
  let t = String(e || "#000").replace("#", ""), o = t.length === 3 ? t.split("").map((s) => s + s).join("") : t.slice(0, 6), a = [0, 2, 4].map((s) => parseInt(o.slice(s, s + 2), 16) / 255);
  return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2];
}
function _e(e, t) {
  let o = String(e || "#000").replace("#", ""), a = o.length === 3 ? o.split("").map((s) => s + s).join("") : o.slice(0, 6);
  return `rgba(${parseInt(a.slice(0, 2), 16)},${parseInt(a.slice(2, 4), 16)},${parseInt(a.slice(4, 6), 16)},${t})`;
}
function xf(e) {
  let t = [], o = false;
  for (let a of String(e || "").split(/(\*)/)) {
    if (a === "*") {
      o = !o;
      continue;
    }
    for (let s of a.split(/\s+/).filter(Boolean)) t.push({ w: s, acc: o });
  }
  return t;
}
var rs = (e) => String(e || "").toUpperCase(), ml = null;
function eh(e, t, o, a, s) {
  if (!ml) {
    let l = document.createElement("canvas");
    l.width = l.height = 220;
    let c = l.getContext("2d"), d = c.createImageData(220, 220);
    for (let f = 0; f < d.data.length; f += 4) {
      let u = Math.random() * 255;
      d.data[f] = d.data[f + 1] = d.data[f + 2] = u, d.data[f + 3] = 255;
    }
    c.putImageData(d, 0, 0), ml = l;
  }
  let i = e.createPattern(ml, "repeat"), r = Math.floor(a / 42);
  i.setTransform(new DOMMatrix([1, 0, 0, 1, r * 73 % 220, r * 131 % 220])), e.save(), e.globalAlpha = s, e.globalCompositeOperation = "overlay", e.fillStyle = i, e.fillRect(0, 0, t, o), e.restore();
}
function kf(e, t, o, a, s, i, r, l, c, d) {
  let f = t.font || "Inter Semibold", u = t.font2 || "Inter Medium", h = t.accFont || "Instrument Serif", p = Math.min(s, i), m = i > s * 1.2, y = Qp(a.bg) > 0.5, v = a.fg, w = a.acc, x = a.mute, C = (W, B) => c && c[W] != null ? c[W] : B, T = (W, B, H = Lt) => H(Ce((r - W) / B)), k = (W = 0) => Si(Ce((r - (l - 620) - W * 55) / 520)), $ = (W, B, H = false) => {
    e.font = Ye(W, H, B);
  }, M = (t.items || []).map((W) => String(W || "").trim()).filter(Boolean), E = (W, B, H, K, F) => {
    e.beginPath(), e.roundRect(W, B, Math.max(0, H), Math.max(0, K), Math.max(0, Math.min(F, H / 2, K / 2)));
  }, O = y ? "rgba(255,255,255,.92)" : "rgba(22,22,28,.78)", z = y ? "rgba(0,0,0,.08)" : "rgba(255,255,255,.1)", A = (W, B, H, K, F = 8) => {
    let I = K;
    for ($(B, I); I > F && e.measureText(W).width > H; ) I *= 0.94, $(B, I);
    return I;
  }, q = (W, B, H, K) => {
    $(B, H);
    let F = String(W || "").split(/\s+/).filter(Boolean), I = [], V = "";
    for (let X of F) {
      let Z = V ? V + " " + X : X;
      !V || e.measureText(Z).width <= K ? V = Z : (I.push(V), V = X);
    }
    return V && I.push(V), I;
  }, Y = (W, B, H, K, F, I = 1.2, V = 4) => {
    let X = F;
    for (let Z = 0; Z < 30; Z++) {
      let ee = q(W, B, X, H);
      if (ee.length <= V && ee.length * X * I <= K) return { L: ee, px: X };
      X *= 0.92;
    }
    return { L: q(W, B, X, H), px: X };
  };
  if (d === "solid") {
    let W = e.createLinearGradient(0, 0, s * 0.4, i);
    W.addColorStop(0, a.bg2), W.addColorStop(1, a.bg), e.fillStyle = W, e.fillRect(0, 0, s, i);
    let B = r / 1e3, H = (F, I, V, X, Z) => {
      let ee = e.createRadialGradient(F, I, 0, F, I, V);
      ee.addColorStop(0, _e(X, Z)), ee.addColorStop(1, _e(X, 0)), e.fillStyle = ee, e.fillRect(0, 0, s, i);
    };
    e.save(), e.globalCompositeOperation = y ? "multiply" : "screen", H(s * (0.25 + 0.08 * Math.sin(B * 0.7)), i * (0.3 + 0.06 * Math.cos(B * 0.5)), p * 0.9, w, y ? 0.1 : 0.16), H(s * (0.8 + 0.06 * Math.cos(B * 0.6)), i * (0.75 + 0.05 * Math.sin(B * 0.8)), p * 0.8, y ? "#8899ff" : "#4a5cff", y ? 0.06 : 0.08), e.restore();
    let K = e.createRadialGradient(s / 2, i / 2, p * 0.3, s / 2, i / 2, Math.hypot(s, i) * 0.62);
    K.addColorStop(0, "rgba(0,0,0,0)"), K.addColorStop(1, y ? "rgba(40,40,60,.12)" : "rgba(0,0,0,.55)"), e.fillStyle = K, e.fillRect(0, 0, s, i);
  } else d === "blur" && (e.fillStyle = _e(a.bg, y ? 0.55 : 0.45), e.fillRect(0, 0, s, i));
  let R = (W, B, H, K, F, I, V, X, Z, ee = "left", _ = true) => {
    if (X <= 0 || Z >= 1) return 0;
    $(F, K, I), e.textAlign = ee, e.textBaseline = "alphabetic";
    let oe = e.measureText(W).width, U = ee === "center" ? B - oe / 2 : ee === "right" ? B - oe : B;
    e.save(), e.beginPath(), e.rect(U - K, H - K * 1.1, oe + K * 2, K * 1.45), e.clip();
    let se = (1 - X) * K * 1.15 - Z * K * 1.15;
    return _ && 1 - X + Z > 0.04 && (e.filter = `blur(${((1 - X + Z) * K * 0.06).toFixed(2)}px)`), e.fillStyle = V, e.fillText(W, B, H + se), e.restore(), oe;
  }, ne = (W, B, H, K, F, I, V, X, Z, ee, _ = "up", oe = 0, U = "left", se = 0) => {
    $(F, K, I), e.letterSpacing = "0px", e.textBaseline = "alphabetic", e.textAlign = "left";
    let N = [...W], ae = N.map((j) => e.measureText(j).width + se), te = ae.reduce((j, be) => j + be, 0) - se, ce = U === "center" ? B - te / 2 : U === "right" ? B - te : B;
    return N.forEach((j, be) => {
      let ue = Lt(Ce((r - X - be * Z) / ee)), Se = oe ? Si(Ce(oe * 1.4 - be / N.length * 0.4)) : 0;
      if (ue > 1e-3 && Se < 0.999 && j !== " ") {
        e.save(), e.globalAlpha *= Ce(ue * 1.6) * (1 - Se);
        let we = (1 - ue) * K * 0.55 - Se * K * 0.5;
        if ((1 - ue > 0.03 || Se > 0.03) && (e.filter = `blur(${((1 - ue + Se) * K * 0.12).toFixed(2)}px)`), e.translate(ce + ae[be] / 2, H + (_ === "up" ? we : 0)), _ === "scale") {
          let re = 1 + (1 - ue) * 0.8;
          e.scale(re, re);
        }
        e.fillStyle = V, e.textAlign = "center", e.fillText(j, 0, 0), e.restore();
      }
      ce += ae[be];
    }), te;
  }, Q = (W, B, H, K, F, I, V, X, Z = 0) => {
    let ee = Et(Ce((r - F) / (I * 0.5))), _ = Et(Ce((r - F - I * 0.5) / (I * 0.5))), oe = _ * H, U = W + oe, se = W + ee * H;
    if (_ > 0 && Z < 1 && (e.save(), e.beginPath(), e.rect(W - K * 0.3, B - K * 0.2, oe + K * 0.3 - Z * (oe + K * 0.3), K * 1.4), e.clip(), X(), e.restore()), se > U + 0.5 && (e.fillStyle = V, e.fillRect(U, B, se - U, K)), Z > 0 && Z < 1) {
      let N = W + oe * (1 - Z);
      e.fillStyle = V, e.fillRect(Math.max(W, N - H * 0.04 * Math.sin(Z * Math.PI)), B, H * 0.04 * Math.sin(Z * Math.PI), K);
    }
  }, fe = (W, B, H, K, F, I, V, X = "center", Z = null) => {
    $(F, K), e.textBaseline = "middle", e.textAlign = "left";
    let ee = [...String(W)], _ = ee.map((ae) => e.measureText(ae).width), oe = _.reduce((ae, te) => ae + te, 0), U = X === "center" ? B - oe / 2 : X === "right" ? B - oe : B, se = ee.filter((ae) => /\d/.test(ae)).length, N = 0;
    return ee.forEach((ae, te) => {
      if (e.fillStyle = Z && te >= ee.length - Z ? w : I, /\d/.test(ae)) {
        let ce = se - 1 - N++, j = Lt(Ce((V - ce * 0.04) / Math.max(0.3, 1 - ce * 0.04))), be = 1 + ce, ue = (+ae + 10 * be) * j, Se = Math.floor(ue), we = ue - Se;
        e.save(), e.beginPath(), e.rect(U - 2, H - K * 0.62, _[te] + 4, K * 1.24), e.clip(), we > 0.02 && j < 1 && (e.filter = `blur(${Math.min(K * 0.05, we * (1 - j) * K * 0.2).toFixed(2)}px)`), e.fillText(String(Se % 10), U, H - we * K * 1.1), e.fillText(String((Se + 1) % 10), U, H + (1 - we) * K * 1.1), e.restore();
      } else e.save(), e.globalAlpha *= Ce(V * 2), e.fillText(ae, U, H), e.restore();
      U += _[te];
    }), oe;
  }, ve = (W, B, H = 0.22, K) => {
    let F = Ce((r - W) / B);
    if (F <= 0 || F >= 1) return;
    e.save(), K && (e.beginPath(), K(), e.clip()), e.globalCompositeOperation = y ? "soft-light" : "screen";
    let I = -s * 0.5 + F * s * 2, V = e.createLinearGradient(I - p * 0.4, 0, I + p * 0.4, p * 0.25);
    V.addColorStop(0, "rgba(255,255,255,0)"), V.addColorStop(0.5, `rgba(255,255,255,${H})`), V.addColorStop(1, "rgba(255,255,255,0)"), e.fillStyle = V, e.fillRect(0, 0, s, i), e.restore();
  }, de = (W, B, H, K, F, I = 700, V = 2.2) => {
    let X = Ce((r - K) / I);
    X <= 0 || X >= 1 || (e.save(), e.strokeStyle = F, e.globalAlpha = (1 - X) * 0.8, e.lineWidth = Math.max(1, H * 0.15 * (1 - X)), e.beginPath(), e.arc(W, B, H * (1 + Lt(X) * V), 0, Ut), e.stroke(), e.restore());
  }, Ae = (W, B) => {
    e.shadowColor = W, e.shadowBlur = B, e.shadowOffsetX = 0, e.shadowOffsetY = 0;
  }, ke = () => {
    e.shadowColor = "transparent", e.shadowBlur = 0, e.shadowOffsetY = 0;
  }, Te = (W, B = 1) => {
    W ? (e.shadowColor = y ? "rgba(20,20,40,.18)" : "rgba(0,0,0,.55)", e.shadowBlur = p * 0.06 * B, e.shadowOffsetY = p * 0.02 * B) : ke();
  }, Me = (W = 0.035) => {
    let B = 1 + W * Ce(r / l);
    e.translate(s / 2, i / 2), e.scale(B, B), e.translate(-s / 2, -i / 2);
  };
  if (e.save(), o !== "lower3" && Me(), o === "headline") {
    let W = xf(t.a || "Your *headline*"), B = s * 0.09, H = s * 0.82, K = (oe) => {
      let U = oe * 0.25, se = [], N = [], ae = 0;
      for (let te of W) {
        $(te.acc ? h : f, te.acc ? oe * 1.14 : oe, te.acc);
        let ce = e.measureText(te.w).width;
        N.length && ae + U + ce > H && (se.push({ toks: N, w: ae }), N = [], ae = 0), ae += (N.length ? U : 0) + ce, N.push({ ...te, ww: ce });
      }
      return N.length && se.push({ toks: N, w: ae }), { L: se, sp: U };
    }, F = p * (m ? 0.17 : 0.16), I;
    for (let oe = 0; oe < 30 && (I = K(F), !(I.L.length <= (m ? 5 : 3) && I.L.length * F * 1.1 <= i * 0.55)); oe++) F *= 0.93;
    let V = F * 1.1, X = Math.max(9, F * 0.22), Z = t.b ? X * 3.2 : 0, ee = t.sub ? F * 1 : 0, _ = i / 2 - (Z + I.L.length * V + ee) / 2;
    if (t.b) {
      let oe = _ + X * 0.9, U = X * 3 * T(0, 600, Et) * (1 - k(0));
      e.fillStyle = w, e.fillRect(B, oe - X * 0.06, U, Math.max(2, X * 0.14)), e.save(), e.globalAlpha = 1 - k(0), ne(rs(t.b), B + X * 3.8, oe + X * 0.38, X, f, false, v, 260, 22, 500, "up", 0, "left", X * (0.22 + 0.6 * (1 - T(260, 900)))), e.restore();
    }
    if (I.L.forEach((oe, U) => {
      let se = _ + Z + U * V, N = 280 + U * 150, ae = k(U + 1);
      Q(B, se + V * 0.06, oe.w + F * 0.1, V * 0.94, N, 820, w, () => {
        let te = B;
        for (let ce of oe.toks) $(ce.acc ? h : f, ce.acc ? F * 1.14 : F, ce.acc), e.textBaseline = "alphabetic", e.textAlign = "left", e.fillStyle = ce.acc ? w : v, e.fillText(ce.w, te, se + V * 0.8 - ae * V), te += ce.ww + I.sp;
      }, ae);
    }), t.sub) {
      let oe = _ + Z + I.L.length * V + F * 0.15, U = Math.min(H, F * 1.6) * T(900, 700, Et) * (1 - k(5));
      e.fillStyle = _e(v, 0.35), e.fillRect(B, oe, U, Math.max(1, p * 3e-3)), R(t.sub, B, oe + F * 0.62, F * 0.3, u, false, x, T(1e3, 700), k(5));
    }
    ve(1100, 1100, 0.16);
  } else if (o === "kinetic") {
    let W = xf(t.a || "Say *one* thing"), B = s * 0.84, H = (_) => {
      let oe = _ * 0.26, U = [], se = [], N = 0;
      for (let ae of W) {
        $(ae.acc ? h : f, ae.acc ? _ * 1.16 : _, ae.acc);
        let te = e.measureText(ae.w).width;
        se.length && N + oe + te > B && (U.push({ toks: se, w: N }), se = [], N = 0), N += (se.length ? oe : 0) + te, se.push({ ...ae, ww: te });
      }
      return se.length && U.push({ toks: se, w: N }), { L: U, sp: oe };
    }, K = p * (m ? 0.17 : 0.14), F;
    for (let _ = 0; _ < 30 && (F = H(K), !(F.L.length <= (m ? 6 : 4) && F.L.length * K * 1.12 <= i * 0.62)); _++) K *= 0.93;
    let I = K * 1.12, V = i / 2 - F.L.length * I / 2, X = W.length, Z = k(0);
    if (Z > 0) {
      e.translate(s / 2, i / 2);
      let _ = 1 + Z * 0.35;
      e.scale(_, _), e.translate(-s / 2, -i / 2), e.globalAlpha = 1 - Z, e.filter = `blur(${(Z * K * 0.15).toFixed(1)}px)`;
    }
    let ee = 0;
    F.L.forEach((_, oe) => {
      let U = s / 2 - _.w / 2, se = V + oe * I + I * 0.78;
      for (let N of _.toks) {
        let ae = C(ee, 100 + ee * Math.min(230, (l - 1100) / Math.max(1, X))), te = Lt(Ce((r - ae) / 520));
        if (te > 1e-3) {
          let ce = N.acc ? h : f, j = N.acc ? K * 1.16 : K, be = 1 + (1 - te) * 0.9;
          if (e.save(), e.globalAlpha *= Ce(te * 2.2), 1 - te > 0.02 && (e.filter = `blur(${((1 - te) * K * 0.18).toFixed(2)}px)`), e.translate(U + N.ww / 2, se - j * 0.32), e.scale(be, be), $(ce, j, N.acc), e.textAlign = "center", e.textBaseline = "alphabetic", N.acc) {
            let ue = Et(Ce((r - ae - 250) / 500));
            ue > 0 && (e.save(), e.filter = "none", e.fillStyle = _e(w, 0.18), e.fillRect(-N.ww / 2 - j * 0.08, j * 0.05, (N.ww + j * 0.16) * ue, j * 0.22), e.restore()), Ae(_e(w, 0.5), j * 0.25);
          }
          e.fillStyle = N.acc ? w : v, e.fillText(N.w, 0, j * 0.32), e.restore();
        }
        U += N.ww + F.sp, ee++;
      }
    }), e.filter = "none", e.globalAlpha = 1;
  } else if (o === "lower3") {
    let W = p * (m ? 0.064 : 0.052), B = W * 0.46, H = s * 0.06, K = i * (m ? 0.74 : 0.83);
    $(f, W);
    let F = e.measureText(t.a || "Name").width;
    $(u, B), e.letterSpacing = B * 0.2 + "px";
    let I = e.measureText(rs(t.b || "")).width;
    e.letterSpacing = "0px";
    let V = W * 0.5, X = Math.max(F, I) + W * 1.6, Z = W * 1.5 + (t.b ? B * 2.1 : 0), ee = H + V * 1.6, _ = K - Z / 2, oe = wa(Ce(r / 520)), U = k(4), se = Et(Ce((r - 260) / 700)) * (1 - k(2));
    se > 0 && (e.save(), e.beginPath(), e.rect(ee, _ - 2, X * se, Z + 4), e.clip(), Te(true, 0.6), E(ee, _, X, Z, W * 0.12), e.fillStyle = O, e.fill(), ke(), e.strokeStyle = z, e.lineWidth = 1, e.stroke(), e.restore());
    let N = Lt(Ce((r - 180) / 650)) * (1 - k(3));
    if (e.fillStyle = w, e.fillRect(ee, _, X * N, Math.max(2, W * 0.07)), oe > 0 && U < 1) {
      e.save(), e.translate(H + V / 2, K), e.rotate((1 - Ce(r / 520)) * Math.PI / 2 + U * Math.PI / 2);
      let ce = oe * (1 - U);
      e.scale(ce, ce), Ae(_e(w, 0.6), V), e.fillStyle = w, e.fillRect(-V / 2, -V / 2, V, V), e.restore();
    }
    let ae = ee + W * 0.7, te = _ + W * 1.2;
    e.save(), e.beginPath(), e.rect(ee, _, X, Z), e.clip(), ne(t.a || "Name", ae, te, W, f, false, y ? "#111" : "#fff", 480, 28, 560, "up", k(1)), t.b && (e.globalAlpha = T(760, 600) * (1 - k(0)), ne(rs(t.b), ae, te + B * 2.1, B, u, false, w, 760, 12, 500, "up", 0, "left", B * (0.2 + 0.9 * (1 - T(760, 1100)))), e.globalAlpha = 1), e.restore(), ve(1300, 900, 0.3, () => e.rect(ee, _, X, Z));
  } else if (o === "ring") {
    let W = String(t.a || "73%"), B = W.match(/^([^\d]*)([\d.,]+)(.*)$/), H = B ? parseFloat(B[2].replace(/,/g, "")) : 0, K = /%/.test(W) || H <= 100 ? Math.min(1, H / 100) : 1, F = p * (m ? 0.3 : 0.23), I = s / 2, V = i * (t.b ? 0.42 : 0.5), X = F * 0.075, Z = k(2), ee = Et(Ce((r - 250) / 1500));
    e.save(), e.translate(I, V);
    let _ = (0.86 + 0.14 * Lt(Ce(r / 700))) * (1 - Z * 0.2);
    e.scale(_, _), e.globalAlpha = Ce(r / 300) * (1 - Z), Z > 0.02 && (e.filter = `blur(${(Z * F * 0.06).toFixed(1)}px)`);
    let oe = e.createRadialGradient(0, 0, 0, 0, 0, F * 1.7);
    oe.addColorStop(0, _e(w, (y ? 0.1 : 0.2) * (0.4 + 0.6 * ee))), oe.addColorStop(1, _e(w, 0)), e.fillStyle = oe, e.fillRect(-F * 2, -F * 2, F * 4, F * 4);
    let U = 72, se = Lt(Ce(r / 1e3));
    e.save(), e.rotate(r / 9e3), e.strokeStyle = _e(v, y ? 0.18 : 0.22), e.lineWidth = Math.max(1, F * 8e-3);
    for (let te = 0; te < U * se; te++) {
      let ce = te / U * Ut, j = F * 1.2, be = F * (te % 6 === 0 ? 1.27 : 1.23);
      e.beginPath(), e.moveTo(Math.cos(ce) * j, Math.sin(ce) * j), e.lineTo(Math.cos(ce) * be, Math.sin(ce) * be), e.stroke();
    }
    e.restore(), e.lineCap = "round", e.lineWidth = X, e.strokeStyle = _e(v, y ? 0.07 : 0.09), e.beginPath(), e.arc(0, 0, F, 0, Ut), e.stroke();
    let N = -Math.PI / 2, ae = N + Ut * K * ee;
    if (ee > 2e-3) {
      let te = e.createConicGradient(N, 0, 0);
      te.addColorStop(0, _e(w, 0.15)), te.addColorStop(Math.max(0.01, K * ee), w), te.addColorStop(Math.min(1, K * ee + 1e-3), _e(w, 0)), te.addColorStop(1, _e(w, 0)), e.strokeStyle = te, Ae(_e(w, 0.7), X * 1.6), e.beginPath(), e.arc(0, 0, F, N, ae), e.stroke(), ke();
      let ce = Math.cos(ae) * F, j = Math.sin(ae) * F;
      Ae("#fff", X * 2), e.fillStyle = y ? w : "#fff", e.beginPath(), e.arc(ce, j, X * 0.42, 0, Ut), e.fill(), ke();
    }
    if (e.lineWidth = Math.max(1, F * 6e-3), e.strokeStyle = _e(v, 0.12), e.beginPath(), e.arc(0, 0, F * 0.8, 0, Ut * Lt(Ce((r - 200) / 1200))), e.stroke(), e.restore(), ee >= 0.999 && de(I, V, F, 1750, w, 900, 0.3), Z < 1) {
      e.save(), e.globalAlpha = 1 - Z;
      let te = Math.min(F * 0.62, A(W, f, F * 1.45, F * 0.62)), ce = B && B[3] ? B[3].length : 0;
      fe(B ? B[1] + B[2] + (B[3] || "") : W, I, V + te * 0.04, te, f, v, Ce((r - 250) / 1500), "center", ce || null), e.restore();
    }
    if (t.b) {
      let te = Y(t.b, u, s * 0.74, i * 0.16, p * 0.058, 1.25, 3);
      te.L.forEach((ce, j) => R(ce, I, V + F * 1.42 + te.px * (0.9 + j * 1.25), te.px, u, false, j === 0 ? v : x, T(900 + j * 120, 700), k(j), "center"));
    }
  } else if (o === "bars") {
    let W = M.slice(0, 5).map((U) => {
      let se = U.lastIndexOf(":");
      return se > 0 ? [U.slice(0, se).trim(), U.slice(se + 1).trim()] : [U, ""];
    }), B = W.map((U) => parseFloat(String(U[1]).replace(/[^\d.]/g, "")) || 0), H = Math.max(1, ...B), K = B.indexOf(Math.max(...B)), F = Math.max(1, W.length), I = s * 0.09, V = s * 0.82, X = p * (m ? 0.085 : 0.065), Z = Math.min(p * (m ? 0.3 : 0.18), i * 0.58 / F), ee = t.a ? X * 2.2 : 0, _ = i / 2 - (Z * F + ee) / 2;
    e.save(), e.strokeStyle = _e(v, 0.06), e.lineWidth = 1;
    let oe = Et(Ce(r / 900)) * (1 - k(6));
    for (let U = 0; U <= 4; U++) {
      let se = I + V * U / 4;
      e.beginPath(), e.moveTo(se, _ + ee), e.lineTo(se, _ + ee + Z * F * oe), e.stroke();
    }
    e.restore(), t.a && (ne(t.a, I, _ + X, X, f, false, v, 0, 18, 520, "up", k(5)), e.fillStyle = w, e.fillRect(I, _ + X * 1.45, X * 1.4 * T(300, 600, Et) * (1 - k(5)), Math.max(2, p * 4e-3))), W.forEach(([U, se], N) => {
      let ae = C(N, 350 + N * 260), te = _ + ee + Z * N, ce = Z * 0.22, j = Z * 0.26, be = te + ce * 1.7, ue = Et(Ce((r - ae - 120) / 1100)), Se = k(4 - N), we = Math.max(0, V * (B[N] / H) * ue * (1 - Se));
      if (R(U, I, te + ce * 1.1, ce, u, false, x, T(ae, 600), Se), e.fillStyle = _e(v, y ? 0.06 : 0.07), E(I, be, V * (1 - Se), j, j / 2), e.fill(), we > 1) {
        let re = e.createLinearGradient(I, 0, I + we, 0), $e = N === K;
        if (re.addColorStop(0, $e ? _e(w, 0.65) : _e(v, y ? 0.2 : 0.22)), re.addColorStop(1, $e ? w : _e(v, y ? 0.38 : 0.42)), e.save(), $e && Ae(_e(w, 0.55), j * 1.2), E(I, be, we, j, j / 2), e.fillStyle = re, e.fill(), ke(), $e) {
          e.clip();
          let Bt = Ce((r - ae - 1300) / 900);
          if (Bt > 0 && Bt < 1) {
            let ca = I + Bt * we * 1.4 - we * 0.2, Be = e.createLinearGradient(ca - j * 3, 0, ca + j * 3, 0);
            Be.addColorStop(0, "rgba(255,255,255,0)"), Be.addColorStop(0.5, "rgba(255,255,255,.55)"), Be.addColorStop(1, "rgba(255,255,255,0)"), e.fillStyle = Be, e.fillRect(I, be, we, j);
          }
        }
        e.restore();
        let qe = String(se).match(/^([^\d]*)([\d.,]+)(.*)$/);
        e.save(), e.globalAlpha = Ce(ue * 3) * (1 - Se);
        let dt = ce * 1.15, ft = Math.min(I + V, I + we + dt * 0.4);
        qe && fe(qe[1] + qe[2] + qe[3], I + V, te + ce * 0.75, dt, f, $e ? w : v, ue, "right"), e.restore();
      }
    });
  } else if (o === "timeline") {
    let W = M.slice(0, 5).map((U) => {
      let se = U.indexOf(":");
      return se > 0 ? [U.slice(0, se).trim(), U.slice(se + 1).trim()] : ["", U];
    }), B = Math.max(1, W.length), H = W.map((U, se) => C(se, 450 + se * Math.max(520, (l - 1500) / B))), K = p * (m ? 0.075 : 0.06);
    t.a && ne(t.a, s / 2, i * 0.2, K, f, false, v, 0, 18, 520, "up", k(6), "center");
    let F = m, I = F ? i * 0.3 : s * 0.16, V = F ? i * 0.8 : s * 0.84, X = F ? s * 0.16 : i * 0.52, Z = W.map((U, se) => B > 1 ? I + (V - I) * se / (B - 1) : (I + V) / 2), ee = I;
    W.forEach((U, se) => {
      se === 0 ? ee = I + (Z[0] - I) * Et(Ce((r - H[0] + 300) / 300)) : ee = Math.max(ee, Z[se - 1] + (Z[se] - Z[se - 1]) * Et(Ce((r - H[se] + 450) / 450)));
    });
    let _ = k(5), oe = (U, se, N, ae, te) => {
      e.save(), e.strokeStyle = N, e.lineWidth = ae, e.lineCap = "round", te && e.setLineDash(te), e.beginPath(), F ? (e.moveTo(X, U), e.lineTo(X, se)) : (e.moveTo(U, X), e.lineTo(se, X)), e.stroke(), e.restore();
    };
    if (e.globalAlpha = 1 - _, oe(I, I + (V - I) * Et(Ce(r / 800)), _e(v, 0.14), Math.max(1.5, p * 4e-3), [p * 8e-3, p * 0.012]), e.save(), Ae(_e(w, 0.8), p * 0.02), oe(I, ee, w, Math.max(2, p * 6e-3)), e.restore(), ee > I + 1) {
      let U = F ? X : ee, se = F ? ee : X, N = e.createRadialGradient(U, se, 0, U, se, p * 0.05);
      N.addColorStop(0, "rgba(255,255,255,.95)"), N.addColorStop(0.25, _e(w, 0.8)), N.addColorStop(1, _e(w, 0)), e.fillStyle = N, e.fillRect(U - p * 0.05, se - p * 0.05, p * 0.1, p * 0.1);
    }
    e.globalAlpha = 1, W.forEach(([U, se], N) => {
      let ae = H[N], te = Ce((r - ae) / 500), ce = k(4 - N), j = F ? X : Z[N], be = F ? Z[N] : X;
      if (te <= 0) return;
      de(j, be, p * 0.02, ae, w, 800), e.save(), e.globalAlpha = 1 - ce, e.translate(j, be);
      let ue = wa(te);
      e.scale(ue, ue), e.fillStyle = y ? "#fff" : a.bg, e.strokeStyle = w, e.lineWidth = p * 6e-3, e.beginPath(), e.arc(0, 0, p * 0.018, 0, Ut), e.fill(), e.stroke(), e.fillStyle = w, e.beginPath(), e.arc(0, 0, p * 8e-3, 0, Ut), e.fill(), e.restore();
      let Se = p * (F ? 0.095 : 0.065), we = p * (F ? 0.062 : 0.04);
      if (F) {
        ne(U, X + p * 0.08, be - p * 5e-3, Se, f, false, w, ae + 60, 40, 500, "up", ce);
        let re = Y(se, u, s * 0.66, p * 0.3, we, 1.2, 2);
        re.L.forEach(($e, qe) => R($e, X + p * 0.08, be + Se * 0.85 + qe * re.px * 1.2, re.px, u, false, v, T(ae + 220 + qe * 80, 600), ce));
      } else {
        let re = B > 1 ? (V - I) / (B - 1) * 0.92 : s * 0.5;
        ne(U, j, be - p * 0.065, Se, f, false, w, ae + 60, 40, 500, "up", ce, "center");
        let $e = Y(se, u, Math.min(re, s * 0.3), p * 0.2, we, 1.2, 3);
        $e.L.forEach((qe, dt) => R(qe, j, be + p * 0.1 + dt * $e.px * 1.2, $e.px, u, false, v, T(ae + 220 + dt * 80, 600), ce, "center"));
      }
    });
  } else if (o === "post") {
    let W = Math.min(s * 0.86, p * 1.25), B = W * 0.07, H = W * (m ? 0.066 : 0.05), K = Y(t.body || "", u, W - B * 2, i * 0.4, W * (m ? 0.082 : 0.062), 1.32, 7), F = B * 2 + H * 3 + K.L.length * K.px * 1.32 + H * 2.6, I = Lt(Ce(r / 900)), V = Si(Ce((r - (l - 600)) / 600)), X = (1 - I) * 1.1 - V * 1.2, Z = s / 2 - W / 2, ee = i / 2 - F / 2;
    if (I > 0 && V < 1) {
      e.save();
      let _ = Math.sin(r / 1400) * p * 6e-3;
      e.translate(s / 2, i / 2 + _ + (1 - I) * i * 0.08), e.scale(1 + (1 - I) * 0.08, Math.max(1e-3, Math.cos(X))), e.transform(1, 0, Math.sin(X) * 0.12, 1, 0, 0), e.rotate(Math.sin(r / 2100) * 6e-3), e.translate(-s / 2, -i / 2), e.globalAlpha = Ce(I * 1.8) * (1 - V), Te(true, 1 + (1 - I)), E(Z, ee, W, F, W * 0.045), e.fillStyle = y ? "#ffffff" : "#16171b", e.fill(), ke(), e.strokeStyle = z, e.lineWidth = 1, e.stroke(), e.save(), e.beginPath(), e.roundRect(Z, ee, W, F, W * 0.045), e.clip();
      let oe = e.createLinearGradient(0, ee, 0, ee + F);
      oe.addColorStop(0, y ? "rgba(255,255,255,0)" : "rgba(255,255,255,.05)"), oe.addColorStop(1, "rgba(255,255,255,0)"), e.fillStyle = oe, e.fillRect(Z, ee, W, F), e.restore();
      let U = H * 2.6, se = Z + B, N = ee + B, ae = wa(Ce((r - 250) / 500));
      e.save(), e.translate(se + U / 2, N + U / 2), e.scale(ae, ae);
      let te = e.createLinearGradient(-U / 2, -U / 2, U / 2, U / 2);
      te.addColorStop(0, w), te.addColorStop(1, _e(w, 0.7)), e.fillStyle = te, e.beginPath(), e.arc(0, 0, U / 2, 0, Ut), e.fill(), $(f, U * 0.42), e.fillStyle = a.accFg, e.textAlign = "center", e.textBaseline = "middle", e.fillText(String(t.a || "G").trim().charAt(0).toUpperCase(), 0, 1), e.restore();
      let ce = se + U + H * 0.7, j = t.a || "Name", be = ne(j, ce, N + U * 0.42, H, f, false, y ? "#111" : "#f4f4f6", 350, 20, 450), ue = wa(Ce((r - 650) / 450));
      ue > 0 && (e.save(), e.translate(ce + be + H * 0.7, N + U * 0.27), e.scale(ue, ue), e.fillStyle = "#3b82f6", e.beginPath(), e.arc(0, 0, H * 0.42, 0, Ut), e.fill(), e.strokeStyle = "#fff", e.lineWidth = H * 0.12, e.lineCap = "round", e.beginPath(), e.moveTo(-H * 0.18, 0), e.lineTo(-H * 0.04, H * 0.15), e.lineTo(H * 0.2, -H * 0.17), e.stroke(), e.restore()), R(t.b || "@handle", ce, N + U * 0.88, H * 0.82, u, false, y ? "#71717a" : "#8b8b96", T(500, 600), 0);
      let Se = N + U + H * 1.3;
      K.L.forEach((je, pt) => R(je, se, Se + K.px * 1.05 + pt * K.px * 1.32, K.px, u, false, y ? "#18181b" : "#ededf0", T(600 + pt * 110, 650), 0));
      let we = Se + K.L.length * K.px * 1.32 + H * 1.9;
      e.fillStyle = z, e.fillRect(se, we - H * 1.2, (W - B * 2) * T(800, 700, Et), 1);
      let re = 1500, $e = r > re, qe = T(900, 600);
      e.globalAlpha *= qe;
      let dt = Ce((r - re) / 500), ft = se + H * 0.6, Bt = we - H * 0.15, Be = H * 0.065 * ($e ? wa(dt, 3) : 1);
      if ($e) {
        for (let je = 0; je < 8; je++) {
          let pt = je / 8 * Ut, Qt = H * (0.6 + Lt(dt) * 1.3);
          e.globalAlpha = Ce(1 - dt) * (1 - V), e.fillStyle = je % 2 ? w : "#ef4444", e.beginPath(), e.arc(ft + Math.cos(pt) * Qt, Bt + Math.sin(pt) * Qt, H * 0.09 * (1 - dt), 0, Ut), e.fill();
        }
        e.globalAlpha = Ce(I * 1.8) * (1 - V), de(ft, Bt, H * 0.5, re, "#ef4444", 600);
      }
      e.save(), e.translate(ft, Bt), e.scale(Be, Be);
      let It = new Path2D("M0 8C-6 3-9 0-9-4c0-3 2-5 4.6-5C-2.6-9-1-8 0-6.4 1-8 2.6-9 4.4-9 7-9 9-7 9-4c0 4-3 7-9 12z");
      $e ? (e.fillStyle = "#ef4444", e.fill(It)) : (e.strokeStyle = y ? "#71717a" : "#8b8b96", e.lineWidth = 2, e.stroke(It)), e.restore(), fe(String(t.n || "0"), ft + H * 0.95, Bt + H * 0.05, H * 0.85, u, $e ? "#ef4444" : y ? "#71717a" : "#8b8b96", Ce((r - 900) / 1500), "left"), e.restore();
    }
  } else if (o === "chat") {
    let W = M.slice(0, 6).map((_) => ({ me: _.startsWith(">"), tx: _.replace(/^>\s*/, "") })), B = p * (m ? 0.066 : 0.055), H = s * (m ? 0.7 : 0.5), K = B * 0.5, F = s * (m ? 0.08 : 0.24), I = s * (m ? 0.92 : 0.76), V = W.map((_) => {
      let oe = Y(_.tx, u, H - B * 1.6, B * 4, B, 1.25, 3);
      $(u, oe.px);
      let U = Math.max(...oe.L.map((se) => e.measureText(se).width));
      return { ..._, F: oe, bw: U + oe.px * 1.7, bh: oe.L.length * oe.px * 1.25 + oe.px * 1 };
    }), X = V.map((_, oe) => C(oe, 300 + oe * Math.max(620, (l - 1100) / Math.max(1, V.length)))), Z = 0;
    V.forEach((_, oe) => {
      Z += (_.bh + K) * Lt(Ce((r - X[oe]) / 500));
    });
    let ee = i / 2 - Z / 2;
    V.forEach((_, oe) => {
      let U = Ce((r - X[oe]) / 520), se = k(V.length - oe);
      if (U <= 0) {
        if (!_.me && r > X[oe] - 500) {
          let be = B * 3.2, ue = B * 1.7, Se = wa(Ce((r - X[oe] + 500) / 250));
          e.save(), e.translate(F, ee + ue / 2), e.scale(Se, Se), E(0, -ue / 2, be, ue, ue / 2), e.fillStyle = y ? "#ececf0" : "#26272d", e.fill();
          for (let we = 0; we < 3; we++) e.fillStyle = x, e.globalAlpha = 0.35 + 0.65 * Math.max(0, Math.sin(r / 130 - we * 0.9)), e.beginPath(), e.arc(B * (0.95 + we * 0.65), -Math.max(0, Math.sin(r / 130 - we * 0.9)) * B * 0.12, B * 0.15, 0, Ut), e.fill();
          e.restore();
        }
        return;
      }
      let N = Zp(Ce((r - X[oe]) / 650)), ae = _.me ? I - _.bw : F, te = _.me ? ae + _.bw : ae, ce = ee + _.bh;
      e.save(), e.globalAlpha = Ce(U * 2) * (1 - se), e.translate(te, ce + se * p * 0.1), e.scale(0.4 + 0.6 * N, 0.4 + 0.6 * N), e.translate(-te, -ce), Te(true, 0.35);
      let j = Math.min(_.bh / 2, _.F.px * 1.05);
      if (e.beginPath(), e.roundRect(ae, ee, _.bw, _.bh, j), _.me ? (e.moveTo(ae + _.bw - j * 0.3, ee + _.bh - j * 0.6), e.quadraticCurveTo(ae + _.bw + j * 0.3, ee + _.bh, ae + _.bw + j * 0.45, ee + _.bh), e.quadraticCurveTo(ae + _.bw - j * 0.2, ee + _.bh + j * 0.05, ae + _.bw - j * 0.8, ee + _.bh - j * 0.1)) : (e.moveTo(ae + j * 0.3, ee + _.bh - j * 0.6), e.quadraticCurveTo(ae - j * 0.3, ee + _.bh, ae - j * 0.45, ee + _.bh), e.quadraticCurveTo(ae + j * 0.2, ee + _.bh + j * 0.05, ae + j * 0.8, ee + _.bh - j * 0.1)), _.me) {
        let be = e.createLinearGradient(0, ee, 0, ee + _.bh);
        be.addColorStop(0, w), be.addColorStop(1, _e(w, 0.85)), e.fillStyle = be;
      } else e.fillStyle = y ? "#ececf0" : "#26272d";
      e.fill(), ke(), $(u, _.F.px), e.fillStyle = _.me ? a.accFg : y ? "#18181b" : "#ededf0", e.textAlign = "left", e.textBaseline = "alphabetic", _.F.L.forEach((be, ue) => e.fillText(be, ae + _.F.px * 0.85, ee + _.F.px * (1.22 + ue * 1.25))), e.restore(), _.me && oe === V.map((be) => be.me).lastIndexOf(true) && (e.save(), e.globalAlpha = T(X[oe] + 700, 500) * (1 - se), $(u, B * 0.5), e.fillStyle = x, e.textAlign = "right", e.fillText("Read", I, ee + _.bh + B * 0.75), e.restore()), ee += (_.bh + K) * Lt(U);
    });
  } else if (o === "search") {
    let W = String(t.a || "search"), B = Math.min(s * 0.86, p * 1.3), H = B * (m ? 0.19 : 0.13), K = s / 2, F = i * 0.42, I = wa(Ce(r / 450)), V = Et(Ce((r - 380) / 650)), X = k(3), Z = Et(Ce((r - (l - 700)) / 450)), ee = (H + (B - H) * V) * (1 - Z) + H * Z, _ = K - ee / 2, oe = F - H / 2, U = 1e3, se = Math.max(32, Math.min(75, l * 0.42 / Math.max(1, W.length))), N = U + W.length * se + 280, ae = r > N && r < N + 260 ? 1 - 0.035 * Math.sin((r - N) / 260 * Math.PI) : 1, te = Ce((r - (l - 260)) / 260), ce = I * ae * (1 - te);
    if (ce > 1e-3) {
      e.save(), e.translate(K, F), e.scale(ce, ce), e.translate(-K, -F), Te(true, 0.8), E(_, oe, ee, H, H / 2), e.fillStyle = y ? "#ffffff" : "#1b1c21", e.fill(), ke(), e.strokeStyle = z, e.lineWidth = 1, e.stroke(), r > N && de(_ + ee - H / 2, F, H * 0.3, N, w, 600);
      let j = _ + H * 0.5, be = H * 0.15;
      if (e.strokeStyle = y ? "#52525b" : "#a1a1aa", e.lineWidth = H * 0.055, e.lineCap = "round", e.beginPath(), e.arc(j - be * 0.15, F - be * 0.15, be, 0, Ut), e.moveTo(j + be * 0.55, F + be * 0.55), e.lineTo(j + be * 1.15, F + be * 1.15), e.stroke(), V > 0.6) {
        e.save(), e.beginPath(), e.rect(_ + H * 0.9, oe, ee - H * 1.2, H), e.clip();
        let ue = A(W, u, B - H * 1.6, H * 0.36), Se = Math.max(0, Math.min(W.length, Math.floor((r - U) / se)));
        $(u, ue), e.textBaseline = "middle", e.textAlign = "left";
        let we = _ + H * 1;
        for (let re = 0; re < Se; re++) {
          let $e = W[re], qe = Ce((r - U - re * se) / 120), dt = e.measureText($e).width;
          e.save(), e.translate(we + dt / 2, F);
          let ft = 0.6 + 0.4 * wa(qe, 2.5);
          e.scale(ft, ft), e.fillStyle = y ? "#18181b" : "#f4f4f5", e.textAlign = "center", e.fillText($e, 0, 0), e.restore(), we += dt;
        }
        (r < U + W.length * se || Math.floor(r / 450) % 2 === 0) && (e.fillStyle = w, e.fillRect(we + 2, F - ue * 0.6, Math.max(2, H * 0.025), ue * 1.2)), e.restore();
      }
      e.restore();
    }
    if (r > N) for (let j = 0; j < 3; j++) {
      let be = Lt(Ce((r - N - 150 - j * 120) / 600)) * (1 - k(2 - j));
      if (be <= 0) continue;
      let ue = oe + H * (1.35 + j * 0.95), Se = B * 0.94, we = K - Se / 2;
      e.save(), e.globalAlpha = be, e.translate(K, ue), e.scale(1, 0.3 + 0.7 * be), e.transform(1, 0, (1 - be) * 0.25, 1, 0, 0), e.translate(-K, -ue), E(we, ue, Se, H * 0.78, H * 0.2), e.fillStyle = y ? "rgba(255,255,255,.85)" : "rgba(30,31,37,.8)", e.fill(), e.strokeStyle = z, e.stroke(), E(we + H * 0.22, ue + H * 0.2, H * 0.38, H * 0.38, H * 0.1), e.fillStyle = j === 0 ? w : _e(v, 0.12), e.fill(), E(we + H * 0.8, ue + H * 0.22, Se * [0.6, 0.48, 0.55][j], H * 0.12, H * 0.06), e.fillStyle = _e(v, j === 0 ? 0.55 : 0.25), e.fill(), E(we + H * 0.8, ue + H * 0.45, Se * [0.4, 0.33, 0.44][j], H * 0.1, H * 0.05), e.fillStyle = _e(v, 0.12), e.fill(), e.restore();
    }
  } else if (o === "film") {
    let W = rs(t.a || "Title"), B = 1 - Si(Ce((r - (l - 900)) / 900)), H = i * (m ? 0.09 : 0.11) * Et(Ce(r / 900)), K = Ce(r / l), F = s * (-0.2 + 1.3 * K), I = e.createRadialGradient(F, i * 0.35, 0, F, i * 0.35, p * 0.9);
    I.addColorStop(0, `rgba(255,170,90,${0.22 * B})`), I.addColorStop(0.5, `rgba(255,120,60,${0.07 * B})`), I.addColorStop(1, "rgba(255,120,60,0)"), e.save(), e.globalCompositeOperation = "screen", e.fillStyle = I, e.fillRect(0, 0, s, i), e.restore();
    let V = W.split(" "), X = (ue, Se) => {
      $(f, Se), e.letterSpacing = Se * 0.42 + "px";
      let we = e.measureText(ue).width;
      return e.letterSpacing = "0px", we;
    }, Z = p * (m ? 0.13 : 0.085), ee = [W];
    if (X(W, Z) > s * 0.84 && V.length > 1) {
      let ue = 1, Se = 1e9;
      for (let we = 1; we < V.length; we++) {
        let re = Math.max(X(V.slice(0, we).join(" "), Z), X(V.slice(we).join(" "), Z));
        re < Se && (Se = re, ue = we);
      }
      ee = [V.slice(0, ue).join(" "), V.slice(ue).join(" ")];
    }
    for (; Z > 8 && Math.max(...ee.map((ue) => X(ue, Z))) > s * 0.84; ) Z *= 0.94;
    let _ = Z * (0.42 - 0.24 * Lt(Ce(r / (l * 0.9)))), oe = Z * 1.25, U = i / 2 - (t.b ? Z * 0.35 : 0) - (ee.length - 1) * oe / 2, se = 0, N = 0;
    ee.forEach((ue, Se) => {
      $(f, Z);
      let we = [...ue], re = we.map((ft) => e.measureText(ft).width + _), $e = re.reduce((ft, Bt) => ft + Bt, 0) - _;
      se = Math.max(se, $e);
      let qe = s / 2 - $e / 2, dt = U + Se * oe;
      we.forEach((ft, Bt) => {
        let ca = N++ * 7919 % 13 / 13, Be = Lt(Ce((r - 200 - ca * 900) / 1100));
        Be > 0 && ft !== " " && (e.save(), e.globalAlpha = Be * B, (1 - Be > 0.02 || B < 0.98) && (e.filter = `blur(${((1 - Be) * Z * 0.35 + (1 - B) * Z * 0.2).toFixed(2)}px)`), $(f, Z), e.textAlign = "center", e.textBaseline = "middle", e.fillStyle = v, Ae(_e(v, 0.25), Z * 0.3 * (1 - Be)), e.fillText(ft, qe + (re[Bt] - _) / 2, dt), e.restore()), qe += re[Bt];
      });
    });
    let ae = U + (ee.length - 1) * oe, te = Et(Ce((r - 900) / 1200)) * B, ce = se / 2 + Z * 0.9, j = s / 2 - ce, be = j > s * 0.05 ? Math.min(s * 0.14, j * 0.8) * te : 0;
    if (e.fillStyle = w, e.globalAlpha = B, ee.length === 1) e.fillRect(s / 2 - ce - be, U - 0.5, be, Math.max(1, p * 25e-4)), e.fillRect(s / 2 + ce, U - 0.5, be, Math.max(1, p * 25e-4));
    else {
      let ue = Math.min(s * 0.3, se * 0.5) * te;
      e.fillRect(s / 2 - ue / 2, U - oe * 0.75, ue, Math.max(1, p * 25e-4));
    }
    if (e.globalAlpha = 1, t.b) {
      let ue = Z * 0.28;
      e.save(), e.globalAlpha = Lt(Ce((r - 1300) / 900)) * B, ne(rs(t.b), s / 2, ae + Z * 1.05, ue, u, false, x, 1300, 25, 700, "up", 0, "center", ue * (0.45 + 0.6 * (1 - Lt(Ce((r - 1300) / 1500))))), e.restore();
    }
    e.fillStyle = "#000", e.fillRect(0, 0, s, H), e.fillRect(0, i - H, s, H);
  }
  e.restore(), d === "solid" && eh(e, s, i, r, o === "film" ? 0.09 : y ? 0.035 : 0.06), e.filter = "none", e.letterSpacing = "0px", e.textAlign = "center", e.textBaseline = "middle", e.globalAlpha = 1, ke();
}
var lo = ["headline", "kinetic", "lower3", "ring", "bars", "timeline", "post", "chat", "search", "film"], gn = [["headline", "Headline"], ["kinetic", "Statement"], ["lower3", "Name tag"], ["ring", "Percent ring"], ["bars", "Compare bars"], ["timeline", "Timeline"], ["post", "Post"], ["chat", "Messages"], ["search", "Search bar"], ["film", "Film title"], ["word", "Big word"], ["stat", "Number"], ["list", "List"], ["versus", "Not this, this"], ["quote", "Quote"], ["question", "Question"], ["define", "Definition"], ["chapter", "Chapter"], ["steps", "Steps"], ["metric", "Metrics"], ["group", "Group"], ["bullets", "Points"], ["tags", "Labels"]], xa = ["chapter", "steps", "metric", "group", "bullets", "tags"], Ka = { dark: { name: "Dark", bg: "#0c0c0e", bg2: "#1a1916", fg: "#f4f1ea", mute: "#7d786d", acc: "#f2b705", accFg: "#0c0c0e" }, paper: { name: "Whiteboard", bg: "#f3efe6", bg2: "#e6e0d2", fg: "#141414", mute: "#8b8577", acc: "#ffd23f", accFg: "#141414", marker: true }, gold: { name: "Gold", bg: "#f2b705", bg2: "#e0a800", fg: "#0c0c0e", mute: "#6b5200", acc: "#0c0c0e", accFg: "#f2b705" }, ink: { name: "Ink blue", bg: "#0f1b33", bg2: "#16284a", fg: "#eef2fb", mute: "#7f8db0", acc: "#7fb2ff", accFg: "#0f1b33" }, studio: { name: "Studio", bg: "#f1f0f5", bg2: "#f8f8fb", fg: "#141416", mute: "#a3a1ad", acc: "#e8540f", accFg: "#ffffff" }, brand: { name: "Yours", bg: "#f1f0f5", bg2: "#f8f8fb", fg: "#141416", mute: "#a3a1ad", acc: "#e8540f", accFg: "#ffffff" } }, gl = (e) => {
  let t = String(e || "#000").replace("#", ""), o = t.length === 3 ? t.split("").map((s) => s + s).join("") : t.slice(0, 6), a = [0, 2, 4].map((s) => parseInt(o.slice(s, s + 2), 16) / 255);
  return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2];
}, Mf = (e, t, o) => {
  let a = (r) => {
    let l = r.replace("#", "");
    return [0, 2, 4].map((c) => parseInt(l.slice(c, c + 2), 16));
  }, s = a(e), i = a(t);
  return "#" + s.map((r, l) => Math.round(r + (i[l] - r) * o).toString(16).padStart(2, "0")).join("");
}, Ge = { bg: "#f1f0f5", fg: "#141416", acc: "#e8540f", font: "" };
function Ci(e) {
  Object.assign(Ge, e || {});
  let t = gl(Ge.bg) > 0.5;
  Ka.brand = { name: "Yours", bg: Ge.bg, bg2: Mf(Ge.bg, "#ffffff", t ? 0.5 : 0.06), fg: Ge.fg, mute: Mf(Ge.fg, Ge.bg, 0.55), acc: Ge.acc, accFg: gl(Ge.acc) > 0.6 ? "#111111" : "#ffffff" };
}
var Ti = { chapter: [2400, 5e3], steps: [3e3, 9e3], metric: [2600, 7e3], group: [2600, 7e3], bullets: [3e3, 1e4], tags: [2600, 7e3], word: [1600, 2400], stat: [2200, 3e3], list: [2600, 4600], versus: [2600, 3400], quote: [2500, 3600], question: [2e3, 2800], define: [3500, 6500], headline: [2400, 6e3], kinetic: [1800, 8e3], lower3: [2500, 8e3], ring: [2200, 5e3], bars: [2600, 7e3], timeline: [3e3, 1e4], post: [3e3, 7e3], chat: [3e3, 1e4], search: [2200, 5e3], film: [2500, 6e3] }, cs = { headline: { b: "Chapter one", a: "Discipline is a *decision*", sub: "Not a feeling you wait for" }, kinetic: { a: "You do not rise to your goals. You *fall* to your systems." }, lower3: { a: "Eugene Obo", b: "Host, The Genie Effect" }, ring: { a: "73%", b: "of people quit in the first week" }, bars: { a: "Hours lost a week", items: ["Phone: 21", "Meetings: 9", "Email: 6"] }, timeline: { a: "How it started", items: ["2021: WhatsApp group", "2023: First 100 clients", "2026: The platform"] }, post: { a: "Genie", b: "@ongenie", body: "Motivation gets you started. A system keeps you going.", n: "12.4K" }, chat: { items: ["Did you finish it?", ">Not yet", ">Tomorrow, I promise", "You said that yesterday"] }, search: { a: "how to stop procrastinating" }, film: { a: "The Doing Thinker", b: "A film about finishing" }, word: { a: "Focus", b: "" }, stat: { a: "90%", b: "never finish" }, list: { a: "Three rules", items: ["Start small", "Show proof", "Repeat"] }, versus: { a: "Motivation", b: "Systems" }, quote: { a: "Small steps every day beat big plans", hl: "every" }, question: { a: "What are you avoiding" }, define: { a: "Grit", pron: "/\u0261r\u026At/", pos: "noun", b: "Courage and resolve; strength of character." }, chapter: { n: "1", a: "What is the *problem*?" }, steps: { a: "The *plan*", items: ["Pick one goal", "Upload proof", "Get reviewed"] }, metric: { a: "KPIs", items: ["Views: 1.2M", "Saves: 40K"] }, group: { b: "A-players", items: ["Editor", "Writer", "Strategist"] }, bullets: { a: "Why it works", items: ["You *commit*", "You show proof", "Someone checks"] }, tags: { a: "Execution", items: ["Focus", "Proof", "Review", "Repeat"] } }, Ff = [["solid", "Solid"], ["clear", "Clear"], ["blur", "Blur"]], ro = (e) => Math.max(0, Math.min(1, e)), Qe = (e) => 1 - Math.pow(1 - ro(e), 3), ls = (e) => {
  e = ro(e);
  let t = 1.5;
  return 1 + (t + 1) * Math.pow(e - 1, 3) + t * Math.pow(e - 1, 2);
};
function yl(e, t, o) {
  let a = e.fit || "fill", s = e.card && e.card.tpl === "define";
  if (s && a === "card") {
    let i = Math.round(t * 0.88);
    return { w: i, h: Math.round(i * 0.5) };
  }
  if (s && a === "pip") {
    let i = Math.round(t * 0.62);
    return { w: i, h: Math.round(i * 0.56) };
  }
  if (a === "top" || a === "bottom") return { w: t, h: Math.round(o / 2) };
  if (a === "card") {
    let i = Math.round(t * 0.88);
    return { w: i, h: Math.round(Math.min(o * 0.5, i * 0.72)) };
  }
  if (a === "pip") {
    let i = Math.round(t * 0.5);
    return { w: i, h: Math.round(i * 0.8) };
  }
  return { w: t, h: o };
}
function Sf(e, t, o) {
  let a = String(t || "").split(/\s+/).filter(Boolean), s = [], i = "";
  for (let r of a) {
    let l = i ? i + " " + r : r;
    e.measureText(l).width <= o || !i ? i = l : (s.push(i), i = r);
  }
  return i && s.push(i), s;
}
function ea(e, t, o, a, s, i, r = 1.05, l = 4) {
  let c = i;
  for (let d = 0; d < 40; d++) {
    e.font = Ye(o, false, c);
    let f = Sf(e, t, a), u = Math.max(0, ...f.map((h) => e.measureText(h).width));
    if (f.length <= l && u <= a && f.length * c * r <= s) return { px: c, lines: f };
    c *= 0.92;
  }
  return e.font = Ye(o, false, c), { px: c, lines: Sf(e, t, a) };
}
function Ua(e) {
  return String(e || "").toUpperCase();
}
function ds(e, t, o, a, s, i, r) {
  let l = t.card || {}, c = Ka[l.theme] || Ka.dark, d = l.tpl || "word", f = t.dur || 2e3, u = Math.min(o, a), h = u * 0.09, p = a > o * 1.2;
  i = l.font || l.theme === "brand" && Ge.font || i || "Montserrat", e.save();
  let m = d === "lower3" ? "clear" : l.bg || "solid";
  if (lo.includes(d)) {
    kf(e, l, d, c, o, a, s, f, r, m), e.restore();
    return;
  }
  if (m === "solid") {
    let M = e.createRadialGradient(o / 2, a * 0.25, 0, o / 2, a * 0.35, Math.max(o, a) * 0.8);
    M.addColorStop(0, c.bg2), M.addColorStop(1, c.bg), e.fillStyle = M, e.fillRect(0, 0, o, a);
  } else m === "blur" && (e.fillStyle = c.bg, e.globalAlpha = c.marker ? 0.5 : 0.36, e.fillRect(0, 0, o, a), e.globalAlpha = 1, e.strokeStyle = "rgba(255,255,255,.14)", e.lineWidth = Math.max(1, u * 4e-3), e.strokeRect(0, 0, o, a));
  m !== "solid" && (e.shadowColor = "rgba(0,0,0,.45)", e.shadowBlur = u * 0.03, e.shadowOffsetY = u * 4e-3);
  let y = 1 + 0.035 * ro(s / f);
  e.translate(o / 2, a / 2), e.scale(y, y), e.translate(-o / 2, -a / 2), e.textAlign = "center", e.textBaseline = "middle";
  let v = p ? a * 0.42 : a / 2, w = o - h * 2, x = p ? a * 0.5 : a - h * 2, C = (M, E = 380) => Qe((s - M) / E), T = (M, E, O) => {
    M && (e.globalAlpha = O, e.font = Ye(i, false, u * 0.05), e.fillStyle = c.acc === c.fg || c.marker ? c.mute : c.acc, e.letterSpacing = u * 0.012 + "px", e.fillText(Ua(M), o / 2, E), e.letterSpacing = "0px", e.globalAlpha = 1);
  }, k = (M, E, O, z, A) => {
    A <= 0 || (e.save(), e.fillStyle = c.acc, e.globalAlpha = c.marker ? 0.9 : 1, e.beginPath(), e.roundRect(M, E, O * A, z, z * 0.18), e.fill(), e.restore());
  }, $ = (M, E, O, z, A = 1, q = 1.05) => {
    e.font = Ye(i, false, E), e.globalAlpha = A, e.fillStyle = z, M.forEach((Y, R) => e.fillText(Y, o / 2, O + R * E * q)), e.globalAlpha = 1;
  };
  if (d === "word" || d === "question") {
    let M = l.a || "\u2026";
    d === "question" && !/\?$/.test(M) && (M += "?");
    let E = ea(e, d === "word" ? Ua(M) : M, i, w, x * 0.8, u * (d === "word" ? 0.26 : 0.15), 1.02, d === "word" ? 3 : 4), O = C(80), z = 1 + 0.14 * (1 - ls((s - 80) / 420)), A = E.lines.length * E.px * 1.02, q = v - A / 2 + E.px / 2;
    T(l.b, q - E.px * 0.95, C(0)), e.save(), e.translate(o / 2, v), e.scale(z, z), e.translate(-o / 2, -v), $(E.lines, E.px, q, c.fg, O, 1.02), e.restore(), e.font = Ye(i, false, E.px);
    let Y = Math.max(...E.lines.map((ne) => e.measureText(ne).width)), R = Math.min(Y, w) * Qe((s - 300) / 500);
    e.fillStyle = c.acc, R > 0 && e.fillRect(o / 2 - R / 2, q + A - E.px * 0.25, R, Math.max(4, u * 0.014));
  } else if (d === "stat") {
    let M = String(l.a || "0"), E = M.match(/^([^\d]*)([\d.,]+)(.*)$/), O = ro((s - 100) / 750), z = M;
    if (E) {
      let Y = parseFloat(E[2].replace(/,/g, "")), R = (E[2].split(".")[1] || "").length, ne = Y * Qe(O);
      z = E[1] + (R ? ne.toFixed(R) : Math.round(ne).toLocaleString()) + E[3];
    }
    let A = ea(e, Ua(M), i, w, x * 0.5, u * 0.42, 1, 1);
    e.font = Ye(i, false, A.px), e.fillStyle = c.marker ? c.fg : c.acc, e.globalAlpha = C(60, 250);
    let q = v - (l.b ? A.px * 0.25 : 0);
    if (e.fillText(Ua(z), o / 2, q), e.globalAlpha = 1, c.marker) {
      e.font = Ye(i, false, A.px);
      let Y = e.measureText(Ua(M)).width;
      e.save(), e.globalCompositeOperation = "multiply", k(o / 2 - Y / 2 - u * 0.02, q + A.px * 0.12, Y + u * 0.04, A.px * 0.3, Qe((s - 500) / 400)), e.restore();
    }
    if (l.b) {
      let Y = ea(e, l.b, i, w * 0.9, x * 0.3, u * 0.075, 1.15, 3);
      $(Y.lines, Y.px, q + A.px * 0.62 + Y.px * 0.6, c.fg, C(450), 1.15);
    }
  } else if (d === "list") {
    let M = (l.items || []).filter(Boolean).slice(0, 4), E = Math.max(1, M.length), O = l.a ? u * 0.12 : 0, z = Math.min((x * (p ? 1.15 : 1) - O) / E, u * 0.22), A = v - (O + z * E) / 2;
    T(l.a, A + O * 0.4, C(0));
    let q = Math.max(500, f * 0.62);
    M.forEach((Y, R) => {
      let ne = r && r[R] != null ? r[R] : 200 + R * q / E, Q = Qe((s - ne) / 380), fe = A + O + z * (R + 0.5);
      e.save(), e.globalAlpha = Q, e.translate((1 - Q) * u * 0.08, 0);
      let ve = String(R + 1).padStart(2, "0"), de = h + u * 0.02;
      e.textAlign = "left", e.font = Ye(i, false, z * 0.5), e.fillStyle = c.marker ? c.mute : c.acc, e.fillText(ve, de, fe);
      let Ae = de + z * 0.62, ke = ea(e, Y, i, o - h - Ae, z * 0.85, z * 0.48, 1.05, 2);
      e.fillStyle = c.fg, ke.lines.forEach((Te, Me) => e.fillText(Te, Ae, fe + (Me - (ke.lines.length - 1) / 2) * ke.px * 1.05)), e.restore();
    });
  } else if (d === "versus") {
    let M = x * 0.42, E = v - M * 0.62, O = v + M * 0.62, z = ea(e, Ua(l.a || "This"), i, w, M * 0.7, u * 0.17, 1.02, 2), A = ea(e, Ua(l.b || "That"), i, w, M * 0.8, u * 0.2, 1.02, 2), q = C(60), Y = C(Math.min(900, f * 0.35));
    T("not", E - z.px * 0.95, q * 0.9), $(z.lines, z.px, E - (z.lines.length - 1) * z.px * 0.51, c.mute, q), e.font = Ye(i, false, z.px);
    let R = Math.max(...z.lines.map((fe) => e.measureText(fe).width)), ne = Qe((s - 450) / 380);
    ne > 0 && (e.fillStyle = c.marker ? "#d2381e" : c.acc, e.fillRect(o / 2 - R / 2 - u * 0.02, E - Math.max(2, u * 5e-3), (R + u * 0.04) * ne, Math.max(4, u * 0.01))), T("but", O - A.px * 0.95, Y), e.save();
    let Q = 1 + 0.12 * (1 - ls((s - Math.min(900, f * 0.35)) / 420));
    e.translate(o / 2, O), e.scale(Q, Q), e.translate(-o / 2, -O), $(A.lines, A.px, O - (A.lines.length - 1) * A.px * 0.51, c.marker ? c.fg : c.acc, Y), e.restore();
  } else if (d === "define") {
    e.textAlign = "left";
    let M = o * 0.08, E = o - M * 2, O = l.wordFont || "EB Garamond", z = l.defFont || "Inter Medium", A = ea(e, l.a || "word", O, E, a * 0.3, a * 0.26, 1, 1), q = [l.pron, l.pos].filter(Boolean), Y = ea(e, l.b || "", z, E, a * 0.38, a * 0.105, 1.26, 4), R = Math.min(a * 0.082, A.px * 0.36), ne = A.px * 1 + (q.length ? R * 1.7 : 0) + a * 0.06 + Y.lines.length * Y.px * 1.28, Q = (a - ne) / 2 + A.px * 0.5, fe = C(60, 420), ve = C(260, 420), de = C(520, 500);
    if (e.save(), e.globalAlpha = fe, e.translate(0, (1 - fe) * a * 0.04), e.font = Ye(O, false, A.px), e.fillStyle = c.fg, e.fillText(A.lines[0] || "", M, Q), e.restore(), Q += A.px * 0.62, q.length) {
      Q += R * 0.8, e.save(), e.globalAlpha = ve;
      let ke = M;
      if (l.pron) {
        e.font = Ye("Inter Medium", false, R), e.fillStyle = c.marker ? c.mute : "rgba(255,255,255,.62)", c.fg !== "#f4f1ea" && c.fg !== "#eef2fb" && (e.fillStyle = c.mute);
        let Te = l.pron;
        e.fillText(Te, ke, Q), ke += e.measureText(Te).width + R * 0.8;
      }
      l.pos && (e.font = Ye("EB Garamond", true, R * 1.12), e.fillStyle = c.marker ? c.fg : c.acc, e.fillText(l.pos, ke, Q)), e.restore(), Q += R * 0.9;
    }
    Q += a * 0.03;
    let Ae = E * Qe((s - 380) / 520);
    e.fillStyle = c.marker ? "rgba(0,0,0,.18)" : "rgba(255,255,255,.22)", e.fillRect(M, Q, Ae, Math.max(1, a * 4e-3)), Q += a * 0.03 + Y.px * 0.64, e.save(), e.globalAlpha = de, e.font = Ye(z, false, Y.px), e.fillStyle = c.fg, Y.lines.forEach((ke, Te) => e.fillText(ke, M, Q + Te * Y.px * 1.28)), e.restore();
  } else if (xa.includes(d)) nh(e, l, d, c, o, a, s, f, i, r);
  else if (d === "quote") {
    let M = ea(e, l.a || "", i, w, x * 0.75, u * 0.12, 1.12, 5), E = M.lines.length * M.px * 1.12, O = v - E / 2 + M.px / 2;
    e.font = Ye(i, false, u * 0.32), e.fillStyle = c.acc, e.globalAlpha = C(0) * (c.marker ? 0.55 : 1), e.fillText("\u201C", o / 2, O - M.px * 1.05), e.globalAlpha = 1;
    let z = String(l.hl || "").toLowerCase().replace(/[^\w']/g, "");
    e.font = Ye(i, false, M.px), M.lines.forEach((A, q) => {
      let Y = O + q * M.px * 1.12, R = e.measureText(A).width, ne = o / 2 - R / 2, Q = C(120 + q * 140);
      if (z) {
        let fe = ne;
        for (let ve of A.split(" ")) {
          let de = e.measureText(ve).width;
          ve.toLowerCase().replace(/[^\w']/g, "") === z && (e.save(), c.marker && (e.globalCompositeOperation = "multiply"), k(fe - M.px * 0.08, Y - M.px * 0.5, de + M.px * 0.16, M.px * 1, Qe((s - 600) / 420)), e.restore()), fe += de + e.measureText(" ").width;
        }
      }
      if (e.globalAlpha = Q, e.textAlign = "left", e.fillStyle = c.fg, z && !c.marker && s > 600) {
        let fe = ne;
        for (let ve of A.split(" ")) {
          let de = ve.toLowerCase().replace(/[^\w']/g, "") === z && Qe((s - 600) / 420) > 0.5;
          e.fillStyle = de ? c.accFg : c.fg, e.fillText(ve, fe, Y), fe += e.measureText(ve + " ").width;
        }
      } else e.fillText(A, ne, Y);
      e.textAlign = "center", e.globalAlpha = 1;
    });
  }
  e.restore();
}
function ta(e) {
  let t = [], o = false;
  for (let a of String(e || "").split(/(\*)/)) {
    if (a === "*") {
      o = !o;
      continue;
    }
    for (let s of a.split(/\s+/).filter(Boolean)) t.push({ w: s, acc: o });
  }
  return t;
}
var Va = (e) => String(e || "").replace(/\*/g, ""), Cf = { person: "M12 12a4 4 0 100-8 4 4 0 000 8zM4.5 20.5c1-3.6 3.9-5.5 7.5-5.5s6.5 1.9 7.5 5.5", team: "M9 11a3.2 3.2 0 100-6.4A3.2 3.2 0 009 11zM2.8 19.5c.8-3 3.2-4.6 6.2-4.6s5.4 1.6 6.2 4.6M16 11a2.8 2.8 0 100-5.6M17.5 14.6c2 .5 3.4 2 3.9 4.4", target: "M12 21a9 9 0 100-18 9 9 0 000 18zM12 16.5a4.5 4.5 0 100-9 4.5 4.5 0 000 9zM12 12.6a.6.6 0 100-1.2.6.6 0 000 1.2z", video: "M3.5 7.5a2 2 0 012-2h8a2 2 0 012 2v9a2 2 0 01-2 2h-8a2 2 0 01-2-2zM15.5 10.5l5-3v9l-5-3", pen: "M4 20l4.2-1 10-10a2.1 2.1 0 00-3-3l-10 10L4 20zM13.5 7.5l3 3", star: "M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.3-4.1 5.9-.9z", chart: "M4 20V4M4 20h16M8 16v-4M12 16V8M16 16v-6", calendar: "M4 7a2 2 0 012-2h12a2 2 0 012 2v12a2 2 0 01-2 2H6a2 2 0 01-2-2zM4 10h16M8.5 3v4M15.5 3v4", gear: "M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 13.5l1.6 1.2-2 3.4-1.9-.7a7 7 0 01-2.2 1.3l-.3 2h-4l-.3-2a7 7 0 01-2.2-1.3l-1.9.7-2-3.4 1.6-1.2a7 7 0 010-2.6L3 9.3l2-3.4 1.9.7a7 7 0 012.2-1.3l.3-2h4l.3 2a7 7 0 012.2 1.3l1.9-.7 2 3.4-1.6 1.2a7 7 0 010 2.6z", bolt: "M13 3L5 13.5h6L10 21l8-10.5h-6z", idea: "M9 18h6M10 21h4M12 3a6 6 0 00-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0012 3z", money: "M12 3v18M16.5 7.5c-.8-1.3-2.4-2-4.5-2-2.6 0-4.3 1.3-4.3 3.2 0 4.3 9 2.3 9 6.6 0 1.9-1.8 3.2-4.7 3.2-2.2 0-3.9-.8-4.7-2.2", check: "M4.5 12.5l4.5 4.5L19.5 6.5", mic: "M12 15a3.5 3.5 0 003.5-3.5v-5a3.5 3.5 0 00-7 0v5A3.5 3.5 0 0012 15zM5.5 11.5a6.5 6.5 0 0013 0M12 18v3", clock: "M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3.5 2", rocket: "M14 4.5c3.5-1 5.5-1 5.5-1s0 2-1 5.5l-6 6-4.5-4.5zM8 11l-3.5.5L3 14l4 1M13 16l-.5 3.5L10 21l-1-4M15.5 8.5h.01", heart: "M12 20s-7.5-4.5-7.5-10A4.2 4.2 0 0112 7.3 4.2 4.2 0 0119.5 10c0 5.5-7.5 10-7.5 10z", book: "M5 4.5h10.5a3 3 0 013 3v12H8a3 3 0 01-3-3zM5 16.5a3 3 0 013-3h10.5", phone: "M8 3h8a1.5 1.5 0 011.5 1.5v15A1.5 1.5 0 0116 21H8a1.5 1.5 0 01-1.5-1.5v-15A1.5 1.5 0 018 3zM11 18h2", chat: "M4 6a2 2 0 012-2h12a2 2 0 012 2v9a2 2 0 01-2 2H9l-5 4z" }, th = [[/editor|edit|video|film|youtube|shoot/, "video"], [/writ|script|copy|content|post|blog/, "pen"], [/strateg|plan|goal|target|focus|aim/, "target"], [/director|lead|head|best|a-player|top/, "star"], [/lead|sales|revenue|money|price|cost|income|profit|cash|pay/, "money"], [/kpi|data|growth|metric|result|views|rate|analytic/, "chart"], [/day|week|month|calendar|schedule|90/, "calendar"], [/system|process|automat|tool|workflow/, "gear"], [/idea|think|ideation|creativ|insight/, "idea"], [/fast|speed|energy|power|quick/, "bolt"], [/team|people|hire|staff|crew|follower|audience|customer|client/, "team"], [/time|hour|minute|deadline/, "clock"], [/launch|scale|grow|start/, "rocket"], [/love|care|heart|feel/, "heart"], [/learn|book|read|study|school/, "book"], [/phone|app|tiktok|instagram|social/, "phone"], [/talk|voice|podcast|speak/, "mic"], [/comment|message|chat|reply/, "chat"], [/done|finish|complete|check/, "check"]], oh = (e, t = 0) => {
  let o = String(e || "").toLowerCase();
  for (let [a, s] of th) if (a.test(o)) return s;
  return ["person", "star", "bolt", "target", "idea"][t % 5];
}, Tf = {};
function $f(e, t, o, a, s, i, r = 1.8) {
  let l = Tf[t] || (Tf[t] = new Path2D(Cf[t] || Cf.star));
  e.save(), e.translate(o - s / 2, a - s / 2), e.scale(s / 24, s / 24), e.strokeStyle = i, e.lineWidth = r, e.lineCap = "round", e.lineJoin = "round", e.stroke(l), e.restore();
}
var ah = (e) => gl(e.bg) > 0.5;
function nh(e, t, o, a, s, i, r, l, c, d) {
  let f = i > s * 1.2 ? 1.3 : 1, u = Math.min(s, i) * f, h = Math.min(s, i), p = ah(a), m = (z) => String(z || "").toUpperCase(), y = (z, A) => d && d[z] != null ? d[z] : A, v = p ? "#ffffff" : "rgba(255,255,255,.08)", w = a.fg, x = (z, A = false) => {
    e.font = Ye(c, A, z);
  }, C = (z, A, q) => {
    x(A);
    let Y = e.measureText(" ").width, R = [], ne = [], Q = 0;
    for (let fe of z) {
      x(A, fe.acc);
      let ve = e.measureText(m(fe.w)).width;
      ne.length && Q + Y + ve > q && (R.push({ toks: ne, w: Q }), ne = [], Q = 0), Q += (ne.length ? Y : 0) + ve, ne.push({ ...fe, ww: ve });
    }
    return ne.length && R.push({ toks: ne, w: Q }), R;
  }, T = (z, A, q, Y, R, ne, Q = "center") => {
    x(A);
    let fe = e.measureText(" ").width, ve = 0;
    return z.forEach((de, Ae) => {
      let ke = Q === "center" ? q - de.w / 2 : q, Te = Y + Ae * A * R;
      for (let Me of de.toks) {
        let W = ne ? Qe((r - ne(ve)) / 260) : 1;
        ve++, W > 0.01 && (e.save(), e.globalAlpha *= W, x(A, Me.acc), e.fillStyle = Me.acc ? a.acc : w, e.textAlign = "left", e.fillText(m(Me.w), ke, Te + (1 - W) * A * 0.35), e.restore()), ke += Me.ww + fe;
      }
    }), ve;
  }, k = (z, A, q, Y, R, ne) => {
    let Q = Y;
    for (let fe = 0; fe < 30; fe++) {
      let ve = C(z, Q, A);
      if (ve.length <= ne && ve.length * Q * R <= q) return { L: ve, px: Q };
      Q *= 0.92;
    }
    return { L: C(z, Q, A), px: Q };
  }, $ = (z, A, q, Y, R, ne) => {
    e.fillStyle = R, e.beginPath(), e.roundRect(z, A, q, Y, ne ?? Y * 0.28), e.fill();
  }, M = Qe(r / 450), E = (z) => (z = ro(z), 1 - Math.exp(-6.5 * z) * Math.cos(z * 7.2)), O = (t.items || []).map((z) => String(z || "").trim()).filter(Boolean);
  if (e.textBaseline = "middle", o === "chapter") {
    let z = ta(t.a || "What is the *problem*?"), A = String(t.n || "1").replace(/^#?/, "#"), q = k(z, s * 0.86, i * 0.3, u * 0.085, 1.05, 3), Y = q.L.length * q.px * 1.05, R = i / 2 - Y / 2 + q.px / 2, ne = Qe((r - 40) / 600), Q = u * 0.46;
    x(Q, true), e.textAlign = "center";
    let fe = e.createLinearGradient(0, i / 2 - Q * 0.6, 0, i / 2 + Q * 0.35);
    fe.addColorStop(0, a.acc), fe.addColorStop(1, "rgba(0,0,0,0)"), e.save(), e.globalAlpha = 0.2 * ne, e.fillStyle = fe, e.translate(s / 2, i / 2 - q.px * 0.2);
    let ve = 1.08 - 0.08 * ne;
    e.scale(ve, ve), e.fillText(A, 0, 0), e.restore(), T(q.L, q.px, s / 2, R, 1.05, (de) => y(de, 350 + de * 140));
  } else if (o === "steps") {
    let z = Math.max(1, Math.min(6, O.length)), A = ta(t.a || ""), q = u * 0.05, Y = Math.min(u * 0.13, i * 0.66 / (z + 1)), R = Y * 0.3, ne = Y * 0.46, Q = ne * 0.48;
    x(Q);
    let fe = O.slice(0, z).map((B) => e.measureText(m(B)).width + ne * 0.9), ve = Math.max(u * 0.2, ...fe), de = A.length ? C(A, q, s * 0.84) : [], Ae = de.length ? q * (de.length * 1.1 + 0.9) : 0, ke = R * 2 + Y * 0.35 + ve, Te = Math.min(s * 0.88, Math.max(ke, ...de.map((B) => B.w))), Me = s / 2 - Te / 2, W = i / 2 - (Ae + z * Y) / 2;
    de.length && (e.save(), e.globalAlpha = Qe(r / 300), T(de, q, Me, W + q * 0.6, 1.1, null, "left"), e.restore());
    for (let B = 0; B < z; B++) {
      let H = y(B, 250 + B * Math.max(350, (l - 900) / z)), K = ro((r - H) / 380), F = W + Ae + Y * (B + 0.5), I = Me + R;
      if (B > 0) {
        let ee = W + Ae + Y * (B - 0.5) + R * 1.15, _ = (F - R * 1.15 - ee) * Qe(K * 1.6);
        e.save(), e.strokeStyle = a.mute, e.lineWidth = Math.max(1.5, u * 3e-3), e.setLineDash([u * 6e-3, u * 8e-3]), e.beginPath(), e.moveTo(I, ee), e.lineTo(I, ee + _), e.stroke(), e.restore();
      }
      if (K <= 0) continue;
      let V = ls(K);
      e.save(), e.globalAlpha = ro(K * 2.5), e.translate(I, F), e.scale(V, V), e.fillStyle = a.acc, e.beginPath(), e.arc(0, 0, R, 0, Math.PI * 2), e.fill(), x(R * 1.05), e.fillStyle = a.accFg, e.textAlign = "center", e.fillText(String(B + 1), 0, R * 0.05), e.restore();
      let X = I + R + Y * 0.35, Z = fe[B] * Qe((r - H - 80) / 420);
      Z > 2 && (e.save(), e.beginPath(), e.rect(X, F - ne, Z, ne * 2), e.clip(), $(X, F - ne / 2, fe[B], ne, a.acc), x(Q), e.fillStyle = a.accFg, e.textAlign = "left", e.fillText(m(O[B]), X + ne * 0.45, F + Q * 0.05), e.restore());
    }
  } else if (o === "metric") {
    let z = Math.max(1, Math.min(5, O.length)), A = Math.min(s * 0.86, u * 0.72), q = A * 0.17, Y = A * 0.16, R = Y + z * q + A * 0.06, ne = s / 2 - A / 2, Q = ta(t.b || ""), fe = u * 0.05, ve = R + (Q.length ? fe * 2.4 : 0), de = i / 2 - ve / 2, Ae = E(r / 650), ke = Qe(r / 300);
    e.save(), e.globalAlpha = ke, e.translate(s / 2, de + R / 2), e.scale(0.9 + 0.1 * Ae, 0.9 + 0.1 * Ae), e.translate(-s / 2, -(de + R / 2)), e.shadowColor = "rgba(0,0,0,.18)", e.shadowBlur = u * 0.04, e.shadowOffsetY = u * 0.01, $(ne, de, A, R, a.acc, A * 0.05), e.shadowColor = "transparent";
    let Te = a.accFg, Me = A * 0.07;
    $f(e, "chart", ne + Me + Y * 0.18, de + Y * 0.55, Y * 0.36, Te, 2.2), x(Y * 0.3), e.fillStyle = Te, e.textAlign = "left", e.fillText(m(Va(t.a || "KPIs")), ne + Me + Y * 0.45, de + Y * 0.56);
    let W = [0.82, 0.58, 0.4, 0.7, 0.5];
    for (let B = 0; B < z; B++) {
      let H = y(B, 350 + B * 420), K = Qe((r - H) / 500), F = de + Y + q * B + q * 0.36, [I, V] = String(O[B]).split(/:(.*)/s);
      e.globalAlpha = ke * ro(0.25 + K), x(q * 0.26), e.fillStyle = Te, e.textAlign = "left", e.fillText(m(I), ne + Me, F), V && (e.textAlign = "right", e.globalAlpha = ke * ro(K), e.fillText(m(V.trim()), ne + A - Me, F));
      let X = F + q * 0.34, Z = A - Me * 2, ee = Math.max(3, q * 0.08);
      e.globalAlpha = ke * 0.3, $(ne + Me, X, Z, ee, Te), e.globalAlpha = ke, K > 0 && $(ne + Me, X, Z * W[B] * K, ee, Te);
    }
    if (e.restore(), Q.length) {
      let B = C(Q, fe, s * 0.9);
      e.save(), e.globalAlpha = Qe((r - y(z, 300)) / 400), T(B, fe, s / 2, de + R + fe * 1.5, 1.1, null), e.restore();
    }
  } else if (o === "group") {
    let z = Math.max(1, Math.min(5, O.length)), A = Math.min(s * 0.82, u * 0.6), q = A * 0.2, Y = A * 0.04, R = A * 0.06, ne = z * q + (z - 1) * Y + R * 2 + A * 0.04, Q = s / 2 - A / 2, fe = ta(t.a || ""), ve = u * 0.05, de = ne + (fe.length ? ve * 2.6 : 0), Ae = i / 2 - de / 2 + A * 0.04, ke = y(z, Math.min(l - 700, 500 + z * 420)), Te = ro((r - ke) / 420);
    e.save(), e.globalAlpha = Qe(r / 350), e.fillStyle = a.acc, e.globalAlpha *= 0.06 + 0.2 * Qe(Te), e.beginPath(), e.roundRect(Q, Ae, A, ne, u * 0.02), e.fill(), e.restore(), e.save(), e.globalAlpha = Qe(r / 350) * 0.7, e.strokeStyle = a.acc, e.lineWidth = Math.max(1.5, u * 3e-3), Te < 1 && e.setLineDash([u * 8e-3, u * 7e-3]), e.beginPath(), e.roundRect(Q, Ae, A, ne, u * 0.02), e.stroke(), e.restore();
    for (let Me = 0; Me < z; Me++) {
      let W = y(Me, 250 + Me * 420), B = Qe((r - W) / 380);
      if (B <= 0) continue;
      let H = Ae + R + A * 0.04 + Me * (q + Y);
      e.save(), e.globalAlpha = B, e.translate(0, (1 - B) * -q * 0.3), e.shadowColor = "rgba(0,0,0,.08)", e.shadowBlur = u * 0.015, $(Q + R, H, A - R * 2, q, v), e.shadowColor = "transparent";
      let K = q * 0.62, F = Q + R + q * 0.2;
      e.fillStyle = a.acc, e.globalAlpha = B * 0.16, e.beginPath(), e.roundRect(F, H + (q - K) / 2, K, K, K * 0.24), e.fill(), e.globalAlpha = B, $f(e, oh(O[Me], Me), F + K / 2, H + q / 2, K * 0.62, a.acc, 2.2), x(q * 0.24), e.fillStyle = w, e.textAlign = "left", e.fillText(m(O[Me]), F + K + q * 0.25, H + q / 2 + q * 0.02), e.restore();
    }
    if (t.b && Te > 0) {
      x(A * 0.05);
      let Me = e.measureText(m(t.b)).width + A * 0.08, W = A * 0.085, B = ls(Te);
      e.save(), e.translate(s / 2, Ae), e.scale(B, B), $(-Me / 2, -W / 2, Me, W, a.acc), e.fillStyle = a.accFg, e.textAlign = "center", e.fillText(m(t.b), 0, W * 0.04), e.restore();
    }
    if (fe.length) {
      let Me = C(fe, ve, s * 0.9);
      e.save(), e.globalAlpha = Qe((r - 200) / 400), T(Me, ve, s / 2, Ae + ne + ve * 1.6, 1.1, null), e.restore();
    }
  } else if (o === "bullets") {
    let z = Math.max(1, Math.min(6, O.length)), A = Math.min(s * 0.9, u * 0.84), q = A * 0.07, Y = Math.min(u * 0.042, A * 0.052), R = A - q * 2 - Y, ne = O.slice(0, z).map((I) => C(ta(I), Y, R)), Q = Y * 1.35, fe = Y * 0.55, ve = ne.reduce((I, V) => I + V.length * Q, 0) + (z - 1) * fe, de = ve + q * 1.6, Ae = ta(t.a || ""), ke = u * 0.055, Te = Ae.length ? ke * 2 : 0, Me = i / 2 - (de + Te) / 2 + Te, W = s / 2 - A / 2;
    Ae.length && (e.save(), e.globalAlpha = Qe(r / 300), T(C(Ae, ke, s * 0.9), ke, s / 2, Me - Te * 0.6, 1.1, null), e.restore());
    let B = Qe(r / 350), H = E(r / 650);
    e.save(), e.globalAlpha = B, e.translate(s / 2, Me + de / 2), e.scale(0.94 + 0.06 * H, 0.94 + 0.06 * H), e.translate(-s / 2, -(Me + de / 2)), e.shadowColor = "rgba(0,0,0,.25)", e.shadowBlur = u * 0.04, $(W, Me, A, de, p ? "#121214" : "rgba(255,255,255,.07)", A * 0.04), e.shadowColor = "transparent";
    let K = Me + q * 0.8 + Q / 2, F = w;
    for (let I = 0; I < z; I++) {
      let V = y(I, 300 + I * Math.max(500, (l - 800) / z)), X = 0;
      r >= V - 50 && (e.fillStyle = "#ffffff", x(Y), e.textAlign = "left", e.globalAlpha = B * Qe((r - V) / 200), e.fillText("\u2022", W + q, K));
      for (let Z of ne[I]) {
        let ee = W + q + Y;
        x(Y);
        let _ = e.measureText(" ").width;
        for (let oe of Z.toks) {
          let U = Qe((r - V - X * 55) / 180);
          X++, U > 0.01 && (x(Y, oe.acc), e.globalAlpha = B * U, e.fillStyle = oe.acc ? a.acc : p ? "#ffffff" : F, e.fillText(m(oe.w), ee, K)), ee += oe.ww + _;
        }
        K += Q;
      }
      K += fe;
    }
    e.restore();
  } else if (o === "tags") {
    let z = ta(t.a || ""), A = k(z, s * 0.6, i * 0.2, u * 0.065, 1.08, 3), q = A.L.length * A.px * 1.08, Y = Math.min(u * 0.36, s * 0.4), R = Math.min(i * 0.3, Y * (i > s * 1.2 ? 1.6 : 0.8));
    e.save(), e.globalAlpha = 0.35 * Qe(r / 600), e.strokeStyle = a.mute, e.lineWidth = Math.max(1, u * 2e-3), e.beginPath(), e.ellipse(s / 2, i / 2, Y * 1.15, R * 1.12, 0, 0, Math.PI * 2), e.stroke(), e.restore(), T(A.L, A.px, s / 2, i / 2 - q / 2 + A.px / 2, 1.08, (Q) => 120 + Q * 90);
    let ne = [[-0.62, -0.62], [0.6, -0.5], [0.66, 0.46], [-0.6, 0.56], [0.05, -0.95], [-0.05, 0.95]];
    O.slice(0, 6).forEach((Q, fe) => {
      let ve = y(fe, 400 + fe * 420), de = ro((r - ve) / 380);
      if (de <= 0) return;
      let [Ae, ke] = ne[fe], Te = u * 0.034, Me = Math.sin((r - ve) / 700 + fe) * u * 4e-3;
      x(Te);
      let W = e.measureText(m(Q)).width + Te * 1.6, B = Te * 2, H = s / 2 + Ae * Y, K = i / 2 + ke * R + Me, F = ls(de);
      e.save(), e.translate(H, K), e.scale(F, F), e.globalAlpha = ro(de * 2.5), $(-W / 2, -B / 2, W, B, a.acc), e.fillStyle = a.accFg, e.textAlign = "center", e.fillText(m(Q), 0, Te * 0.05), e.restore();
    });
  }
}
try {
  Ci(JSON.parse(localStorage.getItem("gc:brand") || "null"));
} catch {
}
var b = (e) => document.querySelector(e), G = (e, t, o) => Math.max(t, Math.min(o, e)), yu = (e) => new Promise((t) => setTimeout(t, e)), ze = (e) => String(e).replace(/[&<>"]/g, (t) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[t]), n = { file: null, handle: null, isAudio: false, W: 1080, H: 1920, dur: 0, fps: 30, caps: [], segs: [], style: { ...Uo, ...Jn[0].style }, presetId: Jn[0].id, accentLevel: "some", offset: 0, track: null, strip: null, out: { aspect: "source" }, shots: {}, ext: null, extFile: null, extHandle: null, extPeaks: null, camPeaks: null, clips: [], files: {}, mix: null, selAud: false, ptab: {}, broll: [], bfiles: {}, selBr: null, markers: [], music: null, musicFile: null, musicHandle: null, musicPeaks: null, musicDur: 0, selMus: false, edit: { zoom: false, zoomAmt: 1.06, gapMin: 600, hook: { on: false, text: "", secs: 3, size: 74, posY: 0.16, look: "glass", font: "Plus Jakarta Bold", upper: false }, wm: { on: false, text: localStorage.getItem("gc:handle") || "@", pos: "br", size: 34, opacity: 0.7, style: "plain" } }, sel: -1, selSeg: -1, peaks: null, media: null, lastBox: null, dirty: true, history: [], future: [], posTouched: false };
window.__selBr = (e, t) => Ve(e, t);
window.__ax = () => Ne;
window.__setBoost = () => cd();
window.__x = { zoomRect: Jl, ease: wo, hitTL: (e, t) => Gs(e, t), o2x: (e) => me(e), rows: () => Ht() };
window.__cards = { renderCard: ds, CARD_SAMPLE: cs, PREMIUM_TPLS: lo, renderIcon: xi };
window.__snd = () => ({ autoSounds: Y0, sfxEvents: Ln, openPtype: td, setPtype: ed, clearSounds: N0 });
window.__addZoomOut = (e) => Rn(e);
window.__addZoom = () => On();
window.__cs = n;
window.__changed = (e) => Pe(e);
window.__reactT = (e, t) => Nc(e, t, ye(e), Yc());
window.__newCard = (e, t, o) => {
  let a = Us(e, t, o, "fill");
  return a.auto = false, n.broll.push(a), g.dirty = true, n.dirty = true, L(), a.id;
};
window.__beats = (e) => {
  let t = n.broll.find((o) => o.id === e);
  return d0(t, ye(t));
};
function P(e, t = 2600) {
  let o = b("#toast");
  o.textContent = e, o.classList.add("show"), clearTimeout(P._t), P._t = setTimeout(() => o.classList.remove("show"), t);
}
var it = (e) => {
  e = Math.max(0, e || 0);
  let t = e / 1e3, o = Math.floor(t / 60);
  return `${o}:${(t - o * 60).toFixed(2).padStart(5, "0")}`;
}, le = () => n.media ? n.media.currentTime * 1e3 : 0, Go = (e) => e - n.offset, xe = () => ri(n.segs), et = (e) => pe(n.segs, e + n.offset), bs = (e) => Xe(n.segs, e) - n.offset, Ws = (e) => pe(n.segs, e + n.offset - 1) + 1;
function Ys(e) {
  let t = e.words, o = t.findIndex((c) => !c.cut);
  o < 0 && (o = 0);
  let a = t[o], s = et(o === 0 ? e.start : a.start), i = a, r = s;
  for (let c = o + 1; c < t.length; c++) {
    let d = t[c];
    if (d.cut) continue;
    let f = et(d.start), u = r + (d.start - i.start);
    if (Math.abs(f - u) > 120) break;
    i = d, r = f;
  }
  let l = Ws(i === t[t.length - 1] ? e.end : i.end);
  return (l < s + 40 || l - s > e.end - e.start + 200) && (l = r + Math.max(80, i.end - i.start)), [s, l];
}
function ir(e, t) {
  let o = document.createElement("a");
  o.href = URL.createObjectURL(e), o.download = t, o.click(), setTimeout(() => URL.revokeObjectURL(o.href), 6e4);
}
var En = () => n.file ? n.file.name.replace(/\.[^.]+$/, "") : "video", go = (e, t) => new Promise((o, a) => {
  let s = () => {
    e.removeEventListener("error", i), o();
  }, i = () => {
    e.removeEventListener(t, s), a(new Error("This file could not be opened. Try an MP4 or MOV."));
  };
  e.addEventListener(t, s, { once: true }), e.addEventListener("error", i, { once: true });
}), Sn = () => localStorage.getItem("cs:key") || "", bu = () => n.W / n.H, rh = { "9:16": 9 / 16, "4:5": 4 / 5, "1:1": 1, "16:9": 16 / 9 }, po = () => rh[n.out.aspect] || bu(), Ei = (e, t) => {
  let o = 0;
  for (let a = 0; a < e.length; a++) t >= e[a].base && (o = a);
  return o;
}, ct = (e) => Ei(n.clips, e), Tl = (e) => {
  let t = n.clips[e];
  return t && t.W ? t.W / t.H : n.W / n.H;
}, wn = () => Tl(ct(le())), ut = (e) => e && n.files[e.id] ? n.files[e.id].file : null, lt = (e) => e && e.off || 0, Ns = () => n.clips.length ? n.clips.map((e) => ({ start: e.base, end: e.base + e.dur })) : md(n.dur), lh = 0, ch = () => {
  let e;
  do
    e = "c" + lh++;
  while (n.clips.some((t) => t.id === e));
  return e;
};
function Pn() {
  let e = 0;
  for (let t of n.clips) t.base = e, e += t.dur;
  n.dur = e;
}
function Vl(e) {
  if (n.clips.length < 2) return e;
  let t = [];
  for (let o of e) {
    let a = true;
    for (let s of n.clips) {
      let i = Math.max(o.start, s.base), r = Math.min(o.end, s.base + s.dur);
      r - i > 1 && (t.push(a ? { ...o, start: i, end: r } : { ...o, fx: o.fx ? { ...o.fx } : void 0, start: i, end: r }), a = false);
    }
  }
  return t.length ? t : e;
}
var Ja = 45, $a = (e, t) => ({ x: 0, y: 0, z: 1, ...Rr(e, t) || {} }), Cn = (e, t) => e && e.kf ? e.kf.findIndex((o) => Math.abs(o.t - t) <= Ja) : -1;
function Xl(e, t, o) {
  if (e.kf && e.kf.length) {
    let a = Cn(e, t);
    a < 0 && (e.kf.push({ ...$a(e, t), t: Math.round(t), ease: "smooth" }), e.kf.sort((s, i) => s.t - i.t), a = Cn(e, t)), Object.assign(e.kf[a], o);
  } else e.adj = { ...$a(e, t), ...o };
}
function dh(e, t) {
  let o = $a(e, t);
  !e.kf || !e.kf.length ? (e.kf = [{ t: Math.round(t), x: o.x, y: o.y, z: o.z, ease: "smooth" }], delete e.adj) : Cn(e, t) < 0 && (e.kf.push({ t: Math.round(t), x: o.x, y: o.y, z: o.z, ease: "smooth" }), e.kf.sort((a, s) => a.t - s.t));
}
function fh(e, t, o) {
  let a = li.find((l) => l.id === t);
  if (!a) return;
  let s = e.start + 1, i = e.end - 1;
  o = G(o, s, Math.max(s, i - 400));
  let r = $a(e, a.at === "here" ? o : s);
  delete r.t, delete r.ease, e.kf = a.make(s, i, o, { x: r.x, y: r.y, z: r.z }).map((l) => ({ ...l, t: Math.round(G(l.t, s, i)) })), delete e.adj, e.fx && e.fx.move !== "follow" && e.fx.move !== "board" && (e.fx = void 0);
}
var uh = (e, t) => Jl(Kn(e, n.segs, n.track, t, n.shots, Tl(ct(e)), po()), pe(n.segs, e), n.broll, t && t !== 1 ? () => Kn(e, n.segs, n.track, 1, n.shots, Tl(ct(e)), po()) : null);
function Jl(e, t, o = n.broll, a = null) {
  let s = null;
  for (let k of o) {
    if (k.kind !== "zoom" || k.hidden) continue;
    let $ = ye(k);
    if (!(t < $ || t >= $ + k.dur)) {
      if (n.selBr === k.id && n.media && n.media.paused && o === n.broll) return e;
      (!s || Le(k) >= Le(s)) && (s = k);
    }
  }
  if (!s) return e;
  a && (e = a());
  let i = s.zoom, r = ye(s), l = t - r, c = i.mode || (i.out === false ? "in" : "inout"), d = i.style === "snappy" ? "snappy" : i.feel || "smooth", f = Math.max(1, Math.min(i.ease ?? 700, c === "inout" ? s.dur / 2 : s.dur)), u;
  i.hold ? u = 1 : c === "in" ? u = wo(d, l / f) : c === "out" ? u = 1 - wo(d, l / f) : u = Math.min(wo(d, l / f), wo(d === "snappy" ? "smooth" : d, (s.dur - l) / f));
  let h = Math.max(1.0001, i.z || 1.6), p = i.drift === false || c === "out" ? 0 : 0.03 * wo("smooth", Math.max(0, (l - f) / Math.max(1, s.dur - f * (c === "inout" ? 2 : 1)))) * Math.min(1, u), m = 1 / h, y = Math.max(0, Math.min(1 - m, (i.x ?? 0.5) - m / 2)), v = Math.max(0, Math.min(1 - m, (i.y ?? 0.5) - m / 2)), w = y / (1 - m), x = v / (1 - m), C = Math.exp(Math.log(h) * u) * (1 + p), T = 1 / C;
  return { ...e, x: e.x + w * (1 - T) * e.w, y: e.y + x * (1 - T) * e.h, w: e.w * T, h: e.h * T };
}
function $o(e = "orig") {
  let t = po(), o, a;
  return e === "orig" ? t <= bu() ? (a = n.H, o = a * t) : (o = n.W, a = o / t) : t <= 1 ? (o = +e, a = o / t) : (a = +e, o = a * t), { W: Math.round(o / 2) * 2, H: Math.round(a / 2) * 2 };
}
var _o = /* @__PURE__ */ (() => {
  let e, t = () => e || (e = new Promise((a, s) => {
    let i = indexedDB.open("cs-recent", 1);
    i.onupgradeneeded = () => i.result.createObjectStore("r"), i.onsuccess = () => a(i.result), i.onerror = () => s(i.error);
  })), o = async (a, s) => {
    let i = await t();
    return new Promise((r, l) => {
      let c = i.transaction("r", a), d = s(c.objectStore("r"));
      c.oncomplete = () => r(d && d.result), c.onerror = () => l(c.error);
    });
  };
  return { get: (a) => o("readonly", (s) => s.get(a)), put: (a, s) => o("readwrite", (i) => i.put(s, a)), all: () => o("readonly", (a) => a.getAll()), del: (a) => o("readwrite", (s) => s.delete(a)) };
})();
async function Zl() {
  let e = [];
  try {
    e = (await _o.all() || []).sort((a, s) => s.when - a.when).slice(0, 12);
  } catch {
    return;
  }
  let t = b("#recentBox"), o = b("#recentList");
  t.classList.toggle("hidden", !e.length), b("#homeEmpty").classList.toggle("hidden", !!e.length), o.innerHTML = "";
  for (let a of e) {
    let s = document.createElement("button");
    s.className = "rcard";
    let i = a.outDur || a.dur;
    s.innerHTML = `<div class="rthumb">${a.thumb ? `<img src="${a.thumb}" alt="">` : '<svg viewBox="0 0 24 24"><path d="M9 18V5l12-2v13M9 18a3 3 0 11-6 0 3 3 0 016 0zm12-2a3 3 0 11-6 0 3 3 0 016 0z"/></svg>'}${i ? `<em>${it(i).replace(/\.\d+$/, "")}</em>` : ""}</div>
      <b title="${ze(a.name)}">${ze(a.name)}</b><span>${new Date(a.when).toLocaleDateString(void 0, { day: "numeric", month: "short" })}</span><i class="rdel" title="Remove from Recent">\xD7</i>`, s.onclick = async (r) => {
      if (r.target.classList.contains("rdel")) {
        r.stopPropagation(), await _o.del(a.key), Zl();
        return;
      }
      try {
        if (!a.handle) return b("#fileIn").click();
        if (await a.handle.queryPermission({ mode: "read" }) !== "granted" && await a.handle.requestPermission({ mode: "read" }) !== "granted") return;
        zn(await a.handle.getFile(), a.handle);
      } catch {
        P("That file has moved or been deleted. Open it again."), _o.del(a.key), s.remove();
      }
    }, o.appendChild(s);
  }
}
async function vu() {
  if (!(n.isAudio || !La.src)) try {
    let e = document.createElement("video");
    e.muted = true, e.preload = "auto", e.src = La.src, await go(e, "loadeddata"), e.currentTime = Math.min(Math.max(0.5, e.duration / 3), e.duration - 0.1), await go(e, "seeked");
    let t = document.createElement("canvas"), o = 360;
    t.height = o, t.width = Math.round(o * n.W / n.H), t.getContext("2d").drawImage(e, 0, 0, t.width, t.height), n.thumb = t.toDataURL("image/jpeg", 0.72), e.removeAttribute("src"), e.load(), L();
  } catch (e) {
    console.warn("thumb", e);
  }
}
async function* rr(e, t) {
  let o = /* @__PURE__ */ new Map();
  e.forEach((a, s) => {
    let i = ct(a);
    o.has(i) || o.set(i, []), o.get(i).push(s);
  });
  for (let [a, s] of o) {
    let i = n.clips[a], r = (document.body.classList.contains("m") && n.files[i.id] && n.files[i.id].proxyFile) || ut(i);
    if (!r) {
      for (let h of s) yield { i: h, canvas: null };
      continue;
    }
    let l = new Ro({ source: new Do(r), formats: Ho }), c = await l.getPrimaryVideoTrack();
    if (!c) continue;
    let d = Math.max(0, await l.getFirstTimestamp()), f = new uu(c, t), u = 0;
    for await (let h of f.canvasesAtTimestamps(s.map((p) => d + (G(e[p] - i.base, 0, i.dur - 40) + lt(i)) / 1e3))) yield { i: s[u++], canvas: h ? h.canvas : null };
  }
}
async function tn() {
  if (document.body.classList.contains("m") && !n.isAudio && vn.on && n.clips.some((c) => { const fe = n.files[c.id]; return fe && fe.file && !fe.proxyFile && !fe.proxyFailed && Fg(c, fe.file); })) { clearTimeout(tn._w); tn._w = setTimeout(tn, 2500); return; }
  if (!(n.isAudio || !n.file)) try {
    let e = Math.max(500, n.dur / 300), t = [];
    for (let s = 0; s < n.dur; s += e) t.push(s);
    let o = n.strip = { step: e, imgs: [] }, a = 0;
    for await (let { i: s, canvas: i } of rr(t, { height: 120, fit: "contain" })) {
      if (n.strip !== o) return;
      o.imgs[s] = i ? await createImageBitmap(i) : null, ++a % 8 === 0 && (g.dirty = true);
    }
    g.dirty = true;
  } catch (e) {
    console.warn("filmstrip", e);
  }
}
var Af = 96;
function ph(e, t) {
  let o = e.map(() => null), a = /* @__PURE__ */ new Map();
  e.forEach((s, i) => {
    if (!t[i]) return;
    let r = ct(s);
    a.has(r) || a.set(r, []), a.get(r).push(i);
  });
  for (let s of a.values()) {
    if (s.length < 8) continue;
    let { w: i, h: r } = t[s[0]], l = i * r, c = s.filter((u, h) => h % Math.max(1, Math.floor(s.length / 160)) === 0).filter((u) => t[u].w === i && t[u].h === r), d = new Uint8Array(l), f = new Uint8Array(c.length);
    for (let u = 0; u < l; u++) {
      for (let h = 0; h < c.length; h++) f[h] = t[c[h]].g[u];
      f.sort(), d[u] = f[f.length >> 1];
    }
    for (let u of s) {
      let h = t[u];
      if (h.w !== i || h.h !== r) continue;
      let p = new Uint16Array(i), m = 0;
      for (let M = 0; M < r; M++) for (let E = 0; E < i; E++) {
        let O = M * i + E;
        Math.abs(h.g[O] - d[O]) > 30 && (p[E]++, m++);
      }
      if (m < l * 0.01 || m > l * 0.6) continue;
      let y = null, v = -1, w = 0, x = 0, C = (M) => {
        v >= 0 && (!y || x > y.sum) && (y = { a: v, b: M, sum: x }), v = -1, x = 0, w = 0;
      };
      for (let M = 0; M < i; M++) p[M] > r * 0.08 ? (v < 0 && (v = M), x += p[M], w = 0) : v >= 0 && ++w > 3 && C(M - w);
      if (C(i - 1), !y || y.sum < l * 8e-3) continue;
      let T = 0, k = 0;
      for (let M = y.a; M <= y.b; M++) T += M * p[M], k += p[M];
      let $ = r;
      for (let M = 0; M < r && $ === r; M++) {
        let E = 0;
        for (let O = y.a; O <= y.b; O++) Math.abs(h.g[M * i + O] - d[M * i + O]) > 30 && E++;
        E > Math.max(2, (y.b - y.a + 1) * 0.15) && ($ = M);
      }
      o[u] = { x: (T / k + 0.5) / i, top: $ / r };
    }
  }
  return o;
}
function hh(e, t) {
  let o = [], a = [];
  if (e.forEach((c, d) => {
    let f = t[d];
    c && f && (o.push(c.x - f.x), a.push(c.y - f.top));
  }), o.length < 3) return 0;
  let s = (c) => (c.sort((d, f) => d - f), c[c.length >> 1]), i = s(o), r = s(a), l = 0;
  return e.forEach((c, d) => {
    let f = t[d];
    !c && f && (e[d] = { x: Math.max(0, Math.min(1, f.x + i)), y: Math.max(0, Math.min(1, f.top + r)) }, l++);
  }), l;
}
async function wu() {
  if (n.isAudio) return false;
  yo("Finding you in the video", "This runs once per video and stays saved. Keep this tab open."), bo = performance.now();
  let e = false;
  Fo = () => {
    e = true;
  };
  try {
    let t = await import(new URL("vendor/face-api.esm.js", location.href).href);
    await t.tf.ready(), await t.nets.ssdMobilenetv1.loadFromUri(new URL("models", location.href).href);
    let o = 4, a = [];
    for (let v = 0; v < n.dur; v += 1e3 / o) a.push(v);
    let s = document.createElement("canvas"), i = s.getContext("2d", { willReadFrequently: true }), r = new t.SsdMobilenetv1Options({ minConfidence: 0.4 }), l = a.map(() => null), c = 0, d = 0, f = document.createElement("canvas"), u = f.getContext("2d", { willReadFrequently: true }), h = a.map(() => null);
    for await (let { i: v, canvas: w } of rr(a, { width: 480 })) {
      if (e) break;
      if (d++, !w) continue;
      s.width = w.width, s.height = w.height, i.drawImage(w, 0, 0), f.width = Af, f.height = Math.max(8, Math.round(Af * w.height / w.width)), u.drawImage(w, 0, 0, f.width, f.height);
      {
        let T = u.getImageData(0, 0, f.width, f.height).data, k = new Uint8Array(f.width * f.height);
        for (let $ = 0; $ < k.length; $++) k[$] = T[$ * 4] * 77 + T[$ * 4 + 1] * 150 + T[$ * 4 + 2] * 29 >> 8;
        h[v] = { g: k, w: f.width, h: f.height };
      }
      let C = (await t.detectAllFaces(s, r)).filter((T) => T.box.width < s.width * 0.7 && T.box.x > -T.box.width * 0.3).sort((T, k) => k.box.area - T.box.area)[0];
      C && (c++, l[v] = { x: (C.box.x + C.box.width / 2) / s.width, y: (C.box.y + C.box.height * 0.5) / s.height }), Pt(d / a.length);
    }
    if (e) return false;
    let p = ph(a, h), m = hh(l, p);
    if (c < 3 && p.filter(Boolean).length > l.length * 0.3 && p.forEach((v, w) => {
      v && !l[w] && (l[w] = { x: v.x, y: Math.min(1, v.top + 0.08) }, m++);
    }), c + m < Math.max(2, l.length * 0.1)) return Nt(), alert("I could not find you clearly enough in this video to follow you."), false;
    n.track = Hr(l, o, 0.9);
    let y = p.map((v) => v ? { x: v.x, y: 0 } : null);
    return y.filter(Boolean).length > l.length * 0.2 && (n.track.bx = Hr(y, o, 0.7).x), n.track.v = 2, L(), m > 3 && P(`Following you, including ${Math.round(m / o)} s where your face was turned away.`, 4e3), true;
  } catch (t) {
    return console.error(t), alert("Follow me could not start: " + (t.message || t)), false;
  } finally {
    Nt();
  }
}
var Tn = () => JSON.stringify({ grps: n.grps || {}, sfx: n.sfx, capSfx: n.capSfx, music: n.music, markers: n.markers, broll: n.broll, mix: n.mix, clips: n.clips, ext: n.ext, out: n.out, shots: n.shots, caps: n.caps, segs: n.segs, style: n.style, presetId: n.presetId, accentLevel: n.accentLevel, offset: n.offset, edit: n.edit }), qo = null, Fa = null;
function lr() {
  clearTimeout(Fa), Fa = null;
  let e = Tn();
  if (qo == null) {
    qo = e;
    return;
  }
  e !== qo && (n.history.push(qo), n.history.length > 100 && n.history.shift(), n.future = [], qo = e, Vt());
}
function xu() {
  n.history = [], n.future = [], clearTimeout(Fa), Fa = null, qo = Tn(), Vt();
}
function S() {
  lr();
}
var ho = () => {
};
function ku(e) {
  let t = JSON.parse(e);
  if (t.clips && t.clips.length) {
    let o = n.clips;
    n.clips = t.clips, o.map((a) => a.id).join() !== n.clips.map((a) => a.id).join() && Uc(o);
  }
  n.caps = t.caps, n.segs = t.segs, n.lastSegs = t.segs.map((o) => ({ start: o.start, end: o.end })), n.style = { ...Uo, ...t.style }, n.presetId = t.presetId, n.accentLevel = t.accentLevel, n.offset = t.offset || 0, n.edit = { ...n.edit, ...t.edit, hook: { ...n.edit.hook, ...t.edit.hook || {} }, wm: { ...n.edit.wm, ...t.edit.wm || {} } }, n.out = t.out || { aspect: "source" }, n.shots = t.shots || {}, Oa(), n.ext = t.ext || null, t.mix && (n.mix = t.mix), Ra(), t.markers && (n.markers = t.markers), t.sfx && (n.sfx = t.sfx), t.capSfx && (n.capSfx = t.capSfx), n.grps = t.grps || {}, "music" in t && (n.music = t.music, n.music || (n.selMus = false), Mr()), t.broll && (n.broll = t.broll, n.selBr && !n.broll.some((o) => o.id === n.selBr) && (n.selBr = null), g.dirty = true, mt()), n.sel >= n.caps.length && (n.sel = -1), n.selSeg >= n.segs.length && (n.selSeg = -1), on(), br(), pc(), Pe({ structure: true, style: true, cuts: true });
}
function js() {
  lr(), n.history.length && (n.future.push(qo || Tn()), ku(n.history.splice(-1, 1)[0]), clearTimeout(Fa), qo = Tn(), Vt(), ie());
}
function $n() {
  lr(), n.future.length && (n.history.push(qo || Tn()), ku(n.future.pop()), clearTimeout(Fa), qo = Tn(), Vt(), ie());
}
function Vt() {
  b("#undoBtn").disabled = b("#tUndo").disabled = !n.history.length, b("#redoBtn").disabled = b("#tRedo").disabled = !n.future.length;
}
var Ba = () => n.file ? `cs2:${n.file.name}:${n.file.size}` : null, Lf;
function L() {
  Xm(), clearTimeout(Fa), Fa = setTimeout(lr, 400), clearTimeout(Lf), Lf = setTimeout(() => {
    let e = Ba();
    if (e) {
      try {
        localStorage.setItem(e, JSON.stringify({ v: 6, grps: n.grps || {}, sfx: n.sfx, capSfx: n.capSfx, ptype: n.ptype || null, tls: n.tls.map((t) => t.id === n.tlCur ? { id: t.id, name: t.name } : t), tlCur: n.tlCur, locks: n.locks, layerHide: n.layerHide, music: n.music, markers: n.markers, broll: n.broll, capHidden: !!n.capHidden, mix: n.mix, clips: n.clips, ext: n.ext, out: n.out, shots: n.shots, track: n.track, caps: n.caps, segs: n.segs, style: n.style, presetId: n.presetId, accentLevel: n.accentLevel, offset: n.offset, edit: n.edit }));
      } catch (t) {
        console.warn("save failed", t);
      }
      _o.put(e, { key: e, name: n.file.name, when: Date.now(), handle: n.handle || null, extHandle: n.ext && n.extHandle || null, clipHandles: { ...n.oldH.clip, ...Object.fromEntries(Object.entries(n.files).filter(([, t]) => t.handle).map(([t, o]) => [t, o.handle])) }, musicHandle: n.music && n.musicHandle || null, brollHandles: { ...n.oldH.br, ...Object.fromEntries(Object.entries(n.bfiles).filter(([, t]) => t.handle).map(([t, o]) => [t, o.handle])) }, thumb: n.thumb || null, dur: n.dur, outDur: xe() }).catch(() => {
      });
    }
  }, 400);
}
function $l(e) {
  if (n.sfx = e.sfx || { mute: false, db: 0 }, n.capSfx = e.capSfx || { mode: "off", id: "tick", db: -10, pitch: 1, tone: 0 }, n.ptype = e.ptype || null, n.tls = e.tls && e.tls.length ? e.tls : [{ id: "t1", name: "Timeline 1" }], n.tlCur = n.tls.some((t) => t.id === e.tlCur) ? e.tlCur : n.tls[0].id, n.oldH = { clip: {}, br: {} }, _o.get(Ba()).then((t) => {
    t && (n.oldH = { clip: { ...t.clipHandles || {} }, br: { ...t.brollHandles || {} } });
  }).catch(() => {
  }), n.ext = e.ext || null, n.extFile = null, n.extHandle = null, n.extPeaks = null, n.mix = { ...M0(), ...e.mix || {} }, n.grps = e.grps || {}, n.capHidden = !!e.capHidden, n.broll = e.broll || [], n.selBr = null, n.markers = e.markers || [], n.locks = e.locks || {}, n.layerHide = e.layerHide || {}, n.music = e.music || null, n.musicFile = null, n.selMus = false, !e.mix && n.ext) {
    let t = n.ext.camVol || 0, o = n.ext.vol ?? 1;
    n.mix.camMute = !(t > 0), t > 0 && (n.mix.camDb = 20 * Math.log10(t)), o > 0 && o !== 1 && (n.mix.micDb = 20 * Math.log10(o));
  }
  if (n.ext && !n.ext.offs && (n.ext.offs = { [n.clips[0].id]: n.ext.off || 0 }, n.ext.txOffs = n.ext.txOff != null ? { [n.clips[0].id]: n.ext.txOff } : {}), e.clips && e.clips.length > 1) {
    let t = n.clips[0];
    n.clips = e.clips.map((s) => ({ ...s }));
    let o = n.clips.find((s) => s.name === t.name && s.size === t.size) || n.clips[0], a = n.files[t.id];
    delete n.files[t.id], n.files[o.id] = a, He.cur = o.id, o.dur = t.dur, o.W = t.W, o.H = t.H, Pn();
    for (let s of n.clips) s !== o && oc(s.id);
  } else e.clips && e.clips[0] ? n.clips[0].tx = e.clips[0].tx : n.clips[0].tx = !!(e.caps && e.caps.length);
  n.track = e.track || null, n.out = e.out || { aspect: "source" }, n.shots = e.shots || {}, n.caps = At(e.caps || []), n.segs = Vl(e.segs && e.segs.length ? e.segs : Ns()), n.lastSegs = n.segs.map((t) => ({ start: t.start, end: t.end })), n.style = { ...Uo, ...e.style || {} }, n.style.punctV || (n.style.punct === "clean" && (n.style.punct = "stops"), n.style.punctV = 2), n.presetId = e.presetId || null, n.accentLevel = e.accentLevel || "some", n.offset = e.offset || 0, n.edit = { ...n.edit, ...e.edit || {}, hook: { ...n.edit.hook, ...(e.edit || {}).hook || {} }, wm: { ...n.edit.wm, ...(e.edit || {}).wm || {} } };
}
function Pe({ structure: e = false, style: t = false, timing: o = false, cuts: a = false } = {}) {
  (a || e) && kt(), n.speech = null, (a || e) && (n.segs = Vl(n.segs)), (a || e) && n.lastSegs && JSON.stringify(n.lastSegs) !== JSON.stringify(n.segs) && Km(n.lastSegs), n.lastSegs = n.segs.map((s) => ({ start: s.start, end: s.end })), a && Gn(n.caps, n.segs), (e || t || a) && We(), n.dirty = true, g.dirty = true, t && (ht(), qi(), Bo(n.style).then(() => {
    We(), n.dirty = true;
  })), (e || a) && qu(), (e || o || a) && ie(), b("#capChip").textContent = n.caps.length ? `${n.caps.length} captions \xB7 ${it(xe()).replace(/\.\d+$/, "")}` : "", b("#tDur").textContent = "/ " + it(xe()), L();
}
var Za = b("#drop");
Za.addEventListener("dragover", (e) => {
  e.preventDefault(), Za.classList.add("over");
});
Za.addEventListener("dragleave", () => Za.classList.remove("over"));
function Mu(e) {
  let t = [...e.dataTransfer.files || []], a = [...e.dataTransfer.items || []].filter((s) => s.kind === "file").map((s) => {
    try {
      return s.getAsFileSystemHandle ? s.getAsFileSystemHandle().catch(() => null) : null;
    } catch {
      return null;
    }
  });
  return { files: t, handles: Promise.all(a) };
}
async function Su(e) {
  let t = await e.handles;
  if (!t.some((a) => a && a.kind === "directory")) return null;
  let o = [];
  for (let a of t) a && (a.kind === "directory" ? await Gc(a, a.name + "/", o) : _c.test(a.name) && o.push({ path: a.name, f: await a.getFile(), h: a }));
  return o.sort(Yl);
}
Za.addEventListener("drop", async (e) => {
  e.preventDefault(), Za.classList.remove("over");
  let t = Mu(e);
  {
    let s = await Su(t);
    if (s) return Os(s);
  }
  let o = await t.handles, a = t.files.map((s, i) => ({ f: s, h: o[i] && o[i].kind === "file" ? o[i] : null }));
  if (a.length > 1) return Os(a);
  a[0] && zn(a[0].f, a[0].h);
});
Za.addEventListener("click", async (e) => {
  if (window.showOpenFilePicker) {
    e.preventDefault();
    try {
      let t = await window.showOpenFilePicker({ multiple: true, types: [{ description: "Video or audio", accept: { "video/*": [".mp4", ".mov", ".m4v", ".webm", ".mkv"], "audio/*": [".mp3", ".wav", ".m4a", ".aac"] } }] }), o = await Promise.all(t.map(async (a) => ({ f: await a.getFile(), h: a })));
      o.length > 1 ? Os(ld(o)) : zn(o[0].f, o[0].h);
    } catch {
    }
  }
});
b("#fileIn").addEventListener("change", (e) => {
  let t = [...e.target.files];
  e.target.value = "", t.length > 1 ? Os(ld(t.map((o) => ({ f: o, h: null })))) : t[0] && zn(t[0], null);
});
function Fl(e, t, o = "") {
  b("#homeModal").classList.remove("hidden"), b("#introProg").classList.remove("hidden"), b("#introStep").textContent = e, b("#introBar").style.width = (t ?? 0) + "%", b("#introSub").textContent = o, b("#introRing").style.strokeDashoffset = 125.7 * (1 - (t ?? 0) / 100);
}
function Ql(e) {
  b("#introProg").classList.add("hidden"), b("#homeModal").classList.remove("hidden"), b("#introErr").innerHTML = ze(e) + '<br><button class="ghost sm" id="errOk" style="margin-top:12px">OK</button>', b("#errOk").onclick = () => {
    b("#homeModal").classList.add("hidden"), b("#introErr").textContent = "", Zl();
  };
}
{
  let e = (/* @__PURE__ */ new Date()).getHours();
  b("#homeHello").textContent = e < 12 ? "Good morning, Genie" : e < 17 ? "Good afternoon, Genie" : "Good evening, Genie";
  let t = b("#splash"), o = () => {
    t.isConnected && (t.classList.add("out"), setTimeout(() => t.remove(), 520));
  }, a = false;
  try {
    a = sessionStorage.getItem("gc:splash") === "1", sessionStorage.setItem("gc:splash", "1");
  } catch {
  }
  a || navigator.webdriver ? t.remove() : (t.onclick = o, setTimeout(o, 1350));
}
async function zn(e, t) {
  b("#introErr").textContent = "", b("#savedBox").classList.add("hidden"), n.file = e, n.handle = t, n.camPeaks = null, n.peaks = null, n.isAudio = /^audio\//.test(e.type) || /\.(mp3|wav|m4a|aac|ogg|flac|opus)$/i.test(e.name), b("#fileChip").textContent = e.name;
  let o = URL.createObjectURL(e);
  try {
    if (Fl("Opening your file", 4), n.isAudio) {
      let s = b("#audio");
      s.src = o, await go(s, "loadedmetadata"), n.media = s, n.W = 1080, n.H = 1920, n.dur = s.duration * 1e3, b("#video").classList.add("hidden"), n.clips = [{ id: "c0", name: e.name, size: e.size, dur: n.dur, W: n.W, H: n.H, base: 0 }], n.files = { c0: { file: e, handle: t } };
    } else {
      let s = b("#video");
      s.src = o, await go(s, "loadedmetadata"), n.media = He, n.W = s.videoWidth || 1080, n.H = s.videoHeight || 1920, n.dur = s.duration * 1e3, n.clips = [{ id: "c0", name: e.name, size: e.size, dur: n.dur, W: n.W, H: n.H, base: 0 }], n.files = { c0: { file: e, handle: t, el: s } }, He.cur = "c0", mh(e);
    }
  } catch (s) {
    Ql(s.message || "That file could not be opened.");
    return;
  }
  n.segs = Ns();
  let a = localStorage.getItem(Ba());
  if (a) {
    b("#introProg").classList.add("hidden"), $l(JSON.parse(a)), zi(), Aa(), n.clips.some((s) => !ut(s)) && Xi(true), window.__keepResumeDialog && (b("#introProg").classList.add("hidden"), b("#savedBox").classList.remove("hidden"), b("#useSaved").onclick = () => {
      b("#savedBox").classList.add("hidden"), $l(JSON.parse(a)), zi(), Aa(), n.clips.some((s) => !ut(s)) && Xi(true);
    }, b("#redoTx").onclick = () => {
      b("#savedBox").classList.add("hidden"), Ef();
    }, b("#homeModal").classList.remove("hidden"));
    return;
  }
  Ef();
}
function Ef() {
  if (n.grps = {}, n.sfx = { mute: false, db: 0 }, n.capSfx = { mode: "off", id: "tick", db: -10, pitch: 1, tone: 0 }, n.ptype = null, n.tls = [{ id: "t1", name: "Timeline 1" }], n.tlCur = "t1", n.oldH = { clip: {}, br: {} }, n.mix = M0(), n.broll = [], n.selBr = null, n.markers = [], n.locks = {}, n.music = null, n.musicFile = null, n.selMus = false, n.ext = null, n.extFile = null, n.extHandle = null, n.extPeaks = null, n.caps = [], n.segs = Ns(), n.track = null, n.shots = {}, n.sel = -1, n.selSeg = -1, n.out = { aspect: !n.isAudio && n.W > n.H * 1.2 ? "9:16" : "source" }, n.blankStart) {
    let e = n.blankStart;
    n.blankStart = null, n.out = { aspect: e.aspect }, n.blank = true, zi(), Aa(), L(), setTimeout(() => {
      if (e.ptype) ed(e.ptype, true);
      else {
        let t = document.querySelector(`#aspectSeg [data-v="${e.aspect}"]`);
        t && t.click();
      }
      Hs(), P("Blank timeline ready. Add clips from the Media tab, or text and cards from the Text tab. Drag the end of the black clip to change the length.", 6e3);
    }, 300);
    return;
  }
  zi(), Aa(), L(), setTimeout(() => {
    Hs(), td();
  }, 300), n.out.aspect === "9:16" && P("Landscape video: set to a 9:16 frame. Change it or mark your shots in the Shots tab.", 5e3);
}
async function mh(e) {
  try {
    let t = await new Ro({ source: new Do(e), formats: Ho }).getPrimaryVideoTrack();
    if (!t) return;
    let o = (await t.computePacketStats(90)).averagePacketRate;
    n.fps = [23.976, 24, 25, 29.97, 30, 48, 50, 59.94, 60].reduce((a, s) => Math.abs(s - o) < Math.abs(a - o) ? s : a, 30);
  } catch (t) {
    console.warn("fps", t);
  }
}
async function ec(e, t) {
  let o = new Ro({ source: new Do(e), formats: Ho });
  if (!await o.getPrimaryAudioTrack()) throw new Error("This video has no sound, so there is nothing to transcribe.");
  let a = new Ds({ format: new qs({ fastStart: "in-memory" }), target: new sr() }), s = await fu.init({ input: o, output: a, video: { discard: true }, showWarnings: false });
  return s.isValid ? (s.onProgress = (i) => t && t(i), await s.execute(), new Blob([a.target.buffer], { type: "audio/mp4" })) : null;
}
async function tc(e) {
  if (e.size > 4e8) return null;
  let t = new AudioContext();
  try {
    let o = await t.decodeAudioData(await e.arrayBuffer()), a = o.getChannelData(0), s = 200, i = o.sampleRate / s, r = Math.ceil(a.length / i), l = new Float32Array(r), c = 1e-4;
    for (let d = 0; d < r; d++) {
      let f = 0, u = Math.floor(d * i), h = Math.min(a.length, Math.floor((d + 1) * i));
      for (let p = u; p < h; p += 2) {
        let m = Math.abs(a[p]);
        m > f && (f = m);
      }
      l[d] = f, f > c && (c = f);
    }
    for (let d = 0; d < r; d++) l[d] = Math.sqrt(l[d] / c);
    return { rate: s, data: l };
  } finally {
    t.close();
  }
}
async function Aa() {
  try {
    for (let e of n.clips) {
      let t = n.files[e.id];
      if (!t || !t.file || t.peaks !== void 0) continue;
      t.peaks = null;
      let o = n.isAudio ? t.file : await ec(t.file).catch(() => null);
      t.peaks = o ? await tc(o).catch(() => null) : null, Pi();
    }
    Pi();
  } catch (e) {
    console.warn("peaks", e);
  }
}
function Pi() {
  let t = new Float32Array(Math.ceil(n.dur / 1e3 * 200));
  for (let o of n.clips) {
    let a = n.files[o.id] && n.files[o.id].peaks;
    if (!a) continue;
    let s = Math.round(o.base / 1e3 * 200), i = Math.max(0, Math.round(lt(o) / 1e3 * a.rate)), r = Math.min(a.data.length - i, Math.round(o.dur / 1e3 * 200), t.length - s);
    r > 0 && t.set(a.data.subarray(i, i + r), s);
  }
  n.camPeaks = { rate: 200, data: t }, ei();
}
function gh(e, t) {
  return new Promise((o, a) => {
    let s = new XMLHttpRequest();
    s.open("POST", "https://api.assemblyai.com/v2/upload"), s.setRequestHeader("authorization", Sn()), s.upload.onprogress = (i) => i.lengthComputable && t(i.loaded / i.total), s.onload = () => {
      if (s.status >= 200 && s.status < 300) try {
        o(JSON.parse(s.responseText).upload_url);
      } catch (i) {
        a(i);
      }
      else a(new Error(s.status === 401 ? "Your AssemblyAI key was rejected. Check it in Settings." : `Upload failed (${s.status}).`));
    }, s.onerror = () => a(new Error(navigator.onLine ? "Upload failed. Check your connection." : "You are offline. Transcribing needs internet; everything else works offline.")), s.send(e);
  });
}
async function Pf(e, t, o) {
  let a = await gh(e, (c) => t(c * 0.6));
  if (o()) return null;
  let s = localStorage.getItem("cs:lang") || "en", i = { audio_url: a, punctuate: true, format_text: true, disfluencies: true };
  s === "auto" ? i.language_detection = true : i.language_code = s;
  let r;
  for (let c of [["assemblyai-stt-3-7", "universal-2"], ["universal-2"], null]) {
    let d = c ? { ...i, speech_models: c } : i;
    if (r = await fetch("https://api.assemblyai.com/v2/transcript", { method: "POST", headers: { authorization: Sn(), "content-type": "application/json" }, body: JSON.stringify(d) }), r.ok || r.status === 401 || r.status >= 500) break;
  }
  if (!r.ok) throw new Error(`Transcription request failed (${r.status}). ${(await r.text()).slice(0, 200)}`);
  let { id: l } = await r.json();
  for (let c = 0; ; c++) {
    if (await yu(1800), o()) return null;
    let d = await (await fetch(`https://api.assemblyai.com/v2/transcript/${l}`, { headers: { authorization: Sn() } })).json();
    if (d.status === "completed") return (d.words || []).map((f) => ({ text: f.text, start: f.start, end: f.end, c: f.confidence }));
    if (d.status === "error") throw new Error("AssemblyAI: " + d.error);
    t(Math.min(0.97, 0.6 + c * 0.03));
  }
}
async function zf() {
  if (!n.file) return;
  if (!Sn()) return Bc(), P("Paste your AssemblyAI key in Settings, then click Transcribe again.", 4500);
  let e = !!(n.ext && n.extFile), t = n.clips.filter((i) => ut(i));
  if (n.caps.length) {
    let i = t.filter((r) => !r.tx);
    if (!e && i.length && i.length < t.length && confirm(`Transcribe just the new clip${i.length > 1 ? "s" : ""} and keep your caption edits?

OK = only the new clip${i.length > 1 ? "s" : ""}. Cancel = choose again.`)) t = i;
    else if (!confirm("Transcribe everything again? This replaces your captions and caption edits. Your cuts stay.")) return;
  }
  let o = t.length < n.clips.length && n.caps.length > 0;
  n.clips.some((i) => !ut(i)) && !o && P("Some clips are missing, so only the ones found will get captions.", 4e3), n.media && n.media.pause();
  let a = false;
  yo("Transcribing", "Taking the sound out of your video"), bo = performance.now(), Fo = () => {
    a = true;
  };
  let s = () => a;
  try {
    let i = [];
    if (e) {
      b("#busySub").textContent = "Using your mic audio";
      let l = await C0(n.extFile, (d) => Pt(d * 0.1));
      b("#busySub").textContent = `Uploading ${(l.size / 1048576).toFixed(1)} MB of sound`;
      let c = await Pf(l, (d) => Pt(0.1 + d * 0.9), s);
      if (!c) return;
      for (let d of c) {
        let f = n.clips.find((h) => n.ext.offs[h.id] != null && d.start >= n.ext.offs[h.id] && d.start < n.ext.offs[h.id] + h.dur);
        if (!f) continue;
        let u = f.base - n.ext.offs[f.id];
        i.push({ ...d, start: d.start + u, end: Math.min(d.end + u, f.base + f.dur) });
      }
      n.ext.txOffs = { ...n.ext.offs }, t = n.clips;
    } else for (let l = 0; l < t.length; l++) {
      let c = t[l], d = 1 / t.length, f = (y) => Pt((l + y) * d), u = t.length > 1 ? ` (clip ${n.clips.indexOf(c) + 1} of ${n.clips.length})` : "";
      b("#busySub").textContent = "Taking the sound out" + u;
      let h = null;
      if (!n.isAudio) try {
        h = await ec(ut(c), (y) => f(y * 0.15));
      } catch (y) {
        if (/no sound/.test(y.message)) {
          if (t.length > 1) continue;
          throw y;
        }
        console.warn(y);
      }
      if (h || (h = ut(c)), a) return;
      b("#busySub").textContent = `Uploading ${(h.size / 1048576).toFixed(1)} MB of sound${u}`;
      let p = await Pf(h, (y) => {
        f(0.15 + y * 0.85), y > 0.6 && (b("#busySub").textContent = "Turning speech into words" + u);
      }, s);
      if (!p) return;
      let m = lt(c);
      for (let y of p) y.start >= m && y.start < c.dur + m && i.push({ ...y, start: y.start - m + c.base, end: Math.min(y.end - m, c.dur) + c.base });
    }
    if (!i.length) throw new Error("No speech was found in this video.");
    S();
    let r = qr(i, { maxWords: n.style.maxWords, maxChars: n.style.maxChars });
    ma(r, n.accentLevel), n.caps = o ? At(n.caps.concat(r)) : r, n.sel = -1;
    for (let l of t) l.tx = true;
    Pe({ structure: true, cuts: true }), P(o ? `Done: ${r.length} new captions.` : `Done: ${n.caps.length} captions.`);
  } catch (i) {
    a || (console.error(i), alert(i.message || String(i)));
  } finally {
    Nt();
  }
}
var Cu = () => n.caps.length ? true : (P("Transcribe the video first. It is in the Script tab.", 3500), Qa(b("#leftPanel"), "script"), false), $i = false;
async function zi() {
  setTimeout(xu, 50);
  let e = b("#intro");
  e.classList.contains("hidden") || (e.classList.add("leaving"), document.body.classList.add("entering"), setTimeout(() => {
    e.classList.add("hidden"), e.classList.remove("leaving"), b("#homeModal").classList.add("hidden");
  }, 360), setTimeout(() => document.body.classList.remove("entering"), 900)), Gn(n.caps, n.segs), $i || (Dh(), Di()), on(), br(), Pe({ structure: true, style: true, cuts: true }), Ao(), Bn(), Ch(), Vt(), $i || xh(), $i = true, vu(), n.strip = null, tn(), Oa(), $r(), setTimeout(() => typeof Hs == "function" && Hs(), 0), Ra(), oi(), n.ext && !n.extFile && T0(false), n.broll.some((t) => !Jt(t)) && m0(true), n.music && !n.musicFile && Dm(true), Mr();
}
var tt = b("#brollCv"), Fe = tt.getContext("2d"), Wo = b("#frame"), J = b("#overlay"), fs = J.getContext("2d"), La = b("#video"), Mo = b("#hookLayer"), Ie = Mo.getContext("2d");
function Ao() {
  let e = b("#stage").getBoundingClientRect(), t = 18, o = e.width - t * 2, a = e.height - t * 2;
  if (o <= 0 || a <= 0) return;
  let s = po(), i = o, r = i / s;
  r > a && (r = a, i = r * s), ge.bw = i, ge.bh = r, ge.sw = e.width, ge.sh = e.height, i *= ge.z, r *= ge.z, Bg(i, r), Object.assign(Wo.style, { width: i + "px", height: r + "px", left: (e.width - i) / 2 + ge.px + "px", top: (e.height - r) / 2 + ge.py + "px" });
  const dprC = Math.min(window.devicePixelRatio || 1, document.body.classList.contains("m") ? 1.5 : 4);   // phones and tablets: lighter preview drawing, still sharp
  const capPx = document.body.classList.contains("m") ? 2560 : 4096;
  let l = dprC * Math.min(1, capPx / Math.max(i * dprC, r * dprC));
  Ig(), J.width = Mo.width = tt.width = Math.round(i * l), J.height = Mo.height = tt.height = Math.round(r * l);
  {
    let c = b("#brDiffCv");
    c && (c.width = tt.width, c.height = tt.height);
    const fc = b("#brFrontCv"); fc && (fc.width = tt.width, fc.height = tt.height);
  }
  n.dirty = true;
}
var He = { cur: null, want: false, rate: 1, clip() {
  return n.clips.find((e) => e.id === this.cur) || n.clips[0];
}, el() {
  let e = n.files[this.cur];
  return e && e.el || La;
}, els() {
  return Object.values(n.files).map((e) => e.el).filter(Boolean);
}, get paused() {
  return !this.want;
}, get ended() {
  return false;
}, get currentTime() {
  let e = this.clip();
  return (e ? (e.base - lt(e)) / 1e3 : 0) + this.el().currentTime;
}, set currentTime(e) {
  this.seek(e * 1e3);
}, get playbackRate() {
  return this.rate;
}, set playbackRate(e) {
  this.rate = e, this.els().forEach((t) => {
    t.playbackRate = e;
  });
}, play() {
  Wn(), Wt(true), this.want = true;
  let e = this.el().play();
  e && e.catch(() => {
  }), Bi();
}, pause() {
  let e = this.want;
  this.want = false, this.els().forEach((t) => t.pause()), Bi(), e && Tu();
}, seek(e) {
  e = G(e, 0, Math.max(0, n.dur - 1));
  let t = n.clips[ct(e)];
  t.id !== this.cur && this.show(t.id);
  let o = this.el();
  if (o.currentTime = (G(e - t.base, 0, t.dur - 20) + lt(t)) / 1e3, n.dirty = true, g.dirty = true, this.want && o.paused) {
    let a = o.play();
    a && a.catch(() => {
    });
  }
}, show(e) {
  let t = this.el();
  t.pause(), this.cur = e;
  let o = this.el();
  o !== t && (t.classList.add("hidden"), o.classList.remove("hidden"), o._box = null, o.playbackRate = this.rate), n.dirty = true, Ra();
} };
function Tu() {
  if (n.selSeg < 0) {
    let e = zo(n.caps, Go(le()));
    e >= 0 && e !== n.sel && so(e, false);
  }
}
function oc(e) {
  let t = n.files[e] || (n.files[e] = {});
  if (!t.el) {
    let o = document.createElement("video");
    o.playsInline = true, o.preload = "auto", o.classList.add("hidden"), La.after(o), ac(o, true), Lu(o), t.el = o;
  }
  return t.el;
}
async function cr(e, t, o) {
  let a = oc(e);
  a.src = URL.createObjectURL(t), await go(a, "loadedmetadata");
  let s = n.files[e];
  return s.file = t, s.handle = o || null, s.peaks = void 0, a.volume = La.volume, a.playbackRate = He.rate, { dur: a.duration * 1e3, W: a.videoWidth || n.W, H: a.videoHeight || n.H };
}
function yh() {
  if (n.media !== He || n.clips.length < 2) return;
  let e = le(), t = n.segs[n.playSeg] && e >= n.segs[n.playSeg].start - 300 && e <= n.segs[n.playSeg].end + 400 ? n.playSeg : rt(n.segs, e);
  if (t < 0) return;
  let o = n.segs[t], a = n.segs[t + 1];
  if (!a || o.end - e > 1500) return;
  let s = n.clips[ct(a.start)];
  if (s.id === He.cur) return;
  let i = n.files[s.id] && n.files[s.id].el;
  if (!i || !i.src || i.seeking) return;
  let r = (a.start - s.base + lt(s)) / 1e3;
  Math.abs(i.currentTime - r) > 0.05 && (i.currentTime = r);
}
function $u(e, t = n.segs) {
  let o = 0;
  for (let a = 0; a < t.length; a++) {
    let s = t[a];
    if (a > 0 && s.tr && s.tr.type && s.tr.type !== "none") {
      let { pre: i, post: r } = sf(s.tr.ms || 500);
      if (e >= o - i && e < o + r) return e < o ? { type: s.tr.type, side: "out", p: (e - (o - i)) / i } : { type: s.tr.type, side: "in", p: (e - o) / r };
    }
    if (o += s.end - s.start, o > e + 2e3) break;
  }
  return null;
}
function Fu(e, t, o, a) {
  let s = t.s;
  return { dx: o / 2 + (e.dx - o / 2) * s + t.x * o, dy: a / 2 + (e.dy - a / 2) * s + t.y * a, dw: e.dw * s, dh: e.dh * s };
}
var bh = "radial-gradient(ellipse at 18% 28%, rgba(255,214,140,1) 0%, rgba(255,120,50,.85) 35%, rgba(255,60,20,.25) 62%, rgba(0,0,0,0) 80%)";
function vh(e, t, o, a) {
  if (!(!a || a.wash < 3e-3)) {
    if (e.save(), e.globalAlpha = Math.min(1, a.wash), a.washCol === "leak") {
      e.globalCompositeOperation = "screen";
      let s = e.createRadialGradient(t * 0.18, o * 0.28, 0, t * 0.18, o * 0.28, Math.max(t, o) * 0.9);
      s.addColorStop(0, "rgba(255,214,140,1)"), s.addColorStop(0.35, "rgba(255,120,50,.85)"), s.addColorStop(0.62, "rgba(255,60,20,.25)"), s.addColorStop(0.8, "rgba(0,0,0,0)"), e.fillStyle = s;
    } else e.fillStyle = a.washCol;
    e.fillRect(0, 0, t, o), e.restore();
  }
}
function wh(e, t, o, a, s) {
  if (!(!a || a.rgb < 0.1)) {
    e.save(), e.globalCompositeOperation = "screen";
    for (let i = 0; i < 4; i++) {
      let r = Math.sin((s + i) * 91.7) * 0.5 + 0.5, l = r * o, c = o * (0.01 + 0.03 * ((i * 37 + s) % 5) / 5);
      e.fillStyle = i % 2 ? `rgba(0,255,255,${0.35 * a.rgb})` : `rgba(255,0,90,${0.35 * a.rgb})`, e.fillRect(0, l, t, c);
    }
    e.restore();
  }
}
function Al(e) {
  if (!b("#trWash") && Wo) {
    let d = document.createElement("div");
    d.id = "trWash", d.className = "tr-wash";
    let f = b("#overlay");
    Wo.insertBefore(d, f);
  }
  let t = Go(e), o = zo(n.caps, t), a = n.edit.zoom ? Ir(n.caps, o, t, n.edit.zoomAmt) : 1;
  if (!n.isAudio) {
    let d = uh(e, a), f = Wo.clientWidth, u = Wo.clientHeight;
    n.camR = d;
    let h = n.broll.length ? Yn(pe(n.segs, e)) : null, p = h ? h.react.layout : null, m = p && !mn.has(p) ? Qo(p, f, u, h.react.me, h.split) : null, y = !h && n.segs.length > 1 ? $u(pe(n.segs, e)) : null, v = y ? nl(y.type, y.side, y.p) : null, w = m ? Ga(d, m, f, u, Eo(n.track, e), h.react.me) : ci(d, f, u);
    n.camT = e, v && (w = Fu(w, v, f, u));
    let x = `${w.dx.toFixed(3)},${w.dy.toFixed(3)},${w.dw.toFixed(3)},${w.dh.toFixed(3)}` + (m ? `|${m.x},${m.y},${m.w},${m.h}` : "") + (v ? `|${v.r.toFixed(2)}|${v.blur.toFixed(4)}` : "");
    {
      let k = b("#trWash");
      if (k) {
        let $ = v ? Math.min(1, v.wash) : 0;
        if ($ > 3e-3) {
          let M = v.washCol === "leak" ? bh : v.washCol;
          k._bg !== M && (k._bg = M, k.style.background = M, k.style.mixBlendMode = v.washCol === "leak" ? "screen" : "normal"), k.style.opacity = $.toFixed(3);
        } else k.style.opacity !== "0" && (k.style.opacity = "0");
      }
    }
    let C = He.el(), T = mn.has(p) ? "0" : "";
    if (C.style.opacity !== T && (C.style.opacity = T), x !== C._box) {
      C._box = x;
      let k = f, $ = f * (w.dh / w.dw), M = k.toFixed(1) + "x" + $.toFixed(1);
      C._base !== M && (C._base = M, Object.assign(C.style, { left: "0px", top: "0px", width: k + "px", height: $ + "px" })), C.style.transform = (v && v.r ? `translate(${f / 2}px,${u / 2}px) rotate(${v.r.toFixed(2)}deg) translate(${-f / 2}px,${-u / 2}px) ` : "") + `translate3d(${w.dx.toFixed(3)}px,${w.dy.toFixed(3)}px,0) scale(${(w.dw / k).toFixed(5)},${(w.dh / $).toFixed(5)})`;
      let E = v && v.blur > 5e-4 ? `blur(${(v.blur * f).toFixed(1)}px)` : "";
      C.style.filter !== E && (C.style.filter = E);
      let O = w.dw / k;
      C.style.clipPath = m ? `inset(${((m.y - w.dy) / O).toFixed(2)}px ${(k - (m.x + m.w - w.dx) / O).toFixed(2)}px ${($ - (m.y + m.h - w.dy) / O).toFixed(2)}px ${((m.x - w.dx) / O).toFixed(2)}px)` : "";
    }
  }
  {
    let d = n.caps[o];
    No.src = o >= 0 && d && !n.capHidden && !d.hidden && !Xf(pe(n.segs, e)) ? { cap: d, ct: t, st: n.style } : null;
  }
  Qm(e), fs.clearRect(0, 0, J.width, J.height);
  let s = n.caps[o] || n.sel >= 0 && n.caps[n.sel] || null, i = (s && s.style && s.style.blend || n.style.blend) === "difference";
  J.style.mixBlendMode = i ? "difference" : "normal";
  let r = { ...n.style, blend: "normal", __noBlend: true };
  if (Wo.classList.toggle("vhide", !!(n.segs[rt(n.segs, e)] || {}).hidden), n.lastBox = o >= 0 && !n.capHidden && !(n.caps[o] && n.caps[o].hidden) && !Xf(pe(n.segs, e)) ? gkCapDraw(fs, J.width, J.height, t, n.caps[o], r) : null, n.lastCi = n.lastBox ? o : -1, Ie.clearRect(0, 0, Mo.width, Mo.height), n.hookBox = pi(Ie, Mo.width, Mo.height, pe(n.segs, e), n.edit.hook), n.hookBox && n.hookSel && n.media && n.media.paused) {
    let d = n.hookBox;
    Ie.save(), Ie.strokeStyle = "rgba(255,255,255,.9)", Ie.lineWidth = 2 * (window.devicePixelRatio || 1), Ie.setLineDash([8, 5]), Ie.strokeRect(d.x, d.y, d.w, d.h), Ie.setLineDash([]), Ie.fillStyle = "#fff";
    for (let [f, u] of Ll(d)) Ie.beginPath(), Ie.arc(f, u, 5 * (window.devicePixelRatio || 1), 0, Math.PI * 2), Ie.fill();
    Ie.restore();
  }
  ui(Ie, Mo.width, Mo.height, pe(n.segs, e), n.edit.wm);
  let l = n.lastBox, c = l && n.lastCi >= 0 && n.lastCi === n.sel;
  if (l && (c || n.capHover) && !(n.media && !n.media.paused && !c)) {
    let d = window.devicePixelRatio || 1;
    Ie.save();
    {
      let f = Mt();
      if (f.rot) {
        let u = f.posX * Mo.width, h = f.posY * Mo.height;
        Ie.translate(u, h), Ie.rotate(f.rot * Math.PI / 180), Ie.translate(-u, -h);
      }
    }
    if (Ie.lineWidth = (c ? 1.5 : 1) * d, Ie.strokeStyle = c ? "#ffffff" : "rgba(255,255,255,.55)", Ie.strokeRect(l.x, l.y, l.w, l.h), c) for (let [f, u] of Ll(l)) Ie.beginPath(), Ie.arc(f, u, 5 * d, 0, Math.PI * 2), Ie.fillStyle = "#ffffff", Ie.fill(), Ie.lineWidth = 1 * d, Ie.strokeStyle = "rgba(0,0,0,.35)", Ie.stroke();
    if (c) {
      let f = Eu(l);
      Ie.lineWidth = 1 * d, Ie.strokeStyle = "rgba(255,255,255,.8)", Ie.beginPath(), Ie.moveTo(f.x, l.y), Ie.lineTo(f.x, f.y + 7 * d), Ie.stroke(), Ie.beginPath(), Ie.arc(f.x, f.y, 7 * d, 0, Math.PI * 2), Ie.fillStyle = "#ffffff", Ie.fill(), Ie.strokeStyle = "#16140c", Ie.lineWidth = 1.4 * d, Ie.beginPath(), Ie.arc(f.x, f.y, 3.6 * d, -0.2 * Math.PI, 1.3 * Math.PI), Ie.stroke();
    }
    Ie.restore();
  }
  if (!n.lastBox && !n.capHidden && n.media && n.media.paused && n.sel >= 0 && n.caps[n.sel]) {
    let d = n.caps[n.sel];
    fs.globalAlpha = 0.35, n.lastBox = ja(fs, J.width, J.height, d.end - 1, d, r), fs.globalAlpha = 1, n.lastCi = n.sel;
  }
}
function Au() {
  if (!n.media || n.media.paused) return false;
  let e = le();
  if (n.jumpTo && performance.now() - n.jumpTo.at < 500 && Math.abs(e - n.jumpTo.t) > 60) return true;
  n.jumpTo = null;
  let t = (s) => (n.jumpTo = { t: s, at: performance.now() }, n.media.currentTime = s / 1e3, true), o = n.playSeg, a = n.segs[o];
  if (!a || e < a.start - 300 || e > a.end + 400) {
    if (o = rt(n.segs, e), o < 0) return o = ii(n.segs, pe(n.segs, e)), n.playSeg = o, n.segs[o] ? t(n.segs[o].start) : false;
    n.playSeg = o, a = n.segs[o];
  }
  if (e >= a.end - 15) {
    let s = n.segs[o + 1];
    return s ? (n.playSeg = o + 1, Math.abs(s.start - e) > 25 || ct(s.start) !== ct(Math.max(0, e - 1)) ? t(s.start) : false) : (n.media.pause(), n.media.currentTime = Math.max(0, a.end - 40) / 1e3, true);
  }
  return e < a.start - 30 ? t(a.start) : false;
}
function xh() {
  let e = !n.isAudio && "requestVideoFrameCallback" in HTMLVideoElement.prototype, t = null, o = null, a = () => {
    let s = n.media && !n.media.paused;
    if (s && (Au(), yh()), Tr(), He.cur !== o && (o = He.cur, Ra()), n.selSeg >= 0 && Ju(), n.selBr && n.media && n.media.paused) {
      let l = document.querySelector("[data-kfed]");
      if (l && !(document.activeElement && document.activeElement.dataset && document.activeElement.dataset.kfp != null)) {
        let c = Math.round(pe(n.segs, le()));
        l._o !== void 0 && Math.abs(l._o - c) > 30 ? ie() : l._o === void 0 && (l._o = c);
        let d = document.querySelector("[data-kfed]");
        d && d !== l && (d._o = c);
      }
    }
    Wt(), Wm();
    let i = le();
    if (s && e && n.media === He) {
      let l = performance.now(), c = n.clk, d = n.media.playbackRate || 1;
      if (c) {
        let f = c.t + Math.min(150, l - c.at) * d, u = n.vdisp;
        if (u == null || n.vlast == null || Math.abs(f - u) > 70) u = f;
        else {
          let h = u + (l - n.vlast) * d, p = f - h;
          u = Math.max(u, h + (Math.abs(p) < 6 ? 0 : (p - Math.sign(p) * 6) * 0.05));
        }
        n.vdisp = u, n.vlast = l, Al(u);
      }
      n.dirty = false;
    } else (s || n.dirty) && (Al(i), n.dirty = false);
    if (s || (n.vdisp = null, n.vlast = null), b("#tCur").textContent = it(pe(n.segs, i)), document.fullscreenElement) {
      let l = pe(n.segs, i);
      b("#fsTime").textContent = it(l) + " / " + it(xe()), b("#fsFill").style.width = l / Math.max(1, xe()) * 100 + "%";
    }
    let r = Ph(Go(i));
    if (r !== t && (t && t.classList.remove("now"), r && (r.classList.add("now"), s && zh(r)), t = r), s) {
      let l = g.scroll;
      $h(pe(n.segs, i));
      let c = performance.now();
      (l !== g.scroll || c - (g.lastFull || 0) > 80) && (g.dirty = true);
    }
    if (Tg(s ? pe(n.segs, i) : null), g.scrollTo != null) {
      let l = g.scrollTo - g.scroll;
      Math.abs(l) * g.ppm < 0.6 ? (g.scroll = g.scrollTo, g.scrollTo = null) : g.scroll += l * 0.28, fo(), g.dirty = true;
    }
    if (g.drag && g.drag.type === "seek" && g.edge) {
      let l = g.edge;
      g.scroll += l.dir * l.p * l.p * (vt() / g.ppm) * 0.018, fo();
      let c = bt(l.dir < 0 ? he + 2 : he + vt() - 2);
      Re(G(c, 0, xe() - 1)), g.dirty = true;
    }
    g.dirty && fc(), g.dirty && Fh(), requestAnimationFrame(a);
  };
  requestAnimationFrame(a);
}
function $t() {
  if (n.media) if (Wn(), n.media.paused) {
    let e = le(), t = zr(n.segs, e), o = n.segs[n.segs.length - 1], a = t === 1 / 0 || n.media.ended || pe(n.segs, e) >= xe() - 400 || o && n.playSeg === n.segs.length - 1 && e >= o.end - 400 || n.el && n.el.ended;
    a ? (Re(0), n.jumpTo = { t: n.segs[0]?.start || 0, at: performance.now() }) : t !== null && (n.media.currentTime = t / 1e3);
    let s = n.media.play();
    if (s && s.catch && s.catch(() => {
    }), a) {
      let i = n._restart = performance.now();
      setTimeout(() => {
        n._restart === i && n.media && n.media.paused && pe(n.segs, le()) >= xe() - 400 && (Re(0), n.media.play());
      }, 250);
    }
  } else n._restart = 0, n.media.pause();
}
function gt(e) {
  n.media && (n.playSeg = rt(n.segs, e), n.media.currentTime = G(e, 0, n.dur) / 1e3, n.dirty = true, g.dirty = true, g.drag || Cs(pe(n.segs, e)));
}
var Re = (e) => {
  let t = G(e, 0, xe() - 1);
  gt(Xe(n.segs, t)), n.playSeg = ii(n.segs, t);
}, Bf = '<rect x="6.5" y="5" width="4" height="14" rx="1.3"/><rect x="13.5" y="5" width="4" height="14" rx="1.3"/>', If = '<path d="M8.5 6.2v11.6c0 .9 1 1.5 1.8 1l9.1-5.8c.7-.5.7-1.5 0-2L10.3 5.2c-.8-.5-1.8.1-1.8 1z"/>';
function Bi() {
  let e = n.media && !n.media.paused;
  b("#fsPlayIcon").innerHTML = e ? Bf : If, nc(), b("#playIcon").innerHTML = e ? Bf : If;
}
function ac(e, t) {
  ["play", "pause"].forEach((o) => e.addEventListener(o, Bi)), t ? e.addEventListener("ended", () => {
    if (n.media !== He || e !== He.el() || !He.want) return;
    let o = le() + 30, a = zr(n.segs, o);
    a === 1 / 0 || o >= n.dur ? He.pause() : He.seek(a === null ? o : a);
  }) : (e.addEventListener("pause", Tu), e.addEventListener("ended", Bi)), ["seeked", "timeupdate"].forEach((o) => e.addEventListener(o, () => {
    n.dirty = true, g.dirty = true;
  })), e.addEventListener("seeked", () => {
    (n.media !== He || e === He.el()) && Tr(true);
  });
}
function Lu(e) {
  if (!("requestVideoFrameCallback" in e)) return;
  let t = (o, a) => {
    $i && n.media === He && e === He.el() && He.want && !Au() && (n.clk = { t: He.clip().base - lt(He.clip()) + a.mediaTime * 1e3, at: o }, n.vdisp == null && Al(n.clk.t)), e.requestVideoFrameCallback(t);
  };
  e.requestVideoFrameCallback(t);
}
ac(La, true);
Lu(La);
ac(b("#audio"), false);
b("#playBtn").onclick = $t;
var Ii = (e) => {
  n.media && (n.media.pause(), Re(pe(n.segs, le()) + e * 1e3 / n.fps));
};
b("#prevF").onclick = () => Ii(-1);
b("#nextF").onclick = () => Ii(1);
b("#rate").onchange = (e) => {
  n.media && (n.media.playbackRate = +e.target.value);
};
var Oi = b("#stage");
function Ri() {
  document.fullscreenElement ? document.exitFullscreen() : Oi.requestFullscreen().catch(() => P("Full screen is not available here."));
}
b("#fsBtn").onclick = Ri;
b("#fsExit").onclick = Ri;
b("#fsPlay").onclick = (e) => {
  e.stopPropagation(), $t();
};
var Of, nc = () => {
  Oi.classList.remove("idle"), clearTimeout(Of), Of = setTimeout(() => {
    n.media && !n.media.paused && Oi.classList.add("idle");
  }, 2200);
};
Oi.addEventListener("pointermove", nc);
document.addEventListener("fullscreenchange", () => {
  nc(), Ao();
});
{
  let e = b("#fsScrub"), t = (o) => {
    let a = e.getBoundingClientRect();
    Re(G((o.clientX - a.left) / a.width, 0, 1) * xe());
  };
  e.addEventListener("pointerdown", (o) => {
    o.stopPropagation(), e.setPointerCapture(o.pointerId), t(o), e.onpointermove = t;
  }), e.addEventListener("pointerup", () => {
    e.onpointermove = null;
  });
}
var D = null, us = null, Ll = (e) => [[e.x, e.y], [e.x + e.w, e.y], [e.x, e.y + e.h], [e.x + e.w, e.y + e.h]], Eu = (e) => ({ x: e.x + e.w / 2, y: e.y - 26 * (window.devicePixelRatio || 1) });
function Rf(e) {
  let t = Mt();
  if (!t.rot) return e;
  let o = t.posX * J.width, a = t.posY * J.height, s = -t.rot * Math.PI / 180, i = e.x - o, r = e.y - a;
  return { x: o + i * Math.cos(s) - r * Math.sin(s), y: a + i * Math.sin(s) + r * Math.cos(s) };
}
var vs = (e, t) => t && Ll(t).some(([o, a]) => Math.hypot(e.x - o, e.y - a) < 14 * (window.devicePixelRatio || 1));
function Fn(e) {
  let t = J.getBoundingClientRect(), o = J.width / t.width;
  return { x: (e.clientX - t.left) * o, y: (e.clientY - t.top) * o };
}
var Rt = (e, t) => t && e.x >= t.x && e.x <= t.x + t.w && e.y >= t.y && e.y <= t.y + t.h, Pu = () => {
  let e = document.activeElement;
  e && /^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName) && e.blur();
};
J.addEventListener("pointerdown", (e) => {
  Pu();
  let t = Fn(e), o = n.selBr && n.broll.find((i) => i.id === n.selBr), a = o && ot[o.id];
  if (o && o.kind === "text" && !o.icon && !o.group && a) {
    let i = ig(t, a);
    if (i) {
      S(), n.media && n.media.pause(), D = { tside: o, side: i, left0: a.x, right0: a.x + a.w, moved: false }, J.setPointerCapture(e.pointerId);
      return;
    }
  }
  if (n.brSel.size > 1 && !e.shiftKey && n.broll.find((r) => n.brSel.has(r.id) && ot[r.id] && Rt(t, ot[r.id]) && r.pip)) {
    S(), n.media && n.media.pause();
    let r = n.broll.filter((l) => n.brSel.has(l.id) && l.pip && !st(Ft(l)));
    e.altKey && r.forEach(Ms), D = { group: r, p0: t, base: r.map((l) => ({ x: l.pip.x, y: l.pip.y })), moved: false }, J.setPointerCapture(e.pointerId);
    return;
  }
  if (o && o.kind === "text" && a && vs(t, a)) {
    S(), n.media && n.media.pause();
    let i = a.x + a.w / 2, r = a.y + a.h / 2;
    D = { tsize: o, cx: i, cy: r, d0: Math.max(10, Math.hypot(t.x - i, t.y - r)), size0: o.text.size, moved: false }, J.setPointerCapture(e.pointerId);
    return;
  }
  if (!(o && a && Rt(t, a))) {
    let i = [...n.broll].sort((r, l) => Le(l) - Le(r)).find((r) => r.kind === "text" && !r.hidden && !st("L" + Le(r)) && Rt(t, ot[r.id]));
    if (i) {
      if (e.shiftKey) {
        Ve(i.id, true);
        return;
      }
      Ve(i.id), n.hookSel = false;
      let r = ot[i.id];
      S(), e.altKey && Ms(i), n.media && n.media.pause(), D = { pip: i, dx: t.x - i.pip.x * J.width, dy: t.y - i.pip.y * J.height, moved: false }, J.setPointerCapture(e.pointerId);
      return;
    }
  }
  if (e.shiftKey && o && a && Rt(t, a)) {
    Ve(o.id, true);
    return;
  }
  if (o && (o.fit === "pip" || o.fit === "free" || o.fit === "card" && o.kind === "card") && a && t.x >= a.x && t.x <= a.x + a.w && t.y >= a.y && t.y <= a.y + a.h) {
    S(), n.media && n.media.pause(), e.altKey && !st(Ft(o)) && Ms(o), D = { pip: o, dx: t.x - o.pip.x * J.width, dy: t.y - o.pip.y * J.height, moved: false, bw: a.w, bh: a.h, ocx: a.x + a.w / 2 - o.pip.x * J.width, ocy: a.y + a.h / 2 - o.pip.y * J.height }, J.setPointerCapture(e.pointerId);
    return;
  }
  if (n.hookBox && (Rt(t, n.hookBox) || n.hookSel && vs(t, n.hookBox))) {
    let i = n.edit.hook;
    if (S(), n.media && n.media.pause(), n.hookSel = true, n.dirty = true, vs(t, n.hookBox)) {
      let r = n.hookBox, l = r.x + r.w / 2, c = r.y + r.h / 2;
      D = { hsize: true, cx: l, cy: c, d0: Math.max(10, Math.hypot(t.x - l, t.y - c)), size0: i.size, moved: false };
    } else D = { hook: true, dx: t.x - (i.posX ?? 0.5) * J.width, dy: t.y - i.posY * J.height, moved: false };
    J.setPointerCapture(e.pointerId);
    return;
  }
  n.hookSel = false;
  let s = n.sel >= 0 ? Rf(t) : t;
  if (n.lastBox && n.lastCi === n.sel && n.sel >= 0 && !st("cap")) {
    let i = Eu(n.lastBox);
    if (Math.hypot(s.x - i.x, s.y - i.y) < 13 * (window.devicePixelRatio || 1)) {
      S(), n.media && n.media.pause();
      let r = Mt(), l = r.posX * J.width, c = r.posY * J.height;
      D = { rotate: true, cx: l, cy: c, a0: Math.atan2(t.y - c, t.x - l), r0: r.rot || 0, moved: false }, J.setPointerCapture(e.pointerId);
      return;
    }
  }
  if (n.lastBox && n.lastCi === n.sel && n.sel >= 0 && vs(s, n.lastBox)) {
    S();
    let i = n.lastBox, r = i.x + i.w / 2, l = i.y + i.h / 2;
    D = { resize: true, cx: r, cy: l, d0: Math.max(10, Math.hypot(t.x - r, t.y - l)), size0: Mt().size, moved: false }, J.setPointerCapture(e.pointerId);
    return;
  }
  if (Rt(n.sel >= 0 ? Rf(t) : t, n.lastBox)) {
    let i = performance.now();
    if (e.detail >= 2 || us && i - us.t < 400 && us.ci === n.lastCi) {
      e.preventDefault(), us = null;
      let c = n.lastCi;
      setTimeout(() => dr(c), 60);
      return;
    }
    us = { t: i, ci: n.lastCi }, S();
    let r = zo(n.caps, Go(le()));
    r >= 0 && so(r, false);
    let l = Mt();
    D = { dx: t.x - l.posX * J.width, dy: t.y - l.posY * J.height, moved: false }, J.setPointerCapture(e.pointerId);
  } else if (!(!n.isAudio && E1(t, e))) {
    if (!(!n.isAudio && n.broll.length && z1(t, e))) if (n.isAudio) $t();
    else {
      let i = rt(n.segs, le()), r = le();
      n.media && !n.media.paused && n.segs[i] && n.segs[i].kf && n.media.pause(), D = { frame: true, si: i, t: r, x0: e.clientX, y0: e.clientY, moved: false, adj: n.segs[i] ? $a(n.segs[i], r) : { x: 0, y: 0, z: 1 } }, J.setPointerCapture(e.pointerId);
    }
  }
});
J.addEventListener("wheel", (e) => {
  if (n.isAudio) return;
  {
    let i = E0();
    if (i && Rt(Fn(e), kr(i))) {
      e.preventDefault(), J._zw || (S(), J._zw = true), clearTimeout(J._zwt), J._zwt = setTimeout(() => {
        J._zw = false, L(), ie();
      }, 450), i.zoom.z = G(i.zoom.z * Math.exp(-e.deltaY * 15e-4), 1.05, 4);
      let r = 0.5 / i.zoom.z;
      i.zoom.x = G(i.zoom.x, r, 1 - r), i.zoom.y = G(i.zoom.y, r, 1 - r), n.dirty = true;
      return;
    }
  }
  if (n.broll.length && I1(Fn(e), e)) {
    e.preventDefault();
    return;
  }
  if (st("vid")) {
    e.preventDefault();
    return;
  }
  e.preventDefault();
  let t = rt(n.segs, le()), o = n.segs[t];
  if (!o) return;
  J._wheelPushed || (S(), J._wheelPushed = true), clearTimeout(J._wt), J._wt = setTimeout(() => {
    J._wheelPushed = false, L(), ie();
  }, 500);
  let a = le(), s = $a(o, a);
  Xl(o, a, { z: G(s.z * Math.exp(-e.deltaY * 15e-4), 0.5, 4) }), n.selSeg !== t && io(t), n.dirty = true, g.dirty = true;
}, { passive: false });
J.addEventListener("pointermove", (e) => {
  let t = Fn(e);
  if (D) {
    let r = D.frame ? "vid" : D.tsize ? Ft(D.tsize) : D.pip ? Ft(D.pip) : D.resize || D.rotate || D.dx != null && !D.hook && !D.pip ? "cap" : null;
    if (r && st(r)) {
      !D.lockNoted && Math.hypot(e.movementX, e.movementY) > 0 && (D.lockNoted = true, Oe(r));
      return;
    }
  }
  if (D && D.rotate) {
    D.moved = true;
    let r = D.r0 + (Math.atan2(t.y - D.cy, t.x - D.cx) - D.a0) * 180 / Math.PI;
    if (r = (r + 540) % 360 - 180, e.shiftKey) r = Math.round(r / 15) * 15;
    else for (let l of [0, 90, -90, 180, -180]) Math.abs(r - l) < 3 && (r = l);
    mo().rot = Math.round(r * 10) / 10, n.dirty = true;
    return;
  }
  if (D && D.resize) {
    D.moved = true, mo().size = Math.round(G(D.size0 * Math.hypot(t.x - D.cx, t.y - D.cy) / D.d0, 20, 260)), We(), n.dirty = true;
    return;
  }
  if (D && D.tsize) {
    D.moved = true, D.tsize.text.size = Math.round(G(D.size0 * Math.hypot(t.x - D.cx, t.y - D.cy) / D.d0, 16, 400)), n.dirty = true;
    return;
  }
  if (D && D.hsize) {
    D.moved = true, n.edit.hook.size = Math.round(G(D.size0 * Math.hypot(t.x - D.cx, t.y - D.cy) / D.d0, 30, 260)), n.dirty = true;
    return;
  }
  if (D && D.hook) {
    D.moved = true;
    let r = n.edit.hook, l = G((t.x - D.dx) / J.width, 0.1, 0.9), c = G((t.y - D.dy) / J.height, 0.06, 0.94);
    Math.abs(l - 0.5) < 0.02 && (l = 0.5), r.posX = l, r.posY = c, n.dirty = true;
    return;
  }
  if (D && (D.zmove || D.zsize)) {
    P1(t);
    return;
  }
  if (D && (D.rseam || D.rbub || D.rme || D.rclip)) {
    B1(t);
    return;
  }
  if (D && D.tside) {
    D.moved = true;
    let r = D.tside, l = J.width, c = D.side === "l" ? D.right0 : D.left0, d = G(t.x, 0, l);
    if (!e.ctrlKey) {
      let h = lg(d, r.id);
      h != null ? (d = h, n.guides = [{ x: h }]) : n.guides = [];
    }
    let f = Math.max(l * 0.06, Math.abs(d - c)), u = D.side === "l" ? c - f / 2 : c + f / 2;
    r.text.boxW = f / l, r.pip.x = G(u / l, 0.02, 0.98), n.dirty = true;
    return;
  }
  if (D && D.group) {
    D.moved = true;
    let r = J.width, l = J.height, c = (t.x - D.p0.x) / r, d = (t.y - D.p0.y) / l;
    D.group.forEach((f, u) => {
      f.pip.x = G(D.base[u].x + c, 0.02, 0.98), f.pip.y = G(D.base[u].y + d, 0.02, 0.98);
    }), n.dirty = true;
    return;
  }
  if (D && D.pip) {
    D.moved = true;
    let r = D.pip, l = G((t.x - D.dx) / J.width, 0.02, 0.98), c = G((t.y - D.dy) / J.height, 0.02, 0.98);
    if (D.bw && !e.ctrlKey) {
      let d = J.width, f = J.height, u = rg(l * d + D.ocx, c * f + D.ocy, D.bw, D.bh, r.id);
      l += u.dx / d, c += u.dy / f, n.guides = u.lines;
    } else n.guides = [];
    if (r.kf && r.kf.length) {
      let d = tr(r, true);
      d && (d.x = l - r.pip.x, d.y = c - r.pip.y, r.kf.sort((f, u) => f.t - u.t));
    } else r.pip.x = l, r.pip.y = c;
    n.dirty = true;
    return;
  }
  if (D && D.frame) {
    let r = e.clientX - D.x0, l = e.clientY - D.y0;
    if (!D.moved && Math.hypot(r, l) < 4) return;
    let c = n.segs[D.si];
    if (!c) return;
    D.moved || (D.moved = true, S(), n.selSeg !== D.si && io(D.si));
    let d = D.adj.z || 1;
    Xl(c, D.t, { x: G(D.adj.x - r / Wo.clientWidth / d, -1.5, 1.5), y: G(D.adj.y - l / Wo.clientHeight / d, -1.5, 1.5) }), J.style.cursor = "grabbing", n.dirty = true;
    return;
  }
  if (!D) {
    let r = Rt(t, n.lastBox), l = n.lastCi === n.sel && n.sel >= 0 && vs(t, n.lastBox);
    J.style.cursor = l ? "nwse-resize" : r ? "move" : n.isAudio ? "pointer" : n.broll.length && O1(t) || "grab", !!r != !!n.capHover && (n.capHover = !!r, n.dirty = true);
    return;
  }
  let o = (t.x - D.dx) / J.width, a = (t.y - D.dy) / J.height, s = Math.abs(o - 0.5) < 0.02;
  s && (o = 0.5), b("#vguide").style.opacity = s ? 0.8 : 0;
  let i = mo();
  i.posX = G(o, 0.08, 0.92), i.posY = G(a, 0.06, 0.94), D.moved = true, n.posTouched = true, We(), n.dirty = true;
});
J.addEventListener("pointerleave", () => {
  n.capHover && (n.capHover = false, n.dirty = true);
});
J.addEventListener("dblclick", (e) => {
  let t = Fn(e);
  if (!(Rt(t, n.lastBox) && n.lastCi >= 0) && n.broll.length) {
    let o = Yn(pe(n.segs, le()));
    if (o) {
      let a = Qo(o.react.layout, J.width, J.height, o.react.me, o.split || 0.5);
      if (a && ki(t, a)) return Is(o, "me");
      if (ot[o.id] && Rt(t, ot[o.id])) return Is(o, "clip");
    }
  }
  if (n.selBr) {
    let o = n.broll.find((a) => a.id === n.selBr);
    if (o && ot[o.id] && Rt(t, ot[o.id]) && o.kind === "text") return er(o);
  }
  !Rt(t, n.lastBox) || n.lastCi < 0 || dr(n.lastCi);
});
function dr(e) {
  if (Oe("cap")) return;
  let t = n.caps[e], o = n.lastBox;
  if (!t || !o) return;
  n.media && n.media.pause(), document.querySelectorAll(".onscreen-edit").forEach((d) => d.remove());
  let a = J.width / J.getBoundingClientRect().width, s = Mt(), i = document.createElement("textarea");
  i.className = "onscreen-edit", i.value = t.words.filter((d) => !d.cut).map((d) => d.text).join(" "), Object.assign(i.style, { left: o.x / a + "px", top: o.y / a + "px", width: Math.max(140, o.w / a) + "px", minHeight: o.h / a + "px", fontFamily: `'${s.font}'`, fontSize: Math.max(13, Math.min(34, s.size * (J.height / 1920) / a * 0.62)) + "px" }), Wo.appendChild(i), i.focus(), i.select();
  let r = false, l = false;
  setTimeout(() => {
    l = true;
  }, 250);
  let c = (d) => {
    r || (r = true, d && i.value.trim() && (S(), di(t, i.value) && (ma([t], n.accentLevel), At(n.caps), Pe({ structure: true, cuts: true }))), i.remove(), n.dirty = true);
  };
  i.onkeydown = (d) => {
    d.stopPropagation(), d.key === "Enter" && !d.shiftKey ? (d.preventDefault(), c(true)) : d.key === "Escape" && c(false);
  }, i.onblur = () => {
    if (!l) {
      setTimeout(() => i.isConnected && i.focus(), 0);
      return;
    }
    c(true);
  };
}
J.addEventListener("pointerup", () => {
  if (!D) return;
  if (D.resize) {
    let o = D.moved;
    D = null, o || ho(), Vt(), ht(), L();
    return;
  }
  if (D.frame) {
    let o = D.moved;
    D = null, o ? (L(), ie(), g.dirty = true) : $t();
    return;
  }
  D.moved || ho(), n.guides = [], n.dirty = true;
  let e = D.hook || D.hsize, t = D.zmove || D.zsize || D.tsize || D.tside || D.group || D.pip && D.pip.kind === "text" || D.rseam || D.rbub || D.rme || D.rclip || D.pip && D.pip.react;
  D = null, b("#vguide").style.opacity = 0, Vt(), ht(), L(), e && (dc(), n.selBr || Qa(b("#leftPanel"), "text")), t && ie();
});
var he = 124, g = { snapOn: localStorage.getItem("gc:snap") !== "0", blade: false, words: localStorage.getItem("gc:words") === "1", vs: 0, el: b("#tl"), wrap: b("#tlWrap"), ppm: 0.1, scroll: 0, w: 0, h: 0, dirty: true, drag: null, hover: null, hoverCap: -1, snapX: null, msel: { segs: /* @__PURE__ */ new Set(), caps: /* @__PURE__ */ new Set() }, box: null };
window.__tl = () => ({ R: Ht(), x: (e) => me(et(e)), xo: (e) => me(e), TL: g, hb: Ts() });
var qt = () => g.msel.mics || (g.msel.mics = /* @__PURE__ */ new Set()), _s = () => g.msel.segs.size + g.msel.caps.size + qt().size;
function kt() {
  _s() && (g.msel.segs.clear(), g.msel.caps.clear(), qt().clear(), g.dirty = true);
}
var kh = g.el.getContext("2d"), bt = (e) => g.scroll + (e - he) / g.ppm, me = (e) => he + (e - g.scroll) * g.ppm, vt = () => Math.max(50, g.w - he - 16), Ca = 16, oa = () => g.h - Ca;
function Bn() {
  let e = g.wrap.getBoundingClientRect(), t = window.devicePixelRatio || 1;
  g.w = e.width, g.h = e.height, g.el.width = Math.round(e.width * t), g.el.height = Math.round(e.height * t), g.dirty = true;
}
var Dt = { size: G(+(localStorage.getItem("gk:wave") || 0), 0, 2) };
function zu(e) {
  return Dt.size === 2 ? Math.round(e.vidH * 0.55) : Dt.size === 1 ? Math.round(e.vidH * 0.45) : Math.min(18, e.vidH * 0.28);
}
function Hf(e) {
  if (!Dt.size || e <= 0) return e;
  let t = 20 * Math.log10(e);
  return t < -48 ? 0 : Math.min(1, (t + 48) / 48);
}
function Mh(e) {
  Dt.size = (e % 3 + 3) % 3, localStorage.setItem("gk:wave", Dt.size), Bu(), Iu(), g.dirty = true, Dt.size && P(["", "Big sound waves. Click again for huge.", "Huge sound waves. Click again to go back to normal."][Dt.size], 2200);
}
function Bu() {
  let e = b("#waveBtn");
  e && e.classList.toggle("on", Dt.size > 0);
  let t = b("#waveLbl");
  t && (t.textContent = ["", "Big", "Huge"][Dt.size]);
}
function Ht() {
  let a = g.words ? 24 : 0, s = n.ext && !n.isAudio ? [46, 86, 132][Dt.size] : 0, i = n.isAudio ? [] : y0(), CK = [1, 1.3, 1.6][Dt.size] || 1, CH = Math.round(40 * CK), r = Math.round(38 * CK), l = 0, c = 0, d = n.music ? 40 : 0, f = CH + (a ? 4 + a : 0) + 24 + (s ? s + 8 : 0) + i.length * (r + 8) + (d ? d + 8 : 0) + 6, u = n.isAudio ? Math.max(48, oa() - 28 - f - 4) : Dt.size ? [0, 112, 140][Dt.size] : G(oa() - 28 - f - 4, 58, 86), h = 36 - g.vs, p = h;
  const FR = i.filter((k) => gkLayerFront(k)), BK = i.filter((k) => !gkLayerFront(k)), wF = FR.map((k) => { let $ = { layer: k, y: h, h: r, front: true }; return h += r + 8, $; });
  p = h;
  h += CH + (a ? 4 : 0);
  let m = h;
  h += a + 8;
  let y = h, v = h, w = wF.concat(BK.map((k) => {
    let $ = { layer: k, y: h, h: r };
    return h += r + 8, $;
  })), x = h;
  h += u + 8;
  let C = h;
  s && (h += s + 8);
  let T = h;
  return d && (h += d + 8), { ruler: 28, capY: p, capH: CH, wordY: m, wordH: a, txY: y, txH: c, brY: v, brH: l, ov: w, vidY: x, vidH: u, audY: C, audH: s, musY: T, musH: d, total: h + g.vs - 28 + 6 };
}
function ws(e, t, o, a, s) {
  let i = s ? 0.85 : 1;
  e.save(), e.translate(t, o), e.scale(i, i), e.globalAlpha = a ? 0.55 : 0.95, e.fillStyle = "rgba(0,0,0,.45)", e.beginPath(), e.arc(0, 0, 7.5, 0, Math.PI * 2), e.fill(), e.strokeStyle = e.fillStyle = a ? "#bbb" : "#ffe7a3", e.lineWidth = 1.4, e.beginPath(), e.moveTo(-1, 3), e.lineTo(-1, -4), e.lineTo(3.5, -5), e.lineTo(3.5, 2), e.stroke(), e.beginPath(), e.arc(-2.6, 3.2, 1.7, 0, Math.PI * 2), e.fill(), e.beginPath(), e.arc(1.9, 2.2, 1.7, 0, Math.PI * 2), e.fill(), a && (e.strokeStyle = "#ff6b6b", e.lineWidth = 1.6, e.beginPath(), e.moveTo(-5, 5), e.lineTo(5, -5), e.stroke()), e.restore();
}
var Ss = () => {
  let e = Ht();
  return Math.max(0, e.total - (oa() - e.ruler));
};
function Iu() {
  g.vs = G(g.vs, 0, Ss());
}
var Sh = 0.11, In = () => vt() / Math.max(xe(), 1e3);
function Ou(e, t = he + vt() / 2) {
  let o = bt(t);
  g.ppm = G(e, In() * 0.9, 2.5), g.scroll = o - (t - he) / g.ppm, fo(), g.dirty = true, ur();
}
function fr() {
  !xe() || !g.w || (g.ppm = In(), g.scroll = 0, g.dirty = true, ur());
}
function Ch() {
  !xe() || !g.w || (g.ppm = Math.max(In(), Sh), g.scroll = 0, fo(), g.dirty = true, ur());
}
var sc = (e, t) => Ou(g.ppm * e, t), Th = (e) => G(e, -10 / g.ppm, Math.max(0, xe() - vt() / g.ppm + 30 / g.ppm));
function Ru(e) {
  g.scrollTo = Th(e);
}
function fo() {
  g.scroll = G(g.scroll, -10 / g.ppm, Math.max(0, xe() - vt() / g.ppm + 30 / g.ppm));
}
function $h(e) {
  let t = me(e);
  (t > he + vt() * 0.85 || t < he) && (g.scroll = e - vt() * 0.15 / g.ppm, fo());
}
function Cs(e) {
  let t = me(e);
  (t < he + 20 || t > he + vt() - 20) && (g.scroll = e - vt() * 0.3 / g.ppm, fo(), g.dirty = true);
}
function ur() {
  let e = b("#zSlider");
  if (!e) return;
  let t = Math.log(In() * 0.9), o = Math.log(2.5);
  e.value = Math.round((Math.log(g.ppm) - t) / (o - t) * 100);
}
b("#zSlider").oninput = (e) => {
  let t = Math.log(In() * 0.9), o = Math.log(2.5);
  Ou(Math.exp(t + (o - t) * e.target.value / 100), G(me(pe(n.segs, le())), he, he + vt()));
};
b("#zIn").onclick = () => sc(1.5, G(me(pe(n.segs, le())), he, he + vt()));
b("#zOut").onclick = () => sc(1 / 1.5, G(me(pe(n.segs, le())), he, he + vt()));
b("#zFit").onclick = fr;
function Ee(e, t, o, a, s, i) {
  e.beginPath(), e.roundRect ? e.roundRect(t, o, a, Math.max(0, s), i) : e.rect(t, o, a, s);
}
function aa(e, t, o) {
  if (e.measureText(t).width <= o) return t;
  let a = 0, s = t.length;
  for (; a < s; ) {
    let i = a + s + 1 >> 1;
    e.measureText(t.slice(0, i) + "\u2026").width <= o ? a = i : s = i - 1;
  }
  return a > 0 ? t.slice(0, a) + "\u2026" : "";
}
function Fh() {
  g.dirty = false;
  let e = kh, t = window.devicePixelRatio || 1, o = Ht();
  e.setTransform(t, 0, 0, t, 0, 0), e.clearRect(0, 0, g.w, g.h), e.fillStyle = "#131317", e.fillRect(0, 0, g.w, g.h), Iu(), e.fillStyle = "#17171c", e.fillRect(he, o.capY - 3, g.w, o.capH + 6), e.fillRect(he, o.vidY - 3, g.w, o.vidH + 6);
  for (let f of o.ov) e.fillRect(he, f.y - 3, g.w, f.h + 6);
  o.musH && e.fillRect(he, o.musY - 3, g.w, o.musH + 6), o.audH && e.fillRect(he, o.audY - 3, g.w, o.audH + 6), e.save(), e.beginPath(), e.rect(he, o.ruler, g.w - he, oa() - o.ruler), e.clip(), e.textBaseline = "middle";
  let a = g.drag && g.drag.type === "seg" && g.drag.gx != null ? g.drag : null, s = [];
  {
    let f = 0, u = 0;
    n.segs.forEach((h, p) => {
      if (a && a.set.has(p)) {
        s[p] = null;
        return;
      }
      a && u === a.target && (a.slot = f, f += a.len), s[p] = f, f += h.end - h.start, u++;
    }), a && a.target >= u && (a.slot = f);
  }
  n.segs.forEach((f, u) => {
    if (s[u] == null) return;
    let h = f.end - f.start, p = me(s[u]), m = me(s[u] + h);
    if (m < he || p > g.w) return;
    let y = u === n.selSeg || g.msel.segs.has(u), v = Math.max(2, m - p - 2);
    Ee(e, p + 1, o.vidY, v, o.vidH, 7), e.fillStyle = y ? "#33301f" : "#1b2b2b", e.fill(), e.lineWidth = y ? 2 : 1, e.strokeStyle = y ? "#f0c64a" : "#2f4847", e.stroke();
    let w = n.isAudio ? o.vidH - 4 : zu(o), x = o.vidH - w - 2;
    if (e.save(), Ee(e, p + 2, o.vidY + 1, v - 2, o.vidH - 2, 6), e.clip(), n.strip && !n.isAudio && x > 12) {
      let T = x * n.W / n.H;
      for (let k = p + 1; k < Math.min(m, g.w); k += T) {
        if (k + T < he) continue;
        let $ = f.start + (k - p + T / 2) / g.ppm, M = n.strip.imgs[Math.min(n.strip.imgs.length - 1, Math.max(0, Math.round($ / n.strip.step)))];
        M ? e.drawImage(M, k, o.vidY + 1, T, x) : (e.fillStyle = "#20262a", e.fillRect(k, o.vidY + 1, T - 1, x));
      }
      y && (e.fillStyle = "rgba(240,198,74,.12)", e.fillRect(p, o.vidY, v + 2, x + 1));
    }
    let C = n.isAudio ? n.peaks : n.camPeaks;
    if (C) {
      let { rate: T, data: k } = C, $ = o.vidY + o.vidH - w - 1, M = $ + w / 2, E = w / 2 - 1, O = n.isAudio ? 1 : Zt(Lr(f) + (n.mix.compound ? n.mix.compDb : 0) + (n.mix.camDb || 0));
      e.fillStyle = "#10181a", e.fillRect(p, $, v + 2, w + 1), e.fillStyle = n.mix && n.mix.camMute && !n.isAudio ? "rgba(120,120,130,.35)" : y ? "rgba(240,198,74,.75)" : "rgba(110,205,195,.7)";
      let z = Dt.size ? 1 : 2;
      Dt.size && (e.save(), e.fillStyle = "rgba(255,255,255,.08)", e.fillRect(p, M - 0.5, v + 2, 1), e.restore());
      for (let A = Math.max(p, he); A < Math.min(m, g.w); A += z) {
        let q = f.start + (A - p) / g.ppm, Y = q + z / g.ppm, R = 0;
        for (let ne = Math.floor(q / 1e3 * T); ne < Math.ceil(Y / 1e3 * T) && ne < k.length; ne++) k[ne] > R && (R = k[ne]);
        R = Hf(Math.min(1, R * O)), R > 0 && e.fillRect(A, M - R * E, z === 1 ? 1 : 1.5, Math.max(1, R * E * 2));
      }
    }
    if (e.restore(), v > 46) {
      let T = [f.shot && f.shot !== "full" ? Po[f.shot] : "", f.fx && f.fx.move && f.fx.move !== "none" ? xo[f.fx.move].name : "", f.kf && f.kf.length ? "Keyframes" : f.adj && (f.adj.z > 1.001 || f.adj.x || f.adj.y) ? "Reframed" : ""].filter(Boolean).join(" \xB7 "), k = ct(f.start), $ = !ut(n.clips[k]);
      $ && (e.fillStyle = "rgba(60,30,10,.85)", e.fillRect(p + 1, o.vidY + 1, v, o.vidH - 2));
      let M = `${$ ? "Missing: " + n.clips[k].name + " \xB7 " : ""}${n.clips.length > 1 ? "Video " + (k + 1) : u + 1} \xB7 ${h >= 6e4 ? it(h).replace(/\.\d+$/, "") : (h / 1e3).toFixed(1) + "s"}${T ? " \xB7 " + T : ""}`;
      e.font = "600 11px Figtree, sans-serif";
      let E = Math.min(e.measureText(M).width + 12, v - 8), O = Math.max(p, he) + 5;
      e.fillStyle = "rgba(0,0,0,.62)", Ee(e, O, o.vidY + 5, E, 18, 5), e.fill(), e.fillStyle = T ? "#ffe29a" : "#e6e6ea", e.fillText(aa(e, M, E - 10), O + 6, o.vidY + 14.5);
    }
    if (f.hidden && ks(e, p + 1, o.vidY, v, o.vidH), u > 0 && f.tr && f.tr.type && f.tr.type !== "none" && f.tr.sfx && ws(e, p + 11, o.vidY + o.vidH / 2 - 15, false), u > 0 && f.tr && f.tr.type && f.tr.type !== "none") {
      let T = o.vidY + o.vidH / 2, k = 7;
      e.save(), e.fillStyle = "#f0c64a", e.strokeStyle = "#131317", e.lineWidth = 2, e.beginPath(), e.moveTo(p, T - k), e.lineTo(p + k, T), e.lineTo(p, T + k), e.lineTo(p - k, T), e.closePath(), e.fill(), e.stroke(), e.restore();
    }
    if (Ee(e, p + 1, o.vidY, v, o.vidH, 7), e.lineWidth = y ? 2 : 1, e.strokeStyle = y ? "#f0c64a" : "#2f4847", e.stroke(), (y || g.hover?.seg === u) && (e.fillStyle = "#f0c64a", Ee(e, p, o.vidY + o.vidH / 2 - 12, 4, 24, 2), e.fill(), Ee(e, p + v - 2, o.vidY + o.vidH / 2 - 12, 4, 24, 2), e.fill()), f.kf && f.kf.length && !n.isAudio) {
      let T = Du(o), k = le(), $ = f.kf.filter((M) => M.t >= f.start - 1 && M.t <= f.end + 1).map((M) => [p + 1 + (M.t - f.start) * g.ppm, M]);
      $.length > 1 && (e.strokeStyle = "rgba(255,255,255,.35)", e.lineWidth = 1.5, e.beginPath(), e.moveTo($[0][0], T), e.lineTo($[$.length - 1][0], T), e.stroke());
      for (let [M, E] of $) {
        if (M < he - 6 || M > g.w + 6) continue;
        let O = Math.abs(E.t - k) <= Ja || g.hover && g.hover.kf === E;
        e.save(), e.translate(M, T), e.rotate(Math.PI / 4), e.fillStyle = O ? "#f0c64a" : "#ffffff", e.strokeStyle = "rgba(0,0,0,.7)", e.lineWidth = 1.5, e.fillRect(-4.5, -4.5, 9, 9), e.strokeRect(-4.5, -4.5, 9, 9), e.restore();
      }
    }
  });
  for (let f = 0; f < n.caps.length; f++) {
    let u = n.caps[f], h = u.words.filter((E) => !E.cut && !ua(E.text));
    if (!h.length) continue;
    let [p, m] = Ys(u), y = me(p), v = me(m);
    if (v < he || y > g.w) continue;
    let w = f === n.sel || g.msel.caps.has(f), x = f === g.hoverCap, C = Math.max(3, v - y - 3), T = o.capY + o.capH / 2, k = e.createLinearGradient(0, o.capY, 0, o.capY + o.capH);
    k.addColorStop(0, w ? "#a8701f" : x ? "#8e5f1d" : "#7a5119"), k.addColorStop(1, w ? "#8a5a17" : x ? "#744c16" : "#633f13"), Ee(e, y + 1, o.capY, C, o.capH, 6), e.fillStyle = k, e.fill(), e.lineWidth = w ? 2 : 1, e.strokeStyle = w ? "#ffffff" : "rgba(0,0,0,.35)", e.stroke();
    let $ = y + 8;
    if (C > 46 && (e.fillStyle = "rgba(0,0,0,.28)", Ee(e, y + 6, T - 8, 16, 16, 4), e.fill(), e.font = "800 11px Figtree, sans-serif", e.fillStyle = "#ffe2ad", e.fillText("T", y + 10.5, T + 0.5), $ = y + 28), C / Math.max(1, u.words.length) >= 34 && u.words.length > 1) e.save(), Ee(e, y + 1, o.capY, C, o.capH, 6), e.clip(), e.font = "600 12.5px Figtree, sans-serif", u.words.forEach((E, O) => {
      let z = Math.max(me(et(E.start)), y + 1), A = O < u.words.length - 1 ? me(et(u.words[O + 1].start)) : y + C;
      O > 0 && (e.fillStyle = "rgba(0,0,0,.35)", e.fillRect(Math.round(z), o.capY + 6, 1, o.capH - 12), e.fillStyle = "rgba(255,255,255,.12)", e.fillRect(Math.round(z) + 1, o.capY + 6, 1, o.capH - 12));
      let q = O === 0 ? $ : z + 6;
      A - q < 10 || (e.fillStyle = E.cut ? "rgba(255,246,230,.35)" : E.accent ? "#ffd36b" : "#fff6e6", e.fillText(aa(e, E.text, A - q - 4), q, T + 0.5));
    }), e.restore();
    else if (C > 24) {
      e.font = "600 12.5px Figtree, sans-serif", e.fillStyle = "#fff6e6";
      let E = h.some((O) => O.accent);
      e.fillText(aa(e, h.map((O) => O.text).join(" "), y + C - $ - (E && C > 70 ? 18 : 6)), $, T + 0.5), E && C > 70 && (e.fillStyle = "#ffd36b", e.beginPath(), e.arc(y + C - 8, T, 3, 0, Math.PI * 2), e.fill());
    }
    u.hidden && ks(e, y + 1, o.capY, C, o.capH), C > 30 && (u.sfx || n.capSfx.mode === "all" && !u.sfxOff || n.capSfx.mode === "all" && u.sfxOff) && ws(e, y + C - 11, o.capY + 8, n.capSfx.mode === "all" && u.sfxOff && !u.sfx, true), w ? (e.fillStyle = "#ffffff", Ee(e, y + 1, o.capY, 6, o.capH, 3), e.fill(), Ee(e, y + C - 5, o.capY, 6, o.capH, 3), e.fill(), e.fillStyle = "#7a5119", e.fillRect(y + 3.5, T - 5, 1, 10), e.fillRect(y + C - 2.5, T - 5, 1, 10)) : x && (e.fillStyle = "rgba(255,255,255,.55)", Ee(e, y + 1, T - 9, 3, 18, 2), e.fill(), Ee(e, y + C - 2, T - 9, 3, 18, 2), e.fill()), o.wordH && h.forEach((E, O) => {
      let z = me(et(E.start)), A = me(et(O < h.length - 1 ? h[O + 1].start : u.end));
      A < he || A - z < 1 || (Ee(e, z + 1, o.wordY, Math.max(1, A - z - 2), o.wordH, 5), e.fillStyle = E.accent ? "rgba(212,166,42,.32)" : O % 2 ? "#1f1f26" : "#23232b", e.fill(), A - z > 14 && (e.font = `${E.accent ? 700 : 500} 12.5px Figtree, sans-serif`, e.fillStyle = E.accent ? "#ffe29a" : "#b9b9c3", e.fillText(aa(e, E.text, A - z - 10), z + 6, o.wordY + o.wordH / 2)), e.fillStyle = w ? "#f0c64a" : "#50505b", e.fillRect(Math.round(z), o.wordY + 3, 2, o.wordH - 6));
    });
  }
  if (n.caps.length || (e.font = "500 12.5px Figtree, sans-serif", e.fillStyle = "#6b6b75", e.fillText("No captions yet. Tap Generate captions in the Captions tab.", he + 14, o.capY + o.capH / 2)), g.hover && g.hover.x != null && (e.fillStyle = g.hover.snap ? "#5edcff" : "#f0c64a", e.fillRect(g.hover.x - 1.5, g.hover.y0 - 2, 3, g.hover.h + 4)), n.locks) {
    let f = (h, p) => {
      e.fillStyle = "rgba(10,10,12,.38)", e.fillRect(he, h - 3, g.w - he, p + 6);
    }, u = n.locks;
    u.cap && f(o.capY, o.capH + (o.wordH ? o.wordH + 4 : 0));
    for (let h of o.ov) u["L" + h.layer] && f(h.y, h.h);
    u.vid && f(o.vidY, o.vidH), u.mic && o.audH && f(o.audY, o.audH), u.mus && o.musH && f(o.musY, o.musH);
  }
  if (g.drag && g.drag.type === "br" && g.drag.moved && g.drag.part === "body") {
    let f = g.drag, u = f.it, h = me(ye(u)), p = Math.max(6, u.dur * g.ppm), m = null, y = 4;
    if (f.newT === "top" && o.ov.length) m = o.ov[0].y - 6;
    else if (f.newT === "bottom" && o.ov.length) {
      let v = o.ov[o.ov.length - 1];
      m = v.y + v.h + 2;
    } else if (f.tgt != null && f.tgt !== Le(u)) {
      let v = o.ov.find((w) => w.layer === f.tgt);
      v && (m = v.y, y = v.h);
    }
    m != null && (e.save(), e.setLineDash(y > 4 ? [5, 4] : []), e.lineWidth = 2, e.strokeStyle = "#f0c64a", y > 4 ? (Ee(e, h + 1, m, p - 2, y, 6), e.stroke()) : (e.fillStyle = "#f0c64a", e.fillRect(h, m, p, 3), e.font = "700 10.5px Figtree, sans-serif", e.fillText("New track", h + 4, m - 7)), e.restore());
  }
  if (g.dropRepl >= 0 && n.segs[g.dropRepl]) {
    let f = ct(n.segs[g.dropRepl].start), u = 0, h = null;
    if (n.segs.forEach((p) => {
      let m = p.end - p.start;
      if (ct(p.start) === f) {
        let y = me(u), v = Math.max(4, m * g.ppm);
        Ee(e, y + 1, o.vidY, v - 2, o.vidH, 7), e.fillStyle = "rgba(240,198,74,.28)", e.fill(), e.lineWidth = 2, e.strokeStyle = "#f0c64a", e.stroke(), h == null && (h = y);
      }
      u += m;
    }), h != null) {
      let p = "Drop to replace this clip";
      e.font = "700 12px Figtree, sans-serif";
      let m = e.measureText(p).width + 16, y = Math.max(he + 4, h + 6);
      e.fillStyle = "#f0c64a", Ee(e, y, o.vidY + o.vidH / 2 - 11, m, 22, 6), e.fill(), e.fillStyle = "#16140c", e.fillText(p, y + 8, o.vidY + o.vidH / 2 + 0.5);
    }
  }
  if (a) {
    let f = a, u = f.gx - f.grab * g.ppm, h = Math.max(6, f.len * g.ppm), p = me(f.slot);
    e.save(), e.setLineDash([5, 4]), e.lineWidth = 1.5, e.strokeStyle = "rgba(240,198,74,.8)", Ee(e, p + 2, o.vidY + 1, h - 4, o.vidH - 2, 7), e.stroke(), e.setLineDash([]), e.fillStyle = "rgba(240,198,74,.07)", e.fill(), e.restore();
    let m = n.segs[f.i];
    if (e.save(), e.shadowColor = "rgba(0,0,0,.6)", e.shadowBlur = 14, Ee(e, u + 1, o.vidY - 5, h - 2, o.vidH + 10, 8), e.fillStyle = "#2c2a1c", e.fill(), e.shadowBlur = 0, e.clip(), n.strip && !n.isAudio) {
      let y = o.vidH + 10, v = y * n.W / n.H;
      for (let w = u + 1; w < u + h; w += v) {
        let x = m.start + (w - u + v / 2) / g.ppm, C = n.strip.imgs[Math.min(n.strip.imgs.length - 1, Math.max(0, Math.round(x / n.strip.step)))];
        C && (e.globalAlpha = 0.8, e.drawImage(C, w, o.vidY - 5, v, y), e.globalAlpha = 1);
      }
    }
    if (e.restore(), e.lineWidth = 2, e.strokeStyle = "#f0c64a", Ee(e, u + 1, o.vidY - 5, h - 2, o.vidH + 10, 8), e.stroke(), h > 60) {
      let y = (f.set.size > 1 ? f.set.size + " clips" : "Clip " + (f.i + 1)) + " \xB7 " + (f.len / 1e3).toFixed(1) + "s";
      e.font = "700 11.5px Figtree, sans-serif";
      let v = e.measureText(y).width + 12;
      e.fillStyle = "rgba(0,0,0,.7)", Ee(e, u + 6, o.vidY + 1, v, 18, 5), e.fill(), e.fillStyle = "#ffe29a", e.fillText(y, u + 12, o.vidY + 10.5);
    }
  }
  if (g.snapX != null) {
    let f = Math.round(g.snapX) + 0.5, u = oa();
    e.save(), e.strokeStyle = "rgba(94,220,255,.95)", e.lineWidth = 1, e.shadowColor = "rgba(94,220,255,.8)", e.shadowBlur = 6, e.beginPath(), e.moveTo(f, o.ruler), e.lineTo(f, u), e.stroke(), e.shadowBlur = 0, e.fillStyle = "#5edcff", e.beginPath(), e.moveTo(f - 5, o.ruler), e.lineTo(f + 5, o.ruler), e.lineTo(f, o.ruler + 6), e.fill(), e.beginPath(), e.moveTo(f - 5, u), e.lineTo(f + 5, u), e.lineTo(f, u - 6), e.fill(), e.restore();
  }
  if (o.ov.length && Gm(e, o), o.musH && Ym(e, o), o.audH) {
    let f = 0, u = n.micPeaks, h = n.mix.micMute;
    n.segs.forEach((p, m) => {
      let y = p.end - p.start, v = me(f), w = me(f + y);
      if (f += y, w < he || v > g.w) return;
      let x = Math.max(2, w - v - 2), C = n.selAud && !n.mix.compound || qt().has(m) || n.mix.compound && (m === n.selSeg || g.msel.segs.has(m));
      if (Ee(e, v + 1, o.audY, x, o.audH, 6), e.fillStyle = h ? "#1c2420" : C ? "#244a3c" : "#1d3a31", e.fill(), e.save(), Ee(e, v + 2, o.audY + 1, x - 2, o.audH - 2, 5), e.clip(), u) {
        let { rate: T, data: k } = u, $ = o.audY + o.audH / 2 + 4, M = o.audH / 2 - 8;
        e.fillStyle = h ? "rgba(120,140,130,.35)" : C ? "rgba(160,255,210,.9)" : "rgba(95,220,170,.75)";
        let E = Dt.size ? 1 : 2, O = Zt((p.mvol || 0) + (n.mix.micDb || 0));
        Dt.size && (e.fillStyle = "rgba(255,255,255,.08)", e.fillRect(v, $ - 0.5, x + 2, 1), e.fillStyle = h ? "rgba(120,140,130,.35)" : C ? "rgba(160,255,210,.9)" : "rgba(95,220,170,.8)");
        for (let z = Math.max(v, he); z < Math.min(w, g.w); z += E) {
          let A = p.start + (z - v) / g.ppm, q = A + E / g.ppm, Y = 0;
          for (let R = Math.floor(A / 1e3 * T); R < Math.ceil(q / 1e3 * T) && R < k.length; R++) k[R] > Y && (Y = k[R]);
          Y = Hf(Math.min(1, Y * O)), Y > 0 && e.fillRect(z, $ - Y * M, E === 1 ? 1 : 1.5, Math.max(1, Y * M * 2));
        }
      }
      if (e.restore(), x > 60 && (m === 0 || v >= he - 4 || w > he + 80)) {
        let T = n.mix.micDb, k = (n.ext ? n.ext.name : "Mic") + (n.extFile ? "" : " (missing)") + (T ? ` \xB7 ${T > 0 ? "+" : ""}${T.toFixed(1)} dB` : "");
        e.font = "600 11px Figtree, sans-serif";
        let $ = Math.min(e.measureText(k).width + 12, x - 8), M = Math.max(v, he) + 5;
        e.fillStyle = "rgba(0,0,0,.45)", Ee(e, M, o.audY + 4, $, 16, 4), e.fill(), e.fillStyle = "#d8fff0", e.fillText(aa(e, k, $ - 10), M + 6, o.audY + 12.5);
      }
      if (Ee(e, v + 1, o.audY, x, o.audH, 6), e.lineWidth = C ? 2 : 1, e.strokeStyle = C ? "#7dffc9" : "#2c5a4a", e.stroke(), p.moff && x > 46) {
        let T = `${p.moff < 0 ? "+" : "-"}${(Math.abs(p.moff) / 1e3).toFixed(2)}s`;
        e.font = "600 10px Figtree, sans-serif";
        let k = e.measureText(T).width + 10, $ = Math.min(w, g.w) - k - 5;
        e.fillStyle = "rgba(240,198,74,.92)", Ee(e, $, o.audY + o.audH - 19, k, 15, 4), e.fill(), e.fillStyle = "#17140a", e.fillText(T, $ + 5, o.audY + o.audH - 11);
      }
      n.mix.compound && (e.strokeStyle = "rgba(240,198,74,.8)", e.lineWidth = 1.5, e.setLineDash([6, 3]), Ee(e, v - 1, o.vidY - 3, x + 4, o.audY + o.audH - o.vidY + 6, 8), e.stroke(), e.setLineDash([]));
    });
  }
  if (g.box) {
    let f = g.box;
    e.fillStyle = "rgba(240,198,74,.10)", e.fillRect(f.x, f.y, f.w, f.h), e.strokeStyle = "rgba(240,198,74,.85)", e.lineWidth = 1, e.setLineDash([5, 3]), e.strokeRect(f.x + 0.5, f.y + 0.5, f.w, f.h), e.setLineDash([]);
  }
  e.restore(), e.save(), e.beginPath(), e.rect(he, 0, g.w - he, g.h), e.clip(), e.fillStyle = "#0f0f12", e.fillRect(he, 0, g.w, o.ruler), e.fillStyle = "#26262c", e.fillRect(he, o.ruler - 1, g.w, 1), e.textBaseline = "middle";
  let r = [100, 200, 500, 1e3, 2e3, 5e3, 1e4, 15e3, 3e4, 6e4, 12e4].find((f) => f * g.ppm >= 80) || 12e4;
  e.font = "11px Figtree, sans-serif", e.fillStyle = "#7a7a84", e.strokeStyle = "#2e2e36", e.lineWidth = 1;
  for (let f = Math.max(0, Math.floor(bt(he) / r) * r); f < bt(g.w); f += r) {
    let u = Math.round(me(f)) + 0.5;
    e.beginPath(), e.moveTo(u, 17), e.lineTo(u, o.ruler), e.stroke(), e.fillText(r < 1e3 ? (f / 1e3).toFixed(1) + "s" : it(f).replace(/\.\d+$/, ""), u + 4, 10);
    for (let h = 1; h < 5; h++) {
      let p = Math.round(me(f + r * h / 5)) + 0.5;
      e.beginPath(), e.moveTo(p, 22), e.lineTo(p, o.ruler), e.stroke();
    }
  }
  for (let f of n.markers) {
    let u = Math.round(me(pe(n.segs, f.t))) + 0.5;
    u < he - 6 || u > g.w + 6 || (e.fillStyle = f.color || "#4dd2ff", e.beginPath(), e.moveTo(u - 5, 14), e.lineTo(u + 5, 14), e.lineTo(u + 5, 21), e.lineTo(u, 26), e.lineTo(u - 5, 21), e.closePath(), e.fill(), e.strokeStyle = "rgba(77,210,255,.25)", e.beginPath(), e.moveTo(u, o.ruler), e.lineTo(u, g.h), e.stroke());
  }
  Cg(e, o), Mg(e, o), g.lastFull = performance.now();
  let l = Math.round(me(pe(n.segs, le()))) + 0.5;
  n.media && !n.media.paused || (e.strokeStyle = "#f0c64a", e.lineWidth = 2, e.beginPath(), e.moveTo(l, 4), e.lineTo(l, g.h), e.stroke(), e.fillStyle = "#f0c64a", Ee(e, l - 7, 2, 14, 16, 3), e.fill(), e.beginPath(), e.moveTo(l - 7, 16), e.lineTo(l + 7, 16), e.lineTo(l, 23), e.fill());
  let c = Ss();
  if (c > 0) {
    let f = oa() - o.ruler - 4, u = Math.max(24, f * (oa() - o.ruler) / (oa() - o.ruler + c)), h = o.ruler + 2 + (f - u) * (g.vs / c);
    e.fillStyle = "rgba(255,255,255,.05)", Ee(e, g.w - 9, o.ruler + 2, 6, f, 3), e.fill(), e.fillStyle = g.drag && g.drag.type === "vbar" ? "rgba(240,198,74,.8)" : "rgba(255,255,255,.28)", Ee(e, g.w - 9, h, 6, u, 3), e.fill(), g.vbar = { y: h, h: u, trackH: f };
  } else g.vbar = null;
  e.restore(), e.fillStyle = "#111114", e.fillRect(0, 0, he, g.h), e.fillStyle = "#26262c", e.fillRect(he - 1, 0, 1, g.h), e.save(), e.beginPath(), e.rect(0, o.ruler, he, oa() - o.ruler), e.clip(), g.heads = [];
  let d = (f, u, h, p, m, y, v, w, x) => {
    if (u + h < o.ruler || u > g.h) return;
    let C = w && n.locks && n.locks[w];
    e.fillStyle = C ? "#1d1a14" : "#18181d", Ee(e, 6, u, he - 14, h, 6), e.fill();
    let T = u + Math.min(h / 2, 14);
    if (w && (Vm(e, 19, T, C), g.heads.push({ x: 10, y: T - 9, w: 18, h: 18, key: "lock:" + w, tip: C ? "Unlock track|You can edit it again" : "Lock track|Nothing on it can be moved, cut or deleted" })), Jm(e, x || f, 44, T, C ? "#c9a54a" : "#8d8d98"), p) {
      let k = he - 28, $ = u + Math.min(h / 2, 14) - 9;
      e.fillStyle = m ? "rgba(255,255,255,.06)" : "rgba(239,90,76,.18)", Ee(e, k, $, 18, 18, 4), e.fill(), Hu(e, p, k + 9, $ + 9, m ? "#b8b8c2" : "#ff8a7a", m), g.heads.push({ x: k, y: $, w: 18, h: 18, key: y, tip: v });
    }
  };
  if (d("caps", o.capY, o.capH, "eye", !n.capHidden, "caps", n.capHidden ? "Show captions|In the preview and the export" : "Hide captions|In the preview and the export", "cap"), o.capY + o.capH > o.ruler) {
    let f = he - 48, u = o.capY + Math.min(o.capH / 2, 14) - 9;
    e.fillStyle = g.words ? "rgba(240,198,74,.18)" : "rgba(255,255,255,.06)", Ee(e, f, u, 18, 18, 4), e.fill(), e.font = "700 9.5px Figtree, sans-serif", e.fillStyle = g.words ? "#f0c64a" : "#b8b8c2", e.fillText("Aa", f + 3, u + 9.5), g.heads.push({ x: f, y: u, w: 18, h: 18, key: "words", tip: g.words ? "Hide word timing" : "Show word timing|Drag single words to fix their timing" });
  }
  o.wordH && d("words", o.wordY, o.wordH, null);
  for (let f of o.ov) {
    let u = n.layerHide && n.layerHide[f.layer];
    d(Hl(f.layer), f.y, f.h, "eye", !u, "lay:" + f.layer, u ? "Show this track" : "Hide this track|In the preview and the export", "L" + f.layer);
  }
  d("video", o.vidY, o.vidH, n.isAudio ? null : "speaker", !(n.mix && n.mix.camMute), "cam", n.mix && n.mix.camMute ? "Turn camera sound on" : "Mute camera sound", "vid"), o.audH && d("mic", o.audY, o.audH, "speaker", !n.mix.micMute, "mic", n.mix.micMute ? "Turn mic on" : "Mute mic", "mic"), o.musH && d("music", o.musY, o.musH, "speaker", !n.music.mute, "music", n.music.mute ? "Turn music on" : "Mute music", "mus"), e.restore(), e.fillStyle = "#111114", e.fillRect(0, 0, he, o.ruler), e.font = "10.5px ui-monospace, Menlo, Consolas, monospace", e.fillStyle = "#f0c64a", e.fillText(it(pe(n.segs, le())), 8, 13), Ah(e);
}
function Ts() {
  let e = Math.max(xe(), 1e3), t = e + 40 / g.ppm, o = he + 6, a = g.w - he - 22, s = vt() / g.ppm, i = Math.max(28, Math.min(a, a * s / t)), r = o + G((g.scroll + 10 / g.ppm) / t, 0, 1) * a;
  return { x0: o, tw: a, C: t, x: Math.min(r, o + a - i), w: i, y: g.h - Ca + 3, h: Ca - 6 };
}
function Ah(e) {
  let t = Ts(), o = g.drag && g.drag.type === "hbar", a = g.hbHover;
  e.fillStyle = "#111114", e.fillRect(0, g.h - Ca, g.w, Ca), e.fillStyle = "#22222a", e.fillRect(0, g.h - Ca, g.w, 1), e.fillStyle = "rgba(255,255,255,.05)", Ee(e, t.x0, t.y, t.tw, t.h, t.h / 2), e.fill();
  let s = t.x0 + G((pe(n.segs, le()) + 10 / g.ppm) / t.C, 0, 1) * t.tw;
  e.fillStyle = o || a ? "rgba(240,198,74,.55)" : "rgba(255,255,255,.2)", Ee(e, t.x, t.y, t.w, t.h, t.h / 2), e.fill(), e.fillStyle = o || a ? "#f0c64a" : "rgba(255,255,255,.55)";
  for (let i of [t.x + 5, t.x + t.w - 5]) e.beginPath(), e.arc(i, t.y + t.h / 2, 3, 0, Math.PI * 2), e.fill();
  e.fillStyle = "#f0c64a", e.fillRect(Math.round(s), t.y - 1, 2, t.h + 2), e.fillStyle = "#5c5c66", e.font = "600 9.5px Figtree, sans-serif", e.fillText("ZOOM", 12, g.h - Ca / 2 + 0.5);
}
function Lh(e) {
  let t = Ts();
  return e < t.x0 - 4 ? null : Math.abs(e - t.x) <= 8 ? "l" : Math.abs(e - (t.x + t.w)) <= 8 ? "r" : e > t.x && e < t.x + t.w ? "body" : "track";
}
function Hu(e, t, o, a, s, i) {
  e.save(), e.translate(o, a), e.strokeStyle = s, e.fillStyle = s, e.lineWidth = 1.4, e.lineJoin = "round", e.lineCap = "round", t === "speaker" ? (e.beginPath(), e.moveTo(-6, -2), e.lineTo(-3, -2), e.lineTo(1, -5.5), e.lineTo(1, 5.5), e.lineTo(-3, 2), e.lineTo(-6, 2), e.closePath(), e.fill(), i ? (e.beginPath(), e.arc(1.5, 0, 3.5, -0.9, 0.9), e.stroke(), e.beginPath(), e.arc(1.5, 0, 6.2, -0.9, 0.9), e.stroke()) : (e.beginPath(), e.moveTo(3.5, -3), e.lineTo(8, 3), e.moveTo(8, -3), e.lineTo(3.5, 3), e.stroke())) : t === "eye" && (e.beginPath(), e.moveTo(-7, 0), e.quadraticCurveTo(0, -7, 7, 0), e.quadraticCurveTo(0, 7, -7, 0), e.stroke(), e.beginPath(), e.arc(0, 0, 2.2, 0, Math.PI * 2), e.fill(), i || (e.beginPath(), e.moveTo(-6, 6), e.lineTo(6, -6), e.stroke())), e.restore();
}
function Df(e) {
  let t = null, o = 1 / 0, a = -1;
  for (let s = 0; s < n.caps.length; s++) {
    let i = n.caps[s];
    if (i.words.every((m) => m.cut)) continue;
    let [r, l] = Ys(i), c = me(r), d = me(l);
    if (d < e - 12 || c > e + 12) continue;
    let f = e >= c && e <= d;
    f && (a = s);
    let u = Math.min(9, Math.max(4, (d - c) / 3)), h = Math.abs(e - c) + (f ? 0 : 0.5), p = Math.abs(e - d) + (f ? 0 : 0.5);
    Math.abs(e - c) <= u && h < o && (o = h, t = { type: "trimL", i: s }), Math.abs(e - d) <= u && p < o && (o = p, t = { type: "trimR", i: s });
  }
  return t || (a >= 0 ? { type: "move", i: a } : null);
}
var Du = (e) => {
  let t = zu(e);
  return e.vidY + e.vidH - t - 12;
};
function Gs(e, t) {
  let o = Ht();
  if (t >= g.h - Ca) {
    let s = Lh(e);
    return s ? { type: "hbar", part: s } : { type: "none" };
  }
  if (e < he) {
    let s = (g.heads || []).find((i) => e >= i.x - 2 && e <= i.x + i.w + 2 && t >= i.y - 2 && t <= i.y + i.h + 2);
    return s ? { type: "head", key: s.key, tip: s.tip } : { type: "none" };
  }
  if (g.vbar && e >= g.w - 12 && t > o.ruler) return { type: "vbar" };
  if (o.musH && t >= o.musY - 3 && t <= o.musY + o.musH + 3) return e <= me(xe()) ? { type: "mus" } : { type: "seek" };
  for (let s of o.ov) if (!(t < s.y - 3 || t > s.y + s.h + 3)) {
    for (let i of [...n.broll].reverse()) {
      if (Le(i) !== s.layer) continue;
      let r = ye(i), l = me(r), c = me(r + i.dur);
      if (e < l - 6 || e > c + 6) continue;
      let d = Math.min(8, (c - l) / 4);
      return { type: "br", id: i.id, part: e <= l + d ? "l" : e >= c - d ? "r" : "body" };
    }
    return { type: "seek" };
  }
  if (o.audH && t >= o.audY - 3 && t <= o.audY + o.audH + 3) {
    let s = 0;
    for (let i = 0; i < n.segs.length; i++) {
      let r = n.segs[i].end - n.segs[i].start, l = me(s), c = me(s + r);
      if (s += r, e >= l && e <= c) return { type: "aud", i };
    }
  }
  let a = me(pe(n.segs, le()));
  if (t < o.ruler) {
    let s = n.markers.find((i) => Math.abs(me(pe(n.segs, i.t)) - e) <= 6 && t >= 10);
    if (s) return { type: "marker", m: s };
  }
  if (t < o.ruler || Math.abs(e - a) <= 5) return { type: "seek" };
  if (t >= o.vidY - 3 && t <= o.vidY + o.vidH + 3) {
    let s = 0, i = Du(o);
    if (!n.isAudio && Math.abs(t - i) <= 8) {
      let r = 0;
      for (let l = 0; l < n.segs.length; l++) {
        let c = n.segs[l], d = me(r);
        if (r += c.end - c.start, c.kf) {
          for (let f of c.kf) if (f.t >= c.start - 1 && f.t <= c.end + 1 && Math.abs(d + 1 + (f.t - c.start) * g.ppm - e) <= 7) return { type: "kf", i: l, k: f };
        }
      }
    }
    for (let r = 0; r < n.segs.length; r++) {
      let l = n.segs[r].end - n.segs[r].start, c = me(s), d = me(s + l);
      if (s += l, e < c - 8 || e > d + 8) continue;
      let f = Math.min(9, (d - c) / 3);
      if (Math.abs(e - c) <= f && (e >= c || r === 0)) return { type: "segL", i: r };
      if (Math.abs(e - d) <= f && (e <= d || r === n.segs.length - 1)) return { type: "segR", i: r };
      if (Math.abs(e - c) <= f) return { type: "segL", i: r };
      if (Math.abs(e - d) <= f && r === n.segs.length - 1) return { type: "segR", i: r };
      if (e >= c && e <= d) return { type: "seg", i: r };
    }
  }
  if (t >= o.capY - 3 && t <= o.capY + o.capH + 3) {
    let s = Df(e);
    if (s) return s;
  }
  if (t >= o.wordY - 3 && t <= o.wordY + o.wordH + 3) {
    let s = null, i = 8;
    if (n.caps.forEach((l, c) => l.words.forEach((d, f) => {
      if (d.cut) return;
      let u = Math.abs(me(et(d.start)) - e);
      u < i && (i = u, s = { type: "word", i: c, k: f });
    })), s) return s;
    let r = Df(e);
    if (r && r.type === "move") return { type: "pick", i: r.i };
  }
  return { type: "seek" };
}
function Eh(e = {}) {
  let t = [0, xe()];
  e.head || t.push(pe(n.segs, le()));
  let o = 0;
  for (let s of n.segs) o += s.end - s.start, t.push(o);
  let a = e.cap != null && e.cap >= 0 && g.drag && g.drag.i === e.cap ? g.drag : null;
  if (n.caps.forEach((s, i) => {
    i === e.cap || e.caps && e.caps.has(i) || a && (i === e.cap - 1 || i === e.cap + 1) || t.push(...Ys(s));
  }), a) for (let s of [a.po, a.no]) s && t.push(et(s.start), Ws(s.end));
  for (let s of n.broll) {
    if (s.id === e.br) continue;
    let i = ye(s);
    t.push(i, i + s.dur);
  }
  for (let s of n.markers || []) t.push(pe(n.segs, s.t));
  return t;
}
function Ma(e, t, o = 9) {
  if (!g.snapOn) return e;
  let a = null, s = o;
  for (let i of Eh(t)) {
    let r = Math.abs(me(i) - me(e));
    r < s && (s = r, a = i);
  }
  if (a == null) return e;
  if ((g.snapX == null || Math.abs(g.snapX - me(a)) > 0.5) && (g.snapX = me(a), g.lastSnap !== a)) {
    g.lastSnap = a;
    try {
      navigator.vibrate && navigator.vibrate(4);
    } catch {
    }
  }
  return a;
}
function ps(e, t) {
  if (!g.snapOn) return e;
  let o = et(e), a = Ma(o, { cap: t ?? -1 });
  return a === o ? e : bs(a);
}
var So = b("#tlTip");
function co(e, t, o) {
  So.innerHTML = o, So.style.display = "block";
  let a = g.wrap.getBoundingClientRect();
  So.style.left = G(e + 14, 4, a.width - So.offsetWidth - 4) + "px", So.style.top = Math.max(4, t - So.offsetHeight - 10) + "px";
}
var xn = () => {
  So.style.display = "none", So.classList.remove("mini");
};
function An(e) {
  let t = g.el.getBoundingClientRect();
  return { x: e.clientX - t.left, y: e.clientY - t.top };
}
g.el.addEventListener("pointerdown", (e) => {
  if (Pu(), e.button !== 0) return;
  pr();
  let { x: t, y: o } = An(e), a = Gs(t, o);
  if (a.type === "none") return;
  if (g.el.setPointerCapture(e.pointerId), xn(), a.type === "head" && a.key.startsWith("lock:")) {
    g0(a.key.slice(5));
    return;
  }
  {
    let d = $c(a);
    if (d && st(d)) {
      (g.blade || e.detail > 1) && Oe(d), g.drag = { type: "seek" }, n.media && n.media.pause(), Re(bt(t));
      return;
    }
  }
  let s = Ht(), i = Math.abs(t - me(pe(n.segs, le()))) <= 5;
  {
    let d = !i && !g.blade && !window.__gkReplay && ip(t, o);   // a touch that was a tap or long press never grabs a volume line
    if (d && !st(d.type === "mvol" ? "mic" : d.type === "musvol" ? "mus" : "vid")) {
      if (e.detail > 1) {
        if (S(), d.type === "vol") {
          let u = n.segs[d.i];
          u.grp && (n.grps[u.grp].db = 0), u.vol = 0;
        } else d.type === "mvol" ? n.segs[d.i].mvol = 0 : n.music.db = 0;
        Wt(true), L(), ie(), g.drag = null, g.dirty = true;
        return;
      }
      S();
      let f = d.i != null && g.msel.segs.has(d.i) ? [...g.msel.segs] : d.i != null ? [d.i] : [];
      g.drag = { type: d.type, i: d.i, idx: f, y0: o, base: f.map((u) => d.type === "vol" ? n.segs[u].vol || 0 : n.segs[u].mvol || 0), m0: n.music && n.music.db || 0, g0: d.type === "vol" && n.segs[d.i].grp ? n.grps[n.segs[d.i].grp].db || 0 : null };
      return;
    }
  }
  if (a.type === "seek" && o > s.ruler && !i) {
    g.drag = { type: "box", x0: t, y0: o, add: e.shiftKey || e.ctrlKey || e.metaKey, base: { segs: new Set(g.msel.segs), caps: new Set(g.msel.caps), br: new Set(n.brSel.size ? n.brSel : n.selBr ? [n.selBr] : []) }, moved: false };
    return;
  }
  if (a.type === "seek") {
    g.drag = { type: "seek" }, n.media && n.media.pause(), Re(bt(t));
    return;
  }
  if (e.shiftKey && ["seg", "move", "pick", "trimL", "trimR"].includes(a.type)) {
    g.drag = { type: "box", x0: t, y0: o, add: true, base: { segs: new Set(g.msel.segs), caps: new Set(g.msel.caps), mics: new Set(qt()) }, moved: false, rangeHit: a };
    return;
  }
  if ((e.ctrlKey || e.metaKey) && ["seg", "move", "pick"].includes(a.type)) {
    n.selSeg >= 0 && g.msel.segs.add(n.selSeg), n.sel >= 0 && g.msel.caps.add(n.sel);
    let d = a.type === "seg" ? g.msel.segs : g.msel.caps;
    d.has(a.i) ? d.delete(a.i) : d.add(a.i), n.sel = -1, n.selSeg = -1, g.el.releasePointerCapture(e.pointerId), $s();
    return;
  }
  if (a.type === "marker") {
    n.media && n.media.pause(), gt(a.m.t), g.drag = { type: "seek" };
    return;
  }
  if (a.type === "mus") {
    u0(), n.media && n.media.pause(), Re(bt(t));
    return;
  }
  if (g.blade && ["move", "pick", "trimL", "trimR"].includes(a.type)) {
    let d = Ec(a.i, bt(t));
    d > 0 ? Lc(a.i, d) : P("One word cannot be split.");
    return;
  }
  if (g.blade && ["seg", "segL", "segR", "kf", "seek"].includes(a.type) && o >= Ht().vidY && o <= Ht().vidY + Ht().vidH) {
    n.media && n.media.pause(), g.snapX = null, Re(Ma(bt(t), { head: true }, 7)), g.snapX = null, Pa();
    return;
  }
  if (a.type === "br" && (e.shiftKey || e.ctrlKey || e.metaKey)) {
    Ve(a.id, true);
    return;
  }
  if (a.type === "br" && n.brSel.size > 1 && n.brSel.has(a.id) && a.part === "body") {
    let d = n.broll.filter((f) => n.brSel.has(f.id));
    g.drag = { type: "brg", items: d, o0s: d.map(ye), x0: t, y0: o, moved: false, dup: e.altKey };
    return;
  }
  if (a.type === "br") {
    kt(), Ve(a.id);
    let d = n.broll.find((f) => f.id === a.id);
    g.drag = { type: "br", it: d, part: a.part, x0: t, y0: o, o0: ye(d), dur0: d.dur, in0: d.srcIn || 0, moved: false, dup: e.altKey && a.part === "body" };
    return;
  }
  if (a.type === "head") {
    if (S(), a.key === "words") {
      g.words = !g.words, localStorage.setItem("gc:words", g.words ? "1" : "0"), ho(), Vt(), g.dirty = true;
      return;
    }
    if (a.key === "caps") n.capHidden = !n.capHidden;
    else if (a.key === "cam") n.mix.camMute = !n.mix.camMute;
    else if (a.key === "mic") n.mix.micMute = !n.mix.micMute;
    else if (a.key === "music" && n.music) n.music.mute = !n.music.mute;
    else if (a.key.startsWith("lay:")) {
      let d = +a.key.slice(4);
      n.layerHide = n.layerHide || {}, n.layerHide[d] ? delete n.layerHide[d] : n.layerHide[d] = true;
    }
    Wt(true), n.dirty = true, g.dirty = true, L(), ie();
    return;
  }
  if (a.type === "vbar") {
    g.drag = { type: "vbar", y0: o, vs0: g.vs };
    return;
  }
  if (a.type === "hbar") {
    let d = Ts();
    a.part === "track" && (g.scroll = (t - d.x0) / d.tw * d.C - vt() / g.ppm / 2 - 10 / g.ppm, fo(), g.dirty = true, a.part = "body");
    let f = Ts();
    g.drag = { type: "hbar", part: a.part, x0: t, g: f, s0: g.scroll, l0: g.scroll, r0: g.scroll + vt() / g.ppm }, g.dirty = true;
    return;
  }
  if (a.type === "aud") {
    if (n.media && n.media.pause(), e.ctrlKey || e.metaKey || e.shiftKey) {
      n.selSeg >= 0 && g.msel.segs.add(n.selSeg), n.selAud && (n.selAud = false), qt().has(a.i) ? qt().delete(a.i) : qt().add(a.i), n.sel = -1, n.selSeg = -1, g.el.releasePointerCapture(e.pointerId), $s();
      return;
    }
    qt().has(a.i) || (kt(), n.brSel.clear(), n.sel = -1, n.selSeg = -1, n.selBr = null, n.selMus = false, n.selAud = false, qt().add(a.i), ie()), g.dirty = true;
    let d = [...qt()].sort((f, u) => f - u);
    g.drag = { type: "slip", i: a.i, x0: t, o0: bt(t), moved: false, group: d, m0: d.map((f) => n.segs[f].moff || 0) };
    return;
  }
  if (a.type === "kf") {
    kt(), n.selSeg !== a.i && io(a.i), n.media && n.media.pause(), gt(a.k.t), g.drag = { type: "kf", i: a.i, k: a.k, x0: t, t0: a.k.t, moved: false };
    return;
  }
  if (a.type === "seg" && g.msel.segs.has(a.i) && g.msel.segs.size > 1) {
    let d = n.segs[a.i];
    S(), g.drag = { ...a, x0: t, moved: false, o: { start: d.start, end: d.end }, group: [...g.msel.segs].sort((f, u) => f - u) };
    return;
  }
  if (a.type === "move" && g.msel.caps.has(a.i) && g.msel.caps.size > 1) {
    let d = [...g.msel.caps].sort((p, m) => p - m), f = new Set(d), u = -1 / 0, h = 1 / 0;
    for (let p of d) {
      let m = p - 1;
      for (; m >= 0 && f.has(m); ) m--;
      let y = p + 1;
      for (; y < n.caps.length && f.has(y); ) y++;
      let v = n.caps[p];
      u = Math.max(u, (m >= 0 ? n.caps[m].end : -n.offset) - v.start), h = Math.min(h, (y < n.caps.length ? n.caps[y].start : n.dur) - v.end);
    }
    g.drag = { type: "gmove", i: a.i, ids: d, set: f, x0: t, moved: false, lo: u, hi: h, o: d.map((p) => ({ start: n.caps[p].start, end: n.caps[p].end, words: n.caps[p].words.map((m) => ({ start: m.start, end: m.end })) })) };
    return;
  }
  kt();
  let r = performance.now();
  if (["move", "pick", "trimL", "trimR"].includes(a.type) && g.lastDown && g.lastDown.i === a.i && r - g.lastDown.t < 400) {
    g.lastDown = null, g.el.releasePointerCapture(e.pointerId), ic(a.i);
    return;
  }
  if (g.lastDown = ["move", "pick", "trimL", "trimR"].includes(a.type) ? { i: a.i, t: r } : null, a.type === "pick") {
    so(a.i, true);
    return;
  }
  if (S(), a.type.startsWith("seg")) {
    let d = n.segs[a.i];
    g.drag = { ...a, x0: t, moved: false, o: { start: d.start, end: d.end }, ripple: e.altKey }, io(a.i);
    return;
  }
  let l = n.caps[a.i], c = (d) => d ? { start: d.start, end: d.end, words: d.words.map((f) => ({ start: f.start, end: f.end })) } : null;
  g.drag = { ...a, x0: t, moved: false, o: c(l), po: c(n.caps[a.i - 1]), no: c(n.caps[a.i + 1]) }, so(a.i, false);
});
g.el.addEventListener("pointermove", (e) => {
  let { x: t, y: o } = An(e), a = g.drag;
  if (!a) {
    let p = Gs(t, o), m = Ht(), y = g.hover, v = g.hoverCap;
    if (g.el.style.cursor = p.type === "move" || p.type === "seg" && n.segs.length > 1 ? "grab" : p.type === "seg" || p.type === "pick" ? "pointer" : p.type === "seek" ? o < m.ruler ? "col-resize" : "text" : p.type === "none" ? "default" : "ew-resize", g.hover = null, g.hoverCap = -1, p.type === "head") {
      g.el.style.cursor = "pointer", co(t, o, p.tip.replace("|", " \xB7 ")), g.dirty = true;
      return;
    }
    {
      let x = $c(p);
      if (x && st(x)) {
        g.el.style.cursor = "not-allowed", xn(), g.hover = null, g.hoverCap = -1;
        return;
      }
    }
    p.type === "aud" && (g.el.style.cursor = "pointer");
    {
      let x = !g.blade && ip(t, o), C = g.vlHover;
      if (g.vlHover = x || null, JSON.stringify(C) !== JSON.stringify(g.vlHover) && (g.dirty = true), x) {
        g.el.style.cursor = "ns-resize", co(t, o, "Drag up or down to change the volume");
        return;
      }
    }
    p.type === "br" && (g.el.style.cursor = p.part === "body" ? "grab" : "ew-resize"), p.type === "mus" && (g.el.style.cursor = "pointer");
    let w = p.type === "hbar";
    if (w !== !!g.hbHover && (g.hbHover = w, g.dirty = true), w) {
      g.el.style.cursor = p.part === "body" ? "grab" : p.part === "track" ? "pointer" : "ew-resize", co(t, o, p.part === "body" ? "Drag to move along the timeline" : p.part === "track" ? "Jump here" : "Drag to zoom in or out");
      return;
    }
    if (p.type === "marker") {
      g.el.style.cursor = "pointer", co(t, o, "Marker \xB7 M to remove it");
      return;
    }
    if (g.blade && ["move", "pick", "trimL", "trimR"].includes(p.type)) {
      let x = Ec(p.i, bt(t));
      g.el.style.cursor = "crosshair", xn(), g.hover = x > 0 ? { x: me(et(n.caps[p.i].words[x].start)), y0: m.capY, h: m.capH, snap: true } : null, g.hoverCap = -1, g.dirty = true;
      return;
    }
    if (g.blade && o >= m.vidY && o <= m.vidY + m.vidH) {
      g.el.style.cursor = "crosshair", g.snapX = null;
      let x = me(Ma(bt(t), { head: true }, 7)), C = g.snapX != null;
      g.snapX = null, g.hover = { x, y0: m.vidY, h: m.vidH, snap: C }, g.dirty = true, co(t, o, C ? "Split here \xB7 lined up" : "Split here");
      return;
    }
    p.type === "word" ? g.hover = { x: me(et(n.caps[p.i].words[p.k].start)), y0: m.wordY, h: m.wordH } : p.type === "trimL" || p.type === "trimR" ? (g.hover = { x: me(et(p.type === "trimL" ? n.caps[p.i].start : n.caps[p.i].end)), y0: m.capY, h: m.capH }, g.hoverCap = p.i) : p.type === "move" || p.type === "pick" ? g.hoverCap = p.i : p.type.startsWith("seg") && (g.hover = { seg: p.i }), xn(), (y !== g.hover || v !== g.hoverCap) && (g.dirty = true);
    return;
  }
  if (a.type === "seek") {
    let m = he + 36, y = he + vt() - 36;
    if (g.edge = t < m ? { dir: -1, p: G((m - t) / 36, 0, 1.6) } : t > y ? { dir: 1, p: G((t - y) / 36, 0, 1.6) } : null, !g.edge) {
      g.snapX = null;
      let v = Ma(bt(G(t, he, he + vt())), { head: true }, 6);
      Re(v);
    }
    g.dirty = true;
    return;
  }
  if (a.type === "brg") {
    if (!a.moved && Math.hypot(t - a.x0, o - a.y0) < 4) return;
    if (!a.moved && (a.moved = true, S(), a.dup)) for (let x of a.items) Ms(x);
    let p = xe(), m = Math.min(...a.o0s), y = Math.max(...a.items.map((x, C) => a.o0s[C] + x.dur)), v = (t - a.x0) / g.ppm;
    g.snapX = null;
    let w = Ma(m + v, { br: a.items[0].id });
    v = G(w - m, -m, p - y), a.items.forEach((x, C) => {
      x.t = Xe(n.segs, a.o0s[C] + v);
    }), co(t, o, `${a.items.length} layers \xB7 ${it(m + v)}`), g.dirty = true, n.dirty = true;
    return;
  }
  if (a.type === "br") {
    if (!a.moved && Math.hypot(t - a.x0, o - (a.y0 ?? o)) < 4) return;
    a.moved || (a.moved = true, S(), a.dup && !st(Ft(a.it)) && Ms(a.it));
    let p = a.it, m = (t - a.x0) / g.ppm, y = xe(), v = Jt(p) || {};
    g.snapX = null;
    let w = (M) => Ma(M, { br: p.id }), x = Ht(), C = Le(p), T = n.broll.filter((M) => M !== p && Le(M) === C), k = Math.max(0, ...T.filter((M) => ye(M) + M.dur <= a.o0 + 1).map((M) => ye(M) + M.dur)), $ = Math.min(y, ...T.filter((M) => ye(M) >= a.o0 + a.dur0 - 1).map((M) => ye(M)));
    if (a.part === "body") {
      let M = C, E = null;
      if (x.ov.length) {
        let z = x.ov.find((A) => o >= A.y - 4 && o <= A.y + A.h + 4);
        z ? M = z.layer : o < x.ov[0].y ? (M = null, E = "top") : o > x.ov[x.ov.length - 1].y + x.ov[x.ov.length - 1].h && o < x.vidY && (M = null, E = "bottom");
      }
      a.tgt = M, a.newT = E;
      a.lastY = o; a.toFront = false; a.toBack = false;
      if (p.kind !== "video" && p.kind !== "zoom" && o >= x.capY - 2 && o <= x.capY + x.capH + 2) {
        // top half of the caption row: in front of the captions; bottom half: behind them
        if (o < x.capY + x.capH / 2) a.toFront = true, a.tgt = null, a.newT = "top"; else a.toBack = true, a.tgt = null, a.newT = "bottom";
      }
      { const tp = b("#tlTip"); if (tp) { if (a.toFront || a.toBack) { tp.textContent = a.toFront ? "Drop: in front of the captions" : "Drop: behind the captions"; tp.style.display = "block"; tp.style.left = (t + g.el.offsetLeft + 14) + "px"; tp.style.top = (o + g.el.offsetTop - 30) + "px"; a.tipOn = true; } else if (a.tipOn) { tp.style.display = "none"; a.tipOn = false; } } }
      let O = G(w(a.o0 + m), 0, Math.max(0, y - p.dur));
      M === C && (O = G(O, k, Math.max(k, $ - p.dur)), (O === k && k > 0 || O === $ - p.dur && $ < y) && (g.snapX = me(O === k ? k : $))), p.t = Xe(n.segs, O);
    } else if (a.part === "r") {
      let M = p.react ? 1 / 0 : p.kind === "video" && v.dur ? v.dur - (p.srcIn || 0) : 6e4;
      p.dur = G(w(a.o0 + a.dur0 + m) - a.o0, 300, Math.min(M, y - a.o0, $ - a.o0));
    } else {
      let M = G(w(a.o0 + m), k, a.o0 + a.dur0 - 300);
      p.kind === "video" && (M = Math.max(M, a.o0 - a.in0)), p.t = Xe(n.segs, M), p.dur = a.o0 + a.dur0 - M, p.kind === "video" && (p.srcIn = a.in0 + (M - a.o0));
    }
    co(t, o, `${it(ye(p))} \xB7 ${(p.dur / 1e3).toFixed(1)}s`), g.dirty = true, n.dirty = true;
    return;
  }
  if (a.type === "hbar") {
    let p = a.g, m = (t - a.x0) / p.tw * p.C;
    if (a.part === "body") a.fine == null && (a.fine = 1), Ru(a.s0 + m);
    else {
      let y = vt() / 2.5, v = vt() / (In() * 0.9), w = a.l0, x = a.r0;
      a.part === "l" ? w = Math.min(a.l0 + m, x - y) : x = Math.max(a.r0 + m, w + y);
      let C = G(x - w, y, v);
      g.ppm = vt() / C, g.scroll = a.part === "l" ? x - C : w, fo(), ur();
    }
    g.dirty = true;
    return;
  }
  if (a.type === "vbar") {
    let p = Ss(), m = Ht();
    g.vbar && (g.vs = G(a.vs0 + (o - a.y0) / Math.max(1, g.vbar.trackH - g.vbar.h) * p, 0, p)), g.dirty = true;
    return;
  }
  if (a.type === "kf") {
    if (!a.moved && Math.abs(t - a.x0) < 3) return;
    let p = n.segs[a.i];
    if (!p) return;
    a.moved || (a.moved = true, S()), a.k.t = Math.round(G(a.t0 + (t - a.x0) / g.ppm, p.start + 1, p.end - 1)), p.kf.sort((m, y) => m.t - y.t), gt(a.k.t), co(t, o, `Keyframe at <b>${it(pe(n.segs, a.k.t))}</b>`), g.dirty = true, n.dirty = true;
    return;
  }
  if (a.type === "box") {
    if (!a.moved && Math.hypot(t - a.x0, o - a.y0) < 5) return;
    a.moved = true;
    let p = Ht(), m = Math.min(a.x0, t), y = Math.max(a.x0, t), v = Math.min(a.y0, o), w = Math.max(a.y0, o);
    g.box = { x: m, y: v, w: y - m, h: w - v };
    let x = new Set(a.add ? a.base.segs : []), C = new Set(a.add ? a.base.caps : []);
    if (!st("vid") && w >= p.vidY && v <= p.vidY + p.vidH) {
      let $ = 0;
      n.segs.forEach((M, E) => {
        let O = M.end - M.start, z = me($), A = me($ + O);
        $ += O, A >= m && z <= y && x.add(E);
      });
    }
    !st("cap") && w >= p.capY && v <= p.wordY + p.wordH && n.caps.forEach(($, M) => {
      if ($.words.every((q) => q.cut)) return;
      let [E, O] = Ys($), z = me(E);
      me(O) >= m && z <= y && C.add(M);
    });
    let T = new Set(a.add ? a.base.br || [] : []);
    for (let $ of n.broll) {
      let M = p.ov.find((z) => z.layer === Le($));
      if (!M || st("L" + Le($))) continue;
      let E = me(ye($));
      me(ye($) + $.dur) >= m && E <= y && w >= M.y && v <= M.y + M.h && T.add($.id);
    }
    T.size ? (n.brSel = T, n.selBr = [...T][0], x.clear(), C.clear()) : a.add || (n.brSel = /* @__PURE__ */ new Set());
    let k = new Set(a.add ? a.base.mics || [] : []);
    if (p.audH && !st("mic") && w >= p.audY && v <= p.audY + p.audH) {
      let $ = 0;
      n.segs.forEach((M, E) => {
        let O = M.end - M.start, z = me($), A = me($ + O);
        $ += O, A >= m && z <= y && k.add(E);
      });
    }
    T.size && k.clear(), g.msel = { segs: x, caps: C, mics: k }, n.sel = -1, n.selSeg = -1, k.size && (n.selAud = false), t > g.w - 30 ? (g.scroll += 20 / g.ppm, fo()) : t < he + 20 && (g.scroll -= 20 / g.ppm, fo()), g.dirty = true;
    return;
  }
  if (a.type === "slip") {
    if (!a.moved && Math.abs(t - a.x0) < 4) return;
    a.moved || (a.moved = true, S());
    let p = (t - a.x0) / g.ppm;
    e.shiftKey && (p /= 6), a.group.forEach((y, v) => {
      let w = Math.round(a.m0[v] - p);
      Math.abs(w) < Math.max(8, 6 / g.ppm) && (w = 0), n.segs[y] && (w ? n.segs[y].moff = w : delete n.segs[y].moff);
    });
    let m = n.segs[a.i] && n.segs[a.i].moff || 0;
    co(t, o, m ? `Sound ${m < 0 ? "later" : "earlier"} by ${(Math.abs(m) / 1e3).toFixed(3)} s${a.group.length > 1 ? ` \xB7 ${a.group.length} parts` : ""}` : "Back in the original line-up"), ei(), g.dirty = true;
    return;
  }
  if (a.type === "vol" || a.type === "mvol" || a.type === "musvol") {
    let p = Ht(), m = a.type === "vol" ? ia(p.vidY, p.vidH) : a.type === "mvol" ? ia(p.audY, p.audH) : ia(p.musY, p.musH), y = m.h / (_l - ar), v = (a.y0 - o) / y;
    e.shiftKey && (v /= 5);
    let w = (C) => (C = G(Math.round(C * 2) / 2, ar, _l), Math.abs(C) < 1 ? 0 : C);
    a.type === "musvol" ? n.music.db = w(a.m0 + v) : a.type === "vol" && a.g0 != null ? n.grps[n.segs[a.i].grp].db = w(a.g0 + v) : a.idx.forEach((C, T) => {
      n.segs[C][a.type === "vol" ? "vol" : "mvol"] = w(a.base[T] + v);
    });
    let x = a.type === "musvol" ? n.music.db : a.type === "vol" ? Lr(n.segs[a.i]) : n.segs[a.i].mvol || 0;
    co(t, o, `${a.type === "mvol" ? "Mic" : a.type === "musvol" ? "Music" : a.g0 != null ? "Compound" : a.idx.length > 1 ? a.idx.length + " clips" : "Clip"} volume ${jo(x)}  \xB7  Shift for fine, double-click resets`), Wt(true), g.dirty = true;
    return;
  }
  if (Math.abs(t - a.x0) > 2 && (a.moved = true), !a.moved) return;
  g.snapX = null;
  let s = (t - a.x0) / g.ppm, i = a.o;
  if (a.type === "gmove") {
    if (!a.moved && Math.abs(t - a.x0) < 3) return;
    a.moved || (a.moved = true, S(), n.media && n.media.pause());
    let p = (t - a.x0) / g.ppm, m = a.o[0], y = a.o[a.o.length - 1];
    g.snapX = null;
    let w = ((x) => bs(et(x) + p))(m.start) - m.start;
    {
      let x = Ma(et(m.start + w), { caps: a.set });
      if (g.snapX != null) w = bs(x) - m.start;
      else {
        let C = Ma(Ws(y.end + w), { caps: a.set });
        g.snapX != null && (w = bs(C) - y.end);
      }
    }
    w = G(w, a.lo, Math.max(a.lo, a.hi)), a.ids.forEach((x, C) => {
      let T = n.caps[x], k = a.o[C];
      T.start = k.start + w, T.end = k.end + w, T.words.forEach(($, M) => {
        $.start = k.words[M].start + w, $.end = k.words[M].end + w;
      });
    }), co(t, 6, `<b>${(w >= 0 ? "+" : "") + (w / 1e3).toFixed(2)}s</b>`), So.classList.add("mini"), We(), n.dirty = true, g.dirty = true;
    return;
  }
  if (a.type === "seg") {
    if (n.segs.length < 2) return;
    if (a.grab == null) {
      a.set = new Set(a.group || [a.i]);
      let p = [...a.set].sort((m, y) => m - y);
      a.len = p.reduce((m, y) => m + n.segs[y].end - n.segs[y].start, 0), a.grab = p.filter((m) => m < a.i).reduce((m, y) => m + n.segs[y].end - n.segs[y].start, 0) + bt(a.x0) - Gi(a.i), n.media && n.media.pause();
    }
    a.gx = t, a.target = h1(a.set, bt(t) - a.grab + a.len / 2), t > g.w - 30 ? (g.scroll += 20 / g.ppm, fo()) : t < he + 20 && (g.scroll -= 20 / g.ppm, fo()), g.el.style.cursor = "grabbing", g.dirty = true;
    return;
  }
  if (a.type === "segL" || a.type === "segR") {
    let p = n.segs[a.i], m = n.clips.length > 1 ? n.clips[ct(i.start)] : null, y = m ? m.base : 0, v = m ? m.base + m.dur : n.dur, w = n.segs[a.i - 1], x = n.segs[a.i + 1];
    a.roll0 || (a.roll0 = true, a.pe = !a.ripple && w && Math.abs(w.end - i.start) < 2 ? w.end : null, a.ns = !a.ripple && x && Math.abs(x.start - i.end) < 2 ? x.start : null, a.prevStart = w && w.start, a.nextEnd = x && x.end);
    for (let C of n.segs) C === p || a.type === "segL" && C === w && a.pe != null || a.type === "segR" && C === x && a.ns != null || (C.end <= i.start + 1 && (y = Math.max(y, C.end)), C.start >= i.end - 1 && (v = Math.min(v, C.start)));
    a.type === "segL" ? (a.pe != null && (y = Math.max(y, a.prevStart + 100)), p.start = G(i.start + s, y, p.end - 100), a.pe != null && (w.end = Math.min(a.pe, p.start))) : (a.ns != null && (v = Math.min(v, a.nextEnd - 100)), p.end = G(i.end + s, p.start + 100, v), a.ns != null && (x.start = Math.max(a.ns, p.end))), Gn(n.caps, n.segs), We(), gt(a.type === "segL" ? p.start : p.end - 30), n.dirty = true, g.dirty = true;
    return;
  }
  let r = n.caps[a.i], l = n.caps[a.i - 1], c = n.caps[a.i + 1], d = l ? l.end : -n.offset, f = c ? c.start : n.dur, u = (p) => bs(et(p) + s);
  if (a.type === "move") {
    let p = ps(u(i.start), a.i);
    g.snapX == null && (p = ps(u(i.end), a.i) - (i.end - i.start)), g.snapX == null && (g.lastSnap = null);
    let m = a.po ? a.po.end : -n.offset, y = a.no ? a.no.start : n.dur, v = G(p - i.start, m - i.start, Math.max(m - i.start, y - i.end));
    (v === m - i.start && a.po || v === y - i.end && a.no) && (g.snapX = me(et(v === m - i.start ? m : y))), r.start = i.start + v, r.end = i.end + v, r.words.forEach((w, x) => {
      w.start = i.words[x].start + v, w.end = i.words[x].end + v;
    });
  } else if (a.type === "trimL") {
    let p = a.po ? a.po.end : -n.offset;
    r.start = G(ps(u(i.start), a.i), p, r.end - 60), r.words.forEach((m, y) => {
      m.start = y === 0 ? r.start : G(i.words[y].start, r.start + 1, r.end - 1);
    });
  } else if (a.type === "trimR") {
    let p = a.no ? a.no.start : n.dur;
    r.end = G(ps(u(i.end), a.i), r.start + 60, p), r.words.forEach((y, v) => {
      v > 0 && (y.start = Math.min(i.words[v].start, r.end - 20));
    });
    let m = r.words[r.words.length - 1];
    m.end = Math.max(m.start + 40, Math.min(r.end, Math.max(i.words[r.words.length - 1].end, r.end)));
  } else if (a.type === "word") {
    let p = a.k, m = r.words[p], y = p > 0 ? r.words[p - 1].start + 20 : d, v = p < r.words.length - 1 ? r.words[p + 1].start - 20 : r.end - 20;
    m.start = G(ps(u(i.words[p].start), a.i), y, v), p > 0 && (r.words[p - 1].end = Math.max(r.words[p - 1].start, Math.min(r.words[p - 1].end, m.start))), p === 0 && (r.start = m.start);
  }
  let h = a.type === "trimR" ? r.end : a.type === "word" ? r.words[a.k].start : r.start;
  co(t, 6, `<b>${it(et(h))}</b>`), So.classList.add("mini"), n.dirty = true, g.dirty = true;
});
g.el.addEventListener("pointerleave", () => {
  g.drag || (xn(), (g.hover || g.hoverCap >= 0) && (g.hover = null, g.hoverCap = -1, g.dirty = true));
});
g.el.addEventListener("pointerup", () => {
  g.edge = null;
  let e = g.drag;
  if (g.drag = null, g.snapX = null, xn(), g.dirty = true, e && (e.type === "vol" || e.type === "mvol" || e.type === "musvol")) {
    L(), ie();
    return;
  }
  if (e && e.type === "slip") {
    So.style.display = "none", e.moved ? ai() : (Re(e.o0), ie());
    return;
  }
  if (e && e.type === "seg" && e.group && !e.moved) {
    ho(), Vt(), kt(), io(e.i);
    return;
  }
  if (e && e.type === "seg" && e.moved && e.target != null) {
    e.set && e.set.size > 1 ? m1([...e.set].sort((t, o) => t - o), e.target) : e.target !== e.i ? Ui(e.i, e.target, true) : ho();
    return;
  }
  if (e && e.type === "gmove") {
    e.moved ? (At(n.caps), g.msel.caps = new Set(e.ids), Pe({ timing: true })) : (kt(), so(e.i, false));
    return;
  }
  if (!(e && (e.type === "vbar" || e.type === "hbar"))) {
    if (e && e.type === "brg") {
      if (e.moved) {
        if (e.dup) for (let t of e.items) n.broll.some((o) => o !== t && !e.items.includes(o) && Le(o) === Le(t) && xs(o, t)) && (t.layer = Le(t) + 0.5);
        _i(), g.dirty = true, L(), ie(), e.dup && P(`${e.items.length} layers copied.`, 1500);
      } else {
        let t = e.items;
        Ve(t[0].id);
      }
      return;
    }
    if (e && e.type === "br") {
      if (e.moved && e.it.kind !== "video" && e.it.kind !== "zoom") {
        const R0 = Ht(), it = e.it, wasF = !!it.front, fr = (L) => { const q = n.broll.filter((z) => z !== it && Le(z) === L); return q.length > 0 && q.every((z) => z.front); };
        let f = wasF;
        if (e.toFront) f = true; else if (e.toBack) f = false; else if (e.newT === "top") f = e.lastY != null && e.lastY < R0.capY; else if (e.newT === "bottom") f = false; else if (e.tgt != null && e.tgt !== Le(it)) f = fr(e.tgt);
        f ? it.front = true : delete it.front;
        { const tp = b("#tlTip"); tp && e.tipOn && (tp.style.display = "none"); }
        f !== wasF && P(f ? "In front of the captions." : "Behind the captions.", 1800);
      }
      if (e.moved) {
        let t = e.it, o = Le(t), a = y0();
        e.newT === "top" ? t.layer = Math.max(...a) + 0.5 : e.newT === "bottom" ? t.layer = Math.min(...a) - 0.5 : e.tgt != null && e.tgt !== o ? st("L" + e.tgt) ? (Oe("L" + e.tgt), t.layer = o) : t.layer = n.broll.some((s) => s !== t && Le(s) === e.tgt && xs(s, t)) ? e.tgt + 0.5 : e.tgt : e.dup && n.broll.some((s) => s !== t && Le(s) === o && xs(s, t)) && (t.layer = o + 0.5), _i(), g.dirty = true, L(), ie();
      } else Re(bt(e.x0));
      return;
    }
    if (e && e.type === "kf") {
      e.moved && (L(), ie());
      return;
    }
    if (e && e.type === "box") {
      if (g.box = null, !e.moved && e.rangeHit) {
        jh(e.rangeHit);
        return;
      }
      if (!e.moved) {
        kt(), n.brSel.clear(), n.media && n.media.pause(), Re(bt(e.x0)), ie();
        return;
      }
      if (n.brSel.size) {
        n.selMus = false, n.selAud = false, n.brSel.size === 1 ? Ve([...n.brSel][0]) : ie(), g.dirty = true, n.dirty = true;
        return;
      }
      $s();
      return;
    }
    if (!(!e || e.type === "seek")) {
      if (!e.moved) {
        if (ho(), Vt(), e.type.startsWith("seg")) return;
        gt((e.type === "word" ? n.caps[e.i].words[e.k].start : n.caps[e.i].start) + n.offset + 1);
        return;
      }
      At(n.caps), Pe({ timing: true, cuts: e.type.startsWith("seg") }), Vt();
    }
  }
});
g.el.addEventListener("wheel", (e) => {
  e.preventDefault();
  let { x: t } = An(e);
  e.ctrlKey || e.metaKey || e.altKey ? sc(Math.exp(-e.deltaY * 25e-4), Math.max(t, he)) : (e.shiftKey || t < he || t > g.w - 14) && Ss() > 0 ? (g.vs = G(g.vs + (e.deltaY || e.deltaX), 0, Ss()), g.dirty = true) : (Ru((g.scrollTo ?? g.scroll) + (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * 0.8 / g.ppm), g.dirty = true);
}, { passive: false });
g.el.addEventListener("mousedown", (e) => {
  if (e.button !== 0 || e.detail !== 2 || g.wrap.querySelector(".tl-edit")) return;
  let { x: t, y: o } = An(e), a = Gs(t, o);
  ["move", "pick", "trimL", "trimR"].includes(a.type) && (g.drag = null, ic(a.i));
});
function ic(e) {
  let t = n.caps[e];
  if (!t || g.wrap.querySelector(".tl-edit")) return;
  let o = Ht(), [a, s] = Ys(t), i = Math.max(he, me(a)), r = Math.min(g.w - 4, me(s)), l = document.createElement("input");
  l.className = "tl-edit", l.value = t.words.map((f) => f.text).join(" "), Object.assign(l.style, { left: i + "px", top: o.capY + "px", width: Math.max(220, r - i) + "px", height: o.capH + "px" }), g.wrap.appendChild(l), setTimeout(() => {
    l.focus(), l.select();
  }, 0);
  let c = false, d = (f) => {
    c || (c = true, l.remove(), f && l.value.trim() && l.value.trim() !== t.words.map((u) => u.text).join(" ") && (S(), di(t, l.value) && (ma([t], n.accentLevel), At(n.caps), Pe({ structure: true, cuts: true }))));
  };
  l.onkeydown = (f) => {
    f.stopPropagation(), f.key === "Enter" ? d(true) : f.key === "Escape" && d(false);
  }, l.onblur = () => d(true);
}
var oo = b("#ctxMenu");
function pr() {
  oo.style.display = "none";
}
document.addEventListener("pointerdown", (e) => {
  oo.contains(e.target) || pr();
});
function ao(e, t, o) {
  oo.innerHTML = "";
  for (let a of o) {
    if (a === "-") {
      oo.appendChild(Object.assign(document.createElement("hr")));
      continue;
    }
    let s = document.createElement("button");
    s.innerHTML = `<span>${a.label}</span>${a.key ? `<kbd>${a.key}</kbd>` : ""}`, a.danger && s.classList.add("danger"), a.disabled && (s.disabled = true), s.onclick = () => {
      pr(), a.run();
    }, oo.appendChild(s);
  }
  oo.style.display = "block", oo.style.left = Math.min(e, window.innerWidth - oo.offsetWidth - 8) + "px", oo.style.top = Math.min(t, window.innerHeight - oo.offsetHeight - 8) + "px";
}
g.el.addEventListener("contextmenu", (e) => {
  e.preventDefault();
  let { x: t, y: o } = An(e), a = Gs(t, o), s = bt(t);
  {
    let r = $c(a);
    if (r && st(r)) {
      ao(e.clientX, e.clientY, [{ label: `Unlock ${Rl[r]}`, run: () => g0(r) }]);
      return;
    }
  }
  let i = { label: "Split video here", key: "Ctrl+B", run: () => {
    Re(s), setTimeout(Pa, 30);
  } };
  if (a.type === "marker") {
    ao(e.clientX, e.clientY, [{ label: "Delete marker", danger: true, run: () => {
      S(), n.markers = n.markers.filter((r) => r !== a.m), g.dirty = true, L();
    } }, { label: "Delete all markers", danger: true, run: () => {
      S(), n.markers = [], g.dirty = true, L();
    } }]);
    return;
  }
  if (a.type === "br") {
    let r = n.broll.find((l) => l.id === a.id);
    Ve(a.id), ao(e.clientX, e.clientY, ep(r, s));
    return;
  }
  if (a.type === "aud" && n.ext) {
    qt().has(a.i) || (kt(), n.selAud = false, qt().add(a.i), g.dirty = true);
    let r = n.segs[a.i], l = [...qt()];
    ao(e.clientX, e.clientY, [{ label: "Split audio and video here", key: "Ctrl+B", run: () => {
      Re(s), setTimeout(Pa, 30);
    } }, { label: l.length > 1 ? `Line up these ${l.length} parts by sound` : "Line up this part by sound", disabled: !n.extFile, run: () => fp(l) }, { label: "Nudge sound 1 frame earlier", key: "Alt+,", run: () => nr(l, 1e3 / 30) }, { label: "Nudge sound 1 frame later", key: "Alt+.", run: () => nr(l, -1e3 / 30) }, "-", { label: "Back to the original line-up", disabled: !l.some((c) => n.segs[c] && n.segs[c].moff), run: () => {
      S(), l.forEach((c) => n.segs[c] && delete n.segs[c].moff), ai();
    } }]);
    return;
  }
  if (a.type === "kf") {
    let r = n.segs[a.i];
    io(a.i), gt(a.k.t);
    let l = (c) => () => {
      S(), a.k.ease = c, L(), ie();
    };
    ao(e.clientX, e.clientY, [...Object.entries(Or).map(([c, d]) => ({ label: (a.k.ease || "smooth") === c ? "\u2713 " + d : d, run: l(c) })), "-", { label: "Delete keyframe", danger: true, run: () => {
      S(), r.kf.splice(r.kf.indexOf(a.k), 1), r.kf.length || delete r.kf, n.dirty = true, g.dirty = true, L(), ie();
    } }, { label: "Delete all keyframes on this clip", danger: true, run: () => {
      S(), delete r.kf, n.dirty = true, g.dirty = true, L(), ie();
    } }]);
    return;
  }
  if (["move", "pick", "trimL", "trimR", "word"].includes(a.type)) so(a.i, false), ao(e.clientX, e.clientY, [{ label: "Edit text", key: "Double-click", run: () => ic(a.i) }, { label: "Play this caption", run: () => {
    gt(n.caps[a.i].start + n.offset + 1), n.media && n.media.play();
  } }, ...(() => {
    let r = n.caps[a.i], l = bt(An(e).x), c = Ec(a.i, l), d = p1(a.i, l);
    return c < 0 ? [] : [{ label: `Split before "${r.words[c].text}"`, key: "B on captions", run: () => Lc(a.i, c) }, { label: `Make "${r.words[d].text}" stand alone`, run: () => x0(a.i, d) }];
  })(), { label: "Split caption at playhead", key: "S", run: () => yt("split") }, { label: "Merge with next caption", key: "Shift+M", run: () => yt("merge") }, { label: "Start at playhead", key: "[", run: () => yt("s=ph") }, { label: "End at playhead", key: "]", run: () => yt("e=ph") }, "-", { label: "Cut these words from the video", run: () => {
    let r = n.caps[a.i], l = Tt.findIndex((d) => d.w === r.words[0]), c = Tt.findIndex((d) => d.w === r.words[r.words.length - 1]);
    l >= 0 && c >= 0 && mr(l, c);
  } }, { label: "Delete caption only", key: "Del", danger: true, run: () => yt("del") }]);
  else if (a.type.startsWith("seg")) {
    io(a.i);
    let r = ct(n.segs[a.i].start), l = n.clips.length > 1;
    ao(e.clientX, e.clientY, [i, { label: "Replace clip\u2026", run: () => wc(ct(n.segs[a.i].start)) }, "-", { label: "Move clip left", key: "Alt+Shift+\u2190", run: () => Ui(a.i, a.i - 1), disabled: a.i === 0 }, { label: "Move clip right", key: "Alt+Shift+\u2192", run: () => Ui(a.i, a.i + 1), disabled: a.i === n.segs.length - 1 }, ...l ? ["-", { label: `Move video ${r + 1} earlier`, run: () => ru(r, -1), disabled: r === 0 }, { label: `Move video ${r + 1} later`, run: () => ru(r, 1), disabled: r === n.clips.length - 1 }] : [], "-", { label: "Add a framing keyframe here", key: "Alt+K", run: () => {
      Re(s), setTimeout(() => uc("add"), 30);
    } }, "-", { label: "Add videos at the end", run: ti }, { label: "Delete this clip", key: "Del", danger: true, run: Zs }]);
  } else ao(e.clientX, e.clientY, [i, { label: "Zoom to fit", run: fr }]);
});
document.querySelectorAll(".vsplit").forEach((e) => e.addEventListener("pointerdown", (t) => {
  let o = b("#" + e.dataset.panel), a = +e.dataset.dir, s = t.clientX, i = o.offsetWidth;
  e.classList.add("act"), e.setPointerCapture(t.pointerId);
  let r = (c) => {
    o.style.width = G(i + (c.clientX - s) * a, 220, 560) + "px", Ao(), Bn();
  }, l = () => {
    e.classList.remove("act"), e.removeEventListener("pointermove", r), e.removeEventListener("pointerup", l);
  };
  e.addEventListener("pointermove", r), e.addEventListener("pointerup", l);
}));
b("#hsplit").addEventListener("pointerdown", (e) => {
  let t = b("#hsplit"), o = e.clientY, a = g.wrap.offsetHeight;
  t.classList.add("act"), t.setPointerCapture(e.pointerId);
  let s = (r) => {
    g.wrap.style.height = G(a - (r.clientY - o), 140, window.innerHeight * 0.6) + "px", Ao(), Bn();
  }, i = () => {
    t.classList.remove("act"), t.removeEventListener("pointermove", s), t.removeEventListener("pointerup", i);
  };
  t.addEventListener("pointermove", s), t.addEventListener("pointerup", i);
});
new ResizeObserver(() => {
  Ao(), Bn();
}).observe(b("#stage"));
new ResizeObserver(Bn).observe(g.wrap);
document.querySelectorAll(".panel").forEach((e) => e.querySelectorAll(".tabs button").forEach((t) => t.onclick = () => Qa(e, t.dataset.tab)));
function Qa(e, t) {
  e.querySelectorAll(".tabs button").forEach((o) => o.classList.toggle("on", o.dataset.tab === t)), e.querySelectorAll(".pane").forEach((o) => o.classList.toggle("on", o.dataset.pane === t));
}
var Tt = [], Ke = -1, at = -1, Hi = false, rc = false;
function qu() {
  if (b(".script-bar").classList.toggle("hidden", !n.caps.length), !n.caps.length) {
    Tt = [], b("#script").innerHTML = `<div class="tx-empty"><b>No captions yet</b><p>Edit, cut and frame your video first if you like. Transcribe when you're ready to add captions and cut by words.</p><button class="primary wide" id="txBtn">Transcribe</button><p class="note">Uses internet for this step only. About 1 MB per minute of video.</p></div>`, b("#txBtn").onclick = zf;
    return;
  }
  Tt = [], n.caps.forEach((s, i) => s.words.forEach((r, l) => Tt.push({ ci: i, k: l, w: r }))), Tt.sort((s, i) => s.w.start - i.w.start);
  let e = b("#script");
  e.innerHTML = "";
  let t = document.createElement("p"), o = 0;
  Tt.forEach((s, i) => {
    i && s.w.start - o > 1500 && t.childNodes.length && (e.appendChild(t), t = document.createElement("p"));
    let r = document.createElement("span");
    r.textContent = s.w.text, r.dataset.i = i, s.w.cut ? r.className = "cut" : s.w.accent && (r.className = "acc"), t.appendChild(r), t.appendChild(document.createTextNode(" ")), o = s.w.end;
  }), e.appendChild(t);
  let a = document.createElement("button");
  a.className = "linkish", a.textContent = "Transcribe again", a.onclick = zf, e.appendChild(a), Yt();
}
function Yt() {
  let [e, t] = Ke <= at ? [Ke, at] : [at, Ke];
  document.querySelectorAll("#script span").forEach((o) => {
    let a = +o.dataset.i;
    o.classList.toggle("sel", e >= 0 && a >= e && a <= t);
  }), b("#cutSel").disabled = e < 0;
}
function Ph(e) {
  if (!Tt.length) return null;
  let t = 0, o = Tt.length - 1, a = -1;
  for (; t <= o; ) {
    let s = t + o >> 1;
    Tt[s].w.start <= e ? (a = s, t = s + 1) : o = s - 1;
  }
  return a < 0 || e > Tt[a].w.end + 400 ? null : document.querySelector(`#script span[data-i="${a}"]`);
}
function zh(e) {
  let t = e.closest(".pane");
  if (!t || !t.classList.contains("on")) return;
  let o = e.getBoundingClientRect(), a = t.getBoundingClientRect();
  (o.top < a.top + 40 || o.bottom > a.bottom - 40) && (t.scrollTop += o.top - a.top - a.height / 3);
}
var hr = b("#script");
hr.addEventListener("pointerdown", (e) => {
  let t = e.target.closest("span[data-i]");
  if (!t || e.button !== 0) return;
  let o = +t.dataset.i;
  if (e.shiftKey && Ke >= 0) {
    at = o, Yt();
    return;
  }
  Ke = at = o, Hi = true, rc = false, Yt();
});
hr.addEventListener("pointerover", (e) => {
  if (!Hi) return;
  let t = e.target.closest("span[data-i]");
  if (!t) return;
  let o = +t.dataset.i;
  o !== at && (at = o, rc = true, Yt());
});
document.addEventListener("pointerup", (e) => {
  if (!Hi || (Hi = false, rc)) return;
  let t = Tt[Ke];
  if (t) {
    if (t.w.cut) {
      Yu(Ke, Ke), Ke = at = -1, Yt();
      return;
    }
    if (gt(t.w.start + n.offset + 1), t.ci !== n.sel) {
      let o = Ke;
      so(t.ci, false), Ke = at = o, Yt();
    }
  }
});
hr.addEventListener("dblclick", (e) => {
  let t = e.target.closest("span[data-i]");
  if (!t) return;
  let o = Tt[+t.dataset.i];
  if (!o || o.w.cut) return;
  let a = document.createElement("input");
  a.value = o.w.text, a.size = Math.max(3, o.w.text.length + 1), t.replaceWith(a), a.focus(), a.select();
  let s = (i) => {
    i && a.value.trim() && a.value.trim() !== o.w.text ? (S(), o.w.text = a.value.trim(), Pe({ structure: true })) : qu();
  };
  a.onkeydown = (i) => {
    i.key === "Enter" ? s(true) : i.key === "Escape" && s(false), i.stopPropagation();
  }, a.onblur = () => s(true);
});
hr.addEventListener("contextmenu", (e) => {
  let t = e.target.closest("span[data-i]");
  if (!t) return;
  e.preventDefault();
  let o = +t.dataset.i, a = Tt[o];
  Ke >= 0 && o >= Math.min(Ke, at) && o <= Math.max(Ke, at) || (Ke = at = o, Yt());
  let i = Math.abs(at - Ke) + 1, r = [];
  a.w.cut ? r.push({ label: "Bring back", run: () => {
    Yu(Math.min(Ke, at), Math.max(Ke, at)), Ke = at = -1, Yt();
  } }) : r.push({ label: i > 1 ? `Cut these ${i} words` : "Cut this word", key: "Del", danger: true, run: () => {
    mr(Ke, at), Ke = at = -1, Yt();
  } }), r.push({ label: "Play from here", key: "Space", run: () => {
    gt(a.w.start + n.offset + 1), n.media && n.media.play();
  } }), a.w.cut || (r.push({ label: a.w.accent ? "Remove accent" : "Make accent word", run: () => {
    S(), n.caps[a.ci].words.forEach((l) => {
      l.manual = true;
    }), a.w.accent = !a.w.accent, Pe({ structure: true });
  } }), r.push({ label: "Fix spelling", key: "Double-click", run: () => t.dispatchEvent(new MouseEvent("dblclick", { bubbles: true })) })), ao(e.clientX, e.clientY, r);
});
function Wu(e, t) {
  [e, t] = e <= t ? [e, t] : [t, e];
  let o = Tt[e].w, a = Tt[t].w, s = null;
  for (let r = t + 1; r < Tt.length; r++) if (!Tt[r].w.cut) {
    s = Tt[r].w;
    break;
  }
  let i = s ? Math.min(s.start, Math.max(a.end, o.start + 40) + 400) : Math.min(n.dur, a.end + 300);
  return [Math.max(0, o.start - 10), Math.max(i, o.start + 40)];
}
function mr(e, t) {
  if (Oe("cap", "vid")) return;
  let [o, a] = Wu(e, t), s = rn(n.segs, o, a);
  if (!s.length) return P("You cannot cut the whole video.");
  S(), n.segs = s, n.selSeg = -1, Pe({ cuts: true }), P("Cut. Click a crossed-out word to bring it back.");
}
function Yu(e, t) {
  S();
  let [o, a] = Wu(e, t);
  n.segs = gd(n.segs, o, a), Pe({ cuts: true });
}
b("#cutSel").onclick = () => {
  Ke >= 0 && (mr(Ke, at), Ke = at = -1, Yt());
};
b("#clearSel").onclick = () => {
  Ke = at = -1, Yt();
};
var qf = { start: 0, end: 2e3, words: [{ text: "then", start: 0, end: 200 }, { text: "I", start: 200, end: 330 }, { text: "saw", start: 330, end: 700, accent: true }, { text: "a", start: 700, end: 800 }, { text: "message", start: 800, end: 1300, accent: true }] }, El = () => {
  try {
    return JSON.parse(localStorage.getItem("cs:looks") || "[]");
  } catch {
    return [];
  }
}, hs = "top";
function Di() {
  let e = b("#lookCats"), t = El();
  e.innerHTML = Id.filter(([s]) => s !== "mine" || t.length).map(([s, i]) => `<button data-c="${s}" class="${s === hs ? "on" : ""}">${i}</button>`).join(""), e.querySelectorAll("button").forEach((s) => s.onclick = () => {
    hs = s.dataset.c, Di();
  });
  let o = b("#presets");
  o.innerHTML = "";
  let a = hs === "mine" ? t : hs === "all" ? [...t, ...Jn] : Jn.filter((s) => Od[s.id] === hs);
  for (let s of a) {
    let i = document.createElement("button");
    if (i.className = "preset", i.dataset.id = s.id, i.title = s.name + "|Hover to preview, click to use", i.innerHTML = `<div class="pv"><canvas width="300" height="300"></canvas><i class="ok"></i></div><span>${ze(s.name)}</span>`, i.onclick = () => Bh(s), s.user) {
      let m = document.createElement("span");
      m.className = "del", m.textContent = "\xD7", m.title = "Delete this look", m.onclick = (y) => {
        y.stopPropagation(), confirm(`Delete the look "${s.name}"?`) && (localStorage.setItem("cs:looks", JSON.stringify(El().filter((v) => v.id !== s.id))), Di());
      }, i.appendChild(m);
    }
    o.appendChild(i);
    let r = { ...Uo, ...s.style, posY: 0.56, posX: 0.5, maxWidth: 0.9 }, l = { ...qf, words: qf.words.map((m) => ({ ...m, accent: s.accent !== "off" && m.accent })) }, c = i.querySelector("canvas").getContext("2d"), d = (m) => {
      c.clearRect(0, 0, 300, 300), r.blend === "difference" && (c.fillStyle = "#1b1d22", c.fillRect(0, 0, 300, 300), c.fillStyle = "#e9e4da", c.beginPath(), c.moveTo(140, 0), c.lineTo(300, 0), c.lineTo(300, 300), c.lineTo(190, 300), c.fill()), ja(c, 300, 300, m, l, { ...r, size: Math.min(r.size * 2.2, 196), stroke: r.stroke * 1.5, maxWidth: 0.9 });
    }, f = r.mode === "karaoke" ? 520 : 1500;
    d(f), Bo(r).then(() => {
      We(), d(f);
    });
    let u = 0, h = 0, p = (m) => {
      h || (h = m), d((m - h) % 2300), u = requestAnimationFrame(p);
    };
    i.onmouseenter = () => {
      h = 0, u = requestAnimationFrame(p);
    }, i.onmouseleave = () => {
      cancelAnimationFrame(u), d(f);
    };
  }
  a.length || (o.innerHTML = '<p class="note">Nothing here yet.</p>'), qi();
}
function qi() {
  document.querySelectorAll(".preset").forEach((e) => e.classList.toggle("on", e.dataset.id === n.presetId));
}
function Bh(e) {
  let t = Ea();
  if (t) {
    S();
    let { maxWords: i, maxChars: r, posX: l, posY: c, ...d } = e.style;
    for (let f of t) f.style = { ...d, ...f.style && f.style.posX != null ? { posX: f.style.posX } : {}, ...f.style && f.style.posY != null ? { posY: f.style.posY } : {} };
    Bo({ ...Uo, ...e.style }).then(() => {
      We(), n.dirty = true;
    }), We(), ht(), n.dirty = true, g.dirty = true, L(), P(`${e.name} on the ${t.length} captions you picked.`);
    return;
  }
  let o = yr();
  if (o) {
    S();
    let { maxWords: i, maxChars: r, posX: l, posY: c, ...d } = e.style;
    o.style = { ...d }, Bo({ ...Uo, ...e.style }).then(() => {
      We(), n.dirty = true;
    }), We(), ht(), n.dirty = true, L(), P(`${e.name} on caption ${n.sel + 1} only.`);
    return;
  }
  S();
  let a = n.posTouched ? { posX: n.style.posX, posY: n.style.posY } : {}, s = e.style.maxWords !== n.style.maxWords || e.style.maxChars !== n.style.maxChars;
  n.style = { ...Uo, ...e.style, ...a }, n.presetId = e.id, n.accentLevel = e.accent || n.accentLevel, s ? Nu() : ma(n.caps, n.accentLevel), on(), Pe({ structure: true, style: true, cuts: true });
}
function Nu() {
  let e = Vn(n.caps);
  n.caps = qr(e, { maxWords: n.style.maxWords, maxChars: n.style.maxChars }), ma(n.caps, n.accentLevel), n.sel = -1;
}
function on() {
  b("#maxWords").value = n.style.maxWords, b("#mwVal").textContent = n.style.maxWords, document.querySelectorAll("#accentSeg button").forEach((e) => e.classList.toggle("on", e.dataset.v === n.accentLevel)), b("#diffToggle").checked = Mt().blend === "difference", b("#offset").value = n.offset, b("#offVal").textContent = (n.offset > 0 ? "+" : "") + n.offset + " ms";
}
b("#saveLook").onclick = () => {
  let e = b("#lookName").value.trim() || "My look", t = El(), o = "u" + Date.now();
  t.unshift({ id: o, name: e, user: true, accent: n.accentLevel, style: { ...n.style } });
  try {
    localStorage.setItem("cs:looks", JSON.stringify(t));
  } catch {
    return P("Could not save the look.");
  }
  n.presetId = o, b("#lookName").value = "", Di(), P(`Saved "${e}". It's at the top of Looks on every video.`);
};
b("#maxWords").oninput = (e) => {
  b("#mwVal").textContent = e.target.value;
};
b("#maxWords").onchange = (e) => {
  S();
  let t = +e.target.value;
  n.style.maxWords = t, n.style.maxChars = t === 1 ? 14 : Math.max(14, t * 6 + 2), Nu(), n.presetId = null, Pe({ structure: true, style: true, cuts: true });
};
document.querySelectorAll("#accentSeg button").forEach((e) => e.onclick = () => {
  S(), n.accentLevel = e.dataset.v, n.caps.forEach((t) => t.words.forEach((o) => {
    o.manual = false;
  })), ma(n.caps, n.accentLevel), on(), Pe({ structure: true });
});
b("#diffToggle").onchange = (e) => {
  S();
  let t = mo();
  t.blend = e.target.checked ? "difference" : "normal", t.__all && (n.presetId = null), document.querySelectorAll('[data-k="blend"]').forEach((o) => {
    o.value = t.blend;
  }), We(), n.dirty = true, Pe({ style: true });
};
b("#offset").oninput = (e) => {
  n.offset = +e.target.value, on(), n.dirty = true, g.dirty = true;
};
b("#offset").onchange = () => L();
var Ih = { charSp: [-30, 150], lineSp: [-60, 150] }, Oh = '<svg viewBox="0 0 10 6"><path d="M1 5l4-4 4 4"/></svg>', Rh = '<svg viewBox="0 0 10 6"><path d="M1 1l4 4 4-4"/></svg>';
function Wi(e, t) {
  return `<label class="spin" data-spin="${e}"><span title="${t}|Drag left or right, scroll, or use the arrows">${t}</span><input type="number" step="1" value="0"><i><button type="button" data-d="1" tabindex="-1">${Oh}</button><button type="button" data-d="-1" tabindex="-1">${Rh}</button></i></label>`;
}
function ju(e, t, o) {
  e.querySelectorAll("[data-spin]").forEach((a) => {
    let s = a.dataset.spin, [i, r] = Ih[s] || [-100, 100], l = a.querySelector("input"), c = false, d = () => {
      c || (S(), c = true);
    }, f = () => {
      c = false, L();
    }, u = (p) => {
      p = G(Math.round(+p || 0), i, r), l.value = p, d(), o(s, p);
    };
    l.value = t(s), l.onkeydown = (p) => p.stopPropagation(), l.oninput = () => {
      l.value !== "" && l.value !== "-" && u(l.value);
    }, l.onchange = () => {
      u(l.value), f();
    }, l.onwheel = (p) => {
      p.preventDefault(), u(+l.value + (p.deltaY < 0 ? 1 : -1) * (p.shiftKey ? 10 : 1)), clearTimeout(l._w), l._w = setTimeout(f, 400);
    }, a.querySelectorAll("button").forEach((p) => p.onpointerdown = (m) => {
      m.preventDefault();
      let y = +p.dataset.d * (m.shiftKey ? 10 : 1);
      u(+l.value + y);
      let v = setTimeout(function x() {
        u(+l.value + y), v = setTimeout(x, 60);
      }, 380), w = () => {
        clearTimeout(v), window.removeEventListener("pointerup", w), f();
      };
      window.addEventListener("pointerup", w);
    });
    let h = a.querySelector("span");
    h.onpointerdown = (p) => {
      p.preventDefault();
      let m = p.clientX, y = +l.value || 0;
      h.setPointerCapture(p.pointerId), a.classList.add("scrub"), h.onpointermove = (v) => u(y + Math.round((v.clientX - m) / (v.shiftKey ? 1 : 3))), h.onpointerup = () => {
        h.onpointermove = null, a.classList.remove("scrub"), f();
      };
    };
  });
}
var Pl = St.map((e) => [e[0], e[0]]), gr = [["#ffffff", "#f5b94a"], ["#fff6d5", "#c9962b"], ["#ffffff", "#9fb4c7"], ["#ff9a8b", "#ff6a88"], ["#a1ffce", "#2bd2ff"], ["#fbc2eb", "#a18cd1"], ["#f6d365", "#fda085"], ["#ffffff", "#5e5e66"]], Wf = [["upper", "UPPER"], ["lower", "lower"], ["asis", "As spoken"], ["title", "Title Case"]], Hh = [["h", "Text"], ["font", "Font", "select", Pl], ["size", "Size", "range", 30, 200, 1], ["sp", "Spacing", "spacing"], ["case", "Letters", "select", Wf], ["italic", "Italic", "toggle"], ["color", "Colour", "color"], ["gradP", "Gradient", "gradient"], ["blend", "Blend", "select", [["normal", "Normal"], ["difference", "Difference"]]], ["stroke", "Outline", "range", 0, 16, 0.5], ["strokeColor", "Outline colour", "color"], ["shadow", "Shadow", "range", 0, 40, 1], ["shadowAlpha", "Shadow strength", "range", 0, 1, 0.05], ["glow", "Glow on accents", "toggle"], ["h", "Accent words"], ["accentFont", "Font", "select", Pl], ["accentItalic", "Italic", "toggle"], ["accentColor", "Colour", "color"], ["accentScale", "Size boost", "range", 1, 2.2, 0.05], ["accentCase", "Letters", "select", Wf], ["accentStroke", "Use outline", "toggle"], ["accentFx", "Effect", "select", [["color", "Colour only"], ["box", "Highlighter box"], ["glide", "Glide box"], ["under", "Underline sweep"]]], ["accentBoxColor", "Box colour", "color"], ["h", "Motion"], ["mode", "Words appear", "select", [["reveal", "One by one"], ["karaoke", "All, spoken word lit"], ["phrase", "All at once"]]], ["anim", "Entrance", "select", [["pop", "Pop"], ["bounce", "Bounce"], ["slide", "Slide up"], ["drop", "Drop in"], ["zoom", "Zoom in"], ["blur", "Blur in"], ["fade", "Fade"], ["none", "None"]]], ["dimAhead", "Show coming words faint", "toggle"], ["activeColor", "Spoken word colour", "color"], ["activeBox", "Box on spoken word", "toggle"], ["activeBoxColor", "Box colour", "color"], ["activeScale", "Spoken word size", "range", 1, 1.4, 0.02], ["h", "Background"], ["box", "Background", "select", [["none", "None"], ["caption", "Behind caption"]]], ["boxColor", "Colour", "color"], ["boxOpacity", "Opacity", "range", 0, 1, 0.05], ["boxRadius", "Roundness", "range", 0, 1, 0.05], ["h", "Transform"], ["posX", "Left / right", "range", 0.1, 0.9, 5e-3], ["posY", "Up / down", "range", 0.06, 0.94, 5e-3], ["rot", "Rotate", "range", -45, 45, 1], ["h", "Layout"], ["maxWidth", "Max width", "range", 0.4, 0.98, 0.01], ["wordGap", "Word spacing", "range", 0.1, 0.6, 0.01], ["punct", "Punctuation", "select", [["stops", "Show full stops, hide commas"], ["keep", "Show all"], ["clean", "Hide full stops and commas"]]]];
function Dh() {
  let e = b("#styleControls");
  e.innerHTML = "";
  let t = e;
  for (let o of Hh) {
    if (o[0] === "h") {
      let h = document.createElement("details");
      h.className = "sec", h.innerHTML = `<summary>${ze(o[1])}</summary><div class="sbody"></div>`, e.appendChild(h), t = h.querySelector(".sbody");
      continue;
    }
    let [a, s, i, r, l, c] = o;
    if (i === "gradient") {
      let h = document.createElement("div");
      h.className = "ctl grad-ctl", h.innerHTML = `<div class="grad-row"><label class="toggle"><input type="checkbox" data-gk="gradOn"><i></i></label><span class="grow">Gradient</span><input type="color" data-gk="grad1" title="Top"><input type="color" data-gk="grad2" title="Bottom"><select data-gk="gradDir"><option value="v">\u2193</option><option value="h">\u2192</option></select></div><div class="grad-pre">${gr.map(([m, y]) => `<button data-g="${m},${y}" style="background:linear-gradient(180deg,${m},${y})"></button>`).join("")}</div>`;
      let p = (m, y) => {
        let v = mo();
        v[m] = y, v.__all && (n.presetId = null), Pe({ style: true });
      };
      h.querySelectorAll("[data-gk]").forEach((m) => {
        m.onchange = m.oninput = () => {
          m._p || (S(), m._p = true, setTimeout(() => {
            m._p = false;
          }, 600)), p(m.dataset.gk, m.type === "checkbox" ? m.checked : m.value), m.dataset.gk !== "gradOn" && !Mt().gradOn && (p("gradOn", true), h.querySelector("[data-gk=gradOn]").checked = true);
        };
      }), h.querySelectorAll("[data-g]").forEach((m) => m.onclick = () => {
        S();
        let [y, v] = m.dataset.g.split(",");
        p("grad1", y), p("grad2", v), p("gradOn", true), ht();
      }), t.appendChild(h);
      continue;
    }
    if (i === "spacing") {
      let h = document.createElement("div");
      h.className = "ctl spin2", h.innerHTML = Wi("charSp", "Character") + Wi("lineSp", "Line"), ju(h, (p) => Mt()[p] || 0, (p, m) => {
        let y = mo();
        y[p] = m, y.__all && (n.presetId = null), We(), n.dirty = true, qi();
      }), t.appendChild(h);
      continue;
    }
    let d = document.createElement("div");
    d.className = "ctl" + (i === "range" ? " range" : ""), i === "range" ? d.innerHTML = `<span>${s}<b></b></span><input type="range" min="${r}" max="${l}" step="${c}">` : i === "select" && (d.innerHTML = `<span>${s}</span><select>${r.map(([h, p]) => `<option value="${h}">${p}</option>`).join("")}</select>`), r === Pl ? setTimeout(() => ra(d.querySelector("select")), 0) : i === "color" ? d.innerHTML = `<span>${s}</span><input type="color">` : d.innerHTML = `<span>${s}</span><label class="toggle"><input type="checkbox"><i></i></label>`;
    let f = d.querySelector("input,select");
    f.dataset.k = a;
    let u = false;
    f.addEventListener(i === "range" || i === "color" ? "input" : "change", () => {
      u || (S(), u = true);
      let h = i === "range" ? +f.value : i === "toggle" ? f.checked : f.value, p = mo();
      p[a] = h, p.__all && (n.presetId = null), a === "accentFx" && (p.accentBox = h === "box"), a === "posY" && (n.posTouched = true), i === "range" && (d.querySelector("b").textContent = _u(a, h)), a === "blend" && (b("#diffToggle").checked = h === "difference"), /font|italic|Italic/.test(a) && Bo(Mt()).then(() => {
        We(), n.dirty = true;
      }), We(), n.dirty = true, qi();
    }), f.addEventListener("change", () => {
      u = false, L();
    }), t.appendChild(d);
  }
  ht();
}
var _u = (e, t) => ["accentScale", "activeScale"].includes(e) ? "\xD7" + t.toFixed(2) : ["posY", "maxWidth", "boxOpacity", "boxRadius"].includes(e) ? Math.round(t * 100) + "%" : ["lineHeight", "wordGap"].includes(e) ? t.toFixed(2) : String(t);
function ht() {
  let e = Mt();
  document.querySelectorAll("#styleControls [data-gk]").forEach((t) => {
    let o = e[t.dataset.gk];
    t.type === "checkbox" ? t.checked = !!o : t.value = o || (t.dataset.gk === "gradDir" ? "v" : "#ffffff");
  }), document.querySelectorAll("#styleControls [data-spin] input").forEach((t) => {
    t.value = e[t.closest("[data-spin]").dataset.spin] || 0;
  }), document.querySelectorAll("#styleControls [data-k]").forEach((t) => {
    let o = t.dataset.k, a = o === "accentFx" ? _r(e) : e[o];
    t.type === "checkbox" ? t.checked = !!a : t.value = a;
    let s = t.closest(".ctl").querySelector("b");
    s && (s.textContent = _u(o, +a));
  }), b("#diffToggle") && (b("#diffToggle").checked = Mt().blend === "difference"), cc(), Gu();
}
n.applyAll = localStorage.getItem("gc:applyAll") !== "0";
var yr = () => !n.applyAll && n.sel >= 0 ? n.caps[n.sel] : null, Ea = () => g.msel && g.msel.caps.size > 1 && !g.msel.segs.size ? [...g.msel.caps].sort((e, t) => e - t).map((e) => n.caps[e]).filter(Boolean) : null;
function mo() {
  let e = Ea();
  if (e) {
    for (let o of e) o.style = o.style || {};
    return new Proxy(e[0].style, { set(o, a, s) {
      for (let i of e) (i.style || (i.style = {}))[a] = s;
      return true;
    }, deleteProperty(o, a) {
      for (let s of e) s.style && delete s.style[a];
      return true;
    }, get(o, a) {
      return a in o ? o[a] : n.style[a];
    } });
  }
  let t = yr();
  return t ? t.style || (t.style = {}) : Yf || (Yf = new Proxy({}, { set(o, a, s) {
    n.style[a] = s;
    for (let i of n.caps) i.style && a in i.style && (delete i.style[a], Object.keys(i.style).length || delete i.style);
    return n.presetId = null, true;
  }, deleteProperty(o, a) {
    return delete n.style[a], true;
  }, get(o, a) {
    return a === "__all" ? true : n.style[a];
  }, has(o, a) {
    return a in n.style;
  } }));
}
var Yf = null;
function Mt() {
  let e = Ea();
  if (e) return { ...n.style, ...e[0].style || {} };
  let t = yr();
  return t && t.style ? { ...n.style, ...t.style } : n.style;
}
function Gu() {
  let e = yr(), t = n.sel + 1, o = Ea();
  document.querySelectorAll(".applyall input").forEach((a) => {
    a.checked = n.applyAll;
  }), document.querySelectorAll(".applyall-note").forEach((a) => {
    a.textContent = o ? `Changes go to the ${o.length} captions you picked.` : n.applyAll ? "Changes go to every caption." : e ? `Changes go to caption ${t} only.` : "Click a caption to style it on its own.", a.classList.toggle("solo", !n.applyAll);
  });
}
function qh(e) {
  n.applyAll = e, localStorage.setItem("gc:applyAll", e ? "1" : "0"), ht(), ie(), !e && n.sel < 0 && P("Click a caption, then change its look. Only that caption changes.", 4e3);
}
document.addEventListener("change", (e) => {
  e.target.closest && e.target.closest(".applyall") && qh(e.target.checked);
});
var lc = Object.fromEntries(St.map((e) => [e[0], e[1]]));
function ra(e) {
  if (!e || e._fp) return;
  e._fp = true, e.style.display = "none";
  let t = document.createElement("button");
  t.type = "button", t.className = "fontbtn", e.after(t), e._btn = t;
  let o = () => {
    let a = e.value;
    t.innerHTML = `<span style="font-family:'${Xn(a)}';font-weight:${lc[a] || 700}">${ze(a)}</span><svg viewBox="0 0 24 24"><path d="M7 10l5 5 5-5"/></svg>`;
  };
  e._paint = o, o(), t.onclick = (a) => {
    a.stopPropagation(), document.querySelectorAll(".fontpop").forEach((m) => m.remove());
    let s = document.createElement("div");
    s.className = "fontpop";
    let i = ["All", ...jr, ...St.some((m) => m[3] === "Yours") ? ["Yours"] : []], r = "All", l = "";
    s.innerHTML = `<input type="search" class="fp-q" placeholder="Search ${St.length} fonts" spellcheck="false"><div class="fp-cats">${i.map((m) => `<button type="button" data-c="${m}" class="${m === "All" ? "on" : ""}">${m === "Yours" ? "My fonts" : m}</button>`).join("")}</div><div class="fp-list"></div><button type="button" class="fp-add">+ Add your own font <small>.ttf .otf .woff</small></button>`;
    let c = s.querySelector(".fp-list"), d = () => {
      let m = St.filter((v) => (r === "All" || v[3] === r) && (!l || v[0].toLowerCase().includes(l))), y = r === "All" && !l ? [...St.some((v) => v[3] === "Yours") ? ["Yours"] : [], ...jr] : [null];
      c.innerHTML = y.map((v) => {
        let w = v ? m.filter((x) => x[3] === v) : m;
        return w.length ? (v ? `<div class="fp-h">${v === "Yours" ? "My fonts" : v}</div>` : "") + w.map(([x, C]) => `<button type="button" data-f="${ze(x)}" class="${x === e.value ? "on" : ""}"><span style="font-family:'${Xn(x)}';font-weight:${C}">${ze(x)}</span><i style="font-family:'${Xn(x)}';font-weight:${C}">Aa</i></button>`).join("") : "";
      }).join("") || '<p class="fp-none">No font by that name.</p>', c.querySelectorAll("[data-f]").forEach((v) => v.onclick = () => {
        e.value = v.dataset.f, e.dispatchEvent(new Event("change", { bubbles: true })), o(), s.remove();
      });
    };
    d();
    let f = s.querySelector(".fp-q");
    f.onkeydown = (m) => m.stopPropagation(), f.oninput = () => {
      l = f.value.trim().toLowerCase(), d();
    }, s.querySelectorAll("[data-c]").forEach((m) => m.onclick = () => {
      r = m.dataset.c, s.querySelectorAll("[data-c]").forEach((y) => y.classList.toggle("on", y === m)), d(), c.scrollTop = 0;
    }), s.querySelector(".fp-add").onclick = async () => {
      let m = await Wh();
      m && (e.value = m, e.dispatchEvent(new Event("change", { bubbles: true })), o(), s.remove());
    }, document.body.appendChild(s);
    let u = t.getBoundingClientRect(), h = Math.min(460, innerHeight - 24);
    s.style.left = Math.min(u.left, innerWidth - 300) + "px", s.style.width = Math.max(280, u.width) + "px", s.style.top = (u.bottom + h + 8 > innerHeight ? Math.max(8, u.top - h - 6) : u.bottom + 6) + "px", s.style.height = h + "px";
    let p = c.querySelector(".on");
    p && p.scrollIntoView({ block: "center" }), setTimeout(() => f.focus(), 30), setTimeout(() => document.addEventListener("pointerdown", function m(y) {
      s.contains(y.target) || (s.remove(), document.removeEventListener("pointerdown", m, true));
    }, true), 0);
  };
}
var Uu = /* @__PURE__ */ (() => {
  let e, t = () => e || (e = new Promise((a, s) => {
    let i = indexedDB.open("gk-fonts", 1);
    i.onupgradeneeded = () => i.result.createObjectStore("f"), i.onsuccess = () => a(i.result), i.onerror = () => s(i.error);
  })), o = async (a, s) => {
    let i = await t();
    return new Promise((r, l) => {
      let c = i.transaction("f", a), d = s(c.objectStore("f"));
      c.oncomplete = () => r(d && d.result), c.onerror = () => l(c.error);
    });
  };
  return { put: (a, s) => o("readwrite", (i) => i.put(s, a)), all: () => o("readonly", (a) => a.getAll()) };
})();
async function Ku(e, t) {
  let o = new FontFace(e, t);
  await o.load(), document.fonts.add(o), Pd(e, 400) && (lc[e] = 400, document.querySelectorAll("select").forEach((a) => {
    if (a.querySelector('option[value="Montserrat"],option') && [...a.options].some((s) => s.value === "Montserrat" || s.text === "Montserrat") && ![...a.options].some((s) => s.value === e)) {
      let s = document.createElement("option");
      s.value = e, s.textContent = e, a.appendChild(s);
    }
  }));
}
function Wh() {
  return new Promise((e) => {
    let t = document.createElement("input");
    t.type = "file", t.accept = ".ttf,.otf,.woff,.woff2,font/*", t.onchange = async () => {
      let o = t.files[0];
      if (!o) return e(null);
      let a = o.name.replace(/\.(ttf|otf|woff2?)$/i, "").replace(/[-_]+/g, " ").replace(/\s+(Regular|Variable.*)$/i, "").trim();
      try {
        let s = await o.arrayBuffer();
        await Ku(a, s), await Uu.put(a, { name: a, buf: s }), P(`"${a}" added. It is in My fonts.`), e(a);
      } catch {
        alert("That font file could not be used. Try a .ttf or .otf file."), e(null);
      }
    }, t.click();
  });
}
Uu.all().then((e) => Promise.all((e || []).map((t) => Ku(t.name, t.buf).catch(() => {
})))).then(() => {
  cc(), We(), n.dirty = true;
}).catch(() => {
});
function cc() {
  document.querySelectorAll("select").forEach((e) => {
    e._paint && e._paint();
  });
}
function br() {
  dc(), b("#zoomOn").checked = n.edit.zoom, b("#zoomAmt").value = n.edit.zoomAmt, b("#zoomVal").textContent = "\xD7" + n.edit.zoomAmt.toFixed(2), b("#gapMin").value = n.edit.gapMin, b("#gapVal").textContent = (n.edit.gapMin / 1e3).toFixed(2) + " s";
}
b("#zoomOn").onchange = (e) => {
  S(), n.edit.zoom = e.target.checked, n.dirty = true, L(), n.edit.zoom && n.accentLevel === "off" && P("Turn on accent words in Looks so there is something to zoom on.");
};
b("#zoomAmt").oninput = (e) => {
  n.edit.zoomAmt = +e.target.value, b("#zoomVal").textContent = "\xD7" + n.edit.zoomAmt.toFixed(2), n.dirty = true;
};
b("#zoomAmt").onchange = () => L();
b("#moveAllPush").onclick = () => {
  S(), n.segs.forEach((e, t) => {
    e.fx = { move: t % 2 ? "pull" : "push", amt: 0.07 };
  }), Pe({ timing: true }), P("Slow zoom added to every clip, alternating in and out.");
};
b("#gapMin").oninput = (e) => {
  n.edit.gapMin = +e.target.value, b("#gapVal").textContent = (n.edit.gapMin / 1e3).toFixed(2) + " s";
};
b("#removePauses").onclick = () => {
  if (!Cu()) return;
  let e = bd(Vn(n.caps).map((o, a) => o), n.dur, n.edit.gapMin), t = xe();
  if (!e.length) return P("No pauses that long were found.");
  S();
  for (let [o, a] of e) n.segs = rn(n.segs, o, a);
  Pe({ cuts: true }), P(`Removed ${e.length} pauses, ${((t - xe()) / 1e3).toFixed(1)} s shorter.`);
};
var bl = { filler: ["Ums and uhs", "Filler sounds the transcript kept."], gap: ["Sounds between words", "Hesitations the transcript left out. Found from the sound itself."], repeat: ["Said twice", "A word or phrase repeated by accident. The second one is kept."], retake: ["Restarted lines", "A line you started over. Your last try is kept."], soft: ["Maybe fillers", '"Like", "you know", "I mean". Off by default, pick the ones you want gone.'] }, ka = [];
function Yh(e) {
  let t = Math.max(0, e.start), o = Math.max(e.end, e.start + 40);
  return [t, o];
}
b("#findClean").onclick = () => {
  Cu() && (ka = kd(Vn(n.caps), n.peaks), zl());
};
function zl() {
  let e = b("#cleanList");
  if (!ka.length) {
    e.innerHTML = '<p class="note" style="margin-top:10px">Nothing to clean up. If you expected ums, transcribe again: older transcripts did not keep them.</p>';
    return;
  }
  let t = Object.keys(bl).map((a) => [a, ka.map((s, i) => ({ it: s, i })).filter((s) => s.it.kind === a)]).filter((a) => a[1].length), o = t.reduce((a, [, s]) => a + s.filter((i) => i.it.on).reduce((i, r) => i + (r.it.end - r.it.start), 0), 0);
  e.innerHTML = t.map(([a, s]) => {
    let i = s.filter((r) => r.it.on).length;
    return `<details class="cgroup" ${a === "soft" ? "" : "open"}><summary><label class="gchk" title="Select all"><input type="checkbox" data-g="${a}" ${i === s.length ? "checked" : ""}></label><b>${bl[a][0]}</b><span class="cnt">${i}/${s.length}</span></summary>
      <p class="note">${bl[a][1]}</p>
      ${s.map(({ it: r, i: l }) => `<div class="citem${r.on ? "" : " off"}" data-i="${l}"><input type="checkbox" ${r.on ? "checked" : ""}><span class="cline" title="Play this part">${ze(r.ctx).replace(/\[(.*?)\]/, "<s>$1</s>")}</span><button class="icon xs play" title="Play"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg></button></div>`).join("")}
    </details>`;
  }).join("") + `<div class="clean-go"><button class="primary wide" id="cutClean">Cut ${ka.filter((a) => a.on).length} selected \xB7 ${(o / 1e3).toFixed(1)} s</button></div>`, e.querySelectorAll(".citem").forEach((a) => {
    let s = ka[+a.dataset.i];
    a.querySelector("input").onchange = (r) => {
      s.on = r.target.checked, zl();
    };
    let i = () => {
      gt(Math.max(0, s.start - 1500)), n.media && n.media.play(), setTimeout(() => {
        n.media && !n.media.paused && n.media.pause();
      }, 1500 + (s.end - s.start) + 1200);
    };
    a.querySelector(".play").onclick = i, a.querySelector(".cline").onclick = i;
  }), e.querySelectorAll("[data-g]").forEach((a) => {
    a.onclick = (s) => s.stopPropagation(), a.onchange = () => {
      ka.filter((s) => s.kind === a.dataset.g).forEach((s) => {
        s.on = a.checked;
      }), zl();
    };
  }), b("#cutClean").onclick = () => {
    let a = ka.filter((r) => r.on);
    if (!a.length) return P("Nothing selected.");
    let s = n.segs;
    for (let r of a) {
      let [l, c] = Yh(r);
      s = rn(s, l, c);
    }
    if (!s.length) return P("That would cut the whole video.");
    let i = xe();
    S(), n.segs = s, Pe({ cuts: true }), ka = [], e.innerHTML = "", P(`Cleaned up ${a.length} spot${a.length > 1 ? "s" : ""}, ${((i - xe()) / 1e3).toFixed(1)} s shorter. Ctrl+Z to undo.`, 4500);
  };
}
function dc() {
  let e = n.edit.hook;
  b("#hookOn").checked = e.on, b("#hookText").value = e.text, b("#hookUpper").checked = e.upper, b("#hookFont").value = e.font, cc(), b("#hookSecs").value = e.secs, b("#hookSecsV").textContent = e.secs + " s", b("#hookSize").value = e.size, b("#hookSizeV").textContent = e.size, b("#hookPos").value = e.posY, b("#hookPosV").textContent = Math.round(e.posY * 100) + "%", document.querySelectorAll("#hookLook button").forEach((t) => t.classList.toggle("on", t.dataset.v === e.look));
}
b("#hookFont").innerHTML = St.map((e) => `<option value="${e[0]}">${e[0]}</option>`).join("");
ra(b("#hookFont"));
b("#wmFont").innerHTML = St.map((e) => `<option value="${e[0]}">${e[0]}</option>`).join("");
b("#wmFont").value = n.edit.wm.font && St.some((e) => e[0] === n.edit.wm.font) ? n.edit.wm.font : "Montserrat";
ra(b("#wmFont"));
b("#wmFont").onchange = (e) => {
  S(), n.edit.wm.font = e.target.value, wt(e.target.value).then(() => {
    n.dirty = true;
  }), n.dirty = true, L();
};
var vl = false, Ia = (e, t, o) => {
  vl || (S(), vl = true, setTimeout(() => {
    vl = false;
  }, 800)), n.edit.hook[e] = t, e === "font" && wt(t, false).then(() => {
    n.dirty = true;
  }), e === "text" && t.trim() && !n.edit.hook.on && (n.edit.hook.on = true), dc(), n.dirty = true, L(), o && n.media && pe(n.segs, le()) > n.edit.hook.secs * 1e3 && Re(0);
};
b("#hookOn").onchange = (e) => Ia("on", e.target.checked, true);
b("#hookText").oninput = (e) => Ia("text", e.target.value, true);
b("#hookUpper").onchange = (e) => Ia("upper", e.target.checked);
b("#hookFont").onchange = (e) => Ia("font", e.target.value, true);
b("#hookSecs").oninput = (e) => Ia("secs", +e.target.value);
b("#hookSize").oninput = (e) => Ia("size", +e.target.value, true);
b("#hookPos").oninput = (e) => Ia("posY", +e.target.value, true);
document.querySelectorAll("#hookLook button").forEach((e) => e.onclick = () => Ia("look", e.dataset.v, true));
b("#restoreAll").onclick = () => {
  S(), n.segs = Ns(), n.selSeg = -1, Pe({ cuts: true }), P("Full video restored.");
};
function Oa() {
  document.querySelectorAll("#aspectSeg button").forEach((s) => s.classList.toggle("on", s.dataset.v === n.out.aspect));
  let e = !n.isAudio && n.out.aspect !== "source";
  b("#aspectNote").textContent = n.isAudio ? "Audio files use a 9:16 frame." : n.out.aspect === "source" ? `Your video is ${n.W}\xD7${n.H}. Pick 9:16 to make a vertical video from it.` : `Export will be ${$o().W}\xD7${$o().H} at best quality. Choose 1080p or 4K when you export.`;
  let t = b("#shotList");
  t.innerHTML = "";
  for (let s of pa.slice(1)) {
    let i = document.createElement("div");
    i.className = "shotcard", i.innerHTML = `<div class="sthumb">${n.shots[s] ? "<canvas></canvas>" : "<span>Not set</span>"}<kbd>${pa.indexOf(s)}</kbd></div><div class="sname">${Po[s]}<button>${n.shots[s] ? "Edit" : "Set"}</button></div>`, i.querySelector("button").onclick = () => Nf(s), i.querySelector(".sthumb").onclick = () => Nf(s), t.appendChild(i), n.shots[s] && Nh(i.querySelector("canvas"), n.shots[s]);
  }
  let o = b("#qShots"), a = pa.filter((s) => s === "full" || n.shots[s]);
  o.classList.toggle("hidden", !e || a.length < 2), o.innerHTML = a.map((s) => {
    let i = pa.indexOf(s);
    return `<button data-q="${s}" title="${Po[s]}|Switch from the playhead. Key ${i}"><kbd>${i}</kbd>${Po[s]}</button>`;
  }).join(""), o.querySelectorAll("[data-q]").forEach((s) => s.onclick = () => Vu(s.dataset.q)), fc();
}
function fc() {
  let e = n.segs[rt(n.segs, le())], t = e && e.shot || "full";
  document.querySelectorAll("#qShots [data-q]").forEach((o) => o.classList.toggle("on", o.dataset.q === t));
}
function Nh(e, t) {
  let o = He.el();
  if (!o.videoWidth) return;
  let a = Un(t, wn(), po()), s = 180, i = Math.round(s / po());
  e.width = s, e.height = i, e.getContext("2d").drawImage(o, a.x * o.videoWidth, a.y * o.videoHeight, a.w * o.videoWidth, a.h * o.videoHeight, 0, 0, s, i);
}
document.querySelectorAll("#aspectSeg button").forEach((e) => e.onclick = () => {
  n.isAudio || (S(), n.out = { aspect: e.dataset.v }, We(), Ao(), Oa(), n.dirty = true, Pe({ timing: true }));
});
function Vu(e) {
  if (n.isAudio) return;
  if (e !== "full" && !n.shots[e]) return Qa(b("#leftPanel"), "shots"), P(`Set the "${Po[e]}" shot first.`);
  if (n.out.aspect === "source") {
    P("Pick a frame like 9:16 in the Shots tab first."), Qa(b("#leftPanel"), "shots");
    return;
  }
  let t = le(), o = rt(n.segs, t);
  if (o < 0) return;
  S();
  let a = n.segs[o];
  t - a.start > 150 && a.end - t > 150 ? (n.segs = Pr(n.segs, t), o = rt(n.segs, t)) : a.end - t <= 150 && n.segs[o + 1] && o++, n.segs[o].shot = e === "full" ? void 0 : e, n.selSeg = o, n.sel = -1, n.dirty = true, Pe({ cuts: true }), fc();
}
var no = null;
function Nf(e) {
  let t = He.el();
  if (n.isAudio || !t.videoWidth) return;
  n.out.aspect === "source" && (S(), n.out = { aspect: "9:16" }, Ao(), We(), Oa()), b("#shotTitle").textContent = `Set shot: ${Po[e]}`;
  let o = b("#shotCv");
  o.width = t.videoWidth, o.height = t.videoHeight, o.getContext("2d").drawImage(t, 0, 0);
  let a = Un(n.shots[e] || (e.startsWith("board") ? { cx: 0.3, cy: 0.5, h: 0.9 } : { cx: 0.7, cy: 0.5, h: e === "meClose" ? 0.5 : 0.9 }), wn(), po());
  no = { key: e, r: a }, b("#shotDlg").classList.remove("hidden"), requestAnimationFrame(Bl);
}
function Bl() {
  let e = b("#shotStage").getBoundingClientRect(), t = b("#shotBox"), o = no.r;
  Object.assign(t.style, { left: o.x * e.width + "px", top: o.y * e.height + "px", width: o.w * e.width + "px", height: o.h * e.height + "px" });
}
{
  let e = b("#shotBox"), t = b("#shotStage"), o = null, a = (s, i, r) => {
    let l = po() / wn();
    r = G(r, 0.12, 1);
    let c = r * l;
    c > 1 && (c = 1, r = c / l), no.r = { x: G(s, 0, 1 - c), y: G(i, 0, 1 - r), w: c, h: r }, Bl();
  };
  e.addEventListener("pointerdown", (s) => {
    let i = t.getBoundingClientRect();
    e.setPointerCapture(s.pointerId), o = { grip: s.target.classList.contains("shot-grip"), x0: s.clientX, y0: s.clientY, r: { ...no.r }, sw: i.width, sh: i.height };
  }), e.addEventListener("pointermove", (s) => {
    if (!o) return;
    let i = (s.clientX - o.x0) / o.sw, r = (s.clientY - o.y0) / o.sh;
    o.grip ? a(o.r.x, o.r.y, o.r.h + Math.max(r, i * wn() / po())) : a(o.r.x + i, o.r.y + r, o.r.h);
  }), e.addEventListener("pointerup", () => {
    o = null;
  }), t.addEventListener("wheel", (s) => {
    s.preventDefault();
    let i = no.r, r = i.x + i.w / 2, l = i.y + i.h / 2, c = G(i.h * Math.exp(s.deltaY * 12e-4), 0.12, 1), d = c * po() / wn();
    a(r - d / 2, l - c / 2, c);
  }, { passive: false }), window.addEventListener("resize", () => {
    no && !b("#shotDlg").classList.contains("hidden") && Bl();
  });
}
var vr = () => {
  b("#shotDlg").classList.add("hidden"), no = null;
};
b("#shotCancel").onclick = vr;
b("#shotX").onclick = vr;
b("#shotDlg").addEventListener("pointerdown", (e) => {
  e.target.id === "shotDlg" && vr();
});
document.addEventListener("keydown", (e) => {
  e.key === "Escape" && (b("#shotDlg").classList.contains("hidden") || (vr(), e.stopImmediatePropagation()));
}, true);
b("#shotSave").onclick = () => {
  S();
  let e = no.r;
  n.shots[no.key] = { cx: e.x + e.w / 2, cy: e.y + e.h / 2, h: e.h }, b("#shotDlg").classList.add("hidden"), no = null, Oa(), n.dirty = true, L();
};
b("#shotClear").onclick = () => {
  S(), delete n.shots[no.key], n.segs.forEach((e) => {
    e.shot === no.key && (e.shot = void 0);
  }), b("#shotDlg").classList.add("hidden"), no = null, Oa(), n.dirty = true, Pe({ cuts: true });
};
b("#autoShots").onclick = async () => {
  if (n.isAudio) return;
  yo("Finding you and the board", "Looking at a few frames of your video."), bo = performance.now();
  let e = false;
  Fo = () => {
    e = true;
  };
  try {
    let t = await import(new URL("vendor/face-api.esm.js", location.href).href);
    await t.tf.ready(), await t.nets.ssdMobilenetv1.loadFromUri(new URL("models", location.href).href);
    let o = [0.15, 0.35, 0.55, 0.75, 0.9].map((u) => n.dur * u), a = document.createElement("canvas"), s = a.getContext("2d", { willReadFrequently: true }), i = [], r = [], l = 0;
    for await (let { canvas: u } of rr(o, { width: 640 })) {
      if (e) return;
      if (Pt(++l / o.length), !u) continue;
      a.width = u.width, a.height = u.height, s.drawImage(u, 0, 0);
      let p = (await t.detectAllFaces(a, new t.SsdMobilenetv1Options({ minConfidence: 0.45 }))).filter((C) => C.box.width < a.width * 0.6).sort((C, T) => T.box.area - C.box.area)[0];
      p && i.push({ x: p.box.x / a.width, y: p.box.y / a.height, w: p.box.width / a.width, h: p.box.height / a.height });
      let m = 160, y = Math.round(160 * a.height / a.width), v = document.createElement("canvas");
      v.width = m, v.height = y;
      let w = v.getContext("2d", { willReadFrequently: true });
      w.drawImage(a, 0, 0, m, y);
      let x = vd(w.getImageData(0, 0, m, y).data, m, y);
      x && r.push(x);
    }
    let c = (u, h) => {
      let p = u.map((m) => m[h]).sort((m, y) => m - y);
      return p[p.length >> 1];
    }, d = i.length ? { x: c(i, "x"), y: c(i, "y"), w: c(i, "w"), h: c(i, "h") } : null, f = r.length ? { x: c(r, "x"), y: c(r, "y"), w: c(r, "w"), h: c(r, "h") } : null;
    if (!d && !f) return Nt(), alert("I could not find a face or a whiteboard. Set the shots by hand with the Set buttons.");
    S(), n.out.aspect === "source" && (n.out = { aspect: "9:16" }), n.shots = { ...n.shots, ...wd(d, f, wn(), po()) }, Ao(), We(), Oa(), n.dirty = true, L(), P(d && f ? "Found you and the board. Check each shot and adjust if needed." : d ? "Found you, but no whiteboard. Set the board shots by hand." : "Found the board, but not your face. Set your shots by hand.", 5e3);
  } catch (t) {
    e || (console.error(t), alert("Could not look through the video: " + (t.message || t)));
  } finally {
    Nt();
  }
};
function so(e, t = true) {
  n.sel !== e && (n._sfxOpen = false, document.querySelectorAll(".qbpop").forEach((o) => o.remove())), n.brSel.clear(), n.selAud = false, n.selBr = null, n.selMus = false, n.applyAll || setTimeout(ht, 0), Ke = at = -1, Yt(), n.sel = e, n.selSeg = -1, g.dirty = true, n.dirty = true, t && n.caps[e] && gt(n.caps[e].start + n.offset + 1), ie();
}
function Xu(e) {
  if (!e || !e.kf) return -1;
  let t = le(), o = -1;
  return e.kf.forEach((a, s) => {
    a.t <= t + Ja && (o = s);
  }), o;
}
function uc(e) {
  let t = n.selSeg >= 0 ? n.selSeg : rt(n.segs, le()), o = n.segs[t];
  if (!o) return;
  let a = G(le(), o.start, o.end);
  if (e === "add") {
    if (Cn(o, a) >= 0) return P("There is already a keyframe here. Move or zoom the video to change it.");
    S(), dh(o, a), P(o.kf.length === 1 ? "First keyframe set. Move the playhead, then drag or zoom the video to add the next one." : "Keyframe added.", 4500);
  } else if (e === "del") {
    let s = Cn(o, a);
    if (s < 0) return P("Put the playhead on a keyframe first.");
    S(), o.kf.splice(s, 1), o.kf.length || delete o.kf;
  } else if (e === "prev" || e === "next") {
    let s = (o.kf || []).map((r) => r.t), i = e === "prev" ? s.filter((r) => r < a - Ja).pop() : s.find((r) => r > a + Ja);
    if (i == null) return;
    n.media && n.media.pause(), gt(i);
    return;
  }
  n.selSeg !== t && io(t), n.dirty = true, g.dirty = true, L(), ie();
}
var jf = "";
function Ju(e) {
  let t = document.querySelector("#inspector .kf-bar");
  if (!t) return;
  let o = n.segs[n.selSeg];
  if (!o) return;
  let a = le(), s = Cn(o, a), i = Xu(o), r = $a(o, G(a, o.start, o.end)), l = [s, i, r.x.toFixed(3), r.y.toFixed(3), r.z.toFixed(3)].join();
  if (!e && l === jf) return;
  jf = l, t.querySelector('[data-kf="add"]').classList.toggle("on", s >= 0), t.querySelector('[data-kf="del"]').disabled = s < 0, t.querySelector('[data-kf="prev"]').disabled = !(o.kf || []).some((d) => d.t < a - Ja), t.querySelector('[data-kf="next"]').disabled = !(o.kf || []).some((d) => d.t > a + Ja);
  let c = document.querySelector('#inspector [data-kf="ease"]');
  c && i >= 0 && (c.value = o.kf[i].ease || "smooth"), document.querySelectorAll("#inspector [data-adj]").forEach((d) => {
    document.activeElement !== d && (d.value = r[d.dataset.adj], d.dataset.adj === "z" && (d.previousElementSibling.querySelector("b").textContent = Math.round(r.z * 100) + "%"));
  });
}
function $s() {
  if (_s() === 1) {
    let [t] = g.msel.segs, [o] = g.msel.caps;
    kt(), t != null ? io(t) : so(o, false);
    return;
  }
  g.dirty = true, ie(), typeof ht == "function" && ht();
}
function jh(e) {
  let t = e.type === "seg", o = t ? n.selSeg >= 0 ? n.selSeg : g.rangeAnchorSeg : n.sel >= 0 ? n.sel : g.rangeAnchorCap;
  if (o == null || o < 0) {
    t ? io(e.i) : so(e.i, false);
    return;
  }
  let a = Math.min(o, e.i), s = Math.max(o, e.i), i = t ? g.msel.segs : g.msel.caps;
  for (let r = a; r <= s; r++) (t || !n.caps[r].words.every((l) => l.cut)) && i.add(r);
  t ? g.rangeAnchorSeg = o : g.rangeAnchorCap = o, n.sel = -1, n.selSeg = -1, $s(), P(`${s - a + 1} ${t ? "clips" : "captions"} selected.`);
}
function Zu() {
  kt(), n.segs.forEach((e, t) => g.msel.segs.add(t)), n.caps.forEach((e, t) => {
    e.words.every((o) => o.cut) || g.msel.caps.add(t);
  }), n.sel = -1, n.selSeg = -1, $s();
}
function io(e, t) {
  t || kt(), n.brSel.clear(), n._sfxOpen = false, document.querySelectorAll(".qbpop").forEach((o) => o.remove()), n.selAud = false, n.selBr = null, n.selMus = false, Ke = at = -1, Yt(), n.selSeg = e, n.sel = -1, g.dirty = true, ie();
}
function pc() {
  let e = n.edit.wm;
  b("#wmOn").checked = !!e.on, b("#wmText").value = e.text, b("#wmBody").classList.toggle("dim", !e.on);
  {
    let t = b("#wmFont");
    t && (t.value = e.font && St.some((o) => o[0] === e.font) ? e.font : "Montserrat", t._paint && t._paint(), e.font && wt(e.font));
  }
  document.querySelectorAll("#wmPos button").forEach((t) => t.classList.toggle("on", t.dataset.v === e.pos)), document.querySelectorAll("#wmStyle button").forEach((t) => t.classList.toggle("on", t.dataset.v === e.style)), b("#wmSize").value = e.size, b("#wmOp").value = Math.round(e.opacity * 100);
}
{
  let e = (s, i = true) => {
    i && S(), s(n.edit.wm), n.dirty = true, L(), pc();
  };
  b("#wmOn").onchange = (s) => e((i) => {
    i.on = s.target.checked, i.on && (!i.text || i.text === "@") && setTimeout(() => b("#wmText").focus(), 30);
  });
  let t = false;
  b("#wmText").oninput = (s) => {
    t || (S(), t = true);
    let i = s.target.value;
    i && !i.startsWith("@") && !/\s/.test(i) && (i = "@" + i), n.edit.wm.text = i, n.edit.wm.on = true, b("#wmOn").checked = true, b("#wmBody").classList.remove("dim"), localStorage.setItem("gc:handle", i), n.dirty = true;
  }, b("#wmText").onchange = () => {
    t = false, L();
  }, document.querySelectorAll("#wmPos button").forEach((s) => s.onclick = () => e((i) => {
    i.pos = s.dataset.v;
  })), document.querySelectorAll("#wmStyle button").forEach((s) => s.onclick = () => e((i) => {
    i.style = s.dataset.v;
  }));
  let o = false;
  b("#wmSize").oninput = (s) => {
    o || (S(), o = true), n.edit.wm.size = +s.target.value, n.dirty = true;
  }, b("#wmSize").onchange = () => {
    o = false, L();
  };
  let a = false;
  b("#wmOp").oninput = (s) => {
    a || (S(), a = true), n.edit.wm.opacity = s.target.value / 100, n.dirty = true;
  }, b("#wmOp").onchange = () => {
    a = false, L();
  };
}
var wl = false;
function mt() {
  let e = b("#mediaGrid");
  if (!e) return;
  let t = '<svg viewBox="0 0 48 24"><path d="M2 12h3M7 8v8M11 4v16M15 9v6M19 6v12M23 2v20M27 7v10M31 10v4M35 5v14M39 9v6M43 11v2"/></svg>';
  e.innerHTML = '<button class="mitem add-tile" data-addany="1" title="Add files|Videos, pictures, music, mic audio, sounds"><div class="mth"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></div><div class="mname">Add files</div></button>' + n.clips.map((s, i) => {
    let r = n.files[s.id] || {};
    return `<div class="mitem${r.file ? "" : " gone"}" data-clip="${i}" title="${ze(s.name)}|${r.file ? "Click to jump to it" : "Missing: use Find clips above the timeline"}">
      <div class="mth">${r.thumb ? `<img src="${r.thumb}" alt="">` : ""}<span class="mdur">${it(s.dur).replace(/\.\d+$/, "")}</span>${n.clips.length > 1 ? `<span class="mnum">${i + 1}</span>` : ""}</div>
      <div class="mname">${ze(s.name)}</div></div>`;
  }).join("") + n.broll.filter((s) => s.kind !== "text").map((s) => {
    let i = Jt(s);
    return `<div class="mitem${i ? "" : " gone"}" data-br="${s.id}" title="${ze(s.name)}|B-roll. Click to jump to it"><div class="mth br">${i && i.thumb ? `<img src="${i.kind === "image" ? i.url : i.thumb.toDataURL("image/jpeg", 0.7)}" alt="">` : ""}<span class="mtag">${s.kind === "card" ? "Text" : "B-roll"}</span><span class="mdur">${(s.dur / 1e3).toFixed(1)}s</span></div><div class="mname">${ze(s.name)}</div></div>`;
  }).join("") + (n.music ? `<div class="mitem aud" data-mus="1" title="${ze(n.music.name)}|Music under your voice"><div class="mth wave mus"><svg viewBox="0 0 24 24"><path d="M9 18V6l11-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/></svg><span class="mdur">music</span></div><div class="mname">${ze(n.music.name)}</div></div>` : "") + (n.ext ? `<div class="mitem aud" data-aud="1" title="${ze(n.ext.name)}|Mic audio, locked to the video"><div class="mth wave">${t}<span class="mdur">mic</span></div><div class="mname">${ze(n.ext.name)}</div></div>` : ""), e.querySelectorAll("[data-clip]").forEach((s) => s.onclick = () => {
    let i = n.clips[+s.dataset.clip], r = n.segs.findIndex((l) => l.start >= i.base && l.start < i.base + i.dur);
    if (r < 0) return P('Every part of this video is cut. Ctrl+Z or "Undo all cuts" brings it back.');
    n.media && n.media.pause(), io(r), gt(n.segs[r].start + 1);
  }), e.querySelectorAll("[data-br]").forEach((s) => s.onclick = () => {
    let i = n.broll.find((r) => r.id === s.dataset.br);
    i && (n.media && n.media.pause(), Ve(i.id), gt(i.t + 1));
  });
  let o = e.querySelector("[data-mus]");
  o && (o.onclick = () => b("#musEdit").click());
  let a = e.querySelector("[data-aud]");
  a && (a.onclick = () => {
    n.sel = -1, n.selSeg = -1, n.selBr = null, n.selMus = false, n.brSel.clear(), n.selAud = true, kt(), g.dirty = true, ie();
  }), _h();
}
async function _h() {
  if (wl || n.isAudio) return;
  let e = n.clips.filter((t) => n.files[t.id] && n.files[t.id].file && !n.files[t.id].thumb);
  if (e.length) {
    wl = true;
    try {
      let t = e.map((o) => o.base + Math.min(1500, o.dur / 2));
      for await (let { i: o, canvas: a } of rr(t, { width: 240 })) a && (n.files[e[o].id].thumb = a.toDataURL("image/jpeg", 0.72));
    } catch (t) {
      console.warn("thumbs", t);
    }
    wl = false, mt();
  }
}
b("#impVideo").onclick = () => ti();
b("#impFolder").onclick = () => Fr();
b("#impReact").onclick = () => jc();
b("#openFolder").onclick = (e) => {
  e.preventDefault(), e.stopPropagation(), Os();
};
b("#impBroll").onclick = () => _m();
b("#impAudio").onclick = () => {
  if (n.ext) return Qa(b("#leftPanel"), "audio"), P("You already have mic audio. Remove it in the Audio tab to use another file.");
  Hc();
};
b("#fxPresets").innerHTML = li.map((e) => `<button data-zp="${e.id}" title="${e.name}|${e.at === "here" ? "Starts at the playhead" : "Across the whole clip"}"><svg viewBox="0 0 24 24"><path d="${e.icon}"/></svg><span>${e.name}</span></button>`).join("");
b("#fxPresets").querySelectorAll("[data-zp]").forEach((e) => e.onclick = () => w0(e.dataset.zp));
var Gh = "https://vbafqulhbskaswkyjjdn.supabase.co/functions/v1/";
async function Qu(e, t, o = 3e3) {
  let a = await fetch(Gh + "groq-proxy", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ prompt: e, systemPrompt: t, maxTokens: o }) }), s = await a.json().catch(() => ({}));
  if (!a.ok || s.error) throw new Error(s.error || "AI " + a.status);
  return s.content || "";
}
var Uh = { light: 0.14, medium: 0.22, heavy: 0.32 }, e0 = new Set("the a an and or but so to of in on at for with is are was were be been it its this that these those i you he she we they me my your our their them his her what when where why how just like really very then than there here do does did not no yes if as by from up out about into over can will would should could get got have has had going go make made thing things some any all more most much many one two dont don't im i'm youre you're thats that's its it's".split(" "));
function Kh() {
  return n.caps.map((e, t) => {
    let o = e.words.filter((a) => !a.cut);
    return o.length ? { i: t, a: et(o[0].start), b: et(o[o.length - 1].end), text: o.map((a) => a.text).join(" ") } : null;
  }).filter((e) => e && e.b > e.a);
}
var Vh = `You are a senior short-form video editor. The video is a person talking to camera about mindset, discipline and execution. You choose moments to cut away from the speaker to a full-screen animated TEXT card, and you write the card.
Card types:
- "word": 1 to 3 punchy words the speaker just said, the core of the line. a = the words. b = optional tiny label above (1-2 words) or "".
- "stat": only when the speaker says a number, amount, time or percentage. a = the number exactly as said, short ("80%", "21 days", "3x", "N5,000"). b = what it measures, max 6 words.
- "list": only when the speaker lists 2 to 4 things. a = short title (max 4 words). items = the things, max 4 words each.
- "versus": when the speaker contrasts two ideas (not X but Y, X vs Y). a = the idea being rejected, b = the idea being kept. 1 to 3 words each.
- "quote": the single strongest line of the video, condensed to max 10 words in the speaker's own words. hl = one key word from it.
- "question": a rhetorical question the speaker asks, max 8 words.
- "chapter": when the speaker starts a numbered point or a new section ("first", "number two", "step three"). n = the number, a = that point as a short title or question, max 8 words, with the key word wrapped in *stars*.
- "steps": when the speaker lays out a plan or process of 2 to 6 steps. a = short title with the key word in *stars*, items = the steps in the order said, max 5 words each.
- "metric": when the speaker names 2 to 4 things to measure or track. a = short title (like "KPIs"), items = "Name: value" using only values the speaker said, or just "Name". b = optional 2 to 4 word line.
- "group": when the speaker names roles, people or parts that belong together (a team, a toolkit). items = the names, max 3 words each. b = a 1 to 2 word label for the group. a = optional 2 to 4 word line.
- "bullets": when the speaker runs through several questions or points in a row. items = each one, max 9 words, key word in *stars*.
- "tags": one idea with 3 to 6 related words around it. a = the idea, items = the words.
- "define": when the speaker uses a big or uncommon word worth defining. a = the word, pron = IPA like /\u02C8w\u025C\u02D0d/, pos = noun/verb/adjective, b = the meaning in plain English, max 16 words.
Rules:
- Use the speaker's own words. Plain English. No hype words, no emojis, no hashtags.
- Do not cut away during the opening hook (lines before 2.5s) or the final line.
- Leave some personal, emotional lines on the speaker's face.
- Spread picks across the video, never back to back. Use variety: not all "word" cards.
- At most one "quote" per video.
- Scene types (chapter, steps, metric, group, bullets, tags) span the whole stretch where the speaker talks about them: "to" must be the last line of that stretch.
Reply with JSON only: {"picks":[{"from":<line>,"to":<line>,"type":"word","a":"...","b":"","n":"","items":[],"hl":"","pron":"","pos":""}]}`;
function Xh(e) {
  let t = e && e.match(/\{[\s\S]*\}/);
  if (!t) return null;
  try {
    let o = JSON.parse(t[0]);
    return Array.isArray(o.picks) ? o.picks : null;
  } catch {
    return null;
  }
}
function Jh(e, t) {
  let o = e.filter((i, r) => i.a > 2500 && r < e.length - 1), a = [];
  if (!o.length) return a;
  let s = o.length / Math.max(1, t);
  for (let i = 0; i < t && Math.floor(i * s + s / 2) < o.length; i++) {
    let r = o[Math.floor(i * s + s / 2)], l = r.text.match(/[₦$£]?\d[\d,.]*\s*(%|x|days?|weeks?|months?|years?|hours?|minutes?|k)?/i);
    if (l) {
      a.push({ from: r.i, to: r.i, type: "stat", a: l[0].trim(), b: "" });
      continue;
    }
    let c = r.text.replace(/[^\w\s']/g, " ").split(/\s+/).filter((d) => d.length > 3 && !e0.has(d.toLowerCase()));
    c.length && a.push({ from: r.i, to: r.i, type: "word", a: c.sort((d, f) => f.length - d.length).slice(0, 1).join(" "), b: "" });
  }
  return a;
}
function Zh(e) {
  let t = gn.some(([s]) => s === e.type) ? e.type : "word", o = (s, i) => String(s || "").trim().slice(0, i), a = { tpl: t, a: o(e.a, 90), b: o(e.b, 60) };
  return (t === "list" || xa.includes(t)) && (a.items = (Array.isArray(e.items) ? e.items : []).map((s) => o(s, 60)).filter(Boolean).slice(0, t === "list" ? 4 : 6)), t === "chapter" && (a.n = o(e.n, 4) || "1", delete a.items), xa.includes(t) && t !== "chapter" && t !== "tags" && a.items.length < 2 || (t === "quote" && (a.hl = o(e.hl, 30)), t === "define" && (a.pron = o(e.pron, 30), a.pos = o(e.pos, 20), a.b = o(e.b, 140), a.bg = "blur"), t === "list" && a.items.length < 2 && (a.tpl = "word", delete a.items), !a.a && !["list", "steps", "metric", "group", "bullets"].includes(t)) ? null : a;
}
function Qh(e, t) {
  let o = xe(), a = new Map(t.map((r) => [r.i, r])), s = n.broll.map((r) => [ye(r), ye(r) + r.dur]), i = [];
  for (let r of e) {
    let l = a.get(+r.from), c = a.get(+r.to) || l;
    if (!l || l.a < 2500 || l.i === t[t.length - 1].i) continue;
    let d = Zh(r);
    if (!d) continue;
    let [f, u] = Ti[d.tpl] || [1800, 3e3], h = d.items && d.tpl !== "chapter" ? Math.min(u, 900 + d.items.length * 900) : f, p = l.a - 60, m = Math.min(p + u, Math.max(p + h, c.b + 250));
    m = Math.min(m, o - 600), !(m - p < 1200) && (s.some(([y, v]) => p < v + 900 && m > y - 900) || (s.push([p, m]), i.push({ o0: p, o1: m, card: d })));
  }
  return i;
}
function Yi(e) {
  return e.tpl === "define" ? e.a || "Definition" : lo.includes(e.tpl) ? Va(e.tpl === "post" ? e.body || e.a : e.tpl === "chat" || e.tpl === "bars" || e.tpl === "timeline" ? e.a || (e.items || []).join(", ") : e.a) || (gn.find((t) => t[0] === e.tpl) || [])[1] || "Card" : e.tpl === "chapter" ? "#" + String(e.n || 1).replace(/^#/, "") + " " + Va(e.a) : xa.includes(e.tpl) ? Va(e.a || e.b || (e.items || []).join(", ")) || "Scene" : e.tpl === "list" ? e.a || e.items.join(", ") : e.tpl === "versus" ? `${e.a} \u2192 ${e.b}` : e.a;
}
function Us(e, t, o, a) {
  let s = zt(), i = _t(s, "card", Yi(e), 0, Xe(n.segs, t), Math.round(o));
  return i.card = e, i.kb = false, i.auto = true, i.in = "fade", i.out = "fade", i.ms = 260, e.tpl === "define" ? (i.fit = "card", i.in = "ios", i.out = "ios", i.ms = 420, i.pip = { ...i.pip || {}, y: 0.68 }, i) : xa.includes(e.tpl) ? (i.fit = "fill", i.in = "ios", i.out = "fade", i.ms = 380, i) : lo.includes(e.tpl) ? (i.fit = "fill", i.in = e.tpl === "lower3" ? "none" : "fade", i.out = e.tpl === "lower3" ? "none" : "fade", i.ms = 300, e.tpl === "lower3" && (i.hideCaps = false), i) : (i.fit = a === "card" ? "card" : a === "mix" ? ["list", "versus", "quote"].includes(e.tpl) ? "fill" : "card" : "fill", i);
}
var Kt = (() => {
  try {
    return JSON.parse(localStorage.getItem("gc:autobr")) || {};
  } catch {
    return {};
  }
})();
async function em(e, t, o, a) {
  if (Oe("br")) return;
  if (n.isAudio || !n.media) return P("Auto B-roll needs a video project.");
  let s = Kh();
  if (s.length < 3) return P("Make captions first. Auto B-roll reads what you say.");
  let i = xe(), r = Math.max(1, Math.round(i * (Uh[e] || 0.22) / 2400)), l = false;
  yo("Auto B-roll", "Reading what you said"), bo = performance.now(), Fo = () => {
    l = true;
  }, Pt(0.1), n.media && n.media.pause(), S(), t && (n.broll = n.broll.filter((h) => !h.auto));
  let c = null, d = true;
  try {
    let h = `Video length ${(i / 1e3).toFixed(1)}s. Choose about ${r} moments (fewer if nothing fits).

` + s.map((y) => `[${y.i}] (${(y.a / 1e3).toFixed(1)}s) ${y.text}`).join(`
`), p = performance.now(), m = setInterval(() => Pt(Math.min(0.9, 0.1 + (performance.now() - p) / 25e3)), 300);
    try {
      c = Xh(await Qu(h, Vh, 4e3));
    } finally {
      clearInterval(m);
    }
  } catch (h) {
    console.warn("AI picks", h);
  }
  if (l) return;
  (!c || !c.length) && (c = Jh(s, r), d = false);
  let f = Qh(c, s).slice(0, r + 2);
  if (Nt(), !f.length) return P("Could not find good spots for B-roll in this video.");
  let u = f.map((h) => {
    let p = Us({ ...h.card, theme: a }, h.o0, h.o1 - h.o0, o);
    return n.broll.push(p), p;
  });
  L(), mt(), g.dirty = true, n.dirty = true, Ve(u[0].id), gt(u[0].t + 1), P(`Added ${u.length} text card${u.length > 1 ? "s" : ""}${d ? "" : " (simple mode, AI was not reachable)"}. Click one to change its words or layout.`, 5e3);
}
async function t0(e) {
  let t = 'You are a concise dictionary. Reply with JSON only: {"word":"...","pron":"/IPA/","pos":"noun|verb|adjective|adverb|...","def":"..."}. def: the meaning in plain everyday English, at most 16 words, no examples, no repeating the word. Use the meaning most likely in a talk about mindset, discipline and life.';
  try {
    let o = await Qu(`Word: ${e}`, t, 600), a = o.match(/\{[\s\S]*\}/);
    if (!a) return null;
    let s = JSON.parse(a[0]);
    return { a: (s.word || e).replace(/^\w/, (i) => i.toUpperCase()), pron: s.pron || "", pos: s.pos || "", b: (s.def || "").trim() };
  } catch {
    return null;
  }
}
async function Ks(e) {
  if (!n.media) return P("Open a video first.");
  let t = e, o = pe(n.segs, le());
  if (!t) {
    let i = zo(n.caps, Go(le())), r = n.caps[i];
    if (r) {
      let l = Go(le()), c = r.words.find((d) => d.accent) || null;
      c || r.words.forEach((d) => {
        d.start <= l && (c = d);
      }), c = c || r.words[0], t = c.text, o = et(c.start);
    }
  }
  t = (t || "").replace(/[^\p{L}'-]/gu, "");
  let a = { tpl: "define", a: t ? t.replace(/^\w/, (i) => i.toUpperCase()) : "Word", pron: "", pos: "", b: "", theme: Kt.theme || "dark", bg: "blur" };
  S();
  let s = Us(a, Math.max(0, Math.min(o, xe() - 4500)), 4500, "card");
  if (s.auto = false, s.in = "ios", s.out = "ios", s.ms = 420, s.pip = { ...s.pip || {}, y: 0.68 }, Lo(s), n.broll.push(s), Ve(s.id), g.dirty = true, n.dirty = true, L(), t) {
    P(`Looking up "${t}"\u2026`, 1500);
    let i = await t0(t);
    i && n.broll.includes(s) ? (Object.assign(s.card, i), s.name = Yi(s.card), n.dirty = true, g.dirty = true, L(), ie()) : i || P("Could not look it up. Type the meaning in the panel.", 3e3);
  }
}
function hc() {
  if (Oe("br")) return;
  if (n.isAudio || !n.media) return P("Text cards need a video project.");
  S();
  let e = Math.min(pe(n.segs, le()), Math.max(0, xe() - 2e3)), t = n.caps[zo(n.caps, le() - n.offset)], o = t ? t.words.filter((s) => !s.cut).map((s) => s.text).join(" ") : "Your words", a = Us({ tpl: "word", a: o.split(" ").slice(0, 3).join(" "), b: "", theme: Kt.theme || "dark" }, e, 2e3, "fill");
  a.auto = false, Lo(a), n.broll.push(a), Ve(a.id), g.dirty = true, n.dirty = true, L(), mt();
}
function o0() {
  if (n.isAudio) return P("Auto B-roll needs a video project.");
  let e = (t, o) => {
    o && b(t).querySelectorAll("button").forEach((a) => a.classList.toggle("on", a.dataset.v === o));
  };
  e("#abAmt", Kt.amt), e("#abLook", Kt.look), e("#abTheme", Kt.theme), b("#autoBrDlg").classList.remove("hidden"), b("#abReplace").closest(".ctl").classList.toggle("hidden", !n.broll.some((t) => t.auto));
}
b("#impAuto").onclick = o0;
b("#impCard").onclick = hc;
b("#abClose").onclick = () => b("#autoBrDlg").classList.add("hidden");
["#abAmt", "#abLook", "#abTheme"].forEach((e) => b(e).querySelectorAll("button").forEach((t) => t.onclick = () => {
  b(e).querySelectorAll("button").forEach((o) => o.classList.toggle("on", o === t));
}));
b("#abGo").onclick = () => {
  let e = (t) => b(t + " .on").dataset.v;
  Kt = { amt: e("#abAmt"), look: e("#abLook"), theme: e("#abTheme") }, localStorage.setItem("gc:autobr", JSON.stringify(Kt)), b("#autoBrDlg").classList.add("hidden"), em(Kt.amt, b("#abReplace").checked, Kt.look, Kt.theme);
};
function tm(e) {
  let t = n.bfiles[e.id];
  (!t || t.kind !== "card") && (t = n.bfiles[e.id] = { kind: "card", cv: document.createElement("canvas"), w: 9, h: 16 });
  let o = tt.width || 1080, a = tt.height || 1920, { w: s, h: i } = yl(e, o, a), r = JSON.stringify(e.card) + e.fit + s + "x" + i + e.dur + n.style.font + (e.card && e.card.theme === "brand" ? JSON.stringify(Ge) : "");
  if (t.w = s, t.h = i, t.key !== r) {
    t.key = r;
    let l = t.thumb || (t.thumb = document.createElement("canvas"));
    l.height = 120, l.width = Math.max(40, Math.round(120 * s / i));
    let c = l.getContext("2d");
    c.save(), c.scale(l.height / i, l.height / i), ds(c, e, s, i, e.dur * 0.7, n.style.font), c.restore();
  }
  return t;
}
function om(e) {
  let t = n.bfiles[e.id];
  return (!t || t.kind !== "text") && (t = n.bfiles[e.id] = { kind: "text", cv: document.createElement("canvas"), w: 10, h: 10 }), t;
}
var Jt = (e) => e.kind === "card" ? tm(e) : e.kind === "text" ? om(e) : n.bfiles[e.id], am = [["plain", "Plain"], ["outline", "Outline"], ["shadow", "Shadow"], ["box", "Box"]];
function a0(e, t, o, a, s, i) {
  let r = t.grad;
  if (!r || !r.on) return t.color || "#fff";
  let l = e.measureText(a).width, c = r.dir === "h" ? e.createLinearGradient(s - l / 2, 0, s + l / 2, 0) : e.createLinearGradient(0, i - o * 0.45, 0, i + o * 0.45);
  return c.addColorStop(0, r.c1 || "#ffffff"), c.addColorStop(1, r.c2 || "#f5b94a"), c;
}
function wr(e, t, o, a, s) {
  if (e.group) return s0(e, t, o, a, s ?? 99999);
  if (e.icon) return xi(a, e.icon, Math.max(8, e.text.size * Math.min(t, o) / 1080 * 1.6), s ?? 900, e.dur);
  let i = e.text, r = Math.min(t, o) / 1080, l = Math.max(6, i.size * r), c = a.getContext("2d");
  c.font = Ye(i.font, false, l);
  let d = l * (i.charSp || 0) / 100;
  c.letterSpacing = d + "px";
  let f = i.anim && i.anim !== "none", u = i.look === "outline" ? l * 0.12 : 0, h = i.look === "box" ? l * 0.42 : l * 0.18 + u + (i.look === "shadow" ? l * 0.2 : 0), p = (i.upper ? i.str.toUpperCase() : i.str) || " ", m = i.boxW ? Math.max(l, t * i.boxW - h * 2) : t * 0.9, y = [];
  for (let O of p.split(`
`)) {
    let z = "";
    for (let A of O.split(/\s+/).filter(Boolean)) {
      let q = z ? z + " " + A : A;
      z && c.measureText(q).width > m ? (y.push(z), z = A) : z = q;
    }
    y.push(z);
  }
  let v = i.anim && i.anim !== "none", w = l * Math.max(0.4, 1.16 + (i.lineSp || 0) / 100), x = i.look === "outline" ? l * 0.12 : 0, C = (i.look === "box" ? l * 0.42 : l * 0.18 + x + (i.look === "shadow" ? l * 0.2 : 0)) + (v ? l * (i.anim === "track" ? 0.95 : 0.5) : 0), T = Math.max(1, ...y.map((O) => c.measureText(O).width - d)), k = Math.ceil(i.boxW ? Math.max(t * i.boxW, T + C * 2) : T + C * 2), $ = Math.ceil(y.length * w + C * 2 - (i.look === "box" ? l * 0.16 : 0));
  a.width !== k && (a.width = k), a.height !== $ && (a.height = $), c.clearRect(0, 0, k, $), c.font = Ye(i.font, false, l), c.letterSpacing = d + "px", c.textBaseline = "middle";
  let M = i.align || "center", E = M === "left" ? C : M === "right" ? k - C + d : k / 2 + d / 2;
  return c.textAlign = M, v ? (um(c, e, y, { w: k, h: $, px: l, lh: w, pad: C, outl: x, ls: d, al: M }, (s ?? 99999) * (i.animSpeed || 1)), { w: k, h: $, ox: C }) : (i.look === "box" && (c.fillStyle = i.boxColor || "#000", c.beginPath(), c.roundRect(0, 0, k, $, l * 0.28), c.fill()), y.forEach((O, z) => {
    let A = C + w * z + w / 2 - (i.look === "box" ? l * 0.08 : 0);
    i.look === "shadow" && (c.shadowColor = "rgba(0,0,0,.75)", c.shadowBlur = l * 0.35, c.shadowOffsetY = l * 0.06), x && (c.lineJoin = "round", c.lineWidth = x * 2, c.strokeStyle = i.boxColor || "#000", c.strokeText(O, E, A)), c.fillStyle = a0(c, i, l, O, M === "left" ? E + c.measureText(O).width / 2 : M === "right" ? E - c.measureText(O).width / 2 : E, A), c.fillText(O, E, A), c.shadowColor = "transparent";
  }), { w: k, h: $, ox: C });
}
function Ta(e = "check", t = "") {
  if (Oe("text")) return;
  if (!n.media) return P("Open a video first.");
  S();
  let o = Math.min(pe(n.segs, le()), Math.max(0, xe() - 2500)), a = zt(), s = _t(a, "text", t || e, 0, Xe(n.segs, o), 2500);
  Object.assign(s, { kind: "text", fit: "free", kb: false, in: "none", out: "none", ms: 220, pip: { x: 0.5, y: 0.32, w: 0.3 } }), s.text = { str: "", font: n.style.font || "Inter", size: t ? 70 : 90, color: "#FFFFFF", look: "plain", upper: false, align: "center" }, s.icon = { name: e, style: "badge", color: null, label: t, burst: true, font: n.style.font || "Inter" }, Lo(s), n.broll.push(s), Ve(a), g.dirty = true, n.dirty = true, L();
}
function xr() {
  if (Oe("text")) return;
  if (!n.media) return P("Open a video first.");
  S();
  let e = Math.min(pe(n.segs, le()), Math.max(0, xe() - 3500)), t = zt(), o = _t(t, "text", "Call-out", 0, Xe(n.segs, e), 3500);
  Object.assign(o, { kind: "text", fit: "free", kb: false, in: "none", out: "none", ms: 220, pip: { x: 0.5, y: 0.3, w: 0.3 } }), o.text = { str: "", font: n.style.font || "Inter", size: 70, color: "#FFFFFF", look: "plain", upper: false, align: "center" }, o.icon = { kind: "callout", text: "What they said", sub: "", style: "bubble", shape: "bend", dir: "dr", len: 1, color: null, font: n.style.font || "Inter" }, Lo(o), n.broll.push(o), Ve(t), g.dirty = true, n.dirty = true, L(), setTimeout(() => {
    let a = document.querySelector("#coText");
    a && (a.focus(), a.select());
  }, 80);
}
var nm = ["#ffffff", "#111114", "#e8540f", "#facc15", "#22c55e", "#3b82f6", "#a855f7", "#ef4444"], xl = (e, t, o) => `<div class="lbl">${e}</div><div class="icon-sw">${["", ...nm].map((a) => `<button data-cc="${t}" data-v="${a}" class="${(o || "") === a ? "on" : ""}" style="background:${a || "linear-gradient(135deg,#fff,#777)"}" title="${a || "Automatic"}">${a ? "" : "A"}</button>`).join("")}<input type="color" data-ccc="${t}" value="${/^#[0-9a-f]{6}$/i.test(o || "") ? o : "#ffffff"}" title="Any colour"></div>`;
function sm(e) {
  let t = e.icon, o = (a, s, i) => `<div class="seg" data-co="${a}">${s.map(([r, l]) => `<button data-v="${r}" class="${i === r ? "on" : ""}">${l}</button>`).join("")}</div>`;
  return `<div class="lbl">What they said</div><textarea id="coText" rows="2" spellcheck="true" placeholder="What they said">${ze(t.text || "")}</textarea>
    <input type="text" id="coSub" value="${ze(t.sub || "")}" placeholder="Who said it (optional), like: My friend" spellcheck="false" style="margin-top:6px">
    <div class="lbl">Look</div>${o("style", gf, t.style || "bubble")}
    <div class="lbl">Arrow</div>${o("shape", yf, t.shape || "bend")}
    <div class="lbl">Points to</div>${o("dir", bf, t.dir || "dr")}
    <div class="field"><label>Arrow length <b>${Math.round((t.len || 1) * 100)}%</b></label><input type="range" id="coLen" min="0.4" max="2.5" step="0.05" value="${t.len || 1}"></div>
    <div class="lbl">Timing</div>
    <div class="field"><label>Speed <b>${(t.speed || 1).toFixed(2)}\xD7</b></label><input type="range" id="icSpeed" min="0.4" max="3" step="0.05" value="${t.speed || 1}"></div>
    <div class="field"><label>Arrow comes in <b>${((t.arrowAt ?? 260) / 1e3).toFixed(2)}s</b></label><input type="range" id="coArrow" min="0" max="2000" step="20" value="${t.arrowAt ?? 260}"></div>
    <div class="field"><label>Size <b>${e.text.size}</b></label><input type="range" id="icSize" min="30" max="200" step="1" value="${e.text.size}"></div>
    ${(t.style || "bubble") !== "marker" ? xl("Box", "boxColor", t.boxColor) : ""}${xl("Words", "textColor", t.textColor)}${xl("Arrow", "arrowColor", t.arrowColor)}
    <div class="grid2" style="margin-top:10px"><button data-s="here">Move to playhead</button><button data-s="dup">Duplicate</button></div>`;
}
function im(e, t) {
  let o = t.icon, a = () => {
    n.dirty = true, g.dirty = true, L(), ie();
  };
  e.querySelectorAll("[data-co] button").forEach((r) => r.onclick = () => {
    S();
    let l = r.parentElement.dataset.co;
    o[l] = r.dataset.v, l === "style" && r.dataset.v === "marker" && wt("Caveat").then(() => {
      n.dirty = true;
    }), a();
  }), e.querySelectorAll("[data-cc]").forEach((r) => r.onclick = () => {
    S();
    let l = r.dataset.cc;
    r.dataset.v ? o[l] = r.dataset.v : delete o[l], a();
  }), e.querySelectorAll("[data-ccc]").forEach((r) => {
    r.oninput = () => {
      o[r.dataset.ccc] = r.value, n.dirty = true;
    }, r.onchange = () => {
      S(), L(), ie();
    };
  });
  for (let [r, l, c] of [["#coText", "text", 160], ["#coSub", "sub", 40]]) {
    let d = e.querySelector(r), f = false;
    d.onkeydown = (u) => u.stopPropagation(), d.oninput = () => {
      f || (S(), f = true), o[l] = d.value.slice(0, c), l === "text" && (t.name = o.text.split(`
`)[0].slice(0, 30) || "Call-out"), n.dirty = true, g.dirty = true;
    }, d.onchange = () => {
      f = false, L();
    };
  }
  let s = e.querySelector("#coLen");
  s.oninput = () => {
    s._p || (S(), s._p = true), o.len = +s.value, s.previousElementSibling.querySelector("b").textContent = Math.round(o.len * 100) + "%", n.dirty = true;
  }, s.onchange = () => {
    s._p = false, L();
  };
  let i = e.querySelector("#icSize");
  i.oninput = () => {
    i._p || (S(), i._p = true), t.text.size = +i.value, i.previousElementSibling.querySelector("b").textContent = i.value, n.dirty = true;
  }, i.onchange = () => {
    i._p = false, L();
  };
}
function mc(e, t = "badge") {
  return `<div class="icon-grid">${dl.map((o) => `<button data-icon="${o}" class="${e === o ? "on" : ""}" title="${o}">${va(o, t)}</button>`).join("")}</div>`;
}
var rm = ["", "#16a34a", "#e11d48", "#f59e0b", "#2563eb", "#7c3aed", "#ea580c", "#0891b2", "#111827"];
function lm(e) {
  let t = e.icon;
  return t.kind === "callout" ? sm(e) : t.kind === "mark" ? ym(e) : t.kind === "dots" ? hg(e) : `<div class="lbl">Icon <span class="muted" style="font-weight:400">\xB7 tap one to swap</span></div>${mc(t.name, t.style)}
    <div class="lbl">Look</div><div class="seg" data-ig="style">${mf.map(([o, a]) => `<button data-v="${o}" class="${(t.style || "badge") === o ? "on" : ""}">${a}</button>`).join("")}</div>
    <div class="lbl">Colour</div><div class="icon-sw">${rm.map((o) => `<button data-ic="${o}" class="${(t.color || "") === o ? "on" : ""}" style="background:${o || `linear-gradient(135deg,${wi({ name: t.name })[0]},${wi({ name: t.name })[1]})`}" title="${o || "Its own colour"}">${o ? "" : "A"}</button>`).join("")}</div>
    <div class="lbl">Label</div><input type="text" id="icLabel" value="${ze(t.label || "")}" placeholder="Optional, like: Do this" spellcheck="false">
    <div class="field"><label>Size <b>${e.text.size}</b></label><input type="range" id="icSize" min="30" max="260" step="1" value="${e.text.size}"></div>
    <div class="field"><label>Speed <b>${(t.speed || 1).toFixed(2)}\xD7</b></label><input type="range" id="icSpeed" min="0.4" max="3" step="0.05" value="${t.speed || 1}"></div>
    <div class="ctl"><span>Sparkle when it lands</span><label class="toggle"><input type="checkbox" id="icBurst" ${t.burst !== false ? "checked" : ""}><i></i></label></div>
    <div class="grid2" style="margin-top:10px"><button data-s="here">Move to playhead</button><button data-s="dup">Duplicate</button></div>`;
}
function cm(e, t) {
  let o = t.icon, a = (r) => {
    n.media && n.media.paused && Re(ye(t) + r);
  }, s = e.querySelector("#icSpeed");
  s && (s.oninput = () => {
    s._p || (S(), s._p = true), o.speed = +s.value, s.previousElementSibling.querySelector("b").textContent = o.speed.toFixed(2) + "\xD7", n.dirty = true;
  }, s.onchange = () => {
    s._p = false, L(), Re(ye(t)), n.media && n.media.paused && $t();
  });
  let i = e.querySelector("#coArrow");
  i && (i.oninput = () => {
    i._p || (S(), i._p = true), o.arrowAt = +i.value, i.previousElementSibling.querySelector("b").textContent = (o.arrowAt / 1e3).toFixed(2) + "s", a(o.arrowAt + 450), n.dirty = true;
  }, i.onchange = () => {
    i._p = false, L(), Re(ye(t)), n.media && n.media.paused && $t();
  });
}
function dm(e, t) {
  if (cm(e, t), t.icon.kind === "callout") return im(e, t);
  if (t.icon.kind === "mark") return bm(e, t);
  if (t.icon.kind === "dots") return mg(e, t);
  let o = t.icon, a = (l = true) => {
    n.dirty = true, g.dirty = true, L(), l && ie();
  };
  e.querySelectorAll("[data-icon]").forEach((l) => l.onclick = () => {
    S(), o.name = l.dataset.icon, o.label || (t.name = o.name), a();
  }), e.querySelectorAll("[data-ig] button").forEach((l) => l.onclick = () => {
    S(), o.style = l.dataset.v, a();
  }), e.querySelectorAll("[data-ic]").forEach((l) => l.onclick = () => {
    S(), o.color = l.dataset.ic || null, a();
  });
  let s = e.querySelector("#icLabel");
  s.onkeydown = (l) => l.stopPropagation();
  let i = false;
  s.oninput = () => {
    i || (S(), i = true), o.label = s.value.slice(0, 40), t.name = o.label || o.name, n.dirty = true, g.dirty = true;
  }, s.onchange = () => {
    i = false, L();
  };
  let r = e.querySelector("#icSize");
  r.oninput = () => {
    r._p || (S(), r._p = true), t.text.size = +r.value, r.previousElementSibling.querySelector("b").textContent = r.value, n.dirty = true;
  }, r.onchange = () => {
    r._p = false, L();
  }, e.querySelector("#icBurst").onchange = (l) => {
    S(), o.burst = l.target.checked, a(false);
  };
}
function _f() {
  let e = (t) => localStorage.getItem("gc:am:" + t) === "1" ? " open" : "";
  return `<div class="add-more"><div class="lbl">Add to the video</div>
    <div class="am-row"><button data-am="text"><svg viewBox="0 0 24 24"><path d="M5 6h14M12 6v13"/></svg>Text</button><button data-am="ok">${va("check")}Do this</button><button data-am="no">${va("cross")}Not this</button><button data-am="co">${va("enter", "line")}Call-out</button><button data-am="zoom"><svg viewBox="0 0 24 24">${sa.zoom}</svg>Zoom</button><button data-am="zoomout"><svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5M8 10.5h5"/></svg>Zoom out</button><button data-am="define"><svg viewBox="0 0 24 24">${sa.define}</svg>Define</button></div>
    <details class="am-fold" data-fold="styles"${e("styles")}><summary>Text styles</summary><div class="am-styles"></div></details>
    <details class="am-fold" data-fold="cards"${e("cards")}><summary>Cards</summary>${V0()}</details>
    <details class="am-fold" data-fold="tpl"${e("tpl")}><summary>Templates</summary>${r0()}</details>
    <details class="am-fold" data-fold="marks"${e("marks")}><summary>Highlight marks</summary>${n0()}</details>
    <details class="am-fold" data-fold="icons"${e("icons")}><summary>Icons</summary>${mc(null)}</details></div>`;
}
function Gf(e) {
  let t = e.querySelector(".add-more");
  if (!t) return;
  t.querySelector('[data-am="text"]').onclick = () => la(), t.querySelector('[data-am="ok"]').onclick = () => Ta("check", "Do this"), t.querySelector('[data-am="no"]').onclick = () => Ta("cross", "Not this"), t.querySelector('[data-am="define"]').onclick = () => Ks(), t.querySelector('[data-am="co"]').onclick = xr, l0(t), X0(t), t.querySelector('[data-am="zoom"]').onclick = On, t.querySelector('[data-am="zoomout"]').onclick = () => Rn(), t.querySelectorAll("[data-mk]").forEach((a) => a.onclick = () => Fs(a.dataset.mk)), t.querySelectorAll("[data-icon]").forEach((a) => a.onclick = () => Ta(a.dataset.icon)), t.querySelectorAll("details").forEach((a) => a.ontoggle = () => localStorage.setItem("gc:am:" + a.dataset.fold, a.open ? "1" : "0"));
  let o = t.querySelector(".am-styles");
  o && o.appendChild(Mc((a) => {
    la();
    let s = n.broll.find((i) => i.id === n.selBr);
    s && s.text && (kc(s.text, a), n.dirty = true, L(), ie());
  }));
}
function fm() {
  let e = b("#iconShelf");
  e && (e.innerHTML = `<div class="lbl" style="margin-top:0">Cards</div>${V0()}<div class="lbl">Marker dots</div>${gg()}<div class="lbl">Templates</div>${r0()}<div class="lbl">Highlight</div>${n0()}<div class="lbl">Call-outs</div><div class="callouts"><button data-qc="check|Do this">${va("check")}<span>Do this</span></button><button data-qc="cross|Not this">${va("cross")}<span>Not this</span></button><button data-qco>${va("enter", "line")}<span>Call-out</span></button></div>${mc(null)}`, e.querySelector("[data-qco]").onclick = xr, l0(e), X0(e), yg(e), np(e, "shelf", 2), e.querySelectorAll("[data-mk]").forEach((t) => t.onclick = () => Fs(t.dataset.mk)), e.querySelectorAll("[data-qc]").forEach((t) => t.onclick = () => {
    let [o, a] = t.dataset.qc.split("|");
    Ta(o, a);
  }), e.querySelectorAll("[data-icon]").forEach((t) => t.onclick = () => Ta(t.dataset.icon)));
}
function um(e, t, o, a, s) {
  let i = t.text, r = i.anim, l = rf(r), { w: c, h: d, px: f, lh: u, pad: h, outl: p, ls: m, al: y } = a, v = i.look === "box" ? f * 0.42 - f * 0.5 : 0, w = [];
  e.textAlign = "left", o.forEach((k, $) => {
    let M = e.measureText(k).width - m, E = y === "left" ? h : y === "right" ? c - h - M : (c - M) / 2, O = h + u * $ + u / 2 - (i.look === "box" ? f * 0.08 : 0);
    if (l === "char") for (let z = 0; z < k.length; z++) k[z] !== " " && w.push({ s: k[z], x: E + e.measureText(k.slice(0, z)).width, y: O, w: e.measureText(k[z]).width - m });
    else {
      let z = 0;
      for (let A of k.split(" ")) {
        if (!A) continue;
        let q = k.indexOf(A, z);
        z = q + A.length, w.push({ s: A, x: E + e.measureText(k.slice(0, q)).width, y: O, w: e.measureText(A).width - m });
      }
    }
  });
  let x = w.length;
  if (i.look === "box") {
    let k = 1 - Math.pow(1 - Math.min(1, s / 380), 3), $ = f * 0.5, M = (c - f) * k;
    M > 1 && (e.fillStyle = i.boxColor || "#000", e.beginPath(), e.roundRect(y === "right" ? c - $ - M : y === "left" ? $ : c / 2 - M / 2, f * 0.5, M, d - f, f * 0.28), e.fill());
  }
  let C = null, T = 0;
  w.forEach((k, $) => {
    let M = lf(r, $, x, s - (i.look === "box" ? 160 : 0), f);
    if (M.a <= 0.01) return;
    e.save(), e.globalAlpha = M.a, M.clip && (e.beginPath(), e.rect(k.x - f * 0.3, k.y - u * 0.62, k.w + f * 0.6, u * 1.24), e.clip());
    let E = M.pivot === "bl" ? k.x : k.x + k.w / 2, O = M.pivot === "bl" ? k.y + f * 0.35 : k.y;
    if (e.translate(E + M.dx * f, O + M.dy * f), M.r && e.rotate(M.r * Math.PI / 180), M.s !== 1 && e.scale(M.s, M.s), e.translate(-E, -O), M.blur > 4e-3 && (e.filter = `blur(${(M.blur * f).toFixed(1)}px)`), i.look === "shadow" && (e.shadowColor = "rgba(0,0,0,.75)", e.shadowBlur = f * 0.35, e.shadowOffsetY = f * 0.06), M.rgb > 0.05) {
      let z = M.rgb * f * 0.07;
      e.globalAlpha = M.a * 0.8, e.fillStyle = "#ff2a6d", e.fillText(k.s, k.x - z, k.y), e.fillStyle = "#00e5ff", e.fillText(k.s, k.x + z, k.y), e.globalAlpha = M.a;
    }
    p && (e.lineJoin = "round", e.lineWidth = p * 2, e.strokeStyle = i.boxColor || "#000", e.strokeText(k.s, k.x, k.y)), e.fillStyle = a0(e, i, f, k.s, k.x + k.w / 2, k.y), e.fillText(k.s, k.x, k.y), e.restore(), C = k.x + k.w, T = k.y;
  }), r === "type" && C != null && s < vi(r, x) + 900 && Math.floor(s / 420) % 2 === 0 && (e.fillStyle = i.color || "#fff", e.fillRect(C + f * 0.06, T - f * 0.42, Math.max(2, f * 0.07), f * 0.84));
}
function pm(e) {
  let t = e.text.grad || {};
  return `<div class="lbl">Gradient</div><div class="grad-row"><label class="toggle"><input type="checkbox" id="tgOn" ${t.on ? "checked" : ""}><i></i></label><span class="grow"></span><input type="color" id="tg1" value="${t.c1 || "#ffffff"}"><input type="color" id="tg2" value="${t.c2 || "#f5b94a"}"><select id="tgDir"><option value="v" ${t.dir !== "h" ? "selected" : ""}>\u2193</option><option value="h" ${t.dir === "h" ? "selected" : ""}>\u2192</option></select></div>
    <div class="grad-pre">${gr.map(([o, a]) => `<button data-tg="${o},${a}" style="background:linear-gradient(180deg,${o},${a})"></button>`).join("")}</div>`;
}
function hm(e, t) {
  let o = t.text, a = () => o.grad || (o.grad = { on: false, c1: "#ffffff", c2: "#f5b94a", dir: "v" }), s = e.querySelector("#tgOn");
  if (s) {
    s.onchange = () => {
      S(), a().on = s.checked, n.dirty = true, L();
    };
    for (let [i, r] of [["#tg1", "c1"], ["#tg2", "c2"], ["#tgDir", "dir"]]) {
      let l = e.querySelector(i);
      l.oninput = l.onchange = () => {
        l._p || (S(), l._p = true, setTimeout(() => {
          l._p = false;
        }, 600)), a()[r] = l.value, a().on = true, s.checked = true, n.dirty = true, L();
      };
    }
    e.querySelectorAll("[data-tg]").forEach((i) => i.onclick = () => {
      S();
      let [r, l] = i.dataset.tg.split(",");
      Object.assign(a(), { c1: r, c2: l, on: true }), n.dirty = true, L(), ie();
    });
  }
}
function mm(e) {
  let t = e.text.anim || "none";
  return `<div class="lbl">Animate the words</div><div class="ta-grid">${sl.map(([o, a]) => `<button data-ta="${o}" class="${t === o ? "on" : ""}">${a}</button>`).join("")}</div>
    ${t !== "none" ? `<div class="field"><label>Speed <b>${(e.text.animSpeed || 1).toFixed(2)}\xD7</b></label><input type="range" id="taSpeed" min="0.3" max="3" step="0.05" value="${e.text.animSpeed || 1}"></div>` : ""}`;
}
function gm(e, t) {
  let o = e.querySelector("#taSpeed");
  o && (o.oninput = () => {
    o._p || (S(), o._p = true), t.text.animSpeed = +o.value, o.previousElementSibling.querySelector("b").textContent = t.text.animSpeed.toFixed(2) + "\xD7", n.dirty = true;
  }, o.onchange = () => {
    o._p = false, L(), Re(ye(t)), n.media && n.media.paused && $t();
  }), e.querySelectorAll("[data-ta]").forEach((a) => a.onclick = () => {
    S();
    let s = a.dataset.ta;
    if (t.text.anim = s, s !== "none") {
      t.in = "none";
      let i = vi(s, (t.text.str || "").replace(/\s/g, "").length || 1);
      t.dur < i + 900 && (t.dur = Math.round(i + 900));
    } else t.in = "pop";
    n.dirty = true, g.dirty = true, L(), ie(), n.media && (Re(ye(t)), n.media.paused && $t());
  });
}
function Fs(e = "circle") {
  if (Oe("text")) return;
  if (!n.media) return P("Open a video first.");
  S();
  let t = Math.min(pe(n.segs, le()), Math.max(0, xe() - 2500)), o = zt(), a = (hn.find((i) => i[0] === e) || [, "Mark"])[1], s = _t(o, "text", a, 0, Xe(n.segs, t), 2500);
  Object.assign(s, { kind: "text", fit: "free", kb: false, in: "none", out: "none", ms: 220, pip: { x: 0.5, y: 0.4, w: 0.3 } }), s.text = { str: "", font: "Inter", size: 100, color: "#FFFFFF", look: "plain", upper: false, align: "center" }, s.icon = { kind: "mark", shape: e, color: null, th: 1, ar: null, seed: Math.round(Math.random() * 1e3) }, Lo(s), n.broll.push(s), Ve(o), g.dirty = true, n.dirty = true, L();
}
function n0() {
  return `<div class="mark-grid">${hn.map(([e, t]) => `<button data-mk="${e}" title="${t}"><svg viewBox="0 0 24 24">${rl[e]}</svg><span>${t}</span></button>`).join("")}</div>`;
}
function ym(e) {
  let t = e.icon, o = t.ar || (t.shape === "underline" || t.shape === "strike" ? 5 : t.shape === "burst" ? 1.6 : 1.7);
  return `<div class="lbl">Mark <span class="muted" style="font-weight:400">\xB7 tap one to swap</span></div><div class="mark-grid">${hn.map(([a, s]) => `<button data-mks="${a}" class="${t.shape === a ? "on" : ""}"><svg viewBox="0 0 24 24">${rl[a]}</svg><span>${s}</span></button>`).join("")}</div>
    <div class="lbl">Colour</div><div class="icon-sw">${["#ff3b30", "#ffe14d", "#ffffff", "#22c55e", "#3b82f6", "#e8540f", "#a855f7", "#111827"].map((a) => `<button data-ic="${a}" class="${(t.color || (t.shape === "highlight" ? "#ffe14d" : "#ff3b30")) === a ? "on" : ""}" style="background:${a}"></button>`).join("")}</div>
    <div class="field"><label>Size <b>${e.text.size}</b></label><input type="range" id="mkSize" min="30" max="400" step="1" value="${e.text.size}"></div>
    <div class="field"><label>Wide or tall <b>${o.toFixed(1)}</b></label><input type="range" id="mkAr" min="0.5" max="8" step="0.05" value="${o}"></div>
    <div class="field"><label>Thickness <b>${Math.round((t.th || 1) * 100)}%</b></label><input type="range" id="mkTh" min="0.4" max="3" step="0.05" value="${t.th || 1}"></div>
    <div class="field"><label>Speed <b>${(t.speed || 1).toFixed(2)}\xD7</b></label><input type="range" id="icSpeed" min="0.4" max="3" step="0.05" value="${t.speed || 1}"></div>
    <div class="field"><label>Tilt <b>${Math.round(e.rot || 0)}\xB0</b></label><input type="range" id="mkRot" min="-60" max="60" step="1" value="${e.rot || 0}"></div>
    <button class="wide sm" data-mk2="redraw">Draw it a bit differently</button>
    <div class="grid2" style="margin-top:10px"><button data-s="here">Move to playhead</button><button data-s="dup">Duplicate</button></div>`;
}
function bm(e, t) {
  let o = t.icon, a = () => {
    n.dirty = true, g.dirty = true, L(), ie();
  };
  e.querySelectorAll("[data-mks]").forEach((i) => i.onclick = () => {
    S(), o.shape = i.dataset.mks, o.ar = null, t.name = (hn.find((r) => r[0] === o.shape) || [, "Mark"])[1], a();
  }), e.querySelectorAll("[data-ic]").forEach((i) => i.onclick = () => {
    S(), o.color = i.dataset.ic, a();
  }), e.querySelector('[data-mk2="redraw"]').onclick = () => {
    S(), o.seed = Math.round(Math.random() * 1e3), a();
  };
  let s = (i, r, l) => {
    let c = e.querySelector(i);
    c.oninput = () => {
      c._p || (S(), c._p = true), r(+c.value), c.previousElementSibling.querySelector("b").textContent = l(+c.value), n.dirty = true;
    }, c.onchange = () => {
      c._p = false, L();
    };
  };
  s("#mkSize", (i) => {
    t.text.size = i;
  }, (i) => i), s("#mkAr", (i) => {
    o.ar = i;
  }, (i) => i.toFixed(1)), s("#mkTh", (i) => {
    o.th = i;
  }, (i) => Math.round(i * 100) + "%"), s("#mkRot", (i) => {
    t.rot = i;
  }, (i) => i + "\xB0");
}
n.brSel = /* @__PURE__ */ new Set();
var Uf = /* @__PURE__ */ new WeakMap(), To = (e, t) => e === "acc" ? t.accent || "#e8540f" : e, gc = (e, t) => e === "F" ? t.font || Ge.font || n.style.font || "Montserrat" : e;
function s0(e, t, o, a, s) {
  let i = e.group, r = Math.min(t, o) / 1080, l = (e.text.size || 100) / 100, c = r * l, d = [];
  for (let w of i.children) {
    let x = Uf.get(w);
    x || (x = document.createElement("canvas"), Uf.set(w, x));
    let C = s - (w.at || 0), T = Math.max(0, C), k;
    w.k === "text" ? k = wr({ text: { ...w.text, color: To(w.text.color, i), boxColor: To(w.text.boxColor, i), font: gc(w.text.font, i) }, dur: e.dur }, t * l, o * l, x, T) : w.k === "icon" ? k = xi(x, { ...w.icon, color: w.icon.color ? To(w.icon.color, i) : null }, (w.size || 90) * c * (w.icon.kind === "mark", 1), T, 0) : k = qd(x, { ...w.shape, color: w.shape.color ? To(w.shape.color, i) : null }, c, T);
    let $ = w.anchor === "left" ? k.ox || 0 : w.anchor === "right" ? k.w - (k.ox || 0) : k.w / 2, M = w.k === "text" && !(w.text.anim && w.text.anim !== "none") ? Math.min(1, T / 260) : 1;
    d.push({ cv: x, x: w.x * c - $, y: w.y * c - k.h / 2, w: k.w, h: k.h, a: C < 0 ? 0 : M });
  }
  if (!d.length) return a.width = a.height = 2, { w: 2, h: 2 };
  let f = Math.min(...d.map((w) => w.x)), u = Math.min(...d.map((w) => w.y)), h = Math.max(...d.map((w) => w.x + w.w)), p = Math.max(...d.map((w) => w.y + w.h)), m = Math.max(2, Math.ceil(h - f)), y = Math.max(2, Math.ceil(p - u));
  a.width !== m && (a.width = m), a.height !== y && (a.height = y);
  let v = a.getContext("2d");
  v.clearRect(0, 0, m, y);
  for (let w of d) w.a > 0.01 && (v.globalAlpha = w.a, v.drawImage(w.cv, w.x - f, w.y - u));
  return v.globalAlpha = 1, { w: m, h: y };
}
function i0(e) {
  let t = fn.find((r) => r.id === e);
  if (!t || Oe("text")) return;
  if (!n.media) return P("Open a video first.");
  S();
  let o = t.dur || 4e3, a = Math.min(pe(n.segs, le()), Math.max(0, xe() - o)), s = zt(), i = _t(s, "text", t.name, 0, Xe(n.segs, a), o);
  Object.assign(i, { kind: "text", fit: "free", kb: false, in: "none", out: "fade", ms: 260, pip: { x: 0.5, y: t.y ?? 0.5, w: 0.5 } }), i.text = { str: "", font: "Inter", size: 100, color: "#FFFFFF", look: "plain", upper: false, align: "center" }, i.group = { tpl: t.id, accent: Ge.acc || "#e8540f", font: Ge.font || n.style.font || "Montserrat", children: t.kids() }, wt(i.group.font).then(() => {
    n.dirty = true;
  }), Lo(i), n.broll.push(i), Ve(s), g.dirty = true, n.dirty = true, L();
}
function yc() {
  let e = n.broll.filter((h) => n.brSel.has(h.id) && h.kind === "text");
  if (e.length < 2) return P("Pick two or more texts, icons, marks or templates first: drag a box around them on the timeline, or Shift-click them.");
  if (e.some((h) => st(Ft(h)))) return Oe(Ft(e.find((h) => st(Ft(h)))));
  S();
  let t = J.width || 1080, o = J.height || 1920, a = Math.min(t, o) / 1080, s = e.reduce((h, p) => h + p.pip.x, 0) / e.length, i = e.reduce((h, p) => h + p.pip.y, 0) / e.length, r = Math.min(...e.map(ye)), l = Math.max(...e.map((h) => ye(h) + h.dur)), c = e.flatMap((h) => {
    let p = { x: (h.pip.x - s) * t / a, y: (h.pip.y - i) * o / a, at: ye(h) - r, anchor: "center", from: JSON.parse(JSON.stringify(h)) };
    if (h.group) {
      let m = (h.text.size || 100) / 100;
      return h.group.children.map((y) => {
        let v = JSON.parse(JSON.stringify(y));
        return v.x = p.x + y.x * m, v.y = p.y + y.y * m, v.at = p.at + (y.at || 0), v.k === "text" && (v.text.size = Math.round(v.text.size * m), v.text.color = To(v.text.color, h.group), v.text.boxColor = To(v.text.boxColor, h.group), v.text.font = gc(v.text.font, h.group)), v.k === "icon" && (v.size = (v.size || 90) * m, v.icon.color && (v.icon.color = To(v.icon.color, h.group))), v.k === "shape" && (v.shape.w *= m, v.shape.h *= m, v.shape.color && (v.shape.color = To(v.shape.color, h.group))), v.from && (v.from.text = { ...v.from.text }), v;
      });
    }
    return h.icon ? { ...p, k: "icon", size: h.text.size * 1.6, icon: { ...h.icon } } : { ...p, k: "text", role: (h.text.str || "Text").slice(0, 16), text: { ...h.text } };
  }).filter(Boolean), d = n.broll.filter((h) => n.brSel.has(h.id) && h.kind !== "text").length, f = zt(), u = _t(f, "text", "Group", 0, Xe(n.segs, r), Math.round(l - r));
  Object.assign(u, { kind: "text", fit: "free", kb: false, in: "none", out: "none", ms: 260, pip: { x: s, y: i, w: 0.5 }, layer: Math.max(...e.map(Le)) }), u.text = { str: "", font: "Inter", size: 100, color: "#FFFFFF", look: "plain", upper: false, align: "center" }, u.group = { accent: Ge.acc || "#e8540f", font: n.style.font || "Montserrat", children: c }, n.broll = n.broll.filter((h) => !(n.brSel.has(h.id) && h.kind === "text")), n.broll.push(u), n.brSel.clear(), Ve(f), g.dirty = true, n.dirty = true, L(), P(`Grouped ${c.length} layers. Use the Animation tab to animate them together.` + (d ? ` ${d} picture or clip layer${d > 1 ? "s were" : " was"} left out.` : ""), 3200);
}
function bc(e) {
  if (!e || !e.group) return;
  S();
  let t = J.width || 1080, o = J.height || 1920, a = Math.min(t, o) / 1080, s = (e.text.size || 100) / 100, i = ye(e), r = e.group, l = [];
  for (let c of r.children) {
    let d = zt(), f = G(e.pip.x + c.x * a * s / t, 0.02, 0.98), u = G(e.pip.y + c.y * a * s / o, 0.02, 0.98), h = Xe(n.segs, i + (c.at || 0)), p = Math.max(300, e.dur - (c.at || 0)), m;
    if (c.from) m = { ...c.from, id: d, t: h, dur: p, pip: { ...c.from.pip, x: f, y: u } };
    else if (m = _t(d, "text", c.role || "Layer", 0, h, p), Object.assign(m, { kind: "text", fit: "free", kb: false, in: "none", out: e.out || "fade", ms: 240, pip: { x: f, y: u, w: 0.3 } }), c.k === "text") m.text = { ...c.text, color: To(c.text.color, r), boxColor: To(c.text.boxColor, r), font: gc(c.text.font, r), size: Math.round(c.text.size * s) };
    else if (c.k === "icon") m.text = { str: "", font: "Inter", size: Math.round((c.size || 90) * s / 1.6), color: "#FFFFFF", look: "plain", align: "center" }, m.icon = { ...c.icon, color: c.icon.color ? To(c.icon.color, r) : null };
    else continue;
    c.k === "text" && c.from && s !== 1 && (m.text = { ...m.text, size: Math.round(m.text.size * s) }), m.layer = Le(e), n.broll.push(m), l.push(d);
  }
  n.broll = n.broll.filter((c) => c !== e), n.brSel = new Set(l), n.selBr = l[0] || null, g.dirty = true, n.dirty = true, L(), ie();
}
function vm(e) {
  let t = e.group;
  return `<div class="lbl">Words</div>${t.children.map((a, s) => [a, s]).filter(([a]) => a.k === "text" && a.role !== "n").map(([a, s]) => `<label class="gfield"><span>${ze(a.role || "Text")}</span><input type="text" data-gt="${s}" value="${ze(a.text.str)}" spellcheck="true"></label>`).join("")}
    <div class="lbl">Accent colour</div><div class="icon-sw">${["#e8540f", "#f2b705", "#22c55e", "#3b82f6", "#a855f7", "#ef4444", "#ffffff", "#111827"].map((a) => `<button data-gacc="${a}" class="${t.accent === a ? "on" : ""}" style="background:${a}"></button>`).join("")}<input type="color" id="gAccC" value="${/^#[0-9a-f]{6}$/i.test(t.accent) ? t.accent : "#e8540f"}" title="Any colour"></div>
    <div class="lbl">Font</div><select id="gFont">${St.map(([a]) => `<option ${a === t.font ? "selected" : ""}>${a}</option>`).join("")}</select>
    <div class="field"><label>Size <b>${e.text.size}%</b></label><input type="range" id="gSize" min="30" max="250" step="1" value="${e.text.size}"></div>
    <div class="grid2" style="margin-top:10px"><button data-gs="replay">Play it again</button><button data-gs="ungroup">Ungroup</button></div>
    <div class="grid2" style="margin-top:6px"><button data-s="here">Move to playhead</button><button data-s="dup">Duplicate</button></div>`;
}
function wm(e, t) {
  let o = t.group;
  e.querySelectorAll("[data-gt]").forEach((r) => {
    let l = false;
    r.onkeydown = (c) => c.stopPropagation(), r.oninput = () => {
      l || (S(), l = true), o.children[+r.dataset.gt].text.str = r.value, n.dirty = true, g.dirty = true;
    }, r.onchange = () => {
      l = false, L();
    };
  }), e.querySelectorAll("[data-gacc]").forEach((r) => r.onclick = () => {
    S(), o.accent = r.dataset.gacc, n.dirty = true, L(), ie();
  });
  let a = e.querySelector("#gAccC");
  a.oninput = () => {
    o.accent = a.value, n.dirty = true;
  }, a.onchange = () => {
    S(), L(), ie();
  };
  let s = e.querySelector("#gFont");
  ra(s), s.onchange = () => {
    S(), o.font = s.value, wt(s.value).then(() => {
      n.dirty = true;
    }), n.dirty = true, L();
  };
  let i = e.querySelector("#gSize");
  i.oninput = () => {
    i._p || (S(), i._p = true), t.text.size = +i.value, i.previousElementSibling.querySelector("b").textContent = i.value + "%", n.dirty = true;
  }, i.onchange = () => {
    i._p = false, L();
  }, e.querySelector('[data-gs="replay"]').onclick = () => {
    Re(ye(t)), n.media && n.media.paused && $t();
  }, e.querySelector('[data-gs="ungroup"]').onclick = () => bc(t);
}
var kl = {};
function xm(e) {
  if (kl[e.id]) return kl[e.id];
  let t = { group: { accent: Ge.acc || "#e8540f", font: Ge.font || n.style.font || "Montserrat", children: e.kids() }, text: { size: 100 }, dur: e.dur || 4e3 }, o = document.createElement("canvas"), a = s0(t, 1080, 1920, o, 3200), s = document.createElement("canvas");
  s.width = 240, s.height = 136;
  let i = s.getContext("2d"), r = i.createLinearGradient(0, 0, 240, 136);
  r.addColorStop(0, "#2a2f38"), r.addColorStop(1, "#121418"), i.fillStyle = r, i.fillRect(0, 0, 240, 136);
  let l = Math.min(220 / a.w, 116 / a.h);
  return i.drawImage(o, (240 - a.w * l) / 2, (136 - a.h * l) / 2, a.w * l, a.h * l), kl[e.id] = s.toDataURL();
}
function r0() {
  return `<div class="tpl-grid">${fn.map((e) => `<button data-tpl="${e.id}" title="${e.cat}"><img alt="" data-tplimg="${e.id}"><span>${e.name}</span></button>`).join("")}</div>`;
}
function l0(e) {
  e.querySelectorAll("[data-tpl]").forEach((o) => o.onclick = () => i0(o.dataset.tpl));
  let t = [...e.querySelectorAll("[data-tplimg]")];
  document.fonts.ready.then(() => {
    let o = 0, a = () => {
      for (let s = 0; s < 4 && o < t.length; s++, o++) {
        let i = fn.find((r) => r.id === t[o].dataset.tplimg);
        t[o].src = xm(i);
      }
      o < t.length && requestAnimationFrame(a);
    };
    a();
  });
}
function On() {
  if (n.isAudio) return P("Zoom needs a video.");
  if (!n.media) return P("Open a video first.");
  S(), n.media && n.media.pause();
  let e = Math.min(pe(n.segs, le()), Math.max(0, xe() - 2500)), t = zt(), o = _t(t, "zoom", "Zoom", 0, Xe(n.segs, e), 2500);
  Object.assign(o, { kind: "zoom", in: "none", out: "none", layer: Math.max(1, ...n.broll.map(Le)) + 1, zoom: { x: 0.5, y: 0.4, z: 1.6, ease: 900, hold: false, feel: "smooth", mode: "in", drift: true } }), Lo(o), n.broll.push(o), Ve(t), g.dirty = true, n.dirty = true, L(), P("Drag the box onto the spot. Pull a corner or scroll to zoom more.", 3200);
}
function kr(e) {
  let t = J.width, o = J.height, a = e.zoom, s = t / (a.z || 1.6), i = o / (a.z || 1.6);
  return { x: (a.x ?? 0.5) * t - s / 2, y: (a.y ?? 0.5) * o - i / 2, w: s, h: i };
}
function km(e) {
  let t = tt.width, o = tt.height, a = kr(e), s = t / J.width, i = a.x * s, r = a.y * s, l = a.w * s, c = a.h * s, d = window.devicePixelRatio || 1;
  Fe.save(), Fe.fillStyle = "rgba(0,0,0,.5)", Fe.beginPath(), Fe.rect(0, 0, t, o), Fe.rect(i, r, l, c), Fe.fill("evenodd"), Fe.strokeStyle = "#5eead4", Fe.lineWidth = 2 * d, Fe.strokeRect(i, r, l, c), Fe.lineWidth = 4 * d, Fe.lineCap = "round";
  let f = Math.min(16 * d, l / 4);
  for (let [u, h, p, m] of [[i, r, 1, 1], [i + l, r, -1, 1], [i, r + c, 1, -1], [i + l, r + c, -1, -1]]) Fe.beginPath(), Fe.moveTo(u, h + m * f), Fe.lineTo(u, h), Fe.lineTo(u + p * f, h), Fe.stroke();
  Fe.font = `600 ${12 * d}px Figtree, sans-serif`, Fe.fillStyle = "#5eead4", Fe.fillText(`Zoom ${Math.round((e.zoom.z || 1.6) * 100)}%`, i + 8 * d, r + 18 * d), Fe.restore();
}
function Mm(e) {
  let t = e.zoom, o = t.mode || "inout", a = t.style === "snappy" ? "snappy" : t.feel || "smooth";
  return `<p class="note">Drag the box on the video onto the spot. Pull a corner or scroll on it to zoom more or less.</p>
    <div class="lbl">Move</div><div class="seg zm-mode" id="zmMode">
      <button data-v="in" class="${o === "in" ? "on" : ""}" title="Zooms in and stays there till the end of the clip">Zoom in</button>
      <button data-v="inout" class="${o === "inout" ? "on" : ""}" title="Zooms in, then back out before the end">In and out</button>
      <button data-v="out" class="${o === "out" ? "on" : ""}" title="Starts zoomed in, then eases back out">Zoom out</button></div>
    <div class="field"><label>Zoom <b>${Math.round(t.z * 100)}%</b></label><input type="range" id="zmZ" min="1.05" max="4" step="0.01" value="${t.z}"></div>
    <div class="field"><label>How long the move takes <b>${((t.ease ?? 700) / 1e3).toFixed(2)}s</b></label><input type="range" id="zmE" min="0" max="3000" step="10" value="${t.ease ?? 700}"></div>
    <div class="lbl">Feel</div><div class="ease-grid" id="zmFeel">${Wa.filter(([s]) => s !== "hold").map(([s, i, r]) => `<button data-v="${s}" class="${a === s ? "on" : ""}" title="${r}">${fd(s)}<span>${i}</span></button>`).join("")}</div>
    <div class="ctl"><span>Keep drifting in slowly</span><label class="toggle"><input type="checkbox" id="zmDrift" ${t.drift !== false ? "checked" : ""}><i></i></label></div>
    <div class="ctl"><span>Cut straight in (no move)</span><label class="toggle"><input type="checkbox" id="zmHold" ${t.hold ? "checked" : ""}><i></i></label></div>
    ${o === "in" ? '<button class="sm" data-zm="addout" style="width:100%;margin-top:8px">+ Zoom back out after this</button>' : ""}
    <div class="grid2" style="margin-top:10px"><button data-zm="play">Play it</button><button data-s="dup">Duplicate</button></div>
    <div class="grid2" style="margin-top:6px"><button data-s="here">Move to playhead</button><button data-zm="del" style="color:var(--red)">Delete</button></div>`;
}
function Sm(e, t) {
  let o = t.zoom, a = (i, r, l) => {
    let c = e.querySelector(i);
    c.oninput = () => {
      c._p || (S(), c._p = true), r(+c.value), c.previousElementSibling.querySelector("b").textContent = l(+c.value), n.dirty = true;
    }, c.onchange = () => {
      c._p = false, L();
    };
  };
  a("#zmZ", (i) => {
    o.z = i;
  }, (i) => Math.round(i * 100) + "%"), a("#zmE", (i) => {
    o.ease = i;
  }, (i) => (i / 1e3).toFixed(2) + "s"), e.querySelector("#zmHold").onchange = (i) => {
    S(), o.hold = i.target.checked, n.dirty = true, L();
  }, e.querySelector("#zmDrift").onchange = (i) => {
    S(), o.drift = i.target.checked, n.dirty = true, L();
  }, e.querySelectorAll("#zmMode button").forEach((i) => i.onclick = () => {
    S(), o.mode = i.dataset.v, t.sfx && t.sfx.auto !== false && /move-zoom/.test(t.sfx.id) && (t.sfx.id = o.mode === "out" ? "move-zoom-out" : "move-zoom-in"), n.dirty = true, g.dirty = true, L(), ie();
  }), e.querySelectorAll("#zmFeel button").forEach((i) => i.onclick = () => {
    S(), o.feel = i.dataset.v, delete o.style, n.dirty = true, L(), ie();
  });
  let s = e.querySelector('[data-zm="addout"]');
  s && (s.onclick = () => Rn(t)), e.querySelector('[data-zm="play"]').onclick = () => {
    let i = ye(t);
    n.selBr = null, ie(), Re(Math.max(0, i - 600)), n.media.paused && $t();
  }, e.querySelector('[data-zm="del"]').onclick = () => qn(t.id);
}
function Rn(e) {
  if (!n.media) return P("Open a video first.");
  let t = pe(n.segs, le());
  e || (e = n.broll.filter((r) => r.kind === "zoom" && (r.zoom.mode || "inout") !== "out" && ye(r) <= t + 50).sort((r, l) => ye(l) + l.dur - (ye(r) + r.dur))[0]), S(), n.media.pause();
  let o = e ? ye(e) + e.dur : t, a = Math.min(o, Math.max(0, xe() - 1200)), s = zt(), i = _t(s, "zoom", "Zoom out", 0, Xe(n.segs, a), 1200);
  Object.assign(i, { kind: "zoom", in: "none", out: "none", layer: e ? Le(e) : Math.max(1, ...n.broll.map(Le)) + 1, zoom: { x: e ? e.zoom.x : 0.5, y: e ? e.zoom.y : 0.4, z: e ? e.zoom.z * (e.zoom.drift === false ? 1 : 1.03) : 1.6, ease: 900, hold: false, feel: e && e.zoom.feel || "smooth", mode: "out", drift: false } }), (n.sfx.auto || e && e.sfx) && (i.sfx = { id: "move-zoom-out", db: -4, auto: true }), n.broll.push(i), Ve(s), g.dirty = true, n.dirty = true, L(), P(e ? "Zoom out added right after your zoom in." : "Zoom out added. Drag the box to where it starts.", 2600);
}
function la() {
  if (Oe("text")) return;
  if (!n.media) return P("Open a video first.");
  S();
  let e = Math.min(pe(n.segs, le()), Math.max(0, xe() - 3e3)), t = zt(), o = _t(t, "text", "Text", 0, Xe(n.segs, e), 3e3);
  o.kind = "text", o.fit = "free", o.kb = false, o.in = "pop", o.out = "fade", o.ms = 220, o.pip = { x: 0.5, y: 0.3, w: 0.5 }, o.text = { str: "Your text", font: n.style.font || "Montserrat", size: 84, color: "#FFFFFF", look: "outline", boxColor: "#000000", upper: false, align: "center" }, Lo(o), n.broll.push(o), Ve(t), g.dirty = true, n.dirty = true, L(), setTimeout(() => {
    let a = document.querySelector("#txStr");
    a && (a.focus(), a.select());
  }, 80);
}
function Cm(e) {
  let t = e.text;
  return `<textarea id="txStr" rows="2" spellcheck="true">${ze(t.str)}</textarea>
    <div class="lbl">Font</div><select id="txFont">${St.map(([o]) => `<option ${o === t.font ? "selected" : ""}>${o}</option>`).join("")}</select>
    <div class="field"><label>Size <b>${t.size}</b></label><input type="range" data-tx="size" min="24" max="260" step="1" value="${t.size}"></div>
    <div class="ctl spin2">${Wi("charSp", "Character")}${Wi("lineSp", "Line")}</div>
    <div class="field"><label>Rotate <b>${e.rot || 0}\xB0</b></label><input type="range" data-txr min="-45" max="45" step="1" value="${e.rot || 0}"></div>
    <div class="lbl">Look</div><div class="seg" data-txg="look">${am.map(([o, a]) => `<button data-v="${o}" class="${t.look === o ? "on" : ""}">${a}</button>`).join("")}</div>
    <div class="grid2" style="margin-top:8px"><div class="field"><label>Text colour</label><input type="color" data-txc="color" value="${t.color}"></div><div class="field"><label>${t.look === "box" ? "Box" : "Outline"} colour</label><input type="color" data-txc="boxColor" value="${t.boxColor}"></div></div>
    <div class="lbl">Line up</div><div class="seg" data-txg="align">${[["left", "Left"], ["center", "Centre"], ["right", "Right"]].map(([o, a]) => `<button data-v="${o}" class="${(t.align || "center") === o ? "on" : ""}">${a}</button>`).join("")}</div>
    ${op(false)}
    <div class="ctl"><span>CAPITALS</span><label class="toggle"><input type="checkbox" data-txb="upper" ${t.upper ? "checked" : ""}><i></i></label></div>
    ${Pg(e)}
    <p class="note">Drag it on the video to move it. Drag a corner to resize.</p>`;
}
function Tm(e, t) {
  {
    let c = e.querySelector("#txStyleHost");
    c && c.appendChild(Mc((d) => {
      S(), kc(o, d), a(), L(), ie();
    }, t.text));
  }
  let o = t.text, a = () => {
    t.name = (o.str || "Text").split(`
`)[0].slice(0, 40), n.dirty = true, g.dirty = true;
  }, s = false, i = () => {
    s || (S(), s = true);
  }, r = e.querySelector("#txStr");
  r.onkeydown = (c) => c.stopPropagation(), r.oninput = () => {
    i(), o.str = r.value, a();
  }, r.onchange = () => {
    s = false, L();
  };
  let l = e.querySelector("#txFont");
  ra(l), l.onchange = () => {
    S(), o.font = l.value, wt(o.font).then(() => {
      n.dirty = true;
    }), a(), L();
  }, e.querySelectorAll("[data-tx]").forEach((c) => {
    c.oninput = () => {
      i(), o[c.dataset.tx] = +c.value, c.previousElementSibling.querySelector("b").textContent = c.value, a();
    }, c.onchange = () => {
      s = false, L();
    };
  }), ju(e, (c) => o[c] || 0, (c, d) => {
    o[c] = d, a();
  }), e.querySelectorAll("[data-txr]").forEach((c) => {
    c.oninput = () => {
      i(), t.rot = +c.value, c.previousElementSibling.querySelector("b").textContent = c.value + "\xB0", a();
    }, c.onchange = () => {
      s = false, L();
    };
  }), e.querySelectorAll("[data-txc]").forEach((c) => {
    c.oninput = () => {
      i(), o[c.dataset.txc] = c.value, a();
    }, c.onchange = () => {
      s = false, L();
    };
  }), e.querySelectorAll("[data-txg]").forEach((c) => c.querySelectorAll("button").forEach((d) => d.onclick = () => {
    S(), o[c.dataset.txg] = d.dataset.v, a(), L(), ie();
  })), e.querySelectorAll("[data-txb]").forEach((c) => c.onchange = () => {
    S(), o[c.dataset.txb] = c.checked, a(), L();
  }), zg(e, t);
}
function vc() {
  let e = [];
  if (n.selBr) {
    let o = n.broll.find((a) => a.id === n.selBr);
    o && e.push(o);
  } else g.msel.caps.size || g.msel.segs.size ? (g.msel.caps.forEach((o) => n.caps[o] && e.push(n.caps[o])), g.msel.segs.forEach((o) => n.segs[o] && e.push(n.segs[o]))) : n.selSeg >= 0 && n.segs[n.selSeg] ? e.push(n.segs[n.selSeg]) : n.sel >= 0 && n.caps[n.sel] && e.push(n.caps[n.sel]);
  if (!e.length) return P("Select a clip, caption, text or B-roll first, then press V.");
  if (e.some((o) => n.segs.includes(o) && Oe("vid") || n.caps.includes(o) && Oe("cap") || n.broll.includes(o) && Oe(Ft(o)))) return;
  S();
  let t = !e.every((o) => o.hidden);
  e.forEach((o) => {
    t ? o.hidden = true : delete o.hidden;
  }), n.dirty = true, g.dirty = true, We(), L(), ie(), P(t ? "Hidden. Press V again to show it." : "Showing again.", 1800);
}
function c0(e, t, o, a, s, i) {
  let { w: r, h: l } = yl(e, t, o);
  s.width !== r && (s.width = r), s.height !== l && (s.height = l);
  let c = s.getContext("2d");
  return c.clearRect(0, 0, r, l), ds(c, e, r, l, a, n.style.font, i != null ? d0(e, i) : null), { w: r, h: l };
}
var Il = (e) => String(e || "").toLowerCase().replace(/[^\p{L}\p{N}']/gu, "").replace(/'s$/, ""), Kf = (e, t) => e === t || e.length >= 4 && t.length >= 4 && (e.startsWith(t) || t.startsWith(e)), Vf = /* @__PURE__ */ new WeakMap();
function $m() {
  let e = Tc(), t = Vf.get(e);
  if (t) return t;
  let o = [];
  for (let a of n.caps) if (!a.hidden) for (let s of a.words) s.cut || o.push({ t: Il(s.text), o: et(s.start) });
  return o.sort((a, s) => a.o - s.o), t = { words: o, map: /* @__PURE__ */ new Map() }, Vf.set(e, t), t;
}
function d0(e, t) {
  let o = e.card;
  if (!o) return null;
  let a = o.tpl, s = a === "chapter" || a === "kinetic", i = ["list", "steps", "metric", "group", "bullets", "tags", "bars", "timeline", "chat"].includes(a);
  if (!s && !i) return null;
  let r = $m(), l = e.id + "|" + t + "|" + e.dur + "|" + JSON.stringify(o);
  if (r.map.has(l)) return r.map.get(l);
  let c = t - 1200, d = t + e.dur, f = r.words.filter((h) => h.o >= c && h.o <= d), u = null;
  if (s) {
    let h = ta(o.a || "").map((v) => Il(v.w)), p = 0, m = 200, y = 0;
    u = [];
    for (let v of h) {
      let w = -1;
      for (let x = p; x < f.length && x < p + 8; x++) if (v && Kf(f[x].t, v)) {
        w = x;
        break;
      }
      w >= 0 ? (m = Math.max(m, f[w].o - t - 60), p = w + 1, y++) : m += 140, u.push(m);
    }
    y < Math.max(1, h.length / 3) && (u = null);
  } else {
    let h = (o.items || []).filter((v) => String(v || "").trim()).map(String);
    o.b && (a === "group" || a === "metric") && h.push(o.b);
    let p = 0, m = 120, y = 0;
    u = [];
    for (let v of h) {
      let w = Va(v).split(/[\s:,/-]+/).map(Il).filter((C) => C.length >= 3 && !e0.has(C)), x = -1;
      for (let C = p; C < f.length && x < 0; C++) w.some((T) => Kf(f[C].t, T)) && (x = C);
      x >= 0 ? (m = Math.max(m + 150, f[x].o - t - 160), p = x + 1, y++) : m = m + 450, u.push(m);
    }
    y || (u = null);
  }
  return u && (u = u.map((h) => Math.min(h, e.dur - 450))), r.map.set(l, u), u;
}
function Xf(e) {
  return n.broll.some((t) => t.kind === "card" && (t.fit || "fill") === "fill" && t.hideCaps !== false && e >= ye(t) + 120 && e < ye(t) + t.dur - 120);
}
var Ue = null;
async function wc(e, t) {
  if (Oe("vid")) return;
  let o = n.clips[e];
  if (!o || n.isAudio) return;
  let a = t ? t.f : null, s = t ? t.h : null;
  if (!a) try {
    if (window.showOpenFilePicker) {
      let [v] = await window.showOpenFilePicker({ types: [{ description: "Video", accept: { "video/*": [".mp4", ".mov", ".m4v", ".webm", ".mkv"] } }] });
      s = v, a = await v.getFile();
    } else a = await new Promise((v) => {
      let w = document.createElement("input");
      w.type = "file", w.accept = "video/*", w.onchange = () => v(w.files[0] || null), w.click();
    });
  } catch {
    return;
  }
  if (!a) return;
  n.media && n.media.pause();
  let i = document.createElement("video");
  i.muted = true, i.preload = "auto", i.src = URL.createObjectURL(a);
  try {
    await go(i, "loadedmetadata");
  } catch {
    return alert("That video could not be opened.");
  }
  let r = i.duration * 1e3, l = lt(o), c = 0, d = "start", f = ut(o);
  if (f) {
    yo("Lining up the new version", "Matching the sound of both videos"), bo = performance.now();
    let v = false;
    Fo = () => {
      v = true;
    };
    try {
      let w = o.dur / 2e3, x = Math.max(0, w - 20), C = Math.min(o.dur / 1e3, x + 40), T = lt(o) / 1e3, k = await Ko(f, x + T, C + T, (M) => Pt(M * 0.35)), $ = await Ko(a, 0, Math.min(r / 1e3, 3600), (M) => Pt(0.35 + M * 0.6));
      if (!v) {
        let M = Zn(k, $);
        c = M.confidence, c > 0.15 && (l = lt(o) + M.offset, d = "sound");
      }
    } catch (w) {
      console.warn("replace align", w);
    }
    if (Nt(), v) return;
  }
  l = Math.round(l);
  let u = le(), h = u >= o.base && u < o.base + o.dur ? u - o.base : o.dur / 2, p = document.createElement("video");
  p.muted = true, p.preload = "auto", f && (p.src = URL.createObjectURL(f)), Ue = { k: e, f: a, h: s, nv: i, ov: p, newDur: r, off: l, auto: l, at: h, how: d, conf: c }, b("#rpName").textContent = a.name, b("#rpAuto").textContent = d === "sound" ? `Lined up by sound${Math.abs(l - lt(o)) > 40 ? ` (${((l - lt(o)) / 1e3).toFixed(2)}s shift)` : ""}. Check the two pictures match.` : f ? "Could not match the sound. Line it up by eye with the slider." : "Line it up by eye with the slider.", b("#rpOld").classList.toggle("hidden", !f);
  let m = Math.max(2e3, Math.min(15e3, Math.abs(r - o.dur) + 2e3)), y = b("#rpNudge");
  y.min = l - m, y.max = l + m, y.step = 1e3 / 30, y.value = l, b("#rpDlg").classList.remove("hidden"), Hn();
}
function Fm() {
  let e = n.clips[Ue.k], t = [];
  Ue.off < -40 && t.push(`The new video starts ${(-Ue.off / 1e3).toFixed(1)}s later than the old one, so the first part will be black.`);
  let o = Ue.off + e.dur - Ue.newDur;
  o > 60 && t.push(`The new video is ${(o / 1e3).toFixed(1)}s shorter${n.clips.length === 1 ? ", so the end of your edit will be trimmed." : ". The end of this clip will freeze."}`), b("#rpWarn").textContent = t.join(" "), b("#rpWarn").classList.toggle("hidden", !t.length), b("#rpOffV").textContent = Ue.off - Ue.auto === 0 ? "" : (Ue.off > Ue.auto ? "+" : "") + ((Ue.off - Ue.auto) / 1e3).toFixed(2) + "s";
}
var Jf = null;
function Hn() {
  Fm(), clearTimeout(Jf), Jf = setTimeout(async () => {
    let e = n.clips[Ue.k], t = async (o, a, s) => {
      if (!o.src) return;
      o.currentTime = Math.max(0, a / 1e3);
      try {
        await go(o, "seeked");
      } catch {
        return;
      }
      let i = s.getContext("2d"), r = Math.min(s.width / o.videoWidth, s.height / o.videoHeight), l = o.videoWidth * r, c = o.videoHeight * r;
      i.fillStyle = "#000", i.fillRect(0, 0, s.width, s.height), i.drawImage(o, (s.width - l) / 2, (s.height - c) / 2, l, c);
    };
    await t(Ue.ov, Ue.at + lt(e), b("#rpOldCv")), await t(Ue.nv, Ue.at + Ue.off, b("#rpNewCv"));
  }, 60);
}
b("#rpNudge").oninput = (e) => {
  Ue.off = Math.round(+e.target.value), Hn();
};
b("#rpBack").onclick = () => {
  Ue.off -= Math.round(1e3 / 30), b("#rpNudge").value = Ue.off, Hn();
};
b("#rpFwd").onclick = () => {
  Ue.off += Math.round(1e3 / 30), b("#rpNudge").value = Ue.off, Hn();
};
b("#rpReset").onclick = () => {
  Ue.off = Ue.auto, b("#rpNudge").value = Ue.off, Hn();
};
b("#rpAt").oninput = (e) => {
  Ue.at = n.clips[Ue.k].dur * +e.target.value, Hn();
};
b("#rpCancel").onclick = () => {
  b("#rpDlg").classList.add("hidden"), Ue = null;
};
b("#rpGo").onclick = async () => {
  let e = Ue;
  if (!e) return;
  b("#rpDlg").classList.add("hidden"), Ue = null;
  let t = n.clips[e.k], o = le();
  yo("Replacing clip", "Swapping in the new version"), Pt(0.3);
  try {
    let a = await cr(t.id, e.f, e.h);
    t.name = e.f.name, t.size = e.f.size, t.W = a.W, t.H = a.H, t.off = e.off, e.k === 0 && (n.file = e.f, n.handle = e.h || null, n.W = a.W, n.H = a.H);
    let s = e.newDur - e.off;
    s < t.dur - 60 && n.clips.length === 1 && (t.dur = Math.max(1e3, s), Pn(), n.segs = n.segs.map((i) => ({ ...i, end: Math.min(i.end, n.dur) })).filter((i) => i.end - i.start > 50), Pe({ cuts: true })), n.files[t.id].peaks = void 0, n.strip = null, vu(), tn(), Aa(), mt(), oi(), n.media && n.media.pause(), He.cur = null, He.show(t.id), gt(Math.min(o, n.dur - 1)), n.dirty = true, g.dirty = true, L(), ie(), P("Clip replaced. Your captions, cuts, B-roll and audio stayed in place.", 4e3);
  } catch (a) {
    console.error(a), alert("Could not replace the clip: " + a.message);
  } finally {
    Nt(), e.nv.removeAttribute("src"), e.ov.removeAttribute("src");
  }
};
var sa = { dots: '<circle cx="7" cy="8" r="2.2"/><circle cx="12.5" cy="7.5" r="2.2"/><circle cx="18" cy="8.2" r="2.2"/><circle cx="9.5" cy="14.5" r="2.2" opacity=".35"/><circle cx="15" cy="15" r="2.2" opacity=".35"/>', mergePrev: '<path d="M20 12H8M12 8l-4 4 4 4M4 5v14"/>', mergeNext: '<path d="M4 12h12M12 8l4 4-4 4M20 5v14"/>', splitCap: '<path d="M12 3v18M6 8l-3 4 3 4M18 8l3 4-3 4"/>', delCap: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>', prevCap: '<path d="M15 6l-6 6 6 6"/>', nextCap: '<path d="M9 6l6 6-6 6"/>', capIn: '<path d="M9 4H6v16h3M13 12h7"/>', capOut: '<path d="M15 4h3v16h-3M4 12h7"/>', nudgeL: '<path d="M14 6l-6 6 6 6M19 6v12"/>', nudgeR: '<path d="M10 6l6 6-6 6M5 6v12"/>', newLine: '<path d="M19 5v6a3 3 0 01-3 3H6M9 10l-4 4 4 4"/>', accent: '<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/>', sizeUp: '<path d="M4 18L9 6l5 12M5.8 14h6.4M18 8v8M14 12h8"/>', sizeDown: '<path d="M4 18L9 6l5 12M5.8 14h6.4M14 12h8"/>', caseCycle: '<path d="M3 18l4-11 4 11M4.5 14h5M14 11h4a2 2 0 010 4h-4v-8h3.5a2 2 0 010 4"/>', shadow: '<path d="M6 17h12M8 13h8"/><rect x="5" y="4" width="14" height="6" rx="1.5"/>', posTop: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 7h8"/>', posMid: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 12h8"/>', posLow: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 17h8"/>', sounds: '<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>', zoom: '<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5M8 10.5h5M10.5 8v5"/>', zoomOut: '<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5M8 10.5h5"/>', circle: '<ellipse cx="12" cy="12" rx="9" ry="6" transform="rotate(-8 12 12)"/><path d="M19.5 9.4c1 1.6.4 3-.6 4"/>', underline: '<path d="M6 9h12M4 17c5-2.6 11-2.8 16-1"/>', callout: '<path d="M17.5 5.5v6a2.5 2.5 0 01-2.5 2.5H6.5M10 10.5L6.5 14l3.5 3.5"/>', okIcon: '<circle cx="12" cy="12" r="9"/><path d="M8 12.4l2.8 2.8 5.2-5.8"/>', noIcon: '<circle cx="12" cy="12" r="9"/><path d="M9 9l6 6M15 9l-6 6"/>', react: '<rect x="3" y="3" width="18" height="8" rx="1.5"/><path d="M10 5.5v3l2.5-1.5z"/><circle cx="12" cy="16" r="2.6"/><path d="M7 21.5c.8-1.8 2.7-2.6 5-2.6s4.2.8 5 2.6"/>', define: '<path d="M5 4h11a3 3 0 013 3v13H8a3 3 0 01-3-3z"/><path d="M5 17a3 3 0 013-3h11M9 8h6"/>', undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 010 12h-3"/>', redo: '<path d="M15 14l5-5-5-5"/><path d="M20 9H10a6 6 0 000 12h3"/>', addVideo: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10l5-3v10l-5-3M9.5 9v6M6.5 12h6"/>', addAudio: '<path d="M12 4v10M8 10a4 4 0 008 0M12 18v2M17 5v6M14 8h6"/>', blade: '<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4L8.1 15.9M14.5 14.5L20 20M8.1 8.1L12 12"/>', splitVid: '<path d="M12 3v18M6 8l-3 4 3 4M18 8l3 4-3 4"/>', delLeft: '<path d="M14 4v16"/><path d="M4 8l6 8M10 8l-6 8"/>', delRight: '<path d="M10 4v16"/><path d="M14 8l6 8M20 8l-6 8"/>', delSel: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>', compound: '<rect x="3" y="4" width="18" height="7" rx="1.5"/><rect x="3" y="13" width="18" height="7" rx="1.5"/>', selAll: '<rect x="4" y="4" width="16" height="16" rx="2" stroke-dasharray="3 2.5"/><path d="M9 12l2 2 4-4"/>', hide: '<path d="M3 12s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6z"/><circle cx="12" cy="12" r="2.6"/><path d="M4 20L20 4"/>', marker: '<path d="M6 3h12v13l-6 5-6-5z"/>', addText: '<path d="M5 6h14M12 6v13"/>', autoBroll: '<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/>', textCard: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M8 9h8M12 9v7"/>' }, en = { mergePrev: { g: "Captions", tip: "Merge with previous|Alt+M", run: () => {
  Ct(), yt("mergePrev");
} }, mergeNext: { g: "Captions", tip: "Merge with next|Shift+M", run: () => {
  Ct(), yt("merge");
} }, splitCap: { g: "Captions", tip: "Split caption|S \xB7 at the playhead", run: () => {
  Oe("cap") || (Ct(), yt("split"));
} }, newLine: { g: "Captions", tip: "New line|Breaks the caption before the word under the playhead", run: () => Em() }, accent: { g: "Captions", tip: "Accent word|The word under the playhead", run: () => Pm() }, capIn: { g: "Captions", tip: "Start here|[ \xB7 caption starts at the playhead", run: () => {
  Ct(), yt("s=ph");
} }, capOut: { g: "Captions", tip: "End here|] \xB7 caption ends at the playhead", run: () => {
  Ct(), yt("e=ph");
} }, nudgeL: { g: "Captions", tip: "Nudge earlier|Alt+\u2190 \xB7 one frame", run: () => {
  Ct(), Wl(-1e3 / 30);
} }, nudgeR: { g: "Captions", tip: "Nudge later|Alt+\u2192 \xB7 one frame", run: () => {
  Ct(), Wl(1e3 / 30);
} }, prevCap: { g: "Captions", tip: "Previous caption", run: () => {
  Ct(), yt("prev");
} }, nextCap: { g: "Captions", tip: "Next caption", run: () => {
  Ct(), yt("next");
} }, delCap: { g: "Captions", tip: "Delete caption", run: () => {
  Ct(), yt("del");
} }, color: { g: "Style", tip: "Text colour|Selected text, or the caption", kind: "swatch", key: "color" }, accentColor: { g: "Style", tip: "Accent colour|For accent words, or the box of a text", kind: "swatch", key: "accentColor" }, font: { g: "Style", tip: "Font", kind: "font" }, sizeUp: { g: "Style", tip: "Bigger", run: () => Zf(1) }, sizeDown: { g: "Style", tip: "Smaller", run: () => Zf(-1) }, caseCycle: { g: "Style", tip: "Caps|As typed \u2192 UPPER \u2192 lower", run: () => Am() }, shadow: { g: "Style", tip: "Shadow", run: () => Lm() }, posTop: { g: "Style", tip: "Top", run: () => Ml(0.22) }, posMid: { g: "Style", tip: "Middle", run: () => Ml(0.5) }, posLow: { g: "Style", tip: "Bottom", run: () => Ml(0.74) }, sounds: { g: "Add", tip: "Sounds|Add sounds to everything, captions on or off", run: (e) => j0(e && e.currentTarget || b("#myTools") || document.body) }, zoom: { g: "Add", tip: "Zoom in|Push in on a spot you pick and stay there", run: () => On() }, zoomOut: { g: "Add", tip: "Zoom out|Ease back out from your last zoom in", run: () => Rn() }, circle: { g: "Add", tip: "Circle it|A hand-drawn circle that draws itself", run: () => Fs("circle") }, dots: { g: "Add", tip: "Marker dots|Count with hand-drawn dots, then take some away", run: () => rd() }, underline: { g: "Add", tip: "Underline|A hand-drawn underline", run: () => Fs("underline") }, callout: { g: "Add", tip: "Call-out|Words with an arrow, for what someone said off camera", run: () => xr() }, okIcon: { g: "Add", tip: "Green tick|Do this", run: () => Ta("check", "") }, noIcon: { g: "Add", tip: "Red cross|Not this", run: () => Ta("cross", "") }, react: { g: "Add", tip: "React to a video|The clip pauses while you talk", run: () => jc() }, define: { g: "Add", tip: "Define a word|Card with the meaning of the word under the playhead", run: () => Ks() }, addText: { g: "Add", tip: "Add text|T", run: () => la() }, addVideo: { g: "Add", tip: "Add video|Ctrl+I", run: () => b("#addClipBtn").click() }, addAudio: { g: "Add", tip: "Add mic audio", run: () => b("#addAudioBtn").click() }, undo: { g: "Edit", tip: "Undo|Ctrl+Z", run: () => js() }, redo: { g: "Edit", tip: "Redo|Ctrl+Shift+Z", run: () => $n() }, blade: { g: "Edit", tip: "Split tool|B", run: () => b("#bladeBtn").click() }, splitVid: { g: "Edit", tip: "Split video|Ctrl+B", run: () => b("#splitBtn").click() }, delLeft: { g: "Edit", tip: "Delete left|Q", run: () => b("#delLeft").click() }, delRight: { g: "Edit", tip: "Delete right|W", run: () => b("#delRight").click() }, delSel: { g: "Edit", tip: "Delete selected|Delete", run: () => b("#delBtn").click() }, compound: { g: "Edit", tip: "Compound clip|Alt+G", run: () => b("#compBtn").click() }, selAll: { g: "Edit", tip: "Select everything|Ctrl+A", run: () => b("#selAllBtn").click() }, hide: { g: "Edit", tip: "Hide / show|V", run: () => vc() }, marker: { g: "Edit", tip: "Marker|M", run: () => b("#markBtn").click() }, textCard: { g: "Add", tip: "Text card", run: () => hc() }, autoBroll: { g: "Add", tip: "Auto B-roll", run: () => o0() } }, Ol = ["undo", "redo", "sounds", "mergePrev", "mergeNext", "splitCap", "newLine", "color", "font"], nt = (() => {
  try {
    let e = JSON.parse(localStorage.getItem("gc:tools"));
    return Array.isArray(e) ? e.filter((t) => en[t]) : Ol.slice();
  } catch {
    return Ol.slice();
  }
})(), As = () => {
  localStorage.setItem("gc:tools", JSON.stringify(nt)), Ls();
};
if (!localStorage.getItem("gc:tools:snd") && (localStorage.setItem("gc:tools:snd", "1"), !nt.includes("sounds"))) {
  let e = nt.indexOf("redo");
  nt.splice(e >= 0 ? e + 1 : 0, 0, "sounds"), localStorage.setItem("gc:tools", JSON.stringify(nt));
}
if (!localStorage.getItem("gc:tools:ur")) {
  localStorage.setItem("gc:tools:ur", "1");
  for (let e of ["redo", "undo"]) nt.includes(e) || nt.unshift(e);
  localStorage.setItem("gc:tools", JSON.stringify(nt));
}
function Vs() {
  let e = n.selBr && n.broll.find((t) => t.id === n.selBr);
  return e && e.kind === "text" ? { text: e.text, it: e } : Oe("cap") ? null : (n.sel < 0 && !Ea() && Ct(), { st: mo() });
}
function Dn() {
  We(), n.dirty = true, g.dirty = true, L(), ht(), ie(), Ls();
}
function xc(e) {
  let t = n.selBr && n.broll.find((o) => o.id === n.selBr);
  return t && t.kind === "text" ? e === "color" ? t.text.color : t.text.boxColor : Mt()[e] || "#FFFFFF";
}
function Zf(e) {
  let t = Vs();
  t && (S(), t.text ? t.text.size = G(Math.round(t.text.size * (e > 0 ? 1.1 : 1 / 1.1)), 16, 400) : t.st.size = G(Math.round(Mt().size * (e > 0 ? 1.08 : 1 / 1.08)), 20, 220), Dn());
}
function Am() {
  let e = Vs();
  if (e) {
    if (S(), e.text) e.text.upper = !e.text.upper;
    else {
      let t = ["asis", "upper", "lower"], o = Mt().case || "asis";
      e.st.case = t[(t.indexOf(o) + 1) % 3], e.st.accentCase = e.st.case, P(e.st.case === "upper" ? "UPPER CASE" : e.st.case === "lower" ? "lower case" : "As typed", 900);
    }
    Dn();
  }
}
function Lm() {
  let e = Vs();
  e && (S(), e.text ? e.text.look = e.text.look === "shadow" ? "plain" : "shadow" : e.st.shadow = Mt().shadow > 0 ? 0 : 12, Dn());
}
function Ml(e) {
  Oe("cap") || (n.sel < 0 && Ct(), S(), mo().posY = e, Dn());
}
function Em() {
  if (Oe("cap")) return;
  Ct();
  let e = n.caps[n.sel];
  if (!e) return;
  let t = Go(le()), o = -1;
  if (e.words.forEach((s, i) => {
    s.start <= t && (o = i);
  }), o <= 0) return P("Put the playhead on the word that should start the new line.");
  S();
  let a = e.words[o - 1];
  a.br ? delete a.br : a.br = true, We(), n.dirty = true, L(), ie();
}
function Pm() {
  if (Oe("cap")) return;
  Ct();
  let e = n.caps[n.sel];
  if (!e) return;
  let t = Go(le()), o = 0;
  e.words.forEach((a, s) => {
    a.start <= t && (o = s);
  }), S(), e.words.forEach((a) => {
    a.manual = true;
  }), e.words[o].accent = !e.words[o].accent, Pe({ structure: true });
}
var zm = ["#FFFFFF", "#111111", "#F0C64A", "#FFE14D", "#FF9A3C", "#FF4D4D", "#FF6FB5", "#A77BFF", "#4DA3FF", "#3DDC84", "#F6EFE3", "#9A9AA5"];
function Bm(e, t) {
  document.querySelectorAll(".swpop").forEach((l) => l.remove());
  let o = document.createElement("div");
  o.className = "swpop";
  let a = (xc(t) || "").toUpperCase();
  o.innerHTML = zm.map((l) => `<button style="background:${l}" data-c="${l}" class="${l === a ? "on" : ""}" title="${l}"></button>`).join("") + `<label class="swcustom" title="Any colour"><input type="color" value="${/^#[0-9a-f]{6}$/i.test(a) ? a : "#ffffff"}"><span>+</span></label>`;
  let s = (l) => {
    let c = Vs();
    c && (S(), c.text ? t === "color" ? c.text.color = l : c.text.boxColor = l : (c.st[t] = l, t === "color" && (c.st.activeColor = c.st.activeColor && c.st.activeColor.toUpperCase() === (Mt().color || "").toUpperCase() ? l : c.st.activeColor)), Dn());
  };
  o.querySelectorAll("[data-c]").forEach((l) => l.onclick = () => {
    s(l.dataset.c), o.remove();
  });
  let i = o.querySelector("input");
  i.oninput = () => s(i.value.toUpperCase()), document.body.appendChild(o);
  let r = e.getBoundingClientRect();
  o.style.left = Math.min(r.left, innerWidth - 220) + "px", o.style.top = r.top - o.offsetHeight - 6 + "px", setTimeout(() => document.addEventListener("pointerdown", function l(c) {
    o.contains(c.target) || (o.remove(), document.removeEventListener("pointerdown", l, true));
  }, true), 0);
}
function Im(e) {
  let t = en[e], [o, a] = t.tip.split("|"), s = document.createElement("button");
  if (s.className = "tbtn mytool", s.dataset.tool = e, s.draggable = true, s.dataset.tip = o + (a ? "|" + a : "") + " \xB7 drag off the bar to remove", t.kind === "swatch") s.classList.add("sw"), s.innerHTML = `<i style="background:${xc(t.key)}"></i>${t.key === "accentColor" ? "<b>A</b>" : ""}`, s.onclick = () => Bm(s, t.key);
  else if (t.kind === "font") {
    s.classList.add("fnt");
    let i = n.selBr && n.broll.find((l) => l.id === n.selBr), r = i && i.kind === "text" ? i.text.font : Mt().font;
    s.innerHTML = `<span style="font-family:'${Xn(r)}';font-weight:${lc[r] || 700}">${ze(r)}</span>`, s.onclick = () => {
      let l = document.getElementById("toolFontSel");
      l || (l = document.createElement("select"), l.id = "toolFontSel", l.style.display = "none", l.innerHTML = St.map(([f]) => `<option>${ze(f)}</option>`).join(""), document.body.appendChild(l), ra(l), l.nextElementSibling && (l.nextElementSibling.style.display = "none")), [...l.options].some((f) => f.value === r) || l.insertAdjacentHTML("beforeend", `<option>${ze(r)}</option>`), l.value = r, l.onchange = () => {
        let f = Vs();
        f && (S(), f.text ? f.text.font = l.value : f.st.font = l.value, wt(l.value).then(() => {
          We(), n.dirty = true;
        }), Dn());
      };
      let c = l.nextElementSibling, d = s.getBoundingClientRect();
      c.style.cssText = `display:block;position:fixed;left:${d.left}px;top:${d.top}px;width:${d.width}px;height:${d.height}px;opacity:0;pointer-events:none`, c.click(), setTimeout(() => {
        c.style.display = "none";
      }, 0);
    };
  } else s.innerHTML = `<svg viewBox="0 0 24 24">${sa[e] || ""}</svg>`, s.onclick = (i) => t.run(i);
  return s;
}
function Ls() {
  let e = b("#myTools");
  e && (e.innerHTML = "", nt.forEach((t) => e.appendChild(Im(t))), e.classList.toggle("empty", !nt.length));
}
var Yo = null;
document.addEventListener("dragstart", (e) => {
  let t = e.target.closest && e.target.closest("[data-tool]");
  !t || !en[t.dataset.tool] || (Yo = { id: t.dataset.tool, fromBar: !!t.closest("#myTools") }, e.dataTransfer.setData("text/gk-tool", t.dataset.tool), e.dataTransfer.effectAllowed = "copyMove", document.body.classList.add("tool-dragging"));
});
document.addEventListener("dragend", () => {
  Yo && Yo.fromBar && !Yo.dropped && (nt = nt.filter((e) => e !== Yo.id), As(), P("Removed from the bar.", 1e3)), Yo = null, document.body.classList.remove("tool-dragging"), b("#myTools").classList.remove("over");
});
var Ni = () => b("#tlTools") || b("#myTools").parentElement;
Ni().addEventListener("dragover", (e) => {
  Yo && (e.preventDefault(), e.stopPropagation(), b("#myTools").classList.add("over"));
});
Ni().addEventListener("dragleave", (e) => {
  Ni().contains(e.relatedTarget) || b("#myTools").classList.remove("over");
});
Ni().addEventListener("drop", (e) => {
  if (!Yo) return;
  e.preventDefault(), e.stopPropagation(), Yo.dropped = true;
  let t = Yo.id, o = [...b("#myTools").children], a = o.findIndex((s) => {
    let i = s.getBoundingClientRect();
    return e.clientX < i.left + i.width / 2;
  });
  nt = nt.filter((s) => s !== t), nt.splice(a < 0 ? nt.length : Math.min(a, nt.length), 0, t), As();
});
function Om(e) {
  document.querySelectorAll(".shelf").forEach((s) => s.remove());
  let t = document.createElement("div");
  t.className = "shelf";
  let o = [...new Set(Object.values(en).map((s) => s.g))];
  t.innerHTML = '<div class="shelf-h">Your timeline bar <span>Click to add or remove. Drag to place.</span></div>' + o.map((s) => `<div class="shelf-g">${s}</div><div class="shelf-row">${Object.entries(en).filter(([, i]) => i.g === s).map(([i, r]) => `<button class="${nt.includes(i) ? "on" : ""}" data-tool="${i}" draggable="true" title="${ze(r.tip.split("|")[0])}">${r.kind === "swatch" ? `<i class="dot" style="background:${xc(r.key)}"></i>` : r.kind === "font" ? "<b>Aa</b>" : `<svg viewBox="0 0 24 24">${sa[i]}</svg>`}<span>${ze(r.tip.split("|")[0])}</span></button>`).join("")}</div>`).join("") + '<div class="shelf-foot"><button data-reset>Reset</button></div>', t.querySelectorAll("[data-tool]").forEach((s) => s.onclick = () => {
    let i = s.dataset.tool;
    nt = nt.includes(i) ? nt.filter((r) => r !== i) : [...nt, i], s.classList.toggle("on", nt.includes(i)), As();
  }), t.querySelector("[data-reset]").onclick = () => {
    nt = Ol.slice(), As(), t.remove();
  }, document.body.appendChild(t);
  let a = e.getBoundingClientRect();
  t.style.left = Math.max(8, Math.min(a.left - 160, innerWidth - t.offsetWidth - 8)) + "px", t.style.top = Math.max(8, a.top - t.offsetHeight - 8) + "px", setTimeout(() => document.addEventListener("pointerdown", function s(i) {
    !t.contains(i.target) && i.target !== e && (t.remove(), document.removeEventListener("pointerdown", s, true));
  }, true), 0);
}
b("#toolShelfBtn").onclick = (e) => Om(e.currentTarget);
b("#defineTop").onclick = () => Ks();
fm();
Ls();
document.querySelectorAll(".tgroup").forEach((e) => {
  if (![...e.children].some((t) => !t.classList.contains("moved") && t.id !== "missingBtn")) {
    e.classList.add("bare");
    let t = e.nextElementSibling;
    t && t.classList.contains("tsep") && (t.style.display = "none");
  }
});
var Rm = [{ n: "Clean", font: "Inter Bold", look: "shadow", color: "#FFFFFF", boxColor: "#000000" }, { n: "Outline", font: "Montserrat", look: "outline", color: "#FFFFFF", boxColor: "#000000", upper: true }, { n: "Punch", font: "Anton", look: "outline", color: "#FFE14D", boxColor: "#000000", upper: true }, { n: "Black box", font: "Inter Bold", look: "box", color: "#FFFFFF", boxColor: "#111111" }, { n: "White box", font: "Poppins Semibold", look: "box", color: "#111111", boxColor: "#FFFFFF" }, { n: "Gold box", font: "Montserrat Bold", look: "box", color: "#111111", boxColor: "#F0C64A" }, { n: "Red tag", font: "Archivo Bold", look: "box", color: "#FFFFFF", boxColor: "#E63946", upper: true }, { n: "Blue pill", font: "Figtree Bold", look: "box", color: "#FFFFFF", boxColor: "#2E6BFF" }, { n: "Serif", font: "Instrument Serif", look: "shadow", color: "#FFFFFF", boxColor: "#000000", big: 1.25 }, { n: "Journal", font: "EB Garamond Medium", look: "shadow", color: "#F6EFE3", boxColor: "#000000", big: 1.1 }, { n: "Hand", font: "Caveat", look: "shadow", color: "#FFFFFF", boxColor: "#000000", big: 1.3 }, { n: "Marker", font: "Permanent Marker", look: "shadow", color: "#FFE14D", boxColor: "#000000" }, { n: "Tall", font: "League Gothic", look: "shadow", color: "#FFFFFF", boxColor: "#000000", upper: true, big: 1.35 }, { n: "Headline", font: "Unbounded", look: "shadow", color: "#FFFFFF", boxColor: "#000000", upper: true, big: 0.85 }, { n: "Label", font: "Space Mono", look: "box", color: "#F0C64A", boxColor: "#111111", upper: true, big: 0.7 }, { n: "Retro", font: "Bungee", look: "outline", color: "#FF9A3C", boxColor: "#2B1600" }, { n: "Soft", font: "Poppins Medium", look: "shadow", color: "#FFFFFF", boxColor: "#000000", big: 0.85 }, { n: "Cream", font: "Sora Semibold", look: "shadow", color: "#F6EFE3", boxColor: "#000000" }];
function kc(e, t) {
  Object.assign(e, { font: t.font, look: t.look, color: t.color, boxColor: t.boxColor, upper: !!t.upper, size: Math.round(84 * (t.big || 1)) }), wt(t.font).then(() => {
    n.dirty = true, f0();
  });
}
function Mc(e, t) {
  let o = document.createElement("div");
  return o.className = "tstyles", Rm.forEach((a, s) => {
    let i = document.createElement("button");
    i.className = "tstyle" + (t && t.font === a.font && t.look === a.look && t.color === a.color && t.boxColor === a.boxColor ? " on" : ""), i.title = a.n;
    let r = document.createElement("canvas");
    r.width = 180, r.height = 90, i.appendChild(r);
    let l = document.createElement("canvas"), c = { text: { str: a.upper ? "TEXT" : "Text", font: a.font, look: a.look, color: a.color, boxColor: a.boxColor, upper: a.upper, size: 260 * (a.big || 1), align: "center" } }, d = () => {
      let f = wr(c, 1080, 1080, l), u = r.getContext("2d"), h = Math.min(150 / f.w, 70 / f.h);
      u.clearRect(0, 0, 180, 90), u.drawImage(l, (180 - f.w * h) / 2, (90 - f.h * h) / 2, f.w * h, f.h * h);
    };
    d(), wt(a.font).then(d), i.onclick = () => e(a), o.appendChild(i);
  }), o;
}
function f0() {
  let e = b("#textStyles");
  e && (e.innerHTML = "", e.appendChild(Mc((t) => {
    la();
    let o = n.broll.find((a) => a.id === n.selBr);
    o && o.text && (kc(o.text, t), n.dirty = true, L(), ie());
  })));
}
f0();
var xt = new Audio();
xt.preload = "auto";
xt.dataset.bus = "music";
var Hm = { db: -16, duck: true, duckDb: -12, fadeIn: 1.5, fadeOut: 3, srcIn: 0, loop: true, mute: false };
async function Sc() {
  if (!window.showOpenFilePicker) return b("#musIn").click();
  try {
    let [e] = await window.showOpenFilePicker({ types: [{ description: "Music", accept: { "audio/*": [".mp3", ".wav", ".m4a", ".aac", ".ogg", ".flac"] } }] });
    Xs(await e.getFile(), e, true);
  } catch {
  }
}
async function Xs(e, t, o) {
  let a = URL.createObjectURL(e);
  xt.src = a;
  try {
    await go(xt, "loadedmetadata");
  } catch {
    return alert("That music file could not be opened. Try MP3, WAV or M4A.");
  }
  o && (S(), n.music = { ...Hm, name: e.name, size: e.size }), n.musicFile = e, n.musicHandle = t || null, n.musicDur = xt.duration * 1e3, n.musicPeaks = null, tc(e).then((s) => {
    n.musicPeaks = s, g.dirty = true;
  }).catch(() => {
  }), o && (kt(), n.selMus = true, n.sel = -1, n.selSeg = -1, n.selAud = false, n.selBr = null, P("Music added. It dips while you talk and comes back up in the gaps.", 4500)), Mr(), L();
}
function u0() {
  kt(), n.brSel.clear(), n.selMus = true, n.sel = -1, n.selSeg = -1, n.selAud = false, n.selBr = null, g.dirty = true, ie();
}
function Cc() {
  S(), n.music = null, n.musicFile = null, n.selMus = false, xt.pause(), Mr(), L(), P("Music removed.");
}
async function Dm(e) {
  let t = null;
  try {
    t = await _o.get(Ba());
  } catch {
  }
  let o = t && t.musicHandle;
  if (o) try {
    let a = await o.queryPermission({ mode: "read" });
    a !== "granted" && e && (a = await o.requestPermission({ mode: "read" })), a === "granted" && Xs(await o.getFile(), o, false);
  } catch {
  }
}
function Mr() {
  n.music || xt.pause(), b("#musNone") && b("#musNone").classList.toggle("hidden", !!n.music), b("#musOn") && b("#musOn").classList.toggle("hidden", !n.music), n.music && b("#musName") && (b("#musName").textContent = n.music.name, b("#musMissing").textContent = n.musicFile ? "" : "The music file needs to be found again on this computer."), g.dirty = true, ie(), mt();
}
function Tc() {
  if (n.speech) return n.speech;
  let e = xe(), t = Math.ceil(e / 10) + 1, o = new Uint8Array(t), a = Vn(n.caps).filter((s) => !s.cut);
  if (a.length) for (let s of a) {
    let i = et(s.start) - 80, r = Ws(s.end) + 220;
    for (let l = Math.max(0, Math.floor(i / 10)); l < Math.min(t, Math.ceil(r / 10)); l++) o[l] = 1;
  }
  else if (n.peaks) {
    let { rate: s, data: i } = n.peaks, r = 0;
    for (let l of n.segs) {
      for (let c = l.start; c < l.end; c += 10) if ((i[Math.round(c / 1e3 * s)] || 0) > 0.2) {
        let f = Math.floor((r + c - l.start) / 10);
        for (let u = Math.max(0, f - 8); u < Math.min(t, f + 22); u++) o[u] = 1;
      }
      r += l.end - l.start;
    }
  }
  return n.speech = o;
}
function p0(e) {
  let t = Tc(), o = new Float32Array(t.length), a = e.duck ? Zt(e.duckDb) : 1, s = 1, i = 1 - Math.exp(-10 / 120), r = 1 - Math.exp(-10 / 450);
  for (let l = 0; l < t.length; l++) {
    let c = t[l] ? a : 1;
    s += (c - s) * (c < s ? i : r), o[l] = s;
  }
  return o;
}
function h0(e, t, o, a) {
  let s = Zt(e.db) * (a ? a[Math.min(a.length - 1, Math.max(0, Math.round(t / 10)))] : 1);
  return e.fadeIn > 0 && (s *= Math.min(1, t / (e.fadeIn * 1e3))), e.fadeOut > 0 && (s *= Math.min(1, Math.max(0, (o - t) / (e.fadeOut * 1e3)))), Math.max(0, s);
}
async function qm(e, t, o, a, s, i, r) {
  let l = new Float32Array(i), c = new Float32Array(i), d = 0, f = (a.srcIn || 0) / 1e3 + s;
  for (; d < i; ) {
    if (a.loop && o > 0.5) f = f % o;
    else if (f >= o) break;
    let u = Math.min(i - d, Math.max(1, Math.round((o - f) * r))), [h, p] = await _a(e, t, f, f + u / r, r);
    l.set(h.subarray(0, u), d), c.set(p.subarray(0, u), d), d += u, f += u / r;
  }
  return [l, c];
}
var na = null;
function Wm() {
  if (!n.music || !n.musicFile || n.music.mute) {
    xt.paused || xt.pause();
    return;
  }
  let e = pe(n.segs, le()), t = n.media && !n.media.paused, o = xe(), a = n.musicDur / 1e3, s = (n.music.srcIn || 0) / 1e3 + e / 1e3;
  n.music.loop && a > 0.5 && (s %= a);
  let i = s < a - 0.05;
  (!na || na.m !== n.speech || na.key !== n.music.duck + ":" + n.music.duckDb) && (na = { env: p0(n.music), m: n.speech, key: n.music.duck + ":" + n.music.duckDb });
  let r = h0(n.music, e, o, na.env) * Rc(e), l = S0(xt);
  if (l ? Math.abs(l.gain.value - r) > 1e-3 && l.gain.setTargetAtTime(r, Ne.ctx.currentTime, 0.05) : xt.volume = G(r, 0, 1), !t || !i) {
    xt.paused || xt.pause();
    return;
  }
  xt.playbackRate = n.media.playbackRate || 1, xt.paused ? (xt.currentTime = s, xt.play().catch(() => {
  })) : Math.abs(xt.currentTime - s) > 0.3 && (xt.currentTime = s);
}
function Ym(e, t) {
  let o = me(0), a = me(xe()), s = Math.max(4, a - o - 2), i = n.selMus, r = n.musicPeaks, l = n.music.mute;
  if (Ee(e, o + 1, t.musY, s, t.musH, 6), e.fillStyle = l ? "#1a2030" : i ? "#25427a" : "#1e3563", e.fill(), e.save(), Ee(e, o + 2, t.musY + 1, s - 2, t.musH - 2, 5), e.clip(), r && n.musicDur) {
    let { rate: c, data: d } = r, f = t.musY + t.musH / 2 + 4, u = t.musH / 2 - 8, h = n.musicDur;
    e.fillStyle = l ? "rgba(120,130,150,.3)" : i ? "rgba(170,200,255,.9)" : "rgba(120,165,255,.7)";
    let p = na && na.env;
    for (let m = Math.max(o, he); m < Math.min(a, g.w); m += 2) {
      let y = bt(m), v = (n.music.srcIn || 0) + y;
      if (n.music.loop && h > 500) v %= h;
      else if (v > h) continue;
      let w = d[Math.min(d.length - 1, Math.round(v / 1e3 * c))] || 0, x = p ? p[Math.min(p.length - 1, Math.round(y / 10))] : 1;
      e.fillRect(m, f - w * u * (0.35 + 0.65 * x), 1.5, Math.max(1, w * u * 2 * (0.35 + 0.65 * x)));
    }
  }
  if (e.restore(), s > 60) {
    let c = "\u266A " + n.music.name + (n.musicFile ? "" : " (missing)") + ` \xB7 ${n.music.db > 0 ? "+" : ""}${n.music.db} dB` + (n.music.duck ? " \xB7 dips under voice" : ""), d = Math.max(o, he) + 5;
    e.font = "600 11px Figtree, sans-serif";
    let f = Math.min(e.measureText(c).width + 12, s - 8);
    e.fillStyle = "rgba(0,0,0,.45)", Ee(e, d, t.musY + 4, f, 16, 4), e.fill(), e.fillStyle = "#dbe6ff", e.fillText(aa(e, c, f - 10), d + 6, t.musY + 12.5);
  }
  Ee(e, o + 1, t.musY, s, t.musH, 6), e.lineWidth = i ? 2 : 1, e.strokeStyle = i ? "#a9c4ff" : "#2c4a85", e.stroke();
}
function Nm(e) {
  let t = n.music, o = n.musicDur || 0;
  e.innerHTML = `<div class="insp-seg"><div class="insp-head"><b title="${ze(t.name)}">\u266A ${ze(t.name)}</b><span class="mono muted">${o ? it(o).replace(/\.\d+$/, "") : ""}</span></div>
    ${n.musicFile ? "" : '<p class="note" style="color:#ffb35c">This music file needs to be found again. Add it again in the Audio tab.</p>'}
    <div class="pbody">
    ${Co("Music volume", "mus", t.db, t.mute)}
    <div class="ctl"><span>Dip under my voice</span><label class="toggle"><input type="checkbox" data-m="duck" ${t.duck ? "checked" : ""}><i></i></label></div>
    ${t.duck ? `<div class="field"><label>How far it dips <b>${t.duckDb} dB</b></label><input type="range" data-r="duckDb" min="-24" max="-3" step="1" value="${t.duckDb}"></div>` : ""}
    <p class="note">Music drops while you talk and rises in the gaps, so your words stay clear.</p>
    <div class="grid2"><div class="field"><label>Fade in <b>${t.fadeIn.toFixed(1)}s</b></label><input type="range" data-r="fadeIn" min="0" max="6" step="0.1" value="${t.fadeIn}"></div>
    <div class="field"><label>Fade out <b>${t.fadeOut.toFixed(1)}s</b></label><input type="range" data-r="fadeOut" min="0" max="8" step="0.1" value="${t.fadeOut}"></div></div>
    ${o ? `<div class="field"><label>Start the song at <b>${it(t.srcIn || 0).replace(/\.\d+$/, "")}</b></label><input type="range" data-r="srcIn" min="0" max="${Math.max(0, Math.round(o - 1e3))}" step="500" value="${t.srcIn || 0}"></div>` : ""}
    <div class="ctl"><span>Loop if the video is longer</span><label class="toggle"><input type="checkbox" data-m="loop" ${t.loop ? "checked" : ""}><i></i></label></div>
    <div class="grid2" style="margin-top:8px"><button data-s="play">Preview</button><button data-s="swap">Replace song</button></div>
    </div><div class="pfoot"><button data-s="rm" class="danger">Remove music</button></div></div>`, Sr(e, null, (a, s) => {
    a === "mus" && (n.music.db = s);
  }), e.querySelectorAll('[data-mute="mus"]').forEach((a) => a.onclick = () => {
    S(), n.music.mute = !n.music.mute, L(), g.dirty = true, ie();
  }), e.querySelectorAll("[data-m]").forEach((a) => a.onchange = () => {
    S(), n.music[a.dataset.m] = a.checked, na = null, L(), g.dirty = true, ie();
  }), e.querySelectorAll("[data-r]").forEach((a) => {
    let s = false;
    a.oninput = () => {
      s || (S(), s = true);
      let i = a.dataset.r, r = +a.value;
      n.music[i] = r, na = null, a.previousElementSibling.querySelector("b").textContent = i === "duckDb" ? r + " dB" : i === "srcIn" ? it(r).replace(/\.\d+$/, "") : r.toFixed(1) + "s", g.dirty = true, i === "srcIn" && n.media && !n.media.paused && (xt.currentTime = (r + pe(n.segs, le())) / 1e3);
    }, a.onchange = () => {
      s = false, L();
    };
  }), e.querySelector('[data-s="play"]').onclick = () => {
    n.media && (Wn(), n.media.paused && $t());
  }, e.querySelector('[data-s="swap"]').onclick = Sc, e.querySelector('[data-s="rm"]').onclick = Cc;
}
b("#musIn").onchange = (e) => {
  let t = e.target.files[0];
  e.target.value = "", t && Xs(t, null, true);
};
b("#musAdd").onclick = Sc;
b("#impMusic").onclick = Sc;
b("#musEdit").onclick = () => {
  n.music && u0();
};
b("#musRm").onclick = () => n.music && Cc();
var ye = (e) => pe(n.segs, e.t), jm = 0, zt = () => {
  let e;
  do
    e = "b" + jm++;
  while (n.broll.some((t) => t.id === e));
  return e;
};
function Ve(e, t) {
  if (t && e ? (n.selBr && n.brSel.add(n.selBr), n.brSel.has(e) && n.brSel.size > 1 ? (n.brSel.delete(e), e = [...n.brSel].pop()) : n.brSel.add(e)) : n.brSel.clear(), n.selBr !== e) {
    n._sfxOpen = false, document.querySelectorAll(".qbpop").forEach((i) => i.remove());
    let o = n.broll.find((i) => i.id === n.selBr), a = n.broll.find((i) => i.id === e), s = (i) => i ? i.kind + (i.icon ? i.icon.kind : "") + (i.group ? "g" : "") + (i.react ? "r" : "") : "";
    s(o) !== s(a) && n.ptab && (n.ptab.broll = "br");
  }
  n.selMus = false, n.selBr = e, n.sel = -1, n.selSeg = -1, n.selAud = false, kt(), g.dirty = true, n.dirty = true, ie();
}
function qn(e) {
  Oe(Ft(n.broll.find((t) => t.id === e))) || (S(), n.broll = n.broll.filter((t) => t.id !== e), n.selBr === e && (n.selBr = null), g.dirty = true, n.dirty = true, L(), ie(), mt(), P("B-roll removed."));
}
async function ji(e, t, o) {
  let a = URL.createObjectURL(t), s = /^image\//.test(t.type) || /\.(png|jpe?g|webp|gif|avif)$/i.test(t.name), i = n.bfiles[e] = { file: t, handle: o || null, url: a, kind: s ? "image" : "video" };
  if (s) {
    let r = new Image();
    r.decoding = "async", r.src = a, await r.decode(), Object.assign(i, { img: r, w: r.naturalWidth, h: r.naturalHeight, thumb: r });
  } else {
    let r = document.createElement("video");
    r.muted = true, r.playsInline = true, r.preload = "auto", r.src = a, r.onerror = () => P(`${t.name} can't play in the browser. Save it as an MP4 (H.264) and add it again.`, 6e3), await go(r, "loadedmetadata"), r.videoWidth || P(`${t.name} has no picture the browser can show. Save it as an MP4 (H.264) and add it again.`, 6e3), r.currentTime = Math.min(0.5, r.duration / 2), await go(r, "seeked");
    let l = document.createElement("canvas");
    l.height = 90, l.width = Math.round(90 * r.videoWidth / r.videoHeight), l.getContext("2d").drawImage(r, 0, 0, l.width, l.height), Object.assign(i, { vid: r, w: r.videoWidth, h: r.videoHeight, dur: r.duration * 1e3, thumb: l });
  }
  return i;
}
async function _m() {
  if (n.isAudio) return P("B-roll needs a video project.");
  if (!window.showOpenFilePicker) return b("#brIn").click();
  try {
    let e = await window.showOpenFilePicker({ multiple: true, types: [{ description: "Pictures and clips", accept: { "image/*": [".png", ".jpg", ".jpeg", ".webp", ".gif"], "video/*": [".mp4", ".mov", ".webm", ".m4v"] } }] });
    Js(await Promise.all(e.map(async (t) => ({ f: await t.getFile(), h: t }))));
  } catch {
  }
}
var Qf = /* @__PURE__ */ new Map();
async function Js(e) {
  if (n.isAudio || !e.length) return;
  n.media && n.media.pause();
  let t = xe(), o = pe(n.segs, le()), a = [];
  S();
  let s = /* @__PURE__ */ new Set(), i = Date.now();
  if (e = e.filter(({ f: r }) => {
    let l = r.name + "|" + r.size + "|" + r.type;
    return s.has(l) || (Qf.get(l) || 0) > i - 2500 ? false : (s.add(l), Qf.set(l, i), true);
  }), !!e.length) {
    for (let { f: r, h: l } of e) {
      let c = n.broll.find((p) => !n.bfiles[p.id] && p.name === r.name && p.size === r.size);
      if (c) {
        try {
          await ji(c.id, r, l), P(`Found ${r.name} again.`);
        } catch {
        }
        continue;
      }
      let d = zt(), f;
      try {
        f = await ji(d, r, l);
      } catch {
        P(`Could not open ${r.name}.`);
        continue;
      }
      let u = Math.max(500, Math.min(f.kind === "image" ? 3e3 : Math.min(6e3, f.dur), t));
      o + u > t && (o = Math.max(0, t - u));
      let h = _t(d, f.kind, r.name, r.size, Xe(n.segs, o), u);
      n.broll.push(h), a.push(h), o += u;
    }
    a.length && (Ve(a[0].id), gt(a[0].t + 1), g.dirty = true, n.dirty = true, L(), mt(), P(`Added ${a.length} B-roll at the playhead. Drag it on the timeline, pull its edges to change length.`, 4500));
  }
}
document.addEventListener("paste", (e) => {
  if (!b("#intro").classList.contains("hidden") || n.isAudio) return;
  let t = document.activeElement;
  if (/INPUT|TEXTAREA/.test(t?.tagName)) return;
  let o = [...e.clipboardData?.files || []].filter((a) => /^image\//.test(a.type));
  if (!o.length) {
    Xt.br && (e.preventDefault(), Ki());
    return;
  }
  e.preventDefault(), Js(o.map((a, s) => ({ f: new File([a], a.name && a.name !== "image.png" ? a.name : `pasted-${Date.now() + s}.png`, { type: a.type }), h: null })));
});
b("#brIn").onchange = (e) => {
  let t = [...e.target.files];
  e.target.value = "", t.length && Js(t.map((o) => ({ f: o, h: null })));
};
async function m0(e) {
  let t = null;
  try {
    t = await _o.get(Ba());
  } catch {
  }
  let o = t && t.brollHandles || {};
  for (let a of n.broll) {
    if (Jt(a)) continue;
    let s = o[a.id];
    if (s) try {
      let i = await s.queryPermission({ mode: "read" });
      i !== "granted" && e && (i = await s.requestPermission({ mode: "read" })), i === "granted" && await ji(a.id, await s.getFile(), s);
    } catch (i) {
      console.warn("relink b-roll", i);
    }
  }
  g.dirty = true, n.dirty = true, mt();
}
function Gm(e, t) {
  Um(e, t), sg(e, t);
}
function Um(e, t) {
  for (let o of n.broll) {
    let a = o.kind === "text", s = t.ov.find((p) => p.layer === Le(o));
    if (!s) continue;
    let i = { brY: s.y, brH: s.h }, r = ye(o), l = me(r), c = me(r + o.dur);
    if (c < he || l > g.w || !i.brH) continue;
    let d = Math.max(4, c - l - 2), f = n.selBr === o.id || n.brSel.has(o.id), u = Jt(o), h = i.brY + i.brH / 2;
    if (o.kind === "zoom") {
      Ee(e, l + 1, i.brY, d, i.brH, 6), e.fillStyle = f ? "#1f8f86" : "#176c66", e.fill();
      let p = Math.min(o.zoom.hold ? 0 : o.zoom.ease ?? 450, o.dur / 2) * g.ppm;
      if (p > 2) {
        e.fillStyle = "rgba(255,255,255,.12)", e.beginPath();
        let m = o.zoom.mode || "inout";
        m === "out" ? (e.moveTo(l + 1, i.brY + 4), e.lineTo(l + 1 + p, i.brY + i.brH), e.lineTo(l + 1, i.brY + i.brH)) : (e.moveTo(l + 1, i.brY + i.brH), e.lineTo(l + 1 + p, i.brY + 4), m === "in" ? (e.lineTo(l + 1 + d, i.brY + 4), e.lineTo(l + 1 + d, i.brY + i.brH)) : (e.lineTo(l + 1 + d - p, i.brY + 4), e.lineTo(l + 1 + d, i.brY + i.brH))), e.closePath(), e.fill();
      }
      f && (e.lineWidth = 2, e.strokeStyle = "#fff", Ee(e, l + 1, i.brY, d, i.brH, 6), e.stroke()), d > 30 && (e.font = "700 11.5px Figtree, sans-serif", e.fillStyle = "#d9fffb", e.fillText(aa(e, `\u2315 ${(o.zoom.mode || "inout") === "out" ? "Zoom out" : "Zoom"} ${Math.round(o.zoom.z * 100)}%`, d - 12), l + 8, h + 0.5)), o.hidden && ks(e, l + 1, i.brY, d, i.brH), o.sfx && d > 34 && ws(e, l + d - 13, i.brY + 9, o.sfx.off);
      continue;
    }
    if (a) {
      Ee(e, l + 1, i.brY, d, i.brH, 6), e.fillStyle = f ? "#a04374" : "#7d3159", e.fill(), d > 30 && (e.save(), Ee(e, l + 1, i.brY, d, i.brH, 6), e.clip(), e.fillStyle = "rgba(0,0,0,.28)", Ee(e, l + 6, h - 8, 16, 16, 4), e.fill(), e.font = "800 11px Figtree, sans-serif", e.fillStyle = "#ffd0e6", e.fillText("T", l + 10.5, h + 0.5), e.font = "600 12px Figtree, sans-serif", e.fillStyle = "#fff0f7", e.fillText(aa(e, (o.text && o.text.str || "").replace(/\n/g, " "), d - 34), l + 28, h + 0.5), e.restore()), o.hidden && ks(e, l + 1, i.brY, d, i.brH), o.sfx && d > 34 && ws(e, l + d - 13, i.brY + 9, o.sfx.off), Ee(e, l + 1, i.brY, d, i.brH, 6), e.lineWidth = f ? 2 : 1, e.strokeStyle = f ? "#ffffff" : "rgba(0,0,0,.4)", e.stroke(), f && (e.fillStyle = "#fff", Ee(e, l + 1, i.brY, 6, i.brH, 3), e.fill(), Ee(e, l + d - 5, i.brY, 6, i.brH, 3), e.fill());
      continue;
    }
    if (Ee(e, l + 1, i.brY, d, i.brH, 6), e.fillStyle = f ? "#5a46b0" : "#45358a", e.fill(), e.save(), Ee(e, l + 2, i.brY + 1, d - 2, i.brH - 2, 5), e.clip(), u && u.thumb) {
      let p = i.brH - 2, m = p * (u.w / u.h || 1.6);
      e.globalAlpha = 0.85;
      for (let y = Math.max(l + 1, he - m); y < Math.min(c, g.w); y += m + 1) e.drawImage(u.thumb, y, i.brY + 1, m, p);
      e.globalAlpha = 1, e.fillStyle = "rgba(40,24,90,.35)", e.fillRect(l, i.brY, d + 2, i.brH);
    } else u || (e.fillStyle = "rgba(255,180,90,.15)", e.fillRect(l, i.brY, d + 2, i.brH));
    if (e.restore(), d > 40) {
      let p = (u ? "" : "Missing: ") + o.name, m = Math.max(l, he) + 5;
      e.font = "600 11px Figtree, sans-serif";
      let y = Math.min(e.measureText(p).width + 30, d - 8);
      e.fillStyle = "rgba(0,0,0,.5)", Ee(e, m, i.brY + 4, y, 17, 4), e.fill(), e.fillStyle = "#c9b8ff", e.font = "800 9px Figtree, sans-serif", e.fillText(o.kind === "image" ? "IMG" : "CLIP", m + 4, i.brY + 13), e.font = "600 11px Figtree, sans-serif", e.fillStyle = "#efeaff", e.fillText(aa(e, p, y - 32), m + 27, i.brY + 13);
    }
    o.hidden && ks(e, l + 1, i.brY, d, i.brH), o.sfx && d > 34 && ws(e, l + d - 13, i.brY + 9, o.sfx.off), Ee(e, l + 1, i.brY, d, i.brH, 6), e.lineWidth = f ? 2 : 1, e.strokeStyle = f ? "#ffffff" : "rgba(0,0,0,.4)", e.stroke(), f && (e.fillStyle = "#fff", Ee(e, l + 1, i.brY, 6, i.brH, 3), e.fill(), Ee(e, l + d - 5, i.brY, 6, i.brH, 3), e.fill(), e.fillStyle = "#45358a", e.fillRect(l + 3.5, h - 5, 1, 10), e.fillRect(l + d - 2.5, h - 5, 1, 10));
  }
}
function Km(e) {
  let t = n.locks || {};
  if (!t.cap && !t.text && !t.br) return;
  let o = xe(), a = e.reduce((l, c) => l + c.end - c.start, 0), s = 0, i = (l) => {
    let c = rt(n.segs, l);
    return c >= 0 ? n.segs[c].end : l + 1;
  }, r = (l, c) => {
    let d = Xe(n.segs, G(l, 0, o - 1));
    return { st: d, en: Math.min(d + Math.max(20, c), i(d)) };
  };
  if (t.cap) {
    for (let l of n.caps) {
      let c = l.words.filter((h) => !h.cut);
      if (!c.length) continue;
      let d = pe(e, l.start + n.offset), f = pe(e, l.end + n.offset - 1) + 1;
      d >= o && s++;
      for (let h of c) {
        let p = pe(e, h.start + n.offset), m = pe(e, h.end + n.offset - 1) + 1, y = r(p, m - p);
        h.start = y.st - n.offset, h.end = y.en - n.offset;
      }
      let u = r(d, f - d);
      l.start = Math.min(u.st - n.offset, c[0].start), l.end = Math.max(u.en - n.offset, c[c.length - 1].end);
    }
    n.caps.sort((l, c) => l.start - c.start), Pc();
  }
  for (let l of n.broll) {
    if (!t[Ft(l)]) continue;
    let c = pe(e, l.t);
    c >= o && s++, l.t = Xe(n.segs, G(c, 0, Math.max(0, o - 200)));
  }
  s && o < a && P(`${s} locked item${s > 1 ? "s" : ""} now sit past the end of the video.`, 3500);
}
function Vm(e, t, o, a) {
  e.save(), e.lineWidth = 1.6, e.strokeStyle = a ? "#f0c64a" : "#6a6a75", e.fillStyle = a ? "#f0c64a" : "transparent", e.beginPath(), e.roundRect(t - 5, o - 1, 10, 8, 2), a ? e.fill() : e.stroke(), e.beginPath(), e.arc(t, o - 2, 3.4, Math.PI, a ? 0 : -0.35 * Math.PI), e.stroke(), a && (e.beginPath(), e.moveTo(t - 3.4, o - 2), e.lineTo(t - 3.4, o), e.moveTo(t + 3.4, o - 2), e.lineTo(t + 3.4, o), e.stroke()), e.restore();
}
var Rl = new Proxy({ cap: "Captions", vid: "Video", mic: "Mic", mus: "Music" }, { get: (e, t) => e[t] || "This" }), st = (e) => !!(n.locks && n.locks[e]);
function Oe(...e) {
  let t = e.find(st);
  return t ? (P(`${Rl[t] === "This" ? "This" : "The " + Rl[t]} track is locked. Click its lock to edit it.`, 2200), g.dirty = true, true) : false;
}
function g0(e) {
  if (n.locks = n.locks || {}, n.locks[e] = !n.locks[e], n.locks[e] || delete n.locks[e], n.locks[e]) {
    if (e === "cap" && (n.sel = -1, g.msel.caps.clear()), e === "vid" && (n.selSeg = -1, g.msel.segs.clear()), e[0] === "L" && n.selBr) {
      let t = n.broll.find((o) => o.id === n.selBr);
      t && "L" + Le(t) === e && (n.selBr = null);
    }
    e === "mus" && (n.selMus = false), e === "mic" && (n.selAud = false);
  }
  g.dirty = true, L(), ie(), P(n.locks[e] ? "Track locked." : "Track unlocked.", 1200);
}
function $c(e) {
  if (["move", "pick", "trimL", "trimR", "word"].includes(e.type)) return "cap";
  if (["seg", "segL", "segR", "kf"].includes(e.type)) return "vid";
  if (e.type === "br") {
    let t = n.broll.find((o) => o.id === e.id);
    return t ? "L" + Le(t) : null;
  }
  return e.type === "aud" ? "mic" : e.type === "mus" ? "mus" : null;
}
var Ft = (e) => e ? "L" + Le(e) : "L1", Le = (e) => e.layer ?? (e.kind === "text" ? 2 : 1);
function y0() {
  return [...new Set(n.broll.map(Le))].sort((e, t) => t - e);
}
function Hl(e) {
  let t = n.broll.filter((o) => Le(o) === e);
  return t.every((o) => o.kind === "text") ? "text" : t.some((o) => o.kind === "text") ? "mixed" : "media";
}
var xs = (e, t) => ye(e) < ye(t) + t.dur - 1 && ye(t) < ye(e) + e.dur - 1;
function _i() {
  let e = [...new Set(n.broll.map(Le))].sort((a, s) => a - s), t = new Map(e.map((a, s) => [a, s + 1]));
  if (e.every((a, s) => a === s + 1) && n.broll.every((a) => a.layer != null)) return;
  let o = (a) => {
    if (!a) return a;
    let s = {};
    for (let [i, r] of Object.entries(a)) i[0] === "L" && t.has(+i.slice(1)) ? s["L" + t.get(+i.slice(1))] = r : i[0] !== "L" && (s[i] = r);
    return s;
  };
  if (n.locks = o(n.locks), n.layerHide) {
    let a = {};
    for (let [s, i] of Object.entries(n.layerHide)) t.has(+s) && (a[t.get(+s)] = i);
    n.layerHide = a;
  }
  for (let a of n.broll) a.layer = t.get(Le(a));
}
function Xm() {
  if (!n.broll.length) return;
  let e = n.broll.filter((o) => o.layer != null), t = false;
  for (let o of n.broll) {
    if (o.layer != null) continue;
    let a = [...new Set(e.map(Le))].sort((l, c) => l - c), s = (l) => !e.some((c) => Le(c) === l && xs(c, o)), i = a.filter((l) => Hl(l) === (o.kind === "text" ? "text" : "media") || !n.broll.some((c) => c !== o && c.layer != null && Le(c) === l)), r = (o.kind === "text" ? i.slice().reverse() : i).find(s);
    if (r == null) {
      let l = a.filter((c) => Hl(c) !== "text");
      r = o.kind === "text" ? a.length ? Math.max(...a) + 1 : 2 : l.length ? Math.max(...l) + 0.5 : 0.5;
    }
    o.layer = r, e.push(o), t = true;
  }
  (t || n.broll.some((o) => !Number.isInteger(o.layer))) && _i();
}
function Jm(e, t, o, a, s) {
  e.save(), e.translate(o, a), e.strokeStyle = s, e.fillStyle = s, e.lineWidth = 1.4, e.lineJoin = "round", e.lineCap = "round", t === "caps" ? (e.beginPath(), e.roundRect(-9, -6, 18, 12, 2.5), e.stroke(), e.font = "800 7.5px Figtree, sans-serif", e.textAlign = "center", e.textBaseline = "middle", e.fillText("CC", 0, 0.5)) : t === "words" ? (e.font = "700 9px Figtree, sans-serif", e.textAlign = "center", e.textBaseline = "middle", e.fillText("a b", 0, 0)) : t === "text" ? (e.font = "800 13px Figtree, sans-serif", e.textAlign = "center", e.textBaseline = "middle", e.fillText("T", 0, 0.5)) : t === "media" || t === "mixed" ? (e.beginPath(), e.roundRect(-8, -6, 16, 12, 2), e.stroke(), e.beginPath(), e.moveTo(-6, 4), e.lineTo(-2, -1), e.lineTo(1, 2), e.lineTo(3, 0), e.lineTo(6, 4), e.stroke(), t === "mixed" && (e.font = "800 7px Figtree, sans-serif", e.fillText("T", 2, -2))) : t === "video" ? (e.beginPath(), e.roundRect(-8, -6, 16, 12, 2), e.stroke(), e.beginPath(), e.moveTo(-2, -3), e.lineTo(3, 0), e.lineTo(-2, 3), e.closePath(), e.fill()) : t === "mic" ? (e.beginPath(), e.roundRect(-2.5, -7, 5, 9, 2.5), e.stroke(), e.beginPath(), e.arc(0, -1, 5, 0.15 * Math.PI, 0.85 * Math.PI), e.stroke(), e.beginPath(), e.moveTo(0, 4), e.lineTo(0, 7), e.stroke()) : t === "music" && (e.beginPath(), e.arc(-3, 4, 2.5, 0, Math.PI * 2), e.fill(), e.beginPath(), e.moveTo(-0.5, 4), e.lineTo(-0.5, -6), e.lineTo(5, -7.5), e.stroke()), e.restore();
}
function Dl(e, t, o) {
  let a = e.canvas.width, s = e.canvas.height, i = Math.min(a, s) / 1080, r = 40 * i;
  e.save(), e.globalAlpha = o, e.beginPath(), e.roundRect(t.x, t.y, t.w, t.h, t.r || 0), e.clip(), e.filter = `blur(${Math.round(26 * i)}px) saturate(1.15)`;
  let l = Math.max(0, t.x - r), c = Math.max(0, t.y - r), d = Math.min(a - l, t.w + r * 2), f = Math.min(s - c, t.h + r * 2);
  if (d > 2 && f > 2) {
    let u = Dl.tmp || (Dl.tmp = document.createElement("canvas"));
    u.width = d, u.height = f, u.getContext("2d").drawImage(e.canvas, l, c, d, f, 0, 0, d, f), e.drawImage(u, l, c);
  }
  e.restore();
}
function Zm(e, t, o) {
  let a = He.el && He.el();
  if (!a || !a.videoWidth || !n.camR) return;
  let s = e.canvas.width, i = e.canvas.height, r = Math.min(s, i) / 1080, l = ci(n.camR, s, i);
  e.save(), e.globalAlpha = o, e.beginPath(), e.roundRect(t.x, t.y, t.w, t.h, t.r || 0), e.clip(), e.filter = `blur(${Math.round(26 * r)}px) saturate(1.15)`;
  try {
    e.drawImage(a, l.dx, l.dy, l.dw, l.dh);
  } catch {
  }
  e.restore();
}
function ks(e, t, o, a, s) {
  e.save(), Ee(e, t, o, a, s, 6), e.clip(), e.fillStyle = "rgba(8,8,12,.62)", e.fillRect(t, o, a, s), e.strokeStyle = "rgba(255,255,255,.07)", e.lineWidth = 6;
  for (let i = -s; i < a; i += 14) e.beginPath(), e.moveTo(t + i, o + s), e.lineTo(t + i + s, o), e.stroke();
  if (a > 26) {
    let i = t + a / 2, r = o + s / 2;
    e.fillStyle = "rgba(0,0,0,.55)", Ee(e, i - 11, r - 9, 22, 18, 5), e.fill(), Hu(e, "eye", i, r, "#d6d6de", false);
  }
  e.restore();
}
var ot = {};
function Qm(e) {
  Fe.clearRect(0, 0, tt.width, tt.height);
  {
    let a = b("#brDiffCv");
    a && a._used && (a.getContext("2d").clearRect(0, 0, a.width, a.height), a._used = false);
    const fc = b("#brFrontCv"); fc && fc._used && (fc.getContext("2d").clearRect(0, 0, fc.width, fc.height), fc._used = false);
    const dc = b("#capDiffCv"); dc && dc._used && (dc.getContext("2d").clearRect(0, 0, dc.width, dc.height), dc._used = false);
  }
  if (!n.broll.length) return;
  let t = pe(n.segs, e), o = n.media && !n.media.paused;
  for (let a of [...n.broll].sort((s, i) => Le(s) - Le(i))) {
    let s = Jt(a), i = ye(a), r = t >= i && t < i + a.dur && !(n.layerHide && n.layerHide[Le(a)]), l = r && a.react && Yn(t) !== a;
    if (s && s.vid && (!r || l) && !s.vid.paused && s.vid.pause(), ot[a.id] = null, !r || !s || a.hidden || l) continue;
    let c = !o && n.selBr === a.id ? { ...a, in: "none", out: "none" } : a;
    if (s.kind === "text") {
      let f = wr(a, tt.width, tt.height, s.cv, c !== a && (a.icon || a.group || a.text && a.text.anim && a.text.anim !== "none") ? Math.max(t - i, a.icon ? 1e3 : 6e3) : t - i);
      ot[a.id] = Xa(Fe, tt.width, tt.height, c, i, t, s.cv, f.w, f.h);
      continue;
    }
    if (s.kind === "card") {
      let f = c0(a, tt.width, tt.height, t - i, s.cv, i);
      ot[a.id] = Xa(Fe, tt.width, tt.height, a, i, t, s.cv, f.w, f.h, a.card && a.card.bg === "blur" ? Zm : null);
      continue;
    }
    let d = s.img;
    if (s.vid) {
      let f = s.vid, u = ((a.srcIn || 0) + (t - i)) / 1e3, h = false;
      if (a.react) {
        let p = Yc();
        u = Math.min(Nc(a, t, i, p), (s.dur || 1e12) - 40) / 1e3, h = a.react.pause && S1(p, t);
        let m = G(Zt(a.react.db || 0) * F0(A0(a, p), t), 0, 1);
        f.muted = m < 2e-3, Math.abs(f.volume - m) > 0.01 && (f.volume = m);
      }
      if (f.playbackRate = n.media.playbackRate || 1, o && !h ? f.paused ? f._starting || (Math.abs(f.currentTime - u) > 0.25 && (f.currentTime = u), f._starting = true, f.play().catch(() => (f.muted = true, f.play())).catch(() => {
      }).finally(() => {
        f._starting = false;
      })) : Math.abs(f.currentTime - u) > 0.3 && (f.currentTime = u) : (f.paused || f.pause(), Math.abs(f.currentTime - u) > 0.04 && (f.currentTime = u)), f.readyState < 2) continue;
      d = f;
    }
    ot[a.id] = Xa(Fe, tt.width, tt.height, a, i, t, d, s.w, s.h), a.react && (mn.has(a.react.layout) && !(n.segs[rt(n.segs, e)] || {}).hidden && C1(a), hl(Fe, ot[a.id], a.react.credit, tt.width, tt.height));
  }
  {
    let a = n.selBr && n.broll.find((s) => s.id === n.selBr && s.kind === "zoom");
    a && n.media && n.media.paused && km(a);
  }
  if (n.brSel.size > 1 && n.media && n.media.paused) for (let a of n.brSel) {
    let s = ot[a];
    s && (Fe.save(), Fe.strokeStyle = "rgba(240,198,74,.95)", Fe.lineWidth = 2 * (window.devicePixelRatio || 1), Fe.setLineDash([8, 5]), Fe.strokeRect(s.x, s.y, s.w, s.h), Fe.restore());
  }
  if (n.selBr && ot[n.selBr] && n.media && n.media.paused) {
    let a = ot[n.selBr], s = n.broll.find((r) => r.id === n.selBr), i = window.devicePixelRatio || 1;
    if (Fe.save(), Fe.strokeStyle = "rgba(255,255,255,.9)", Fe.lineWidth = 2 * i, Fe.setLineDash([8, 5]), Fe.strokeRect(a.x, a.y, a.w, a.h), Fe.setLineDash([]), s && s.kind === "text" && s.pip) {
      for (let [r, l] of [[a.x, a.y], [a.x + a.w, a.y], [a.x, a.y + a.h], [a.x + a.w, a.y + a.h]]) Fe.beginPath(), Fe.arc(r, l, 5 * i, 0, Math.PI * 2), Fe.fillStyle = "#fff", Fe.fill(), Fe.lineWidth = 1 * i, Fe.strokeStyle = "rgba(0,0,0,.4)", Fe.stroke();
      if (!s.icon && !s.group) for (let r of [a.x, a.x + a.w]) Fe.beginPath(), Fe.roundRect(r - 3.5 * i, a.y + a.h / 2 - 11 * i, 7 * i, 22 * i, 3.5 * i), Fe.fillStyle = "#fff", Fe.fill(), Fe.lineWidth = 1 * i, Fe.strokeStyle = "rgba(0,0,0,.4)", Fe.stroke();
    }
    Fe.restore();
  }
  cg(Fe);
}
function e1(e) {
  let t = e.card, o = (r, l, c) => `<input type="text" data-cf="${r}" value="${ze(l || "")}" placeholder="${c}" spellcheck="false">`, a = (r, l) => {
    let c = t.items || [], d = Math.min(r, Math.max(2, c.filter(Boolean).length + 1));
    return Array.from({ length: d }, (f, u) => `<input type="text" data-ci="${u}" value="${ze(c[u] || "")}" placeholder="${l} ${u + 1}" spellcheck="false">`).join("");
  }, s = { word: o("a", t.a, "Big words") + o("b", t.b, "Small label above (optional)"), question: o("a", t.a, "The question"), stat: o("a", t.a, "The number, like 80% or 21 days") + o("b", t.b, "What it means"), list: o("a", t.a, "Title (optional)") + [0, 1, 2, 3].map((r) => `<input type="text" data-ci="${r}" value="${ze((t.items || [])[r] || "")}" placeholder="Point ${r + 1}" spellcheck="false">`).join(""), versus: o("a", t.a, "Not this") + o("b", t.b, "But this"), quote: o("a", t.a, "The line") + o("hl", t.hl, "Word to highlight"), chapter: `<div class="grid2c">${o("n", t.n, "#")}${o("a", t.a, "The point. *Stars* colour a word")}</div>`, steps: o("a", t.a, "Title (optional). *Stars* colour a word") + a(6, "Step"), metric: o("a", t.a, "Title, like KPIs") + a(5, "Name: value") + o("b", t.b, "Line under the card (optional)"), group: o("b", t.b, "Badge, like A-PLAYERS") + a(5, "Who") + o("a", t.a, "Line under it (optional)"), bullets: o("a", t.a, "Title (optional)") + a(6, "Point. *Stars* colour a word"), tags: o("a", t.a, "The idea in the middle") + a(6, "Label"), headline: o("b", t.b, "Small label on top (optional)") + o("a", t.a, "Headline. *Stars* make a word gold and italic") + o("sub", t.sub, "Line under it (optional)"), kinetic: `<textarea data-cf="a" rows="3" placeholder="Your line. Each word lands as you say it. *Stars* make a word stand out" spellcheck="true">${ze(t.a || "")}</textarea>`, lower3: o("a", t.a, "Name") + o("b", t.b, "Role, like Host or CEO of ..."), ring: o("a", t.a, "Percent, like 73%") + o("b", t.b, "What it means"), bars: o("a", t.a, "Title (optional)") + a(5, "Name: number"), timeline: o("a", t.a, "Title (optional)") + a(5, "Year: what happened"), post: o("a", t.a, "Name") + `<div class="grid2">${o("b", t.b, "@handle")}${o("n", t.n, "Likes, like 12.4K")}</div><textarea data-cf="body" rows="3" placeholder="What the post says" spellcheck="true">${ze(t.body || "")}</textarea>`, chat: a(6, "Message. Start with > for your side") + '<p class="note">Start a message with &gt; to put it on the right, in your colour.</p>', search: o("a", t.a, "What gets typed"), film: o("a", t.a, "Title") + o("b", t.b, "Small line under it (optional)"), define: o("a", t.a, "Word") + `<div class="grid2">${o("pron", t.pron, "Say it: /\u02C8w\u025C\u02D0d/")}${o("pos", t.pos, "noun, verb\u2026")}</div><textarea data-cf="b" rows="3" placeholder="What it means" spellcheck="true">${ze(t.b || "")}</textarea><button class="wide sm" data-s="lookup">Fill it in for me</button>` }[t.tpl] || "", i = ([r, l]) => `<button data-v="${r}" class="${t.tpl === r ? "on" : ""}"><img alt="" data-cthumb="${r}"><span>${l}</span></button>`;
  return `<div class="lbl">Card <span class="muted">\xB7 premium</span></div><div class="card-tpls thumbs" data-cg="tpl">${gn.filter((r) => lo.includes(r[0])).map(i).join("")}</div>
    <details class="am-fold" ${lo.includes(t.tpl) ? "" : "open"}><summary>Classic cards</summary><div class="card-tpls thumbs" data-cg="tpl">${gn.filter((r) => !lo.includes(r[0])).map(i).join("")}</div></details>
    <div class="card-fields">${s}</div>
    ${lo.includes(t.tpl) ? (() => {
    let r = og[t.tpl] || ["Title font", "Small text font", "Starred words font"], l = (c, d, f) => `<div class="field"><label>${c}</label><select data-cfont="${d}">${St.map(([u]) => `<option ${u === (t[d] || f) ? "selected" : ""}>${u}</option>`).join("")}</select></div>`;
    return `<div class="lbl">Fonts</div>${r[0] ? l(r[0], "font", "Inter Semibold") : ""}${r[1] ? l(r[1], "font2", "Inter Medium") : ""}${r[2] ? l(r[2], "accFont", "Instrument Serif") : ""}`;
  })() : ""}
    <div class="lbl">Background</div><div class="seg" data-cg="bg">${Ff.map(([r, l]) => `<button data-v="${r}" class="${(t.bg || "solid") === r ? "on" : ""}">${l}</button>`).join("")}</div>
    <div class="lbl">Colours</div><div class="card-themes" data-cg="theme">${Object.entries(Ka).map(([r, l]) => `<button data-v="${r}" class="${(t.theme || "dark") === r ? "on" : ""}" title="${l.name}"><i style="background:${l.bg};color:${l.fg}">Aa<b style="background:${l.acc}"></b></i>${l.name}</button>`).join("")}</div>
    ${t.theme === "brand" ? `<div class="brand-row"><label><input type="color" data-bk="bg" value="${Ge.bg}">Background</label><label><input type="color" data-bk="fg" value="${Ge.fg}">Text</label><label><input type="color" data-bk="acc" value="${Ge.acc}">Accent</label></div>
      <select id="brandFont"><option value="">Same font as captions</option>${St.map(([r]) => `<option ${r === Ge.font ? "selected" : ""}>${r}</option>`).join("")}</select>
      <button class="wide sm" data-s="brandCaps" style="margin-top:6px">Captions in these colours too</button>` : ""}
    ${(e.fit || "fill") === "fill" ? `<div class="ctl"><span>Hide captions while it shows</span><label class="toggle"><input type="checkbox" data-c="hideCaps" ${e.hideCaps !== false ? "checked" : ""}><i></i></label></div>` : ""}
    <div class="grid2" style="margin-top:8px"><button data-s="cardAll">These colours on all cards</button><button data-s="cardNew">Add another card</button></div>`;
}
function t1(e, t) {
  K0(e, t.card.theme), e.querySelectorAll("[data-cfont]").forEach((l) => {
    ra(l), l.onchange = () => {
      S(), t.card[l.dataset.cfont] = l.value, wt(l.value, false).then(() => {
        n.dirty = true;
      }), wt(l.value, true), n.dirty = true, L();
    };
  });
  let o = () => {
    t.name = Yi(t.card) || "Text card", n.dirty = true, g.dirty = true;
  };
  e.querySelectorAll("[data-cf],[data-ci]").forEach((l) => {
    let c = false;
    l.onkeydown = (d) => d.stopPropagation(), l.oninput = () => {
      if (c || (S(), c = true), l.dataset.cf) t.card[l.dataset.cf] = l.value;
      else {
        let d = t.card.items || (t.card.items = []);
        d[+l.dataset.ci] = l.value;
      }
      o();
    }, l.onchange = () => {
      c = false, t.card.items && (t.card.items = t.card.items.map((d) => d || "").filter((d, f, u) => d || f < u.length - 1)), L(), mt();
    };
  }), e.querySelectorAll("[data-cg]").forEach((l) => l.querySelectorAll("button").forEach((c) => c.onclick = () => {
    S();
    let d = l.dataset.cg, f = c.dataset.v;
    if (t.card[d] = f, d === "tpl" && (f === "list" || xa.includes(f)) && f !== "chapter" && !(t.card.items || []).length && (t.card.items = [t.card.a || "First point", t.card.b || "Second point"]), d === "tpl" && f === "chapter" && !t.card.n && (t.card.n = "1"), d === "tpl" && lo.includes(f)) {
      let u = cs[f] || {}, h = Va(t.card.a || "").trim(), p = { headline: "a", kinetic: "a", film: "a", search: "a", post: "body" }[f];
      for (let m of ["a", "b", "sub", "n", "body"]) m !== p && (u[m] != null ? t.card[m] = u[m] : delete t.card[m]);
      p && (t.card[p] = h || u[p]), ["bars", "timeline", "chat"].includes(f) && (t.card.items = u.items.slice()), t.fit = "fill", f === "lower3" && (t.in = "none", t.out = "none", t.hideCaps = false);
    }
    if (d === "tpl" && xa.includes(f) && (t.fit = "fill", !["studio", "brand"].includes(t.card.theme) && (t.card.theme || "dark") === "dark" && (t.card.theme = "studio")), d === "tpl") {
      let [u, h] = Ti[f];
      t.dur = G(t.dur, u, h), f === "define" && ((t.fit || "fill") === "fill" && (t.fit = "card"), t.card.bg = t.card.bg || "blur", t.in = "ios", t.out = "ios");
    }
    o(), L(), ie(), mt();
  }));
  let a = e.querySelector('[data-c="hideCaps"]');
  a && (a.onchange = () => {
    S(), t.hideCaps = a.checked, n.dirty = true, L();
  }), e.querySelector('[data-s="cardAll"]').onclick = () => {
    S(), n.broll.forEach((l) => {
      l.card && (l.card.theme = t.card.theme);
    }), n.dirty = true, g.dirty = true, L(), mt(), P("Same colours on every text card.");
  }, e.querySelector('[data-s="cardNew"]').onclick = hc, e.querySelectorAll("[data-bk]").forEach((l) => {
    l.oninput = () => {
      Ge[l.dataset.bk] = l.value, Ci(Ge), n.dirty = true, g.dirty = true;
    }, l.onchange = () => {
      localStorage.setItem("gc:brand", JSON.stringify(Ge)), mt();
    };
  });
  let s = e.querySelector("#brandFont");
  s && (ra(s), s.onchange = () => {
    Ge.font = s.value, Ci(Ge), localStorage.setItem("gc:brand", JSON.stringify(Ge)), s.value && wt(s.value).then(() => {
      n.dirty = true;
    }), n.dirty = true, g.dirty = true;
  });
  let i = e.querySelector('[data-s="brandCaps"]');
  i && (i.onclick = () => {
    S(), Object.assign(n.style, { accentColor: Ge.acc, accentBoxColor: Ge.acc }), Ge.font && (n.style.font = Ge.font), n.presetId = null, Pe({ style: true }), P("Captions use your colours now.");
  });
  let r = e.querySelector('[data-s="lookup"]');
  r && (r.onclick = async () => {
    if (!t.card.a) return P("Type the word first.");
    r.disabled = true, r.textContent = "Looking it up\u2026";
    let l = await t0(t.card.a);
    if (r.disabled = false, r.textContent = "Fill it in for me", !l) return P("Could not look that up. Check your internet, or type it in.");
    S(), Object.assign(t.card, l), t.name = Yi(t.card), n.dirty = true, g.dirty = true, L(), ie();
  });
}
function o1(e, t) {
  let o = Jt(t), a = b0("broll", [["br", t.kind === "zoom" ? "Zoom" : t.group ? "Group" : t.icon ? t.icon.kind === "callout" ? "Call-out" : t.icon.kind === "mark" ? "Highlight" : "Icon" : t.kind === "text" ? "Text" : t.react ? "Reaction" : "B-roll"], ["anim", "Animation"], ...t.kind === "zoom" || t.react ? [] : [["kf", "Keyframes" + (t.kf && t.kf.length ? " \u25C6" : "")]]]), s = t.kind === "video" && o && o.dur && !t.react ? Math.min(6e4, o.dur - (t.srcIn || 0)) : 15e3, i = `<div class="insp-head"><b title="${ze(t.name)}">${ze(t.name)}</b><span class="mono muted">${(t.dur / 1e3).toFixed(1)}s</span></div>`, r = "";
  a.cur === "br" && t.react ? r = (o ? "" : '<p class="note" style="color:#ffb35c">This clip needs to be found again. Add it again from the Media tab.</p>') + H1(t) : t.kind === "zoom" ? r = Mm(t) : a.cur === "kf" ? r = ag(t) : a.cur === "br" && t.group ? r = vm(t) : a.cur === "br" && t.icon ? r = lm(t) : a.cur === "br" && t.kind === "text" ? r = Cm(t) + pm(t) + mm(t) + '<div class="grid2" style="margin-top:10px"><button data-s="here">Move to playhead</button><button data-s="dup">Duplicate</button></div>' : a.cur === "br" ? r = `
    ${o ? "" : '<p class="note" style="color:#ffb35c">This file needs to be found again. Use Import B-roll in the Media tab with the same file.</p>'}
    <div class="lbl">Style</div>
    <div class="fit-grid" data-g="fit">${Vr.map(([f, u, h]) => `<button data-v="${f}" class="${(t.fit || "fill") === f ? "on" : ""}"><svg viewBox="0 0 24 24">${h}</svg>${u}</button>`).join("")}</div>
    ${o && o.w > o.h * 1.15 && (t.fit || "fill") === "fill" ? '<p class="note">This picture is wide. "Fit, blurred" or "Card" keeps all of it in view.</p>' : ""}
    ${t.fit === "card" ? `<div class="seg" data-g="cardpos" style="margin-top:6px"><button data-v="up" class="${t.pip.y < 0.5 ? "on" : ""}">Higher</button><button data-v="mid" class="${t.pip.y >= 0.5 ? "on" : ""}">Middle</button></div>` : ""}
    ${t.fit === "pip" ? `<div class="lbl">Position <span class="muted">(or drag it in the preview)</span></div>
      <div class="seg wmpos" data-g="spot">${[["tl", "\u2196"], ["tr", "\u2197"], ["mid", "\u2022"], ["bl", "\u2199"], ["br", "\u2198"]].map(([f, u]) => `<button data-v="${f}">${u}</button>`).join("")}</div>
      <div class="field"><label>Size <b>${Math.round(t.pip.w * 100)}%</b></label><input type="range" data-r="pipw" min="0.2" max="0.9" step="0.01" value="${t.pip.w}"></div>` : ""}
    <div class="field"><label>Length <b>${(t.dur / 1e3).toFixed(1)}s</b></label><input type="range" data-r="dur" min="0.5" max="${(s / 1e3).toFixed(1)}" step="0.1" value="${(t.dur / 1e3).toFixed(1)}"></div>
    ${t.kind === "card" ? "" : t.kind === "image" ? `<div class="ctl"><span>Slow zoom on the picture</span><label class="toggle"><input type="checkbox" data-c="kb" ${t.kb ? "checked" : ""}><i></i></label></div>` : '<p class="note">B-roll clips play without their own sound.</p>'}
    <div class="grid2" style="margin-top:10px"><button data-s="here">Move to playhead</button><button data-s="dup">Duplicate</button></div>
    ${t.kind === "card" ? e1(t) : ""}` : r = `
    <div class="lbl">In</div><div class="anim-grid" data-g="in">${Ur.map(([f, u]) => `<button data-v="${f}" class="${t.in === f ? "on" : ""}"><svg viewBox="0 0 24 24">${Kr[f]}</svg>${u}</button>`).join("")}</div>
    <div class="lbl">Out</div><div class="anim-grid" data-g="out">${Ur.map(([f, u]) => `<button data-v="${f}" class="${t.out === f ? "on" : ""}"><svg viewBox="0 0 24 24">${Kr[f]}</svg>${u}</button>`).join("")}</div>
    <div class="field"><label>Speed <b>${(t.ms / 1e3).toFixed(2)}s</b></label><input type="range" data-r="ms" min="0.15" max="1" step="0.01" value="${t.ms / 1e3}"></div>
    <button class="wide" data-s="animAll">Same animation on all B-roll</button>`, a.cur === "br" && t.pip && t.kind !== "zoom" && !t.react && t.kind !== "text" && (t.fit === "free" || t.fit === "pip") && (r = r + op(false)), a.cur === "br" && !t.react && (r = `<div class="sfx-wrap">${Nn(t.sfx, Zo("item", t))}</div>` + r), e.innerHTML = `<div class="insp-seg">${i}${a.html}<div class="pbody">${r}</div>
    <div class="pfoot"><button data-s="play"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>Preview</button><button data-s="del" class="danger"><svg viewBox="0 0 24 24"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>Delete</button></div></div>`, v0(e, "broll"), jn(e, () => t.sfx || null, (f) => {
    f ? t.sfx = f : delete t.sfx;
  });
  let l = () => {
    n.dirty = true, g.dirty = true, L(), ie();
  };
  e.querySelectorAll("[data-g]").forEach((f) => f.querySelectorAll("button").forEach((u) => u.onclick = () => {
    S();
    let h = f.dataset.g, p = u.dataset.v;
    if (h === "cardpos") t.pip.y = p === "up" ? 0.3 : 0.5;
    else if (h === "fit") t.fit = p;
    else if (h === "spot") {
      let [m, y] = Xr[p];
      t.pip.x = m, t.pip.y = y;
    } else t[h] = p;
    l(), (h === "in" || h === "out") && ql(t, h);
  })), e.querySelectorAll("[data-r]").forEach((f) => {
    let u = false;
    f.oninput = () => {
      u || (S(), u = true);
      let h = +f.value, p = f.dataset.r;
      p === "pipw" ? t.pip.w = h : p === "dur" ? t.dur = Math.round(Math.min(h * 1e3, xe() - ye(t))) : p === "ms" && (t.ms = Math.round(h * 1e3)), f.previousElementSibling.querySelector("b").textContent = p === "pipw" ? Math.round(h * 100) + "%" : p === "ms" ? h.toFixed(2) + "s" : h.toFixed(1) + "s", n.dirty = true, g.dirty = true;
    }, f.onchange = () => {
      u = false, L();
    };
  });
  let c = e.querySelector('[data-c="kb"]');
  c && (c.onchange = () => {
    S(), t.kb = c.checked, l();
  });
  let d = (f) => e.querySelector(f);
  d('[data-s="here"]') && (d('[data-s="here"]').onclick = () => {
    S();
    let f = Math.min(pe(n.segs, le()), Math.max(0, xe() - t.dur));
    t.t = Xe(n.segs, f), l();
  }), d('[data-s="dup"]') && (d('[data-s="dup"]').onclick = () => {
    S();
    let f = zt(), u = Math.min(ye(t) + t.dur, Math.max(0, xe() - t.dur));
    t.kind !== "card" && (n.bfiles[f] = n.bfiles[t.id]), n.broll.push({ ...JSON.parse(JSON.stringify(t)), id: f, t: Xe(n.segs, u) }), Ve(f), l();
  }), d('[data-s="animAll"]') && (d('[data-s="animAll"]').onclick = () => {
    S(), n.broll.forEach((f) => {
      f.in = t.in, f.out = t.out, f.ms = t.ms;
    }), l(), P("Same animation on every B-roll.");
  }), t.kind === "card" && e.querySelector(".card-fields") && t1(e, t), t.react && e.querySelector("[data-rg]") && D1(e, t), t.kind === "zoom" && e.querySelector("#zmZ") && Sm(e, t), e.querySelector("[data-kfed]") && ng(e, t), ap(e), t.group && e.querySelector("[data-gs]") && wm(e, t), t.icon && (e.querySelector(".icon-grid") || e.querySelector("#coText") || e.querySelector("[data-mks]")) && dm(e, t), t.kind === "text" && e.querySelector("#txStr") && (Tm(e, t), hm(e, t), gm(e, t)), d('[data-s="play"]').onclick = () => ql(t, "in"), d('[data-s="del"]').onclick = () => qn(t.id);
}
function ql(e, t) {
  if (!n.media) return;
  n.media.pause();
  let o = ye(e), a = t === "out" ? Math.max(o, o + e.dur - (e.ms || 380) - 900) : Math.max(0, o - 600);
  Re(a), n.media.play();
  let s = t === "out" ? o + e.dur + 500 : Math.min(o + e.dur + 300, o + (e.ms || 380) + 1500), i = () => {
    !n.media || n.media.paused || (pe(n.segs, le()) >= s ? n.media.pause() : setTimeout(i, 50));
  };
  setTimeout(i, 50);
}
var a1 = { board: '<rect x="3" y="4" width="12" height="9" rx="1"/><circle cx="18.5" cy="8" r="2"/><path d="M18.5 10v6M16 20l2.5-4 2.5 4M6 8h6"/>', none: '<path d="M5 12h14"/>', push: '<path d="M4 9V4h5M20 15v5h-5M4 4l6 6M20 20l-6-6"/>', pull: '<path d="M9 4v5H4M15 20v-5h5M9 9L4 4M15 15l5 5"/>', panL: '<path d="M19 12H5m0 0l5-5m-5 5l5 5"/>', panR: '<path d="M5 12h14m0 0l-5-5m5 5l-5 5"/>', drift: '<path d="M3 14c3-6 6 2 9-2s6-4 9 0"/>', follow: '<circle cx="12" cy="9" r="3.5"/><path d="M5 20c1.5-4 4-5.5 7-5.5s5.5 1.5 7 5.5M2 6V2h4M22 6V2h-4M2 18v4h4M22 18v4h-4"/>' }, jo = (e) => (e > 0 ? "+" : "") + (+e).toFixed(1) + " dB";
function Co(e, t, o, a, s) {
  return `<div class="vrow" data-vol="${t}"><div class="vtop"><span>${e}</span><b>${a ? "Muted" : jo(o)}</b>${a != null ? `<button class="tbtn mute ${a ? "on" : ""}" data-mute="${t}" title="${a ? "Turn on" : "Mute"}"><svg viewBox="0 0 24 24">${a ? '<path d="M4 9h4l5-4v14l-5-4H4zM17 9l5 6M22 9l-5 6"/>' : '<path d="M4 9h4l5-4v14l-5-4H4zM16.5 8.5a5 5 0 010 7M19.5 5.5a9 9 0 010 13"/>'}</svg></button>` : ""}</div>
    <input type="range" min="-40" max="30" step="0.5" value="${o}" ${a ? "disabled" : ""} title="Double-click to reset">${s ? `<p class="note">${s}</p>` : ""}</div>`;
}
function Sr(e, t, o) {
  e.querySelectorAll("[data-vol]").forEach((a) => {
    let s = a.dataset.vol, i = a.querySelector("input"), r = a.querySelector("b"), l = false;
    i.oninput = () => {
      l || (S(), l = true), o(s, +i.value), r.textContent = jo(+i.value), Wt(true), g.dirty = true;
    }, i.onchange = () => {
      l = false, L();
    }, i.ondblclick = () => {
      S(), o(s, 0), i.value = 0, r.textContent = jo(0), Wt(true), L(), g.dirty = true;
    };
  }), e.querySelectorAll("[data-mute]").forEach((a) => a.onclick = () => {
    S();
    let s = a.dataset.mute;
    s === "cam" ? n.mix.camMute = !n.mix.camMute : s === "mic" && (n.mix.micMute = !n.mix.micMute), Wt(true), L(), g.dirty = true, ie();
  });
}
function Fc() {
  let e = n.mix;
  return xg() + `<div class="lbl">Loudness</div>
    <div class="ctl"><span>Normalize loudness ${e.norm ? `<b class="muted">${jo(e.normDb)}</b>` : ""}</span><label class="toggle"><input type="checkbox" data-a="norm" ${e.norm ? "checked" : ""}><i></i></label></div>
    <p class="note">Brings your voice up to a full, even level, the way TikTok and Reels voices sound. A limiter stops it from crackling.</p>
    <div class="grid2"><div class="field"><label>Fade in <b>${e.fadeIn.toFixed(1)}s</b></label><input type="range" data-a="fadeIn" min="0" max="3" step="0.1" value="${e.fadeIn}"></div>
    <div class="field"><label>Fade out <b>${e.fadeOut.toFixed(1)}s</b></label><input type="range" data-a="fadeOut" min="0" max="3" step="0.1" value="${e.fadeOut}"></div></div>`;
}
function Ac(e) {
  let t = e.querySelector('[data-a="norm"]');
  t && (t.onchange = () => {
    t.checked ? v1() : (S(), n.mix.norm = false, Wt(true), L(), ie());
  }), e.querySelectorAll('[data-a="fadeIn"],[data-a="fadeOut"]').forEach((o) => {
    let a = false;
    o.oninput = () => {
      a || (S(), a = true), n.mix[o.dataset.a] = +o.value, o.previousElementSibling.querySelector("b").textContent = (+o.value).toFixed(1) + "s", Wt(true);
    }, o.onchange = () => {
      a = false, L();
    };
  });
}
function b0(e, t) {
  let o = t.some(([a]) => a === n.ptab[e]) ? n.ptab[e] : t[0][0];
  return { cur: o, html: `<div class="ptabs">${t.map(([a, s]) => `<button data-pt="${a}" class="${a === o ? "on" : ""}">${s}</button>`).join("")}</div>` };
}
function v0(e, t) {
  e.querySelectorAll("[data-pt]").forEach((o) => o.onclick = () => {
    n.ptab[t] = o.dataset.pt, ie();
  });
}
function n1() {
  let e = n.segs[n.selSeg];
  if (!e || n.isAudio) return "";
  if (n.selSeg === 0) return '<div class="lbl">Transition</div><p class="note">The first clip has no cut before it. Pick the next clip to add a transition.</p>';
  let t = e.tr || { type: "none", ms: 500 };
  return `<div class="lbl">Transition into this clip</div><div class="tr-grid">${bi.map(([o, a]) => `<button data-tr="${o}" class="${(t.type || "none") === o ? "on" : ""}"><svg viewBox="0 0 24 24">${nf[o] || ""}</svg>${a}</button>`).join("")}</div>
    ${t.type && t.type !== "none" ? `<div class="field"><label>Length <b>${((t.ms || 500) / 1e3).toFixed(2)}s</b></label><input type="range" id="trMs" min="200" max="1400" step="20" value="${t.ms || 500}"></div>` : ""}
    ${t.type && t.type !== "none" ? `<div class="sfx-wrap tr-sfx">${Nn(t.sfx, Zo("transition", t.type))}</div>` : ""}
    <button class="wide sm" id="trAll">${t.type && t.type !== "none" ? "Use this on every cut" : "Clear every cut"}</button>`;
}
function s1(e) {
  let t = n.segs[n.selSeg];
  if (!t) return;
  let o = e.querySelector(".tr-sfx");
  o && jn(o, () => t.tr && t.tr.sfx || null, (i) => {
    t.tr && (i ? t.tr.sfx = i : delete t.tr.sfx);
  }), e.querySelectorAll("[data-tr]").forEach((i) => i.onclick = () => {
    if (Oe("vid")) return;
    S();
    let r = i.dataset.tr;
    r === "none" ? delete t.tr : t.tr = { type: r, ms: t.tr && t.tr.ms || 500 }, n.dirty = true, g.dirty = true, L(), ie();
    let l = pe(n.segs, t.start);
    Re(Math.max(0, l - 900)), n.media && n.media.paused && $t();
  });
  let a = e.querySelector("#trMs");
  a && (a.oninput = () => {
    a._p || (S(), a._p = true), t.tr.ms = +a.value, a.previousElementSibling.querySelector("b").textContent = (t.tr.ms / 1e3).toFixed(2) + "s", n.dirty = true;
  }, a.onchange = () => {
    a._p = false, L();
  });
  let s = e.querySelector("#trAll");
  s && (s.onclick = () => {
    if (Oe("vid")) return;
    S();
    let i = t.tr;
    n.segs.forEach((r, l) => {
      l !== 0 && (i ? r.tr = { ...i } : delete r.tr);
    }), n.dirty = true, g.dirty = true, L(), ie(), P(i ? `${bi.find((r) => r[0] === i.type)[1]} on every cut.` : "Cleared.");
  });
}
function i1(e) {
  let t = n.segs[n.selSeg], o = t.fx || { move: "none" }, a = xo[o.move] || xo.none, s = t.kf ? t.kf.length : 0, i = $a(t, G(le(), t.start, t.end)), r = n.mix, l = !!(n.ext && n.extFile), c = b0("clip", n.isAudio ? [["audio", "Audio"]] : [["video", "Video"], ["audio", "Audio"], ["anim", "Animation"]]), d = `<div class="insp-head"><b>${n.clips.length > 1 ? "Video " + (ct(t.start) + 1) + " \xB7 " : ""}Clip ${n.selSeg + 1} <span class="muted">of ${n.segs.length}</span></b><span class="mono muted">${it(t.end - t.start)}</span></div>`, f = "";
  c.cur === "video" ? f = `
    <div class="lbl">Shot</div>
    <div class="shots-row">${pa.map((h) => `<button data-shot="${h}" class="${(t.shot || "full") === h ? "on" : ""}" ${h !== "full" && !n.shots[h] ? 'disabled title="Set this shot in the Framing tab"' : ""}>${Po[h]}</button>`).join("")}</div>
    <div class="lbl">Position and scale ${s ? `<span class="muted">\xB7 ${s} keyframe${s > 1 ? "s" : ""}</span>` : '<span class="muted">(or drag the video, scroll to zoom)</span>'}</div>
    <div class="kf-bar">
      <button class="tbtn" data-kf="prev" title="Previous keyframe"><svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg></button>
      <button class="kf-add" data-kf="add" title="Add keyframe at playhead|Alt+K. After the first one, moving or zooming the video adds keyframes for you"><svg viewBox="0 0 24 24"><path d="M12 3l9 9-9 9-9-9z"/></svg><span>Keyframe</span></button>
      <button class="tbtn" data-kf="next" title="Next keyframe"><svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></button>
      <button class="tbtn" data-kf="del" title="Delete this keyframe"><svg viewBox="0 0 24 24"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg></button>
    </div>
    <div class="field kf-ease ${s ? "" : "hidden"}"><label>Glide to next keyframe</label><select data-kf="ease">${Object.entries(Or).map(([h, p]) => `<option value="${h}">${p}</option>`).join("")}</select></div>
    <div class="field"><label>Scale <b>${Math.round(i.z * 100)}%</b></label><input type="range" data-adj="z" min="0.5" max="3" step="0.01" value="${i.z}"></div>
    <div class="field"><label>Position X</label><input type="range" data-adj="x" min="-0.6" max="0.6" step="0.005" value="${i.x}"></div>
    <div class="field"><label>Position Y</label><input type="range" data-adj="y" min="-0.6" max="0.6" step="0.005" value="${i.y}"></div>
    <button class="wide" data-s="resetAdj">${s ? "Remove keyframes and framing" : "Reset"}</button>` : c.cur === "audio" ? f = `
    ${r.compound ? Co("Compound volume", "comp", r.compDb, null, "Sits on top of everything below, so you can push past +20 dB.") : ""}
    ${Co("This clip", "clip", t.vol || 0, null)}
    <div class="lbl">Tracks</div>
    ${n.isAudio ? "" : Co(l ? "Camera sound" : "Sound", "cam", r.camDb, r.camMute)}
    ${l ? Co("Mic", "mic", r.micDb, r.micMute) : ""}
    ${l ? Co("Mic in this clip", "mvol", t.mvol || 0, null) : ""}
    ${t.grp && n.grps && n.grps[t.grp] ? Sg(t) : ""}
    ${Fc()}
    <div class="grid2" style="margin-top:8px"><button data-s="volAll">Clip volume on all clips</button><button data-s="comp">${r.compound ? "Ungroup (Alt+Shift+G)" : "Compound clip (Alt+G)"}</button></div>` : f = `
    <div class="lbl">Zoom presets</div>
    <div class="zp-grid">${li.map((h) => `<button data-zp="${h.id}" title="${h.name}|${h.at === "here" ? "Starts at the playhead" : "Across the whole clip"}"><svg viewBox="0 0 24 24"><path d="${h.icon}"/></svg><span>${h.name}</span></button>`).join("")}</div>
    <div class="lbl">Movement</div>
    <div class="moves">${Object.entries(xo).map(([h, p]) => `<button class="mv${o.move === h || h === "none" && !t.fx ? " on" : ""}" data-m="${h}"><svg viewBox="0 0 24 24">${a1[h]}</svg>${p.name}</button>`).join("")}</div>
    ${o.move && o.move !== "none" ? `<div class="field"><label>Strength <b id="mvAmtV">${Math.round((o.amt ?? a.amt) * 100)}%</b></label><input type="range" id="mvAmt" min="0.02" max="${o.move === "follow" ? 0.4 : 0.25}" step="0.01" value="${o.amt ?? a.amt}"></div>` : ""}
    <p class="note">${o.move === "board" ? "For when you teach at the board. A wider frame that slides with your whole body, even when your back is turned. Drag the video to set your framing." : o.move === "follow" ? "Keeps you in frame as you move, even when you turn to the board. Drag the video to set your framing." : "Split the clip (Ctrl+B) to give each part its own movement."}</p>
    <button class="wide" data-s="all">Same movement on all clips</button>`, e.innerHTML = `<div class="insp-seg">${d}${c.html}<div class="pbody">${f}</div>
    <div class="pfoot"><button data-s="repl" title="Replace clip|Swap in another version of this video. Captions, cuts, B-roll and audio stay where they are."><svg viewBox="0 0 24 24"><path d="M4 8h12l-3-3M20 16H8l3 3"/></svg>Replace</button><button data-s="split" title="Split at playhead|Ctrl+B"><svg viewBox="0 0 24 24"><path d="M12 3v18M6 8l-3 4 3 4M18 8l3 4-3 4"/></svg>Split</button><button data-s="del" class="danger" title="Delete clip|Delete"><svg viewBox="0 0 24 24"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>Delete</button></div></div>`, v0(e, "clip");
  let u = (h) => e.querySelector(h);
  if (u('[data-s="split"]').onclick = Pa, u('[data-s="del"]').onclick = Zs, u('[data-s="repl"]').onclick = () => wc(ct(n.segs[n.selSeg].start)), c.cur === "video") e.querySelectorAll("[data-shot]").forEach((h) => h.onclick = () => {
    S();
    let p = n.segs[n.selSeg];
    p.shot = h.dataset.shot === "full" ? void 0 : h.dataset.shot, n.dirty = true, Pe({ timing: true });
  }), e.querySelectorAll("[data-adj]").forEach((h) => {
    let p = false;
    h.oninput = () => {
      p || (S(), p = true);
      let m = n.segs[n.selSeg];
      Xl(m, G(le(), m.start, m.end), { [h.dataset.adj]: +h.value }), h.dataset.adj === "z" && (h.previousElementSibling.querySelector("b").textContent = Math.round(h.value * 100) + "%"), n.dirty = true, g.dirty = true;
    }, h.onchange = () => {
      p = false, L();
    };
  }), u('[data-s="resetAdj"]').onclick = () => {
    S(), delete n.segs[n.selSeg].adj, delete n.segs[n.selSeg].kf, n.dirty = true, Pe({ timing: true });
  }, e.querySelectorAll("[data-kf]").forEach((h) => {
    let p = n.segs[n.selSeg], m = h.dataset.kf;
    if (m === "ease") {
      h.onchange = () => {
        let y = Xu(p);
        y < 0 || (S(), p.kf[y].ease = h.value, n.dirty = true, L());
      };
      return;
    }
    h.onclick = () => uc(m);
  }), Ju(true);
  else if (c.cur === "audio") {
    Sr(e, null, (h, p) => {
      if (h === "clip") n.segs[n.selSeg].vol = p;
      else if (h === "mvol") n.segs[n.selSeg].mvol = p;
      else if (h === "grp") {
        let m = n.segs[n.selSeg].grp;
        m && (n.grps[m].db = p);
      } else h === "cam" ? n.mix.camDb = p : h === "mic" ? n.mix.micDb = p : h === "comp" && (n.mix.compDb = p);
    });
    {
      let h = e.querySelector('[data-comp="break"]');
      h && (h.onclick = () => lp(n.segs[n.selSeg].grp));
    }
    Ac(e), u('[data-s="volAll"]').onclick = () => {
      S();
      let h = n.segs[n.selSeg].vol || 0;
      n.segs.forEach((p) => {
        p.vol = h;
      }), Wt(true), L(), g.dirty = true, P(`Every clip at ${jo(h)}.`);
    }, u('[data-s="comp"]').onclick = () => Ps(!n.mix.compound);
  } else {
    e.querySelectorAll("[data-zp]").forEach((p) => p.onclick = () => w0(p.dataset.zp)), e.querySelectorAll("[data-m]").forEach((p) => p.onclick = async () => {
      let m = p.dataset.m;
      if ((m === "follow" || m === "board") && !(n.track && n.track.v === 2) && !await wu()) return;
      S();
      let y = n.segs[n.selSeg];
      y.fx = m === "none" ? void 0 : { move: m, amt: xo[m].amt }, n.dirty = true, Pe({ timing: true }), n.media && n.media.paused && gt(y.start + 1);
    });
    let h = u("#mvAmt");
    if (h) {
      let p = false;
      h.oninput = () => {
        p || (S(), p = true), n.segs[n.selSeg].fx = { ...n.segs[n.selSeg].fx, amt: +h.value }, u("#mvAmtV").textContent = Math.round(h.value * 100) + "%", n.dirty = true, g.dirty = true;
      }, h.onchange = () => {
        p = false, L();
      };
    }
    u('[data-s="all"]').onclick = () => {
      S();
      let p = n.segs[n.selSeg].fx;
      n.segs.forEach((m) => {
        m.fx = p ? { ...p } : void 0;
      }), Pe({ timing: true }), P("Same movement on every clip.");
    };
  }
}
function w0(e) {
  let t = n.selSeg >= 0 ? n.selSeg : rt(n.segs, le()), o = n.segs[t];
  if (!o) return P("Click a clip on the timeline first.");
  S(), fh(o, e, G(le(), o.start, o.end)), n.selSeg !== t && io(t), n.ptab.clip = "anim", n.dirty = true, Pe({ timing: true }), ie();
  let a = o.kf[0];
  n.media && (n.media.pause(), gt(Math.max(o.start, a.t - 600)), n.media.play());
}
function r1(e) {
  let t = n.mix, o = za((He.clip() || n.clips[0]).id);
  e.innerHTML = `<div class="insp-seg"><div class="insp-head"><b>${ze(n.ext.name)}</b><span class="lock">Locked to video</span></div>
    ${n.extFile ? "" : '<p class="note" style="color:#ffb35c">This file needs to be found again. Use the Audio tab.</p>'}
    <div class="pbody">
    ${Co("Mic volume", "mic", t.micDb, t.micMute)}
    ${Co("Camera sound", "cam", t.camDb, t.camMute, "Usually off when you have a mic. Turn it on to blend some room sound.")}
    ${t.compound ? Co("Compound volume", "comp", t.compDb, null) : ""}
    ${Fc()}
    <div class="lbl">Sync</div>
    <p class="note">Mic starts ${o >= 0 ? (o / 1e3).toFixed(3) + " s before" : (-o / 1e3).toFixed(3) + " s after"} ${n.clips.length > 1 ? "this clip" : "the video"}.</p>
    <div class="row nudge"><button data-n="-33">\u22121 frame</button><button data-n="-5">\u22125 ms</button><button data-n="5">+5 ms</button><button data-n="33">+1 frame</button></div>
    <div class="grid2"><button data-s="sync">Sync again</button><button data-s="comp">${t.compound ? "Ungroup" : "Compound clip"}</button></div>
    </div><div class="pfoot"><button data-s="rm" class="danger">Remove mic audio</button></div></div>`, Sr(e, null, (a, s) => {
    a === "cam" ? n.mix.camDb = s : a === "mic" ? n.mix.micDb = s : a === "comp" && (n.mix.compDb = s);
  }), Ac(e), e.querySelectorAll(".nudge button").forEach((a) => a.onclick = () => {
    let s = He.clip() || n.clips[0];
    qc(s.id, za(s.id) - +a.dataset.n), ie();
  }), e.querySelector('[data-s="sync"]').onclick = zs, e.querySelector('[data-s="comp"]').onclick = () => Ps(!n.mix.compound), e.querySelector('[data-s="rm"]').onclick = () => b("#extRemove").click();
}
function l1(e) {
  let t = n.out.aspect, o = n.isAudio ? null : $o("orig");
  e.innerHTML = `<div class="insp-seg"><div class="pbody">
    <div class="kv"><span>Name</span><b>${ze(En())}</b></div>
    <div class="kv"><span>Length</span><b class="mono">${it(xe())}</b></div>
    <div class="kv"><span>Videos</span><b>${n.clips.length}</b></div>
    <div class="kv"><span>Captions</span><b>${n.caps.length || "none yet"}</b></div>
    ${n.isAudio ? "" : `<div class="kv"><span>Exports at</span><b>${o.W}\xD7${o.H}</b></div>
    <div class="lbl">Frame</div>
    <div class="seg aspect2">${[["source", "Original"], ["9:16", "9:16"], ["4:5", "4:5"], ["1:1", "1:1"], ["16:9", "16:9"]].map(([a, s]) => `<button data-asp="${a}" class="${t === a ? "on" : ""}">${s}</button>`).join("")}</div>`}
    <div class="lbl">Sound</div>
    ${n.isAudio ? Co("Volume", "cam", n.mix.camDb, n.mix.camMute) : ""}
    ${Fc()}
    <p class="note" style="margin-top:14px">Click a clip, the mic track or a caption on the timeline to see its settings here.</p></div></div>`, e.querySelectorAll("[data-asp]").forEach((a) => a.onclick = () => {
    let s = document.querySelector(`#aspectSeg [data-v="${a.dataset.asp}"]`);
    s && s.click(), ie();
  }), Sr(e, null, (a, s) => {
    a === "cam" && (n.mix.camDb = s);
  }), Ac(e);
}
var c1 = ["#FFFFFF", "#111111", "#FFD400", "#F5B94A", "#22C55E", "#3B82F6", "#FF4D6D", "#A855F7", "#E8540F"];
function d1() {
  let e = Mt(), t = (o, a) => `<div class="icon-sw">${c1.map((s) => `<button data-gc="${o}" data-v="${s}" class="${String(a || "").toUpperCase() === s ? "on" : ""}" style="background:${s}"></button>`).join("")}<input type="color" data-gcc="${o}" value="${/^#[0-9a-f]{6}$/i.test(a || "") ? a : "#ffffff"}" title="Any colour"></div>`;
  return `<div class="grp-style"><p class="note" style="margin:2px 0 8px">Colour, font, size and looks now change <b>only these</b>. The Captions tab and the bar above the timeline do the same.</p>
    <div class="lbl">Text colour</div>${t("color", e.color)}
    <div class="lbl">Highlight colour</div>${t("accentColor", e.accentColor)}
    <div class="lbl">Gradient</div><div class="grad-pre">${gr.map(([o, a]) => `<button data-ggr="${o},${a}" style="background:linear-gradient(180deg,${o},${a})"></button>`).join("")}<button data-ggr="off" title="No gradient" style="background:#222;color:#aaa;font-size:11px">\xD7</button></div>
    <div class="lbl">Font</div><select id="gcFont">${St.map(([o]) => `<option ${o === e.font ? "selected" : ""}>${o}</option>`).join("")}</select>
    <div class="field"><label>Size <b>${Math.round(e.size)}</b></label><input type="range" id="gcSize" min="30" max="200" step="1" value="${e.size}"></div>
    <button class="wide sm" data-g="unstyle" style="margin-top:6px">Back to the main look</button>
    <div class="lbl">Sound</div><div class="grid2"><button data-gsx="on">Sound on these</button><button data-gsx="off">Silence these</button></div></div>`;
}
function f1(e) {
  let t = (s, i) => {
    let r = mo();
    r[s] = i, We(), n.dirty = true, g.dirty = true;
  };
  e.querySelectorAll("[data-gc]").forEach((s) => s.onclick = () => {
    S(), t(s.dataset.gc, s.dataset.v), s.dataset.gc === "accentColor" && t("accentBoxColor", s.dataset.v), L(), ie(), ht();
  }), e.querySelectorAll("[data-gcc]").forEach((s) => {
    s.oninput = () => {
      s._p || (S(), s._p = true), t(s.dataset.gcc, s.value);
    }, s.onchange = () => {
      s._p = false, L(), ie(), ht();
    };
  }), e.querySelectorAll("[data-ggr]").forEach((s) => s.onclick = () => {
    if (S(), s.dataset.ggr === "off") t("gradOn", false);
    else {
      let [i, r] = s.dataset.ggr.split(",");
      t("grad1", i), t("grad2", r), t("gradOn", true);
    }
    L(), ht();
  });
  let o = e.querySelector("#gcFont");
  ra(o), o.onchange = () => {
    S(), t("font", o.value), Bo({ ...n.style, font: o.value }).then(() => {
      We(), n.dirty = true;
    }), L(), ht();
  };
  let a = e.querySelector("#gcSize");
  a.oninput = () => {
    a._p || (S(), a._p = true), t("size", +a.value), a.previousElementSibling.querySelector("b").textContent = a.value;
  }, a.onchange = () => {
    a._p = false, L(), ht();
  }, e.querySelectorAll("[data-gsx]").forEach((s) => s.onclick = () => {
    S();
    let i = s.dataset.gsx === "on";
    for (let r of Ea() || []) i ? (r.sfx = { id: n.capSfx.id || "tick", db: n.capSfx.db ?? -10 }, delete r.sfxOff) : (delete r.sfx, r.sfxOff = true);
    i && n.capSfx.mode === "off" && (n.capSfx.mode = "picked"), g.dirty = true, n.dirty = true, L(), i && Sa({ id: n.capSfx.id || "tick", db: -6 }), P(i ? "Sound on the picked captions." : "Picked captions are silent.");
  }), e.querySelector('[data-g="unstyle"]').onclick = () => {
    S();
    for (let s of Ea() || []) delete s.style;
    We(), n.dirty = true, g.dirty = true, L(), ie(), ht();
  };
}
function ie() {
  u1();
  try {
    kg(b("#inspector"));
  } catch {
  }
  try {
    np(b("#inspector"), "insp");
  } catch {
  }
}
function u1() {
  typeof Ls == "function" && b("#myTools") && setTimeout(Ls, 0);
  let e = b("#inspector");
  if (qt().size && n.ext && !g.msel.caps.size) {
    let c = [...qt()].sort((p, m) => p - m), d = c.length, f = g.msel.segs.size, u = n.segs[c[0]], h = u && u.moff || 0;
    e.innerHTML = `<div class="insp-seg"><div class="insp-head"><b>${d > 1 ? d + " sound parts" : "Mic sound"}${f ? ` + ${f} clip${f > 1 ? "s" : ""}` : ""}</b><span class="mono muted">${h ? (h < 0 ? "later " : "earlier ") + (Math.abs(h) / 1e3).toFixed(3) + " s" : "original line-up"}</span></div>
      <p class="note">Drag the green sound piece left or right to line it up with your mouth. Hold Shift for small moves. If the sound drifts in the middle, split there (Ctrl+B) and line up each part.</p>
      <div class="nudge-row"><button data-sl="1">\u25C0 1 frame earlier</button><button data-sl="-1">1 frame later \u25B6</button></div>
      <div class="pfoot"><button data-sl="sync" ${n.extFile ? "" : "disabled"}>Line up by sound</button><button data-sl="split">Split here</button><button data-sl="reset" ${c.some((p) => n.segs[p] && n.segs[p].moff) ? "" : "disabled"}>Reset</button></div></div>`, e.querySelectorAll("[data-sl]").forEach((p) => p.onclick = () => {
      let m = p.dataset.sl;
      m === "sync" ? fp(c) : m === "split" ? Pa() : m === "reset" ? (S(), c.forEach((y) => n.segs[y] && delete n.segs[y].moff), ai()) : nr(c, +m * 1e3 / 30);
    });
    return;
  }
  if (_s() > 1) {
    let c = g.msel.segs.size, d = g.msel.caps.size, f = [...g.msel.segs].map((m) => n.segs[m]).filter(Boolean), u = f.reduce((m, y) => m + y.end - y.start, 0);
    e.innerHTML = `<div class="insp-seg"><div class="insp-head"><b>${[c ? `${c} clip${c > 1 ? "s" : ""}` : "", d ? `${d} caption${d > 1 ? "s" : ""}` : ""].filter(Boolean).join(" \xB7 ")}</b>${c ? `<span class="mono muted">${it(u)}</span>` : ""}</div>
      ${c && !n.isAudio ? `<div class="lbl">Shot for all</div><div class="shots-row">${pa.map((m) => `<button data-gshot="${m}" ${m !== "full" && !n.shots[m] ? "disabled" : ""}>${Po[m]}</button>`).join("")}</div>
      <div class="lbl">Movement for all</div><div class="moves">${Object.entries(xo).map(([m, y]) => `<button class="mv" data-gm="${m}">${y.name}</button>`).join("")}</div>
      <button class="wide" data-g="resetAdj">Reset framing on all</button>` : ""}
      ${c > 1 ? '<button class="primary wide" data-g="compound" style="margin-top:10px">\u29C9 Make a compound clip  \xB7  Ctrl+G</button><p class="note">They act as one clip with one volume on top, so you can still turn the sound up after merging.</p>' : ""}
      ${d && !c ? d1() + '<p class="note" style="margin-top:14px">Delete removes these captions from the screen. To cut what was said, use "Cut what they say".</p><button class="wide" data-g="cutWords">Cut what they say from the video</button>' : ""}
      <button class="wide" data-g="del" style="color:var(--red);margin-top:8px">Delete ${c ? "clips" : "captions"}</button>
      <p class="note" style="margin-top:12px">Shift-click picks a range. Ctrl-click adds or removes one. Esc clears.</p></div>`, e.querySelectorAll("[data-gshot]").forEach((m) => m.onclick = () => {
      S();
      let y = m.dataset.gshot;
      f.forEach((v) => {
        v.shot = y === "full" ? void 0 : y;
      }), n.dirty = true, g.dirty = true, L(), P(`${Po[y]} on ${f.length} clips.`);
    }), e.querySelectorAll("[data-gm]").forEach((m) => m.onclick = async () => {
      let y = m.dataset.gm;
      (y === "follow" || y === "board") && !(n.track && n.track.v === 2) && !await wu() || (S(), f.forEach((v) => {
        v.fx = y === "none" ? void 0 : { move: y, amt: xo[y].amt };
      }), n.dirty = true, g.dirty = true, L(), P(`${xo[y].name} on ${f.length} clips.`));
    });
    let h = e.querySelector('[data-g="resetAdj"]');
    h && (h.onclick = () => {
      S(), f.forEach((m) => {
        delete m.adj;
      }), n.dirty = true, g.dirty = true, L();
    });
    let p = e.querySelector('[data-g="cutWords"]');
    p && (p.onclick = () => {
      S();
      let m = n.segs;
      for (let y of g.msel.caps) {
        let v = n.caps[y];
        m = rn(m, v.words[0].start + n.offset, v.words[v.words.length - 1].end + n.offset);
      }
      if (!m.length) return ho(), P("That would cut the whole video.");
      n.segs = m, Pe({ cuts: true });
    }), e.querySelector('[data-g="del"]').onclick = Zs;
    {
      let m = e.querySelector('[data-g="compound"]');
      m && (m.onclick = rp);
    }
    d && !c && f1(e);
    return;
  }
  let t = b("#inspTitle");
  if (n.selMus && n.music) {
    t.textContent = "Music", Nm(e);
    return;
  }
  if (n.brSel.size > 1) {
    t.textContent = "Layers", e.innerHTML = `<div class="insp-seg"><div class="insp-head"><b>${n.brSel.size} layers picked</b></div>
      <p class="note">Group them to move, size and animate them as one. Then use the Animation tab on the group.</p>
      <button class="primary wide" data-ms="group">Group them  \xB7  Ctrl+G</button>
      <div class="grid2" style="margin-top:8px"><button data-ms="dup">Duplicate  \xB7  Ctrl+D</button><button data-ms="copy">Copy  \xB7  Ctrl+C</button></div>
      ${op(true)}
      <p class="note">Alt+drag them on the timeline or the video to leave copies behind.</p>
      <button class="wide" data-ms="del" style="color:var(--red);margin-top:8px">Delete them</button>
      <p class="note" style="margin-top:10px">Drag a box on the timeline, or Shift-click on the video or the timeline, to add or remove layers.</p></div>`, e.querySelector('[data-ms="group"]').onclick = yc, ap(e), e.querySelector('[data-ms="copy"]').onclick = () => or(), e.querySelector('[data-ms="dup"]').onclick = () => {
      or(true), id(Math.max(...Xt.brs.map((c) => ye(c) + c.dur)), true);
    }, e.querySelector('[data-ms="del"]').onclick = () => {
      S(), n.broll = n.broll.filter((c) => !n.brSel.has(c.id) || st(Ft(c))), n.brSel.clear(), n.selBr = null, g.dirty = true, n.dirty = true, L(), ie();
    };
    return;
  }
  let o = n.selBr && n.broll.find((c) => c.id === n.selBr);
  if (o) {
    t.textContent = o.kind === "zoom" ? "Zoom" : o.group ? "Group" : o.icon ? o.icon.kind === "callout" ? "Call-out" : o.icon.kind === "mark" ? "Highlight" : "Icon" : o.kind === "text" ? "Text" : o.kind === "card" ? "Text card" : "B-roll", o1(e, o);
    return;
  }
  if (n.selSeg >= 0 && n.segs[n.selSeg]) {
    t.textContent = n.mix.compound ? "Compound clip" : "Clip", i1(e), !n.isAudio && (e.querySelector('.ptabs [data-pt="video"].on') || e.querySelector("[data-shot]")) && (e.insertAdjacentHTML("beforeend", `<div class="insp-seg tr-sec"><button class="wide" id="zoomHere"><svg viewBox="0 0 24 24" style="width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2;vertical-align:-3px;margin-right:6px">${sa.zoom}</svg>Zoom to a spot here</button></div><div class="insp-seg tr-sec">${n1()}</div>`), s1(e), e.querySelector("#zoomHere").onclick = On);
    return;
  }
  if (n.selAud && n.ext) {
    t.textContent = "Audio", r1(e);
    return;
  }
  let a = n.caps[n.sel];
  if (!a) {
    t.textContent = "Details", l1(e), n.media && (e.insertAdjacentHTML("beforeend", _f()), Gf(e));
    return;
  }
  t.textContent = "Caption";
  let s = { prev: '<path d="M15 6l-6 6 6 6"/>', next: '<path d="M9 6l6 6-6 6"/>', split: '<path d="M12 3v18M6 8l-3 4 3 4M18 8l3 4-3 4"/>', merge: sa.mergeNext, mergeL: sa.mergePrev, book: sa.define, del: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>', ph: '<path d="M12 3v18"/><path d="M8 6h8"/>' }, i = { define: "define", split: "splitCap", merge: "mergeNext", mergePrev: "mergePrev", del: "delCap", prev: "prevCap", next: "nextCap" }, r = (c, d, f, u = "") => `<button class="ib ${u}" data-a="${c}"${i[c] ? ` data-tool="${i[c]}" draggable="true"` : ""} title="${f}${i[c] ? "  \xB7  drag to the timeline bar to keep it there" : ""}"><svg viewBox="0 0 24 24">${s[d]}</svg></button>`;
  e.innerHTML = `
    <div class="cap-top"><span><b>${n.sel + 1}</b><span class="muted"> / ${n.caps.length}</span></span><span class="mono muted">${it(et(a.start))}</span><span class="grow"></span>${r("prev", "prev", "Previous caption")}${r("next", "next", "Next caption")}</div>
    <textarea id="iText" rows="2" placeholder="Caption text" title="Shift+Enter starts a new line"></textarea>
    <div class="applyall-bar"><div class="applyall ctl"><span>All captions</span><label class="toggle"><input type="checkbox"${n.applyAll ? " checked" : ""}><i></i></label></div><p class="note applyall-note"></p></div>
    ${a.style ? '<button class="wide sm" data-a="unstyle" style="margin:-2px 0 8px">Match the other captions</button>' : ""}
    <div class="wchips tight">${a.words.map((c, d) => (d ? `<span class="wgap"><button class="wsplit" data-split="${d}" title="Split here">\u2702</button><button class="wbr${a.words[d - 1].br ? " on" : ""}" data-br="${d - 1}" title="New line here">\u21B5</button></span>` : "") + `<button class="wchip${c.accent ? " acc" : ""}${c.cut ? " cutw" : ""}" data-k="${d}" title="Tap: accent word \xB7 Alt+tap: its own caption">${ze(c.text)}</button>`).join("")}</div>
    <div class="tline"><span>In</span><button data-a="s-50" title="50 ms earlier">\u2212</button><span class="mono">${it(et(a.start))}</span><button data-a="s+50" title="50 ms later">+</button><button class="ib sm mono" data-a="s=ph" title="Start at playhead  [">[</button></div>
    <div class="tline"><span>Out</span><button data-a="e-50" title="50 ms earlier">\u2212</button><span class="mono">${it(Ws(a.end))}</span><button data-a="e+50" title="50 ms later">+</button><button class="ib sm mono" data-a="e=ph" title="End at playhead  ]">]</button></div>
    <div class="cap-acts">${r("split", "split", "Split at playhead  S")}${r("mergePrev", "mergeL", "Merge with previous  Alt+M")}${r("merge", "merge", "Merge with next  Shift+M")}${r("define", "book", "Define a word  \xB7  the accent word, or the one under the playhead")}<span class="grow"></span>${r("del", "del", "Delete caption  Del", "danger")}</div>`, e.insertAdjacentHTML("beforeend", `<div class="sfx-wrap cap-sfx">${Nn(a.sfx || (n.capSfx.mode === "all" && !a.sfxOff ? n.capSfx : null), "tick")}</div>`), jn(e.querySelector(".cap-sfx"), () => a.sfx || (n.capSfx.mode === "all" && !a.sfxOff ? { ...n.capSfx } : null), (c) => {
    c ? (a.sfx = c, delete a.sfxOff, n.capSfx.mode === "off" && (n.capSfx.mode = "picked")) : (delete a.sfx, n.capSfx.mode === "all" && (a.sfxOff = true)), g.dirty = true;
  }), e.insertAdjacentHTML("beforeend", _f()), Gf(e);
  let l = e.querySelector("#iText");
  l.value = a.words.map((c, d) => c.text + (d < a.words.length - 1 ? c.br ? `
` : " " : "")).join(""), l.onkeydown = (c) => {
    c.stopPropagation(), c.key === "Enter" && !c.shiftKey && (c.preventDefault(), l.blur());
  }, l.onchange = () => {
    S(), di(a, l.value) && (ma([a], n.accentLevel), At(n.caps), We(), Pe({ structure: true, cuts: true }));
  }, e.querySelectorAll(".wchip").forEach((c) => c.onclick = (d) => {
    let f = +c.dataset.k;
    if (d.altKey) return x0(n.sel, f);
    S();
    let u = a.words[f];
    a.words.forEach((h) => {
      h.manual = true;
    }), u.accent = !u.accent, Pe({ structure: true });
  }), e.querySelectorAll("[data-split]").forEach((c) => c.onclick = () => Lc(n.sel, +c.dataset.split)), e.querySelectorAll("[data-br]").forEach((c) => c.onclick = () => {
    if (Oe("cap")) return;
    S();
    let d = a.words[+c.dataset.br];
    d.br ? delete d.br : d.br = true, We(), n.dirty = true, L(), ie();
  }), e.querySelectorAll("[data-a]").forEach((c) => c.onclick = () => yt(c.dataset.a)), Gu();
}
function Es(e, t, o = "second") {
  let a = n.caps[e];
  if (!a || t <= 0 || t >= a.words.length) return false;
  let s = { words: a.words.slice(t), start: a.words[t].start, end: a.end };
  return a.style && (s.style = JSON.parse(JSON.stringify(a.style))), a.words = a.words.slice(0, t), a.end = s.start, n.caps.splice(e + 1, 0, s), n.sel = o === "second" ? e + 1 : e, true;
}
function Lc(e, t) {
  Oe("cap") || !n.caps[e] || t <= 0 || t >= n.caps[e].words.length || (S(), Es(e, t), At(n.caps), Pe({ structure: true, cuts: true }), g.dirty = true);
}
function x0(e, t) {
  if (Oe("cap")) return;
  let o = n.caps[e];
  if (!o || o.words.length < 2) return P("It is already on its own.");
  S(), t < o.words.length - 1 && Es(e, t + 1, "first"), t > 0 ? Es(e, t, "second") : n.sel = e, At(n.caps), Pe({ structure: true, cuts: true }), g.dirty = true;
}
function Ec(e, t) {
  let o = n.caps[e];
  if (!o || o.words.length < 2) return -1;
  let a = -1, s = 1 / 0;
  for (let i = 1; i < o.words.length; i++) {
    let r = Math.abs(et(o.words[i].start) - t);
    r < s && (s = r, a = i);
  }
  return a;
}
function p1(e, t) {
  let o = n.caps[e];
  if (!o) return -1;
  let a = 0;
  for (let s = 0; s < o.words.length; s++) et(o.words[s].start) <= t && (a = s);
  return a;
}
function yt(e) {
  if (Oe("cap")) return;
  if (e === "define") return Ks();
  if (e === "unstyle") {
    let c = n.caps[n.sel];
    c && c.style && (S(), delete c.style, We(), n.dirty = true, ht(), ie(), L());
    return;
  }
  let t = n.sel, o = n.caps[t];
  if (!o) return;
  let a = Go(le()), s = n.caps[t - 1], i = n.caps[t + 1];
  if (e === "prev") return so(Math.max(0, t - 1));
  if (e === "next") return so(Math.min(n.caps.length - 1, t + 1));
  S();
  let r = (c) => {
    o.start = G(c, s ? s.end : 0, o.end - 40), o.words[0].start = o.start;
  }, l = (c) => {
    o.end = G(c, o.start + 40, i ? i.start : n.dur);
  };
  if (e === "s-50") r(o.start - 50);
  else if (e === "s+50") r(o.start + 50);
  else if (e === "e-50") l(o.end - 50);
  else if (e === "e+50") l(o.end + 50);
  else if (e === "s=ph") r(a);
  else if (e === "e=ph") l(a);
  else if (e === "mergePrev") {
    let c = n.caps[t - 1];
    return c ? (c.words = c.words.concat(o.words), c.end = o.end, n.caps.splice(t, 1), n.sel = t - 1, At(n.caps), Pe({ structure: true, cuts: true })) : (ho(), P("This is the first caption."));
  } else {
    if (e === "merge") return i ? (o.words = o.words.concat(i.words), o.end = i.end, n.caps.splice(t + 1, 1), At(n.caps), Pe({ structure: true, cuts: true })) : (ho(), P("This is the last caption."));
    if (e === "split") {
      if (o.words.length < 2) return ho(), P("One word cannot be split.");
      let c = -1;
      return a > o.start && a < o.end && (o.words.forEach((d, f) => {
        d.start <= a && (c = f);
      }), c <= 0 && (c = 1)), c < 1 && (c = Math.ceil(o.words.length / 2)), Es(t, c), At(n.caps), Pe({ structure: true, cuts: true });
    } else if (e === "del") return n.caps.splice(t, 1), n.sel = Math.min(t, n.caps.length - 1), Pe({ structure: true });
  }
  At(n.caps), Pe({ timing: true });
}
var Gi = (e) => {
  let t = 0;
  for (let o = 0; o < e; o++) t += n.segs[o].end - n.segs[o].start;
  return t;
};
function h1(e, t) {
  typeof e == "number" && (e = /* @__PURE__ */ new Set([e]));
  let o = 0, a = 0;
  return n.segs.forEach((s, i) => {
    if (e.has(i)) return;
    let r = s.end - s.start, l = o + r / 2;
    t > l && a++, o += r;
  }), a;
}
function Pc() {
  let e = n.sel;
  for (let t = 0; t < n.caps.length; t++) {
    let o = n.caps[t], a = null;
    for (let s = 0; s < o.words.length; s++) {
      let i = o.words[s];
      if (i.cut) continue;
      let r = rt(n.segs, (i.start + Math.max(i.start + 1, i.end)) / 2 + n.offset);
      if (!(r < 0)) {
        if (a != null && r !== a && !(r === a + 1 && n.segs[r].start >= n.segs[a].end)) {
          Es(t, s, "first");
          break;
        }
        a = r;
      }
    }
    if (a != null) {
      let s = n.segs[a], i = n.caps[t];
      i.end + n.offset > s.end && (i.end = Math.max(i.start + 40, s.end - n.offset));
      let r = i.words[i.words.length - 1];
      r.end + n.offset > s.end && (r.end = Math.max(r.start + 20, s.end - n.offset));
    }
  }
  n.sel = e;
}
function m1(e, t) {
  if (Oe("vid")) return;
  n.media && n.media.pause();
  let o = e.map((i) => n.segs[i]), a = n.segs.filter((i, r) => !e.includes(r)), s = n.segs.slice();
  if (a.splice(t, 0, ...o), a.every((i, r) => i === s[r])) {
    ho(), Vt(), g.dirty = true;
    return;
  }
  n.segs = a, st("cap") || Pc(), Pe({ cuts: true, structure: true }), g.msel.segs = new Set(o.map((i) => n.segs.indexOf(i))), n.selSeg = -1, n.sel = -1, Re(Gi(n.segs.indexOf(o[0])) + 1), P(`${o.length} clips moved. Their captions and B-roll moved with them.`, 2500);
}
function Ui(e, t, o) {
  if (Oe("vid") || t < 0 || t >= n.segs.length || e === t) return;
  o || S(), n.media && n.media.pause();
  let a = n.segs.splice(e, 1)[0];
  n.segs.splice(t, 0, a), st("cap") || Pc(), n.selSeg = t, n.sel = -1, n.playSeg = t, Pe({ cuts: true, structure: true }), Re(Gi(t) + 1), Cs(Gi(t)), P("Clip moved. Its captions and B-roll moved with it.", 2500);
}
function Wl(e) {
  if (Oe("cap")) return;
  let t = g.msel.caps.size ? [...g.msel.caps].sort((d, f) => d - f) : [n.sel];
  if (!t.length || t[0] < 0) return;
  let o = n.caps[t[0]], a = n.caps[t[t.length - 1]], s = n.caps[t[0] - 1], i = n.caps[t[t.length - 1] + 1], r = (s ? s.end : -n.offset) - o.start, l = (i ? i.start : n.dur) - a.end, c = G(e, r, l);
  if (c) {
    S();
    for (let d of t) {
      let f = n.caps[d];
      f.start += c, f.end += c, f.words.forEach((u) => {
        u.start += c, u.end += c;
      });
    }
    At(n.caps), Pe({ timing: true }), g.dirty = true, P(`${c > 0 ? "+" : ""}${Math.round(c)} ms`, 700);
  }
}
function Zs() {
  if (Ke >= 0) {
    mr(Ke, at), Ke = at = -1, Yt();
    return;
  }
  if (n.selMus && n.music) {
    Oe("mus") || Cc();
    return;
  }
  if (n.selBr) {
    qn(n.selBr);
    return;
  }
  if (_s()) {
    if (g.msel.segs.size && Oe("vid") || g.msel.caps.size && Oe("cap")) return;
    let e = [...g.msel.segs].sort((a, s) => s - a), t = [...g.msel.caps].sort((a, s) => s - a);
    if (e.length >= n.segs.length) return P("You cannot delete the whole video. Leave at least one clip.");
    S();
    for (let a of e) n.segs.splice(a, 1);
    if (!e.length) for (let a of t) n.caps.splice(a, 1);
    let o = e.length || t.length;
    kt(), n.sel = -1, n.selSeg = -1, Pe({ cuts: true, structure: true }), P(e.length ? `Deleted ${o} clip${o > 1 ? "s" : ""}.` : `Deleted ${o} caption${o > 1 ? "s" : ""}.`);
    return;
  }
  if (n.selSeg >= 0) {
    if (Oe("vid")) return;
    if (n.segs.length < 2) return P("You cannot delete the only clip.");
    S(), n.segs.splice(n.selSeg, 1), n.selSeg = -1, Pe({ cuts: true });
    return;
  }
  n.sel >= 0 && yt("del");
}
function Pa() {
  if (Oe("vid")) return;
  let e = le(), t = n.segs.length;
  if (S(), n.segs = Pr(n.segs, e), n.segs.length === t) return ho(), Vt(), P("Move the playhead inside a clip to split it.");
  n.selSeg = rt(n.segs, e), n.sel = -1, Pe({ cuts: true });
}
b("#splitBtn").onclick = Pa;
b("#delBtn").onclick = Zs;
document.addEventListener("keydown", (e) => {
  if (!b("#intro").classList.contains("hidden") || !b("#exportDlg").classList.contains("hidden")) return;
  let t = document.activeElement;
  if (e.code === "Space" && t && t.tagName === "SELECT" && !e.ctrlKey) {
    e.preventDefault(), t.blur(), $t();
    return;
  }
  let o = /INPUT|TEXTAREA|SELECT/.test(t?.tagName) && !["range", "checkbox"].includes(t.type), a = e.ctrlKey || e.metaKey, s = e.key.toLowerCase();
  if (a && s === "z") {
    if (o) return;
    e.preventDefault(), e.shiftKey ? $n() : js();
    return;
  }
  if (a && s === "y") {
    if (o) return;
    e.preventDefault(), $n();
    return;
  }
  if (a && s === "b") {
    e.preventDefault();
    let i = n.selBr && n.broll.find((r) => r.id === n.selBr);
    if (i && i.kind !== "zoom" || i && i.kind === "zoom") {
      let r = pe(n.segs, le());
      if (r > ye(i) + 80 && r < ye(i) + i.dur - 80) return Q0(i, r);
    }
    Pa();
    return;
  }
  if (a && s === "e") {
    e.preventDefault(), B0();
    return;
  }
  if (a && s === "a" && !o) {
    e.preventDefault(), Zu();
    return;
  }
  if (a && (s === "=" || s === "+") && !o) {
    e.preventDefault(), b("#zIn").click();
    return;
  }
  if (a && (s === "-" || s === "_") && !o) {
    e.preventDefault(), b("#zOut").click();
    return;
  }
  if (a && s === "g" && !o) {
    if (e.preventDefault(), n.brSel.size > 1) return yc();
    let i = n.selBr && n.broll.find((r) => r.id === n.selBr);
    if (e.shiftKey && i && i.group) return bc(i);
    if (!e.shiftKey && g.msel.segs.size > 1) return rp();
    {
      let r = n.segs[n.selSeg];
      if (e.shiftKey && r && r.grp) return lp(r.grp);
    }
    Ps(!e.shiftKey);
    return;
  }
  if (a && s === "i" && !o) {
    e.preventDefault(), e.shiftKey ? Fr() : ti();
    return;
  }
  if (a && s === "s") {
    e.preventDefault(), L(), P("Saved. Your work also saves by itself as you go.");
    return;
  }
  if (a && e.shiftKey && s === "f") {
    e.preventDefault(), Ri();
    return;
  }
  if (a && s === "c" && !o && (n.selBr || n.brSel.size)) {
    e.preventDefault(), or();
    return;
  }
  if (a && s === "v" && !o && Xt.br && !e.shiftKey) {
    e.preventDefault(), Ki();
    return;
  }
  if (a && s === "x" && !o && n.selBr) {
    e.preventDefault(), Xt.br = JSON.parse(JSON.stringify(n.broll.find((i) => i.id === n.selBr))), qn(n.selBr);
    return;
  }
  if (a && s === "d" && !o && (n.selBr || n.brSel.size)) {
    e.preventDefault(), or(true);
    let i = Xt.brs, r = Math.max(...i.map((c) => ye(c) + c.dur)), l = Math.min(...i.map(ye));
    i.length > 1 ? id(r, true) : Ki(r);
    return;
  }
  if (e.altKey && s === "k" && !o) {
    e.preventDefault(), uc("add");
    return;
  }
  if (e.altKey && s === "g" && !o) {
    e.preventDefault(), Ps(!e.shiftKey);
    return;
  }
  if (!a && !e.altKey && (s === "q" || s === "w") && !o) {
    e.preventDefault(), Ic(s === "q" ? "left" : "right");
    return;
  }
  o || (e.code === "Space" ? (e.preventDefault(), $t()) : e.key === "Home" ? (e.preventDefault(), n.media && n.media.pause(), Re(0), Cs(0)) : e.key === "End" ? (e.preventDefault(), n.media && n.media.pause(), Re(xe() - 1), Cs(xe())) : s === "m" && !a && !e.altKey && !e.shiftKey ? (e.preventDefault(), k0()) : s === "m" && e.shiftKey && !a ? (Ct(), yt("merge")) : e.code === "KeyM" && e.altKey && !a ? (e.preventDefault(), Ct(), yt("mergePrev")) : s === "n" && !a && !e.altKey ? (g.snapOn = !g.snapOn, localStorage.setItem("gc:snap", g.snapOn ? "1" : "0"), Cr(), P(g.snapOn ? "Snapping on." : "Snapping off.")) : s === "b" && !a && !e.altKey ? Fi(!g.blade) : s === "a" && !a && !e.altKey ? Fi(false) : s === "z" && e.shiftKey && !a ? (e.preventDefault(), fr()) : s === "k" && !a && !e.altKey ? n.media && !n.media.paused && n.media.pause() : s === "l" && !a && !e.altKey ? n.media && n.media.paused && $t() : e.altKey && e.shiftKey && !a && (e.key === "ArrowLeft" || e.key === "ArrowRight") && n.selSeg >= 0 ? (e.preventDefault(), Ui(n.selSeg, n.selSeg + (e.key === "ArrowLeft" ? -1 : 1))) : e.altKey && !a && (e.key === "ArrowLeft" || e.key === "ArrowRight") && (n.sel >= 0 || g.msel.caps.size) ? (e.preventDefault(), Wl((e.key === "ArrowLeft" ? -1 : 1) * (e.shiftKey ? 10 : 1) * 1e3 / 30)) : e.key === "ArrowLeft" ? (e.preventDefault(), e.shiftKey ? Re(pe(n.segs, le()) - 1e3) : Ii(-1)) : e.key === "ArrowRight" ? (e.preventDefault(), e.shiftKey ? Re(pe(n.segs, le()) + 1e3) : Ii(1)) : e.key === "[" ? (Ct(), yt("s=ph")) : e.key === "]" ? (Ct(), yt("e=ph")) : e.key === "Delete" || e.key === "Backspace" ? (e.preventDefault(), Zs()) : e.key === "ArrowUp" || e.key === "ArrowDown" ? (e.preventDefault(), g1(e.key === "ArrowDown" ? 1 : -1)) : e.key === "?" ? zc() : /^[0-4]$/.test(e.key) && !e.ctrlKey && !e.metaKey ? (e.preventDefault(), Vu(pa[+e.key])) : s === "f" ? (e.preventDefault(), Ri()) : s === "s" && !a && !e.altKey ? Oe("cap") || (Ct(), yt("split")) : s === "v" && !a && !e.altKey ? vc() : s === "t" && !a && !e.altKey ? la() : e.key === "Escape" && (Fi(false), Ke = at = -1, Yt(), pr(), b("#keysDlg").classList.add("hidden"), _s() && (kt(), ie())));
});
var Xt = { br: null };
function Ms(e) {
  let t = zt();
  e.kind !== "card" && (n.bfiles[t] = n.bfiles[e.id]);
  let o = { ...JSON.parse(JSON.stringify(e)), id: t };
  return n.broll.push(o), g.dirty = true, n.dirty = true, o;
}
function Ki(e) {
  if (Xt.brs && Xt.brs.length > 1) return id(e);
  let t = Xt.br;
  if (!t) return;
  if ((t.kind === "image" || t.kind === "video") && !n.bfiles[t.id]) return P("That picture or clip is not loaded any more.");
  if (Oe(Ft(t))) return;
  S();
  let o = zt(), a = Math.min(e ?? pe(n.segs, le()), Math.max(0, xe() - t.dur));
  t.kind !== "card" && (n.bfiles[o] = n.bfiles[t.id]), n.broll.push({ ...JSON.parse(JSON.stringify(t)), id: o, t: Xe(n.segs, a) }), Ve(o), g.dirty = true, n.dirty = true, L(), mt();
}
function g1(e) {
  let t = pe(n.segs, le()), o = /* @__PURE__ */ new Set([0, xe()]), a = 0;
  for (let r of n.segs) o.add(a), a += r.end - r.start, o.add(a);
  for (let r of n.broll) {
    let l = ye(r);
    o.add(l), o.add(l + r.dur);
  }
  for (let r of n.markers) o.add(pe(n.segs, r.t));
  let s = [...o].sort((r, l) => r - l), i = e > 0 ? s.find((r) => r > t + 20) : s.filter((r) => r < t - 20).pop();
  i != null && (n.media && n.media.pause(), Re(Math.min(i, xe() - 1)), Cs(i));
}
function k0() {
  let e = le(), t = n.markers.find((o) => Math.abs(me(pe(n.segs, o.t)) - me(pe(n.segs, e))) < 5);
  S(), t ? (n.markers = n.markers.filter((o) => o !== t), P("Marker removed.")) : (n.markers.push({ t: Math.round(e) }), n.markers.sort((o, a) => o.t - a.t), P("Marker added. Up and Down jump between markers and cuts.")), g.dirty = true, L();
}
function Fi(e) {
  g.blade = e, Cr(), g.dirty = true, e && P("Split tool: click the video to cut it, or click a caption to split it between words. A or Esc to go back.", 4e3);
}
function Cr() {
  b("#bladeBtn").classList.toggle("on", g.blade), b("#snapBtn").classList.toggle("on", g.snapOn);
}
function Ct() {
  let e = zo(n.caps, Go(le()));
  e >= 0 && e !== n.sel && so(e, false);
}
function zc() {
  b("#keysDlg").classList.toggle("hidden");
}
b("#keysBtn").onclick = zc;
b("#keysClose").onclick = zc;
b("#undoBtn").onclick = js;
b("#redoBtn").onclick = $n;
b("#newBtn").onclick = () => {
  confirm("Open a different video? Your work on this one is saved.") && location.reload();
};
function Bc() {
  b("#apiKey").value = Sn(), b("#lang").value = localStorage.getItem("cs:lang") || "en", b("#settings").classList.remove("hidden");
}
b("#settingsBtn").onclick = Bc;
b("#introSettings").onclick = Bc;
b("#closeSettings").onclick = () => {
  let e = b("#apiKey").value.trim();
  e ? localStorage.setItem("cs:key", e) : localStorage.removeItem("cs:key"), localStorage.setItem("cs:lang", b("#lang").value), b("#settings").classList.add("hidden");
};
b("#clearSaved").onclick = () => {
  let e = Ba();
  e && (localStorage.removeItem(e), _o.del(e).catch(() => {
  }), P("Saved work cleared for this video."));
};
{
  let e = b("#tip"), t = null, o = null, a = () => {
    clearTimeout(t), e.classList.remove("on");
  };
  document.addEventListener("mouseover", (s) => {
    let i = s.target.closest && s.target.closest("[data-tip],[title]");
    i !== o && (a(), o = i, i && (i.hasAttribute("title") && (i.dataset.tip = i.getAttribute("title"), i.removeAttribute("title")), i.dataset.tip && (t = setTimeout(() => {
      if (!document.contains(i) || i.matches(":disabled") && !i.dataset.tip) return;
      let [r, l] = i.dataset.tip.split("|");
      e.innerHTML = `<b>${ze(r)}</b>${l ? `<span>${ze(l)}</span>` : ""}`, e.classList.add("on");
      let c = i.getBoundingClientRect(), d = e.offsetWidth, f = e.offsetHeight, u = c.bottom + 8;
      u + f > innerHeight - 6 && (u = c.top - f - 8), e.style.left = G(c.left + c.width / 2 - d / 2, 6, innerWidth - d - 6) + "px", e.style.top = u + "px";
    }, 350))));
  }), document.addEventListener("pointerdown", a, true), document.addEventListener("scroll", a, true);
}
b("#selAllBtn").onclick = Zu;
b("#addTextBtn").onclick = la;
b("#addTextTop").onclick = la;
b("#hideBtn").onclick = vc;
b("#bladeBtn").onclick = () => Fi(!g.blade);
b("#snapBtn").onclick = () => {
  g.snapOn = !g.snapOn, localStorage.setItem("gc:snap", g.snapOn ? "1" : "0"), Cr();
};
b("#markBtn").onclick = k0;
setTimeout(Cr, 0);
b("#tUndo").onclick = () => js();
b("#tRedo").onclick = () => $n();
b("#delLeft").onclick = () => Ic("left");
b("#delRight").onclick = () => Ic("right");
b("#compBtn").onclick = () => Ps(!n.mix.compound);
function Ic(e) {
  let t = le(), o = rt(n.segs, t), a = n.segs[o];
  if (!a) return P("Put the playhead over a clip first.");
  let s = e === "left" ? a.start : t, i = e === "left" ? t : a.end;
  if (i - s < 40) return;
  let r = rn(n.segs, s, i);
  if (!r.length) return P("That would cut the whole video.");
  S(), n.segs = r, Pe({ cuts: true }), gt(e === "left" ? t + 1 : Math.max(a.start, t - 1));
}
var Zt = (e) => Math.pow(10, e / 20);
function M0() {
  return { camDb: 0, camMute: false, micDb: 0, micMute: false, compound: false, compDb: 0, norm: false, normDb: 0, fadeIn: 0, fadeOut: 0 };
}
function Oc(e, t = n.mix, o = true) {
  let a = e && e.grp && n.grps && n.grps[e.grp] && n.grps[e.grp].db || 0, s = (e && e.vol || 0) + a + (t.compound ? t.compDb : 0) + (o && t.norm ? t.normDb : 0), i = !!(n.ext && n.extFile);
  return { cam: t.camMute ? 0 : Zt(s + t.camDb), mic: i && !t.micMute ? Zt(s + t.micDb + (e && e.mvol || 0)) : 0 };
}
function Rc(e, t = n.mix, o = xe()) {
  let a = 1;
  return t.fadeIn > 0 && (a = Math.min(a, e / (t.fadeIn * 1e3))), t.fadeOut > 0 && (a = Math.min(a, (o - e) / (t.fadeOut * 1e3))), G(a, 0, 1);
}
var Ne = { ctx: null, out: null };
function Wn() {
  try {
    if (!Ne.ctx) {
      let e = Ne.ctx = new AudioContext(), t = e.createDynamicsCompressor(), o = e.createDynamicsCompressor(), a = e.createGain();
      t.threshold.value = -1.5, t.knee.value = 0, t.ratio.value = 20, t.attack.value = 2e-3, t.release.value = 0.12, o.connect(a), a.connect(t), t.connect(e.destination), Ne.out = o, Ne.comp = o, Ne.mk = a, Ne.lim = t, cd();
    }
    Ne.ctx.state === "suspended" && Ne.ctx.resume();
  } catch (e) {
    console.warn("audio", e);
  }
}
function S0(e) {
  if (e._g || !Ne.ctx) return e._g || null;
  try {
    let t = Ne.ctx.createMediaElementSource(e), o = Ne.ctx.createGain();
    t.connect(o), o.connect(e.dataset && e.dataset.bus === "music" && Ne.lim || Ne.out), e._g = o, e.volume = 1;
  } catch {
    e._g = null;
  }
  return e._g;
}
function eu(e, t) {
  let o = S0(e);
  o ? Math.abs(o.gain.value - t) > 1e-3 && o.gain.setTargetAtTime(t, Ne.ctx.currentTime, 0.012) : e.volume = G(t, 0, 1);
}
var tu = "";
function Wt(e) {
  if (!n.mix) return;
  let t = le(), o = n.segs[rt(n.segs, t)], a = Oc(o), s = Rc(pe(n.segs, t)), i = [a.cam, a.mic, s, He.cur, !!Ne.ctx].join();
  if (!(!e && i === tu)) {
    tu = i;
    for (let r of n.isAudio ? [b("#audio")] : [La, ...He.els()]) eu(r, a.cam * s);
    eu(to, a.mic * s);
  }
}
async function y1(e) {
  let o = xe(), a = G(Math.floor(o / 2500), 1, 24), s = [], i = {}, r = async (d) => {
    let f = new Ro({ source: new Do(d), formats: Ho }), u = await f.getPrimaryAudioTrack();
    return u ? { sink: new ys(u), t0: Math.max(0, await f.getFirstTimestamp()) } : null;
  }, l = n.ext && n.extFile && !n.mix.micMute ? await r(n.extFile) : null;
  for (let d = 0; d < a; d++) {
    let f = (d + 0.5) / a * o, u = Xe(n.segs, f), h = rt(n.segs, u), p = n.segs[h];
    if (!p) continue;
    let m = n.clips[ct(u)], y = Oc(p, n.mix, false), v = (u - m.base) / 1e3, w = Math.min(p.end - m.base, u - m.base + 2e3) / 1e3;
    if (w - v < 0.2) continue;
    let x = new Float32Array(Math.round((w - v) * 16e3));
    if (y.cam > 0 && ut(m)) {
      let C = i[m.id] || (i[m.id] = await r(ut(m)));
      if (C) {
        let T = lt(m) / 1e3, [k] = await _a(C.sink, C.t0, v + T, w + T, 16e3);
        for (let $ = 0; $ < x.length; $++) x[$] += k[$] * y.cam;
      }
    }
    if (l && y.mic > 0) {
      let C = Dc(p, m.id) / 1e3, [T] = await _a(l.sink, l.t0, v + C, w + C, 16e3);
      for (let k = 0; k < x.length; k++) x[k] += T[k] * y.mic;
    }
    for (let C = 0; C + 800 <= x.length; C += 800) {
      let T = 0;
      for (let k = C; k < C + 800; k++) T += x[k] * x[k];
      T /= 800, T > 1e-5 && s.push(T);
    }
    e && e((d + 1) / a);
  }
  if (!s.length) return null;
  s.sort((d, f) => f - d);
  let c = s.slice(0, Math.max(1, Math.round(s.length * 0.7)));
  return 10 * Math.log10(c.reduce((d, f) => d + f, 0) / c.length);
}
var b1 = -16;
async function v1() {
  n.media && n.media.pause(), yo("Making the sound even", "Measuring how loud your voice is"), bo = performance.now();
  try {
    let e = await y1((t) => Pt(t));
    if (e == null) return P("There is no sound to measure.");
    S(), n.mix.normDb = G(Math.round((b1 - e) * 10) / 10, -12, 24), n.mix.norm = true, Wt(true), L(), ie(), g.dirty = true, P(n.mix.normDb > 0.5 ? `Boosted by ${n.mix.normDb.toFixed(1)} dB so your voice sits at a full, even level.` : n.mix.normDb < -0.5 ? `Turned down by ${(-n.mix.normDb).toFixed(1)} dB.` : "Already at a good level.", 5e3);
  } catch (e) {
    console.error(e), alert("Could not measure the sound: " + (e.message || e));
  } finally {
    Nt();
  }
}
function Ps(e) {
  if (!!n.mix.compound === e) return P(e ? "Already a compound clip." : "This is not a compound clip.");
  S(), n.mix.compound = e, e || (n.mix.compDb = 0), Wt(true), L(), g.dirty = true, ie(), P(e ? "Compound clip made. Its volume sits on top of each part, so you can boost further." : "Compound clip ungrouped.");
}
var to = b("#extAudio"), C0 = async (e, t) => /^audio\//.test(e.type) || /\.(mp3|wav|m4a|aac|ogg|flac|opus)$/i.test(e.name) ? e : ec(e, t);
async function Hc() {
  if (!n.file || n.isAudio) return P("Open a video first.");
  if (!window.showOpenFilePicker) return b("#extIn").click();
  try {
    let [e] = await window.showOpenFilePicker({ types: [{ description: "Audio", accept: { "audio/*": [".wav", ".mp3", ".m4a", ".aac", ".flac", ".ogg", ".opus"], "video/*": [".mp4", ".mov", ".m4v"] } }] });
    Qs(await e.getFile(), e);
  } catch {
  }
}
b("#extIn").onchange = (e) => {
  let t = e.target.files[0], o = e.target.dataset.relink;
  e.target.value = "", delete e.target.dataset.relink, t && Qs(t, null, !(o && n.ext));
};
b("#extAdd").onclick = Hc;
b("#addAudioBtn").onclick = () => {
  Qa(b("#leftPanel"), "audio"), n.ext || Hc();
};
async function Qs(e, t, o = true) {
  to.src = URL.createObjectURL(e);
  try {
    await go(to, "loadedmetadata");
  } catch {
    return alert("That audio file could not be opened. Try WAV, MP3 or M4A.");
  }
  o && S(), n.extFile = e, n.extHandle = t, n.extPeaks = null, (o || !n.ext) && (n.ext = { name: e.name, size: e.size, offs: {}, txOffs: {} }, n.mix.camMute = true, n.mix.micMute = false), Ra(), C0(e).then(tc).then((a) => {
    n.extPeaks = a, ei();
  }).catch((a) => console.warn("mic peaks", a)), o ? await zs() : P("Mic audio is back."), L();
}
async function T0(e) {
  try {
    let t = await _o.get(Ba()), o = t && t.extHandle;
    if (o) {
      let a = await o.queryPermission({ mode: "read" });
      if (a !== "granted" && e && (a = await o.requestPermission({ mode: "read" })), a === "granted") return Qs(await o.getFile(), o, false);
    }
  } catch (t) {
    console.warn("relink", t);
  }
  e && (b("#extIn").dataset.relink = "1", b("#extIn").click());
}
async function zs(e = false) {
  if (!n.extFile) return;
  n.media && n.media.pause();
  let t = false;
  yo("Syncing your audio", "Matching your mic to the camera sound"), bo = performance.now(), Fo = () => {
    t = true;
  };
  try {
    let o = n.clips.filter((l) => ut(l) && (!e || n.ext.offs[l.id] == null));
    if (!o.length) return;
    let a = await Ko(n.extFile, 0, 3600, (l) => Pt(l * 0.6));
    if (t) return;
    let s = 0, i = 0;
    for (let l = 0; l < o.length; l++) {
      let c = o[l], d = c.dur / 2e3, f = Math.max(0, d - 25), u = Math.min(c.dur / 1e3, f + 50), h;
      try {
        h = await Ko(ut(c), f + lt(c) / 1e3, u + lt(c) / 1e3, (y) => Pt(0.6 + (l + y) / o.length * 0.4));
      } catch {
        i++, n.ext.offs[c.id] == null && (n.ext.offs[c.id] = 0);
        continue;
      }
      if (t) return;
      let { offset: p, confidence: m } = Zn(h, a);
      m <= 0.15 && s++, qc(c.id, p - lt(c), false);
    }
    let r = n.clips.length > 1;
    P(i ? "A clip has no camera sound to match, so line that one up with the buttons in Tools." : s ? "Synced, but the match was weak. Play a part where you talk and nudge it if your lips look off." : `Synced${r ? " every clip" : ""}. Your mic is now locked to the video, so cuts apply to both.`, 6e3);
  } catch (o) {
    t || (console.error(o), alert("Syncing failed: " + (o.message || o)));
  } finally {
    Nt(), Ra();
  }
}
var za = (e) => n.ext && n.ext.offs[e] != null ? n.ext.offs[e] : 0, Dc = (e, t) => za(t) + (e && e.moff || 0);
function qc(e, t, o = true) {
  if (!n.ext) return;
  o && S(), t = Math.round(t);
  let a = n.ext.txOffs && n.ext.txOffs[e], s = n.clips.find((i) => i.id === e);
  if (a != null && a !== t && s) {
    let i = a - t, r = (l) => l >= s.base && l < s.base + s.dur;
    for (let l of n.caps) if (r(l.start)) {
      l.start += i, l.end += i;
      for (let c of l.words) c.start += i, c.end += i;
    }
    n.ext.txOffs[e] = t, n.caps = At(n.caps), Pe({ structure: true, cuts: true });
  }
  n.ext.offs[e] = t, Ra(), Tr(true), L();
}
function ei() {
  if (n.ext && n.extPeaks) {
    let { rate: e, data: t } = n.extPeaks, o = Math.ceil(n.dur / 1e3 * e), a = new Float32Array(o);
    for (let s of n.clips) {
      let i = Math.round(s.base / 1e3 * e), r = Math.min(o, Math.round((s.base + s.dur) / 1e3 * e)), l = Math.round(za(s.id) / 1e3 * e) - i;
      for (let c = i; c < r; c++) {
        let d = c + l;
        a[c] = d >= 0 && d < t.length ? t[d] : 0;
      }
    }
    for (let s of n.segs) if (s.moff) {
      let i = n.clips[ct(s.start)];
      if (!i) continue;
      let r = Math.max(0, Math.round(s.start / 1e3 * e)), l = Math.min(o, Math.round(s.end / 1e3 * e)), c = Math.round((za(i.id) + s.moff) / 1e3 * e) - Math.round(i.base / 1e3 * e);
      for (let d = r; d < l; d++) {
        let f = d + c;
        a[d] = f >= 0 && f < t.length ? t[f] : 0;
      }
    }
    n.micPeaks = { rate: e, data: a }, n.peaks = n.micPeaks;
  } else n.micPeaks = null, n.peaks = n.camPeaks;
  g.dirty = true;
}
function Ra() {
  mt();
  let e = !!n.ext;
  if (b("#soundNone").classList.toggle("hidden", e), b("#soundOn").classList.toggle("hidden", !e), b("#addAudioBtn").classList.toggle("on", e), e) {
    b("#extName").textContent = n.ext.name, b("#extName").title = n.ext.name, b("#extMissing").textContent = n.extFile ? "" : "The mic file needs to be found again on this computer.", b("#extRelink").classList.toggle("hidden", !!n.extFile), b("#extSync").disabled = !n.extFile;
    let t = He.clip() || n.clips[0], o = za(t.id), a = n.clips.indexOf(t) + 1;
    b("#extOffTxt").textContent = `${n.clips.length > 1 ? "clip " + a + ": " : ""}mic ${o >= 0 ? "starts " + (o / 1e3).toFixed(3) + " s before" : "starts " + (-o / 1e3).toFixed(3) + " s after"} the video`;
  }
  Wt(true), ei();
}
function Tr(e) {
  if (!n.ext || !n.extFile) {
    to.paused || to.pause();
    return;
  }
  let t = n.media === He ? He.clip() : n.clips[0], o = n.media && !n.media.paused, a = (le() - (t ? t.base : 0)) / 1e3 + Dc(n.segs[rt(n.segs, le())], t && t.id) / 1e3, s = a >= 0 && a < (to.duration || 0) - 0.05;
  if (!o || !s) {
    to.paused || to.pause(), e && s && (to.currentTime = a);
    return;
  }
  (e || Math.abs(to.currentTime - a) > 0.06) && (to.currentTime = a), to.paused && to.play().catch(() => {
  });
}
b("#extSync").onclick = zs;
b("#extRelink").onclick = () => T0(true);
b("#extRemove").onclick = () => {
  S(), n.ext = null, Ra(), g.dirty = true, L(), P("Mic audio removed. The camera sound is back.");
};
document.querySelectorAll(".nudge button").forEach((e) => e.onclick = () => {
  if (!n.ext) return;
  let t = He.clip() || n.clips[0];
  qc(t.id, za(t.id) - +e.dataset.n);
});
function w1(e) {
  if (n.isAudio || !n.segs.length) return -1;
  let t = g.el.getBoundingClientRect(), o = e.clientX - t.left, a = e.clientY - t.top, s = Ht();
  if (o < he || o > t.width || a < s.vidY || a > s.vidY + s.vidH) return -1;
  let i = bt(o);
  return i < 0 || i > xe() ? -1 : ii(n.segs, i);
}
window.addEventListener("dragover", (e) => {
  if (!b("#intro").classList.contains("hidden")) return;
  e.preventDefault();
  let t = w1(e);
  t !== g.dropRepl && (g.dropRepl = t, g.dirty = true);
});
window.addEventListener("dragleave", (e) => {
  !e.relatedTarget && g.dropRepl >= 0 && (g.dropRepl = -1, g.dirty = true);
});
window.addEventListener("drop", async (e) => {
  if (!b("#intro").classList.contains("hidden")) return;
  e.preventDefault();
  let t = Mu(e), o = g.dropRepl;
  g.dropRepl = -1, g.dirty = true;
  let a = await Su(t);
  if (a) return Fr(a);
  if (!t.files.length) return;
  let s = await t.handles, i = t.files.map((r, l) => ({ f: r, h: s[l] && s[l].kind === "file" ? s[l] : null }));
  await Wc(i, o);
});
async function Wc(e, t = -1) {
  let o = e.filter((i) => /^image\//.test(i.f.type) || /\.(png|jpe?g|webp|gif|avif)$/i.test(i.f.name));
  o.length && await Js(o);
  let a = e.filter((i) => !o.includes(i) && (/^video\//.test(i.f.type) || /\.(mp4|mov|m4v|webm|mkv)$/i.test(i.f.name))), s = e.filter((i) => !o.includes(i) && !a.includes(i));
  if (a.length === 1 && t >= 0 && !o.length) {
    wc(ct(n.segs[t].start), a[0]);
    return;
  }
  a.length && await Ar(a), s.length && (n.ext || n.music === null && confirm(`Use ${s[0].f.name} as background music?

OK = music under your voice. Cancel = it is your mic recording.`) ? Xs(s[0].f, s[0].h, true) : Qs(s[0].f, s[0].h)), s.length > 1 && P(`Used ${s[0].f.name}. Add other audio one at a time.`, 4e3);
}
n.tls = [{ id: "t1", name: "Timeline 1" }];
n.tlCur = "t1";
n.oldH = { clip: {}, br: {} };
var x1 = ["clips", "segs", "caps", "style", "presetId", "accentLevel", "offset", "edit", "out", "shots", "broll", "markers", "locks", "layerHide", "capHidden"], $0 = () => JSON.parse(JSON.stringify(Object.fromEntries(x1.map((e) => [e, n[e]]))));
function k1(e) {
  let t = n.clips;
  n.clips = e.clips.map((o) => ({ ...o }));
  for (let o of n.clips) n.files[o.id] || oc(o.id);
  t.map((o) => o.id).join() !== n.clips.map((o) => o.id).join() ? Uc(t) : Pn(), n.caps = At(e.caps || []), n.segs = Vl(e.segs && e.segs.length ? e.segs : Ns()), n.lastSegs = n.segs.map((o) => ({ start: o.start, end: o.end })), n.style = { ...Uo, ...e.style || {} }, n.presetId = e.presetId || null, n.accentLevel = e.accentLevel || "some", n.offset = e.offset || 0, n.edit = { ...n.edit, ...e.edit || {}, hook: { ...n.edit.hook, ...(e.edit || {}).hook || {} }, wm: { ...n.edit.wm, ...(e.edit || {}).wm || {} } }, n.out = e.out || { aspect: "source" }, n.shots = e.shots || {}, n.broll = e.broll || [], n.markers = e.markers || [], n.locks = e.locks || {}, n.layerHide = e.layerHide || {}, n.capHidden = !!e.capHidden, n.sel = -1, n.selSeg = -1, n.selBr = null, n.selMus = false, n.selAud = false, kt(), n.history = [], n.future = [], Vt(), setTimeout(xu, 0), Oa(), on(), br(), pc(), Gn(n.caps, n.segs), Pe({ structure: true, style: true, cuts: true }), mt(), n.strip = null, tn(), Bn(), n.broll.some((o) => !Jt(o)) && m0(true), n.clips.some((o) => !ut(o)) && Xi(true);
}
function Vi(e) {
  if (e === n.tlCur || !n.tls.some((s) => s.id === e)) return;
  n.media && !n.media.paused && n.media.pause();
  let t = n.tls.find((s) => s.id === n.tlCur);
  t.d = $0();
  let o = n.tls.find((s) => s.id === e);
  n.tlCur = e;
  let a = o.d;
  delete o.d, k1(a), gt(n.segs.length ? n.segs[0].start : 0), $r(), L();
}
function M1() {
  let e = n.tls.length + 1;
  for (; n.tls.some((t) => t.name === "Timeline " + e); ) e++;
  return "Timeline " + e;
}
function Ai(e) {
  let t = $0();
  e || (t.segs = null, t.broll = [], t.markers = [], t.shots = {}, t.locks = {}, t.layerHide = {}, t.capHidden = false, t.caps.forEach((s) => {
    delete s.hidden, s.words.forEach((i) => {
      delete i.cut;
    });
  }));
  let o = n.tls.find((s) => s.id === n.tlCur), a = { id: "t" + Date.now().toString(36), name: e ? o.name + " copy" : M1(), d: t };
  n.tls.splice(n.tls.indexOf(o) + 1, 0, a), Vi(a.id);
}
function ou(e) {
  if (n.tls.length < 2) return;
  let t = n.tls.find((o) => o.id === e);
  if (!(!t || !confirm(`Delete "${t.name}"? This can't be undone.`))) {
    if (e === n.tlCur) {
      let o = n.tls.indexOf(t);
      Vi((n.tls[o + 1] || n.tls[o - 1]).id);
    }
    n.tls = n.tls.filter((o) => o !== t), $r(), L();
  }
}
function au(e) {
  let t = b(`#tlTabs [data-tl="${e}"] b`), o = n.tls.find((i) => i.id === e);
  if (!t || !o) return;
  let a = document.createElement("input");
  a.value = o.name, a.className = "tl-name", t.replaceWith(a), a.focus(), a.select();
  let s = (i) => {
    i && a.value.trim() && (o.name = a.value.trim().slice(0, 40)), $r(), L();
  };
  a.onkeydown = (i) => {
    i.stopPropagation(), i.key === "Enter" && a.blur(), i.key === "Escape" && (a.onblur = null, s(false));
  }, a.onblur = () => s(true);
}
function nu(e, t, o) {
  document.querySelectorAll(".tl-menu").forEach((i) => i.remove());
  let a = document.createElement("div");
  a.className = "tl-menu", a.innerHTML = o.map(([i, , r], l) => `<button data-i="${l}" ${r ? "disabled" : ""}>${i}</button>`).join(""), document.body.appendChild(a);
  let s = a.getBoundingClientRect();
  a.style.left = Math.min(e, innerWidth - s.width - 8) + "px", a.style.top = Math.min(t, innerHeight - s.height - 8) + "px", a.querySelectorAll("button").forEach((i) => i.onclick = () => {
    a.remove(), o[+i.dataset.i][1]();
  }), setTimeout(() => window.addEventListener("pointerdown", function i(r) {
    a.contains(r.target) || (a.remove(), window.removeEventListener("pointerdown", i, true));
  }, true), 0);
}
function $r() {
  let e = b("#tlTabs");
  e && (e.innerHTML = n.tls.map((t) => `<div class="tl-tab${t.id === n.tlCur ? " on" : ""}" data-tl="${t.id}" title="${ze(t.name)}|Double-click to rename. Right-click for more."><b>${ze(t.name)}</b>${n.tls.length > 1 ? '<i class="tl-x" title="Delete timeline">\xD7</i>' : ""}</div>`).join("") + '<button class="tl-add" id="tlAdd" title="New timeline|Another edit of the same footage"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></button>', e.querySelectorAll("[data-tl]").forEach((t) => {
    let o = t.dataset.tl;
    t.onclick = (a) => {
      if (a.target.classList.contains("tl-x")) return ou(o);
      a.target.tagName !== "INPUT" && Vi(o);
    }, t.ondblclick = (a) => {
      a.target.tagName !== "INPUT" && au(o);
    }, t.oncontextmenu = (a) => {
      a.preventDefault(), nu(a.clientX, a.clientY, [["Rename", () => au(o)], ["Duplicate", () => {
        Vi(o), Ai(true);
      }], ["Delete", () => ou(o), n.tls.length < 2]]);
    };
  }), b("#tlAdd").onclick = (t) => {
    let o = t.currentTarget.getBoundingClientRect();
    nu(o.left, o.bottom + 4, [["Copy of this timeline", () => Ai(true)], ["Fresh, uncut footage", () => Ai(false)]]);
  });
}
function Yn(e) {
  return [...n.broll].sort((t, o) => Le(o) - Le(t)).find((t) => t.react && t.kind === "video" && !t.hidden && !(n.layerHide && n.layerHide[Le(t)]) && Jt(t) && e >= ye(t) && e < ye(t) + t.dur) || null;
}
function Yc() {
  let e = Tc();
  if (n._rm && n._rm.m === e) return n._rm;
  let t = e.length, o = new Uint8Array(t), a = -1;
  for (let i = 0; i < t; i++) e[i] && (a >= 0 && i - a > 1 && i - a <= 70 && o.fill(1, a, i), o[i] = 1, a = i);
  let s = new Float64Array(t + 1);
  for (let i = 0; i < t; i++) s[i + 1] = s[i] + (o[i] ? 0 : 1);
  return n._rm = { m: e, talk: o, C: s, n: t, env: /* @__PURE__ */ new Map() };
}
function su(e, t) {
  let o = Math.max(0, Math.min(e.n, Math.floor(t / 10))), a = o < e.n && !e.talk[o] ? Math.max(0, Math.min(1, t / 10 - o)) : 0;
  return (e.C[o] + a) * 10;
}
function Nc(e, t, o, a) {
  return (e.srcIn || 0) + Math.max(0, e.react && e.react.pause ? su(a, t) - su(a, o) : t - o);
}
var S1 = (e, t) => {
  let o = Math.floor(t / 10);
  return o >= 0 && o < e.n && !!e.talk[o];
}, F0 = (e, t) => e[Math.max(0, Math.min(e.length - 1, Math.round(t / 10)))] || 0;
function A0(e, t) {
  let o = e.react, a = e.id + "|" + o.pause + "|" + o.duck, s = t.env.get(a);
  if (s) return s;
  let i = t.n, r = new Int32Array(i + 1);
  for (let f = 0; f < i; f++) r[f + 1] = r[f] + t.talk[f];
  let l = o.pause ? 0 : Zt(o.duck ?? -14), c = new Float32Array(i);
  for (let f = 0; f < i; f++) {
    let u = Math.max(0, f - 6), h = Math.min(i, f + 7);
    c[f] = r[h] - r[u] > 0 ? l : 1;
  }
  let d = new Float64Array(i + 1);
  for (let f = 0; f < i; f++) d[f + 1] = d[f] + c[f];
  s = new Float32Array(i);
  for (let f = 0; f < i; f++) {
    let u = Math.max(0, f - 2), h = Math.min(i, f + 5);
    s[f] = (d[h] - d[u]) / (h - u);
  }
  if (o.pause) for (let f = 0; f < i; f++) t.talk[f] && (s[f] = 0);
  return t.env.set(a, s), s;
}
function C1(e) {
  let t = He.el();
  if (!t || !t.videoWidth || !n.camR) return;
  let o = tt.width, a = tt.height, s = Qo(e.react.layout, o, a, e.react.me, e.split), i = Ga(n.camR, s, o, a, Eo(n.track, n.camT || 0), e.react.me);
  pl(Fe, s), Fe.save(), Mi(Fe, s);
  try {
    Fe.drawImage(t, i.dx, i.dy, i.dw, i.dh);
  } catch {
  }
  Fe.restore(), ul(Fe, s);
}
async function jc() {
  if (n.isAudio) return P("Reactions need a video project.");
  let e = null;
  if (window.showOpenFilePicker) try {
    let [t] = await window.showOpenFilePicker({ types: [{ description: "Video", accept: { "video/*": [".mp4", ".mov", ".m4v", ".webm", ".mkv"] } }] });
    e = { f: await t.getFile(), h: t };
  } catch {
    return;
  }
  else e = await new Promise((t) => {
    let o = b("#reactIn");
    o.value = "", o.onchange = () => t(o.files[0] ? { f: o.files[0], h: null } : null), o.click();
  });
  e && T1(e.f, e.h);
}
async function T1(e, t) {
  n.media && n.media.pause();
  let o = zt(), a;
  try {
    a = await ji(o, e, t);
  } catch {
    return P(`Could not open ${e.name}.`);
  }
  if (a.kind !== "video") return delete n.bfiles[o], P("Pick a video to react to.");
  S();
  let s = pe(n.segs, le());
  s < 1500 && (s = 0), s = Math.min(s, Math.max(0, xe() - 1e3));
  let i = _t(o, "video", e.name, e.size, Xe(n.segs, s), Math.max(1e3, xe() - s)), r = n.broll.filter((l) => l.react).map(Le);
  Object.assign(i, { in: "none", out: "none", kb: false, fit: fl.top, pip: { x: 0.73, y: 0.24, w: 0.5 }, layer: r.length ? Math.max(...r) + 0.5 : Math.min(1, ...n.broll.map(Le)) - 1 }), i.react = { layout: "top", pause: false, db: 0, duck: -14, me: { c: "tr", s: 0.36 }, credit: "", capY: n.style.posY }, n.style.posY = 0.5, Lo(i), n.broll.push(i), Ve(o), g.dirty = true, n.dirty = true, We(), ht(), L(), mt();
}
var iu = /* @__PURE__ */ new Set(["top", "bottom", "framed"]), Bs = (e) => e.react.layout === "bottom" ? 1 - (e.split || 0.5) : e.split || 0.5;
function $1(e, t) {
  let o = e.react, a = iu.has(o.layout);
  a || (o.capY = n.style.posY), o.layout = t, e.fit = fl[t], iu.has(t) ? n.style.posY = Bs(e) : a && (n.style.posY = o.capY ?? 0.7), We(), ht();
}
var De = { it: null, who: "", box: null, src: null, sw: 1, sh: 1, ar: 1, drag: null };
function F1(e, t) {
  let o = J.width || 1080, a = J.height || 1920, s = e.react;
  if (t === "me") {
    let l = Qo(s.layout, o, a, s.me, e.split || 0.5), c = He.el();
    return l && c ? { src: c, sw: c.videoWidth, sh: c.videoHeight, ar: l.w / l.h, R: l } : null;
  }
  let i = Jt(e);
  if (!i) return null;
  let r = Jr(e, o, a, i.w, i.h);
  return { src: i.vid || i.img, sw: i.w, sh: i.h, ar: r.w / r.h, R: r };
}
function Is(e, t) {
  let o = F1(e, t);
  if (!o || !o.sw) return P("Nothing to frame here yet.");
  n.media && n.media.pause();
  let a = o.sw / o.sh, s;
  if (t === "me") {
    let i = J.width, r = J.height, l = Ga(n.camR || { x: 0, y: 0, w: 1, h: 1 }, o.R, i, r, Eo(n.track, n.camT || 0), e.react.me);
    s = l.box || { x: (o.R.x - l.dx) / l.dw, y: (o.R.y - l.dy) / l.dh, w: o.R.w / l.dw, h: o.R.h / l.dh };
  } else s = e.cbox || is({ x: 0, y: 0, w: 1, h: 1 }, o.ar, a);
  Object.assign(De, { it: e, who: t, box: is(s, o.ar, a), src: o.src, sw: o.sw, sh: o.sh, ar: o.ar, drag: null }), b("#cropTitle").textContent = t === "me" ? "Frame you" : "Frame the clip", b("#cropDlg").classList.remove("hidden"), requestAnimationFrame(L0);
}
function A1() {
  let e = b("#cropCv"), t = e.parentElement, o = t.clientWidth || 640, a = Math.min(innerHeight * 0.62, 560), s = Math.min(o / De.sw, a / De.sh), i = window.devicePixelRatio || 1, r = Math.round(De.sw * s), l = Math.round(De.sh * s);
  return e.width !== r * i && (e.width = r * i, e.height = l * i, e.style.width = r + "px", e.style.height = l + "px"), { cv: e, w: r, h: l, dpr: i };
}
function L0() {
  if (!De.it) return;
  let { cv: e, w: t, h: o, dpr: a } = A1(), s = e.getContext("2d"), i = De.box;
  s.setTransform(a, 0, 0, a, 0, 0), s.clearRect(0, 0, t, o);
  try {
    s.drawImage(De.src, 0, 0, t, o);
  } catch {
    s.fillStyle = "#222", s.fillRect(0, 0, t, o);
  }
  let r = i.x * t, l = i.y * o, c = i.w * t, d = i.h * o;
  s.fillStyle = "rgba(0,0,0,.58)", s.beginPath(), s.rect(0, 0, t, o), s.rect(r, l, c, d), s.fill("evenodd"), s.strokeStyle = "rgba(255,255,255,.35)", s.lineWidth = 1, s.beginPath();
  for (let u = 1; u < 3; u++) s.moveTo(r + c * u / 3, l), s.lineTo(r + c * u / 3, l + d), s.moveTo(r, l + d * u / 3), s.lineTo(r + c, l + d * u / 3);
  s.stroke(), s.strokeStyle = "#fff", s.lineWidth = 2, s.strokeRect(r, l, c, d), s.lineWidth = 4, s.lineCap = "round";
  let f = Math.min(18, c / 4, d / 4);
  for (let [u, h, p, m] of [[r, l, 1, 1], [r + c, l, -1, 1], [r, l + d, 1, -1], [r + c, l + d, -1, -1]]) s.beginPath(), s.moveTo(u, h + m * f), s.lineTo(u, h), s.lineTo(u + p * f, h), s.stroke();
}
function ms(e) {
  let t = De.sw / De.sh, o = 0.08, { x: a, y: s, w: i, h: r } = e;
  i < o && (r *= o / i, i = o), i > 1 && (r /= i, i = 1), r > 1 && (i /= r, r = 1), De.box = { x: G(a, 0, 1 - i), y: G(s, 0, 1 - r), w: i, h: r }, L1(), L0();
}
function L1() {
  let e = De.it;
  e && (De.who === "me" ? (e.react.me.box = { ...De.box }, delete e.react.me.px, delete e.react.me.py, e.react.me.z = 1) : (e.cbox = { ...De.box }, e.crop = { z: 1, x: 0, y: 0 }), n.dirty = true);
}
(() => {
  let e = b("#cropCv");
  if (!e) return;
  let t = (a) => {
    let s = e.getBoundingClientRect();
    return { x: (a.clientX - s.left) / s.width, y: (a.clientY - s.top) / s.height };
  };
  e.addEventListener("pointerdown", (a) => {
    let s = t(a), i = De.box, r = e.getBoundingClientRect(), l = 16 / r.width, d = [[i.x, i.y, "tl"], [i.x + i.w, i.y, "tr"], [i.x, i.y + i.h, "bl"], [i.x + i.w, i.y + i.h, "br"]].find(([f, u]) => Math.abs(s.x - f) < l && Math.abs((s.y - u) * r.height / r.width) < l);
    De.drag = d ? { corner: d[2], b0: { ...i } } : s.x >= i.x && s.x <= i.x + i.w && s.y >= i.y && s.y <= i.y + i.h ? { move: true, p0: s, b0: { ...i } } : { move: true, p0: s, b0: { ...i }, jump: true }, De.drag.jump && (ms({ ...i, x: s.x - i.w / 2, y: s.y - i.h / 2 }), De.drag.b0 = { ...De.box }), De.pushed || (S(), De.pushed = true), e.setPointerCapture(a.pointerId);
  }), e.addEventListener("pointermove", (a) => {
    let s = t(a), i = De.drag;
    if (!i) {
      let h = De.box;
      e.style.cursor = s.x >= h.x && s.x <= h.x + h.w && s.y >= h.y && s.y <= h.y + h.h ? "move" : "crosshair";
      return;
    }
    if (i.move) return ms({ ...i.b0, x: i.b0.x + s.x - i.p0.x, y: i.b0.y + s.y - i.p0.y });
    let r = i.b0, l = i.corner[1] === "l" ? r.x + r.w : r.x, c = i.corner[0] === "t" ? r.y + r.h : r.y, d = r.h / r.w, f = Math.max(0.08, Math.abs(s.x - l));
    f = Math.max(f, Math.abs(s.y - c) / d), f = Math.min(f, i.corner[1] === "l" ? l : 1 - l, (i.corner[0] === "t" ? c : 1 - c) / d);
    let u = f * d;
    ms({ x: i.corner[1] === "l" ? l - f : l, y: i.corner[0] === "t" ? c - u : c, w: f, h: u });
  }), e.addEventListener("pointerup", () => {
    De.drag = null;
  }), e.addEventListener("wheel", (a) => {
    a.preventDefault(), De.pushed || (S(), De.pushed = true);
    let s = De.box, i = Math.exp(a.deltaY * 15e-4), r = s.w * i, l = s.h * i;
    ms({ x: s.x + (s.w - r) / 2, y: s.y + (s.h - l) / 2, w: r, h: l });
  }, { passive: false });
  let o = () => {
    b("#cropDlg").classList.add("hidden"), De.it = null, De.pushed = false, L(), ie();
  };
  b("#cropDone").onclick = o, b("#cropDlg").addEventListener("pointerdown", (a) => {
    a.target.id === "cropDlg" && o();
  }), b("#cropFull").onclick = () => {
    De.pushed || (S(), De.pushed = true), ms(is({ x: 0, y: 0, w: 1, h: 1 }, De.ar, De.sw / De.sh));
  }, b("#cropReset").onclick = () => {
    De.pushed || (S(), De.pushed = true);
    let a = De.it, s = De.who;
    s === "me" ? (delete a.react.me.box, a.react.me.z = 1) : (delete a.cbox, a.crop = { z: 1, x: 0, y: 0 }), n.dirty = true, Is(a, s);
  }, window.addEventListener("keydown", (a) => {
    De.it && (a.key === "Escape" || a.key === "Enter") && (a.preventDefault(), a.stopPropagation(), o());
  }, true);
})();
function E0() {
  let e = n.selBr && n.broll.find((t) => t.id === n.selBr && t.kind === "zoom");
  return e && n.media && n.media.paused ? e : null;
}
function E1(e, t) {
  let o = E0();
  if (!o || st(Ft(o))) return false;
  let a = kr(o), s = 14 * (window.devicePixelRatio || 1), i = [[a.x, a.y], [a.x + a.w, a.y], [a.x, a.y + a.h], [a.x + a.w, a.y + a.h]].find(([r, l]) => Math.hypot(e.x - r, e.y - l) < s);
  return S(), i ? D = { zsize: o, cx: a.x + a.w / 2, cy: a.y + a.h / 2, moved: false } : Rt(e, a) ? D = { zmove: o, dx: e.x - (a.x + a.w / 2), dy: e.y - (a.y + a.h / 2), moved: false } : (o.zoom.x = G(e.x / J.width, 0, 1), o.zoom.y = G(e.y / J.height, 0, 1), D = { zmove: o, dx: 0, dy: 0, moved: true }, n.dirty = true), J.setPointerCapture(t.pointerId), true;
}
function P1(e) {
  let t = D, o = t.zmove || t.zsize, a = J.width, s = J.height;
  if (t.moved = true, t.zmove) {
    let i = 0.5 / (o.zoom.z || 1.6);
    o.zoom.x = G((e.x - t.dx) / a, i, 1 - i), o.zoom.y = G((e.y - t.dy) / s, i, 1 - i);
  } else {
    let i = Math.max(Math.abs(e.x - t.cx) / a, Math.abs(e.y - t.cy) / s);
    o.zoom.z = G(0.5 / Math.max(0.01, i), 1.05, 4);
    let r = 0.5 / o.zoom.z;
    o.zoom.x = G(o.zoom.x, r, 1 - r), o.zoom.y = G(o.zoom.y, r, 1 - r);
  }
  n.dirty = true;
}
function z1(e, t) {
  let o = Yn(pe(n.segs, le()));
  if (!o || st(Ft(o))) return false;
  let a = J.width, s = J.height, i = o.react, r = i.layout, l = o.split || 0.5, c = 12 * (window.devicePixelRatio || 1), d = (p) => (S(), n.media && n.media.pause(), n.selBr !== o.id && Ve(o.id), D = { ...p, moved: false }, J.setPointerCapture(t.pointerId), true);
  if (ss.has(r)) {
    let p = r === "side", m = p ? a * l : r === "bottom" ? s * (1 - l) : s * l;
    if (Math.abs((p ? e.x : e.y) - m) < c) return d({ rseam: o, side: p, flip: r === "bottom", cap0: n.style.posY, seam0: Bs(o) });
  }
  let f = Qo(r, a, s, i.me, l);
  if (f && ki(e, f)) {
    if (r === "big") return d({ rbub: o, dx: e.x - (f.x + f.w / 2), dy: e.y - (f.y + f.h / 2) });
    let p = Ga(n.camR || { x: 0, y: 0, w: 1, h: 1 }, f, a, s, Eo(n.track, n.camT || 0), i.me);
    return d({ rme: o, x0: e.x, y0: e.y, px0: i.me.px || 0, py0: i.me.py || 0, dw: p.dw, dh: p.dh, box0: p.box ? { ...p.box } : null });
  }
  let u = ot[o.id], h = Jt(o);
  if (u && Rt(e, u) && h) {
    if (r === "small") return d({ pip: o, dx: e.x - o.pip.x * a, dy: e.y - o.pip.y * s });
    let p = o.crop || {};
    return d({ rclip: o, x0: e.x, y0: e.y, cx0: p.x || 0, cy0: p.y || 0, bb: u, iw: h.w, ih: h.h });
  }
  return false;
}
function B1(e) {
  let t = D, o = t.rseam || t.rbub || t.rme || t.rclip;
  t.moved = true;
  let a = J.width, s = J.height, i = o.react;
  if (t.rseam) {
    let r = t.side ? e.x / a : e.y / s;
    t.flip && (r = 1 - r), r = G(r, 0.25, 0.75), Math.abs(r - 0.5) < 0.015 && (r = 0.5), o.split = Math.round(r * 1e3) / 1e3, !t.side && Math.abs(t.cap0 - t.seam0) < 0.04 && (n.style.posY = Bs(o), We());
  } else if (t.rbub) i.me.x = G((e.x - t.dx) / a, 0.08, 0.92), i.me.y = G((e.y - t.dy) / s, 0.06, 0.94);
  else if (t.rme && t.box0) {
    let r = t.box0;
    i.me.box = { ...r, x: G(r.x - (e.x - t.x0) / t.dw, 0, 1 - r.w), y: G(r.y - (e.y - t.y0) / t.dh, 0, 1 - r.h) };
  } else if (t.rme) i.me.px = G(t.px0 - (e.x - t.x0) / t.dw, -0.5, 0.5), i.me.py = G(t.py0 - (e.y - t.y0) / t.dh, -0.5, 0.5);
  else if (t.rclip) {
    let r = o.crop || (o.crop = { z: 1, x: 0, y: 0 }), l = Math.max(1, r.z || 1), c = t.bb.w / t.bb.h, d = t.iw / t.ih, f = t.iw, u = t.ih;
    d > c ? f = t.ih * c : u = t.iw / c, f /= l, u /= l;
    let h = (t.iw - f) / 2, p = (t.ih - u) / 2, m = f / t.bb.w;
    h > 1 && (r.x = G(t.cx0 - (e.x - t.x0) * m / h, -1, 1)), p > 1 && (r.y = G(t.cy0 - (e.y - t.y0) * m / p, -1, 1));
  }
  n.dirty = true;
}
function I1(e, t) {
  let o = Yn(pe(n.segs, le()));
  if (!o || st(Ft(o))) return false;
  let a = J.width, s = J.height, i = o.react, r = Qo(i.layout, a, s, i.me, o.split || 0.5), l = Math.exp(-t.deltaY * 15e-4), c = true;
  if (r && ki(e, r)) if (i.layout === "big" && !t.altKey) i.me.s = G((i.me.s || 0.36) * l, 0.18, 0.7);
  else if (i.me.box) {
    let d = i.me.box, f = 1 / l, u = G(d.w * f, 0.08, 1), h = d.h * u / d.w;
    h <= 1 && (i.me.box = { x: G(d.x + (d.w - u) / 2, 0, 1 - u), y: G(d.y + (d.h - h) / 2, 0, 1 - h), w: u, h });
  } else i.me.z = G((i.me.z || 1) * l, 1, 3);
  else if (ot[o.id] && Rt(e, ot[o.id]) && i.layout !== "small") {
    let d = o.crop || (o.crop = { z: 1, x: 0, y: 0 });
    d.z = G((d.z || 1) * l, 1, 3);
  } else c = false;
  return c ? (J._rw || (S(), J._rw = true), clearTimeout(J._rwt), J._rwt = setTimeout(() => {
    J._rw = false, L(), ie();
  }, 450), n.selBr !== o.id && Ve(o.id), n.dirty = true, true) : false;
}
function O1(e) {
  let t = Yn(pe(n.segs, le()));
  if (!t || !ss.has(t.react.layout)) return null;
  let o = J.width, a = J.height, s = t.split || 0.5, i = t.react.layout, r = i === "side", l = r ? o * s : i === "bottom" ? a * (1 - s) : a * s;
  return Math.abs((r ? e.x : e.y) - l) < 12 * (window.devicePixelRatio || 1) ? r ? "ew-resize" : "ns-resize" : null;
}
async function R1(e) {
  let t = Jt(e);
  if (!t || !t.file) return P("Find the clip file first.");
  let o = n.clips[ct(ye(e) > 0 ? Xe(n.segs, ye(e)) : le())] || n.clips[0], a = ut(o);
  if (!a) return P("Your video file needs to be found first.");
  yo("Syncing by sound", "Listening for the clip in your recording"), bo = performance.now();
  try {
    let s = (e.srcIn || 0) / 1e3, i = await Ko(t.file, s, s + 45), r = await Ko(a, 0, 1200, (d) => Pt(d * 0.95)), l = Zn(i, r);
    if (l.confidence < 0.15) return P("Couldn't hear the clip in your recording. Drag it on the timeline to line it up.", 5500);
    S();
    let c = o.base + (e.srcIn || 0) + l.offset - lt(o);
    c < o.base && (e.srcIn = (e.srcIn || 0) + (o.base - c), c = o.base), e.t = c, e.react.pause = false, e.dur = Math.max(500, Math.min(xe() - ye(e), (t.dur || 1e12) - (e.srcIn || 0))), n.dirty = true, g.dirty = true, L(), ie(), P("Lined up with your recording.");
  } catch (s) {
    P(s.message || "Sync failed.");
  } finally {
    Nt();
  }
}
function H1(e) {
  let t = e.react, o = t.me || (t.me = { c: "tr", s: 0.36 });
  return `<div class="lbl">Layout</div><div class="fit-grid" data-rg="layout">${vf.map(([a, s, i]) => `<button data-v="${a}" class="${t.layout === a ? "on" : ""}"><svg viewBox="0 0 24 24">${i}</svg>${s}</button>`).join("")}</div>
    <div class="grid2"><button data-s="frameMe">Frame you</button><button data-s="frameClip">Frame the clip</button></div>
    <p class="note rhint">Or double-click on the video. Drag to move, scroll to zoom.${ss.has(t.layout) ? " Drag the line between to resize." : ""}</p>
    ${ss.has(t.layout) ? `<div class="field"><label>Clip size <b>${Math.round((e.split || 0.5) * 100)}%</b></label><input type="range" data-rr="split" min="0.25" max="0.75" step="0.01" value="${e.split || 0.5}"></div>` : ""}
    ${t.layout === "big" ? `<div class="lbl">You</div><div class="seg wmpos" data-rg="corner">${wf.map(([a, s]) => `<button data-v="${a}" class="${(o.c || "tr") === a && o.x == null ? "on" : ""}">${s}</button>`).join("")}</div>
      <div class="seg" data-rg="shape"><button data-v="circle" class="${o.shape !== "round" ? "on" : ""}">Circle</button><button data-v="round" class="${o.shape === "round" ? "on" : ""}">Rounded</button></div>
      <div class="field"><label>Size <b>${Math.round(o.s * 100)}%</b></label><input type="range" data-rr="meS" min="0.18" max="0.7" step="0.01" value="${o.s}"></div>` : ""}
    ${t.layout !== "small" ? `<div class="field"><label>Zoom on you <b>${Math.round((o.z || 1) * 100)}%</b></label><input type="range" data-rr="meZ" min="1" max="3" step="0.01" value="${o.z || 1}"></div>
      <div class="field"><label>Zoom on clip <b>${Math.round(((e.crop || {}).z || 1) * 100)}%</b></label><input type="range" data-rr="clipZ" min="1" max="3" step="0.01" value="${(e.crop || {}).z || 1}"></div>
      <button class="wide sm" data-s="rreset">Reset framing</button>` : ""}
    ${t.layout === "small" ? `<div class="lbl">Clip</div><div class="seg wmpos" data-rg="spot">${[["tl", "\u2196"], ["tr", "\u2197"], ["mid", "\u2022"], ["bl", "\u2199"], ["br", "\u2198"]].map(([a, s]) => `<button data-v="${a}">${s}</button>`).join("")}</div>
      <div class="field"><label>Size <b>${Math.round(e.pip.w * 100)}%</b></label><input type="range" data-rr="pipw" min="0.25" max="0.9" step="0.01" value="${e.pip.w}"></div>` : ""}
    <div class="ctl"><span>Pause it when I talk</span><label class="toggle"><input type="checkbox" data-rc="pause" ${t.pause ? "checked" : ""}><i></i></label></div>
    <div class="field"><label>Clip volume <b>${t.db > 0 ? "+" : ""}${t.db} dB</b></label><input type="range" data-rr="db" min="-30" max="6" step="0.5" value="${t.db}"></div>
    ${t.pause ? "" : `<div class="field"><label>While you talk <b>${t.duck} dB</b></label><input type="range" data-rr="duck" min="-40" max="0" step="1" value="${t.duck}"></div>`}
    <div class="lbl">Credit</div><input type="text" data-rt="credit" value="${ze(t.credit || "")}" placeholder="@creator" spellcheck="false">
    <button class="wide" data-s="rsync" style="margin-top:10px" title="Sync by sound|For when you recorded yourself while the clip played out loud">Sync by sound</button>
    <div class="grid2" style="margin-top:8px"><button data-s="here">Move to playhead</button><button data-s="rlen">Run to the end</button></div>`;
}
function D1(e, t) {
  let o = t.react, a = () => {
    n.dirty = true, g.dirty = true, L(), ie();
  };
  e.querySelectorAll("[data-rg]").forEach((l) => l.querySelectorAll("button").forEach((c) => c.onclick = () => {
    S();
    let d = l.dataset.rg, f = c.dataset.v;
    if (d === "layout") $1(t, f);
    else if (d === "corner") o.me.c = f, delete o.me.x, delete o.me.y;
    else if (d === "shape") o.me.shape = f;
    else if (d === "spot") {
      let [u, h] = Xr[f];
      t.pip.x = u, t.pip.y = h;
    }
    a();
  })), e.querySelectorAll("[data-rr]").forEach((l) => {
    let c = false;
    l.oninput = () => {
      c || (S(), c = true);
      let d = l.dataset.rr, f = +l.value;
      if (d === "meS") o.me.s = f;
      else if (d === "pipw") t.pip.w = f;
      else if (d === "meZ") o.me.box && delete o.me.box, o.me.z = f;
      else if (d === "clipZ") delete t.cbox, (t.crop || (t.crop = { z: 1, x: 0, y: 0 })).z = f;
      else if (d === "split") {
        let u = Math.abs(n.style.posY - Bs(t)) < 0.04;
        t.split = f, u && o.layout !== "side" && (n.style.posY = Bs(t), We());
      } else o[d] = f;
      l.previousElementSibling.querySelector("b").textContent = ["meS", "pipw", "meZ", "clipZ", "split"].includes(d) ? Math.round(f * 100) + "%" : (d === "db" && f > 0 ? "+" : "") + f + " dB", n.dirty = true;
    }, l.onchange = () => {
      c = false, L();
    };
  });
  let s = e.querySelector('[data-rc="pause"]');
  s && (s.onchange = () => {
    S(), o.pause = s.checked, a();
  });
  let i = e.querySelector('[data-rt="credit"]');
  i && (i.onkeydown = (l) => l.stopPropagation(), i.oninput = () => {
    o.credit = i.value.slice(0, 40), n.dirty = true;
  }, i.onchange = () => L());
  let r = (l) => e.querySelector(l);
  r('[data-s="rsync"]') && (r('[data-s="rsync"]').onclick = () => R1(t)), r('[data-s="rreset"]') && (r('[data-s="rreset"]').onclick = () => {
    S(), Object.assign(o.me, { z: 1, px: 0, py: 0 }), delete o.me.box, delete t.cbox, t.crop = { z: 1, x: 0, y: 0 }, a();
  }), r('[data-s="frameMe"]') && (r('[data-s="frameMe"]').onclick = () => Is(t, "me")), r('[data-s="frameClip"]') && (r('[data-s="frameClip"]').onclick = () => Is(t, "clip")), r('[data-s="rlen"]') && (r('[data-s="rlen"]').onclick = () => {
    S(), t.dur = Math.max(500, xe() - ye(t)), a();
  });
}
var _c = /\.(mp4|mov|m4v|webm|mkv|mp3|wav|m4a|aac|flac|ogg|opus|png|jpe?g|webp|gif|avif)$/i, Yl = (e, t) => e.path.localeCompare(t.path, void 0, { numeric: true, sensitivity: "base" });
async function Gc(e, t = "", o = []) {
  for await (let [a, s] of e.entries()) a.startsWith(".") || (s.kind === "directory" ? await Gc(s, t + a + "/", o) : _c.test(a) && o.push({ path: t + a, f: await s.getFile(), h: s }));
  return o;
}
async function P0() {
  if (window.showDirectoryPicker) try {
    let e = await window.showDirectoryPicker({ mode: "read" });
    return (await Gc(e)).sort(Yl);
  } catch {
    return null;
  }
  return new Promise((e) => {
    let t = b("#folderIn");
    t.value = "", t.onchange = () => e([...t.files].filter((o) => _c.test(o.name) && !o.name.startsWith(".")).map((o) => ({ path: o.webkitRelativePath || o.name, f: o, h: null })).sort(Yl)), t.click();
  });
}
async function Fr(e) {
  if (e = e || await P0(), !!e) {
    if (!e.length) return P("No videos, pictures or audio in that folder.");
    n.isAudio && e.some((t) => /^video\//.test(t.f.type) || /\.(mp4|mov|m4v|webm|mkv)$/i.test(t.f.name)) && P("This project is audio only, so videos were skipped."), P(`Bringing in ${e.length} file${e.length > 1 ? "s" : ""}\u2026`, 2e3), await Wc(e);
  }
}
async function Os(e) {
  if (e = e || await P0(), !e) return;
  let t = (i) => /^video\//.test(i.f.type) || /\.(mp4|mov|m4v|webm|mkv)$/i.test(i.f.name), o = e.find(t) || e.find((i) => /^audio\//.test(i.f.type) || /\.(mp3|wav|m4a|aac|flac|ogg|opus)$/i.test(i.f.name));
  if (!o) return Ql("No video or audio in that folder.");
  let a = localStorage.getItem(`cs2:${o.f.name}:${o.f.size}`);
  if (await zn(o.f, o.h), a || !n.file || n.file !== o.f) return;
  let s = e.filter((i) => i !== o && (t(i) ? !n.isAudio : true));
  s.length && await Wc(s);
}
async function ti() {
  if (n.isAudio) return P("This project is audio only. Open a video to add clips.");
  if (!window.showOpenFilePicker) return b("#clipIn").click();
  try {
    let e = await window.showOpenFilePicker({ multiple: true, types: [{ description: "Video", accept: { "video/*": [".mp4", ".mov", ".m4v", ".webm", ".mkv"] } }] });
    Ar(await Promise.all(e.map(async (t) => ({ f: await t.getFile(), h: t }))));
  } catch {
  }
}
b("#clipIn").onchange = (e) => {
  let t = [...e.target.files];
  e.target.value = "", e.target.dataset.find ? (delete e.target.dataset.find, z0(t.map((o) => ({ f: o, h: null })))) : t.length && Ar(t.map((o) => ({ f: o, h: null })));
};
b("#addClipBtn").onclick = ti;
async function Ar(e) {
  if (n.isAudio) return P("This project is audio only. Open a video to add clips.");
  n.media && n.media.pause();
  let t = xe(), o = 0, a = n.clips.length === 1 && /^Blank \d+x\d+ /.test(n.clips[0].name);
  S();
  for (let { f: i, h: r } of e) {
    let l = ch(), c;
    try {
      c = await cr(l, i, r);
    } catch {
      P(`Could not open ${i.name}. Try an MP4 or MOV.`);
      continue;
    }
    n.clips.push({ id: l, name: i.name, size: i.size, dur: c.dur, W: c.W, H: c.H, base: n.dur, tx: false }), Pn();
    let d = n.clips[n.clips.length - 1];
    n.segs.push({ start: d.base, end: d.base + d.dur }), o++;
  }
  if (!o) return;
  let s = false;
  if (a && (n.blank = false, !n.broll.length && !n.caps.length && n.clips[0] && /^Blank /.test(n.clips[0].name))) {
    let i = n.clips[0];
    n.segs = n.segs.filter((r) => r.end <= i.base || r.start >= i.base + i.dur), s = true;
  }
  if (n.strip = null, tn(), Aa(), Pi(), Pe({ structure: true, cuts: true }), fr(), Re(s ? 0 : t + 1), oi(), s) {
    P(`Added ${o} clip${o > 1 ? "s" : ""}. Transcribe in the Script tab to get captions.`, 4500), n.ext && n.extFile && zs(true);
    return;
  }
  P(`Added ${o} clip${o > 1 ? "s" : ""} at the end.${n.caps.length ? " Transcribe in the Script tab to caption the new part." : ""}`, 4500), n.ext && n.extFile && zs(true);
}
function ru(e, t) {
  let o = e + t;
  if (o < 0 || o >= n.clips.length) return;
  S();
  let a = n.clips.map((r) => ({ ...r }));
  [n.clips[e], n.clips[o]] = [n.clips[o], n.clips[e]], Pn();
  let s = (r) => {
    let l = a[Ei(a, r)];
    return n.clips.find((c) => c.id === l.id).base - l.base;
  }, i = yd(n.segs);
  for (let r of n.segs) {
    let l = s(r.start);
    r.start += l, r.end += l, r.kf && r.kf.forEach((c) => {
      c.t += l;
    });
  }
  i || n.segs.sort((r, l) => r.start - l.start);
  for (let r of n.caps) {
    let l = s(r.start);
    r.start += l, r.end += l;
    for (let c of r.words) c.start += l, c.end += l;
  }
  n.caps = At(n.caps), Uc(a), n.selSeg = -1, Pe({ structure: true, cuts: true }), P(`Moved ${t < 0 ? "earlier" : "later"}.`);
}
function Uc(e) {
  if (Pn(), n.lastSegs = null, n.track && n.track.x) {
    let t = n.track.rate, o = Math.ceil(n.dur / 1e3 * t), a = new Array(o), s = new Array(o);
    for (let i = 0; i < o; i++) {
      let r = i / t * 1e3, l = n.clips[ct(r)], c = e.find((u) => u.id === l.id), d = Math.round((r - l.base + c.base) / 1e3 * t), f = Math.max(0, Math.min(n.track.x.length - 1, d));
      a[i] = n.track.x[f], s[i] = n.track.y[f];
    }
    n.track = { ...n.track, x: a, y: s };
  }
  Pi(), n.strip = null, tn(), mt(), n.media === He && He.seek(Math.min(le(), n.dur - 1));
}
async function Xi(e) {
  let t = null;
  try {
    t = await _o.get(Ba());
  } catch {
  }
  let o = t && t.clipHandles || {};
  for (let a of n.clips) {
    if (ut(a)) continue;
    let s = o[a.id];
    if (s) try {
      let i = await s.queryPermission({ mode: "read" });
      i !== "granted" && e && (i = await s.requestPermission({ mode: "read" })), i === "granted" && await cr(a.id, await s.getFile(), s);
    } catch (i) {
      console.warn("relink clip", i);
    }
  }
  oi(), Aa(), n.strip = null, tn(), n.clips.some((a) => !ut(a)) && P('Some clips need to be found again. Click "Find clips" above the timeline.', 6e3);
}
async function z0(e) {
  let t = 0;
  for (let { f: o, h: a } of e) {
    let s = n.clips.find((i) => !ut(i) && i.name === o.name && i.size === o.size) || n.clips.find((i) => !ut(i) && i.name === o.name);
    if (s) try {
      await cr(s.id, o, a), t++;
    } catch {
    }
  }
  oi(), Aa(), n.strip = null, tn(), L(), P(t ? `Found ${t} clip${t > 1 ? "s" : ""}.` : "Those files are not the missing clips. Pick the same files you added before.", 4500);
}
function oi() {
  mt();
  let e = n.clips.filter((t) => !ut(t));
  b("#missingBtn").classList.toggle("hidden", !e.length), b("#missingBtn").textContent = `Find clips (${e.length} missing)`, b("#missingBtn").title = e.map((t) => t.name).join(`
`), g.dirty = true;
}
b("#missingBtn").onclick = async () => {
  if (!window.showOpenFilePicker) return b("#clipIn").dataset.find = "1", b("#clipIn").click();
  if (await Xi(true), !!n.clips.some((e) => !ut(e))) try {
    let e = await window.showOpenFilePicker({ multiple: true });
    z0(await Promise.all(e.map(async (t) => ({ f: await t.getFile(), h: t }))));
  } catch {
  }
};
var Fo = null;
function yo(e, t) {
  b("#busyTitle").textContent = e, b("#busySub").textContent = t || "", b("#busyBar").style.width = "0%", b("#busyPct").textContent = "0%", b("#busy").classList.remove("hidden");
}
var bo = 0, Pt = (e) => {
  b("#busyBar").style.width = (e * 100).toFixed(1) + "%";
  let t = (performance.now() - bo) / 1e3, o = e > 0.03 ? t / e - t : 0;
  b("#busyPct").textContent = `${Math.round(e * 100)}%` + (o > 2 ? ` \xB7 about ${o > 90 ? Math.round(o / 60) + " min" : Math.round(o) + " s"} left` : "");
}, Nt = () => {
  b("#busy").classList.add("hidden"), Fo = null;
};
b("#busyCancel").onclick = () => {
  Fo && Fo(), Nt(), P("Cancelled.");
};
function B0() {
  if (!n.file) return;
  b("#exNoCaps").checked = !!n.capHidden;
  let e = b("#exRes");
  e.innerHTML = "";
  let t = $o("orig"), o = Math.min(t.W, t.H), a = [["orig", `Best from your video (${t.W}\xD7${t.H})`], [720, "720p"], [1080, "1080p"], [1440, "2K"], [2160, "4K"]];
  for (let [i, r] of a) {
    let l = document.createElement("option");
    l.value = i;
    let c = i === "orig" ? t : $o(i);
    l.textContent = (i === "orig" ? r : `${r} (${c.W}\xD7${c.H})`) + (typeof i == "number" && i > o ? " · sharper text, video upscaled" : ""), e.appendChild(l);
  }
  n.out.aspect !== "source" && t.W < 1080 && t.H < 1080 && (e.value = 1080), e.value || (e.value = "orig");
  let s = n.style.blend === "difference";
  b("#stepsKey").classList.toggle("hidden", s), b("#stepsDiff").classList.toggle("hidden", !s), b("#keyField").classList.toggle("hidden", s), b("#exNote").textContent = n.isAudio ? "This is an audio file, so only the caption layer and subtitle files are available." : `Final length ${it(xe())}. Keep this tab open while it exports.`, b("#exVideo").disabled = n.isAudio, Kc(), b("#exportDlg").classList.remove("hidden");
}
b("#exportTop").onclick = B0;
b("#exClose").onclick = () => b("#exportDlg").classList.add("hidden");
function I0() {
  let e = b("#exRes").value;
  return $o(e === "orig" ? "orig" : +e);
}
async function O0(e) {
  if (window.showSaveFilePicker) try {
    let a = await (await window.showSaveFilePicker({ suggestedName: e, types: [{ description: "MP4 video", accept: { "video/mp4": [".mp4"] } }] })).createWritable();
    return { target: new sh(a, { chunked: true }), done: async () => {
    }, abort: async () => {
      try {
        a.locked || await a.abort();
      } catch {
      }
    } };
  } catch (o) {
    if (o.name === "AbortError") return null;
  }
  let t = new sr();
  return { target: t, done: async () => ir(new Blob([t.buffer], { type: "video/mp4" }), e), abort: async () => {
  } };
}
function R0(e, t) {
  // Export bit rate. Re-encoding at the same bit rate as the original softens it (and the new text needs bits too),
  // so we give every export plenty: about 19 Mbps for 1080p and 60 Mbps for 4K at 30 fps, never less than your original.
  const fps = n.fps || 30, px = e * t;
  const srcBits = (n.clips.reduce((c, d) => c + (d.size || 0), 0) || n.file.size) * 8 / Math.max(1, n.dur / 1e3);
  const srcAtOut = srcBits * Math.min(1, px / (n.W * n.H));
  const bpp = 0.3 * Math.pow(px / 2073600, -0.15);
  let i = Math.max(px * fps * bpp, srcAtOut * 1.3);
  i *= { small: 0.5, match: 1, high: 1.6 }[b("#exQ").value] || 1;
  return Math.round(Math.min(i, 160e6));
}
function Kc() {
  if (n.isAudio || !n.file) return;
  let { W: e, H: t } = I0(), o = (R0(e, t) + 192e3) * (xe() / 1e3) / 8 / 1048576, a = n.clips.reduce((s, i) => s + (i.size || 0), 0) / 1048576;
  b("#exSize").textContent = `About ${o >= 1e3 ? (o / 1024).toFixed(1) + " GB" : Math.round(o) + " MB"} (your original${n.clips.length > 1 ? "s add up to" : " is"} ${a >= 1e3 ? (a / 1024).toFixed(1) + " GB" : Math.round(a) + " MB"}).`;
}
b("#exQ").onchange = Kc;
b("#exRes").onchange = Kc;
function H0() {
  return "VideoEncoder" in window ? true : (alert("Exporting video needs Chrome or Edge on a computer."), false);
}
async function q1() {
  if (n.isAudio || !H0()) return;
  n.media && n.media.pause();
  let e = [...new Set(n.segs.map((d) => ct(d.start)))].filter((d) => !ut(n.clips[d]));
  if (e.length) return alert(`Find the missing video${e.length > 1 ? "s" : ""} first (button above the timeline): ${e.map((d) => n.clips[d].name).join(", ")}`);
  let { W: t, H: o } = I0(), a = R0(t, o), s = b("#exNoCaps").checked, i = await Li("avc", { width: t, height: o, bitrate: a }) ? "avc" : await Li("hevc", { width: t, height: o, bitrate: a }) ? "hevc" : null;
  if (!i) return alert(`Your computer can't encode video at ${t}\xD7${o}. Pick a lower resolution.`);
  let r = await gu("aac") ? "aac" : "opus", l = await O0(`${En()}-edit${t >= 3840 || o >= 3840 ? "-4k" : ""}.mp4`);
  if (!l) return;
  b("#exportDlg").classList.add("hidden"), yo("Exporting video", `${t}\xD7${o}. Keep this tab open.`), bo = performance.now();
  let c = false;
  try {
    await Bo(n.style);
    let d = [...new Set(n.segs.map((F) => ct(F.start)))], f = {};
    for (let F of d) {
      let I = new Ro({ source: new Do(ut(n.clips[F])), formats: Ho }), V = await I.getPrimaryVideoTrack(), X = await I.getPrimaryAudioTrack();
      f[F] = { vt: V, at: X, t0: Math.max(0, await I.getFirstTimestamp()), vsink: V && new ih(V), asink: X && new ys(X) };
    }
    let u = document.createElement("canvas");
    u.width = t, u.height = o;
    let h = u.getContext("2d");
    h.imageSmoothingQuality = "high";
    let p = new Ds({ format: new qs({ fastStart: false }), target: l.target }), m = gkLimitedSource(u, { codec: i, bitrate: a, bitrateMode: "variable", latencyMode: "quality", contentHint: "detail", keyFrameInterval: 2 });
    p.addVideoTrack(m, { frameRate: n.fps });
    let y = n.ext && n.extFile ? { ...n.ext, offs: { ...n.ext.offs } } : null, v = null, w = 0;
    if (y) {
      let F = new Ro({ source: new Do(n.extFile), formats: Ho }), I = await F.getPrimaryAudioTrack();
      I && (v = new ys(I), w = Math.max(0, await F.getFirstTimestamp()));
    }
    let x = null, C = 0, T = 0, k = n.music && n.musicFile && !n.music.mute ? { ...n.music } : null;
    if (k) {
      let F = new Ro({ source: new Do(n.musicFile), formats: Ho }), I = await F.getPrimaryAudioTrack();
      I && (x = new ys(I), C = Math.max(0, await F.getFirstTimestamp()), T = await F.computeDuration());
    }
    let $ = x ? p0(k) : null, M = Ln();
    await al(M.map((F) => F.id));
    let E = !!v || !!x || d.some((F) => f[F].at) || n.broll.some((F) => F.react && F.kind === "video" && !F.hidden && Jt(F)) || M.length > 0, O = null;
    E && (O = new pu({ codec: r, quality: mu }), p.addAudioTrack(O)), await p.start(), Fo = () => {
      c = true, p.cancel(), l.abort();
    };
    let z = n.clips.map((F) => ({ ...F })), A = JSON.parse(JSON.stringify(n.shots)), q = po(), Y = n.track, R = n.segs.map((F) => ({ ...F })), ne = n.caps, Q = n.style, fe = n.offset, ve = { ...n.edit, hook: { ...n.edit.hook }, wm: { ...n.edit.wm } };
    await wt(ve.hook.font, false);
    let de = ri(R) / 1e3, Ae = [], ke = JSON.parse(JSON.stringify(n.broll.filter((F) => F.kind === "zoom")));
    for (let F of [...n.broll].sort((I, V) => Le(I) - Le(V))) {
      let I = Jt(F);
      if (!I || F.hidden || n.layerHide && n.layerHide[Le(F)]) continue;
      let V = { it: JSON.parse(JSON.stringify(F)), o0: ye(F), fe: I };
      if ((I.kind === "card" || I.kind === "text") && (V.cv = document.createElement("canvas")), I.kind === "video") {
        let X = new Ro({ source: new Do(I.file), formats: Ho }), Z = await X.getPrimaryVideoTrack();
        if (!Z) continue;
        V.t0 = Math.max(0, await X.getFirstTimestamp()), V.sink = new uu(Z, { poolSize: 2 });
      }
      Ae.push(V);
    }
    let Te = Yc(), Me = [];
    for (let F of Ae) if (F.it.react && F.fe.kind === "video" && F.sink) {
      let I = new Ro({ source: new Do(F.fe.file), formats: Ho }), V = await I.getPrimaryAudioTrack();
      F.li = Ae.indexOf(F), V && (F.asink = new ys(V), F.at0 = Math.max(0, await I.getFirstTimestamp()), F.env = A0(F.it, Te), Me.push(F));
    }
    let W = (F, I) => F.it.react ? Math.min(Nc(F.it, I, F.o0, Te), (F.fe.dur || 1e12) - 40) : (F.it.srcIn || 0) + I - F.o0, B = (F) => Ae.some((I) => I.fe.kind === "card" && (I.it.fit || "fill") === "fill" && I.it.hideCaps !== false && F >= I.o0 + 120 && F < I.o0 + I.it.dur - 120), H = (async () => {
      let F = 0;
      for (let I of R) {
        let V = Ei(z, I.start), X = z[V], Z = f[V], ee = X.W / X.H, _ = (I.start - X.base + lt(X)) / 1e3 + Z.t0, oe = (I.end - X.base + lt(X)) / 1e3 + Z.t0;
        if (Z.vsink) for await (let U of Z.vsink.samples(_, oe)) {
          if (c) {
            U.close();
            return;
          }
          let se = (U.timestamp - Z.t0) * 1e3 + X.base - lt(X), N = Math.max(U.timestamp, _), ae = Math.min(U.timestamp + U.duration, oe);
          if (ae <= N) {
            U.close();
            continue;
          }
          let te = se - fe, ce = zo(ne, te), j = (F + N - _) * 1e3, be = Jl(Kn(se, R, Y, ve.zoom ? Ir(ne, ce, te, ve.zoomAmt) : 1, A, ee, q), j, ke, ve.zoom ? () => Kn(se, R, Y, 1, A, ee, q) : null), ue = Ae.findLast((re) => re.it.react && re.sink && j >= re.o0 && j < re.o0 + re.it.dur), Se = ue ? ue.it.react.layout : null, we = null;
          if (h.fillStyle = "#000", h.fillRect(0, 0, t, o), !I.hidden && !mn.has(Se)) {
            let re = Se ? Qo(Se, t, o, ue.it.react.me, ue.it.split) : null;
            if (re) {
              let $e = Ga(be, re, t, o, Eo(Y, se), ue.it.react.me);
              h.save(), Mi(h, re), U.draw(h, $e.dx, $e.dy, $e.dw, $e.dh), h.restore();
            } else {
              let $e = R.length > 1 ? $u(j, R) : null;
              we = $e ? nl($e.type, $e.side, $e.p) : null;
              let qe = ci(be, t, o);
              we ? (qe = Fu(qe, we, t, o), h.save(), we.r && (h.translate(t / 2, o / 2), h.rotate(we.r * Math.PI / 180), h.translate(-t / 2, -o / 2)), we.blur > 5e-4 && (h.filter = `blur(${(we.blur * t).toFixed(1)}px)`), U.draw(h, qe.dx, qe.dy, qe.dw, qe.dh), h.restore()) : U.draw(h, qe.dx, qe.dy, qe.dw, qe.dh);
            }
          }
          No.src = !s && ce >= 0 && !ne[ce].hidden && !B(j) ? { cap: ne[ce], ct: te, st: Q } : null;
          for (let re of Ae) if (!(j < re.o0 || j >= re.o0 + re.it.dur)) if (re.it.front && re.fe.kind !== "video") {} else if (re.fe.kind === "text") {
            let $e = wr(re.it, t, o, re.cv, j - re.o0);
            Xa(h, t, o, re.it, re.o0, j, re.cv, $e.w, $e.h);
          } else if (re.fe.kind === "card") {
            let $e = c0(re.it, t, o, j - re.o0, re.cv, re.o0);
            Xa(h, t, o, re.it, re.o0, j, re.cv, $e.w, $e.h, re.it.card && re.it.card.bg === "blur" ? Dl : null);
          } else if (re.fe.kind === "image") Xa(h, t, o, re.it, re.o0, j, re.fe.img, re.fe.w, re.fe.h);
          else {
            if (re.it.react && re !== ue) continue;
            let $e = await re.sink.getCanvas(re.t0 + W(re, j) / 1e3);
            if (!$e) continue;
            let qe = Xa(h, t, o, re.it, re.o0, j, $e.canvas, $e.canvas.width, $e.canvas.height);
            if (re.it.react) {
              if (re === ue && mn.has(Se) && !I.hidden) {
                let dt = Qo(Se, t, o, re.it.react.me, re.it.split), ft = Ga(be, dt, t, o, Eo(Y, se), re.it.react.me);
                pl(h, dt), h.save(), Mi(h, dt), U.draw(h, ft.dx, ft.dy, ft.dw, ft.dh), h.restore(), ul(h, dt);
              }
              hl(h, qe, re.it.react.credit, t, o);
            }
          }
          U.close(), we && (vh(h, t, o, we), wh(h, t, o, we, Math.floor(j / 55))), !s && ce >= 0 && !ne[ce].hidden && !B(j) && ja(h, t, o, te, ne[ce], Q), (() => { for (let re of Ae) if (re.it.front && re.fe.kind !== "video" && !(j < re.o0 || j >= re.o0 + re.it.dur)) { if (re.fe.kind === "text") { let $e = wr(re.it, t, o, re.cv, j - re.o0); Xa(h, t, o, re.it, re.o0, j, re.cv, $e.w, $e.h); } else if (re.fe.kind === "card") { let $e = c0(re.it, t, o, j - re.o0, re.cv, re.o0); Xa(h, t, o, re.it, re.o0, j, re.cv, $e.w, $e.h, re.it.card && re.it.card.bg === "blur" ? Dl : null); } else if (re.fe.kind === "image") Xa(h, t, o, re.it, re.o0, j, re.fe.img, re.fe.w, re.fe.h); } })(), pi(h, t, o, (F + N - _) * 1e3, ve.hook), ui(h, t, o, (F + N - _) * 1e3, ve.wm), await m.add(F + (N - _), ae - N), Pt(Math.min(0.99, (F + N - _) / de));
        }
        F += (I.end - I.start) / 1e3;
      }
    })(), K = (async () => {
      if (!O) return;
      let F = 48e3, I = 8e-3, V = 4, X = { ...n.mix }, Z = ri(R), ee = 1 - Math.exp(-1 / (0.12 * F)), _ = 1, oe = 0, U = wg(X.boost, F);
      for (let se of R) {
        let N = Ei(z, se.start), ae = z[N], te = f[N], ce = (se.start - ae.base + lt(ae)) / 1e3, j = (se.end - ae.base + lt(ae)) / 1e3, be = Oc(se, X), ue = be.cam;
        for (let Se = ce; Se < j - 1e-6; Se += V) {
          if (c) return;
          let we = Math.min(j, Se + V), re = Math.round((we - Se) * F), $e = new Float32Array(re), qe = new Float32Array(re);
          if (v && be.mic > 0) {
            let Be = ((y.offs[ae.id] || 0) + (se.moff || 0)) / 1e3, [It, je] = await _a(v, w, Se + Be, we + Be, F);
            for (let pt = 0; pt < re && pt < It.length; pt++) $e[pt] += It[pt] * be.mic, qe[pt] += je[pt] * be.mic;
          }
          if (ue > 0 && te.asink) {
            let [Be, It] = await _a(te.asink, te.t0, Se, we, F);
            for (let je = 0; je < re && je < Be.length; je++) $e[je] += Be[je] * ue, qe[je] += It[je] * ue;
          }
          U && U($e, qe);
          {
            let Be = (oe + Se - ce) * 1e3, It = (oe + we - ce) * 1e3;
            for (let je of M) {
              let pt = gi(je.id, F, je.pitch, je.tone);
              if (!pt) continue;
              let [Qt, Ha] = pt, da = Qt.length / F * 1e3;
              if (je.o >= It || je.o + da <= Be) continue;
              let Da = Zt(je.db), an = Math.max(0, Math.round((je.o - Be) / 1e3 * F)), qa = Math.round((Be - je.o) / 1e3 * F);
              for (let vo = an; vo < re; vo++) {
                let fa = vo + qa;
                if (!(fa < 0)) {
                  if (fa >= Qt.length) break;
                  $e[vo] += Qt[fa] * Da, qe[vo] += Ha[fa] * Da;
                }
              }
            }
          }
          for (let Be of Me) {
            let It = (oe + Se - ce) * 1e3, je = Math.max(It, Be.o0), pt = Math.min((oe + we - ce) * 1e3, Be.o0 + Be.it.dur);
            if (pt <= je) continue;
            let Qt = W(Be, je), Ha = W(Be, pt);
            if (Qt >= (Be.fe.dur || 1e12) - 50) continue;
            let [da, Da] = await _a(Be.asink, Be.at0, Qt / 1e3, Ha / 1e3 + 0.02, F), an = Zt(Be.it.react.db || 0);
            for (let qa = Math.max(0, Math.floor((je - It) / 1e3 * F)); qa < re; qa++) {
              let vo = It + qa / F * 1e3;
              if (vo >= pt) break;
              let fa = F0(Be.env, vo) * an;
              if (fa < 1e-4 || Me.some((_n) => _n !== Be && _n.li > Be.li && vo >= _n.o0 && vo < _n.o0 + _n.it.dur)) continue;
              let ni = Math.round((W(Be, vo) - Qt) / 1e3 * F);
              ni < 0 || ni >= da.length || ($e[qa] += da[ni] * fa, qe[qa] += Da[ni] * fa);
            }
          }
          let dt = null, ft = null;
          x && ([dt, ft] = await qm(x, C, T, k, oe + (Se - ce), re, F));
          for (let Be = 0; Be < re; Be++) {
            let It = Se + Be / F, je = (oe + It - ce) * 1e3, pt = Rc(je, X, Z), Qt = Math.max(0, Math.min(1, (It - ce) / I, (j - It) / I)) * pt, Ha = $e[Be] * Qt, da = qe[Be] * Qt;
            if (dt) {
              let an = h0(k, je, Z, $) * pt;
              Ha += dt[Be] * an, da += ft[Be] * an;
            }
            let Da = Math.max(Math.abs(Ha), Math.abs(da));
            Da * _ > 0.955 && (_ = 0.955 / Da), $e[Be] = Ha * _, qe[Be] = da * _, _ += (1 - _) * ee;
          }
          if (!re) continue;
          let Bt = new Float32Array(re * 2);
          Bt.set($e, 0), Bt.set(qe, re);
          let ca = new hu({ data: Bt, format: "f32-planar", numberOfChannels: 2, sampleRate: F, timestamp: oe + (Se - ce) });
          await O.add(ca), ca.close();
        }
        oe += (se.end - se.start) / 1e3;
      }
    })();
    if (await Promise.all([H, K]), c) return;
    Pt(1), b("#busySub").textContent = "Finishing the file", await p.finalize(), await l.done(), P("Video exported.", 3500);
  } catch (d) {
    c || (console.error(d), alert("Export failed: " + (d.message || d)), l.abort());
  } finally {
    Nt();
  }
}
function W1(e) {
  let t = e.replace("#", ""), o = parseInt(t.slice(0, 2), 16) / 255, a = parseInt(t.slice(2, 4), 16) / 255, s = parseInt(t.slice(4, 6), 16) / 255, i = Math.max(o, a, s), r = Math.min(o, a, s), l = (i + r) / 2, c = i - r;
  if (!c) return [0, 0, l];
  let d = c / (1 - Math.abs(2 * l - 1));
  return [((i === o ? (a - s) / c % 6 : i === a ? (s - o) / c + 2 : (o - a) / c + 4) * 60 + 360) % 360, d, l];
}
function Y1() {
  let e = b("#exKey").value;
  if (e !== "auto") return e;
  let t = n.style, o = [t.color, t.accentColor, t.activeColor, t.strokeColor].concat(t.activeBox ? [t.activeBoxColor] : []).concat(t.box !== "none" ? [t.boxColor] : []), a = (s) => o.some((i) => {
    let [r, l, c] = W1(i);
    return l > 0.35 && c > 0.15 && c < 0.85 && Math.min(Math.abs(r - s), 360 - Math.abs(r - s)) < 45;
  });
  return a(120) ? a(300) ? "#0033FF" : "#FF00FF" : "#00FF00";
}
async function N1() {
  if (!H0()) return;
  n.media && n.media.pause();
  let e = n.style.blend === "difference", t = e ? "#000000" : Y1(), o = e ? { ...n.style, blend: "normal" } : n.style, { W: a, H: s } = $o(Math.min($o("orig").W, $o("orig").H) >= 1080 ? "orig" : 1080), i = n.fps || 30, r = await O0(`${En()}-caption-layer.mp4`);
  if (!r) return;
  b("#exportDlg").classList.add("hidden"), yo("Exporting caption layer", e ? "On black, for a Difference blend in CapCut." : "On a solid background for Chroma key."), bo = performance.now();
  let l = false;
  try {
    await Bo(n.style);
    let c = document.createElement("canvas");
    c.width = a, c.height = s;
    let d = c.getContext("2d");
    d.imageSmoothingQuality = "high";
    let f = await Li("avc", { width: a, height: s }) ? "avc" : "vp9", u = new Ds({ format: new qs({ fastStart: false }), target: r.target }), h = new Kl(c, { codec: f, quality: mu, keyFrameInterval: 2 });
    u.addVideoTrack(h, { frameRate: i }), await u.start(), Fo = () => {
      l = true, u.cancel(), r.abort();
    };
    let p = Br(n.caps.map((y) => ({ ...y, start: y.start + n.offset, end: y.end + n.offset, words: y.words.map((v) => ({ ...v, start: v.start + n.offset, end: v.end + n.offset })) })), n.segs), m = Math.ceil(xe() / 1e3 * i);
    for (let y = 0; y < m && !l; y++) {
      let v = y / i;
      d.fillStyle = t, d.fillRect(0, 0, a, s), Bd(d, a, s, v * 1e3, p, o), e || (pi(d, a, s, v * 1e3, n.edit.hook), ui(d, a, s, v * 1e3, n.edit.wm)), await h.add(v, 1 / i), y % 15 === 0 && (Pt(y / m), await yu(0));
    }
    if (l) return;
    await u.finalize(), await r.done(), P(e ? "Caption layer exported. In CapCut set the overlay blend to Difference." : `Caption layer exported. Key out ${t === "#00FF00" ? "green" : t === "#FF00FF" ? "pink" : "blue"} in CapCut.`, 5e3);
  } catch (c) {
    l || (console.error(c), alert("Export failed: " + (c.message || c)), r.abort());
  } finally {
    Nt();
  }
}
var D0 = () => Br(n.caps, n.segs);
b("#exVideo").onclick = q1;
b("#exLayer").onclick = N1;
b("#exSrt").onclick = () => ir(new Blob([Td(D0(), { wordByWord: b("#exWbw").checked, punct: n.style.punct, offset: n.offset })], { type: "text/plain" }), `${En()}.srt`);
b("#exAss").onclick = () => ir(new Blob([$d(D0(), n.style, $o().W, $o().H, n.offset)], { type: "text/plain" }), `${En()}.ass`);
b("#exProj").onclick = () => ir(new Blob([JSON.stringify({ v: 3, file: n.file?.name, caps: n.caps, segs: n.segs, style: n.style, presetId: n.presetId, accentLevel: n.accentLevel, offset: n.offset, edit: n.edit })], { type: "application/json" }), `${En()}-project.json`);
b("#imProj").onclick = () => b("#projFile").click();
b("#projFile").onchange = async (e) => {
  let t = e.target.files[0];
  if (t) try {
    S(), $l(JSON.parse(await t.text())), on(), br(), Pe({ structure: true, style: true, cuts: true }), P("Project opened."), b("#exportDlg").classList.add("hidden");
  } catch {
    alert("That project file could not be read.");
  }
};
Zl();
Sn() || setTimeout(() => P("Add your AssemblyAI key in Settings before opening your first video.", 5e3), 600);
Bo(n.style);
document.fonts.ready.then(() => {
  We(), n.dirty = true, g.dirty = true;
});
"serviceWorker" in navigator && location.protocol.startsWith("http") && navigator.serviceWorker.register("sw.js").catch(() => {
});
var Rs = (e) => {
  let t = document.querySelector(`[data-tab="${e}"]`);
  t && !t.classList.contains("on") && t.click();
};
function Ji(e) {
  if (Vc(), e.tab && Rs(e.tab), (e.prep === "clip" || e.prep === "clip2") && n.segs.length) {
    let t = e.prep === "clip2" && n.segs.length > 1 ? 1 : Math.max(0, rt(n.segs, le()));
    n.selBr = null, n.sel = -1, n.selSeg = t, g.dirty = true, ie();
    let o = document.querySelector('#inspector [data-pt="video"]');
    o && !o.classList.contains("on") && o.click();
  }
  setTimeout(() => q0(e), 120);
}
function q0(e) {
  let t = e.target && document.querySelector(e.target), o = document.createElement("div");
  o.className = "spot-wrap";
  let a = null;
  t && t.offsetParent !== null && (t.scrollIntoView({ block: "center", behavior: "instant" }), a = t.getBoundingClientRect());
  let s = 8, i = a ? `<div class="spot-hole" style="left:${a.left - s}px;top:${a.top - s}px;width:${a.width + s * 2}px;height:${a.height + s * 2}px"></div>` : '<div class="spot-dim"></div>', r = e.act ? '<button class="primary sm" data-sp="try">Try it</button>' : "";
  o.innerHTML = `${i}<div class="spot-tip"><b>${e.title}</b><p>${e.text}</p><div class="spot-btns"><button class="sm" data-sp="list">All new things</button><span class="grow"></span>${r}<button class="sm" data-sp="next">Next</button><button class="sm" data-sp="ok">Got it</button></div></div>`, document.body.appendChild(o);
  let l = o.querySelector(".spot-tip"), c = l.getBoundingClientRect();
  if (a) {
    let u = a.left + a.width / 2 - c.width / 2, h = a.bottom + 14;
    h + c.height > innerHeight - 10 && (h = a.top - c.height - 14), h < 10 && (h = Math.max(10, Math.min(innerHeight - c.height - 10, a.top)), u = a.right + 16 + c.width < innerWidth ? a.right + 16 : a.left - c.width - 16), l.style.left = Math.max(10, Math.min(innerWidth - c.width - 10, u)) + "px", l.style.top = h + "px";
  } else l.style.left = (innerWidth - c.width) / 2 + "px", l.style.top = (innerHeight - c.height) / 2 + "px";
  let d = () => o.remove();
  o.addEventListener("pointerdown", (u) => {
    l.contains(u.target) || d();
  }), o.querySelector('[data-sp="ok"]').onclick = d, o.querySelector('[data-sp="list"]').onclick = () => {
    d(), Xc();
  }, o.querySelector('[data-sp="next"]').onclick = () => {
    d();
    let u = Xo.indexOf(e);
    Ji(Xo[(u + 1) % Xo.length]);
  };
  let f = o.querySelector('[data-sp="try"]');
  f && (f.onclick = () => {
    d();
    let u = en[e.act];
    u && u.run();
  });
}
function Vc() {
  document.querySelectorAll(".guide-dlg,.spot-wrap").forEach((e) => e.remove());
}
function Xc() {
  Vc(), localStorage.setItem("gc:seenNew", Qr), b("#whatsNewBtn").classList.remove("has-new");
  let e = document.createElement("div");
  e.className = "guide-dlg", e.innerHTML = `<div class="guide-box"><div class="guide-head"><div><h3>What's new</h3><p>Click any one and I'll show you where it is.</p></div><button class="sm" data-g="tour">Take the tour</button><button class="icon-x" data-g="x">\xD7</button></div>
    <div class="guide-list">${Xo.map((t, o) => `<button data-f="${o}"><b>${t.title}</b><span>${t.text}</span></button>`).join("")}</div>
    <p class="note" style="margin:10px 2px 0">Lost a tool? Press <kbd>Ctrl K</kbd> and type its name.</p></div>`, document.body.appendChild(e), e.addEventListener("pointerdown", (t) => {
    t.target === e && e.remove();
  }), e.querySelector('[data-g="x"]').onclick = () => e.remove(), e.querySelector('[data-g="tour"]').onclick = () => Ji(Xo[0]), e.querySelectorAll("[data-f]").forEach((t) => t.onclick = () => Ji(Xo[+t.dataset.f]));
}
function j1() {
  let e = [], t = (o, a, s, i = "") => e.push({ name: o, hint: a, run: s, words: (o + " " + a + " " + i).toLowerCase() });
  for (let [o, a] of Object.entries(en)) {
    let [s, i] = String(a.tip || o).split("|");
    t(s, i || a.g || "", () => a.run(), o + " " + (a.g || ""));
  }
  for (let o of Xo) t("Show me: " + o.title, "Where it is and how it works", () => Ji(o), o.text);
  for (let o of fn) t("Template: " + o.name, o.cat, () => i0(o.id), "template motion graphic " + o.cat);
  for (let [o, a] of hn) t("Mark: " + a, "Hand-drawn, draws itself", () => Fs(o), "highlight " + o);
  for (let o of dl) t("Icon: " + o, "Animated icon", () => Ta(o), "icon sticker emoji " + o);
  t("Call-out", "Words with an arrow", xr, "arrow speech someone said"), t("Zoom in", "Push in on a spot and stay", On, "zoom punch in magnify point"), t("Zoom out", "Ease back out after a zoom in", () => Rn(), "zoom out pull back"), t("Marker dots", "Count with dots, then take some away", () => rd(), "dots count minus subtract marker whiteboard"), t("Add text", "T", () => la(), "title words"), t("Define a word", "Definition card", () => Ks(), "dictionary meaning"), t("React to a video", "Reaction layouts", jc, "reaction split duet"), t("Import a folder", "Ctrl+Shift+I", () => Fr(), "folder bulk"), t("Import video", "Ctrl+I", () => ti(), "add clip"), t("Export", "Ctrl+E", () => b("#exportTop").click(), "render save download"), t("New timeline", "Another version of this edit", () => Ai(true), "version copy timeline"), t("Group layers", "Ctrl+G", yc, "compose compound combine"), t("Undo", "Ctrl+Z", () => js(), ""), t("Redo", "Ctrl+Shift+Z", () => $n(), "");
  for (let [o, a] of bi) o !== "none" && t("Transition: " + a, "On the picked cut", () => {
    let s = n.selSeg > 0 ? n.selSeg : Math.max(1, rt(n.segs, le()));
    if (!n.segs[s] || s < 1) return P("Pick the clip after a cut first.");
    S(), n.segs[s].tr = { type: o, ms: 500 }, n.selSeg = s, n.selBr = null, g.dirty = true, n.dirty = true, L(), ie(), P(a + " added.");
  }, "transition cut " + o);
  for (let [o, a] of [["media", "Media"], ["audio", "Audio"], ["text", "Text"], ["captions", "Captions"], ["effects", "Effects"], ["shots", "Framing"], ["script", "Script"]]) t("Open " + a + " tab", "Left panel", () => Rs(o), "tab panel " + o);
  return t("Caption gradient", "Captions tab", () => {
    Rs("captions"), setTimeout(() => q0(Xo.find((o) => o.id === "gradient")), 120);
  }, "gradient colour gold"), t("What's new", "Tour of new features", Xc, "help tutorial guide new"), e;
}
function W0() {
  Vc(), document.querySelectorAll(".find-dlg").forEach((c) => c.remove());
  let e = j1(), t = document.createElement("div");
  t.className = "find-dlg", t.innerHTML = '<div class="find-box"><div class="find-in"><svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5"/></svg><input type="text" placeholder="What do you want to do? Try: zoom, circle, gradient, template" spellcheck="false"></div><div class="find-list"></div></div>', document.body.appendChild(t);
  let o = t.querySelector("input"), a = t.querySelector(".find-list"), s = 0, i = [], r = () => {
    let c = o.value.trim().toLowerCase(), d = c.split(/\s+/).filter(Boolean);
    i = d.length ? e.map((f) => ({ c: f, s: d.every((u) => f.words.includes(u)) ? f.name.toLowerCase().startsWith(c) ? 0 : f.name.toLowerCase().includes(c) ? 1 : 2 : 9 })).filter((f) => f.s < 9).sort((f, u) => f.s - u.s).map((f) => f.c) : e.filter((f) => f.name.startsWith("Show me")).concat(e.filter((f) => !f.name.startsWith("Show me")).slice(0, 6)), i = i.slice(0, 40), s = Math.min(s, Math.max(0, i.length - 1)), a.innerHTML = i.length ? i.map((f, u) => `<button data-i="${u}" class="${u === s ? "on" : ""}"><b>${ze(f.name)}</b><span>${ze(f.hint)}</span></button>`).join("") : '<p class="note" style="padding:14px">Nothing by that name. Try another word.</p>', a.querySelectorAll("[data-i]").forEach((f) => {
      f.onclick = () => l(+f.dataset.i), f.onmousemove = () => {
        s !== +f.dataset.i && (s = +f.dataset.i, a.querySelectorAll("[data-i]").forEach((u) => u.classList.toggle("on", +u.dataset.i === s)));
      };
    });
  }, l = (c) => {
    let d = i[c];
    t.remove(), d && d.run();
  };
  o.oninput = () => {
    s = 0, r();
  }, o.onkeydown = (c) => {
    c.stopPropagation(), c.key === "Escape" ? t.remove() : c.key === "ArrowDown" ? (c.preventDefault(), s = Math.min(i.length - 1, s + 1), r(), a.querySelector(".on")?.scrollIntoView({ block: "nearest" })) : c.key === "ArrowUp" ? (c.preventDefault(), s = Math.max(0, s - 1), r(), a.querySelector(".on")?.scrollIntoView({ block: "nearest" })) : c.key === "Enter" && (c.preventDefault(), l(s));
  }, t.addEventListener("pointerdown", (c) => {
    c.target === t && t.remove();
  }), r(), o.focus();
}
b("#findBtn").onclick = W0;
b("#whatsNewBtn").onclick = Xc;
localStorage.getItem("gc:seenNew") !== Qr && b("#whatsNewBtn").classList.add("has-new");
window.addEventListener("keydown", (e) => {
  (e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === "k" && (e.preventDefault(), e.stopPropagation(), W0());
}, true);
n.sfx = n.sfx || { mute: false, db: 0 };
n.capSfx = n.capSfx || { mode: "off", id: "tick", db: -10, pitch: 1, tone: 0 };
function Ln(e = n.segs, t = n.broll, o = n.caps) {
  if (n.sfx.mute) return [];
  let a = [], s = (r, l) => {
    l && l.id && !l.off && a.push({ o: r - ef(l.id, 48e3, l.pitch || 1) * 1e3, id: l.id, db: (l.db ?? 0) + (n.sfx.db || 0), pitch: l.pitch || 1, tone: l.tone || 0 });
  };
  for (let r of t) r.hidden || !r.sfx || n.layerHide && n.layerHide[Le(r)] || s(ye(r) + (r.sfx.at || 0), r.sfx);
  let i = 0;
  if (e.forEach((r, l) => {
    l > 0 && r.tr && r.tr.type && r.tr.type !== "none" && r.tr.sfx && s(i + (r.tr.sfx.at || 0), r.tr.sfx), i += r.end - r.start;
  }), n.capSfx.mode !== "off") for (let r of o) {
    if (r.hidden || r.words.every((c) => c.cut)) continue;
    let l = r.sfx || (n.capSfx.mode === "all" && !r.sfxOff ? n.capSfx : null);
    l && s(et(r.start), l);
  }
  return a;
}
var Zi = /* @__PURE__ */ new Map();
function Qi(e, t = 0) {
  Wn();
  let o = Ne.ctx;
  if (!o) return;
  let a = e.id + "|" + o.sampleRate + "|" + e.pitch + "|" + e.tone, s = Zi.get(a);
  if (!s) {
    let l = gi(e.id, o.sampleRate, e.pitch, e.tone);
    if (!l) return false;
    let [c, d] = l;
    s = o.createBuffer(2, c.length, o.sampleRate), s.copyToChannel(c, 0), s.copyToChannel(d, 1), Zi.set(a, s);
  }
  if (t / 1e3 >= s.duration) return;
  let i = o.createBufferSource(), r = o.createGain();
  i.buffer = s, r.gain.value = Zt(e.db), i.connect(r), r.connect(Ne.lim || Ne.out || o.destination), i.start(0, Math.max(0, t / 1e3));
}
function _1() {
  if (!(n.media && !n.media.paused)) {
    n._sfxPrev = null;
    return;
  }
  let t = pe(n.segs, le()), o = n._sfxPrev;
  if (n._sfxPrev = t, o == null) {
    for (let a of Ln()) a.o <= t && t - a.o < 8e3 && t - a.o > 30 && Qi(a, t - a.o);
    return;
  }
  if (!(t <= o || t - o > 260)) for (let a of Ln()) a.o > o && a.o <= t && Qi(a, t - a.o);
}
setInterval(_1, 16);
function Sa(e) {
  if (!e || !e.id) return;
  Wn();
  let t = { id: e.id, db: e.db ?? 0, pitch: e.pitch || 1, tone: e.tone || 0 };
  Qi(t) === false && os(e.id).then(() => Qi(t));
}
var Jc = '<svg viewBox="0 0 24 24"><path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/></svg>';
function Nn(e, t) {
  let o = e && e.id;
  return `<div class="sfx-row" data-sxrow>
    <div class="sfx-chip ${o ? "on" : ""}">${Jc}<button class="sfx-name" data-sx="open">${o ? ya[e.id] : "Add a sound"}</button>${o ? '<button class="sfx-ic" data-sx="play" title="Listen">\u25B6</button><button class="sfx-ic" data-sx="off" title="No sound">\xD7</button>' : t ? `<button class="sfx-sug" data-sx="sug" data-v="${t}">+ ${ya[t]}</button>` : ""}</div>
    <div class="sfx-more hidden">
      <input class="sfx-search" data-sxq placeholder="Search 320 sounds: whoosh, riser, boom, pop..." spellcheck="false">
      ${(() => {
    let a = o ? un(e.id) : "", s = Qd(), i = ([l, c]) => `<button data-sxid="${l}" class="${a === l ? "on" : ""}" data-q="${ze((c + " " + l).toLowerCase())}">${ze(c)}</button>`, r = o && ol(a) ? (es.find((l) => l[0] === a) || [])[2] : "";
    return `<div class="sfx-cat">Popular</div><div class="sfx-grid">${Vd.map((l) => es.find((c) => c[0] === l)).filter(Boolean).map(i).join("")}</div><div class="sfx-cat">Your sounds</div><div class="sfx-grid">${s.map(([l, c]) => `<button data-sxid="${l}" class="${a === l ? "on" : ""}" data-q="${ze(c.toLowerCase())}">${ze(c)}<i data-sxdel="${l}" title="Remove">\xD7</i></button>`).join("")}<button class="sfx-add" data-sx="import" title="MP3, WAV or M4A files">+ Add your own</button></div>` + Kd.map((l) => `<details class="sfx-sec" ${l === r ? "open" : ""}><summary>${l}</summary><div class="sfx-grid">${es.filter((c) => c[2] === l).map(i).join("")}</div></details>`).join("");
  })()}
      ${o ? `<div class="field"><label>Volume <b>${(e.db ?? 0) > 0 ? "+" : ""}${e.db ?? 0} dB</b></label><input type="range" data-sxr="db" min="-30" max="8" step="0.5" value="${e.db ?? 0}"></div>
      <div class="field"><label>Pitch <b>${Math.round((e.pitch || 1) * 100)}%</b></label><input type="range" data-sxr="pitch" min="0.5" max="2" step="0.01" value="${e.pitch || 1}"></div>
      <div class="field"><label>Dark or bright <b>${e.tone > 0 ? "Bright" : e.tone < 0 ? "Dark" : "Normal"}</b></label><input type="range" data-sxr="tone" min="-1" max="1" step="0.05" value="${e.tone || 0}"></div>
      <div class="field"><label>Starts <b>${((e.at || 0) / 1e3).toFixed(2)}s</b></label><input type="range" data-sxr="at" min="-1000" max="2000" step="20" value="${e.at || 0}"></div>` : ""}
    </div></div>`;
}
function jn(e, t, o) {
  let a = e && e.querySelector("[data-sxrow]");
  if (!a) return;
  let s = a.querySelector(".sfx-more"), i = () => {
    n.dirty = true, g.dirty = true, L(), a.closest("#inspector") ? ie() : (a.outerHTML = Nn(t()), jn(e, t, o));
  };
  n._sfxOpen && s.classList.remove("hidden");
  let r = a.querySelector("[data-sxq]");
  r && (r.onkeydown = (u) => u.stopPropagation(), r.oninput = () => {
    let u = r.value.trim().toLowerCase();
    a.querySelectorAll(".sfx-sec").forEach((h) => {
      let p = false;
      h.querySelectorAll("[data-sxid]").forEach((m) => {
        let y = !u || m.dataset.q.includes(u);
        m.style.display = y ? "" : "none", p = p || y;
      }), h.style.display = p ? "" : "none", u && (h.open = p);
    });
  }), a.querySelectorAll("[data-sxid]").forEach((u) => u.onmouseenter = () => os(u.dataset.sxid)), a.querySelector('[data-sx="open"]').onclick = () => {
    s.classList.toggle("hidden"), n._sfxOpen = !s.classList.contains("hidden");
  };
  let l = a.querySelector('[data-sx="play"]');
  l && (l.onclick = () => Sa(t()));
  let c = a.querySelector('[data-sx="off"]');
  c && (c.onclick = () => {
    S(), o(null), i();
  });
  let d = a.querySelector('[data-sx="sug"]');
  d && (d.onclick = () => {
    S();
    let u = { id: d.dataset.v, db: 0 };
    o(u), Sa(u), i();
  });
  let f = a.querySelector('[data-sx="import"]');
  f && (f.onclick = () => J1((u) => {
    if (!u.length) return;
    S();
    let h = { ...t() || { db: 0 }, id: u[0] };
    o(h), Sa(h), n._sfxOpen = true, i();
  })), a.querySelectorAll("[data-sxdel]").forEach((u) => u.onclick = (h) => {
    h.stopPropagation(), Z1(u.dataset.sxdel), n._sfxOpen = true, i();
  }), a.querySelectorAll("[data-sxid]").forEach((u) => u.onclick = () => {
    S();
    let h = { ...t() || { db: 0 }, id: u.dataset.sxid };
    o(h), Sa(h), n._sfxOpen = true, i();
  }), a.querySelectorAll("[data-sxr]").forEach((u) => {
    u.oninput = () => {
      u._p || (S(), u._p = true);
      let h = t();
      if (!h) return;
      let p = u.dataset.sxr, m = +u.value;
      h[p] = m, o(h), u.previousElementSibling.querySelector("b").textContent = p === "db" ? (m > 0 ? "+" : "") + m + " dB" : p === "pitch" ? Math.round(m * 100) + "%" : p === "tone" ? m > 0 ? "Bright" : m < 0 ? "Dark" : "Normal" : (m / 1e3).toFixed(2) + "s", n.dirty = true;
    }, u.onchange = () => {
      u._p = false, L(), Sa(t());
    };
  });
}
function Y0(e) {
  S();
  let t = 0;
  for (let o of n.broll) {
    if (o.sfx) continue;
    let a = Zo("item", o);
    a && (o.sfx = { id: a, db: o.kind === "zoom" ? -6 : 0 }, t++);
  }
  return n.segs.forEach((o, a) => {
    a > 0 && o.tr && o.tr.type && o.tr.type !== "none" && !o.tr.sfx && (o.tr.sfx = { id: Zo("transition", o.tr.type), db: -3 }, t++);
  }), n.sfx.mute = false, g.dirty = true, n.dirty = true, L(), ie(), e || P(t ? `Added sounds to ${t} things. Click any of them to change its sound.` : "Everything already has a sound.", 3200), t;
}
function N0() {
  S();
  for (let e of n.broll) delete e.sfx;
  for (let e of n.segs) e.tr && delete e.tr.sfx;
  for (let e of n.caps) delete e.sfx, delete e.sfxOff;
  n.capSfx.mode = "off", g.dirty = true, n.dirty = true, L(), ie(), P("All sounds removed.");
}
function Lo(e) {
  if (n.sfx.auto && e && !e.sfx) {
    let t = Zo("item", e);
    t && (e.sfx = { id: t, db: e.kind === "zoom" ? -6 : 0 });
  }
}
function j0(e) {
  document.querySelectorAll(".swpop").forEach((u) => u.remove());
  let t = document.createElement("div");
  t.className = "swpop sounds-pop";
  let o = n.capSfx.mode, a = Ea() || (n.sel >= 0 && n.caps[n.sel] ? [n.caps[n.sel]] : []);
  t.innerHTML = `<div class="sp-head">${Jc}<b>Sounds</b><span class="grow"></span><span class="muted" style="font-size:11px">On</span><label class="toggle" title="Mute every sound"><input type="checkbox" id="spOn" ${n.sfx.mute ? "" : "checked"}><i></i></label></div>
    <button class="primary wide" id="spAuto">Add sounds to everything</button>
    <div class="ctl" style="margin-top:6px"><span>New things get a sound too</span><label class="toggle"><input type="checkbox" id="spNew" ${n.sfx.auto ? "checked" : ""}><i></i></label></div>
    <div class="field"><label>All sounds <b>${n.sfx.db > 0 ? "+" : ""}${n.sfx.db} dB</b></label><input type="range" id="spDb" min="-24" max="6" step="0.5" value="${n.sfx.db}"></div>
    <div class="lbl">Caption sounds</div>
    <div class="seg" id="spCap"><button data-v="off" class="${o === "off" ? "on" : ""}">Off</button><button data-v="all" class="${o === "all" ? "on" : ""}">All</button><button data-v="picked" class="${o === "picked" ? "on" : ""}">Only some</button></div>
    ${o === "all" ? `<div class="sp-capsnd">${Nn(n.capSfx)}</div>` : ""}
    ${o === "picked" ? `<p class="note">Pick captions on the timeline (click, then Shift-click), then:</p><div class="grid2"><button id="spCapAdd" ${a.length ? "" : "disabled"}>Sound on ${a.length || "picked"}</button><button id="spCapRm" ${a.length ? "" : "disabled"}>Silence ${a.length || "picked"}</button></div>` : ""}
    ${o === "all" && a.length ? `<button class="wide sm" id="spCapMute" style="margin-top:6px">Silence the ${a.length} picked</button>` : ""}
    <button class="wide sm" id="spClear" style="margin-top:10px;color:var(--red)">Remove every sound</button>`, document.body.appendChild(t);
  let s = e.getBoundingClientRect(), i = t.getBoundingClientRect();
  t.style.left = Math.max(8, Math.min(innerWidth - i.width - 8, s.left)) + "px", t.style.top = (s.top - i.height - 8 > 8 ? s.top - i.height - 8 : Math.min(innerHeight - i.height - 8, s.bottom + 8)) + "px";
  let r = () => j0(e);
  t.querySelector("#spOn").onchange = (u) => {
    n.sfx.mute = !u.target.checked, L();
  }, t.querySelector("#spNew").onchange = (u) => {
    n.sfx.auto = u.target.checked, L();
  }, t.querySelector("#spAuto").onclick = () => {
    Y0(), r();
  }, t.querySelector("#spClear").onclick = () => {
    N0(), r();
  };
  let l = t.querySelector("#spDb");
  l.oninput = () => {
    n.sfx.db = +l.value, l.previousElementSibling.querySelector("b").textContent = (n.sfx.db > 0 ? "+" : "") + n.sfx.db + " dB";
  }, l.onchange = () => L(), t.querySelectorAll("#spCap button").forEach((u) => u.onclick = () => {
    S(), n.capSfx.mode = u.dataset.v, L(), g.dirty = true, u.dataset.v === "all" && Sa(n.capSfx), r();
  }), jn(t.querySelector(".sp-capsnd"), () => n.capSfx, (u) => {
    u ? Object.assign(n.capSfx, u) : n.capSfx.mode = "off", L();
  });
  let c = t.querySelector("#spCapAdd");
  c && (c.onclick = () => {
    S();
    for (let u of a) u.sfx = { id: n.capSfx.id || "tick", db: n.capSfx.db ?? -10 }, delete u.sfxOff;
    g.dirty = true, L(), r();
  });
  let d = t.querySelector("#spCapRm");
  d && (d.onclick = () => {
    S();
    for (let u of a) delete u.sfx;
    g.dirty = true, L(), r();
  });
  let f = t.querySelector("#spCapMute");
  f && (f.onclick = () => {
    S();
    for (let u of a) u.sfxOff = true, delete u.sfx;
    g.dirty = true, L(), r();
  }), setTimeout(() => window.addEventListener("pointerdown", function u(h) {
    !t.contains(h.target) && !e.contains(h.target) && (t.remove(), window.removeEventListener("pointerdown", u, true));
  }, true), 0);
}
function er(e) {
  if (!e || e.kind !== "text" || e.icon && e.icon.kind !== "callout" || e.group) return;
  if (st(Ft(e))) return Oe(Ft(e));
  let t = ot[e.id];
  if (!t) return;
  n.media && n.media.pause(), document.querySelectorAll(".onscreen-edit").forEach((c) => c.remove());
  let o = J.width / J.getBoundingClientRect().width, a = e.icon && e.icon.kind === "callout", s = document.createElement("textarea");
  s.className = "onscreen-edit", s.value = a ? e.icon.text || "" : e.text.str || "", Object.assign(s.style, { left: t.x / o + "px", top: t.y / o + "px", width: Math.max(160, t.w / o) + "px", minHeight: Math.max(40, t.h / o) + "px", fontFamily: `'${e.text.font}'`, fontSize: Math.max(13, Math.min(30, e.text.size * (J.height / 1920) / o * 0.6)) + "px" }), Wo.appendChild(s), s.focus(), s.select();
  let i = false, r = false;
  setTimeout(() => {
    r = true;
  }, 250);
  let l = (c) => {
    i || (i = true, c && (S(), a ? (e.icon.text = s.value.slice(0, 160), e.name = e.icon.text.split(`
`)[0].slice(0, 30) || "Call-out") : (e.text.str = s.value, e.name = s.value.split(`
`)[0].slice(0, 30) || "Text"), g.dirty = true, L(), ie()), s.remove(), n.dirty = true);
  };
  s.onkeydown = (c) => {
    c.stopPropagation(), c.key === "Enter" && !c.shiftKey ? (c.preventDefault(), l(true)) : c.key === "Escape" && l(false);
  }, s.onblur = () => {
    if (!r) {
      setTimeout(() => s.isConnected && s.focus(), 0);
      return;
    }
    l(true);
  };
}
var G1 = { sound: Jc.replace('<svg viewBox="0 0 24 24">', "").replace("</svg>", ""), color: '<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 010 16" fill="currentColor"/>', anim: '<path d="M12 3c.6 4 2 5.4 6 6-4 .6-5.4 2-6 6-.6-4-2-5.4-6-6 4-.6 5.4-2 6-6z"/>', edit: '<path d="M4 20l4.2-1 10-10a2.1 2.1 0 00-3-3l-10 10L4 20z"/>', props: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>', del: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>' }, uo = (() => {
  try {
    return JSON.parse(localStorage.getItem("gk:qbar") || "{}");
  } catch {
    return {};
  }
})();
function Nl() {
  try {
    localStorage.setItem("gk:qbar", JSON.stringify(uo));
  } catch {
  }
  _0();
}
function _0() {
  let e = b("#qbToggle");
  e && e.classList.toggle("on", !uo.off);
}
function Zc(e) {
  uo.off = e != null ? !e : !uo.off, Nl();
  let t = b("#qbar");
  t && uo.off && t.classList.add("hidden"), P(uo.off ? "On-screen bar hidden. Press Shift+H or the bar button under the video to bring it back." : "On-screen bar on.", 2200);
}
function G0() {
  if (uo.off || n.media && !n.media.paused || [...document.querySelectorAll(".overlay, .ptype-dlg, .guide-dlg, #findDlg")].some((o) => o.getClientRects().length && getComputedStyle(o).visibility !== "hidden") || oo && oo.style.display === "block" || !n.media || !n.media.paused || g.drag || D) return null;
  let e = J.getBoundingClientRect(), t = e.width / (J.width || 1);
  if (n.selBr) {
    let o = n.broll.find((s) => s.id === n.selBr);
    if (!o || o.react) return null;
    let a = ot[o.id];
    return o.kind === "zoom" && (a = kr(o)), a ? { kind: "layer", it: o, r: { x: e.left + a.x * t, y: e.top + a.y * t, w: a.w * t, h: a.h * t } } : null;
  }
  if (n.sel >= 0 && n.caps[n.sel] && n.lastBox && n.lastCi === n.sel) {
    let o = n.lastBox;
    return { kind: "cap", c: n.caps[n.sel], r: { x: e.left + o.x * t, y: e.top + o.y * t, w: o.w * t, h: o.h * t } };
  }
  return null;
}
function U1(e) {
  if (e.kind === "cap") return ["sound", "color", "edit", "props"];
  let t = e.it, o = ["sound"];
  return t.kind === "zoom" ? ["sound", "props", "del"] : ((t.kind === "text" || t.kind === "card") && o.push("color"), t.kind === "text" && !t.icon && !t.group && o.push("anim"), t.kind === "text" && (!t.icon || t.icon.kind === "callout") && !t.group && o.push("edit"), o.push("props", "del"), o);
}
var K1 = { sound: "Sound", color: "Colour", anim: "Animate", edit: "Type here", props: "All settings", del: "Delete" };
function V1() {
  let e = b("#qbar"), t = G0();
  if (!t) {
    e && !e.classList.contains("hidden") && e.classList.add("hidden");
    return;
  }
  e || (e = document.createElement("div"), e.id = "qbar", e.className = "qbar hidden", document.body.appendChild(e));
  let o = ["grip", ...U1(t), "hide"], a = o.join() + (t.kind === "cap" ? "c" + n.sel : t.it.id) + (t.kind === "cap" ? !!t.c.sfx : !!t.it.sfx);
  if (e._key !== a) {
    e._key = a;
    let c = t.kind === "cap" ? !!(t.c.sfx || n.capSfx.mode === "all" && !t.c.sfxOff) : !!t.it.sfx;
    e.innerHTML = o.map((f) => f === "grip" ? '<span class="qb-grip" title="Drag to move. Double-click to let it follow again"><svg viewBox="0 0 24 24"><path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01"/></svg></span>' : f === "hide" ? '<button data-qbh class="qb-x" title="Hide the bar (Shift+H)"><svg viewBox="0 0 24 24"><path d="M7 7l10 10M17 7L7 17"/></svg></button>' : `<button data-qb="${f}" class="${f === "sound" && c ? "on" : ""} ${f === "del" ? "danger" : ""}" title="${K1[f]}"><svg viewBox="0 0 24 24">${G1[f]}</svg></button>`).join(""), e.querySelectorAll("[data-qb]").forEach((f) => f.onclick = (u) => {
      u.stopPropagation(), X1(f.dataset.qb, f);
    }), e.querySelector("[data-qbh]").onclick = (f) => {
      f.stopPropagation(), Zc(false);
    };
    let d = e.querySelector(".qb-grip");
    d.onpointerdown = (f) => {
      f.preventDefault(), f.stopPropagation();
      let u = e.getBoundingClientRect(), h = f.clientX - u.left, p = f.clientY - u.top;
      d.setPointerCapture(f.pointerId), d.onpointermove = (m) => {
        let y = J.getBoundingClientRect();
        uo.pin = { x: (m.clientX - h - y.left) / y.width, y: (m.clientY - p - y.top) / y.height }, e.style.left = m.clientX - h + "px", e.style.top = m.clientY - p + "px";
      }, d.onpointerup = () => {
        d.onpointermove = null, Nl();
      };
    }, d.ondblclick = () => {
      delete uo.pin, Nl(), e._key = "";
    };
  }
  if (e.classList.remove("hidden"), uo.pin) {
    let c = J.getBoundingClientRect(), d = e.getBoundingClientRect();
    e.querySelector(".qb-grip").onpointermove || (e.style.left = Math.max(4, Math.min(innerWidth - d.width - 4, c.left + uo.pin.x * c.width)) + "px", e.style.top = Math.max(4, Math.min(innerHeight - d.height - 4, c.top + uo.pin.y * c.height)) + "px");
    return;
  }
  let s = e.getBoundingClientRect(), i = Math.max(8, Math.min(innerWidth - s.width - 8, t.r.x + t.r.w / 2 - s.width / 2)), r = t.r.y - s.height - 10, l = J.getBoundingClientRect();
  r < l.top + 4 && (r = t.r.y + t.r.h + 10), e.style.left = Math.round(i) + "px", e.style.top = Math.round(r) + "px";
}
function Sl(e, t, o) {
  document.querySelectorAll(".qbpop").forEach((r) => r.remove());
  let a = document.createElement("div");
  a.className = "qbpop", a.innerHTML = t, document.body.appendChild(a);
  let s = e.getBoundingClientRect(), i = a.getBoundingClientRect();
  return a.style.left = Math.max(8, Math.min(innerWidth - i.width - 8, s.left + s.width / 2 - i.width / 2)) + "px", a.style.top = (s.top - i.height - 8 > 8 ? s.top - i.height - 8 : s.bottom + 8) + "px", o(a), setTimeout(() => window.addEventListener("pointerdown", function r(l) {
    !a.contains(l.target) && !e.contains(l.target) && (a.remove(), window.removeEventListener("pointerdown", r, true));
  }, true), 0), a;
}
function X1(e, t) {
  let o = G0();
  if (!o) return;
  let a = o.it, s = o.c, i = () => {
    n.dirty = true, g.dirty = true, L(), ie();
    let r = b("#qbar");
    r && (r._key = "");
  };
  if (e === "props") {
    let r = b("#inspector");
    r.scrollTop = 0, r.classList.remove("flash"), r.offsetWidth, r.classList.add("flash");
    return;
  }
  if (e === "del") {
    a && qn(a.id);
    return;
  }
  if (e === "edit") {
    s ? dr(n.sel) : er(a);
    return;
  }
  if (e === "sound") {
    let r = () => s ? s.sfx || (n.capSfx.mode === "all" && !s.sfxOff ? { ...n.capSfx } : null) : a.sfx || null, l = (d) => {
      s ? d ? (s.sfx = d, delete s.sfxOff, n.capSfx.mode === "off" && (n.capSfx.mode = "picked")) : (delete s.sfx, n.capSfx.mode === "all" && (s.sfxOff = true)) : d ? a.sfx = d : delete a.sfx, i();
    }, c = s ? "tick" : Zo("item", a);
    n._sfxOpen = true, Sl(t, `<div class="qb-snd">${Nn(r(), c)}</div>`, (d) => jn(d.querySelector(".qb-snd"), r, l));
    return;
  }
  if (e === "color") {
    let r = s ? Mt().color : a.icon ? a.icon.kind === "callout" ? a.icon.boxColor : a.icon.color : a.kind === "card" ? a.card.theme : a.text.color, l = ["#FFFFFF", "#111111", "#FFD400", "#F5B94A", "#22C55E", "#3B82F6", "#FF4D6D", "#A855F7", "#E8540F"], c = s || a.kind === "text" && !a.icon && !a.group, d = a && a.kind === "card" ? `<div class="lbl" style="margin-top:0">Colours</div><div class="qb-themes">${Object.entries(Ka).map(([u, h]) => `<button data-th="${u}" class="${r === u ? "on" : ""}" style="background:${h.bg};color:${h.fg}">Aa<i style="background:${h.acc}"></i></button>`).join("")}</div>` : `<div class="lbl" style="margin-top:0">${a && a.icon && a.icon.kind === "callout" ? "Box colour" : "Colour"}</div><div class="icon-sw">${l.map((u) => `<button data-cl="${u}" class="${String(r || "").toUpperCase() === u ? "on" : ""}" style="background:${u}"></button>`).join("")}<input type="color" data-clc value="${/^#[0-9a-f]{6}$/i.test(r || "") ? r : "#ffffff"}"></div>
        ${c ? `<div class="lbl">Gradient</div><div class="grad-pre">${gr.map(([u, h]) => `<button data-gr="${u},${h}" style="background:linear-gradient(180deg,${u},${h})"></button>`).join("")}<button data-gr="off" style="background:#222;color:#aaa;font-size:11px">\xD7</button></div>` : ""}`, f = (u) => {
      if (s) {
        let h = mo();
        h.color = u, h.gradOn && (h.gradOn = false), We(), ht();
      } else a.icon ? a.icon.kind === "callout" ? a.icon.boxColor = u : a.icon.color = u : (a.text.color = u, a.text.grad && (a.text.grad.on = false));
    };
    Sl(t, d, (u) => {
      u.querySelectorAll("[data-cl]").forEach((p) => p.onclick = () => {
        S(), f(p.dataset.cl), i(), u.querySelectorAll("[data-cl]").forEach((m) => m.classList.toggle("on", m === p));
      });
      let h = u.querySelector("[data-clc]");
      h && (h.oninput = () => {
        f(h.value), n.dirty = true;
      }, h.onchange = () => {
        S(), i();
      }), u.querySelectorAll("[data-gr]").forEach((p) => p.onclick = () => {
        S();
        let m = p.dataset.gr === "off", [y, v] = m ? [] : p.dataset.gr.split(",");
        if (s) {
          let w = mo();
          m ? w.gradOn = false : (w.grad1 = y, w.grad2 = v, w.gradOn = true), We(), ht();
        } else a.text.grad = m ? { ...a.text.grad || {}, on: false } : { on: true, c1: y, c2: v, dir: a.text.grad && a.text.grad.dir || "v" };
        i();
      }), u.querySelectorAll("[data-th]").forEach((p) => p.onclick = () => {
        S(), a.card.theme = p.dataset.th, i(), u.querySelectorAll("[data-th]").forEach((m) => m.classList.toggle("on", m === p));
      });
    });
    return;
  }
  if (e === "anim") {
    let r = a.text.anim || "none";
    Sl(t, `<div class="lbl" style="margin-top:0">Animate the words</div><div class="ta-grid">${sl.map(([l, c]) => `<button data-ta2="${l}" class="${r === l ? "on" : ""}">${c}</button>`).join("")}</div>`, (l) => {
      l.querySelectorAll("[data-ta2]").forEach((c) => c.onclick = () => {
        S();
        let d = c.dataset.ta2;
        if (a.text.anim = d, d !== "none") {
          a.in = "none";
          let f = vi(d, (a.text.str || "").replace(/\s/g, "").length || 1);
          if (a.dur < f + 900 && (a.dur = Math.round(f + 900)), n.sfx.auto || a.sfx) {
            let u = Zo("item", a);
            u && (!a.sfx || a.sfx.auto) && (a.sfx = { id: u, db: 0, auto: true });
          }
        } else a.in = "pop";
        i(), l.querySelectorAll("[data-ta2]").forEach((f) => f.classList.toggle("on", f === c)), Re(ye(a)), n.media.paused && $t();
      });
    });
  }
}
setInterval(() => {
  try {
    V1();
  } catch {
  }
}, 120);
var Qc = { reel: { name: "Reel or short", sub: "TikTok, Instagram, Shorts", aspect: "9:16", tab: "text", sounds: true, tools: ["undo", "redo", "sounds", "zoom", "addText", "okIcon", "callout", "circle", "splitCap", "color", "font"], ic: '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 9.5v5l4-2.5z"/>' }, trailer: { name: "Trailer", sub: "Podcast trailer, promo, teaser", aspect: "16:9", tab: "media", sounds: true, tools: ["undo", "redo", "sounds", "blade", "splitVid", "delSel", "zoom", "addText", "marker"], ic: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M3 9h18M3 15h18M7 6l2 3M12 6l2 3M17 6l2 3"/>' }, youtube: { name: "YouTube video", sub: "Long form, landscape", aspect: "16:9", tab: "text", sounds: false, tools: ["undo", "redo", "sounds", "zoom", "addText", "define", "callout", "splitVid", "delSel"], ic: '<rect x="3" y="6" width="18" height="12" rx="3"/><path d="M10.5 9.5v5l4-2.5z"/>' }, talking: { name: "Talking head", sub: "Just you, with captions", aspect: "9:16", tab: "captions", sounds: false, tools: ["undo", "redo", "sounds", "mergePrev", "mergeNext", "splitCap", "newLine", "color", "font"], ic: '<circle cx="12" cy="9" r="3.5"/><path d="M5.5 20c1-3.6 3.6-5.5 6.5-5.5s5.5 1.9 6.5 5.5"/><path d="M4 4h4M16 4h4"/>' } };
function ed(e, t) {
  let o = Qc[e];
  if (o) {
    if (n.ptype = e, !n.isAudio) {
      let a = document.querySelector(`#aspectSeg [data-v="${o.aspect}"]`);
      a && a.click();
    }
    nt.splice(0, nt.length, ...o.tools), As(), n.sfx.auto = !!o.sounds, Rs(o.tab), Hs(), L(), t || P(`Set up for a ${o.name.toLowerCase()}: ${o.aspect} frame, the tools you need on the bar${o.sounds ? ", and new things get sounds" : ""}. Everything else is still there.`, 4200);
  }
}
function Hs() {
  let e = b("#ptypeChip");
  if (!e) {
    e = document.createElement("button"), e.id = "ptypeChip", e.className = "ptype-chip";
    let o = b("#capChip");
    o.parentElement.insertBefore(e, o), e.onclick = () => td();
  }
  let t = Qc[n.ptype];
  e.innerHTML = t ? `<svg viewBox="0 0 24 24">${t.ic}</svg>${t.name}` : '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>What are you making?', e.classList.toggle("unset", !t);
}
function td() {
  document.querySelectorAll(".ptype-dlg").forEach((t) => t.remove());
  let e = document.createElement("div");
  e.className = "ptype-dlg", e.innerHTML = `<div class="ptype-box"><h3>What are you making?</h3><p>I'll set the frame and put the right tools on your bar. You can still use everything.</p>
    <div class="ptype-grid">${Object.entries(Qc).map(([t, o]) => `<button data-pt="${t}" class="${n.ptype === t ? "on" : ""}"><svg viewBox="0 0 24 24">${o.ic}</svg><b>${o.name}</b><span>${o.sub}</span><em>${o.aspect}</em></button>`).join("")}</div>
    <button class="sm ghost" data-pt="skip" style="margin-top:12px">Skip for now</button></div>`, document.body.appendChild(e), e.querySelectorAll("[data-pt]").forEach((t) => t.onclick = () => {
    e.remove(), t.dataset.pt !== "skip" && ed(t.dataset.pt);
  }), e.addEventListener("pointerdown", (t) => {
    t.target === e && e.remove();
  });
}
var U0 = /* @__PURE__ */ (() => {
  let e;
  return () => e || (e = new Promise((t, o) => {
    let a = indexedDB.open("gk-sfx", 1);
    a.onupgradeneeded = () => a.result.createObjectStore("s"), a.onsuccess = () => t(a.result), a.onerror = () => o(a.error);
  }));
})(), od = async (e, t) => {
  let o = await U0();
  return new Promise((a, s) => {
    let i = o.transaction("s", e), r = t(i.objectStore("s"));
    i.oncomplete = () => a(r && r.result), i.onerror = () => s(i.error);
  });
};
async function ad(e, t, o) {
  Wn();
  let s = await (Ne.ctx || new OfflineAudioContext(2, 1, 48e3)).decodeAudioData(o.slice(0)), i = s.getChannelData(0).slice(), r = (s.numberOfChannels > 1 ? s.getChannelData(1) : s.getChannelData(0)).slice(), l = 0;
  for (; l < i.length - 1 && Math.abs(i[l]) < 4e-3 && Math.abs(r[l]) < 4e-3; ) l++;
  l = Math.max(0, l - Math.floor(2e-3 * s.sampleRate)), Jd(e, t, i.subarray(l), r.subarray(l), s.sampleRate);
  for (let c of [...Zi.keys()]) c.startsWith(e + "|") && Zi.delete(c);
}
function J1(e) {
  let t = document.createElement("input");
  t.type = "file", t.accept = "audio/*,.mp3,.wav,.m4a,.aac,.ogg", t.multiple = true, t.onchange = async () => {
    let o = [];
    for (let a of t.files) {
      if (a.size > 25e6) {
        P(`${a.name} is too big. Keep sounds under 25 MB.`);
        continue;
      }
      let s = "u:" + a.name.replace(/\W+/g, "").slice(0, 20) + ":" + a.size, i = a.name.replace(/\.[^.]+$/, "").slice(0, 28);
      try {
        let r = await a.arrayBuffer();
        await ad(s, i, r), await od("readwrite", (l) => l.put({ name: i, buf: r }, s)), o.push(s);
      } catch {
        P(`Could not read ${a.name}. Try an MP3 or WAV.`);
      }
    }
    o.length && P(o.length === 1 ? 'Sound added to "Your sounds".' : `${o.length} sounds added to "Your sounds".`, 2600), e && e(o);
  }, t.click();
}
async function Z1(e) {
  Zd(e);
  try {
    await od("readwrite", (t) => t.delete(e));
  } catch {
  }
}
(async () => {
  try {
    let t = (await U0()).transaction("s"), o = t.objectStore("s"), a = await new Promise((i) => {
      let r = o.getAllKeys();
      r.onsuccess = () => i(r.result);
    }), s = await new Promise((i) => {
      let r = o.getAll();
      r.onsuccess = () => i(r.result);
    });
    for (let i = 0; i < a.length; i++) await ad(a[i], s[i].name, s[i].buf).catch(() => {
    });
  } catch {
  }
})();
setInterval(() => {
  try {
    n.media && al(Ln().map((e) => e.id));
  } catch {
  }
}, 2500);
function Q1() {
  let e = new Set(Ln().map((s) => s.id + "|" + s.pitch + "|" + s.tone)), t = Ne.ctx && Ne.ctx.sampleRate || 48e3, o = [...e], a = () => {
    let s = o.shift();
    if (!s) return;
    let [i, r, l] = s.split("|");
    try {
      gi(i, t, +r, +l);
    } catch {
    }
    (window.requestIdleCallback || setTimeout)(a);
  };
  a();
}
setTimeout(Q1, 2500);
function kn() {
  return kn.m || (kn.m = /* @__PURE__ */ new Map());
}
function eg(e, t = "dark") {
  let o = e + "|" + t;
  if (kn().has(o)) return kn().get(o);
  let a = document.createElement("canvas");
  a.width = 320, a.height = 200;
  let s = a.getContext("2d"), i = { tpl: e, theme: t, ...JSON.parse(JSON.stringify(cs[e] || {})) }, r = { card: i, dur: 4e3 };
  if (e === "lower3") {
    s.fillStyle = "#2a2a30", s.fillRect(0, 0, 320, 200);
    let c = s.createLinearGradient(0, 0, 320, 200);
    c.addColorStop(0, "#3a3a44"), c.addColorStop(1, "#1a1a1f"), s.fillStyle = c, s.fillRect(0, 0, 320, 200);
  }
  try {
    ds(s, r, 320, 200, 2600, "Montserrat", null);
  } catch {
  }
  let l = a.toDataURL("image/jpeg", 0.82);
  return kn().set(o, l), l;
}
function K0(e, t) {
  let o = [...e.querySelectorAll("[data-cthumb]")], a = 0, s = () => {
    let i = o[a++];
    i && (i.src = eg(i.dataset.cthumb, t || "dark"), requestAnimationFrame(s));
  };
  s();
}
Promise.all(["Instrument Serif", "Inter Semibold", "Inter Medium"].flatMap((e) => [wt(e, false), e === "Instrument Serif" ? wt(e, true) : null]).filter(Boolean)).then(() => {
  kn().clear(), n.dirty = true, g.dirty = true;
}).catch(() => {
});
function tg(e) {
  if (Oe("br")) return;
  if (n.isAudio || !n.media) return P("Cards need a video project.");
  S();
  let t = JSON.parse(JSON.stringify(cs[e] || {})), [o, a] = Ti[e] || [3e3, 6e3], s = Math.round(Math.min(a, Math.max(o, 4e3))), i = Math.min(pe(n.segs, le()), Math.max(0, xe() - s)), r = lo.includes(e) && e !== "lower3" ? Kt.theme && Kt.theme !== "dark" ? Kt.theme : "dark" : Kt.theme || "dark", l = Us({ tpl: e, theme: r, ...t }, i, s, "fill");
  l.auto = false, Lo(l), n.broll.push(l), Ve(l.id), g.dirty = true, n.dirty = true, L(), mt(), P("Added. Change the words in the right panel.", 2200);
}
function V0() {
  return `<div class="card-shelf">${gn.filter((e) => lo.includes(e[0])).map(([e, t]) => `<button data-addcard="${e}"><img alt="" data-cthumb="${e}"><span>${t}</span></button>`).join("")}</div>`;
}
function X0(e) {
  e.querySelectorAll("[data-addcard]").forEach((t) => t.onclick = () => tg(t.dataset.addcard)), K0(e, "dark");
}
{
  let e = document.querySelector("#qbToggle");
  e && (e.onclick = () => Zc()), _0();
}
window.addEventListener("keydown", (e) => {
  e.key === "H" && e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && !document.activeElement.isContentEditable && Zc();
});
var og = { headline: ["Headline font", "Label and line font", "Starred words font"], kinetic: ["Font", null, "Starred words font"], lower3: ["Name font", "Role font"], post: ["Name font", "Post text font"], ring: ["Number font", "Words font"], bars: ["Title and numbers font", "Labels font"], timeline: ["Years and title font", "Words font"], chat: [null, "Messages font"], search: [null, "Search text font"], film: ["Title font", "Small line font"] }, J0 = [["x", "Move left / right", -1, 1, 5e-3, (e) => Math.round(e * 100) + "%"], ["y", "Move up / down", -1, 1, 5e-3, (e) => Math.round(e * 100) + "%"], ["s", "Scale", 0.1, 3, 0.01, (e) => Math.round(e * 100) + "%"], ["r", "Rotate", -360, 360, 1, (e) => Math.round(e) + "\xB0"], ["o", "Opacity", 0, 1, 0.01, (e) => Math.round(e * 100) + "%"]], nd = { x: 0, y: 0, s: 1, r: 0, o: 1 }, sd = (e) => pe(n.segs, le()) - ye(e);
function tr(e, t) {
  let o = Math.round(sd(e));
  if (o < 0 || o > e.dur) return null;
  e.kf = e.kf || [];
  let a = e.kf.find((s) => Math.abs(s.t - o) <= 40);
  if (!a && t) {
    let s = nn(e.kf, o) || nd;
    a = { t: o, x: s.x, y: s.y, s: s.s, r: s.r, o: s.o, e: "smooth" }, e.kf.push(a), e.kf.sort((i, r) => i.t - r.t);
  }
  return a;
}
var Z0 = [["slideL", "Slide in from left", (e) => [{ t: 0, x: -0.6, o: 0, e: "out" }, { t: 700 }]], ["rise", "Float up", (e) => [{ t: 0, y: 0.08, o: 0, e: "out" }, { t: 600 }]], ["grow", "Grow in", (e) => [{ t: 0, s: 0.3, o: 0, e: "back" }, { t: 550 }]], ["spin", "Spin in", (e) => [{ t: 0, s: 0.2, r: -180, o: 0, e: "out" }, { t: 700 }]], ["push", "Slow push", (e) => [{ t: 0, s: 1, e: "linear" }, { t: e.dur, s: 1.12 }]], ["exit", "Drop out at the end", (e) => [{ t: Math.max(0, e.dur - 600), e: "in" }, { t: e.dur, y: 0.1, o: 0 }]]];
function ag(e) {
  let t = sd(e), o = t >= 0 && t <= e.dur, a = nn(e.kf, t) || nd, s = o && e.kf && e.kf.find((r) => Math.abs(r.t - t) <= 40), i = (e.kf || []).length;
  return `<div data-kfed>
    <p class="note">${i ? "Change anything below, or drag the layer on the video, and a keyframe is set at the playhead. Move the playhead and change it again: it glides between them." : "Move the playhead, then change anything below (or press \u25C6). That sets the first keyframe. Move the playhead and change it again to make it move."}</p>
    ${o ? "" : '<p class="note" style="color:#ffb35c">The playhead is not on this layer. Move it over the layer to set keyframes.</p>'}
    <div class="kf-now"><span class="mono">${it(Math.max(0, t))}</span><button class="kf-dia ${s ? "on" : ""}" data-kfa="toggle" ${o ? "" : "disabled"} title="${s ? "Remove the keyframe here" : "Set a keyframe here"}">\u25C6</button>
      <button class="sm" data-kfa="prev" title="Previous keyframe">\u2039</button><button class="sm" data-kfa="next" title="Next keyframe">\u203A</button><span class="grow"></span>${i ? '<button class="sm ghost" data-kfa="clear">Clear all</button>' : ""}</div>
    ${J0.map(([r, l, c, d, f, u]) => `<div class="field kf-prop"><label>${l} <b>${u(a[r])}</b></label><input type="range" data-kfp="${r}" min="${c}" max="${d}" step="${f}" value="${a[r]}" ${o ? "" : "disabled"}></div>`).join("")}
    ${i ? `<div class="lbl">Keyframes</div><div class="kf-list">${e.kf.map((r, l) => `<div class="kf-row ${s === r ? "on" : ""}"><button class="kf-t mono" data-kfgo="${l}">\u25C6 ${it(r.t)}</button>${l < i - 1 ? `<select data-kfe="${l}" title="How it moves to the next keyframe">${Wa.map(([c, d]) => `<option value="${c}" ${(r.e || "smooth") === c ? "selected" : ""}>${d}</option>`).join("")}</select>` : '<span class="muted" style="font-size:11px">last</span>'}<button class="kf-del" data-kfdel="${l}" title="Delete">\xD7</button></div>`).join("")}</div>` : ""}
    <div class="lbl">Quick moves</div><div class="kf-pre">${Z0.map(([r, l]) => `<button data-kfpre="${r}">${l}</button>`).join("")}</div>
  </div>`;
}
function ng(e, t) {
  let o = () => {
    n.dirty = true, g.dirty = true, L(), ie();
  };
  e.querySelectorAll("[data-kfp]").forEach((a) => {
    let s = false;
    a.oninput = () => {
      s || (S(), s = true);
      let i = tr(t, true);
      if (!i) return;
      let r = a.dataset.kfp, l = +a.value;
      i[r] = l;
      let c = J0.find((d) => d[0] === r)[5];
      a.previousElementSibling.querySelector("b").textContent = c(l), n.dirty = true, g.dirty = true;
    }, a.onchange = () => {
      s = false, L(), ie();
    };
  }), e.querySelectorAll("[data-kfa]").forEach((a) => a.onclick = () => {
    let s = a.dataset.kfa, i = sd(t), r = t.kf || [];
    if (s === "toggle") {
      S();
      let l = r.find((c) => Math.abs(c.t - i) <= 40);
      l ? t.kf = r.filter((c) => c !== l) : tr(t, true), t.kf && !t.kf.length && delete t.kf, o();
    } else if (s === "clear") S(), delete t.kf, o(), P("Keyframes cleared.");
    else {
      let l = r.map((d) => d.t), c = s === "next" ? l.find((d) => d > i + 41) : [...l].reverse().find((d) => d < i - 41);
      c != null && (n.media && n.media.pause(), Re(ye(t) + c), setTimeout(ie, 60));
    }
  }), e.querySelectorAll("[data-kfgo]").forEach((a) => a.onclick = () => {
    n.media && n.media.pause(), Re(ye(t) + t.kf[+a.dataset.kfgo].t), setTimeout(ie, 60);
  }), e.querySelectorAll("[data-kfe]").forEach((a) => a.onchange = () => {
    S(), t.kf[+a.dataset.kfe].e = a.value, o();
  }), e.querySelectorAll("[data-kfdel]").forEach((a) => a.onclick = () => {
    S(), t.kf.splice(+a.dataset.kfdel, 1), t.kf.length || delete t.kf, o();
  }), e.querySelectorAll("[data-kfpre]").forEach((a) => a.onclick = () => {
    S();
    let s = Z0.find((l) => l[0] === a.dataset.kfpre), i = s[2](t).map((l) => ({ ...nd, e: "smooth", ...l, t: Math.max(0, Math.min(t.dur, l.t)) })), r = (t.kf || []).filter((l) => !i.some((c) => Math.abs(c.t - l.t) < 60));
    t.kf = [...r, ...i].sort((l, c) => l.t - c.t), a.dataset.kfpre !== "exit" && a.dataset.kfpre !== "push" && (t.in = "none"), a.dataset.kfpre === "exit" && (t.out = "none"), o(), Re(ye(t) + Math.max(0, i[0].t - 300)), n.media.paused && $t();
  });
}
function sg(e, t) {
  for (let o of n.broll) {
    if (!o.kf || !o.kf.length) continue;
    let a = t.ov.find((r) => r.layer === Le(o));
    if (!a) continue;
    let s = ye(o), i = a.y + a.h - 7;
    for (let r of o.kf) {
      let l = me(s + r.t);
      l < he || l > g.w || (e.save(), e.translate(l, i), e.rotate(Math.PI / 4), e.fillStyle = n.selBr === o.id ? "#ffd76a" : "rgba(255,215,106,.75)", e.strokeStyle = "rgba(0,0,0,.6)", e.lineWidth = 1, e.fillRect(-3.5, -3.5, 7, 7), e.strokeRect(-3.5, -3.5, 7, 7), e.restore());
    }
  }
}
function Q0(e, t) {
  let o = Math.round(t - ye(e));
  if (o < 80 || o > e.dur - 80) return P("Put the playhead inside the layer to split it.");
  if (Oe(Ft(e))) return;
  S();
  let a = zt(), s = JSON.parse(JSON.stringify(e));
  if (s.id = a, s.t = Xe(n.segs, ye(e) + o), s.dur = e.dur - o, e.dur = o, e.kind !== "card" && n.bfiles[e.id] && (n.bfiles[a] = n.bfiles[e.id]), e.kind === "video" && (s.srcIn = (e.srcIn || 0) + o), e.kf) {
    let i = nn(e.kf, o), r = e.kf.filter((l) => l.t > o).map((l) => ({ ...l, t: l.t - o }));
    e.kf = [...e.kf.filter((l) => l.t < o), { ...i, t: o, e: "smooth" }], s.kf = [{ ...i, t: 0, e: "smooth" }, ...r];
  }
  e.out = "none", s.in = "none", delete s.sfx, n.broll.push(s), g.dirty = true, n.dirty = true, L(), mt(), Ve(a);
}
function ep(e, t) {
  let o = Le(e), a = n.broll.map(Le), s = t >= ye(e) + 80 && t <= ye(e) + e.dur - 80, i = e.kind === "zoom" ? "zoom" : e.group ? "group" : e.icon ? e.icon.kind || "icon" : e.react ? "react" : e.kind, r = () => {
    n.dirty = true, g.dirty = true, L(), ie();
  }, l = (d) => () => {
    n.ptab.broll = d, ie();
    let f = b("#inspector");
    f.classList.remove("flash"), f.offsetWidth, f.classList.add("flash");
  }, c = [];
  if (i === "zoom") {
    let d = e.zoom.mode || "inout";
    c.push(...[["in", "Zoom in and stay"], ["inout", "Zoom in and back out"], ["out", "Zoom out"]].map(([f, u]) => ({ label: (d === f ? "\u2713 " : "") + u, run: () => {
      S(), e.zoom.mode = f, r();
    } }))), d === "in" && c.push({ label: "Add a zoom out after this", run: () => Rn(e) }), c.push("-", ...Wa.filter(([f]) => f !== "hold").map(([f, u]) => ({ label: ((e.zoom.feel || "smooth") === f ? "\u2713 " : "") + "Feel: " + u, run: () => {
      S(), e.zoom.feel = f, delete e.zoom.style, r();
    } })), "-");
  } else i === "text" ? c.push({ label: "Type on the video", key: "Double-click", run: () => {
    n.media && n.media.pause(), Re(ye(e) + Math.min(400, e.dur / 2)), setTimeout(() => er(e), 120);
  } }, { label: "Font, colour and size\u2026", run: l("br") }, { label: "Animate the words\u2026", run: l("br") }, "-") : i === "card" ? c.push({ label: "Change the words\u2026", run: l("br") }, { label: "Change card type\u2026", run: l("br") }, ...Object.entries(Ka).slice(0, 5).map(([d, f]) => ({ label: ((e.card.theme || "dark") === d ? "\u2713 " : "") + "Colours: " + (f.name || d), run: () => {
    S(), e.card.theme = d, r();
  } })), "-") : i === "callout" ? c.push({ label: "Type on the video", run: () => {
    n.media && n.media.pause(), Re(ye(e) + Math.min(600, e.dur / 2)), setTimeout(() => er(e), 120);
  } }, { label: "Colours, arrow and shape\u2026", run: l("br") }, "-") : i === "mark" ? c.push({ label: "Change the mark and colour\u2026", run: l("br") }, "-") : i === "icon" ? c.push({ label: "Swap the icon\u2026", run: l("br") }, { label: "Colour and style\u2026", run: l("br") }, "-") : i === "group" ? c.push({ label: "Ungroup", key: "Ctrl+Shift+G", run: () => bc(e) }, { label: "Animate the group\u2026", run: l("br") }, "-") : i === "react" ? c.push({ label: "Layout and framing\u2026", run: l("br") }, { label: (e.react.pause ? "\u2713 " : "") + "Pause it when I talk", run: () => {
    S(), e.react.pause = !e.react.pause, r();
  } }, "-") : c.push(...Vr.map(([d, f]) => ({ label: ((e.fit || "fill") === d ? "\u2713 " : "") + f, run: () => {
    S(), e.fit = d, r();
  } })), { label: "Preview it", run: () => ql(e, "in") }, "-");
  if (i !== "zoom" && i !== "react") {
    let d = s && e.kf && e.kf.find((f) => Math.abs(f.t - (t - ye(e))) <= 40);
    c.push({ label: d ? "Remove keyframe here" : "Add keyframe here", disabled: !s, run: () => {
      S(), d ? (e.kf = e.kf.filter((f) => f !== d), e.kf.length || delete e.kf) : (n.media && n.media.pause(), Re(t), tr(e, true)), n.ptab.broll = "kf", r();
    } }, { label: "Keyframes\u2026", run: l("kf") }), e.kf && c.push({ label: "Clear keyframes", run: () => {
      S(), delete e.kf, r();
    } }), c.push({ label: "In and out animation\u2026", run: l("anim") }, "-");
  }
  return c.push(e.sfx ? { label: `Sound: ${ya[e.sfx.id] || "on"}  \xB7  remove`, run: () => {
    S(), delete e.sfx, r();
  } } : { label: "Add a fitting sound", run: () => {
    S();
    let d = Zo("item", e);
    d && (e.sfx = { id: d, db: 0 }, Sa(e.sfx)), r();
  } }, "-"), c.push({ label: "Split at playhead", key: "Ctrl+B", disabled: !s, run: () => Q0(e, t) }, { label: "Copy", key: "Ctrl+C", run: () => {
    Xt.br = JSON.parse(JSON.stringify(e)), P("Copied. Ctrl+V puts it at the playhead.", 1600);
  } }, { label: "Duplicate", key: "Ctrl+D", run: () => {
    Xt.br = JSON.parse(JSON.stringify(e)), Ki(ye(e) + e.dur);
  } }, { label: "Move to playhead", run: () => {
    S();
    let d = Math.min(pe(n.segs, le()), Math.max(0, xe() - e.dur));
    e.t = Xe(n.segs, d), r();
  } }, { label: "Bring to front", disabled: o >= Math.max(...a), run: () => {
    S(), e.layer = Math.max(...a) + 0.5, r();
  } }, { label: "Send to back", disabled: o <= Math.min(...a), run: () => {
    S(), e.layer = Math.min(...a) - 0.5, r();
  } }, { label: e.hidden ? "Show it" : "Hide it", run: () => {
    S(), e.hidden = !e.hidden, r();
  } }, "-", { label: "Delete", key: "Del", danger: true, run: () => qn(e.id) }), c;
}
J.addEventListener("contextmenu", (e) => {
  e.preventDefault();
  let t = Fn(e), o = pe(n.segs, le()), a = [...n.broll].filter((s) => !s.hidden && ot[s.id] && Rt(t, ot[s.id])).sort((s, i) => Le(i) - Le(s))[0];
  if (a) {
    n.media && n.media.pause(), Ve(a.id), ao(e.clientX, e.clientY, ep(a, o));
    return;
  }
  if (n.lastBox && Rt(t, n.lastBox) && n.lastCi >= 0) {
    so(n.lastCi, false), ao(e.clientX, e.clientY, [{ label: "Type on the video", key: "Double-click", run: () => dr(n.lastCi) }, { label: "Caption style\u2026", run: () => Rs("captions") }, "-", { label: "Delete caption", danger: true, run: () => yt("del") }]);
    return;
  }
  ao(e.clientX, e.clientY, [{ label: "Zoom in here", run: () => {
    On();
    let s = n.broll[n.broll.length - 1];
    s && s.kind === "zoom" && (s.zoom.x = t.x / J.width, s.zoom.y = t.y / J.height, n.dirty = true, L());
  } }, { label: "Add text here", run: () => {
    la();
    let s = n.broll[n.broll.length - 1];
    s && s.pip && (s.pip.x = t.x / J.width, s.pip.y = t.y / J.height, n.dirty = true, L());
  } }, "-", { label: "Split video here", key: "Ctrl+B", run: Pa }]);
});
function or(e) {
  let t = n.brSel.size ? [...n.brSel] : n.selBr ? [n.selBr] : [], o = n.broll.filter((a) => t.includes(a.id));
  o.length && (Xt.brs = o.map((a) => JSON.parse(JSON.stringify(a))), Xt.br = Xt.brs[0], e || P(o.length > 1 ? `${o.length} layers copied. Ctrl+V puts them at the playhead.` : "Copied. Ctrl+V puts it at the playhead.", 1600));
}
function id(e, t) {
  let o = Xt.brs;
  if (!o || !o.length) return;
  S();
  let a = Math.min(...o.map(ye)), s = Math.max(...o.map((d) => ye(d) + d.dur)) - a, i = Math.min(e ?? pe(n.segs, le()), Math.max(0, xe() - s)), r = Math.max(0, ...n.broll.map(Le)), l = Math.min(...o.map(Le)), c = [];
  for (let d of o) {
    let f = zt();
    d.kind !== "card" && n.bfiles[d.id] && (n.bfiles[f] = n.bfiles[d.id]);
    let u = { ...JSON.parse(JSON.stringify(d)), id: f, t: Xe(n.segs, i + ye(d) - a) };
    t || (u.layer = r + 1 + (Le(d) - l)), n.broll.push(u), c.push(f);
  }
  for (let d of c) {
    let f = n.broll.find((u) => u.id === d);
    n.broll.some((u) => u !== f && Le(u) === Le(f) && xs(u, f)) && (f.layer = Math.max(...n.broll.map(Le)) + 0.5);
  }
  _i(), n.brSel = new Set(c), n.selBr = null, g.dirty = true, n.dirty = true, L(), mt(), ie();
}
var ig = (e, t) => {
  let o = 10 * (window.devicePixelRatio || 1), a = t.y + t.h / 2;
  return Math.abs(e.y - a) > Math.max(12 * (window.devicePixelRatio || 1), t.h * 0.3) ? null : Math.abs(e.x - t.x) < o ? "l" : Math.abs(e.x - (t.x + t.w)) < o ? "r" : null;
};
function tp(e) {
  let t = J.width, o = J.height, a = [[0, "f"], [t * 0.05, "m"], [t / 3, "t"], [t / 2, "c"], [t * 2 / 3, "t"], [t * 0.95, "m"], [t, "f"]], s = [[0, "f"], [o * 0.05, "m"], [o / 3, "t"], [o / 2, "c"], [o * 2 / 3, "t"], [o * 0.95, "m"], [o, "f"]];
  for (let i of n.broll) {
    if (i.id === e || i.hidden || i.kind === "zoom" || n.brSel.has(i.id) && n.brSel.has(e)) continue;
    let r = ot[i.id];
    r && (a.push([r.x, "o"], [r.x + r.w / 2, "o"], [r.x + r.w, "o"]), s.push([r.y, "o"], [r.y + r.h / 2, "o"], [r.y + r.h, "o"]));
  }
  if (n.lastBox && !n.capHidden) {
    let i = n.lastBox;
    a.push([i.x, "o"], [i.x + i.w / 2, "o"], [i.x + i.w, "o"]), s.push([i.y, "o"], [i.y + i.h, "o"]);
  }
  return { xs: a, ys: s };
}
function rg(e, t, o, a, s) {
  let i = tp(s), r = 7 * (window.devicePixelRatio || 1), l = (u, h) => {
    let p = null;
    for (let m of u) for (let [y, v] of h) {
      let w = y - m;
      Math.abs(w) <= r && (!p || Math.abs(w) < Math.abs(p.d) - 0.01) && (p = { d: w, at: y, kind: v });
    }
    return p;
  }, c = l([e - o / 2, e, e + o / 2], i.xs), d = l([t - a / 2, t, t + a / 2], i.ys), f = [];
  return c && f.push({ x: c.at, kind: c.kind }), d && f.push({ y: d.at, kind: d.kind }), { dx: c ? c.d : 0, dy: d ? d.d : 0, lines: f };
}
function lg(e, t) {
  let o = 7 * (window.devicePixelRatio || 1), a = null;
  for (let [s] of tp(t).xs) Math.abs(s - e) <= o && (a == null || Math.abs(s - e) < Math.abs(a - e)) && (a = s);
  return a;
}
function cg(e) {
  let t = tt.width, o = tt.height, a = window.devicePixelRatio || 1;
  if (yn.on && n.media && n.media.paused) {
    e.save(), e.strokeStyle = "rgba(255,255,255,.22)", e.lineWidth = 1 * a, e.setLineDash([4 * a, 6 * a]);
    for (let s of [1 / 3, 2 / 3]) e.beginPath(), e.moveTo(t * s, 0), e.lineTo(t * s, o), e.moveTo(0, o * s), e.lineTo(t, o * s), e.stroke();
    e.strokeStyle = "rgba(240,198,74,.35)", e.beginPath(), e.moveTo(t / 2, 0), e.lineTo(t / 2, o), e.moveTo(0, o / 2), e.lineTo(t, o / 2), e.stroke(), e.setLineDash([]), e.strokeStyle = "rgba(255,255,255,.14)", e.strokeRect(t * 0.05, o * 0.05, t * 0.9, o * 0.9), e.restore();
  }
  if (!(!D || !n.guides || !n.guides.length)) {
    e.save(), e.lineWidth = 1.2 * a;
    for (let s of n.guides) e.strokeStyle = s.kind === "o" ? "#ff4fd8" : "#4fd2ff", e.setLineDash(s.kind === "c" || s.kind === "o" ? [] : [6 * a, 4 * a]), e.beginPath(), s.x != null ? (e.moveTo(s.x, 0), e.lineTo(s.x, o)) : (e.moveTo(0, s.y), e.lineTo(t, s.y)), e.stroke();
    e.restore();
  }
}
var yn = { on: localStorage.getItem("gk:grid") === "1" };
function dg() {
  yn.on = !yn.on, localStorage.setItem("gk:grid", yn.on ? "1" : "0");
  let e = b("#gridToggle");
  e && e.classList.toggle("on", yn.on), n.dirty = true;
}
function fg(e) {
  let t = n.brSel.size > 1 ? [...n.brSel] : n.selBr ? [n.selBr] : [], o = pe(n.segs, le()), a = n.broll.filter((y) => t.includes(y.id) && y.pip && ot[y.id] && o >= ye(y) && o <= ye(y) + y.dur);
  if (!a.length) return P("Move the playhead to where the layers are on screen, then line them up.");
  S();
  let s = J.width, i = J.height, r = a.map((y) => ot[y.id]), l = a.length > 1, c = l ? Math.min(...r.map((y) => y.x)) : s * 0.05, d = l ? Math.max(...r.map((y) => y.x + y.w)) : s * 0.95, f = l ? Math.min(...r.map((y) => y.y)) : i * 0.05, u = l ? Math.max(...r.map((y) => y.y + y.h)) : i * 0.95, h = l ? (c + d) / 2 : s / 2, p = l ? (f + u) / 2 : i / 2, m = (y, v, w, x) => {
    w != null && (y.pip.x += (w - v.x) / s), x != null && (y.pip.y += (x - v.y) / i);
  };
  if (e === "dh" || e === "dv") {
    if (a.length < 3) return P("Pick three or more to space them evenly.");
    let y = e === "dh" ? "x" : "y", v = e === "dh" ? "w" : "h", w = a.map(($, M) => ({ b: $, r: r[M] })).sort(($, M) => $.r[y] - M.r[y]), x = w[0].r[y], C = w[w.length - 1].r[y] + w[w.length - 1].r[v], T = (C - x - w.reduce(($, M) => $ + M.r[v], 0)) / (w.length - 1), k = x;
    for (let $ of w) y === "x" ? m($.b, $.r, k, null) : m($.b, $.r, null, k), k += $.r[v] + T;
  } else a.forEach((y, v) => {
    let w = r[v];
    ({ l: () => m(y, w, c, null), c: () => m(y, w, h - w.w / 2, null), r: () => m(y, w, d - w.w, null), t: () => m(y, w, null, f), m: () => m(y, w, null, p - w.h / 2), b: () => m(y, w, null, u - w.h) })[e]();
  });
  a.forEach((y) => {
    y.pip.x = G(y.pip.x, 0, 1), y.pip.y = G(y.pip.y, 0, 1);
  }), n.dirty = true, L();
}
var ug = { l: '<path d="M4 3v18M8 7h10M8 12h6M8 17h12"/>', c: '<path d="M12 3v18M6 7h12M8 12h8M5 17h14"/>', r: '<path d="M20 3v18M6 7h10M10 12h6M4 17h12"/>', t: '<path d="M3 4h18M7 8v10M12 8v6M17 8v12"/>', m: '<path d="M3 12h18M7 6v12M12 8v8M17 5v14"/>', b: '<path d="M3 20h18M7 6v10M12 10v6M17 4v12"/>', dh: '<path d="M4 4v16M20 4v16M10 8v8M14 8v8"/>', dv: '<path d="M4 4h16M4 20h16M8 10h8M8 14h8"/>' };
function op(e) {
  return `<div class="lbl">${e ? "Line them up" : "Place on screen"}</div><div class="align-row">${Object.entries(ug).filter(([t]) => e || !t.startsWith("d")).map(([t, o]) => `<button data-al="${t}" title="${{ l: "Left", c: "Centre", r: "Right", t: "Top", m: "Middle", b: "Bottom", dh: "Space evenly across", dv: "Space evenly down" }[t]}"><svg viewBox="0 0 24 24">${o}</svg></button>`).join("")}</div>`;
}
function ap(e) {
  e.querySelectorAll("[data-al]").forEach((t) => t.onclick = () => fg(t.dataset.al));
}
{
  let e = document.querySelector("#qbToggle");
  if (e) {
    let t = document.createElement("button");
    t.className = "tbtn", t.id = "gridToggle", t.dataset.tip = "Layout grid|thirds, centre and safe area", t.innerHTML = '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="2"/><path d="M9.3 4v16M14.7 4v16M4 9.3h16M4 14.7h16"/></svg>', t.onclick = dg, t.classList.toggle("on", yn.on), e.parentElement.insertBefore(t, e);
  }
}
var pg = ["#FFD400", "#FFFFFF", "#22C55E", "#3B82F6", "#FF4D6D", "#F97316", "#A855F7", "#111111"];
function rd(e = {}) {
  if (Oe("text")) return;
  if (!n.media) return P("Open a video first.");
  S();
  let t = e.n ?? 10, o = Math.min(pe(n.segs, le()), Math.max(0, xe() - 4e3)), a = zt(), s = _t(a, "text", `${t} dots`, 0, Xe(n.segs, o), 4e3);
  Object.assign(s, { kind: "text", fit: "free", kb: false, in: "none", out: "none", ms: 220, pip: { x: 0.5, y: 0.42, w: 0.3 } }), s.text = { str: "", font: "Inter", size: 100, color: "#FFFFFF", look: "plain", upper: false, align: "center" }, s.icon = { kind: "dots", n: t, off: e.off ?? 4, layout: e.layout || (t > 10 ? "grid" : "row"), offStyle: e.offStyle || "fade", color: "#FFD400", count: e.count ?? false, font: "Permanent Marker" }, wt("Permanent Marker"), Lo(s), s.sfx && (s.sfx = { id: "pop-small-in", db: -4, auto: true }), n.broll.push(s), Ve(a), g.dirty = true, n.dirty = true, L(), P("Dots added. Set how many, how many to take away, and how they go, in the right panel.", 2800);
}
function hg(e) {
  let t = e.icon, o = t.n || 10, a = t.off ?? 0;
  return `<div class="dots-sum">${o} <span>\u2212</span> ${a} <span>=</span> <b>${o - a}</b></div>
    <div class="field"><label>How many dots <b>${o}</b></label><input type="range" id="dtN" min="1" max="40" step="1" value="${o}"></div>
    <div class="field"><label>How many to take away <b>${a}</b></label><input type="range" id="dtOff" min="0" max="${o}" step="1" value="${a}"></div>
    <div class="lbl">Take them away by</div><div class="seg wrap" id="dtStyle">${jd.map(([s, i]) => `<button data-v="${s}" class="${(t.offStyle || "fade") === s ? "on" : ""}">${i}</button>`).join("")}</div>
    <div class="lbl">Arrange</div><div class="seg wrap" id="dtLay">${Nd.map(([s, i]) => `<button data-v="${s}" class="${(t.layout || "row") === s ? "on" : ""}">${i}</button>`).join("")}</div>
    <div class="lbl">Colour</div><div class="icon-sw">${pg.map((s) => `<button data-dc="${s}" class="${(t.color || "#FFD400").toUpperCase() === s ? "on" : ""}" style="background:${s}"></button>`).join("")}<input type="color" id="dtCol" value="${t.color || "#ffd400"}"></div>
    <div class="ctl"><span>Show the number beside them</span><label class="toggle"><input type="checkbox" id="dtCount" ${t.count ? "checked" : ""}><i></i></label></div>
    <div class="field"><label>Size <b>${e.text.size}</b></label><input type="range" id="dtSize" min="30" max="300" step="1" value="${e.text.size}"></div>
    <div class="field"><label>Pop in speed <b>${Math.round(t.stagger ?? Math.max(45, Math.min(140, 1100 / o)))}ms each</b></label><input type="range" id="dtStag" min="20" max="400" step="5" value="${Math.round(t.stagger ?? Math.max(45, Math.min(140, 1100 / o)))}"></div>
    <div class="field"><label>Take away at <b>${((t.offAt ?? (o - 1) * (t.stagger ?? Math.max(45, Math.min(140, 1100 / o))) + 800) / 1e3).toFixed(1)}s</b></label><input type="range" id="dtAt" min="0" max="${Math.max(1e3, e.dur)}" step="50" value="${Math.round(t.offAt ?? (o - 1) * (t.stagger ?? Math.max(45, Math.min(140, 1100 / o))) + 800)}"></div>
    <button class="sm" data-dt="play" style="width:100%;margin-top:6px">Play it</button>`;
}
function mg(e, t) {
  let o = t.icon, a = (r = true) => {
    t.name = `${o.n} dots${o.off ? " \u2212 " + o.off : ""}`, n.dirty = true, g.dirty = true, L(), r && ie();
  }, s = (r, l, c) => {
    let d = e.querySelector(r);
    d.oninput = () => {
      if (d._p || (S(), d._p = true), l(+d.value), n.dirty = true, !c) {
        let f = d.previousElementSibling.querySelector("b");
        f && (f.textContent = r === "#dtStag" ? d.value + "ms each" : r === "#dtAt" ? (+d.value / 1e3).toFixed(1) + "s" : d.value);
      }
    }, d.onchange = () => {
      d._p = false, a();
    };
  };
  s("#dtN", (r) => {
    o.n = r, o.off = Math.min(o.off ?? 0, r);
  }, true), s("#dtOff", (r) => {
    o.off = r;
  }, true), s("#dtSize", (r) => {
    t.text.size = r;
  }), s("#dtStag", (r) => {
    o.stagger = r;
  }), s("#dtAt", (r) => {
    o.offAt = r;
  }), e.querySelectorAll("#dtStyle button").forEach((r) => r.onclick = () => {
    S(), o.offStyle = r.dataset.v, a();
  }), e.querySelectorAll("#dtLay button").forEach((r) => r.onclick = () => {
    S(), o.layout = r.dataset.v, a();
  }), e.querySelectorAll("[data-dc]").forEach((r) => r.onclick = () => {
    S(), o.color = r.dataset.dc, a();
  });
  let i = e.querySelector("#dtCol");
  i.oninput = () => {
    i._p || (S(), i._p = true), o.color = i.value, n.dirty = true;
  }, i.onchange = () => {
    i._p = false, a();
  }, e.querySelector("#dtCount").onchange = (r) => {
    S(), o.count = r.target.checked, a();
  }, e.querySelector('[data-dt="play"]').onclick = () => {
    Re(ye(t)), n.media.paused && $t();
  };
}
function gg() {
  return `<div class="dots-shelf">${[["10", { n: 10, off: 0 }], ["10 \u2212 4", { n: 10, off: 4 }], ["Cross out 3", { n: 8, off: 3, offStyle: "cross" }], ["Tens frame", { n: 10, off: 0, layout: "ten" }], ["20 grid", { n: 20, off: 0, layout: "grid" }], ["With count", { n: 6, off: 2, count: true }]].map(([e, t]) => `<button data-dots='${JSON.stringify(t)}'><svg viewBox="0 0 24 24">${sa.dots}</svg><span>${e}</span></button>`).join("")}</div>`;
}
function yg(e) {
  e.querySelectorAll("[data-dots]").forEach((t) => t.onclick = () => rd(JSON.parse(t.dataset.dots)));
}
function bn() {
  if (!bn.m) try {
    bn.m = JSON.parse(localStorage.getItem("gk:folds") || "{}");
  } catch {
    bn.m = {};
  }
  return bn.m;
}
function np(e, t, o = 2) {
  if (!e) return;
  let a = new Set([...e.querySelectorAll(".lbl")].filter((s) => !s.closest("details.fold, summary, .qbpop, .swpop, .field, .ctl, label, .grid2, .seg, .no-fold")).map((s) => s.parentElement));
  for (let s of a) {
    let i = [...s.children], r = i.filter((c) => c.classList.contains("lbl"));
    if (r.length < 3 && s.scrollHeight < 520) continue;
    let l = 0;
    for (let c of r) {
      let d = [], f = c.nextElementSibling;
      for (; f && !f.classList.contains("lbl") && !f.matches(".pfoot, .ptabs, .insp-head, [data-nofold], details.fold") && !f.querySelector('[data-s="del"], [data-zm="del"], [data-ms="del"]'); ) d.push(f), f = f.nextElementSibling;
      if (!d.length) {
        l++;
        continue;
      }
      let u = c.textContent.replace(/·.*$/, "").trim(), h = t + ":" + u, p = document.createElement("details");
      p.className = "fold";
      let m = bn();
      p.open = h in m ? m[h] : l < o;
      let y = document.createElement("summary");
      y.innerHTML = c.innerHTML, p.appendChild(y), s.insertBefore(p, c), c.remove(), d.forEach((v) => p.appendChild(v)), p.addEventListener("toggle", () => {
        let v = bn();
        v[h] = p.open;
        try {
          localStorage.setItem("gk:folds", JSON.stringify(v));
        } catch {
        }
      }), l++;
    }
  }
}
function ld(e) {
  return [...e].sort((t, o) => t.f.name.localeCompare(o.f.name, void 0, { numeric: true, sensitivity: "base" }));
}
var lu = [["9:16", "Reel, TikTok, Shorts", 1080, 1920, "reel"], ["16:9", "YouTube, trailer", 1920, 1080, "youtube"], ["1:1", "Square post", 1080, 1080, null], ["4:5", "Instagram feed", 1080, 1350, null]];
function bg() {
  document.querySelectorAll(".ptype-dlg").forEach((a) => a.remove());
  let e = document.createElement("div");
  e.className = "ptype-dlg", e.innerHTML = `<div class="ptype-box"><h3>Start empty</h3><p>Pick the shape and how long the timeline should be. You can add clips, text, cards and music after, and trim the length any time.</p>
    <div class="ptype-grid">${lu.map(([a, s, i, r], l) => `<button data-bk="${l}" class="${l === 0 ? "on" : ""}"><svg viewBox="0 0 24 24"><rect x="${12 - Math.min(9, 9 * i / r)}" y="${12 - Math.min(9, 9 * r / i)}" width="${2 * Math.min(9, 9 * i / r)}" height="${2 * Math.min(9, 9 * r / i)}" rx="2"/></svg><b>${a}</b><span>${s}</span></button>`).join("")}</div>
    <div class="lbl" style="margin-top:14px;text-align:left">Length</div><div class="seg" id="bkLen">${[[15, "15s"], [30, "30s"], [60, "1 min"], [180, "3 min"], [600, "10 min"]].map(([a, s]) => `<button data-v="${a}" class="${a === 60 ? "on" : ""}">${s}</button>`).join("")}</div>
    <div class="grid2" style="margin-top:16px"><button class="sm ghost" data-bk="cancel">Cancel</button><button class="primary" data-bk="go">Create</button></div></div>`, document.body.appendChild(e);
  let t = 0, o = 60;
  e.querySelectorAll("[data-bk]").forEach((a) => a.onclick = async () => {
    let s = a.dataset.bk;
    if (s === "cancel") return e.remove();
    if (s === "go") return e.remove(), vg(lu[t], o);
    t = +s, e.querySelectorAll(".ptype-grid [data-bk]").forEach((i) => i.classList.toggle("on", i === a));
  }), e.querySelectorAll("#bkLen button").forEach((a) => a.onclick = () => {
    o = +a.dataset.v, e.querySelectorAll("#bkLen button").forEach((s) => s.classList.toggle("on", s === a));
  }), e.addEventListener("pointerdown", (a) => {
    a.target === e && e.remove();
  });
}
async function vg([e, , t, o, a], s) {
  try {
    Fl("Making a blank timeline", 5);
    let i = t, r = o, l = 30, c = document.createElement("canvas");
    c.width = i, c.height = r;
    let d = c.getContext("2d");
    d.fillStyle = "#000", d.fillRect(0, 0, i, r);
    let f = new Ds({ format: new qs({ fastStart: "in-memory" }), target: new sr() }), u = await Li("avc", { width: i, height: r }) ? "avc" : "hevc", h = new Kl(c, { codec: u, bitrate: 15e4, keyFrameInterval: 2 });
    f.addVideoTrack(h, { frameRate: l });
    let p = await gu("aac") ? "aac" : "opus", m = new pu({ codec: p, bitrate: 64e3 });
    f.addAudioTrack(m), await f.start();
    let y = Math.round(s * l);
    for (let M = 0; M < y; M++) await h.add(M / l, 1 / l), M % 60 === 0 && Fl("Making a blank timeline", 5 + 85 * M / y);
    for (let M = 0; M < s; M++) {
      let E = new hu({ data: new Float32Array(96e3), format: "f32-planar", numberOfChannels: 2, sampleRate: 48e3, timestamp: M });
      await m.add(E), E.close();
    }
    await f.finalize();
    let v = /* @__PURE__ */ new Date(), w = (M) => String(M).padStart(2, "0"), x = `${v.getFullYear()}${w(v.getMonth() + 1)}${w(v.getDate())}${w(v.getHours())}${w(v.getMinutes())}`, C = `Blank ${e.replace(":", "x")} ${x}.mp4`, T = new Blob([f.target.buffer], { type: "video/mp4" }), k = new File([T], C, { type: "video/mp4" }), $ = null;
    try {
      $ = await (await (await navigator.storage.getDirectory()).getDirectoryHandle("blanks", { create: true })).getFileHandle(C, { create: true });
      let O = await $.createWritable();
      await O.write(T), await O.close(), k = await $.getFile();
    } catch {
      $ = null;
    }
    n.blankStart = { aspect: e, ptype: a }, await zn(k, $);
  } catch (i) {
    console.warn(i), Ql("Could not make a blank timeline here: " + (i.message || i));
  }
}
{
  let e = document.querySelector("#startBlank");
  e && (e.onclick = bg);
}
var jl = [[0, "Off", "As recorded"], [1, "Light", "A bit fuller, still natural"], [2, "Strong", "Loud and even, like most Reels"], [3, "Max", "As loud as it gets"]], sp = (e) => {
  let t = [null, { thr: -24, ratio: 2.5, lift: 3 }, { thr: -30, ratio: 4, lift: 6 }, { thr: -36, ratio: 6, lift: 9 }][e || 0];
  if (!t) return null;
  let o = -((-18 - t.thr) * (1 / t.ratio - 1)) + t.lift, a = 0.6 * -t.thr * (1 - 1 / t.ratio);
  return { ...t, mk: o - a, auto: a, total: o };
};
function cd() {
  if (!Ne.ctx || !Ne.comp) return;
  let e = sp(n.mix && n.mix.boost), t = Ne.ctx.currentTime;
  Ne.comp.threshold.setValueAtTime(e ? e.thr : 0, t), Ne.comp.ratio.setValueAtTime(e ? e.ratio : 1, t), Ne.comp.knee.setValueAtTime(e ? 8 : 0, t), Ne.comp.attack.setValueAtTime(6e-3, t), Ne.comp.release.setValueAtTime(0.2, t), Ne.mk.gain.setTargetAtTime(e ? Zt(e.mk) : 1, t, 0.02);
}
function wg(e, t) {
  let o = sp(e);
  if (!o) return null;
  let a = Math.exp(-1 / (6e-3 * t)), s = Math.exp(-1 / (0.2 * t)), i = Zt(o.total), r = 8, l = 0;
  return (c, d) => {
    for (let f = 0; f < c.length; f++) {
      let u = Math.max(Math.abs(c[f]), Math.abs(d[f]));
      l = u > l ? a * l + (1 - a) * u : s * l + (1 - s) * u;
      let h = 20 * Math.log10(l + 1e-9), p = h - o.thr, m = 0;
      if (p > r / 2) m = p * (1 / o.ratio - 1);
      else if (p > -r / 2) {
        let v = p + r / 2;
        m = (1 / o.ratio - 1) * v * v / (2 * r);
      }
      let y = Zt(m) * i;
      c[f] *= y, d[f] *= y;
    }
  };
}
function xg() {
  let e = n.mix.boost || 0;
  return `<div class="lbl">Voice boost</div><div class="seg boost-seg" id="boostSeg">${jl.map(([t, o, a]) => `<button data-v="${t}" class="${e === t ? "on" : ""}" title="${a}">${o}</button>`).join("")}</div><p class="note">${jl[e][2]}. Evens out quiet and loud parts so your voice comes through, without crackling.</p>`;
}
function kg(e) {
  e.querySelectorAll("#boostSeg button").forEach((t) => t.onclick = () => {
    S(), n.mix.boost = +t.dataset.v, cd(), L(), ie(), P(n.mix.boost ? `Voice boost: ${jl[n.mix.boost][1]}. Press play to hear it.` : "Voice boost off.", 2200);
  });
}
var ar = -40, _l = 30, Mn = (e, t, o) => t + o - G((e - ar) / (_l - ar), 0, 1) * o;
var ia = (e, t) => ({ top: e + Math.min(14, t * 0.22), h: Math.max(8, t - Math.min(14, t * 0.22) - 3) }), Lr = (e) => (e.vol || 0) + (e.grp && n.grps && n.grps[e.grp] && n.grps[e.grp].db || 0);
function Cl(e, t, o, a, s, i) {
  if (t = Math.max(t, he), o = Math.min(o, g.w), !(o - t < 4)) {
    if (e.save(), e.strokeStyle = s ? "#ffd76a" : "rgba(255,255,255,.78)", e.lineWidth = s ? 2 : 1.3, e.shadowColor = "rgba(0,0,0,.6)", e.shadowBlur = 2, e.beginPath(), e.moveTo(t + 2, a), e.lineTo(o - 2, a), e.stroke(), i) {
      e.shadowBlur = 0, e.font = "600 10px Inter, sans-serif";
      let r = e.measureText(i).width + 10, l = Math.max(t + 4, o - r - 6), c = a - 17 < 4 ? a + 4 : a - 17;
      e.fillStyle = "rgba(14,14,18,.9)", e.beginPath(), e.roundRect(l, c, r, 14, 4), e.fill(), e.fillStyle = "#ffd76a", e.fillText(i, l + 5, c + 10.5);
    }
    e.restore();
  }
}
function Mg(e, t) {
  let o = g.drag && /^(vol|mvol|musvol)$/.test(g.drag.type) ? g.drag : null, a = g.vlHover;
  n.isAudio;
  {
    let s = 0, i = ia(t.vidY, t.vidH);
    for (let r = 0; r < n.segs.length; r++) {
      let l = n.segs[r], c = l.end - l.start, d = me(s), f = me(s + c);
      if (s += c, f < he || d > g.w) continue;
      let u = Lr(l), h = o && o.type === "vol" && o.idx.includes(r) || a && a.type === "vol" && a.i === r;
      Cl(e, d, f, Mn(u, i.top, i.h), h, h ? jo(u) + (l.grp ? " \xB7 compound" : "") : u ? jo(u) : "");
    }
  }
  if (t.audH) {
    let s = 0, i = ia(t.audY, t.audH);
    for (let r = 0; r < n.segs.length; r++) {
      let l = n.segs[r], c = l.end - l.start, d = me(s), f = me(s + c);
      if (s += c, f < he || d > g.w) continue;
      let u = l.mvol || 0, h = o && o.type === "mvol" && o.idx.includes(r) || a && a.type === "mvol" && a.i === r;
      Cl(e, d, f, Mn(u, i.top, i.h), h, h || u ? jo(u) : "");
    }
  }
  if (t.musH && n.music) {
    let s = ia(t.musY, t.musH), i = o && o.type === "musvol" || a && a.type === "musvol";
    Cl(e, me(0), me(xe()), Mn(n.music.db || 0, s.top, s.h), i, i ? jo(n.music.db || 0) : "");
  }
}
function ip(e, t) {
  let o = Ht(), a = 5;
  if (t >= o.vidY && t <= o.vidY + o.vidH) {
    let s = 0, i = ia(o.vidY, o.vidH);
    for (let r = 0; r < n.segs.length; r++) {
      let l = n.segs[r], c = l.end - l.start, d = me(s), f = me(s + c);
      if (s += c, !(e < d + 10 || e > f - 10) && Math.abs(t - Mn(Lr(l), i.top, i.h)) <= a) return { type: "vol", i: r };
    }
  }
  if (o.audH && t >= o.audY && t <= o.audY + o.audH) {
    let s = 0, i = ia(o.audY, o.audH);
    for (let r = 0; r < n.segs.length; r++) {
      let l = n.segs[r], c = l.end - l.start, d = me(s), f = me(s + c);
      if (s += c, !(e < d + 10 || e > f - 10) && Math.abs(t - Mn(l.mvol || 0, i.top, i.h)) <= a) return { type: "mvol", i: r };
    }
  }
  if (o.musH && n.music && t >= o.musY && t <= o.musY + o.musH) {
    let s = ia(o.musY, o.musH);
    if (e > me(0) + 10 && e < me(xe()) - 10 && Math.abs(t - Mn(n.music.db || 0, s.top, s.h)) <= a) return { type: "musvol" };
  }
  return null;
}
function rp() {
  let e = [...g.msel.segs].sort((o, a) => o - a);
  if (e.length < 2) return P("Pick two or more clips first (Shift-click or Ctrl-click).");
  S(), n.grps = n.grps || {};
  let t = "g" + Date.now().toString(36);
  n.grps[t] = { db: 0, name: `Compound clip ${Object.keys(n.grps).length + 1}` };
  for (let o of e) n.segs[o].grp = t;
  kt(), io(e[0]), g.dirty = true, L(), Wt(true), P("Compound clip made. Its volume sits on top of each part: drag its line on the timeline, or use the slider. Ctrl+Shift+G to undo the group.", 4200);
}
function lp(e) {
  S();
  for (let t of n.segs) t.grp === e && delete t.grp;
  delete n.grps[e], g.dirty = true, L(), Wt(true), ie(), P("Compound clip ungrouped. Each clip keeps its own volume.");
}
function Sg(e) {
  let t = n.grps[e.grp], o = n.segs.filter((a) => a.grp === e.grp).length;
  return `<div class="comp-box"><div class="lbl" style="margin-top:0">${ze(t.name)} \xB7 ${o} clips</div>${Co("Compound volume", "grp", t.db || 0, null, "Sits on top of each clip volume, so you can keep boosting after merging.")}<button class="sm" data-comp="break" style="width:100%;margin-top:6px">Ungroup</button></div>`;
}
function Cg(e, t) {
  if (!n.grps) return;
  let o = 0, a = {};
  for (let s of n.segs) {
    let i = s.end - s.start;
    if (s.grp) {
      let r = a[s.grp] || (a[s.grp] = { a: o, b: o });
      r.a = Math.min(r.a, o), r.b = Math.max(r.b, o + i);
    }
    o += i;
  }
  for (let [s, i] of Object.entries(a)) {
    let r = me(i.a), l = me(i.b);
    if (l < he || r > g.w) continue;
    e.save(), e.strokeStyle = "#b18cff", e.lineWidth = 2, e.strokeRect(Math.max(he, r) + 1, t.vidY + 1, Math.min(g.w, l) - Math.max(he, r) - 2, t.vidH - 2), e.fillStyle = "#b18cff", e.font = "600 10px Inter, sans-serif";
    let c = "\u29C9 " + (n.grps[s] && n.grps[s].name || "Compound");
    e.fillRect(Math.max(he, r) + 1, t.vidY + 1, e.measureText(c).width + 10, 13), e.fillStyle = "#16121f", e.fillText(c, Math.max(he, r) + 6, t.vidY + 11), e.restore();
  }
}
function Tg(e) {
  let t = document.getElementById("tlHead");
  if (t || (t = document.createElement("div"), t.id = "tlHead", t.innerHTML = "<i></i><b></b>", b("#tlWrap").appendChild(t)), e == null) {
    t.style.display !== "none" && (t.style.display = "none", g.dirty = true);
    return;
  }
  let o = me(e);
  if (o < he - 2 || o > g.w) {
    t.style.display = "none";
    return;
  }
  t.style.display = "block", t.style.height = g.h + "px", t.style.transform = `translate3d(${(g.el.offsetLeft + o - 7).toFixed(1)}px,${g.el.offsetTop}px,0)`;
}
var vn = { busy: false, queue: [], on: localStorage.getItem("gk:proxy") !== "off" }, Gl = (e) => `px2-${(e.name || "clip").replace(/[^\w.-]+/g, "_")}-${e.size}.mp4`;
async function cp() {
  return (await navigator.storage.getDirectory()).getDirectoryHandle("proxies", { create: true });
}
async function $g(e) {
  try {
    let o = await (await (await cp()).getFileHandle(Gl(e))).getFile();
    return o.size > 1e3 ? o : null;
  } catch {
    return null;
  }
}
function Fg(e, t) {
  let o = (e.W || 0) * (e.H || 0), a = t && e.dur ? t.size * 8 / (e.dur / 1e3) / 1e6 : 0;
  return o > 1920 * 1088 || a > 30;
}
async function dd(e, t) {
  let o = n.files[e];
  if (!o || !o.el) return;
  let a = o.el, s = a.currentTime, i = !a.paused && He.cur === e;
  if (o.proxyUrl && URL.revokeObjectURL(o.proxyUrl), o.proxyUrl = URL.createObjectURL(t), a.src = o.proxyUrl, await go(a, "loadedmetadata"), a.currentTime = s, i) {
    let r = a.play();
    r && r.catch(() => {
    });
  }
  n.dirty = true;
}
async function Ag() {
  if (!(!vn.on || n.isAudio)) {
    for (let e of n.clips) {
      let t = n.files[e.id], o = t && t.file;
      if (!o || t.proxied || t.proxyQueued) continue;
      let a = await $g(o);
      if (a) {
        t.proxied = true, t.proxyFile = a, ge.full || await dd(e.id, a);
        continue;
      }
      Fg(e, o) && (t.proxyQueued = true, vn.queue.push(e.id));
    }
    Ul();
  }
}
async function Ul() {
  if (vn.busy) return;
  let e = vn.queue.shift();
  if (!e) {
    cu(null);
    return;
  }
  let t = n.files[e], o = n.clips.find((a) => a.id === e);
  if (!t || !t.file || !o) return Ul();
  vn.busy = true;
  try {
    let a = t.file, s = new Ro({ source: new Do(a), formats: Ho }), i = new sr(), r = new Ds({ format: new qs({ fastStart: "in-memory" }), target: i }), l = (o.W || 16) >= (o.H || 9), mob = document.body.classList.contains("m"), PX = mob ? 720 : 960, c = l ? { width: PX } : { height: PX }, d = await fu.init({ input: s, output: r, video: { ...c, codec: "avc", bitrate: mob ? 15e5 : 25e5, keyFrameInterval: 0.5, forceTranscode: true, process: async (smp) => { while (n.media && !n.media.paused) await new Promise((z) => setTimeout(z, 250)); return gkToLimited(smp); } }, audio: { codec: "aac", bitrate: 128e3 }, showWarnings: false });
    if (!d.isValid) throw new Error("cannot convert");
    let f = o.name || a.name;
    d.onProgress = (p) => cu(n.media && !n.media.paused ? `Smooth copy paused while you play (${Math.round(p * 100)}%)` : `Making smooth playback for ${f}: ${Math.round(p * 100)}%`), await d.execute();
    let u = new Blob([i.buffer], { type: "video/mp4" }), h = new File([u], Gl(a), { type: "video/mp4" });
    try {
      let p = await (await cp()).getFileHandle(Gl(a), { create: true }), m = await p.createWritable();
      await m.write(u), await m.close(), h = await p.getFile();
    } catch {
    }
    t.proxied = true, t.proxyFile = h, ge.full || await dd(e, h), P(`${f} now plays smoothly. Your export still uses the full-quality file.`, 3200);
  } catch (a) {
    console.warn("proxy", a), t.proxyFailed = true;
  }
  vn.busy = false, Ul();
}
function cu(e) {
  let t = document.getElementById("proxyChip");
  if (!e) {
    t && t.remove();
    return;
  }
  t || (t = document.createElement("div"), t.id = "proxyChip", t.title = "Big camera files are hard to play in a browser. A light copy is being made once, just for smooth playback. Export still uses your original.", document.body.appendChild(t)), t.textContent = e;
}
setInterval(() => {
  try {
    n.clips && n.clips.length && !n.isAudio && Ag();
  } catch {
  }
}, 4e3);
async function dp(e) {
  let t = [];
  if (window.showOpenFilePicker) try {
    let l = await window.showOpenFilePicker({ multiple: true, types: [{ description: "Videos, pictures and sound", accept: { "video/*": [".mp4", ".mov", ".m4v", ".webm", ".mkv"], "image/*": [".png", ".jpg", ".jpeg", ".webp", ".gif", ".avif"], "audio/*": [".mp3", ".wav", ".m4a", ".aac", ".flac", ".ogg", ".opus"] } }] });
    t = await Promise.all(l.map(async (c) => ({ f: await c.getFile(), h: c })));
  } catch {
    return;
  }
  else t = await new Promise((l) => {
    let c = document.createElement("input");
    c.type = "file", c.multiple = true, c.accept = "video/*,image/*,audio/*", c.onchange = () => l([...c.files].map((d) => ({ f: d, h: null }))), c.click();
  });
  if (!t.length) return;
  let o = (l) => /^image\//.test(l.f.type) || /\.(png|jpe?g|webp|gif|avif)$/i.test(l.f.name), a = (l) => /^video\//.test(l.f.type) || /\.(mp4|mov|m4v|webm|mkv)$/i.test(l.f.name), s = t.filter(o), i = ld(t.filter((l) => !o(l) && a(l))), r = t.filter((l) => !o(l) && !a(l));
  s.length && await Js(s), i.length && await Ar(i);
  for (let l of r) await Lg(l, e);
}
function Lg(e, t) {
  return new Promise((o) => {
    let a = t && t.getBoundingClientRect && t.getBoundingClientRect() || { left: innerWidth / 2 - 120, bottom: innerHeight / 2 };
    ao(a.left, a.bottom + 4, [{ label: `What is "${e.f.name.slice(0, 32)}"?`, disabled: true }, { label: "My voice or mic recording (syncs to the video)", run: () => {
      Qs(e.f, e.h), o();
    } }, { label: "Background music (sits under my voice)", run: () => {
      Xs(e.f, e.h, true), o();
    } }, { label: "A sound effect (saved to Your sounds)", run: async () => {
      try {
        let i = "u:" + e.f.name.replace(/\W+/g, "").slice(0, 20) + ":" + e.f.size, r = e.f.name.replace(/\.[^.]+$/, "").slice(0, 28), l = await e.f.arrayBuffer();
        await ad(i, r, l), await od("readwrite", (c) => c.put({ name: r, buf: l }, i)), P(`${r} added to Your sounds. Pick it in any sound list.`, 3e3);
      } catch {
        P("Could not read that sound. Try an MP3 or WAV.");
      }
      o();
    } }]);
    let s = setInterval(() => {
      oo.style.display !== "block" && (clearInterval(s), setTimeout(o, 50));
    }, 250);
  });
}
{
  let e = document.querySelector("#addAny");
  e && (e.onclick = (t) => {
    t.stopPropagation(), dp(e);
  });
}
document.addEventListener("click", (e) => {
  let t = e.target.closest && e.target.closest("[data-addany]");
  t && dp(t);
});
function ai() {
  ei(), Tr(true), g.dirty = true, n.dirty = true, L(), ie();
}
function nr(e, t) {
  S();
  for (let o of e) {
    let a = n.segs[o];
    if (!a) continue;
    let s = Math.round((a.moff || 0) + t);
    s ? a.moff = s : delete a.moff;
  }
  ai();
}
async function fp(e) {
  if (!n.extFile) return;
  n.media && n.media.pause(), yo("Lining up the sound", "Matching this part to the camera sound"), bo = performance.now();
  let t = 0, o = 0, a = 0;
  try {
    S();
    for (let s = 0; s < e.length; s++) {
      let i = n.segs[e[s]];
      if (!i) continue;
      let r = n.clips[ct(i.start)], l = r && ut(r);
      if (!l) {
        a++;
        continue;
      }
      let c = i.end - i.start, d = (i.start + i.end) / 2 - r.base, f = Math.min(c, 3e4), u = Math.max(0, d - f / 2) / 1e3, h = u + f / 1e3;
      if (f < 1500) {
        a++;
        continue;
      }
      let p;
      try {
        p = await Ko(l, u + lt(r) / 1e3, h + lt(r) / 1e3);
      } catch {
        a++;
        continue;
      }
      let m = Dc(i, r.id) / 1e3, y = Math.max(0, u + m - 20), v = u + m + f / 1e3 + 20, w = await Ko(n.extFile, y, v), { offset: x, confidence: C } = Zn(p, w);
      if (Pt((s + 1) / e.length), C <= 0.08) {
        t++;
        continue;
      }
      let T = Math.round((y - u) * 1e3 + x) - za(r.id);
      Math.abs(T) < 5 ? delete i.moff : i.moff = T, o++;
    }
  } catch (s) {
    console.error(s);
  }
  Nt(), ai(), P(o && !t && !a ? e.length > 1 ? "Lined up. Each part now matches the camera sound." : "Lined up with the camera sound." : o ? `Lined up ${o} part${o > 1 ? "s" : ""}. ${t + a} had no clear match, so drag those by hand.` : "No clear match here (the camera sound may be too quiet). Drag the sound piece by hand, or use Alt+, and Alt+. to nudge.", 5e3);
}
document.addEventListener("keydown", (e) => {
  if (!e.altKey || e.key !== "," && e.key !== "." && e.code !== "Comma" && e.code !== "Period" || /INPUT|TEXTAREA|SELECT/.test(document.activeElement && document.activeElement.tagName)) return;
  let t = [...qt()];
  !t.length || !n.ext || (e.preventDefault(), nr(t, (e.code === "Comma" || e.key === "," ? 1 : -1) * (e.shiftKey ? 1e3 / 30 / 4 : 1e3 / 30)));
}, true);
{
  let e = b("#waveBtn");
  e && (e.onclick = () => Mh(Dt.size + 1)), Bu();
}
var No = { src: null, m: null, m2: null, L: null };
function Eg(e, t, o) {
  let a = No.src;
  if (!a) return null;
  let s = No.m || (No.m = document.createElement("canvas")), i = No.m2 || (No.m2 = document.createElement("canvas"));
  (s.width !== e || s.height !== t) && (s.width = i.width = e, s.height = i.height = t);
  let r = s.getContext("2d");
  r.clearRect(0, 0, e, t);
  let l = { ...a.cap, style: { ...a.cap.style || {}, shadow: 0, glow: false, blend: "normal" } };
  ja(r, e, t, a.ct, l, { ...a.st, shadow: 0, glow: false, blend: "normal" });
  let c = i.getContext("2d");
  c.clearRect(0, 0, e, t);
  let d = Math.max(1, o * t / 1920), f = d > 6 ? 24 : 16;
  c.drawImage(s, 0, 0);
  for (let u of d > 4 ? [d, d * 0.55] : [d]) for (let h = 0; h < f; h++) {
    let p = h / f * Math.PI * 2;
    c.drawImage(s, Math.cos(p) * u, Math.sin(p) * u);
  }
  return i;
}
function Xa(e, t, o, a, ...s) {
  if (a.front && e === Fe) { const fc = b("#brFrontCv"); if (fc) { fc._used = true; const fx = fc.getContext("2d"); if (!a.knock && a.blend !== "difference") return Zr(fx, t, o, a, ...s); e = fx; } }
  let i = a.knock && No.src, r = a.blend === "difference";
  if (!i && !r) return Zr(e, t, o, a, ...s);
  let l = No.L || (No.L = document.createElement("canvas"));
  (l.width !== t || l.height !== o) && (l.width = t, l.height = o);
  let c = l.getContext("2d");
  c.clearRect(0, 0, t, o);
  let d = Zr(c, t, o, a, ...s);
  if (i) {
    let f = Eg(t, o, a.knockGap == null ? 16 : a.knockGap);
    f && (c.save(), c.globalCompositeOperation = "destination-out", c.drawImage(f, 0, 0), c.restore());
  }
  if (r && e === Fe) {
    let f = b("#brDiffCv");
    if (f) return f._used = true, f.getContext("2d").drawImage(l, 0, 0), d;
  }
  return e.save(), r && (e.globalCompositeOperation = "difference"), e.drawImage(l, 0, 0), e.restore(), d;
}
function Pg(e) {
  let t = e.knockGap == null ? 16 : e.knockGap;
  return `<div class="lbl">Order</div><div class="seg" data-lfx="order"><button data-v="back" class="${e.front ? "" : "on"}">Behind captions</button><button data-v="front" class="${e.front ? "on" : ""}">In front of captions</button></div><div class="lbl">Blend</div><div class="seg" data-lfx="blend"><button data-v="normal" class="${e.blend !== "difference" ? "on" : ""}">Normal</button><button data-v="difference" class="${e.blend === "difference" ? "on" : ""}">Difference</button></div>
    <div class="ctl" title="Where a caption crosses this text, the text makes space around the caption words so both read cleanly"><span>Make room for captions</span><label class="toggle"><input type="checkbox" data-lfx="knock" ${e.knock ? "checked" : ""}><i></i></label></div>
    ${e.knock ? `<div class="field"><label>Space around caption <b>${t}</b></label><input type="range" data-lfx="gap" min="4" max="48" step="1" value="${t}"></div>` : ""}`;
}
function zg(e, t) {
  e.querySelectorAll('[data-lfx="order"] button').forEach((s) => s.onclick = () => { S(), s.dataset.v === "front" ? t.front = true : delete t.front, n.dirty = true, L(), ie(); });
  e.querySelectorAll('[data-lfx="blend"] button').forEach((s) => s.onclick = () => {
    S(), s.dataset.v === "difference" ? t.blend = "difference" : delete t.blend, n.dirty = true, L(), ie();
  });
  let o = e.querySelector('[data-lfx="knock"]');
  o && (o.onchange = () => {
    S(), o.checked ? t.knock = true : delete t.knock, n.dirty = true, L(), ie(), o.checked && !n.caps.length && P("This works once you have captions. Transcribe in the Script tab.", 3200);
  });
  let a = e.querySelector('[data-lfx="gap"]');
  if (a) {
    let s = false;
    a.oninput = () => {
      s || (S(), s = true), t.knockGap = +a.value, a.previousElementSibling.querySelector("b").textContent = a.value, n.dirty = true;
    }, a.onchange = () => {
      s = false, L();
    };
  }
}
var ge = { z: 1, px: 0, py: 0, bw: 0, bh: 0, sw: 0, sh: 0 };
function Bg(e, t) {
  let a = Math.max(0, (e - ge.sw) / 2 + 18), s = Math.max(0, (t - ge.sh) / 2 + 18);
  ge.px = e <= ge.sw - 36 ? 0 : G(ge.px, -a, a), ge.py = t <= ge.sh - 36 ? 0 : G(ge.py, -s, s);
}
function gs(e, t, o) {
  e = G(Math.round(e * 100) / 100, 1, 8), t == null && (t = ge.sw / 2, o = ge.sh / 2);
  let a = ge.bw * ge.z, s = ge.bh * ge.z, i = (ge.sw - a) / 2 + ge.px, r = (ge.sh - s) / 2 + ge.py, l = (t - i) / a, c = (o - r) / s, d = ge.bw * e, f = ge.bh * e;
  ge.px = t - l * d - (ge.sw - d) / 2, ge.py = o - c * f - (ge.sh - f) / 2, ge.z = e, e === 1 && (ge.px = 0, ge.py = 0), Ao(), up(), Og();
}
function du(e, t) {
  ge.z <= 1 || (ge.px += e, ge.py += t, Ao());
}
function up() {
  let e = b("#vzSl"), t = b("#vzFit");
  e && (e.value = Math.round(ge.z * 100)), t && (t.textContent = Math.round(ge.z * 100) + "%", t.classList.toggle("on", ge.z > 1)), b("#stage").classList.toggle("vz-on", ge.z > 1);
}
function Ig() {
  let e = b("#vzNav"), t = b("#vzView");
  if (!e) return;
  if (ge.z <= 1.001) {
    e.classList.add("hidden");
    return;
  }
  e.classList.remove("hidden");
  let o = 132, a = Math.min(132, o * ge.bh / ge.bw), s = a * ge.bw / ge.bh;
  e.style.width = s + "px", e.style.height = a + "px";
  let i = ge.bw * ge.z, r = ge.bh * ge.z, l = (ge.sw - i) / 2 + ge.px, c = (ge.sh - r) / 2 + ge.py, d = G(-l / i, 0, 1), f = G(-c / r, 0, 1), u = G((ge.sw - l) / i, 0, 1), h = G((ge.sh - c) / r, 0, 1);
  Object.assign(t.style, { left: d * s + "px", top: f * a + "px", width: (u - d) * s + "px", height: (h - f) * a + "px" });
}
{
  let e = b("#stage"), t = b("#vzSl");
  t && (t.oninput = () => gs(+t.value / 100)), b("#vzIn") && (b("#vzIn").onclick = () => gs(ge.z * 1.25)), b("#vzOut") && (b("#vzOut").onclick = () => gs(ge.z / 1.25)), b("#vzFit") && (b("#vzFit").onclick = () => gs(1)), e.addEventListener("wheel", (l) => {
    if (l.target.closest && l.target.closest(".fs-bar, .qbar, #qbar")) return;
    let c = e.getBoundingClientRect();
    if (l.ctrlKey || l.metaKey) {
      l.preventDefault(), l.stopPropagation(), gs(ge.z * Math.exp(-l.deltaY * (l.deltaMode ? 0.05 : 22e-4)), l.clientX - c.left, l.clientY - c.top);
      return;
    }
    ge.z > 1 && (l.preventDefault(), l.stopPropagation(), du(-(l.shiftKey ? l.deltaY : l.deltaX), l.shiftKey ? 0 : -l.deltaY));
  }, { passive: false, capture: true });
  let o = false, a = null, s = false;
  document.addEventListener("keydown", (l) => {
    l.code === "Space" && ge.z > 1 && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement && document.activeElement.tagName) && e.matches(":hover") && (o || (o = true, s = false, e.classList.add("vz-grab")), l.preventDefault(), l.stopImmediatePropagation());
  }, true), document.addEventListener("keyup", (l) => {
    l.code === "Space" && o && (o = false, e.classList.remove("vz-grab"), l.preventDefault(), l.stopImmediatePropagation(), s || $t());
  }, true), e.addEventListener("pointerdown", (l) => {
    if (ge.z <= 1) return;
    let c = l.target === e;
    (o || l.button === 1 || c && l.button === 0) && (l.preventDefault(), l.stopImmediatePropagation(), a = { x: l.clientX, y: l.clientY }, e.setPointerCapture(l.pointerId), e.classList.add("vz-grabbing"));
  }, true), e.addEventListener("pointermove", (l) => {
    a && (s = true, du(l.clientX - a.x, l.clientY - a.y), a = { x: l.clientX, y: l.clientY });
  });
  let i = () => {
    a && (a = null, e.classList.remove("vz-grabbing"));
  };
  e.addEventListener("pointerup", i), e.addEventListener("pointercancel", i);
  let r = b("#vzNav");
  r && r.addEventListener("pointerdown", (l) => {
    l.preventDefault(), l.stopPropagation(), r.setPointerCapture(l.pointerId);
    let c = (d) => {
      let f = r.getBoundingClientRect(), u = G((d.clientX - f.left) / f.width, 0, 1), h = G((d.clientY - f.top) / f.height, 0, 1), p = ge.bw * ge.z, m = ge.bh * ge.z;
      ge.px = ge.sw / 2 - u * p - (ge.sw - p) / 2, ge.py = ge.sh / 2 - h * m - (ge.sh - m) / 2, Ao();
    };
    c(l), r.onpointermove = c, r.onpointerup = () => {
      r.onpointermove = null;
    };
  }), up();
}
function Og() {
  let e = ge.z > 1.3;
  if (e !== !!ge.full) {
    ge.full = e;
    for (let t of n.clips || []) {
      let o = n.files[t.id];
      !o || !o.proxied || !o.file || dd(t.id, e ? o.file : o.proxyFile);
    }
    e && (n.clips || []).some((t) => n.files[t.id] && n.files[t.id].proxied) && P("Zoomed in: showing your full-quality video. Playback may be slower until you zoom back out.", 3e3);
  }
}

// ================= tablets: pinch with two fingers =================
// On the video: pinch to zoom the screen, move two fingers to look around. On the timeline: pinch to zoom in or out, two fingers to slide.
function pinchOn(el, onStart, onMove) {
  const pts = new Map(); let pin = null;
  window.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "touch" || !el.contains(e.target)) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2) { e.stopImmediatePropagation(); e.preventDefault(); const [a, c] = [...pts.values()]; pin = { d: Math.hypot(a.x - c.x, a.y - c.y) || 1, mx: (a.x + c.x) / 2, my: (a.y + c.y) / 2 }; window.__gkTouchCancel && window.__gkTouchCancel(); onStart(); }
  }, true);
  window.addEventListener("pointermove", (e) => {
    if (!pts.has(e.pointerId)) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (!pin || pts.size < 2) return;
    e.stopImmediatePropagation(); e.preventDefault();
    const [a, c] = [...pts.values()], d = Math.hypot(a.x - c.x, a.y - c.y) || 1, mx = (a.x + c.x) / 2, my = (a.y + c.y) / 2;
    onMove(d / pin.d, mx, my, mx - pin.mx, my - pin.my); pin.d = d; pin.mx = mx; pin.my = my;
  }, true);
  const up = (e) => { if (!pts.has(e.pointerId)) return; pts.delete(e.pointerId); if (pin && pts.size < 2) { pin = null; e.stopImmediatePropagation(); } };
  window.addEventListener("pointerup", up, true); window.addEventListener("pointercancel", up, true);
}
{
  const stage = b("#stage");
  pinchOn(stage, () => {}, (k, mx, my, dx, dy) => { const r = stage.getBoundingClientRect(); gs(ge.z * k, mx - r.left, my - r.top); du(dx, dy); });
  pinchOn(g.el, () => { g.drag = null; }, (k, mx, my, dx) => { const r = g.el.getBoundingClientRect(); Ou(g.ppm * k, mx - r.left); g.scroll -= dx / g.ppm; fo(); g.dirty = true; });
}

// ================= tablet upright: one panel at a time =================
{
  const sw = b("#pSwitch"), mq = matchMedia("(max-width:1000px) and (orientation:portrait)");
  const hasSel = () => n.selSeg >= 0 || n.sel >= 0 || !!n.selBr || n.selMus || n.selAud || (n.brSel && n.brSel.size > 0) || (g.msel && ((g.msel.segs && g.msel.segs.size) || (g.msel.caps && g.msel.caps.size) || (g.msel.mics && g.msel.mics.size)));
  const show = (v) => { document.body.dataset.pview = v; sw.querySelectorAll("button").forEach((x) => x.classList.toggle("on", x.dataset.p === v)); const t = b("#inspTitle"), nm = b("#pswName"); if (nm) nm.textContent = hasSel() && t ? " · " + t.textContent.trim() : ""; };
  sw.querySelectorAll("button").forEach((x) => x.onclick = () => show(x.dataset.p));
  show("tools");
  // pick something (on the timeline, the video, or by adding it) and its settings come up
  let tap = 0; document.addEventListener("pointerdown", (e) => { if (!e.target.closest("#pSwitch")) tap = performance.now(); }, true);
  const ins = b("#inspector");
  if (ins) new MutationObserver(() => { if (!mq.matches) return; if (performance.now() - tap < 700 && hasSel() && document.body.dataset.pview !== "details") show("details"); else if (!hasSel() && document.body.dataset.pview === "details" && performance.now() - tap < 700) show("tools"); else { const nm = b("#pswName"), t = b("#inspTitle"); if (nm) nm.textContent = hasSel() && t ? " · " + t.textContent.trim() : ""; } }).observe(ins, { childList: true });
  // a tab in the tools panel always brings the tools back
  document.querySelectorAll("#leftPanel .itabs button").forEach((x) => x.addEventListener("click", () => mq.matches && show("tools")));
}

// ================= simple layout for phones and tablets =================
// Big video, a slim timeline, one row of big buttons. Each tool opens in a sheet only when you tap it.
{
  const body = document.body, lp = b("#leftPanel"), rp = b("#rightPanel");
  const coarse = matchMedia("(pointer:coarse)"), narrow = matchMedia("(max-width:900px)");
  const pref = () => { try { return localStorage.getItem("gk:layout") || "auto"; } catch { return "auto"; } };
  const want = () => { const p = pref(); return p === "simple" || (p === "auto" && (coarse.matches || narrow.matches)); };
  const tabSvg = (t) => { const x = document.querySelector(`#leftPanel .itabs button[data-tab="${t}"] svg`); return x ? x.outerHTML : ""; };
  const ITEMS = [["captions", "Captions"], ["text", "Text"], ["edit", "Edit"], ["media", "Media"], ["audio", "Audio"], ["effects", "Effects"], ["shots", "Framing"], ["script", "Script"]];
  const bar = document.createElement("nav"); bar.id = "mBar";
  bar.innerHTML = ITEMS.map(([k, l]) => `<button data-m="${k}">${k === "edit" ? '<svg viewBox="0 0 24 24"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg>' : tabSvg(k)}<span>${l}</span><i class="m-dot"></i></button>`).join("");
  body.appendChild(bar);
  // a header with a close button on each sheet
  for (const [el, title] of [[lp, ""], [rp, "Edit"]]) { const h = document.createElement("div"); h.className = "m-head"; h.innerHTML = `<i class="m-grab"></i><b class="m-title">${title}</b><button class="m-x" aria-label="Close"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>`; el.prepend(h); h.querySelector(".m-x").onclick = () => sheet(null); }
  const hasSel = () => n.selSeg >= 0 || n.sel >= 0 || !!n.selBr || n.selMus || n.selAud || (n.brSel && n.brSel.size > 0) || (g.msel && ((g.msel.segs && g.msel.segs.size) || (g.msel.caps && g.msel.caps.size) || (g.msel.mics && g.msel.mics.size)));
  let cur = null;
  function sheet(k) {
    cur = k; body.dataset.sheet = k ? (k === "edit" ? "right" : "left") : "";
    bar.querySelectorAll("button").forEach((x) => x.classList.toggle("on", x.dataset.m === k));
    if (k && k !== "edit") { const tb = document.querySelector(`#leftPanel .itabs button[data-tab="${k}"]`); tb && tb.click(); const t = lp.querySelector(".m-title"); if (t) t.textContent = (ITEMS.find((i) => i[0] === k) || [])[1] || ""; }
    if (k === "edit") { const t = rp.querySelector(".m-title"), it = b("#inspTitle"); if (t) t.textContent = it ? it.textContent.trim() : "Edit"; }
    setTimeout(() => { try { window.dispatchEvent(new Event("resize")); } catch {} }, 30);
  }
  bar.querySelectorAll("button").forEach((x) => x.onclick = () => { if (!body.classList.contains("m")) return; sheet(cur === x.dataset.m ? null : x.dataset.m); });
  // tapping something inside a tool sheet that picks an item (like Add text) brings up its settings
  let tap = 0, tapIn = null;
  document.addEventListener("pointerdown", (e) => { tap = performance.now(); tapIn = e.target.closest && e.target.closest("#leftPanel") ? "left" : null; }, true);
  const ins = b("#inspector");
  ins && new MutationObserver(() => { if (!body.classList.contains("m")) return; if (tapIn === "left" && performance.now() - tap < 900 && hasSel() && cur && cur !== "edit") sheet("edit"); }).observe(ins, { childList: true });
  // the Edit button lights up with what you picked
  let lastSel = "";
  setInterval(() => {
    if (!body.classList.contains("m")) return;
    const s = hasSel(), eb = bar.querySelector('[data-m="edit"]'), nm = s && b("#inspTitle") ? b("#inspTitle").textContent.trim() : "";
    eb.classList.toggle("live", !!s); 
    if (cur === "edit") { const t = rp.querySelector(".m-title"); if (t) t.textContent = nm || "Details"; }
    if (s && nm !== lastSel) { eb.classList.remove("pulse"); void eb.offsetWidth; eb.classList.add("pulse"); }
    lastSel = s ? nm : "";
  }, 400);
  function apply() {
    const on = want(); if (on === body.classList.contains("m")) return;
    body.classList.toggle("m", on); if (!on) sheet(null);
    setTimeout(() => { try { window.dispatchEvent(new Event("resize")); } catch {} }, 50);
  }
  // the tool bar belongs to the editor only, not the home screen
  const intro = b("#intro"); const syncEd = () => body.classList.toggle("m-home", !!intro && !intro.classList.contains("hidden"));
  syncEd(); intro && new MutationObserver(syncEd).observe(intro, { attributes: true, attributeFilter: ["class"] });
  apply(); coarse.addEventListener("change", apply); narrow.addEventListener("change", apply);
  const sel = b("#layoutSel"); if (sel) { sel.value = pref(); sel.onchange = () => { try { localStorage.setItem("gk:layout", sel.value); } catch {} apply(); }; }
}

// ================= touch: read what you mean =================
// Timeline: swipe anywhere to slide along it (up and down too). Tap to pick. Something you already picked can be moved,
// trimmed or have its volume changed. A long press (about half a second) picks and grabs in one go.
// Video: tap to pick. Drag moves only what you picked; a long press grabs whatever is under your finger.
{
  const HOLD = 420, SLOP = 9;
  let t0 = null, replaying = false;
  // replayed touches may belong to a finger that has already lifted; the browser would refuse to track it, so do not let that stop the editor
  for (const m of ["setPointerCapture", "releasePointerCapture"]) { const f = Element.prototype[m]; Element.prototype[m] = function (id) { try { return f.call(this, id); } catch (e) { } }; }
  window.__gkTouchCancel = () => { if (t0) { clearTimeout(t0.timer); t0 = null; } };
  const replay = (st, type) => { replaying = true; window.__gkReplay = true; try { st.target.dispatchEvent(new PointerEvent(type, { pointerId: st.id, pointerType: "touch", isPrimary: true, clientX: st.x, clientY: st.y, button: 0, buttons: type === "pointerup" ? 0 : 1, bubbles: true, cancelable: true, composed: true })); } finally { replaying = false; window.__gkReplay = false; } };
  const picked = (a) => {
    const ms = g.msel || {};
    switch (a.type) {
      case "br": return n.selBr === a.id || (n.brSel && n.brSel.has(a.id));
      case "aud": return (ms.mics && ms.mics.has(a.i)) || n.selAud;
      case "mus": return !!n.selMus;
      case "pick": case "word": case "move": case "trimL": case "trimR": return n.sel === a.i || (ms.caps && ms.caps.has(a.i));
      case "seg": case "segL": case "segR": case "kf": return n.selSeg === a.i || (ms.segs && ms.segs.has(a.i));
      default: return false;
    }
  };
  let fling = 0;
  const flingGo = (vx, vy) => { cancelAnimationFrame(fling); let last = performance.now(); const step = (now) => { const dt = Math.min(40, now - last); last = now; vx *= Math.pow(0.955, dt / 16); vy *= Math.pow(0.955, dt / 16); g.scroll -= vx * dt / g.ppm; g.vs = (g.vs || 0) - vy * dt; fo(); Iu(); g.dirty = true; if (Math.abs(vx) > 0.02 || Math.abs(vy) > 0.02) fling = requestAnimationFrame(step); }; fling = requestAnimationFrame(step); };
  window.addEventListener("pointerdown", (e) => {
    if (replaying || e.pointerType !== "touch" || !e.isPrimary) return;
    cancelAnimationFrame(fling);
    const onTl = g.el.contains(e.target), stage = b("#stage"), onStage = !onTl && stage && stage.contains(e.target) && !e.target.closest(".vz-nav,.fs-bar,.qbar,#qbar,.qb,button,input,select,textarea");
    if (!onTl && !onStage) return;
    if (onTl) {
      const { x, y } = An(e), a = Gs(x, y), R = Ht();
      // the ruler, the playhead, track buttons and scroll bars work straight away
      if (["hbar", "vbar", "head", "marker"].includes(a.type) || (a.type === "seek" && Math.abs(x - me(pe(n.segs, le()))) <= 12)) return;
      if (a.type !== "seek" && a.type !== "none" && picked(a)) return;   // already picked: grab it
    } else {
      // on the video: a picked caption or layer can be dragged right away
      if (n.sel >= 0 || n.selBr) return;
    }
    e.stopImmediatePropagation();
    const st = { id: e.pointerId, x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, lt: performance.now(), vx: 0, vy: 0, target: e.target, onTl, mode: "wait" };
    st.timer = setTimeout(() => { if (st.mode !== "wait") return; st.mode = "grab"; try { navigator.vibrate && navigator.vibrate(12); } catch {} replay(st, "pointerdown"); }, HOLD);
    t0 = st;
  }, true);
  window.addEventListener("pointermove", (e) => {
    const st = t0; if (replaying || !st || e.pointerId !== st.id) return;
    if (st.mode === "grab") return;                      // the editor handles it now
    const dx = e.clientX - st.lx, dy = e.clientY - st.ly, now = performance.now();
    if (st.mode === "wait") { if (Math.hypot(e.clientX - st.x, e.clientY - st.y) < SLOP) { e.stopImmediatePropagation(); return; } clearTimeout(st.timer); st.mode = "pan"; }
    if (st.mode === "pan") {
      e.stopImmediatePropagation(); e.preventDefault();
      if (st.onTl) { g.scroll -= dx / g.ppm; g.vs = (g.vs || 0) - dy; fo(); Iu(); g.dirty = true; }
      else if (ge.z > 1) du(dx, dy);
      const dt = Math.max(1, now - st.lt); st.vx = 0.7 * st.vx + 0.3 * (dx / dt); st.vy = 0.7 * st.vy + 0.3 * (dy / dt);
      st.lx = e.clientX; st.ly = e.clientY; st.lt = now;
    }
  }, true);
  const end = (e) => {
    const st = t0; if (replaying || !st || e.pointerId !== st.id) return;
    t0 = null; clearTimeout(st.timer);
    if (st.mode === "grab") return;
    e.stopImmediatePropagation();
    if (st.mode === "wait" && e.type === "pointerup") { replay(st, "pointerdown"); replay(st, "pointerup"); }   // a tap picks
    else if (st.mode === "pan" && st.onTl && performance.now() - st.lt < 90) { const cap = 4; flingGo(Math.max(-cap, Math.min(cap, st.vx)), Math.abs(st.vy) > Math.abs(st.vx) ? Math.max(-cap, Math.min(cap, st.vy)) : 0); }
  };
  window.addEventListener("pointerup", end, true); window.addEventListener("pointercancel", end, true);
}

// ================= playback quality setting =================
{
  const sel = b("#pbSel");
  if (sel) {
    sel.value = vn.on ? "smooth" : "full";
    sel.onchange = () => {
      const smooth = sel.value === "smooth";
      try { localStorage.setItem("gk:proxy", smooth ? "on" : "off"); } catch {}
      vn.on = smooth;
      for (const c of n.clips || []) {
        const fe = n.files[c.id]; if (!fe || !fe.file) continue;
        if (!smooth && fe.proxied) { fe.proxied = false; dd(c.id, fe.file); }
        else if (smooth && fe.proxyFile && !fe.proxied) { fe.proxied = true; ge.full || dd(c.id, fe.proxyFile); }
      }
      if (smooth) Ag();
      P(smooth ? "Smooth playback on. Export still uses your full-quality files." : "Full quality playback. If it lags on 4K, switch back to Smooth.", 2800);
    };
  }
}

// ================= phones and tablets: stay alive, and come back where you were =================
{
  const body = document.body, touch = () => body.classList.contains("m");
  // 1) when you switch to another app, let go of the heavy video memory so Android is less likely to close the page
  const parked = new Map();
  document.addEventListener("visibilitychange", () => {
    if (!touch()) return;
    if (document.hidden) {
      try { n.media && n.media.pause(); } catch {}
      for (const v of document.querySelectorAll("video")) { if (!v.src || parked.has(v)) continue; parked.set(v, { src: v.src, t: v.currentTime }); v.removeAttribute("src"); try { v.load(); } catch {} }
    } else {
      for (const [v, k] of parked) { v.src = k.src; v.addEventListener("loadedmetadata", () => { try { v.currentTime = k.t; } catch {} n.dirty = true; }, { once: true }); }
      parked.clear(); setTimeout(() => { try { window.dispatchEvent(new Event("resize")); } catch {} n.dirty = true; }, 60);
    }
  });
  // 2) if the page was closed while you were editing, open that project again when you come back
  let unclean = false; try { unclean = localStorage.getItem("gk:editing") === "1"; } catch {}
  const intro = b("#intro"), mark = () => { try { localStorage.setItem("gk:editing", intro && intro.classList.contains("hidden") ? "1" : "0"); } catch {} };
  intro && new MutationObserver(mark).observe(intro, { attributes: true, attributeFilter: ["class"] });
  if (false && unclean && touch()) {
    let tries = 0; const go = setInterval(() => {
      const card = document.querySelector("#intro:not(.hidden) .rcard");
      if (card) { clearInterval(go); P("Picking up where you left off.", 2600); card.click(); }
      else if (++tries > 30 || (intro && intro.classList.contains("hidden"))) clearInterval(go);
    }, 200);
  }
}

// ================= Captions tab: generate captions right there =================
{
  const box = b("#capGen"); let last = -1;
  const draw = () => {
    if (!box) return; const k = n.caps.length; if (k === last) return; last = k;
    box.innerHTML = k ? `<div class="capgen has"><span><b>${k}</b> caption${k > 1 ? "s" : ""}</span><button id="capRedo">Generate again</button></div>`
      : `<div class="capgen"><button class="primary wide" id="capGo"><svg viewBox="0 0 24 24"><path d="M12 3l1.8 4.7L18.5 9l-4.7 1.8L12 15.5l-1.8-4.7L5.5 9l4.7-1.3z"/><path d="M18 15l.8 2.2L21 18l-2.2.8L18 21l-.8-2.2L15 18l2.2-.8z"/></svg>Generate captions</button><p class="note">Listens to your video and writes the captions. Needs internet for this step only.</p></div>`;
    const g1 = box.querySelector("#capGo"), g2 = box.querySelector("#capRedo");
    g1 && (g1.onclick = () => zf()); g2 && (g2.onclick = () => { if (confirm("Make the captions again from the sound? Your caption edits will be replaced.")) zf(); });
  };
  draw(); setInterval(draw, 700);
}
// ================= Text tab: line up the text you picked, right where you would look =================
{
  const box = b("#txQuick"); let key = "";
  const draw = () => {
    if (!box) return;
    const it = n.selBr && n.broll.find((x) => x.id === n.selBr), t = it && it.kind === "text" && it.text;
    const k = t ? it.id + "|" + (t.align || "center") : "";
    if (k === key) return; key = k;
    if (!t) { box.innerHTML = ""; return; }
    box.innerHTML = `<div class="txq"><div class="lbl">Line up the text</div><div class="seg" data-txq>${[["left", "Left"], ["center", "Centre"], ["right", "Right"]].map(([v, l]) => `<button data-v="${v}" class="${(t.align || "center") === v ? "on" : ""}">${l}</button>`).join("")}</div>${op(false)}<p class="note">Font, size, colours and more: tap the text, then Edit.</p></div>`;
    box.querySelectorAll("[data-txq] button").forEach((x) => x.onclick = () => { S(); t.align = x.dataset.v; n.dirty = true; L(); ie(); key = ""; draw(); });
    ap(box);
  };
  draw(); setInterval(draw, 500);
}
// ================= more premium caption looks =================
{
  const more = [
    { id: "p_editorial", name: "Editorial", accent: "some", style: { font: "Inter Semibold", accentFont: "Playfair Display", accentItalic: true, size: 58, case: "asis", accentCase: "asis", color: "#FFFFFF", accentColor: "#FFFFFF", accentScale: 1.25, accentStroke: false, shadow: 14, shadowAlpha: 0.35, mode: "reveal", anim: "blur", animMs: 220, maxWords: 4, maxChars: 22, wordGap: 0.24, lineHeight: 1.05 } },
    { id: "p_sunset", name: "Warm Word", accent: "some", style: { font: "Manrope Bold", accentFont: "Manrope Bold", size: 60, case: "asis", accentCase: "asis", color: "#FFFFFF", accentColor: "#FFB86B", accentScale: 1.08, accentStroke: false, shadow: 14, shadowAlpha: 0.4, mode: "reveal", anim: "slide", animMs: 180, maxWords: 4, maxChars: 22 } },
    { id: "p_studio", name: "Studio", accent: "off", style: { font: "Sora Semibold", accentFont: "Sora Semibold", size: 54, case: "asis", accentCase: "asis", color: "#FFFFFF", accentColor: "#FFFFFF", accentScale: 1, shadow: 10, shadowAlpha: 0.3, mode: "karaoke", dimAhead: true, activeColor: "#FFFFFF", activeScale: 1.04, anim: "fade", animMs: 160, maxWords: 5, maxChars: 26, wordGap: 0.22 } },
    { id: "p_inkbox", name: "Ink Box", accent: "off", style: { font: "Inter Bold", accentFont: "Inter Bold", size: 56, case: "asis", accentCase: "asis", color: "#FFFFFF", shadow: 0, box: "caption", boxColor: "#0E0E12", boxOpacity: 0.78, boxRadius: 0.28, mode: "reveal", anim: "fade", animMs: 160, maxWords: 5, maxChars: 26 } },
    { id: "p_mintline", name: "Mint Line", accent: "some", style: { font: "Outfit Semibold", accentFont: "Outfit Semibold", size: 60, case: "asis", accentCase: "asis", color: "#FFFFFF", accentColor: "#7DF0C3", accentScale: 1, accentStroke: false, accentFx: "under", shadow: 14, shadowAlpha: 0.35, mode: "reveal", anim: "fade", animMs: 170, maxWords: 4, maxChars: 22 } },
    { id: "p_quietbold", name: "Quiet Bold", accent: "some", style: { font: "Urbanist Bold", accentFont: "Urbanist Bold", size: 66, case: "lower", accentCase: "lower", color: "#F4F1EA", accentColor: "#FFFFFF", accentScale: 1.18, accentStroke: false, shadow: 16, shadowAlpha: 0.38, mode: "reveal", anim: "zoom", animMs: 170, maxWords: 3, maxChars: 18, lineHeight: 1 } },
    { id: "p_classic", name: "Classic Serif", accent: "off", style: { font: "EB Garamond Medium", accentFont: "EB Garamond Medium", size: 64, case: "asis", accentCase: "asis", color: "#FFFFFF", shadow: 16, shadowAlpha: 0.4, mode: "phrase", anim: "fade", animMs: 240, maxWords: 6, maxChars: 30, wordGap: 0.22, lineHeight: 1.05 } },
    { id: "p_highlight", name: "Soft Highlight", accent: "off", style: { font: "Figtree Bold", accentFont: "Figtree Bold", size: 56, case: "asis", accentCase: "asis", color: "#FFFFFF", shadow: 10, shadowAlpha: 0.3, mode: "karaoke", activeBox: true, activeBoxColor: "#F0C64A", activeColor: "#17140A", activeScale: 1, anim: "fade", animMs: 150, maxWords: 4, maxChars: 22, wordGap: 0.3 } },
  ];
  for (const p of more) if (!Jn.some((x) => x.id === p.id)) { Jn.unshift(p); Od[p.id] = "top"; }
  try { Di(); } catch {}
}

// ================= phones and tablets: tools float over the video, and stay where you put them =================
{
  const body = document.body, on = () => body.classList.contains("m");
  // 1) a long press must never pop the browser's own menu (it cancels your drag on Android)
  for (const el of [g.el, b("#stage")]) el && el.addEventListener("contextmenu", (e) => { if (on()) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  // 2) floating panels: drag the top bar to move them; the dock button puts them back at the bottom
  const pref = () => { try { return localStorage.getItem("gk:mfloat") !== "off"; } catch { return true; } };
  const setFloat = (f) => { try { localStorage.setItem("gk:mfloat", f ? "on" : "off"); } catch {} body.classList.toggle("mfloat", f); place(); };
  const pos = () => { try { return JSON.parse(localStorage.getItem("gk:mpos") || "null"); } catch { return null; } };
  function place() {
    if (!body.classList.contains("mfloat")) { for (const p of [b("#leftPanel"), b("#rightPanel")]) p && (p.style.left = p.style.top = "", p.style.removeProperty("width")); return; }
    const st = b("#stage").getBoundingClientRect(), w = Math.min(380, innerWidth - 24), p0 = pos();
    let x = p0 ? p0.x : st.right - w - 12, y = p0 ? p0.y : st.top + 12;
    x = Math.max(8, Math.min(innerWidth - w - 8, x)); y = Math.max(52, Math.min(innerHeight - 160, y));
    for (const p of [b("#leftPanel"), b("#rightPanel")]) if (p) { p.style.left = x + "px"; p.style.top = y + "px"; p.style.setProperty("width", w + "px", "important"); }
  }
  for (const p of [b("#leftPanel"), b("#rightPanel")]) {
    const h = p && p.querySelector(".m-head"); if (!h) continue;
    const dock = document.createElement("button"); dock.className = "m-dock"; dock.title = "Dock or float";
    dock.innerHTML = '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="3"/><path d="M4 14h16"/></svg>';
    h.insertBefore(dock, h.querySelector(".m-x")); dock.onclick = () => setFloat(!body.classList.contains("mfloat"));
    h.addEventListener("pointerdown", (e) => {
      if (!body.classList.contains("mfloat") || e.target.closest("button")) return;
      e.preventDefault(); const r = p.getBoundingClientRect(), ox = e.clientX - r.left, oy = e.clientY - r.top; h.setPointerCapture(e.pointerId);
      const mv = (ev) => { const x = Math.max(8, Math.min(innerWidth - r.width - 8, ev.clientX - ox)), y = Math.max(52, Math.min(innerHeight - 120, ev.clientY - oy)); for (const q of [b("#leftPanel"), b("#rightPanel")]) { q.style.left = x + "px"; q.style.top = y + "px"; } try { localStorage.setItem("gk:mpos", JSON.stringify({ x, y })); } catch {} };
      const up = () => { h.removeEventListener("pointermove", mv); h.removeEventListener("pointerup", up); };
      h.addEventListener("pointermove", mv); h.addEventListener("pointerup", up);
    });
  }
  body.classList.toggle("mfloat", pref()); place(); addEventListener("resize", place);
  // 3) tool icons down the side of the video, so your eyes stay up
  const rail = document.createElement("div"); rail.id = "mRail";
  const bar = b("#mBar");
  if (bar) { for (const bt of bar.querySelectorAll("button")) { const r = document.createElement("button"); r.dataset.m = bt.dataset.m; r.innerHTML = bt.querySelector("svg").outerHTML + `<i class="m-dot"></i>`; r.title = bt.textContent.trim(); r.onclick = (e) => { e.stopPropagation(); bt.click(); }; rail.appendChild(r); } }
  b("#stage").appendChild(rail);
  setInterval(() => { if (!on() || !bar) return; for (const r of rail.children) { if (!r.dataset.m) continue; const bt = bar.querySelector(`[data-m="${r.dataset.m}"]`); if (!bt) continue; r.classList.toggle("on", bt.classList.contains("on")); r.classList.toggle("live", bt.classList.contains("live")); } }, 300);
  // 4) the on-screen bar's buttons open their settings right there
  document.addEventListener("click", (e) => {
    const q = on() && e.target.closest && e.target.closest("#qbar [data-qb]"); if (!q || q.dataset.qb === "del") return;
    setTimeout(() => { const eb = bar && bar.querySelector('[data-m="edit"]'); if (eb && !eb.classList.contains("on")) eb.click(); }, 60);
  });
}

// ================= phones and tablets: resize the floating panel and the timeline =================
{
  const body = document.body, on = () => body.classList.contains("m");
  const rd = (k) => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch { return null; } }, wr = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  // 1) floating panel: drag the corner to change its width and height
  const panels = [b("#leftPanel"), b("#rightPanel")];
  const applySize = () => {
    const sz = rd("gk:msize");
    for (const p of panels) if (p) {
      if (body.classList.contains("mfloat") && sz) { p.style.setProperty("width", Math.min(sz.w, innerWidth - 16) + "px", "important"); p.style.height = Math.min(sz.h, innerHeight - 120) + "px"; p.style.maxHeight = "none"; }
      else if (!body.classList.contains("mfloat")) { p.style.height = ""; p.style.maxHeight = ""; }
    }
  };
  for (const p of panels) {
    if (!p) continue; const k = document.createElement("div"); k.className = "m-rsz"; k.title = "Drag to resize"; k.innerHTML = '<svg viewBox="0 0 24 24"><path d="M20 10v10H10M20 16l-4 4"/></svg>'; p.appendChild(k);
    k.addEventListener("pointerdown", (e) => {
      e.preventDefault(); e.stopPropagation(); k.setPointerCapture(e.pointerId);
      const r = p.getBoundingClientRect(), x0 = e.clientX, y0 = e.clientY;
      const mv = (ev) => { const w = Math.max(260, Math.min(innerWidth - r.left - 8, r.width + ev.clientX - x0)), h = Math.max(180, Math.min(innerHeight - r.top - 70, r.height + ev.clientY - y0)); wr("gk:msize", { w, h }); applySize(); };
      const up = () => { k.removeEventListener("pointermove", mv); k.removeEventListener("pointerup", up); };
      k.addEventListener("pointermove", mv); k.addEventListener("pointerup", up);
    });
  }
  applySize(); addEventListener("resize", applySize); new MutationObserver(applySize).observe(body, { attributes: true, attributeFilter: ["class"] });
  // 2) timeline: drag the handle on its top edge to make it taller; tracks grow with it
  const grip = document.createElement("button"); grip.id = "mTlGrip"; grip.type = "button"; grip.innerHTML = "<i></i>"; grip.title = "Drag to make the timeline taller or shorter"; grip.setAttribute("aria-label", "Resize timeline");
  const tlw = b("#tlWrap"); tlw && tlw.parentElement.insertBefore(grip, tlw);
  const setH = (h, save) => {
    h = Math.round(Math.max(120, Math.min(innerHeight * 0.62, h))); document.documentElement.style.setProperty("--mtlh", h + "px");
    const k = h > 380 ? 2 : h > 260 ? 1 : 0; if (on() && Dt.size !== k) { Dt.size = k; try { Bu(); Iu(); } catch {} }
    g.dirty = true; if (save) wr("gk:mtlh", h); try { window.dispatchEvent(new Event("resize")); } catch {}
  };
  const saved = rd("gk:mtlh"); if (saved && on()) setH(saved, false);
  grip.addEventListener("pointerdown", (e) => {
    if (!on()) return; e.preventDefault(); e.stopPropagation(); grip.setPointerCapture(e.pointerId); grip.classList.add("act");
    const tl = b("#tlWrap"), h0 = tl.getBoundingClientRect().height, y0 = e.clientY;
    const mv = (ev) => setH(h0 + (y0 - ev.clientY), true);
    const up = () => { grip.classList.remove("act"); grip.removeEventListener("pointermove", mv); grip.removeEventListener("pointerup", up); };
    grip.addEventListener("pointermove", mv); grip.addEventListener("pointerup", up);
  });
}

// ================= phones and tablets: caption bar, on-screen bar switch, movable side icons =================
{
  const body = document.body, on = () => body.classList.contains("m"), bar = b("#mBar");
  const rd = (k) => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch { return null; } }, wr = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  const ic = (d) => `<svg viewBox="0 0 24 24">${d}</svg>`;
  // 1) caption bar: shows while a caption is picked, sits above the keyboard when you are typing
  const cb = document.createElement("div"); cb.id = "mCapBar";
  const A = [
    ["prev", ic('<path d="M15 6l-6 6 6 6"/>'), "Previous"],
    ["style", ic('<path d="M4 20l4-1 11-11-3-3L5 16l-1 4z"/><path d="M14 6l3 3"/>'), "Style"],
    ["words", ic('<path d="M4 7h16M4 12h10M4 17h7"/><path d="M17 15l2 2 3-4"/>'), "Words"],
    ["split", ic('<path d="M12 3v18M6 8l-3 4 3 4M18 8l3 4-3 4"/>'), "Split"],
    ["merge", ic('<path d="M4 12h16M14 6l6 6-6 6"/>'), "Join next"],
    ["del", ic('<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>'), "Delete"],
    ["next", ic('<path d="M9 6l6 6-6 6"/>'), "Next"],
  ];
  cb.innerHTML = A.map(([k, s, l]) => `<button data-cb="${k}" class="${k === "del" ? "danger" : ""}">${s}<span>${l}</span></button>`).join("");
  body.appendChild(cb);
  const openSheet = (k) => { const x = bar && bar.querySelector(`[data-m="${k}"]`); if (x && !x.classList.contains("on")) x.click(); };
  cb.addEventListener("pointerdown", (e) => e.preventDefault());   // keep the keyboard open while you tap
  cb.querySelectorAll("button").forEach((x) => x.onclick = () => {
    const k = x.dataset.cb;
    if (k === "style") return openSheet("captions");
    if (k === "words") return openSheet("edit");
    const btn = b("#inspector") && b("#inspector").querySelector(`[data-a="${k}"]`);
    if (btn) btn.click(); else P("Pick a caption first.");
  });
  const vv = window.visualViewport;
  const placeCb = () => {
    const show = on() && n.sel >= 0 && !!n.caps[n.sel] && !b("#intro:not(.hidden)");
    cb.classList.toggle("show", !!show); if (!show) return;
    const tr = document.querySelector(".transport").getBoundingClientRect(), vb = vv ? vv.offsetTop + vv.height : innerHeight;
    let y = Math.min(tr.top - 64, vb - 64); y = Math.max(56, y);
    cb.style.top = y + "px";
  };
  setInterval(placeCb, 250); vv && vv.addEventListener("resize", placeCb);
  // 2) side icons: next to the video, drag the handle to move them, hold an icon to swap places
  const rail = b("#mRail");
  if (rail) {
    const grip = document.createElement("button"); grip.className = "m-railgrip"; grip.title = "Drag to move these icons"; grip.innerHTML = ic('<circle cx="9" cy="6" r="1.4"/><circle cx="15" cy="6" r="1.4"/><circle cx="9" cy="12" r="1.4"/><circle cx="15" cy="12" r="1.4"/><circle cx="9" cy="18" r="1.4"/><circle cx="15" cy="18" r="1.4"/>');
    rail.prepend(grip);
    const order = rd("gk:railOrder"); if (order) for (const k of order) { const el = rail.querySelector(`[data-m="${k}"]`); el && rail.appendChild(el); }
    const placeRail = () => {
      if (!on()) return; const st = b("#stage").getBoundingClientRect(), fr = b("#frame").getBoundingClientRect(), rw = rail.offsetWidth || 46, rh = rail.offsetHeight || 300, p0 = rd("gk:railPos");
      let x, y;
      if (p0) { x = p0.x * st.width; y = p0.y * st.height; }
      else { x = fr.left - st.left - rw - 12; if (x < 6) x = fr.left - st.left + 10; y = fr.top - st.top + (fr.height - rh) / 2; }
      x = Math.max(4, Math.min(st.width - rw - 4, x)); y = Math.max(4, Math.min(st.height - rh - 4, y));
      rail.style.left = x + "px"; rail.style.top = y + "px"; rail.style.transform = "none";
    };
    setTimeout(placeRail, 300); addEventListener("resize", () => setTimeout(placeRail, 80)); new ResizeObserver(() => placeRail()).observe(b("#frame"));
    grip.addEventListener("pointerdown", (e) => {
      e.preventDefault(); e.stopPropagation(); grip.setPointerCapture(e.pointerId);
      const st = b("#stage").getBoundingClientRect(), r = rail.getBoundingClientRect(), ox = e.clientX - r.left, oy = e.clientY - r.top;
      const mv = (ev) => { wr("gk:railPos", { x: (ev.clientX - ox - st.left) / st.width, y: (ev.clientY - oy - st.top) / st.height }); placeRail(); };
      const up = () => { grip.removeEventListener("pointermove", mv); grip.removeEventListener("pointerup", up); };
      grip.addEventListener("pointermove", mv); grip.addEventListener("pointerup", up);
    });
    grip.addEventListener("dblclick", () => { try { localStorage.removeItem("gk:railPos"); } catch {} placeRail(); });
    // hold an icon, then slide it up or down to swap places
    rail.addEventListener("pointerdown", (e) => {
      const it = e.target.closest("button[data-m]"); if (!it) return;
      let held = false; const y0 = e.clientY;
      const tm = setTimeout(() => { held = true; it.classList.add("lift"); rail.classList.add("arrange"); try { navigator.vibrate && navigator.vibrate(12); } catch {} }, 380);
      const mv = (ev) => {
        if (!held) { if (Math.abs(ev.clientY - y0) > 8) clearTimeout(tm); return; }
        ev.preventDefault();
        const sibs = [...rail.querySelectorAll("button[data-m]")].filter((s2) => s2 !== it);
        const after = sibs.find((s2) => { const r2 = s2.getBoundingClientRect(); return ev.clientY < r2.top + r2.height / 2; });
        after ? rail.insertBefore(it, after) : rail.appendChild(it);
      };
      const up = (ev) => {
        clearTimeout(tm); window.removeEventListener("pointermove", mv, true); window.removeEventListener("pointerup", up, true);
        if (held) { ev.preventDefault(); ev.stopPropagation(); it.classList.remove("lift"); rail.classList.remove("arrange"); wr("gk:railOrder", [...rail.querySelectorAll("button[data-m]")].map((x) => x.dataset.m)); it.__noClick = true; setTimeout(() => it.__noClick = false, 50); placeRail(); }
      };
      window.addEventListener("pointermove", mv, true); window.addEventListener("pointerup", up, true);
    });
    rail.addEventListener("click", (e) => { const it = e.target.closest("button[data-m]"); if (it && it.__noClick) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  }
}

// ================= standard video colours =================
// Browsers hand the encoder full-range colours. Many phones, TikTok and Android players read every video as
// standard (limited) range, so full-range files look shifted: darker shadows, stronger colours. We convert each
// frame ourselves to standard BT.709 colours, the same as CapCut and camera files use.
const GK_709 = { primaries: "bt709", transfer: "bt709", matrix: "bt709", fullRange: false };
function gkI420(d, w, h) {
  const ys = w * h, cw = w >> 1, ch = h >> 1, out = new Uint8Array(ys + 2 * cw * ch), U = ys, V = ys + cw * ch;
  // Y = 16 + 219/255 * (0.2126 R + 0.7152 G + 0.0722 B), scaled by 65536
  const yr = 11966, yg = 40254, yb = 4064;
  for (let i = 0, p = 0; i < ys; i++, p += 4) out[i] = (yr * d[p] + yg * d[p + 1] + yb * d[p + 2] + 1081344) >> 16;
  // Cb, Cr from the average of each 2x2 block; 224/255 scale
  const br = -6596, bg = -22189, bb = 28785, rr = 28785, rg = -26145, rb = -2640;
  for (let y = 0; y < ch; y++) {
    const r0 = (y * 2) * w * 4, r1 = r0 + w * 4;
    for (let x = 0; x < cw; x++) {
      const a = r0 + x * 8, c = r1 + x * 8;
      const R = d[a] + d[a + 4] + d[c] + d[c + 4], G = d[a + 1] + d[a + 5] + d[c + 1] + d[c + 5], B = d[a + 2] + d[a + 6] + d[c + 2] + d[c + 6];
      const o = y * cw + x;
      out[U + o] = ((br * R + bg * G + bb * B) >> 2) + 8421376 >> 16;
      out[V + o] = ((rr * R + rg * G + rb * B) >> 2) + 8421376 >> 16;
    }
  }
  return out;
}
function gkLimitedSource(canvas, cfg) {
  const src = new GkVSS(cfg), add0 = src.add.bind(src), ctx = canvas.getContext("2d");
  src.add = async (ts, dur, opt) => {
    const w = canvas.width & ~1, h = canvas.height & ~1, img = ctx.getImageData(0, 0, w, h).data;
    const smp = new GkVS(gkI420(img, w, h), { format: "I420", codedWidth: w, codedHeight: h, timestamp: ts, duration: dur, colorSpace: GK_709 });
    try { await add0(smp, opt); } finally { smp.close(); }
  };
  return src;
}
let gkCv = null;
function gkToLimited(smp) {
  const w = smp.displayWidth & ~1, h = smp.displayHeight & ~1;
  if (!gkCv) gkCv = document.createElement("canvas");
  if (gkCv.width !== w || gkCv.height !== h) { gkCv.width = w; gkCv.height = h; }
  const c = gkCv.getContext("2d", { willReadFrequently: true }); c.clearRect(0, 0, w, h); smp.draw(c, 0, 0, w, h);
  return new GkVS(gkI420(c.getImageData(0, 0, w, h).data, w, h), { format: "I420", codedWidth: w, codedHeight: h, timestamp: smp.timestamp, duration: smp.duration, colorSpace: GK_709 });
}

// ================= caption size variety =================
// Some caption blocks come up bigger than others, so the captions have rhythm. Lines with a highlighted word are picked first.
function gkSizeVar(cap, st) {
  const more = st.sizeVar === "more", acc = cap.words && cap.words.some((w) => w.accent);
  const h = Math.abs(Math.sin((cap.start || 0) * 12.9898 + (cap.end || 0) * 0.0137) * 43758.5453) % 1;
  const big = acc ? h < (more ? 0.85 : 0.6) : h < (more ? 0.35 : 0.18);
  if (!big) return more ? { ...st, size: st.size * 0.94 } : st;
  return { ...st, size: st.size * (more ? 1.42 : 1.28), maxWidth: Math.min(0.95, (st.maxWidth || 0.84) + 0.06) };
}
{
  const sec = document.querySelector('#maxWords') && document.querySelector('#maxWords').closest('.field');
  if (sec) {
    const f = document.createElement("div"); f.className = "field"; f.id = "sizeVarField";
    f.innerHTML = '<label>Size variety <small style="opacity:.6">some captions bigger</small></label><div class="seg" id="sizeVarSeg"><button data-v="off">Off</button><button data-v="some">Some</button><button data-v="more">More</button></div>';
    sec.after(f);
    const sync = () => { const v = (n.style && n.style.sizeVar) || "off"; f.querySelectorAll("button").forEach((x) => x.classList.toggle("on", x.dataset.v === v)); };
    f.querySelectorAll("button").forEach((x) => x.onclick = () => { S(); n.style.sizeVar = x.dataset.v; n.dirty = true; L(); sync(); try { Pe({ style: true }); } catch {} });
    sync(); setInterval(sync, 1000);
  }
}
// ================= more clean caption looks =================
{
  const more = [
    { id: "p_rhythm", name: "Rhythm", accent: "some", style: { font: "Inter Bold", accentFont: "Inter Bold", size: 58, case: "asis", accentCase: "asis", color: "#FFFFFF", accentColor: "#FFFFFF", accentScale: 1.12, accentStroke: false, shadow: 14, shadowAlpha: 0.38, mode: "reveal", anim: "zoom", animMs: 170, maxWords: 3, maxChars: 18, sizeVar: "some" } },
    { id: "p_serifbig", name: "Serif Rhythm", accent: "some", style: { font: "Plus Jakarta Semibold", accentFont: "Instrument Serif", accentItalic: true, size: 58, case: "lower", accentCase: "lower", color: "#FFFFFF", accentColor: "#FFFFFF", accentScale: 1.45, accentStroke: false, shadow: 16, shadowAlpha: 0.34, mode: "reveal", anim: "fade", animMs: 200, maxWords: 3, maxChars: 20, lineHeight: 1, sizeVar: "more" } },
    { id: "p_monotone", name: "Mono Tone", accent: "some", style: { font: "Manrope Bold", accentFont: "Manrope Bold", size: 56, case: "asis", accentCase: "asis", color: "#BDBDC6", accentColor: "#FFFFFF", accentScale: 1, accentStroke: false, shadow: 12, shadowAlpha: 0.35, mode: "karaoke", dimAhead: true, activeColor: "#FFFFFF", activeScale: 1.03, anim: "fade", animMs: 160, maxWords: 5, maxChars: 26 } },
    { id: "p_hero", name: "Hero Line", accent: "some", style: { font: "Archivo Black", accentFont: "Archivo Black", size: 60, case: "upper", accentCase: "upper", color: "#FFFFFF", accentColor: "#F0C64A", accentScale: 1.1, accentStroke: false, shadow: 14, shadowAlpha: 0.4, mode: "reveal", anim: "slide", animMs: 170, maxWords: 3, maxChars: 16, sizeVar: "some" } },
    { id: "p_lux", name: "Luxe", accent: "some", style: { font: "Fraunces", accentFont: "Fraunces", accentItalic: true, size: 62, case: "asis", accentCase: "asis", color: "#F7F3EA", accentColor: "#E8C26A", accentScale: 1.15, accentStroke: false, shadow: 16, shadowAlpha: 0.4, mode: "reveal", anim: "blur", animMs: 230, maxWords: 4, maxChars: 22, lineHeight: 1.02 } },
    { id: "p_tag", name: "Soft Tag", accent: "off", style: { font: "Sora Semibold", accentFont: "Sora Semibold", size: 50, case: "asis", accentCase: "asis", color: "#111111", shadow: 0, box: "caption", boxColor: "#FFFFFF", boxOpacity: 0.92, boxRadius: 0.5, mode: "phrase", anim: "pop", animMs: 160, maxWords: 4, maxChars: 22 } },
    { id: "p_neonmint", name: "Fresh", accent: "some", style: { font: "Outfit Semibold", accentFont: "Outfit Semibold", size: 60, case: "lower", accentCase: "lower", color: "#FFFFFF", accentColor: "#9BF2D0", accentScale: 1.2, accentStroke: false, shadow: 14, shadowAlpha: 0.36, mode: "reveal", anim: "bounce", animMs: 180, maxWords: 3, maxChars: 18, sizeVar: "some" } },
    { id: "p_stacked", name: "Stacked", accent: "some", style: { font: "Big Shoulders Display", accentFont: "Big Shoulders Display", size: 74, case: "upper", accentCase: "upper", color: "#FFFFFF", accentColor: "#FFFFFF", accentScale: 1.3, accentStroke: false, shadow: 14, shadowAlpha: 0.38, mode: "reveal", anim: "slide", animMs: 160, maxWords: 2, maxChars: 14, lineHeight: 0.95, sizeVar: "more" } },
  ];
  for (const p of more.reverse()) if (!Jn.some((x) => x.id === p.id)) { Jn.unshift(p); Od[p.id] = "top"; }
  try { Di(); } catch {}
}
// ================= phones and tablets: the full tool ribbon, one tap away =================
{
  const tb = document.querySelector(".tl-bar");
  if (tb) {
    const m = document.createElement("button"); m.id = "mTools"; m.className = "tbtn"; m.title = "All tools";
    m.innerHTML = '<svg viewBox="0 0 24 24"><circle cx="6" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="18" cy="12" r="1.6"/></svg><span>Tools</span>';
    tb.appendChild(m);
    m.onclick = () => { document.body.classList.toggle("mtools"); m.classList.toggle("on", document.body.classList.contains("mtools")); try { window.dispatchEvent(new Event("resize")); } catch {} };
  }
}

// ================= caption editor: pick words, then style, effect or time them =================
{
  const W = { cap: null, sel: new Set(), multi: false, tab: "look", pass: false };
  const FONTS = ["", "Plus Jakarta Semibold", "Inter Bold", "Manrope Bold", "Sora Semibold", "Outfit Semibold", "Figtree Bold", "Urbanist Bold", "Archivo Black", "Big Shoulders Display", "Playfair Display", "Instrument Serif", "Fraunces", "EB Garamond Medium", "Montserrat Bold"];
  const COLS = ["#FFFFFF", "#FFE14D", "#F0C64A", "#FFB86B", "#FF5A5F", "#7DF0C3", "#6EC1FF", "#B48CFF", "#111111"];
  const GRADS = [["#FFFFFF", "#F5B94A"], ["#FFE14D", "#FF7A45"], ["#7DF0C3", "#3BA7FF"], ["#FF8AD8", "#8A7DFF"], ["#FFFFFF", "#9AA4B2"], ["#F7E7B4", "#C99A3E"]];
  const FX = [["", "None"], ["flicker", "Flicker"], ["flickerLoop", "Neon flicker"], ["glow", "Glow"], ["pulse", "Pulse"], ["pop", "Pop"], ["rise", "Rise"], ["shake", "Shake"]];
  const t2 = (ms) => (ms / 1000).toFixed(2) + "s";
  const ins = b("#inspector");
  const commit = (soft) => { n.dirty = true; We(); try { g.dirty = true; } catch {} soft || L(); };
  const words = () => { const a = n.caps[n.sel]; return a ? [...W.sel].map((k) => a.words[k]).filter(Boolean) : []; };
  const markChips = () => ins.querySelectorAll(".wchip[data-k]").forEach((c) => { const k = +c.dataset.k, w = n.caps[n.sel] && n.caps[n.sel].words[k]; c.classList.toggle("gksel", W.sel.has(k)); c.classList.toggle("gkstyled", !!(w && w.ws)); });
  // the word chips now pick words; Ctrl/Shift (or "Pick several") adds more
  ins.addEventListener("click", (e) => {
    const c = e.target.closest && e.target.closest(".wchip[data-k]"); if (!c || W.pass || !b("#iText")) return;
    e.stopImmediatePropagation(); e.preventDefault();
    if (!(e.ctrlKey || e.metaKey || e.shiftKey || W.multi)) {
      // plain tap: highlight (accent) after a short wait; a second tap in that time opens the word tools instead
      const k0 = +c.dataset.k;
      if (W.tap && W.tap.k === k0) { clearTimeout(W.tap.tm); W.tap = null; W.sel = new Set([k0]); markChips(); const bx = ins.querySelector(".gkw"); bx && render(bx); return; }
      W.tap && clearTimeout(W.tap.tm);
      W.tap = { k: k0, tm: setTimeout(() => { W.tap = null; const el = ins.querySelector(`.wchip[data-k="${k0}"]`); if (el) { W.pass = true; try { el.click(); } finally { W.pass = false; } } }, 260) };
      return;
    }
    const k = +c.dataset.k, add = e.ctrlKey || e.metaKey || e.shiftKey || W.multi;
    if (add) W.sel.has(k) ? W.sel.delete(k) : W.sel.add(k); else W.sel = W.sel.size === 1 && W.sel.has(k) ? new Set() : new Set([k]);
    markChips(); const box = ins.querySelector(".gkw"); box && render(box);
  }, true);
  function render(box) {
    const a = n.caps[n.sel]; if (!a) return;
    if (W.cap !== a) { W.cap = a; W.sel = new Set(); }
    const ws = words(), one = ws.length === 1 ? ws[0] : null, st = (ws[0] && ws[0].ws) || {}, same = (k) => ws.every((w) => ((w.ws || {})[k] ?? null) === (st[k] ?? null));
    if (!ws.length) {
      box.innerHTML = `<div class="gkw-hint"><span>Tap a word to highlight it. <b>Double-tap</b> to style it or add an effect. <b>Ctrl</b>-click (or Pick several) for more than one.</span><button data-multi class="${W.multi ? "on" : ""}">Pick several</button></div><button data-even class="gkw-link">Spread the words evenly</button>`;
    } else {
      const tabs = [["look", "Look"], ["fx", "Effect"]].concat(one ? [["time", "Timing"]] : []);
      if (W.tab === "time" && !one) W.tab = "look";
      box.innerHTML = `<div class="gkw-head"><b>${ws.length > 1 ? ws.length + " words" : "\u201C" + one.text.replace(/</g, "&lt;") + "\u201D"}</b><button data-multi class="${W.multi ? "on" : ""}">Pick several</button><button data-clear title="Done">Done</button></div>
        <div class="gkw-tabs">${tabs.map(([k, l]) => `<button data-tab="${k}" class="${W.tab === k ? "on" : ""}">${l}</button>`).join("")}</div>
        ${W.tab === "look" ? `
        <div class="gkw-sec"><span>Size</span><input type="range" data-s min="50" max="260" step="5" value="${Math.round((st.scale || 1) * 100)}"><b class="mono" data-sv>${Math.round((st.scale || 1) * 100)}%</b></div>
        <div class="gkw-sec wrap"><span>Colour</span>${COLS.map((c) => `<button class="sw${same("color") && st.color === c && !st.g1 ? " on" : ""}" data-c="${c}" style="background:${c}"></button>`).join("")}<label class="sw pick" title="Any colour"><input type="color" data-cc value="${st.color || "#ffffff"}"></label></div>
        <div class="gkw-sec wrap"><span>Gradient</span>${GRADS.map((g2, i) => `<button class="sw${st.g1 === g2[0] && st.g2 === g2[1] ? " on" : ""}" data-g="${i}" style="background:linear-gradient(180deg,${g2[0]},${g2[1]})"></button>`).join("")}<button data-g="-1" class="txt">Off</button></div>
        <div class="gkw-sec"><span>Font</span><select data-f>${FONTS.map((f) => `<option value="${f}"${(st.font || "") === f ? " selected" : ""}>${f || "Same as caption"}</option>`).join("")}</select><button data-i class="${st.italic ? "on" : ""}" title="Italic"><i>I</i></button></div>
        <div class="gkw-sec"><span>Highlight</span><button data-acc class="${ws.every((w) => w.accent) ? "on" : ""}">${ws.every((w) => w.accent) ? "On" : "Off"}</button><button data-reset class="txt">Reset</button></div>`
        : W.tab === "fx" ? `
        <div class="gkw-sec"><span>Blend</span><button data-b="" class="${!st.blend ? "on" : ""}">Normal</button><button data-b="difference" class="${st.blend ? "on" : ""}">Difference</button></div>
        <div class="gkw-sec wrap"><span>Animation</span>${FX.map(([v, l]) => `<button data-fx="${v}" class="${(st.fx || "") === v ? "on" : ""}">${l}</button>`).join("")}</div>`
        : `
        <div class="gkw-sec"><span>Starts</span><button data-t="-100">−0.1</button><button data-t="-20">−</button><b class="mono">${t2(one.start)}</b><button data-t="20">+</button><button data-t="100">+0.1</button></div>
        <div class="gkw-sec"><span></span><button data-t="ph" class="wide">Start at the playhead</button></div>`}
        <button data-even class="gkw-link">Spread the words evenly</button>`;
    }
    const q = (sel) => box.querySelector(sel), qa = (sel) => box.querySelectorAll(sel);
    const set = (f, soft) => { if (!ws.length) return; soft || S(); for (const w of ws) { w.ws = { ...(w.ws || {}) }; f(w.ws, w); for (const k of Object.keys(w.ws)) if (w.ws[k] == null || w.ws[k] === "" || (k === "scale" && w.ws[k] === 1)) delete w.ws[k]; if (!Object.keys(w.ws).length) delete w.ws; } commit(soft); if (!soft) { render(box); markChips(); } };
    qa("[data-multi]").forEach((x) => x.onclick = () => { W.multi = !W.multi; render(box); });
    q("[data-clear]") && (q("[data-clear]").onclick = () => { W.sel = new Set(); W.multi = false; markChips(); render(box); });
    qa("[data-tab]").forEach((x) => x.onclick = () => { W.tab = x.dataset.tab; render(box); });
    const r = q("[data-s]"); r && (r.oninput = () => { q("[data-sv]").textContent = r.value + "%"; set((o) => { o.scale = +r.value / 100; }, true); }, r.onpointerdown = () => S(), r.onchange = () => { L(); markChips(); });
    qa("[data-c]").forEach((x) => x.onclick = () => set((o) => { o.color = x.dataset.c; delete o.g1; delete o.g2; }));
    q("[data-cc]") && (q("[data-cc]").onchange = (e) => set((o) => { o.color = e.target.value; delete o.g1; delete o.g2; }));
    qa("[data-g]").forEach((x) => x.onclick = () => set((o) => { const g2 = GRADS[+x.dataset.g]; if (g2) { o.g1 = g2[0]; o.g2 = g2[1]; delete o.color; } else { delete o.g1; delete o.g2; } }));
    q("[data-f]") && (q("[data-f]").onchange = (e) => { const f = e.target.value; (f ? wt(f, !!st.italic) : Promise.resolve()).then(() => set((o) => { o.font = f || null; })); });
    q("[data-i]") && (q("[data-i]").onclick = () => { const f = st.font || n.style.font; wt(f, !st.italic).then(() => set((o) => { o.italic = st.italic ? null : true; })); });
    q("[data-acc]") && (q("[data-acc]").onclick = () => { const want = !ws.every((w) => w.accent); W.pass = true; try { for (const k of W.sel) { const w = a.words[k]; if (!!w.accent !== want) { const c = ins.querySelector(`.wchip[data-k="${k}"]`); c && c.click(); } } } finally { W.pass = false; } setTimeout(() => { const box2 = ins.querySelector(".gkw"); box2 && render(box2); markChips(); }, 30); });
    q("[data-reset]") && (q("[data-reset]").onclick = () => { S(); for (const w of ws) delete w.ws; commit(); render(box); markChips(); });
    qa("[data-b]").forEach((x) => x.onclick = () => set((o) => { o.blend = x.dataset.b || null; }));
    qa("[data-fx]").forEach((x) => x.onclick = () => set((o) => { o.fx = x.dataset.fx || null; }));
    qa("[data-t]").forEach((x) => x.onclick = () => {
      if (!one) return; S(); const k = a.words.indexOf(one), prev = a.words[k - 1], old = one.start;
      let ns = x.dataset.t === "ph" ? Math.round(Go(le())) : one.start + +x.dataset.t;
      ns = Math.max(prev ? prev.start + 40 : Math.max(0, a.start - 3000), Math.min(one.end - 40, ns));
      one.start = ns; if (prev && (prev.end > ns || Math.abs(prev.end - old) < 5)) prev.end = ns;
      if (a.words.slice(0, k).every((z) => z.cut)) a.start = ns;
      one.manual = true; commit(); render(box);
    });
    q("[data-even]") && (q("[data-even]").onclick = () => { S(); const list = a.words.filter((z) => !z.cut), d = (a.end - a.start) / Math.max(1, list.length); list.forEach((z, i) => { z.start = Math.round(a.start + d * i); z.end = Math.round(a.start + d * (i + 1)); }); commit(); P("Words spread evenly across this caption."); });
  }
  // tidy: fold the caption timing and the sound into small sections
  const fold = (els, title, key) => {
    if (!els.length || els[0].closest("details.cfold")) return;
    const d = document.createElement("details"); d.className = "cfold"; d.dataset.key = key;
    try { d.open = localStorage.getItem("gk:fold:" + key) === "1"; } catch {}
    d.innerHTML = `<summary>${title}</summary>`; els[0].before(d); els.forEach((el) => d.appendChild(el));
    d.addEventListener("toggle", () => { try { localStorage.setItem("gk:fold:" + key, d.open ? "1" : "0"); } catch {} });
  };
  ins && new MutationObserver(() => {
    if (!b("#iText")) return;
    if (!ins.querySelector(".gkw")) { const chips = ins.querySelector(".wchips"); if (!chips) return; const box = document.createElement("div"); box.className = "gkw"; chips.after(box); render(box); }
    markChips();
    fold([...ins.querySelectorAll(":scope > .tline")], "Caption timing", "ctime");
    fold([...ins.querySelectorAll(":scope > .sfx-wrap")], "Sound", "csfx");
  }).observe(ins, { childList: true, subtree: true });
}

// ================= stacking, one-word blend and word effects =================
function gkLayerFront(L) { const q = n.broll.filter((z) => Le(z) === L && z.kind !== "zoom"); return q.length > 0 && q.every((z) => z.front); }
function gkCapDraw(ctx, W, H, t, cap, r) {
  const dc = b("#capDiffCv");
  if (!dc || J.style.mixBlendMode === "difference" || !cap.words.some((w) => w.ws && w.ws.blend)) return ja(ctx, W, H, t, cap, r);
  if (dc.width !== W || dc.height !== H) { dc.width = W; dc.height = H; }
  const box = ja(ctx, W, H, t, cap, { ...r, __only: "plain" });
  ja(dc.getContext("2d"), W, H, t, cap, { ...r, __only: "diff" }); dc._used = true;
  return box;
}
const gkSm = (x) => x * x * (3 - 2 * x);
function gkKeys(t, ks) { if (t <= ks[0][0]) return ks[0][1]; for (let i = 1; i < ks.length; i++) if (t <= ks[i][0]) { const [t0, v0] = ks[i - 1], [t1, v1] = ks[i], u = gkSm((t - t0) / (t1 - t0)); return v0 + (v1 - v0) * u; } return ks[ks.length - 1][1]; }
/** Word effects. t = ms since the word appears. Returns alpha, scale, glow, and offsets. */
function gkFx(fx, t, size) {
  if (t < 0) t = 0;
  switch (fx) {
    case "flicker": { // a soft neon switch-on, then steady
      const a = gkKeys(t, [[0, 0], [55, 1], [95, 0.15], [150, 1], [200, 0.35], [260, 1], [380, 0.8], [470, 1]]);
      return { a, s: 1 };
    }
    case "flickerLoop": { // steady glow with a soft double blink every few seconds
      const c = t % 2600, d = c < 260 ? 1 - gkKeys(c, [[0, 0], [60, 0.75], [120, 0.1], [190, 0.6], [260, 0]]) : 1;
      return { a: 0.3 + 0.7 * d, s: 1 };
    }
    case "pulse": return { a: 1, s: 1 + 0.07 * (0.5 - 0.5 * Math.cos((t / 900) * Math.PI * 2)), g: 0 };
    case "glow": return { a: 1, s: 1, g: 0.55 + 0.35 * Math.sin((t / 1100) * Math.PI * 2) };
    case "shake": { const k = Math.max(0, 1 - t / 480); return { a: 1, s: 1, dx: size * 0.05 * Math.sin(t * 0.11) * k, dy: size * 0.02 * Math.cos(t * 0.17) * k }; }
    case "pop": { const k = Math.min(1, t / 320), back = 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2); return { a: Math.min(1, t / 90), s: 0.55 + 0.45 * back }; }
    case "rise": { const k = gkSm(Math.min(1, t / 380)); return { a: k, s: 1, dy: (1 - k) * size * 0.45 }; }
    default: return { a: 1, s: 1 };
  }
}
