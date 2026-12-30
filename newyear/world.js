// The living world: one wide landscape, drawn from vector shapes and lit by the real clock.
window.World = (() => {
  const canvas = document.getElementById("world"), ctx = canvas.getContext("2d");
  const query = new URLSearchParams(location.search);
  const TAU = Math.PI * 2;
  const rand = (a, b) => a + Math.random() * (b - a);
  const lerp = (a, b, k) => a + (b - a) * k;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ---------- light through the day ---------- */
  const DAY = [
    [0,    "#020714", "#081331", "#182949", "#0a1736", .68, 1],
    [5,    "#050b20", "#142048", "#343e66", "#111e44", .64, .9],
    [6.5,  "#33467c", "#a46f8e", "#ffbd8d", "#8a4a63", .3, .15],
    [8.5,  "#3f7fbf", "#8dbbdd", "#dfecec", "#ffffff", 0, 0],
    [15.5, "#3672b0", "#86b4d8", "#e6e8da", "#ffffff", 0, 0],
    [17.3, "#41639c", "#dd956c", "#ffd393", "#b95c2c", .2, 0],
    [18.6, "#1b234f", "#653e69", "#e27757", "#32204c", .48, .35],
    [20,   "#040a1e", "#0e1a3b", "#24365c", "#0b1839", .66, 1],
    [24,   "#020714", "#081331", "#182949", "#0a1736", .68, 1]
  ];
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const blend = (a, b, k) => {
    const x = rgb(a), y = rgb(b);
    return "#" + x.map((v, i) => Math.round(lerp(v, y[i], k)).toString(16).padStart(2, "0")).join("");
  };
  let light = {}, hour = 12, forceNight = 0;
  function readClock() {
    const now = new Date();
    hour = query.has("hour") ? +query.get("hour") % 24 : now.getHours() + now.getMinutes() / 60;
    const h = forceNight ? 0 : hour;
    let i = 0;
    while (h > DAY[i + 1][0]) i++;
    const a = DAY[i], b = DAY[i + 1], k = (h - a[0]) / (b[0] - a[0]);
    light = {
      top: blend(a[1], b[1], k), mid: blend(a[2], b[2], k), low: blend(a[3], b[3], k),
      tint: blend(a[4], b[4], k), amount: lerp(a[5], b[5], k), stars: lerp(a[6], b[6], k), h
    };
  }
  const lit = (hex) => blend(hex, light.tint, light.amount);

  /* ---------- size and camera ---------- */
  let W, H, U, R, WW, S, horizon, raw = {}, shown = {}, shownKey = "";
  let cam = 0, camGoal = null, drag = null, moved = 0, lastTouch = -1e9, tour = 1;
  const Y = (f) => H * f;

  function resize() {
    R = Math.min(devicePixelRatio || 1, 1.5);
    const keep = WW ? (cam + W / 2) / WW : .52;
    W = innerWidth; H = innerHeight;
    canvas.width = W * R; canvas.height = H * R;
    ctx.setTransform(R, 0, 0, R, 0, 0);
    U = Math.min(W / 390, H / 760, 1.35) * (W > 700 ? 1.15 : 1);
    S = H / 800;
    WW = Math.round(Math.max(H * 16 / 9, W));
    horizon = H * .5;
    cam = clamp(keep * WW - W / 2, 0, WW - W);
    paintLandscape();
    shownKey = "";
    sprites.clear();
    place();
    if (text.length) buildText();
  }

  /* ---------- drawing helpers ---------- */
  function ellipse(x, y, rx, ry, fill, angle = 0, g = ctx) {
    g.fillStyle = fill; g.beginPath(); g.ellipse(x, y, Math.abs(rx), Math.abs(ry), angle, 0, TAU); g.fill();
  }
  function shape(d, fill) { ctx.fillStyle = fill; ctx.fill(new Path2D(d)); }
  function line(d, colour, width) {
    ctx.strokeStyle = colour; ctx.lineWidth = width; ctx.lineCap = ctx.lineJoin = "round"; ctx.stroke(new Path2D(d));
  }
  function halo(x, y, r, colour, alpha) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${colour},${alpha})`); g.addColorStop(1, `rgba(${colour},0)`);
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  /* ---------- the painted jungle ---------- */
  const painting = new Image();
  painting.onload = () => { if (W) resize(); };
  painting.src = "images/jungle.jpg";
  function layer() {
    const c = document.createElement("canvas");
    c.width = WW * R; c.height = H * R;
    c.getContext("2d").setTransform(R, 0, 0, R, 0, 0);
    return c;
  }

  function paintLandscape() {
    raw = { back: layer() }; shown = { back: layer() };
    const g = raw.back.getContext("2d"), tall = WW * 9 / 16;
    g.fillStyle = "#0f2a1f"; g.fillRect(0, 0, WW, H);
    if (painting.complete && painting.naturalWidth) g.drawImage(painting, 0, H - tall, WW, tall);
  }

  // How the painting looks through the day:
  // [hour, colour wash, sky top, sky bottom, glow colour, glow strength, stars]
  const LOOK = [
    [0,    "#2a3a72", "#030818", "#1c2c58", "#6f93e0", .2, 1],
    [4.8,  "#2a3a72", "#030818", "#1c2c58", "#6f93e0", .2, 1],
    [6.2,  "#c495ad", "#495a98", "#ffab88", "#ff9a86", .45, .12],
    [8,    "#eef4ff", "#62a0de", "#e4f2ff", "#fff0c4", .14, 0],
    [12,   "#ffffff", "#3387e0", "#c8e8ff", "#ffffff", .05, 0],
    [15.5, "#fff3dc", "#478bd4", "#eef0d8", "#ffe2a0", .14, 0],
    [17.3, "#ffbf7c", "#6473b4", "#ffc474", "#ff8f30", .45, 0],
    [18.6, "#93629a", "#26245e", "#ff6e52", "#ff5e58", .3, .3],
    [20,   "#2a3a72", "#030818", "#1c2c58", "#6f93e0", .2, 1],
    [24,   "#2a3a72", "#030818", "#1c2c58", "#6f93e0", .2, 1]
  ];
  let look = {}, skyMask = null;
  function readLook() {
    let n = 0;
    while (light.h > LOOK[n + 1][0]) n++;
    const a = LOOK[n], b = LOOK[n + 1], k = (light.h - a[0]) / (b[0] - a[0]);
    look = { wash: blend(a[1], b[1], k), top: blend(a[2], b[2], k), low: blend(a[3], b[3], k), glow: blend(a[4], b[4], k), power: lerp(a[5], b[5], k), stars: lerp(a[6], b[6], k) };
  }

  // The patch of open sky in the painting, found once, so it can turn to sunset or starry night.
  const GAP = { x: .34, y: 0, w: .36, h: .34 };
  function findSky() {
    const c = document.createElement("canvas"), sw = painting.naturalWidth, sh = painting.naturalHeight;
    c.width = Math.round(sw * GAP.w); c.height = Math.round(sh * GAP.h);
    const g = c.getContext("2d", { willReadFrequently: true });
    g.drawImage(painting, sw * GAP.x, sh * GAP.y, c.width, c.height, 0, 0, c.width, c.height);
    try {
      const image = g.getImageData(0, 0, c.width, c.height), d = image.data;
      for (let p = 0; p < d.length; p += 4) {
        const bright = (d[p] + d[p + 1] + d[p + 2]) / 3;
        const open = clamp((bright - 135) / 55, 0, 1) * clamp((d[p + 2] - d[p + 1] * .82) / 24, 0, 1);
        const lower = clamp((c.height - Math.floor(p / 4 / c.width)) / (c.height * .25), 0, 1);
        d[p + 3] = 255 * open * lower;
      }
      g.putImageData(image, 0, 0);
      return c;
    } catch { return null; } // opened straight from a file: the sky stays as painted
  }

  function paintSky() {
    const c = document.createElement("canvas");
    c.width = skyMask.width; c.height = skyMask.height;
    const g = c.getContext("2d"), grad = g.createLinearGradient(0, 0, 0, c.height);
    grad.addColorStop(0, look.top); grad.addColorStop(1, look.low);
    g.fillStyle = grad; g.fillRect(0, 0, c.width, c.height);
    if (look.stars > .05) {
      let n = 7;
      const r = () => (n = (n * 16807) % 2147483647) / 2147483647;
      g.fillStyle = "#fff";
      for (let k = 0; k < 420; k++) { g.globalAlpha = look.stars * (.35 + r() * .65); const s = r() ** 3 * 2 + .6; g.fillRect(r() * c.width, r() * c.height, s, s); }
      g.globalAlpha = look.stars;
      const mx = c.width * .56, my = c.height * .52;
      const shine = g.createRadialGradient(mx, my, 10, mx, my, 80);
      shine.addColorStop(0, "rgba(200,220,255,.55)"); shine.addColorStop(1, "rgba(200,220,255,0)");
      g.fillStyle = shine; g.fillRect(mx - 80, my - 80, 160, 160);
      ellipse(mx, my, 23, 23, "#eef3ff", 0, g);
      [[-7, -4, 5], [6, 7, 4], [8, -8, 3]].forEach(([x, y, s]) => ellipse(mx + x, my + y, s, s, "rgba(150,165,200,.55)", 0, g));
      g.globalAlpha = 1;
    }
    g.globalCompositeOperation = "destination-in"; g.drawImage(skyMask, 0, 0);
    return c;
  }

  // Repaint the jungle for the hour. Only redone every few minutes.
  function relight() {
    const key = "h" + Math.round(light.h * 20);
    if (key === shownKey) return;
    shownKey = key;
    sprites.clear();
    readLook();
    const g = shown.back.getContext("2d"), tall = WW * 9 / 16, top = H - tall;
    g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
    g.drawImage(raw.back, 0, 0, WW, H);
    g.globalCompositeOperation = "multiply"; g.fillStyle = look.wash; g.fillRect(0, 0, WW, H);
    g.globalCompositeOperation = "screen"; g.globalAlpha = look.power;
    const glow = g.createRadialGradient(WW * .49, H * .25, 0, WW * .49, H * .25, H * .75);
    glow.addColorStop(0, look.glow); glow.addColorStop(1, "#000000");
    g.fillStyle = glow; g.fillRect(0, 0, WW, H);
    g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
    if (!skyMask && painting.complete && painting.naturalWidth) skyMask = findSky();
    if (skyMask) g.drawImage(paintSky(), WW * GAP.x, top + tall * GAP.y, WW * GAP.w, tall * GAP.h);
  }
  const strip = (image) => ctx.drawImage(image, cam * R, 0, W * R, H * R, 0, 0, W, H);

  /* ---------- light and air that move over the painting ---------- */
  function sunbeams(t) {
    const night = look.stars > .5, day = night ? .45 : 1 - look.stars * .5;
    const across = night ? 0 : clamp((light.h - 12) / 6, -1, 1);
    const x = (.47 + across * .09) * WW - cam, y = -H * .05, colour = rgb(night ? "#aac4ff" : blend("#fff0b9", look.glow, .5)).join();
    ctx.save(); ctx.globalCompositeOperation = "screen";
    for (let i = 0; i < 7; i++) {
      const angle = Math.PI / 2 + (i - 3) * .17 + Math.sin(t / 5200 + i * 1.7) * .03, wide = .025 + (i % 3) * .014;
      const beam = ctx.createLinearGradient(x, y, x + Math.cos(angle) * H, y + Math.sin(angle) * H);
      const strength = day * (.09 + .06 * Math.sin(t / 2300 + i * 2.1));
      beam.addColorStop(0, `rgba(${colour},${strength})`); beam.addColorStop(1, `rgba(${colour},0)`);
      ctx.fillStyle = beam; ctx.beginPath(); ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(angle - wide) * H * 1.1, y + Math.sin(angle - wide) * H * 1.1);
      ctx.lineTo(x + Math.cos(angle + wide) * H * 1.1, y + Math.sin(angle + wide) * H * 1.1);
      ctx.fill();
    }
    ctx.restore();
  }
  function atmosphere(t) {
    // drifting mist in the valley
    const mist = rgb(look.stars > .5 ? "#96b4e6" : blend("#fffad7", look.glow, .45)).join();
    const thick = light.h > 4.5 && light.h < 9 ? 2.4 : 1; // morning fog
    for (let i = 0; i < 5; i++) {
      const x = WW * (.46 + (i - 2) * .07) + Math.sin(t / 6000 + i * 2) * 60 * S - cam;
      halo(x, H * (.6 + (i % 3) * .05), H * .16, mist, (.07 + .03 * Math.sin(t / 3100 + i)) * thick);
    }
    // pollen in the light, and leaves coming down
    for (let i = 0; i < 70; i++) {
      const x = ((i * 191.7 + t / (90 + i % 7 * 20)) % WW) - cam, y = (i * 67.3 + Math.sin(t / 1900 + i) * 40 + t / 140) % H;
      if (x < 0 || x > W) continue;
      ctx.fillStyle = "#fff3c0"; ctx.globalAlpha = .5 * Math.abs(Math.sin(t / 900 + i)) * (1 - light.stars * .8);
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
    for (let i = 0; i < 16; i++) {
      const y = (i * 131 + t / (26 + i % 5 * 6)) % (H + 40) - 20;
      const x = ((i * 307.9) % WW) + Math.sin(t / 900 + i) * 34 - cam;
      if (x > -20 && x < W + 20) ellipse(x, y, 7 * S, 3 * S, lit(["#8fbf3f", "#c9d65a", "#5f9a34"][i % 3]), t / 500 + i);
    }
    const edge = ctx.createRadialGradient(W / 2, H * .5, Math.min(W, H) * .4, W / 2, H * .5, Math.hypot(W, H) * .62);
    edge.addColorStop(0, "rgba(0,0,0,0)"); edge.addColorStop(1, "rgba(3,10,8,.38)");
    ctx.fillStyle = edge; ctx.fillRect(0, 0, W, H);
  }

  /* ---------- painted rabbits ---------- */
  // Each picture holds two poses: sitting on the left, leaping on the right. Both face left.
  const sheet = (src) => Object.assign(new Image(), { src });
  const BUNNY = {
    pink: { image: sheet("images/bunny-pink.png"), sit: [80, 72, 406, 600], leap: [526, 105, 566, 510], night: .35 },
    white: { image: sheet("images/bunny-white.png"), sit: [70, 126, 354, 501], leap: [544, 141, 562, 426], night: .7 },
    front: { image: sheet("images/bunny-front.png"), sit: [141, 24, 327, 714], leap: [669, 54, 453, 621], night: .35, facing: true }
  };
  const sprites = new Map();
  // the picture, shaded for the hour
  function shaded(b) {
    if (!b.image.complete || !b.image.naturalWidth) return null;
    const key = b.image.src + shownKey;
    let c = sprites.get(key);
    if (!c) {
      c = document.createElement("canvas"); c.width = b.image.naturalWidth; c.height = b.image.naturalHeight;
      const g = c.getContext("2d");
      g.drawImage(b.image, 0, 0);
      g.globalCompositeOperation = "source-atop"; g.globalAlpha = light.amount * b.night; g.fillStyle = light.tint;
      g.fillRect(0, 0, c.width, c.height);
      sprites.set(key, c);
    }
    return c;
  }

  // x, y is the ground under the rabbit; tall is its sitting height.
  function bunny(b, x, y, tall, dir, hop, air, breath = 0, tilt = 0) {
    const image = shaded(b);
    if (!image) return;
    const flying = air > 0, box = flying ? b.leap : b.sit, k = tall / b.sit[3];
    const [sx, sy, sw, sh] = box, lift = flying ? Math.sin(air * Math.PI) * tall * hop : 0;
    ellipse(x, y, tall * .34 * (1 - lift / tall * .5), tall * .055, `rgba(5,12,5,${.38 - lift / tall * .2})`);
    ctx.save();
    ctx.translate(x, y - lift);
    ctx.scale(b.facing ? 1 : -dir, 1);
    ctx.rotate(tilt);
    if (flying && !b.facing) { ctx.translate(0, -sh * k * .5); ctx.rotate((air - .5) * .5); ctx.translate(0, sh * k * .5); }
    else ctx.scale(1 - breath * .5, 1 + breath);
    ctx.drawImage(image, sx, sy, sw, sh, -sw * k / 2, -sh * k, sw * k, sh * k);
    ctx.restore();
  }

  // One hop: gather, spring through the air, settle. It only travels while airborne.
  const HOP = 620;
  function hopAt(ms) {
    const u = (ms % HOP) / HOP;
    if (u < .2) return { air: 0, travel: 0, squash: -.12 * Math.sin(u / .2 * Math.PI / 2) };
    if (u < .84) { const a = (u - .2) / .64; return { air: Math.max(.001, a), travel: a, squash: 0 }; }
    return { air: 0, travel: 1, squash: -.12 * (1 - (u - .84) / .16) };
  }

  const mob = [], jumps = {};
  // A spot in the painting (1536 x 864) as a place in the world.
  const spotX = (px) => px / 1536;
  const spotY = (py) => (H - WW * 9 / 16 + py / 864 * WW * 9 / 16) / H;
  function place() {
    mob.length = 0;
    // [from, to, depth, size]: each one has its own clear strip of grass, away from leaves and roots
    [[735, 850, 766, .72], [700, 800, 800, .9], [805, 885, 818, 1]].forEach(([left, right, py, size]) => {
      const x = spotX((left + right) / 2);
      mob.push({ home: x, x, y: spotY(py), min: spotX(left), max: spotX(right), size, dir: Math.random() < .5 ? -1 : 1, act: null, start: 0, hops: 0, from: x, next: performance.now() + rand(600, 3000), forever: false });
    });
  }
  const tallOf = (a) => H * .085 * a.size;
  const screenOf = (a) => ({ x: a.x * WW - cam, y: Y(a.y), s: tallOf(a) / 72 });
  const LASTS = { binky: 1100, nibble: 2600, look: 1800, stretch: 1600, shake: 800 };
  function animals(t) {
    for (const a of mob) {
      let pose = { air: 0, squash: Math.sin(t / 420 + a.home * 40) * .016, tilt: 0, hop: .5, dir: a.dir };
      const stride = tallOf(a) * .6 / WW;
      if (!a.act && !a.forever && t > a.next) {
        a.act = ["hop", "hop", "hop", "binky", "nibble", "look", "stretch", "shake"][Math.random() * 8 | 0];
        a.start = t; a.from = a.x;
        if (a.act === "hop") {
          // turn only while sitting, and head home if it has wandered
          if (Math.random() < .5) a.dir *= -1;
          // never hop further than the grass goes
          const room = (d) => Math.floor((d > 0 ? a.max - a.x : a.x - a.min) / stride);
          if (room(a.dir) < 1) a.dir *= -1;
          a.hops = Math.min(1 + (Math.random() * 3 | 0), room(a.dir));
          if (a.hops < 1) { a.hops = 0; a.act = "look"; }
        }
        pose.dir = a.dir;
      }
      if (a.act) {
        const ms = t - a.start, k = ms / (a.act === "hop" ? a.hops * HOP : LASTS[a.act]);
        if (k >= 1) {
          if (a.act === "hop") a.x = a.from + a.dir * stride * a.hops;
          a.act = null; a.next = t + rand(700, 2800);
        } else if (a.act === "hop") {
          Object.assign(pose, hopAt(ms)); a.x = a.from + a.dir * stride * (Math.floor(ms / HOP) + pose.travel);
        } else if (a.act === "binky") {
          // a happy leap straight up, twisting round at the top
          pose.air = Math.max(.001, k); pose.hop = 1.15; if (k > .35 && k < .65) pose.dir = -a.dir;
        } else if (a.act === "nibble") {
          pose.tilt = -.2 * Math.min(1, k * 6, (1 - k) * 6); pose.squash = -.06 + Math.sin(t / 70) * .022;
        } else if (a.act === "look") {
          pose.dir = k > .2 && k < .55 ? -a.dir : a.dir;
        } else if (a.act === "stretch") {
          pose.squash = Math.sin(k * Math.PI) * .16;
        } else pose.tilt = Math.sin(ms / 34) * .07 * (1 - k);
      }
      const age = t - (a.jumped || -1e6);
      if (age < 560) pose.air = Math.max(.001, age / 560);
      const p = screenOf(a);
      if (p.x > -150 && p.x < W + 150) bunny(BUNNY.white, p.x, p.y, tallOf(a), pose.dir, pose.hop, pose.air, pose.squash, pose.tilt);
    }
  }

  function birds(t) {
    if (light.stars > .5) return;
    for (let i = 0; i < 16; i++) {
      const x = ((t / (30 + i % 4 * 6) + i * 260) % (WW + 200)) - 100 - cam;
      if (x < -20 || x > W + 20) continue;
      const y = Y(.13 + (i % 7) * .035) + Math.sin(t / 900 + i) * 9, wing = Math.sin(t / 150 + i) * 7 * S, k = S * (.7 + i % 3 * .25);
      ellipse(x, y, 4 * k, 1.8 * k, lit("#22303c"));
      shape(`M${x - 2 * k} ${y}Q${x} ${y - wing - 3} ${x + 12 * k} ${y - wing}Q${x + 4 * k} ${y - 1} ${x + 2 * k} ${y}ZM${x - 2 * k} ${y}Q${x - 6 * k} ${y - wing - 2} ${x - 12 * k} ${y - wing}Q${x - 4 * k} ${y} ${x} ${y + 1}Z`, lit("#2b3a47"));
    }
  }

  /* ---------- butterflies ---------- */
  // [inner, middle, outer, edge] colours of each kind
  const KINDS = [
    ["#dff6ff", "#38b6ff", "#1550d8", "#08123c"], // blue morpho
    ["#fff0b0", "#ffa51f", "#e8590c", "#24100a"], // monarch
    ["#fff6fa", "#ff8fc0", "#d63384", "#4a0f30"], // rose
    ["#fffbe0", "#ffe14d", "#e9a60b", "#33230a"], // swallowtail
    ["#f6eaff", "#b97bff", "#6a2fd0", "#1d0b40"], // violet
    ["#f4fff4", "#5fe0b0", "#0f8f7a", "#06231f"]  // jade
  ];
  const wingArt = [];
  // the right-hand pair of wings, painted once at high resolution
  function wing(n) {
    if (wingArt[n]) return wingArt[n];
    const [inner, middle, outer, edge] = KINDS[n];
    const c = document.createElement("canvas"); c.width = 200; c.height = 260;
    const g = c.getContext("2d");
    g.translate(10, 130); g.scale(8, 8);
    const fore = new Path2D("M0 -1C2 -9 11 -16 21 -14C24 -10 19 -4 15 -1C10 1 4 1 0 0Z");
    const hind = new Path2D("M0 0C7 -1 15 2 14 7C13 12 8 12 8 15C7 17 5 14 5 12C2 11 0 5 0 0Z");
    for (const [path, reach] of [[hind, 16], [fore, 24]]) {
      const grad = g.createRadialGradient(0, 0, 1, 0, 0, reach);
      grad.addColorStop(0, inner); grad.addColorStop(.4, middle); grad.addColorStop(.8, outer); grad.addColorStop(1, edge);
      g.fillStyle = grad; g.fill(path);
      g.save(); g.clip(path);
      // veins fanning out, and a dark scalloped border set with pearls
      g.strokeStyle = edge; g.globalAlpha = .55; g.lineWidth = .28;
      for (let k = 0; k < 9; k++) {
        const a = path === fore ? -1.05 + k * .13 : -.05 + k * .19;
        g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(Math.cos(a) * reach * .5, Math.sin(a) * reach * .42, Math.cos(a) * reach, Math.sin(a) * reach); g.stroke();
      }
      g.globalAlpha = 1; g.lineWidth = 3.4; g.stroke(path);
      g.restore();
      g.strokeStyle = edge; g.lineWidth = .35; g.stroke(path);
    }
    const dots = [[20.6, -12.6], [21, -10], [19.5, -7.3], [17.4, -4.8], [15, -2.7], [18.4, -13.8], [12.6, 6], [12, 8.8], [10, 10.6], [7.8, 12.6]];
    g.fillStyle = "#fffdf4";
    dots.forEach(([x, y], k) => { g.beginPath(); g.arc(x - .4, y, k % 3 ? .42 : .62, 0, TAU); g.fill(); });
    // an eye spot on each wing
    for (const [x, y, r] of [[13.5, -8, 1.7], [8.5, 6, 1.5]]) {
      g.fillStyle = edge; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
      g.fillStyle = inner; g.beginPath(); g.arc(x, y, r * .55, 0, TAU); g.fill();
      g.fillStyle = "#fff"; g.beginPath(); g.arc(x - r * .2, y - r * .2, r * .2, 0, TAU); g.fill();
    }
    return (wingArt[n] = c);
  }
  let queenArt = null;
  function queenWing() {
    if (queenArt) return queenArt;
    const c = document.createElement("canvas"); c.width = 400; c.height = 520;
    const g = c.getContext("2d");
    g.translate(20, 260); g.scale(16, 16);
    const fore = new Path2D("M0 -1C1 -9 9 -16.5 22 -15C24.6 -13.6 22 -10 20.5 -8C20 -5 18 -2 15 -1C10 1 4 1 0 0Z");
    const hind = new Path2D("M0 0C7 -1.5 16 1 15.5 7C15 10.5 12 11 11 12.5C11.5 14.5 12.5 15.5 10.5 16C9 16 8.5 13.5 7.5 12.5C6 14 4 14 3.5 12C1.5 9 0 4 0 0Z");
    for (const [path, reach] of [[hind, 17], [fore, 26]]) {
      const grad = g.createRadialGradient(0, 0, .5, 0, 0, reach);
      [[0, "#fff8e1"], [.22, "#ffd1e6"], [.48, "#ff6fae"], [.72, "#d6246e"], [.9, "#7b1459"], [1, "#35082f"]].forEach(([at, col]) => grad.addColorStop(at, col));
      g.fillStyle = grad; g.fill(path);
      g.save(); g.clip(path);
      // a violet sheen across the outer wing
      const sheen = g.createLinearGradient(4, -15, 20, 12);
      sheen.addColorStop(0, "rgba(150,110,255,0)"); sheen.addColorStop(.55, "rgba(170,130,255,.4)"); sheen.addColorStop(1, "rgba(255,190,120,.25)");
      g.fillStyle = sheen; g.fillRect(-2, -18, 30, 36);
      // golden veins with fine branches
      g.strokeStyle = "rgba(255,214,120,.85)"; g.lineCap = "round";
      for (let k = 0; k < 9; k++) {
        const a = path === fore ? -1.08 + k * .135 : -.08 + k * .185, ex = Math.cos(a) * reach * .9, ey = Math.sin(a) * reach * .8;
        g.lineWidth = .2; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(ex * .55, ey * .35, ex, ey); g.stroke();
        g.lineWidth = .1;
        for (const u of [.42, .62, .78]) { g.beginPath(); g.moveTo(ex * u, ey * u * .88); g.lineTo(ex * (u + .13), ey * (u + .02) - .9); g.moveTo(ex * u, ey * u * .88); g.lineTo(ex * (u + .12), ey * (u + .12) + .8); g.stroke(); }
      }
      g.lineWidth = 3; g.strokeStyle = "#35082f"; g.stroke(path);
      g.lineWidth = 3.5; g.strokeStyle = "rgba(255,214,120,.0)"; g.stroke(path);
      g.restore();
      g.strokeStyle = "#ffd978"; g.lineWidth = .3; g.stroke(path);
    }
    // pearls along the border
    const pearls = [[21.6, -14], [21.4, -11.4], [20, -8.8], [18.8, -5.8], [17, -3.2], [14.4, -1.8], [19.4, -15], [14.2, 5], [14, 7.8], [12.2, 9.9], [10.6, 14.6], [6.2, 12.4]];
    pearls.forEach(([x, y], k) => {
      const r = k % 3 ? .42 : .66, grad = g.createRadialGradient(x - .2, y - .2, 0, x, y, r);
      grad.addColorStop(0, "#fff"); grad.addColorStop(1, "#ffd9a0");
      g.fillStyle = grad; g.beginPath(); g.arc(x - .45, y, r, 0, TAU); g.fill();
    });
    // jewelled eye spots
    for (const [x, y, r] of [[14.5, -9, 2.3], [9, 6.2, 1.9]]) {
      [[r, "#35082f"], [r * .78, "#ffd978"], [r * .56, "#4a2bb0"], [r * .3, "#8fe3ff"]].forEach(([rr, col]) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, rr, 0, TAU); g.fill(); });
      g.fillStyle = "#fff"; g.beginPath(); g.arc(x - r * .2, y - r * .22, r * .17, 0, TAU); g.fill();
    }
    return (queenArt = c);
  }
  let trail = [];
  function queen(x, y, size, open, lean, t) {
    // a trail of golden dust
    if (trail.length === 0 || t - trail[trail.length - 1].t > 45) trail.push({ x: x + rand(-14, 14) * U, y: y + rand(-6, 22) * U, t });
    trail = trail.filter((d) => t - d.t < 1400);
    for (const d of trail) {
      const age = (t - d.t) / 1400, r = (1 - age) * 4 * U;
      ctx.globalAlpha = 1 - age; ctx.fillStyle = "#ffe6a8";
      ctx.fillRect(d.x - r, d.y + age * 30 * U - .6, r * 2, 1.2); ctx.fillRect(d.x - .6, d.y + age * 30 * U - r, 1.2, r * 2);
    }
    ctx.globalAlpha = 1;
    const art = queenWing();
    ctx.save(); ctx.translate(x, y); ctx.rotate(lean); ctx.scale(size, size);
    for (const side of [-1, 1]) {
      ctx.save(); ctx.scale(side * open, 1); ctx.rotate(-(1 - open) * .12);
      ctx.drawImage(art, -1.25, -16.25, 25, 32.5);
      ctx.restore();
    }
    // a furry body with a soft ruff, and curled feelers
    ellipse(0, 4, 1.15, 6.6, "#3a0f31"); ellipse(0, -2.4, 1.7, 3, "#5b1a4a"); ellipse(0, -6.4, 1.6, 1.6, "#3a0f31");
    for (let k = 0; k < 5; k++) line(`M-1 ${2 + k * 1.6}q1 .7 2 0`, "rgba(255,190,220,.6)", .35);
    ellipse(-.9, -6.8, .5, .5, "#fff"); ellipse(.9, -6.8, .5, .5, "#fff");
    line("M-.6 -7.6C-2 -13 -5 -16 -9 -16.5M.6 -7.6C2 -13 5 -16 9 -16.5", "#ffd978", .45);
    ellipse(-9, -16.5, 1, 1, "#ffd978"); ellipse(9, -16.5, 1, 1, "#ffd978");
    ctx.restore();
  }
  function butterflies(t) {
    if (light.stars >= .45) return;
    const count = 30;
    for (let i = 0; i < count; i++) {
      const near = i % 5 === 0;
      // each one wanders its own looping way, spread across the whole scene
      const slow = t / (2600 + i % 7 * 420) + i * 2.4;
      const x = (i + .5) / count * WW + Math.sin(slow) * 110 * S + Math.sin(slow * 2.3 + i) * 34 * S - cam;
      if (x < -60 || x > W + 60) continue;
      const y = H * (.46 + (i * 37 % 46) / 100) + Math.cos(slow * 1.6) * 60 * S + Math.sin(t / 240 + i * 3) * 9 * S;
      // quick beats, then a short glide with the wings open
      const gliding = Math.sin(t / 1300 + i * 1.7) > .72;
      const open = gliding ? .9 : .12 + .88 * Math.abs(Math.sin(t / (85 + i % 4 * 14) + i));
      const size = S * (near ? 1.5 : .62 + i % 4 * .16) * (near ? 1 : .95), lean = Math.cos(slow) * .42;
      const art = wing(i % KINDS.length);
      ctx.save(); ctx.translate(x, y); ctx.rotate(lean); ctx.scale(size, size);
      for (const side of [-1, 1]) {
        ctx.save(); ctx.scale(side * open, 1);
        ctx.drawImage(art, -1.25, -16.25, 25, 32.5);
        ctx.restore();
      }
      ellipse(0, 2, 1.3, 7.5, "#22140c"); ellipse(0, -6, 1.7, 1.7, "#22140c");
      line("M-.5 -7q-2 -6 -6 -8M.5 -7q2 -6 6 -8", "#22140c", .55);
      ellipse(-6.5, -15, .8, .8, "#22140c"); ellipse(6.5, -15, .8, .8, "#22140c");
      ctx.restore();
    }
  }

  /* ---------- bugs ---------- */
  function bugs(t) {
    if (light.stars >= .45) for (let i = 0; i < 130; i++) { // fireflies
      const x = ((i * 173.3) % WW) + Math.sin(t / 2100 + i) * 30 - cam;
      if (x < -10 || x > W + 10) continue;
      halo(x, Y(.62) + (i * 53.7) % Y(.36) + Math.cos(t / 1700 + i * 2) * 18, 8 * S, "230,255,120", .95 * Math.abs(Math.sin(t / 900 + i)));
    }
  }

  /* ---------- the pink rabbit and the album ---------- */
  // The middle of the painted soil road, far to near, as [across, down] in the painting's own 1536 x 864.
  const ROAD = [[754, 573], [750, 585], [776, 598], [810, 613], [791, 632], [810, 648], [848, 663], [896, 678], [915, 692], [926, 705], [971, 722], [983, 733], [960, 748], [930, 767], [949, 783], [994, 804]];
  const STIR = 2400;
  // how big the rabbit looks at a given depth, as a share of the painting's height
  const depth = (y) => lerp(.022, .2, Math.pow(clamp((y - 573) / (804 - 573), 0, 1), 1.5));
  const lengths = ROAD.map((p, i) => (i ? Math.hypot(p[0] - ROAD[i - 1][0], p[1] - ROAD[i - 1][1]) : 0));
  for (let i = 1; i < lengths.length; i++) lengths[i] += lengths[i - 1];
  function along(d) {
    let i = 1;
    while (i < ROAD.length - 1 && lengths[i] < d) i++;
    const f = clamp((d - lengths[i - 1]) / (lengths[i] - lengths[i - 1]), 0, 1);
    return [lerp(ROAD[i - 1][0], ROAD[i][0], f), lerp(ROAD[i - 1][1], ROAD[i][1], f)];
  }
  // each hop is as long as the rabbit's size allows: short far away, long up close
  const STOPS = [0];
  while (STOPS[STOPS.length - 1] < lengths[lengths.length - 1]) {
    const d = STOPS[STOPS.length - 1];
    STOPS.push(Math.min(lengths[lengths.length - 1], d + Math.max(9, depth(along(d)[1]) * 864 * .46)));
  }
  const HOPS = STOPS.length - 1;
  let rabbitStart = 0, rabbitArrived = false, onArrive = null, landings = 0;
  function callRabbit(done) {
    if (rabbitStart) return;
    rabbitStart = performance.now(); onArrive = done;
    camGoal = clamp(.6 * WW - W / 2, 0, WW - W);
  }
  // k runs from 0 (far away) to 1 (in front of her), measured along the road
  function pinkAt(k) {
    const [px, py] = along(k * lengths[lengths.length - 1]);
    const tall = WW * 9 / 16, size = H * depth(py);
    return { x: px / 1536 * WW - cam, y: H - tall + py / 864 * tall, s: size / 80, tall: size };
  }
  // something is coming: a warm glow bobbing between the trunks, and leaves shaken loose
  function stirring(t, age) {
    const far = pinkAt(0), k = clamp(age / STIR, 0, 1);
    halo(far.x + Math.sin(age / 130) * 9, far.y - H * .03 - Math.abs(Math.sin(age / 210)) * 14, H * (.03 + .06 * k), "255,170,205", .55 * Math.sin(k * Math.PI * .5));
    for (let i = 0; i < 26; i++) {
      const life = (age / 900 + i * .137) % 1;
      if (age < i * 70) continue;
      const side = i % 2 ? 1 : -1;
      ctx.globalAlpha = (1 - life) * (age < STIR + 1200 ? 1 : 0);
      ellipse(far.x + side * life * (20 + i * 3) * S, far.y - H * .05 - Math.sin(life * Math.PI) * 38 * S + life * 30 * S, 4.5 * S, 2 * S, lit(i % 3 ? "#8fbf3f" : "#d2df6a"), i + t / 180);
      ctx.fillStyle = "#fff2c4"; ctx.fillRect(far.x + Math.cos(i * 2.4) * life * 60 * S, far.y - H * .04 + Math.sin(i * 2.4) * life * 34 * S, 2.5, 2.5);
    }
    ctx.globalAlpha = 1;
  }
  function drawRabbit(t) {
    if (!rabbitStart) return;
    const age = t - rabbitStart;
    if (!rabbitArrived) stirring(t, age);
    if (age < STIR - 700) return;
    const ms = age - STIR, done = Math.floor(Math.max(0, ms) / HOP);
    let p = pinkAt(1), pose = { air: 0, squash: Math.sin(t / 400) * .014, tilt: Math.sin(t / 900) * .025 };
    if (!rabbitArrived) {
      if (ms < 0) p = pinkAt(0);
      else if (done < HOPS) {
        const step = hopAt(ms), d = lerp(STOPS[done], STOPS[done + 1], step.travel);
        p = pinkAt(d / lengths[lengths.length - 1]); pose = { ...step, tilt: 0 };
        if (step.travel === 1 && landings === done) { landings++; tone(190 - done / HOPS * 60, 0, .12, .012 + done / HOPS * .05, .005, 70); }
      } else { rabbitArrived = true; if (onArrive) onArrive(); }
    } else {
      // while waiting for her it gives an eager little bounce now and then
      const beat = t % 4200;
      if (beat < HOP) pose = { ...hopAt(beat), tilt: 0 };
    }
    const tap = t - (jumps.rabbit || -1e6);
    if (tap < 560) pose = { air: Math.max(.001, tap / 560), squash: 0, tilt: 0 };
    ctx.globalAlpha = clamp((age - (STIR - 700)) / 700, 0, 1);
    halo(p.x, p.y - p.tall * .5, p.tall * .95, "255,185,215", .2 + .05 * Math.sin(t / 500));
    bunny(BUNNY.front, p.x, p.y, p.tall, 1, .34, pose.air, pose.squash, pose.tilt);
    ctx.globalAlpha = 1;
  }

  let albumStart = 0, landed = false, onLand = null, dust = [], albumX = 0;
  function dropAlbum(done) {
    if (albumStart) return;
    albumStart = performance.now(); onLand = done;
    albumX = clamp(.425 * WW, cam + 70, cam + W - 70) / WW; // to the left of the path
  }
  const albumAt = () => ({ x: albumX * WW - cam, y: Y(.868) });
  function drawAlbum(t) {
    if (!albumStart) return;
    const p = albumAt(), age = (t - albumStart) / 1000;
    let y = -90 + 900 * age * age, angle = age * 5;
    const hitAt = Math.sqrt((p.y + 90) / 900);
    if (age >= hitAt) {
      const after = age - hitAt;
      const bounce = after < 1.1 ? Math.abs(Math.sin(after * 8.5)) * 46 * Math.exp(-after * 3.6) : 0;
      y = p.y - bounce; angle = -.09 + (bounce ? Math.sin(after * 17) * .08 : 0);
      if (!landed) {
        landed = true; thud();
        for (let i = 0; i < 30; i++) dust.push({ x: rand(-40, 40), y: 0, vx: rand(-2, 2), vy: rand(-1.6, -.2), life: 1 });
        if (onLand) onLand();
      }
    }
    const s = U * 1.15;
    if (landed) {
      ellipse(p.x, p.y + 4, 52 * s, 9 * s, "rgba(0,0,0,.32)");
      halo(p.x, y - 16 * s, 80 * s, "255,214,120", .26 + .14 * Math.sin(t / 450));
    }
    ctx.save(); ctx.translate(p.x, y - 18 * s); ctx.rotate(angle); ctx.scale(s, s);
    shape("M-46 8L34 16L50 -4L-30 -12Z", "#e9dcc0");
    shape("M-46 8L34 16L34 23L-46 15ZM34 16L50 -4L50 3L34 23Z", "#c9b791");
    shape("M-50 2L30 11L47 -11L-33 -20Z", "#7b2632");
    line("M-41 0L27 8L39 -8L-30 -16Z", "#e0b45c", 1.6);
    line("M-1 -5c-7 -7 -15 2 1 7c18 -1 16 -12 -1 -7", "#f1cd7a", 2);
    ctx.restore();
    for (const d of dust) {
      d.x += d.vx; d.y += d.vy; d.vy += .05; d.life -= .025;
      ctx.globalAlpha = Math.max(0, d.life) * .6; ellipse(p.x + d.x, p.y + d.y, 4, 4, lit("#d9c9a0"));
    }
    ctx.globalAlpha = 1; dust = dust.filter((d) => d.life > 0);
  }

  /* ---------- the pink butterfly with the letter ---------- */
  let messenger = 0, leaving = 0, delivered = false, onDeliver = null;
  function callButterfly(done) {
    if (messenger) return;
    messenger = performance.now(); onDeliver = done;
  }
  const sendButterflyAway = () => { if (messenger && !leaving) leaving = performance.now(); };
  const ease = (k) => k * k * (3 - 2 * k);
  function butterflyAt(t) {
    const k = ease(clamp((t - messenger) / 3800, 0, 1)), out = leaving ? ease(clamp((t - leaving) / 3000, 0, 1)) : 0;
    const x = lerp(lerp(-70, W / 2, k), W + 90, out), y = lerp(lerp(H * .22, H * .52, k), H * .1, out);
    const wild = 1 - k * .75 + out;
    return { x: x + Math.sin(t / 520) * 22 * wild, y: y + Math.sin(t / 260) * 16 * wild + Math.sin(t / 700) * 6, arrived: k >= 1 };
  }
  function drawButterfly(t) {
    if (!messenger) return;
    const p = butterflyAt(t), flap = .3 + .7 * Math.abs(Math.sin(t / (leaving ? 80 : 190))), k = U * 3.2;
    if (leaving && t - leaving > 3000) return;
    halo(p.x, p.y, 95 * U, "255,150,200", .4);
    if (!leaving) {
      // the letter it carries
      const s = U * 1.15, sway = Math.sin(t / 600) * .09;
      ctx.save(); ctx.translate(p.x, p.y + 12 * s); ctx.rotate(sway); ctx.scale(s, s);
      line("M0 0L-16 22M0 0L16 22", "rgba(255,230,240,.8)", .8);
      ctx.fillStyle = "#fff6e6"; ctx.fillRect(-30, 20, 60, 40);
      line("M-30 20L0 43L30 20M-30 60L-8 37M30 60L8 37", "#d9b98a", 1.3);
      shape("M0 38C-9 30 -13 40 0 50C13 40 9 30 0 38Z", "#d6336c");
      ctx.restore();
    }
    queen(p.x, p.y - 8 * U, k, flap, Math.sin(t / 900) * .14, t);
    if (p.arrived && !delivered) { delivered = true; if (onDeliver) onDeliver(); }
  }

  // Where the firecracker lighters stand, in screen places.
  function spot() {
    const at = (x, y, size) => ({ x: W * x, y: Y(y), s: S * size });
    return { left: mob[0] ? screenOf(mob[0]) : at(.3, .9, 1), right: mob[1] ? screenOf(mob[1]) : at(.7, .9, 1), rabbit: rabbitArrived ? pinkAt(1) : at(.5, .95, 1) };
  }

  /* ---------- midnight: firecrackers and the message in the sky ---------- */
  let party = 0, rockets = [], sparks = [], text = [], sticks = [], textSize = 100, burstDone = [false, false];
  // one great shell for each line of the message: when it goes up (seconds after midnight)
  const SHELLS = [2.2, 5.6], RISE = 1.3;
  const lineY = (i) => H * .2 + i * textSize * 1.25;
  const COLOURS = ["#ffd66e", "#ff7f9f", "#8fe3ff", "#c9a2ff", "#fff3cf", "#86f7b5", "#ff9a52"];

  function burst(x, y, n, speed, colour = COLOURS[Math.random() * COLOURS.length | 0], size = 1.7) {
    for (let i = 0; i < n; i++) {
      const a = rand(0, TAU), v = (i % 3 ? rand(.82, 1) : rand(.2, .8)) * speed;
      sparks.push({ x, y, px: x, py: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, fade: rand(.009, .018), colour, size });
    }
  }

  function buildText() {
    const off = document.createElement("canvas");
    off.width = W; off.height = H;
    const o = off.getContext("2d");
    const lines = [window.heroName || "Nico Robin", "I love you"];
    const font = (s) => `700 ${s}px "Dancing Script", "Segoe Script", cursive`;
    o.font = font(100);
    const size = Math.min(150, H * .11, 100 * W * .9 / Math.max(...lines.map((l) => o.measureText(l).width)));
    textSize = size;
    o.font = font(size); o.textAlign = "center"; o.textBaseline = "middle";
    lines.forEach((l, i) => o.fillText(l, W / 2, H * .2 + i * size * 1.25));
    const data = o.getImageData(0, 0, off.width, off.height).data, step = Math.max(3, Math.round(size / 28));
    text = [];
    for (let y = 0; y < H * .6; y += step)
      for (let x = 0; x < off.width; x += step)
        if (data[(y * off.width + x) * 4 + 3] > 130)
          {
          const line = y > H * .2 + size * .62 ? 1 : 0, shown = burstDone[line];
          text.push({ tx: x, ty: y, x, y, vx: 0, vy: 0, on: shown, p: rand(0, TAU), line });
        }
  }

  function fireworks(t) {
    if (!party) return;
    const age = (t - party) / 1000, p = spot();
    // rockets far away over the mountains
    if (Math.random() < (age < 40 ? .15 : .04))
      rockets.push({ x: rand(W * .08, W * .92), y: H * .46, top: rand(H * .05, H * .34), far: Math.random() < .5 });
    for (const r of rockets) {
      r.y -= r.far ? 2.6 : 3.6;
      ctx.fillStyle = "rgba(255,231,173,.75)"; ctx.fillRect(r.x, r.y, 1.2, 5);
      if (r.y <= r.top) {
        r.done = true;
        burst(r.x, r.y, r.far ? 30 : 48, r.far ? 1.2 : 1.9, undefined, r.far ? .8 : 1.1);
        bang(r.far ? .025 : .05);
      }
    }
    rockets = rockets.filter((r) => !r.done);
    // crackers lit by the animals
    for (const s of sticks) {
      const a = p[s.who], x = a.x + s.dx * U, y = a.y + 4;
      ctx.fillStyle = "#c8343d"; ctx.fillRect(x - 4 * U, y - 18 * U, 8 * U, 18 * U);
      ctx.fillStyle = "#f3d27a"; ctx.fillRect(x - 4 * U, y - 12 * U, 8 * U, 3 * U);
      if (age > 1 && age < 45) {
        halo(x, y - 24 * U, 34 * U, "255,190,80", .55);
        for (let i = 0; i < 3; i++)
          sparks.push({ x, y: y - 20 * U, px: x, py: y - 20 * U, vx: rand(-1.5, 1.5), vy: rand(-6.5, -2.5), life: .7, fade: .02, colour: COLOURS[i ? 0 : 4], size: 1.4 });
      }
    }
    ctx.globalCompositeOperation = "lighter";
    for (const k of sparks) {
      k.px = k.x; k.py = k.y; k.x += k.vx; k.y += k.vy; k.vx *= .975; k.vy = k.vy * .975 + .05; k.life -= k.fade;
      ctx.globalAlpha = Math.max(0, k.life); ctx.strokeStyle = k.colour; ctx.lineWidth = k.size;
      ctx.beginPath(); ctx.moveTo(k.px - k.vx * 2.5, k.py - k.vy * 2.5); ctx.lineTo(k.x, k.y); ctx.stroke();
    }
    sparks = sparks.filter((k) => k.life > 0);
    SHELLS.forEach((when, i) => {
      const k = (age - when) / RISE, x = W / 2, top = lineY(i);
      if (k < 0 || burstDone[i]) return;
      if (k < 1) {
        // the great shell climbing, trailing gold
        const y = lerp(H * .46, top, 1 - (1 - k) * (1 - k));
        halo(x, y, 26, "255,225,150", .9);
        ctx.fillStyle = "#fff6d0"; ctx.globalAlpha = 1; ctx.fillRect(x - 2, y - 6, 4, 12);
        for (let n = 0; n < 3; n++) sparks.push({ x, y, px: x, py: y, vx: rand(-.7, .7), vy: rand(.5, 2.5), life: .8, fade: .03, colour: "#ffd66e", size: 1.6 });
        return;
      }
      burstDone[i] = true;
      const colour = i ? "#ff8fae" : "#ffdf8a";
      burst(x, top, 90, 4, colour, 1.3); burst(x, top, 40, 2.2, "#fff3cf", 1); bang(.09);
      for (const d of text) if (d.line === i) {
        const a = rand(0, TAU), v = rand(3, 15);
        Object.assign(d, { x, y: top, vx: Math.cos(a) * v, vy: Math.sin(a) * v, on: true });
      }
    });
    // the sparks of each blast gather into the words
    for (const d of text) {
      if (!d.on) continue;
      d.vx = (d.vx + (d.tx - d.x) * .009) * .87; d.vy = (d.vy + (d.ty - d.y) * .009) * .87;
      d.x += d.vx; d.y += d.vy;
      const twinkle = .5 + .5 * Math.sin(t / 220 + d.p);
      ctx.globalAlpha = .75 + .25 * twinkle;
      ctx.fillStyle = d.line ? "#ff8fae" : "#ffdf8a";
      ctx.fillRect(d.x - 1.4, d.y - 1.4, 3, 3);
      if (twinkle > .97) { ctx.fillStyle = "#fff"; ctx.fillRect(d.x - 3, d.y - .5, 7, 1); ctx.fillRect(d.x - .5, d.y - 3, 1, 7); }
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over";
  }

  function celebrate() {
    party = performance.now(); forceNight = 1; readClock(); burstDone = [false, false]; buildText();
    sticks = [{ who: "left", dx: 30 }, { who: "right", dx: -30 }, { who: "rabbit", dx: 56 }];
    if (!rabbitStart) callRabbit();
    gather();
    mob.forEach((m, i) => setTimeout(() => (m.jumped = performance.now()), 600 + i * 180));
  }

  /* ---------- sounds ---------- */
  let audio, master, on = true, beat = 0, noise;
  function tone(freq, when, length, volume, attack = .05, end) {
    if (!audio || !on) return;
    const o = audio.createOscillator(), g = audio.createGain(), at = audio.currentTime + when;
    o.frequency.setValueAtTime(freq, at);
    if (end) o.frequency.exponentialRampToValueAtTime(end, at + length * .8);
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(volume, at + attack);
    g.gain.exponentialRampToValueAtTime(.0001, at + length);
    o.connect(g).connect(master); o.start(at); o.stop(at + length + .1);
  }
  function crack(volume, length, cutoff) {
    if (!audio || !on) return;
    const source = audio.createBufferSource(), filter = audio.createBiquadFilter(), g = audio.createGain();
    source.buffer = noise; filter.type = "lowpass"; filter.frequency.value = cutoff;
    g.gain.setValueAtTime(volume, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(.0001, audio.currentTime + length);
    source.connect(filter).connect(g).connect(master); source.start(0, rand(0, 1)); source.stop(audio.currentTime + length);
  }
  const bang = (v) => { crack(v * 1.6, .8, 700); tone(rand(55, 85), 0, .5, v, .005); };
  const thud = () => { crack(.25, .3, 300); tone(90, 0, .4, .12, .005, 50); };
  const chirp = () => { const base = rand(2200, 3300); for (let i = 0; i < 3; i++) tone(base, i * .13, .11, .02, .02, base * 1.3); };
  const chime = () => [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, i * .16, 3, .07, .02));

  function startSound() {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx || audio) return;
    audio = new Ctx();
    master = audio.createGain(); master.connect(audio.destination);
    noise = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const melody = [392, 523.25, 587.33, 659.25, 587.33, 523.25, 440, 0, 523.25, 659.25, 783.99, 659.25, 587.33, 523.25, 587.33, 0];
    const bass = [130.8, 110, 174.6, 146.8];
    setInterval(() => {
      const note = melody[beat % melody.length];
      if (note) tone(note, 0, 2.8, .035, .04);
      if (beat % 4 === 0) { const root = bass[(beat / 4) % 4]; tone(root, 0, 4, .03, 1.3); tone(root * 1.5, 0, 4, .018, 1.5); }
      if (light.stars < .4 && Math.random() < .25) chirp();
      if (light.stars > .4 && Math.random() < .35) for (let i = 0; i < 4; i++) tone(4300, i * .07, .05, .006, .01); // crickets
      beat++;
    }, 780);
  }
  const toggleSound = () => { on = !on; if (audio) master.gain.value = on ? 1 : 0; return on; };

  // At midnight two rabbits come forward to light their crackers.
  function gather() {
    camGoal = null;
    cam = clamp(.56 * WW - W / 2, 0, WW - W);
    [[mob[0], 722, 796, 1], [mob[1], 868, 816, -1]].forEach(([a, px, py, dir]) =>
      Object.assign(a, { x: spotX(px), y: spotY(py), dir, act: null, forever: true }));
  }

  /* ---------- touching things and looking around ---------- */
  function hit(x, y) {
    const near = (cx, cy, r) => Math.hypot(x - cx, y - cy) < r;
    if (delivered && !leaving) { const p = butterflyAt(performance.now()); if (near(p.x, p.y + 30 * U, 70 * U)) return "letter"; }
    if (landed) { const p = albumAt(); if (near(p.x, p.y - 18 * U, 62 * U)) return "album"; }
    if (rabbitArrived) { const p = pinkAt(1); if (near(p.x, p.y - 40 * p.s, 60 * p.s)) return "rabbit"; }
    for (let i = mob.length - 1; i >= 0; i--) {
      const p = screenOf(mob[i]);
      if (near(p.x, p.y - 35 * p.s, 50 * p.s)) return "animal:" + i;
    }
    const wx = (x + cam) / WW;
    if (wx > .79 && y > Y(.3) && y < Y(.75)) return "garden";
    return null;
  }
  function jump(name) {
    if (name === "rabbit") jumps.rabbit = performance.now();
    else if (name.startsWith("animal:")) {
      const a = mob[+name.slice(7)];
      a.jumped = performance.now();
    }
    chirp();
  }

  canvas.addEventListener("pointerdown", (e) => { drag = { x: e.clientX, cam }; moved = 0; camGoal = null; lastTouch = performance.now(); canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener("pointermove", (e) => {
    if (!drag) return;
    moved = Math.max(moved, Math.abs(e.clientX - drag.x));
    cam = clamp(drag.cam + drag.x - e.clientX, 0, WW - W);
    lastTouch = performance.now();
  });
  ["pointerup", "pointercancel"].forEach((n) => canvas.addEventListener(n, () => (drag = null)));
  canvas.addEventListener("wheel", (e) => { camGoal = null; cam = clamp(cam + e.deltaX + e.deltaY, 0, WW - W); lastTouch = performance.now(); }, { passive: true });
  addEventListener("keydown", (e) => {
    const step = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0;
    if (step && !document.querySelector("dialog[open]")) { camGoal = clamp(cam + step * W * .4, 0, WW - W); lastTouch = performance.now(); }
  });
  const dragged = () => moved > 8;

  function frame(t) {
    readClock();
    // glide to whatever matters, otherwise wander slowly when nobody is touching
    if (camGoal !== null) { cam = lerp(cam, camGoal, .035); if (Math.abs(cam - camGoal) < 1) camGoal = null; }
    else if (!drag && !party && !rabbitStart && !albumStart && t - lastTouch > 6000) {
      cam += .25 * tour; if (cam <= 0 || cam >= WW - W) tour *= -1;
      cam = clamp(cam, 0, WW - W);
    }
    relight();
    strip(shown.back);
    sunbeams(t); birds(t);
    animals(t);
    drawAlbum(t);
    drawRabbit(t);
    bugs(t);
    butterflies(t);
    atmosphere(t);
    // a darker sky behind the midnight message
    if (party) { const dusk = ctx.createLinearGradient(0, 0, 0, H * .65); dusk.addColorStop(0, "rgba(2,6,20,.7)"); dusk.addColorStop(1, "rgba(2,6,20,0)"); ctx.fillStyle = dusk; ctx.fillRect(0, 0, W, H * .65); }
    fireworks(t);
    drawButterfly(t);
    requestAnimationFrame(frame);
  }

  const start = () => { addEventListener("resize", resize); resize(); requestAnimationFrame(frame); };
  return { start, startSound, toggleSound, dropAlbum, callRabbit, callButterfly, sendButterflyAway, celebrate, hit, jump, chime, dragged };
})();
