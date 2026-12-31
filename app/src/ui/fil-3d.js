/* v5.40: o Fil (mascote) em 3D de verdade, montado peça por peça a partir da prancha oficial dele:
   duas tampas turquesa com 6 janelas, filamento laranja no meio, rosto branco, braços, luvas, pernas e tênis.
   Anda pela sala, para e faz graça. Medidas com o raio da tampa = 1; pés no y = 0; frente = +z.
   ax: cor(hex), livre(x1,z1,x2,z2) -> dá para ir em linha reta?, lugares [{x,z,olha:[x,z],faz}], azCam() -> giro da câmera em graus */
export function criarFil(T, ax) {
  const mats = [], mat = (h, r = 0.55) => { const m = new T.MeshStandardMaterial({ color: ax.cor(h), roughness: r, emissive: ax.cor(h), emissiveIntensity: 0.05 }); mats.push(m); return m; };
  const TQ = mat("#079A8F"), LJ = mat("#FF8A05", 0.6), BR = mat("#F6F4F1", 0.6);
  const raiz = new T.Group(), corpo = new T.Group(), giro = new T.Group(); /* corpo balança; giro = carretel que roda */
  raiz.add(corpo);
  const poe = (p, g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.receiveShadow = true; p.add(o); return o; };
  const no = (p, x, y, z) => { const g = new T.Group(); g.position.set(x, y, z); p.add(g); return g; };
  const esf = (r, a = 20, b = 14) => new T.SphereGeometry(r, a, b);
  const pino = (p, r1, r2, h, m) => poe(p, new T.CylinderGeometry(r1, r2, h, 22), m, 0, -h / 2, 0);

  /* ---- carretel ---- */
  const CY = 1.7; corpo.position.y = CY; corpo.add(giro);
  const f = new T.Shape(Array.from({ length: 72 }, (_, i) => new T.Vector2(Math.cos(i / 36 * Math.PI) * 0.955, Math.sin(i / 36 * Math.PI) * 0.955)));
  for (let i = 0; i < 6; i++) {
    const c = Math.PI / 2 + i * Math.PI / 3, q = new T.Path(), a = 0.385, b = 0.42, r1 = 0.55, r2 = 0.885, k = 0.075; /* janela com cantos arredondados */
    const P = (r, t) => [Math.cos(t) * r, Math.sin(t) * r];
    q.moveTo(...P(r2, c - b + k)); q.absarc(0, 0, r2, c - b + k, c + b - k, false);
    q.quadraticCurveTo(...P(r2, c + b), ...P(r2 - k, c + b)); q.lineTo(...P(r1 + k, c + a));
    q.quadraticCurveTo(...P(r1, c + a), ...P(r1, c + a - k)); q.absarc(0, 0, r1, c + a - k, c - a + k, true);
    q.quadraticCurveTo(...P(r1, c - a), ...P(r1 + k, c - a)); q.lineTo(...P(r2 - k, c - b));
    q.quadraticCurveTo(...P(r2, c - b), ...P(r2, c - b + k)); f.holes.push(q);
  }
  const tampa = new T.ExtrudeGeometry(f, { depth: 0.11, bevelEnabled: true, bevelThickness: 0.045, bevelSize: 0.045, bevelSegments: 3, curveSegments: 8 });
  tampa.translate(0, 0, -0.055); poe(giro, tampa, TQ, 0, 0, 0.36); poe(giro, tampa, TQ, 0, 0, -0.36);
  poe(giro, new T.TorusGeometry(0.47, 0.03, 8, 40), TQ, 0, 0, -0.46);
  { /* filamento enrolado: gomos nas laterais (vistos pelas janelas) e em volta */
    const p = [], n = 5; const arco = (x0, y0, x1, y1, nx, ny) => { for (let i = 0; i <= n; i++) { const t = i / n, s = Math.sin(t * Math.PI) * 0.032; p.push(new T.Vector2(x0 + (x1 - x0) * t + nx * s, y0 + (y1 - y0) * t + ny * s)); } };
    for (let i = 0; i < 5; i++) arco(0.45 + i * 0.08, -0.27, 0.53 + i * 0.08, -0.27, 0, -1);
    for (let i = 0; i < 4; i++) arco(0.85, -0.27 + i * 0.135, 0.85, -0.135 + i * 0.135, 1, 0);
    for (let i = 0; i < 5; i++) arco(0.85 - i * 0.08, 0.27, 0.77 - i * 0.08, 0.27, 0, 1);
    poe(giro, new T.LatheGeometry(p, 48), LJ).rotation.x = Math.PI / 2;
  }
  /* ---- rosto ---- */
  const tl = document.createElement("canvas"); tl.width = tl.height = 512; const x = tl.getContext("2d"), tex = new T.CanvasTexture(tl); tex.encoding = T.sRGBEncoding; tex.anisotropy = 4;
  const rosto = no(corpo, 0, 0, 0.44);
  { const g = new T.LatheGeometry([[0.0, 0.2], [0.15, 0.195], [0.3, 0.175], [0.42, 0.135], [0.475, 0.1], [0.495, 0.06], [0.495, -0.02]].map((a) => new T.Vector2(...a)).reverse(), 48); g.rotateX(Math.PI / 2);
    const ps = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < ps.count; i++) uv.setXY(i, 0.5 + ps.getX(i), 0.5 + ps.getY(i)); g.computeVertexNormals();
    const m = new T.MeshStandardMaterial({ map: tex, roughness: 0.55, emissive: ax.cor("#FFFFFF"), emissiveMap: tex, emissiveIntensity: 0.05 }); mats.push(m); poe(rosto, g, m); }
  const CARAS = { neutro: ["ab", "ab", "sorri", 0], feliz: ["ab", "ab", "ri", 0.03], pisca: ["ab", "arco", "ri", 0.03], fecha: ["dorme", "dorme", "sorri", 0], surpreso: ["ab", "ab", "o", 0.07], preocupado: ["ab", "ab", "triste", -1], dormindo: ["dorme", "dorme", "sorri", 0] };
  let feita = "";
  const cara = (n, ox = 0) => {
    ox = Math.round(ox * 6) / 6; const k = n + ox; if (k === feita) return; feita = k;
    const [oe, od, boca, sob] = CARAS[n] || CARAS.neutro, S = 250, X = (a) => 256 + a * S, Y = (a) => 256 + a * S;
    x.fillStyle = "#F6F4F1"; x.fillRect(0, 0, 512, 512); x.strokeStyle = "#1B1D1E"; x.lineCap = "round"; x.lineJoin = "round";
    [[-0.29, oe, -1], [0.29, od, 1]].forEach(([cx, t, l]) => {
      cx += ox * 0.07;
      if (t === "ab") { x.fillStyle = "#1B1D1E"; x.beginPath(); x.ellipse(X(cx), Y(-0.1), 0.18 * S, 0.27 * S, 0, 0, 7); x.fill(); x.fillStyle = "#fff"; x.beginPath(); x.arc(X(cx + 0.055), Y(-0.21), 0.058 * S, 0, 7); x.fill(); x.fillStyle = "rgba(255,255,255,.22)"; x.beginPath(); x.ellipse(X(cx - 0.03), Y(0.05), 0.08 * S, 0.045 * S, 0, 0, 7); x.fill(); }
      else { x.lineWidth = 0.075 * S; x.beginPath(); if (t === "arco") x.arc(X(cx), Y(0.02), 0.17 * S, Math.PI * 1.12, Math.PI * 1.88); else x.arc(X(cx), Y(-0.16), 0.17 * S, Math.PI * 0.12, Math.PI * 0.88); x.stroke(); }
      x.lineWidth = 0.075 * S; x.beginPath();
      if (sob === -1) { x.moveTo(X(cx - l * 0.13), Y(-0.6)); x.quadraticCurveTo(X(cx + l * 0.03), Y(-0.56), X(cx + l * 0.17), Y(-0.44)); }
      else { x.moveTo(X(cx - 0.15), Y(-0.47 - sob)); x.quadraticCurveTo(X(cx + l * 0.01), Y(-0.66 - sob), X(cx + 0.15), Y(-0.47 - sob)); }
      x.stroke();
    });
    const bx = ox * 0.05; x.lineWidth = 0.065 * S; x.beginPath();
    if (boca === "sorri") { x.moveTo(X(bx - 0.24), Y(0.36)); x.quadraticCurveTo(X(bx), Y(0.6), X(bx + 0.24), Y(0.36)); x.stroke(); }
    else if (boca === "triste") { x.moveTo(X(bx - 0.17), Y(0.52)); x.quadraticCurveTo(X(bx), Y(0.34), X(bx + 0.17), Y(0.52)); x.stroke(); }
    else {
      x.save(); if (boca === "ri") { x.moveTo(X(bx - 0.31), Y(0.27)); x.quadraticCurveTo(X(bx), Y(0.38), X(bx + 0.31), Y(0.27)); x.bezierCurveTo(X(bx + 0.29), Y(0.82), X(bx - 0.29), Y(0.82), X(bx - 0.31), Y(0.27)); } else x.ellipse(X(bx), Y(0.5), 0.13 * S, 0.19 * S, 0, 0, 7);
      x.closePath(); x.fillStyle = "#1B1D1E"; x.fill(); x.lineWidth = 6; x.stroke(); x.clip(); x.fillStyle = "#FF8A05"; x.beginPath(); x.ellipse(X(bx), Y(0.71), 0.19 * S, 0.14 * S, 0, 0, 7); x.fill(); x.restore();
    }
    tex.needsUpdate = true;
  };
  /* ---- braços (o esquerdo é o direito espelhado) ---- */
  const braco = (l) => {
    const e = no(corpo, l * 0.8, -0.42, 0); e.scale.x = l; const o = no(e, 0, 0, 0); poe(o, esf(0.17), TQ); pino(o, 0.165, 0.15, 0.36, TQ);
    const c = no(o, 0, -0.36, 0); poe(c, esf(0.15), TQ); pino(c, 0.15, 0.145, 0.26, TQ);
    const m = no(c, 0, -0.28, 0); poe(m, new T.TorusGeometry(0.135, 0.075, 12, 26), BR).rotation.x = Math.PI / 2;
    poe(m, esf(0.2), BR, 0, -0.2, 0).scale.set(1, 1.05, 0.8);
    const dedos = [-0.12, 0, 0.12].map((dx, i) => { const d = no(m, dx, -0.32, 0); d.rotation.z = dx * 1.6; pino(d, 0.078, 0.07, 0.16, BR); poe(d, esf(0.078, 12, 10), BR); poe(d, esf(0.072, 12, 10), BR, 0, -0.16, 0); return d; });
    const pg = no(m, -0.15, -0.17, 0.04); pino(pg, 0.078, 0.072, 0.17, BR); poe(pg, esf(0.075, 12, 10), BR, 0, -0.17, 0);
    return { o, c, m, dedos, pg };
  };
  const BD = braco(1), BE = braco(-1);
  /* ---- pernas ---- */
  const meia = new T.SphereGeometry(1, 26, 10, 0, Math.PI * 2, 0, Math.PI / 2), sola = new T.CylinderGeometry(1, 1.02, 0.15, 30);
  const perna = (l) => {
    const q = no(raiz, l * 0.48, 1.06, 0); poe(q, esf(0.21), TQ); pino(q, 0.21, 0.2, 0.32, TQ); const j = no(q, 0, -0.32, 0); poe(j, esf(0.2), TQ); pino(j, 0.2, 0.2, 0.24, TQ);
    const p = no(j, 0, -0.26, 0); poe(p, new T.TorusGeometry(0.215, 0.075, 12, 28), BR, 0, 0, 0).rotation.x = Math.PI / 2;
    poe(p, meia, BR, 0, -0.34, 0.09).scale.set(0.38, 0.36, 0.46); poe(p, sola, TQ, 0, -0.405, 0.09).scale.set(0.4, 1, 0.48);
    return { q, j, p };
  };
  const PD = perna(1), PE = perna(-1);
  /* sombra macia no chão (a sombra de verdade teria de ser refeita a cada passo) */
  const cs = document.createElement("canvas"); cs.width = cs.height = 128; { const c = cs.getContext("2d"), g = c.createRadialGradient(64, 64, 10, 64, 64, 62); g.addColorStop(0, "rgba(10,16,18,.6)"); g.addColorStop(1, "rgba(10,16,18,0)"); c.fillStyle = g; c.fillRect(0, 0, 128, 128); }
  const sombra = new T.Mesh(new T.PlaneGeometry(2.5, 1.9), new T.MeshBasicMaterial({ map: new T.CanvasTexture(cs), transparent: true, depthWrite: false })); sombra.rotation.x = -Math.PI / 2; sombra.position.y = 0.03; raiz.add(sombra);

  /* ---- pose: cada número vai suavemente até o alvo ----
     a/b = braço direito/esquerdo: L abre para o lado, F para a frente, C cotovelo para o lado, E cotovelo para a frente, D dedos fechados, T torce a mão
     p/q = perna direita/esquerda: H quadril, J joelho */
  const BASE = { aL: 0.62, aF: 0, aC: -0.32, aE: 0.12, aD: 0.75, aT: 0, bL: 0.62, bF: 0, bC: -0.32, bE: 0.12, bD: 0.75, bT: 0, pH: 0, pJ: 0, qH: 0, qJ: 0, y: 0, rz: 0, rx: 0, ry: 0, olha: 0 };
  const P = { ...BASE }, chaves = Object.keys(BASE);
  const aplica = () => {
    [[BD, "a"], [BE, "b"]].forEach(([b, k]) => { b.o.rotation.set(-P[k + "F"], 0, P[k + "L"]); b.c.rotation.set(-P[k + "E"], 0, P[k + "C"]); b.m.rotation.y = P[k + "T"]; b.dedos.forEach((d) => d.rotation.x = -P[k + "D"] * 1.9); b.pg.rotation.set(-P[k + "D"] * 0.5, 0, -0.75 - (P[k + "T"] > 0.8 ? 0.7 : 0)); });
    [[PD, "p"], [PE, "q"]].forEach(([p, k]) => { p.q.rotation.x = -P[k + "H"]; p.j.rotation.x = P[k + "J"]; p.p.rotation.x = P[k + "H"] > 1 ? P[k + "H"] - P[k + "J"] - 1.45 : P[k + "H"] * 0.75 - P[k + "J"] * 0.6; });
    corpo.position.y = CY + P.y; corpo.rotation.set(P.rx, P.ry, P.rz); PD.q.position.y = PE.q.position.y = 1.06 + P.y;
    const alt = Math.max(0, P.y); sombra.material.opacity = 1 / (1 + alt * 1.6);
  };
  /* ---- graças: recebem o tempo (s) e devolvem a pose e a cara ---- */
  const sn = Math.sin, sobe = (t, a, b) => { const k = Math.max(0, Math.min(1, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
  const GRACAS = {
    acena: [3, (t) => ({ aL: 1.5, aC: 1.15 + sn(t * 11) * 0.38, aD: 0, rz: sn(t * 5.5) * 0.05, cara: "feliz" })],
    recado: [10, (t) => t < 2.6 ? GRACAS.acena[1](t) : GRACAS.explica[1](t)], /* dá tchau e fala: a sala mostra o balão */
    carretel: [2.8, (t) => ({ aL: 1.35, bL: 1.35, aC: 0.1, bC: 0.1, aD: 0, bD: 0, y: -0.05, giro: -sobe(t, 0.25, 2.5) * Math.PI * 4, rz: sn(t * 9) * 0.05, cara: t < 2.3 ? "surpreso" : "feliz" })],
    danca: [4.6, (t) => { const s = sn(t * 6.2); return { rz: s * 0.17, y: Math.abs(s) * 0.09, aL: 1.0 + s * 0.6, bL: 1.0 - s * 0.6, aC: 1.1, bC: 1.1, pH: Math.max(0, s) * 0.55, pJ: Math.max(0, s) * 0.75, qH: Math.max(0, -s) * 0.55, qJ: Math.max(0, -s) * 0.75, ry: sn(t * 3.1) * 0.3, cara: "feliz" }; }],
    pulo: [1.9, (t) => { const v = (t - 0.4) / 0.75, no_ar = v > 0 && v < 1; return { y: t < 0.4 ? -0.2 * sobe(t, 0, 0.35) : no_ar ? 4 * v * (1 - v) * 0.95 : -0.16 * (1 - sobe(t, 1.2, 1.5)), volta: sobe(t, 0.38, 1.18) * Math.PI * 2, aL: no_ar ? 2.1 : 0.9, bL: no_ar ? 2.1 : 0.9, aC: 0.2, bC: 0.2, aD: 0, bD: 0, pJ: t < 0.4 ? 0.5 : 0.25, pH: t < 0.4 ? 0.25 : 0.1, qJ: t < 0.4 ? 0.5 : 0.25, qH: t < 0.4 ? 0.25 : 0.1, seco: 1, cara: "feliz" }; }],
    joinha: [2.6, (t) => ({ aF: 0.55, aL: 0.35, aC: 0, aE: 1.0 + sn(Math.min(t, 1) * 9) * 0.1, aD: 1, aT: 1.55, rz: -0.06, cara: t > 0.5 && t < 2 ? "pisca" : "feliz" })],
    pensa: [3.6, (t) => ({ aL: 2.25, aC: 1.0 + sn(t * 13) * 0.14, aD: 0.35, rz: 0.09, ry: sn(t * 1.7) * 0.25, olha: sn(t * 1.7), cara: "preocupado" })],
    espia: [3.4, (t) => ({ rx: 0.13, aL: 0.95, bL: 0.95, aC: -1.45, bC: -1.45, ry: sn(t * 1.9) * 0.22, olha: sn(t * 1.9), y: sn(t * 3.8) * 0.02, cara: t > 2.4 ? "feliz" : "neutro" })],
    aponta: [3, (t) => ({ aF: 1.5 + sn(t * 7) * 0.08, aL: 0.5, aC: 0, aE: 0.1, aD: 0.1, rx: -0.05, cara: "feliz" })],
    explica: [3.2, (t) => ({ aL: 0.95, aC: 0.75 + sn(t * 4) * 0.12, aF: 0.35, aD: 0, aT: -0.6, bL: 0.75, bC: 0.5 - sn(t * 4) * 0.12, bF: 0.3, bD: 0, rz: sn(t * 3) * 0.04, cara: "feliz" })],
    comemora: [2.6, (t) => ({ aL: 2.45, bL: 2.45, aC: 0.25, bC: 0.25, aD: 0, bD: 0, y: Math.abs(sn(t * 7)) * 0.22, seco: 1, cara: "feliz" })],
    alonga: [2.4, (t) => ({ aL: 2.7 * sobe(t, 0, 0.7), bL: 2.7 * sobe(t, 0, 0.7), aC: 0, bC: 0, aD: 0, bD: 0, y: 0.06, rx: -0.1, cara: t < 1.6 ? "fecha" : "feliz" })],
  };
  const PRA_CAMERA = ["acena", "carretel", "danca", "pulo", "joinha", "pensa", "explica", "comemora"];
  /* ---- o que ele está fazendo ---- */
  let modo = "respira", t0 = 0, dur = 1.5, rel = 0, alvo = null, passo = 0, yaw = 0.7, quer = 0.7, ultima = "", fila = [], lugar = null, humor = "neutro", pisca = 3, giroAc = 0, voltaAc = 0, preso = false;
  const olhaPara = (px, pz) => Math.atan2(px - raiz.position.x, pz - raiz.position.z);
  const pra_camera = () => ax.azCam() * Math.PI / 180;
  const comeca = (m, d) => { modo = m; t0 = rel; dur = d; };
  const graca = (n) => { ultima = n; giro.rotation.z = 0; comeca(n, GRACAS[n][0]); if (n !== "espia" && n !== "aponta") quer = pra_camera(); };
  const sorteia = () => { const l = PRA_CAMERA.filter((n) => n !== ultima); return l[Math.floor(Math.random() * l.length)]; };
  const proximo = () => {
    if (fila.length) return graca(fila.shift());
    if (preso) { quer = pra_camera(); return comeca("respira", 2.5); }
    if (modo !== "respira") return comeca("respira", 1.2 + Math.random() * 2);
    const l = ax.lugares.filter((q) => q !== lugar && ax.livre(raiz.position.x, raiz.position.z, q.x, q.z)); if (!l.length) return graca(sorteia());
    alvo = lugar = l[Math.floor(Math.random() * l.length)]; modo = "anda"; t0 = rel;
  };
  const chegou = () => { const q = alvo; alvo = null; fila = []; if (q.olha) { quer = olhaPara(...q.olha); fila.push(q.faz || "espia"); } if (!q.olha || Math.random() < 0.6) fila.push(sorteia()); comeca("respira", 0.5); };
  /* avança o tempo; devolve true se precisa redesenhar */
  const anda = (dt) => {
    rel += dt; const t = rel - t0; let a = { ...BASE }, c = humor, vel = 11;
    if (modo === "anda") {
      const dx = alvo.x - raiz.position.x, dz = alvo.z - raiz.position.z, d = Math.hypot(dx, dz); quer = Math.atan2(dx, dz);
      const dif = Math.abs(((quer - yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI), v = 1.25 * Math.max(0, 1 - dif * 1.4) * Math.min(1, 0.35 + d);
      raiz.position.x += dx / (d || 1) * Math.min(d, v * dt); raiz.position.z += dz / (d || 1) * Math.min(d, v * dt);
      passo += dt * (v > 0.05 ? 3.2 + v * 3.6 : 5); const s = sn(passo), k = Math.cos(passo);
      Object.assign(a, { pH: s * 0.5, qH: -s * 0.5, pJ: Math.max(0, k) * 0.75, qJ: Math.max(0, -k) * 0.75, y: Math.abs(k) * 0.07 - 0.03, rz: s * 0.055, ry: s * 0.09, aF: -s * 0.6, bF: s * 0.6, aE: 0.45, bE: 0.45, rx: 0.05 }); vel = 22;
      if (d < 0.06) chegou();
    } else if (modo === "dorme") {
      Object.assign(a, { pH: 1.45, qH: 1.45, pJ: 0.15, qJ: 0.15, y: -0.7, rx: -0.06, rz: 0.07, aL: 0.35, bL: 0.35, aC: 0, bC: 0 }); c = "dormindo"; vel = 4;
    } else if (GRACAS[modo]) {
      const g = GRACAS[modo][1](Math.min(t, dur)); c = g.cara || c; giroAc = g.giro || 0; voltaAc = g.volta || 0; if (g.seco) vel = 26;
      for (const k in g) if (k in a) a[k] = g[k];
      if (t > dur) { giroAc = voltaAc = 0; proximo(); }
    } else { a.y = sn(rel * 2.4) * 0.018; a.rz = sn(rel * 1.2) * 0.012; a.olha = sn(rel * 0.7) * 0.8; if (t > dur) proximo(); }
    /* piscar de olhos */
    pisca -= dt; if (pisca < 0) pisca = 2.4 + Math.random() * 2.6; if (pisca < 0.13 && c !== "dormindo" && c !== "pisca") c = "fecha";
    const k = 1 - Math.exp(-dt * vel); let mexeu = 0; chaves.forEach((n) => { const q = a[n] - P[n]; mexeu = Math.max(mexeu, Math.abs(q)); P[n] += q * k; });
    let dy = ((quer - yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI; yaw += dy * (1 - Math.exp(-dt * 6)); raiz.rotation.y = yaw + voltaAc; giro.rotation.z = giroAc;
    cara(c, P.olha); aplica();
    return modo !== "dorme" || mexeu > 0.004;
  };
  /* parado (sem animação): só fica de pé, olhando para a câmera */
  const posa = () => { yaw = quer = pra_camera(); raiz.rotation.y = yaw; cara(humor); aplica(); };
  posa();
  return {
    raiz, anda, posa, modo: () => modo,
    humor: (h) => { humor = CARAS[h] && h !== "dormindo" ? h : ({ explicando: "neutro", joinha: "feliz", piscando: "neutro" })[h] || "neutro"; },
    segura: (s) => { if (s === preso) return; preso = s; if (s) { alvo = null; fila = ["joinha", "explica"]; graca("pulo"); } else comeca("respira", 0.6); },
    prende: () => { if (modo === "recado" && rel - t0 > 6) t0 = rel - 6; }, /* balão com o mouse em cima: continua falando */
    dorme: () => { if (modo === "dorme") return; giroAc = voltaAc = 0; alvo = null; fila = []; quer = pra_camera(); comeca("dorme", 1e9); },
    acorda: () => { if (modo === "dorme") graca("alonga"); },
    faz: (n) => { alvo = null; giroAc = voltaAc = 0; graca(n); }, /* usado nos testes */
    luz: (noite) => mats.forEach((m) => { m.emissiveIntensity = noite ? 0.34 : 0.05; }), /* de noite ele continua bem visível */
  };
}
