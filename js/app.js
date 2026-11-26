const $ = (s) => document.querySelector(s);
const TL = {
  normal: "Jurnal Normal",
  prop: "Prop Firm · Tanpa Konsistensi",
  propc: "Prop Firm · Konsistensi",
};
let S = { a: [], t: [], cur: null },
  KEY = "jt";
const save = () => {
  S.at = Date.now();
  localStorage.setItem(KEY, JSON.stringify(S));
  if (Cloud.user && !Cloud.noPush) Cloud.push(S);
};
const ERR = {
  "auth/invalid-credential": "Email atau kata sandi salah.",
  "auth/invalid-email": "Format email tidak valid.",
  "auth/email-already-in-use": "Email sudah terdaftar. Silakan masuk.",
  "auth/weak-password": "Kata sandi minimal 6 karakter.",
  "auth/too-many-requests": "Terlalu banyak percobaan. Coba lagi nanti.",
  "auth/network-request-failed": "Tidak ada koneksi internet.",
  "auth/missing-password": "Isi kata sandi.",
};
const app = () => document.querySelector(".app");
function showLogin() {
  app().classList.add("solo");
  $("#main").innerHTML =
    `<div class="card login"><h2 style="font:600 24px Georgia,serif">Jurnal Trade</h2>
  <p class="lb">Masuk agar jurnal tersimpan di cloud dan bisa dibuka dari HP mana pun.</p>
  <form onsubmit="doAuth(0);return false"><label>Email<input id="em" type="email" autocomplete="email" required></label>
  <label>Kata sandi<input id="pw" type="password" autocomplete="current-password"></label>
  <p id="er" class="dn" role="alert"></p>
  <div class="row"><button class="pri">Masuk</button><button type="button" onclick="doAuth(1)">Daftar akun baru</button></div>
  <button type="button" class="gh" onclick="doReset()">Lupa kata sandi?</button></form></div>`;
}
async function doAuth(reg) {
  const e = $("#em").value.trim(),
    p = $("#pw").value;
  $("#er").textContent = "";
  try {
    await (reg ? Cloud.register(e, p) : Cloud.login(e, p));
  } catch (x) {
    $("#er").textContent = ERR[x.code] || "Gagal masuk (" + x.code + ").";
  }
}
async function doReset() {
  const e = $("#em").value.trim();
  if (!e) {
    $("#er").textContent = "Isi email dulu, lalu tekan Lupa kata sandi.";
    return;
  }
  try {
    await Cloud.reset(e);
    $("#er").className = "up";
    $("#er").textContent = "Tautan reset dikirim ke email Anda.";
  } catch (x) {
    $("#er").textContent = ERR[x.code] || "Gagal mengirim email reset.";
  }
}
const rd = (k) => JSON.parse(localStorage.getItem(k) || "null");
async function boot(u) {
  app().classList.remove("solo");
  if (!u) {
    S = { a: [], t: [], cur: null };
    showLogin();
    return;
  }
  KEY = "jt_" + u.uid;
  Cloud.noPush = false;
  localStorage.setItem("jt_last", u.uid);
  const loc = rd(KEY);
  try {
    const c = await Cloud.pull();
    S = c && (!loc || (c.at || 0) >= (loc.at || 0)) ? c : loc || rd("jt") || S;
    save();
  } catch (x) {
    S = loc || S;
    Cloud.noPush = true;
  }
  if (!S.cur && S.a[0]) S.cur = S.a[0].id;
  render();
}
function offlineStart() {
  const l = localStorage.getItem("jt_last");
  KEY = l ? "jt_" + l : "jt";
  S = rd(KEY) || rd("jt") || S;
  if (!S.cur && S.a[0]) S.cur = S.a[0].id;
  render();
}
const uid = () =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const today = () => new Date().toISOString().slice(0, 10);
const m = (n) =>
  (n < 0 ? "-" : "") +
  "$" +
  Math.abs(n).toLocaleString("en-US", { maximumFractionDigits: 2 });
const cl = (n) => (n > 0 ? "up" : n < 0 ? "dn" : "");
const esc = (s) =>
  String(s || "").replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
  );

function stats(a) {
  const T = S.t
    .filter((t) => t.a === a.id)
    .sort((x, y) => x.d.localeCompare(y.d));
  const w = T.filter((t) => t.p > 0),
    l = T.filter((t) => t.p < 0);
  const gw = w.reduce((s, t) => s + t.p, 0),
    gl = -l.reduce((s, t) => s + t.p, 0),
    tot = gw - gl;
  const days = {};
  T.forEach((t) => (days[t.d] = (days[t.d] || 0) + t.p));
  let e = a.bal;
  const eq = [e];
  T.forEach((t) => eq.push((e += t.p)));
  return {
    T,
    tot,
    n: T.length,
    wr: T.length ? (w.length / T.length) * 100 : 0,
    pf: gl ? gw / gl : gw ? 99 : 0,
    aw: w.length ? gw / w.length : 0,
    al: l.length ? gl / l.length : 0,
    days,
    best: Math.max(0, ...Object.values(days)),
    eq,
    now: e,
  };
}
function bar(p, c = "") {
  return `<div class="bar"><i class="${c}" style="width:${Math.min(100, Math.max(0, p))}%"></i></div>`;
}
function rl(a, b) {
  return `<div class="rl"><span>${a}</span><span>${b}</span></div>`;
}

function chart(eq) {
  if (eq.length < 2)
    return '<div class="empty">Grafik muncul setelah ada trade pertama.</div>';
  const W = 600,
    H = 170,
    mn = Math.min(...eq),
    mx = Math.max(...eq),
    r = mx - mn || 1;
  const pts = eq.map((v, i) => [
    (i / (eq.length - 1)) * W,
    H - 12 - ((v - mn) / r) * (H - 30),
  ]);
  const ln = pts.map((p) => p.join(",")).join(" ");
  const up = eq.at(-1) >= eq[0],
    c = up ? "#8fc09f" : "#cf9393";
  return `<svg class="ch" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><polygon points="0,${H} ${ln} ${W},${H}" fill="${c}" opacity=".08"/><polyline points="${ln}" fill="none" stroke="${c}" stroke-width="2.5" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>`;
}

function propBlock(a, s) {
  const tg = (a.bal * a.tg) / 100,
    pr = (Math.max(0, s.tot) / tg) * 100;
  const dl = (a.bal * a.dd) / 100,
    du = Math.max(0, a.bal - s.now);
  const dyl = (a.bal * a.dl) / 100,
    dyu = Math.max(0, -(s.days[today()] || 0));
  let h = `<div class="card rule"><div>${rl("Progres target (" + m(tg) + ")", `<span class="${cl(s.tot)}">${m(s.tot)} · ${pr.toFixed(0)}%</span>`)}${bar(pr)}</div>
  <div>${rl("Batas drawdown total (" + m(dl) + ")", m(du) + " terpakai")}${bar((du / dl) * 100, du / dl > 0.7 ? "dn" : "wa")}</div>
  <div>${rl("Batas loss harian (" + m(dyl) + ")", m(dyu) + " hari ini")}${bar((dyu / dyl) * 100, dyu / dyl > 0.7 ? "dn" : "wa")}</div></div>`;
  if (a.type === "propc") {
    const ratio = s.tot > 0 ? (s.best / s.tot) * 100 : 0,
      ok = s.tot > 0 && ratio <= a.cs;
    const need = s.best / (a.cs / 100);
    h += `<div class="card rule"><div>${rl("Konsistensi: hari terbaik vs total profit", `<span class="badge ${ok ? "up" : "wa"}">${s.tot > 0 ? (ok ? "Memenuhi syarat" : "Belum memenuhi") : "Belum ada profit"}</span>`)}
    ${bar((ratio / a.cs) * 100, ok ? "" : "wa")}</div>
    <p class="lb">Hari terbaik ${m(s.best)} = ${ratio.toFixed(1)}% dari total profit (batas ${a.cs}%).${!ok && s.best > 0 ? ` Total profit perlu mencapai ${m(need)} agar memenuhi syarat payout, kurang ${m(need - Math.max(0, s.tot))}.` : ""}</p></div>`;
  }
  return h;
}

function render() {
  $("#side").innerHTML =
    "<h1>Jurnal Trade</h1>" +
    S.a
      .map(
        (a) =>
          `<div class="acc ${a.id === S.cur ? "on" : ""}" onclick="pick('${a.id}')"><b>${esc(a.name)}</b><small>${TL[a.type]}</small></div>`,
      )
      .join("") +
    '<button class="gh" onclick="newAcc()">+ Akun baru</button>' +
    (Cloud.user
      ? `<button class="gh" style="margin-top:auto;font-size:12px" onclick="Cloud.logout()">Keluar · ${esc(Cloud.user.email)}</button>`
      : '<small class="lb" style="margin-top:auto">Mode lokal: data hanya di perangkat ini</small>');
  const a = S.a.find((x) => x.id === S.cur);
  if (!a) {
    $("#main").innerHTML =
      '<div class="card empty" style="margin-top:60px"><p class="v" style="margin-bottom:8px">Mulai dari satu akun</p><p style="margin-bottom:16px">Pilih jenis jurnal: normal, prop firm dengan konsistensi, atau tanpa konsistensi.</p><button class="pri" onclick="newAcc()">Buat akun pertama</button></div>';
    return;
  }
  const s = stats(a);
  $("#main").innerHTML =
    `<div class="top"><div><h2>${esc(a.name)}</h2><p>${TL[a.type]} · Modal ${m(a.bal)}</p></div><button class="gh" onclick="delAcc()">Hapus akun</button></div>
  <div class="grid">
   <div class="card"><div class="lb">Equity</div><div class="v ${cl(s.now - a.bal)}">${m(s.now)}</div></div>
   <div class="card"><div class="lb">Total P/L</div><div class="v ${cl(s.tot)}">${m(s.tot)}</div></div>
   <div class="card"><div class="lb">Win rate</div><div class="v">${s.wr.toFixed(0)}%</div></div>
   <div class="card"><div class="lb">Profit factor</div><div class="v">${s.pf >= 99 ? "∞" : s.pf.toFixed(2)}</div></div>
   <div class="card"><div class="lb">Rata-rata win / loss</div><div class="v" style="font-size:17px"><span class="up">${m(s.aw)}</span> / <span class="dn">${m(s.al)}</span></div></div>
  </div>
  ${a.type !== "normal" ? propBlock(a, s) : ""}
  <div class="card"><div class="lb" style="margin-bottom:6px">Kurva equity</div>${chart(s.eq)}</div>
  <div class="card"><form class="frm" onsubmit="addTrade(event)">
   <label>Tanggal<input type="date" name="d" value="${today()}" required></label>
   <label>Pair<input name="pr" placeholder="XAUUSD" required></label>
   <label>Arah<select name="sd"><option>Buy</option><option>Sell</option></select></label>
   <label>Hasil ($)<input name="p" type="number" step="any" placeholder="-50 atau 120" required></label>
   <label>Catatan<input name="n" placeholder="opsional"></label>
   <button class="pri">Simpan trade</button></form></div>
  <div class="card sc"><table><thead><tr><th>Tanggal</th><th>Pair</th><th>Arah</th><th>Hasil</th><th>Catatan</th><th></th></tr></thead><tbody>
  ${
    s.T.slice()
      .reverse()
      .map(
        (t) =>
          `<tr><td>${t.d}</td><td>${esc(t.pr)}</td><td>${t.sd}</td><td class="${cl(t.p)}">${m(t.p)}</td><td>${esc(t.n)}</td><td><button class="gh" onclick="delT('${t.id}')" aria-label="Hapus">✕</button></td></tr>`,
      )
      .join("") ||
    '<tr><td colspan="6" class="empty">Belum ada trade. Isi form di atas untuk mencatat yang pertama.</td></tr>'
  }
  </tbody></table></div>`;
}
function pick(id) {
  S.cur = id;
  save();
  render();
}
function addTrade(e) {
  e.preventDefault();
  const f = new FormData(e.target);
  S.t.push({
    id: uid(),
    a: S.cur,
    d: f.get("d"),
    pr: f.get("pr").toUpperCase(),
    sd: f.get("sd"),
    p: +f.get("p"),
    n: f.get("n"),
  });
  save();
  render();
}
function delT(id) {
  S.t = S.t.filter((t) => t.id !== id);
  save();
  render();
}
function delAcc() {
  if (!confirm("Hapus akun ini beserta semua trade-nya?")) return;
  S.t = S.t.filter((t) => t.a !== S.cur);
  S.a = S.a.filter((a) => a.id !== S.cur);
  S.cur = S.a[0]?.id || null;
  save();
  render();
}
function newAcc() {
  const d = $("#dlg");
  d.innerHTML = `<form onsubmit="mkAcc(event)"><h2 style="font:600 20px Georgia,serif">Akun baru</h2>
  <label>Nama akun<input name="name" required placeholder="mis. FTMO 100K"></label>
  <label>Jenis jurnal<select name="type" onchange="tgl(this.value)"><option value="normal">Jurnal Normal</option><option value="propc">Prop Firm · Konsistensi</option><option value="prop">Prop Firm · Tanpa Konsistensi</option></select></label>
  <label>Modal awal ($)<input name="bal" type="number" min="1" step="any" required value="10000"></label>
  <div id="pf" hidden style="display:none;gap:12px;grid-template-columns:1fr 1fr">
   <label>Target profit (%)<input name="tg" type="number" step="any" value="10"></label>
   <label>Drawdown maks (%)<input name="dd" type="number" step="any" value="10"></label>
   <label>Loss harian maks (%)<input name="dl" type="number" step="any" value="5"></label>
   <label id="cw" style="display:none">Batas konsistensi (%)<input name="cs" type="number" step="any" value="30"></label></div>
  <div class="row"><button type="button" class="gh" onclick="$('#dlg').close()">Batal</button><button class="pri">Buat akun</button></div></form>`;
  d.showModal();
}
function tgl(v) {
  $("#pf").style.display = v === "normal" ? "none" : "grid";
  $("#cw").style.display = v === "propc" ? "flex" : "none";
}
function mkAcc(e) {
  e.preventDefault();
  const f = Object.fromEntries(new FormData(e.target));
  const a = {
    id: uid(),
    name: f.name,
    type: f.type,
    bal: +f.bal,
    tg: +f.tg || 10,
    dd: +f.dd || 10,
    dl: +f.dl || 5,
    cs: +f.cs || 30,
  };
  S.a.push(a);
  S.cur = a.id;
  save();
  $("#dlg").close();
  render();
}
Cloud.init((u, err) => (err ? offlineStart() : boot(u)));
if ("serviceWorker" in navigator)
  addEventListener("load", () =>
    navigator.serviceWorker.register("sw.js").catch(() => {}),
  );
