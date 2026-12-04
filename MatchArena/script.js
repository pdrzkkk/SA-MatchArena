/* =====================================================
   ONDE ESTÁ CADA ANIMAÇÃO (use Ctrl+F e procure "ANIMAÇÃO"):
   1. Cards da tela inicial entrando voando -> função renderHero
   2. Linhas da quadra se desenhando        -> função renderHero
   3. Bola pulando e flutuando              -> funções renderHero e ball
   4. Cards mexendo com o mouse             -> depois da função renderAll
   5. Lista de quadras aparecendo           -> função renderCourts
   O movimento de verdade está no style.css.
   Aqui no JS só criamos os elementos que se mexem.
   ===================================================== */
// HORÁRIOS: manhã, tarde e noite
const M = [8, 9, 10, 11],
  T = [14, 15, 16, 17],
  N = [19, 20, 21, 22],
  E = [];
// QUADRAS: lista das quadras que já vêm prontas
const DEF = [
  {
    id: "futsal",
    nome: "Futsal",
    cor: "#f2f2f2",
    tipo: "futsal",
    ord: 0,
    s: [N, M, M, M, M, M, N],
  },
  {
    id: "basquete",
    nome: "Basquete",
    cor: "#ff8a3d",
    tipo: "basq",
    ord: 1,
    s: [E, M, M, M, M, M, E],
  },
  {
    id: "volei",
    nome: "Vôlei",
    cor: "#ffd23f",
    tipo: "volei",
    ord: 2,
    s: [T, T, T, T, T, T, T],
  },
  {
    id: "areia",
    nome: "Vôlei de areia",
    cor: "#f4b860",
    tipo: "volei",
    ord: 3,
    s: [T, T, T, T, T, T, T],
  },
  {
    id: "futvolei",
    nome: "Futevôlei",
    cor: "#7bdcb5",
    tipo: "volei",
    ord: 4,
    s: [M, E, E, E, E, E, M],
  },
];
// Cor de cada tipo de quadra
const COR = { futsal: "#f2f2f2", volei: "#ffd23f", basq: "#ff8a3d" };
// FERRAMENTAS: funções pequenas usadas no resto do código
const clone = (o) => JSON.parse(JSON.stringify(o));
const $ = (id) => document.getElementById(id);
// Associa um evento só se o elemento existir na página atual
const bind = (id, ev, fn) => {
  if ($(id)) $(id)[ev] = fn;
};
const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (m) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        m
      ],
  );
const LS = (k, v) => {
  try {
    if (v === undefined) return JSON.parse(localStorage.getItem(k) || "null");
    localStorage.setItem(k, JSON.stringify(v));
  } catch (e) {
    return null;
  }
};
// VARIÁVEIS: guardam as quadras, as reservas e se está logado
let C = clone(DEF),
  res = [],
  DB = null,
  ADMIN = false,
  ME = "local",
  sel = null,
  known = [],
  heroSig = "",
  OPEN = !!$("admin"),
  AUTH = false,
  CRED = null,
  fails = 0;
// TEXTO: transforma os dias em "seg–sex"
function dias(a) {
  const n = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"],
    j = a.join();
  if (a.length === 7) return "todos os dias";
  if (j === "1,2,3,4,5") return "seg–sex";
  if (j === "0,6") return "sáb e dom";
  return a.map((i) => n[i]).join(", ");
}
// TEXTO: monta "Manhã · seg–sex"
function resumo(c) {
  const out = [];
  [
    ["Manhã", (h) => h < 12],
    ["Tarde", (h) => h >= 12 && h < 18],
    ["Noite", (h) => h >= 18],
  ].forEach(([nm, f]) => {
    const ds = [];
    for (let d = 0; d < 7; d++) if ((c.s[d] || []).some(f)) ds.push(d);
    if (ds.length) out.push(nm + " · " + dias(ds));
  });
  return out.length ? out : ["Sem horários"];
}
const cn = (id) =>
  (C.find((x) => x.id === id) || { nome: "Quadra removida" }).nome;

/* ---------- Bolas 3D (desenhadas pixel a pixel) ---------- */
// BOLAS: guarda as bolas já desenhadas
var _bc = {};
// ANIMAÇÃO: bola flutuando (o movimento está no style.css)
function ball(c) {
  if (!_bc[c.id]) _bc[c.id] = drawBall(c);
  return `<img class="ball" alt="${c.nome}" src="${_bc[c.id]}">`;
}
// BOLAS: ajuda a fazer a textura
function hsh(x, y) {
  const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return h - Math.floor(h);
}
// BOLAS: textura da bola de basquete
function pebble(u, v) {
  const cs = 0.085,
    gx = u / cs,
    gy = v / cs,
    ix = Math.floor(gx),
    iy = Math.floor(gy);
  let b = 9;
  for (let j = -1; j <= 1; j++)
    for (let i = -1; i <= 1; i++) {
      const cx = ix + i + 0.2 + 0.6 * hsh(ix + i, iy + j),
        cy = iy + j + 0.2 + 0.6 * hsh(iy + j + 7, ix + i + 3),
        d = Math.hypot(gx - cx, gy - cy);
      if (d < b) b = d;
    }
  let h = Math.max(0, 1 - b / 0.6);
  return h * h * (3 - 2 * h);
}
// BOLAS: desenha a bola pixel por pixel
function drawBall(c) {
  const S = 380,
    cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const g = cv.getContext("2d"),
    im = g.createImageData(S, S),
    D = im.data,
    T = c.tipo,
    F = (1 + Math.sqrt(5)) / 2;
  const nz = (v) => {
      const m = Math.hypot(v[0], v[1], v[2]);
      return [v[0] / m, v[1] / m, v[2] / m];
    },
    dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const ss = (a, b, x) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  const L = nz([-0.5, -0.62, 0.6]),
    Hh = nz([L[0], L[1], L[2] + 1]);
  const PAL = {
    volei: [
      [245, 190, 20],
      [22, 86, 200],
    ],
    areia: [
      [255, 140, 30],
      [245, 240, 228],
    ],
    futvolei: [
      [246, 246, 246],
      [20, 168, 138],
    ],
  }[c.id] || [
    [245, 190, 20],
    [22, 86, 200],
  ];
  let ico = [],
    dod = [];
  if (T === "futsal") {
    const rot = (v) => {
      const a = 0.55,
        b = -0.35,
        x1 = v[0] * Math.cos(a) + v[2] * Math.sin(a),
        z1 = -v[0] * Math.sin(a) + v[2] * Math.cos(a);
      return [
        x1,
        v[1] * Math.cos(b) - z1 * Math.sin(b),
        v[1] * Math.sin(b) + z1 * Math.cos(b),
      ];
    };
    for (const s of [1, -1])
      for (const t of [1, -1]) {
        ico.push([0, s, t * F], [s, t * F, 0], [t * F, 0, s]);
        dod.push([0, s * F, t / F], [s / F, 0, t * F], [s * F, t / F, 0]);
        for (const u of [1, -1]) dod.push([s, t, u]);
      }
    ico = ico.map((v) => rot(nz(v)));
    dod = dod.map((v) => rot(nz(v)));
  }
  for (let py = 0; py < S; py++)
    for (let px = 0; px < S; px++) {
      const x = ((px + 0.5) / S) * 2 - 1,
        y = ((py + 0.5) / S) * 2 - 1,
        r2 = x * x + y * y,
        rr = Math.sqrt(r2),
        a = Math.min(1, Math.max(0, 0.5 + ((1 - rr) * S) / 2));
      if (a <= 0) continue;
      const z = Math.sqrt(Math.max(0, 1 - r2)),
        p = [x, y, z];
      let n = [x, y, z],
        al = [200, 200, 200],
        sh = 40,
        ks = 0.3,
        seam = 0,
        ao = 1;
      // Bola de basquete
      if (T === "basq") {
        const k = rr < 1e-4 ? 1.57 : Math.asin(Math.min(1, rr)) / rr,
          hf = (X, Y) => pebble(X * k, Y * k),
          h0 = hf(x, y),
          sx = (hf(x + 0.004, y) - h0) / 0.004,
          sy = (hf(x, y + 0.004) - h0) / 0.004;
        n = nz([x - sx * 0.03, y - sy * 0.03, z]);
        const s = Math.min(
          Math.abs(y),
          Math.abs(x),
          Math.abs(0.913 * x - 0.409 * z + 0.845),
          Math.abs(-0.913 * x - 0.409 * z + 0.845),
        );
        seam = ss(0.03, 0.012, s);
        const f = 0.8 + 0.2 * h0;
        al = [212 * f, 80 * f, 22 * f];
        al = al.map(
          (v, i) => v * (1 - seam * 0.95) + [16, 8, 4][i] * seam * 0.95,
        );
        sh = 24;
        ks = 0.22;
        ao = 1 - 0.25 * seam;
      } else if (T === "futsal") {
        // Bola de futsal
        let dp = -2,
          d1 = -2,
          d2 = -2;
        for (const P of ico) {
          const d = dot(p, P);
          if (d > dp) dp = d;
        }
        for (const P of dod) {
          const d = dot(p, P);
          if (d > d1) {
            d2 = d1;
            d1 = d;
          } else if (d > d2) d2 = d;
        }
        const tp = Math.acos(Math.min(1, dp)) + 0.0907,
          t1 = Math.acos(Math.min(1, d1)),
          t2 = Math.acos(Math.min(1, d2)),
          pent = tp < t1;
        const s = Math.min(Math.abs(t1 - tp), pent ? 9 : (t2 - t1) * 1.6);
        seam = ss(0.035, 0.014, s);
        al = pent ? [20, 22, 27] : [246, 246, 242];
        al = al.map(
          (v, i) => v * (1 - seam * 0.8) + [70, 72, 78][i] * seam * 0.8,
        );
        sh = 90;
        ks = 0.55;
        ao = 1 - 0.3 * seam;
      } else {
        // Bola de vôlei
        const ph = Math.atan2(y, x),
          th = Math.acos(Math.min(1, z)),
          t = (ph * 6) / (2 * Math.PI) + 1.4 * th,
          i0 = Math.floor(t),
          f = t - i0,
          ff = t * 3 - Math.floor(t * 3);
        const col = PAL[((i0 % 2) + 2) % 2],
          w = 0.02 / (0.22 + Math.sin(th));
        seam = Math.max(
          ss(w * 2.2, w * 0.9, Math.min(f, 1 - f)),
          0.5 * ss(w * 1.2, w * 0.4, Math.min(ff, 1 - ff)),
        );
        const puff = 0.9 + 0.1 * (1 - Math.pow(2 * ff - 1, 2));
        al = col.map((v) => v * puff);
        al = al.map(
          (v, i) => v * (1 - seam * 0.8) + [40, 40, 55][i] * seam * 0.8,
        );
        sh = 70;
        ks = 0.5;
        ao = 1 - 0.3 * seam;
      }
      // BOLAS: luz e brilho
      const dif = Math.min(1, Math.max(0, (dot(n, L) + 0.15) / 1.15)),
        bn = Math.max(0, dot(n, [0.55, 0.6, 0.35])) * 0.14,
        sp = Math.pow(Math.max(0, dot(n, Hh)), sh) * ks * (1 - seam * 0.9),
        fr = Math.pow(1 - z, 3) * 0.12,
        bw = [1, 0.8, 0.6],
        i = (py * S + px) * 4;
      for (let ch = 0; ch < 3; ch++)
        D[i + ch] = Math.min(
          255,
          al[ch] * (0.2 + dif * 0.95 + bn * bw[ch]) * ao +
            255 * sp +
            255 * fr * [0.7, 0.8, 1][ch],
        );
      D[i + 3] = a * 255;
    }
  g.putImageData(im, 0, 0);
  return cv.toDataURL("image/png");
}

/* ---------- Tela inicial e lista de quadras ---------- */
// ANIMAÇÃO: monta os 3 cards da tela inicial
function renderHero() {
  if (!$("stage")) return;
  const P = [
      [-130, -22, -14, "0s"],
      [0, 0, -3, ".18s"],
      [130, 24, 12, ".36s"],
    ],
    cs = C.slice(0, 3),
    ix = cs.length === 1 ? [1] : cs.length === 2 ? [0, 2] : [0, 1, 2];
  // ANIMAÇÃO: o card entra voando, as linhas se desenham e a bola pula (o movimento está no style.css)
  $("stage").innerHTML = cs
    .map((c, i) => {
      const p = P[ix[i]],
        r = resumo(c)[0];
      return `<div class="card3" style="--x:${p[0]}%;--ry:${p[1]}deg;--rz:${p[2]}deg;--d:${p[3]};--c:${esc(c.cor)}"><div class="top"><span>0${i + 1}</span><i>● ${esc(r.split(" ·")[0])}</i></div><svg class="mini" viewBox="0 0 120 70"><rect class="mc" pathLength="1" x="2" y="2" width="116" height="66" rx="3"/><path class="mc" pathLength="1" d="M60 2v66"/><circle class="mc" pathLength="1" cx="60" cy="35" r="12"/></svg><div class="pop">${ball(c)}</div><div class="info"><b>${esc(c.nome)}</b><br><small>${esc(r)}</small></div></div>`;
    })
    .join("");
}
var courtsSig = "";
// ANIMAÇÃO: lista de quadras aparecendo uma por uma
function renderCourts() {
  if (!$("courts")) return;
  const html = C.map(
    (c, i) =>
      `<div class="court" style="--i:${i}">${ball(c)}<h3>${esc(c.nome)}</h3>${resumo(c)
        .map((t) => `<span class="tag">${esc(t)}</span>`)
        .join("")}</div>`,
  ).join("");
  // Só redesenha se mudou, para a animação de entrada não reiniciar
  if (html === courtsSig) return;
  courtsSig = html;
  $("courts").innerHTML = html;
}
// RESERVA: lista de quadras para escolher
function renderSel() {
  if (!$("c")) return;
  const v = $("c").value;
  $("c").innerHTML = C.map(
    (c) => `<option value="${esc(c.id)}">${esc(c.nome)}</option>`,
  ).join("");
  if (C.some((c) => c.id === v)) $("c").value = v;
}
// Atualiza todas as telas
function renderAll() {
  const sg = JSON.stringify(C.slice(0, 3));
  if (sg !== heroSig) {
    heroSig = sg;
    renderHero();
  }
  renderCourts();
  renderSel();
  render();
  list();
  renderAdmin();
}

// ANIMAÇÃO: cards da tela inicial mexem junto com o mouse
const hero = $("hero");
hero?.addEventListener("pointermove", (e) => {
  const r = hero.getBoundingClientRect(),
    v = (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3);
  hero.style.setProperty("--px", v);
  $("stage").style.setProperty("--px", v);
});

/* ---------- Reservas ---------- */
const t0 = new Date(),
  today =
    t0.getFullYear() +
    "-" +
    String(t0.getMonth() + 1).padStart(2, "0") +
    "-" +
    String(t0.getDate()).padStart(2, "0");
if ($("d")) {
  $("d").min = today;
  $("d").value = today;
}
// RESERVA: pega os horários do dia
const slotsFor = (c, d) =>
  (c.s[new Date(d + "T12:00:00").getDay()] || []).slice().sort((a, b) => a - b);
const msg = (t) => {
  if ($("msg")) $("msg").textContent = t;
};
// RESERVA: mostra os botões de horário
function render() {
  if (!$("slots")) return;
  const c = C.find((x) => x.id === $("c").value),
    d = $("d").value;
  sel = null;
  if (!c || !d) {
    $("slots").innerHTML = "<span>Selecione quadra e data.</span>";
    return;
  }
  const hs = slotsFor(c, d);
  $("slots").innerHTML = hs.length
    ? hs
        .map((h) => {
          const tk = res.some((r) => r.c === c.id && r.d === d && +r.h === h);
          return `<button class="slot" data-h="${h}" ${tk ? "disabled" : ""}>${String(h).padStart(2, "0")}:00</button>`;
        })
        .join("")
    : "<span>Sem horários para esta quadra neste dia.</span>";
}
// RESERVA: clicar num horário
bind("slots", "onclick", (e) => {
  const b = e.target.closest(".slot");
  if (!b || b.disabled) return;
  document.querySelectorAll(".slot").forEach((s) => s.classList.remove("on"));
  b.classList.add("on");
  sel = +b.dataset.h;
});
// RESERVA: máscara do telefone, formata enquanto a pessoa digita
bind("t", "oninput", (e) => {
  const d = e.target.value.replace(/\D/g, "").slice(0, 11);
  e.target.value = d.length > 10
    ? `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`
    : d.length > 6
      ? `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`
      : d.length > 2
        ? `(${d.slice(0, 2)}) ${d.slice(2)}`
        : d;
});
bind("c", "onchange", render);
bind("d", "onchange", render);
// RESERVA: botão Confirmar reserva
bind("go", "onclick", async () => {
  const n = $("n").value.trim().slice(0, 60);
  // Pega o telefone e conta só os números (precisa de DDD + número)
  const tel = $("t").value.trim(),
    dig = tel.replace(/\D/g, "");
  // Nome completo = pelo menos nome e sobrenome
  if (n.split(/\s+/).length < 2)
    return msg("Informe seu nome completo (nome e sobrenome).");
  if (dig.length < 10)
    return msg("Informe um telefone de contato com DDD.");
  if (sel === null) return msg("Escolha um horário.");
  const c = $("c").value,
    d = $("d").value,
    k = c + "_" + d + "_" + sel,
    r = { c, d, h: sel, n, t: tel, u: ME };
  if (res.some((x) => x.k === k)) return msg("Esse horário já foi reservado.");
  try {
    if (DB) {
      const ref = DB.doc("reservas/" + k);
      if ((await ref.get()).exists)
        return msg("Esse horário acabou de ser reservado.");
      await ref.set(r);
    } else {
      res.push({ k, ...r });
      LS("ma_res", res);
    }
  } catch (e) {
    return msg(
      "Não foi possível reservar agora. Peça acesso de colaborador ao administrador.",
    );
  }
  msg("Reserva confirmada!");
  list();
  render();
  renderAdmin();
});
// RESERVA: mostra Minhas reservas
function list() {
  if (!$("list")) return;
  const mine = res
    .filter((r) => r.u === ME || (!r.u && !DB))
    .sort((a, b) => (a.d + a.h).localeCompare(b.d + b.h));
  $("list").innerHTML = mine.length
    ? mine
        .map(
          (r) =>
            `<li><span>${esc(cn(r.c))} · ${esc(r.d).split("-").reverse().join("/")} · ${String(r.h).padStart(2, "0")}:00 · ${esc(r.n)}${r.t ? " · " + esc(r.t) : ""}</span><button data-k="${esc(r.k)}">cancelar</button></li>`,
        )
        .join("")
    : "<li>Nenhuma reserva neste aparelho.</li>";
}
// RESERVA: cancelar reserva
async function delRes(k) {
  try {
    if (DB) await DB.doc("reservas/" + k).delete();
    else {
      res = res.filter((r) => r.k !== k);
      LS("ma_res", res);
    }
  } catch (e) {
    msg("Não foi possível cancelar.");
  }
  list();
  render();
  renderAdmin();
}
bind("list", "onclick", (e) => {
  const b = e.target.closest("button");
  if (b) delRes(b.dataset.k);
});

/* ---------- Painel do administrador ---------- */
// ADMIN: painel do administrador
const amsg = (t) => {
  if ($("amsg")) $("amsg").textContent = t;
};
// ADMIN: lê os horários digitados
const parseH = (v) =>
  [
    ...new Set(
      v
        .split(/[^0-9]+/)
        .filter(Boolean)
        .map(Number)
        .filter((n) => n < 24),
    ),
  ].sort((a, b) => a - b);
// ADMIN: formulário de login
function authForm() {
  if (!CRED)
    return ADMIN
      ? `<p class="hint">Primeiro acesso: crie o login e a senha do administrador.</p><form id="sf" class="ar"><input id="su" placeholder="Usuário" autocomplete="username" maxlength="30"><input id="sp" type="password" placeholder="Senha (mín. 6 caracteres)" autocomplete="new-password"><input id="sp2" type="password" placeholder="Repita a senha" autocomplete="new-password"><button class="go">Criar login</button></form>`
      : `<p class="hint">O login do administrador ainda não foi criado. Só o dono da página pode criá-lo.</p>`;
  return `<form id="lf" class="ar"><input id="lu" placeholder="Usuário" autocomplete="username" maxlength="30"><input id="lp" type="password" placeholder="Senha" autocomplete="current-password"><button class="go">Entrar</button></form>`;
}
// ADMIN: tela para editar as quadras
function renderAdmin() {
  if (!$("admin")) return;
  $("admin").hidden = !OPEN;
  if (!OPEN) return;
  const a = document.activeElement;
  if (a && a.tagName === "INPUT" && $("admbox").contains(a)) return;
  if (!AUTH) {
    $("admbox").innerHTML = authForm();
    return;
  }
  const DN = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
  const all = res.slice().sort((x, y) => (x.d + x.h).localeCompare(y.d + y.h));
  $("admbox").innerHTML =
    `<div class="ar"><button class="x" id="out">Sair</button></div><p class="hint">Edite o nome e os horários de cada dia (separados por vírgula, ex.: 8,9,10). Deixe vazio para fechar a quadra naquele dia.</p>` +
    C.map(
      (c, i) =>
        `<div class="ac" data-i="${i}"><div class="ar"><input class="an" value="${esc(c.nome)}" maxlength="30"><button class="x" data-del="${i}">Excluir</button></div><div class="ad">${DN.map((n, d) => `<label>${n}<input class="ah" data-d="${d}" value="${(c.s[d] || []).join(",")}"></label>`).join("")}</div></div>`,
    ).join("") +
    `<div class="ar"><input id="nn" placeholder="Nome da nova quadra" maxlength="30"><select id="nt"><option value="futsal">Futsal</option><option value="volei">Vôlei / areia</option><option value="basq">Basquete</option></select><button class="x" id="add">Adicionar quadra</button></div>` +
    `<div class="ar"><button class="go" id="save">Salvar alterações</button><button class="x" id="rst">Restaurar padrão</button></div>` +
    `<h3>Alterar senha</h3><form id="pf" class="ar"><input id="np" type="password" placeholder="Nova senha" autocomplete="new-password"><input id="np2" type="password" placeholder="Repita a nova senha" autocomplete="new-password"><button class="x">Alterar senha</button></form><h3>Todas as reservas (${all.length})</h3><ul>${all.length ? all.map((r) => `<li><span>${esc(cn(r.c))} · ${esc(r.d).split("-").reverse().join("/")} · ${String(r.h).padStart(2, "0")}:00 · ${esc(r.n)}${r.t ? " · " + esc(r.t) : ""}</span><button data-ak="${esc(r.k)}">cancelar</button></li>`).join("") : "<li>Nenhuma reserva.</li>"}</ul>`;
}
// ADMIN: lê o que foi digitado
function readForm() {
  document.querySelectorAll("#admbox .ac").forEach((box) => {
    const c = C[+box.dataset.i];
    if (!c) return;
    c.nome = box.querySelector(".an").value.trim().slice(0, 30) || c.nome;
    box.querySelectorAll(".ah").forEach((inp) => {
      c.s[+inp.dataset.d] = parseH(inp.value);
    });
  });
}
// ADMIN: salva as quadras
async function saveCourts() {
  C.forEach((c, i) => (c.ord = i));
  try {
    if (DB) {
      await Promise.all(
        C.map((c) =>
          DB.doc("courts/" + c.id).set({
            nome: c.nome,
            cor: c.cor,
            tipo: c.tipo,
            ord: c.ord,
            sj: JSON.stringify(c.s),
          }),
        ),
      );
      await Promise.all(
        known
          .filter((id) => !C.some((c) => c.id === id))
          .map((id) => DB.doc("courts/" + id).delete()),
      );
    } else LS("ma_courts", C);
  } catch (e) {
    amsg("Não foi possível salvar. Verifique se você é editor desta página.");
    return false;
  }
  return true;
}
// ADMIN: botões Excluir, Adicionar, Salvar e Restaurar
bind("admbox", "onclick", async (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  if (b.id === "out") {
    AUTH = false;
    renderAdmin();
    return;
  }
  if (b.dataset.ak) return delRes(b.dataset.ak);
  readForm();
  if (b.dataset.del !== undefined) {
    if (C.length < 2) return amsg("Mantenha pelo menos uma quadra.");
    if (b.dataset.arm !== "1") {
      b.dataset.arm = "1";
      b.textContent = "Confirmar?";
      return;
    }
    C.splice(+b.dataset.del, 1);
    if (await saveCourts()) {
      amsg("Quadra excluída.");
      renderAll();
    }
    return;
  }
  if (b.id === "add") {
    const nm = $("nn").value.trim();
    if (!nm) return amsg("Dê um nome para a nova quadra.");
    const t = $("nt").value;
    C.push({
      id: "q" + Date.now().toString(36),
      nome: nm.slice(0, 30),
      cor: COR[t],
      tipo: t,
      ord: C.length,
      s: [[], [], [], [], [], [], []],
    });
    if (await saveCourts()) {
      amsg("Quadra adicionada. Agora defina os horários e salve.");
      renderAll();
    }
    return;
  }
  if (b.id === "save") {
    if (await saveCourts()) {
      amsg("Alterações salvas.");
      renderAll();
    }
    return;
  }
  if (b.id === "rst") {
    if (b.dataset.arm !== "1") {
      b.dataset.arm = "1";
      b.textContent = "Confirmar restauração?";
      return;
    }
    C = clone(DEF);
    if (await saveCourts()) {
      amsg("Quadras restauradas.");
      renderAll();
    }
  }
});

/* ---------- Login do administrador ---------- */
// LOGIN: embaralha a senha para não ficar salva como texto
async function hashPw(pw, salt) {
  const en = new TextEncoder(),
    k = await crypto.subtle.importKey("raw", en.encode(pw), "PBKDF2", false, [
      "deriveBits",
    ]),
    b = await crypto.subtle.deriveBits(
      {
        name: "PBKDF2",
        salt: en.encode(salt),
        iterations: 150000,
        hash: "SHA-256",
      },
      k,
      256,
    );
  return [...new Uint8Array(b)]
    .map((x) => x.toString(16).padStart(2, "0"))
    .join("");
}
// LOGIN: salva usuário e senha
async function putCred(u, pw) {
  const salt = [...crypto.getRandomValues(new Uint8Array(16))]
      .map((x) => x.toString(16).padStart(2, "0"))
      .join(""),
    c = { u, salt, hash: await hashPw(pw, salt) };
  if (DB) await DB.doc("config/admin").set(c);
  else LS("ma_cred", c);
  CRED = c;
}
// LOGIN: botão Entrar, criar login e trocar senha
bind("admbox", "onsubmit", async (e) => {
  e.preventDefault();
  const id = e.target.id;
  try {
    if (id === "lf") {
      await new Promise((r) => setTimeout(r, Math.min(5000, fails * 800)));
      const u = $("lu").value.trim().toLowerCase(),
        h = CRED ? await hashPw($("lp").value, CRED.salt) : "";
      if (CRED && u === CRED.u && h === CRED.hash) {
        AUTH = true;
        fails = 0;
        if (document.activeElement) document.activeElement.blur();
        renderAdmin();
        amsg("");
      } else {
        fails++;
        amsg("Usuário ou senha incorretos.");
      }
    } else if (id === "sf" || id === "pf") {
      const su = id === "sf",
        u = su ? $("su").value.trim().toLowerCase() : CRED.u,
        p = $(su ? "sp" : "np").value,
        p2 = $(su ? "sp2" : "np2").value;
      if (su && u.length < 3)
        return amsg("O usuário precisa de pelo menos 3 caracteres.");
      if (p.length < 6)
        return amsg("A senha precisa de pelo menos 6 caracteres.");
      if (p !== p2) return amsg("As senhas não conferem.");
      await putCred(u, p);
      if (document.activeElement) document.activeElement.blur();
      AUTH = true;
      renderAdmin();
      amsg(su ? "Login criado." : "Senha alterada.");
    }
  } catch (err) {
    amsg("Não foi possível concluir. Verifique se você é editor da página.");
  }
});

// INÍCIO: o que roda quando a página abre
/* ---------- Inicialização ---------- */
renderAll();
(async () => {
  try {
    if (window.claude) {
      const u = await claude.use("user");
      if (u) {
        ADMIN = !!(await u.canEdit());
        try {
          ME = await u.id();
        } catch (e) {}
      }
      DB = await claude.use("db");
    }
  } catch (e) {}
  // Se tem banco de dados: busca os dados de lá
  if (DB) {
    DB.collection("courts").onSnapshot(
      (s) => {
        known = s.docs.map((d) => d.id);
        C = s.empty
          ? clone(DEF)
          : s.docs
              .map((d) => {
                const v = d.data();
                let sc;
                try {
                  sc = JSON.parse(v.sj);
                } catch (e) {
                  sc = [];
                }
                return {
                  id: d.id,
                  nome: String(v.nome),
                  cor: String(v.cor),
                  tipo: String(v.tipo),
                  ord: +v.ord || 0,
                  s: sc,
                };
              })
              .sort((a, b) => a.ord - b.ord);
        renderAll();
      },
      () => {},
    );
    DB.doc("config/admin").onSnapshot(
      (s) => {
        CRED = s.exists ? s.data() : null;
        renderAdmin();
      },
      () => {},
    );
    DB.collection("reservas").onSnapshot(
      (s) => {
        res = s.docs.map((d) => ({ k: d.id, ...d.data() }));
        list();
        render();
        renderAdmin();
      },
      () => {},
    );
  // Se não tem: busca os dados salvos no navegador
  } else {
    ADMIN = true;
    CRED = LS("ma_cred");
    C = LS("ma_courts") || clone(DEF);
    res = (LS("ma_res") || []).map((r) => ({
      ...r,
      k: r.k || r.c + "_" + r.d + "_" + r.h,
    }));
  }
  renderAll();
})();
