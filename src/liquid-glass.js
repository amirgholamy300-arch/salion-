import { supabase } from "./lib/supabaseClient.js";

(() => {
  /* ===================== تنظیمات (فقط همین بخش) ===================== */
  const CONTACT = { phone: "09010508174", instagram: "mohsengholami.84", rubika: "newface" };
  const ADMIN_PASSWORD = "MNewface2284";   // همان رمز برنامه‌ی اصلی (src/App.jsx)

  /* ===================== ابزارها ===================== */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const FA = "۰۱۲۳۴۵۶۷۸۹";
  const toFa = (s) => String(s).replace(/\d/g, (d) => FA[d]);
  const toEn = (s) => String(s).replace(/[۰-۹]/g, (d) => FA.indexOf(d));

  const ICONS = {
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18M12 13v5M9.5 15.5h5"/>',
    scissors: '<circle cx="6" cy="6" r="3"/><path d="M8.12 8.12 12 12"/><path d="M20 4 8.12 15.88"/><circle cx="6" cy="18" r="3"/><path d="M14.8 14.8 20 20"/>',
    down: '<path d="m6 9 6 6 6-6"/>',
    left: '<path d="m15 18-6-6 6-6"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
    lock: '<rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    trash: '<path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    phone: '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>',
    insta: '<rect width="20" height="20" x="2" y="2" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><path d="M17.5 6.5h.01"/>',
    chat: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>',
  };
  const ic = (n) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>`;
  const fillIcons = (root = document) => $$("[data-ic]", root).forEach((el) => { el.insertAdjacentHTML("afterbegin", ic(el.dataset.ic)); el.removeAttribute("data-ic"); });

  /* ===================== موتور شکست نور (بدون blur) =====================
     برای هر المان یک «نقشه‌ی جابجایی» می‌سازیم: لبه‌ها پیکسل‌های پس‌زمینه را
     از داخل می‌کشند (مثل لنز محدب). با backdrop-filter: url(#id) اعمال می‌شود.
     فقط مرورگرهای Chromium این را پشتیبانی می‌کنند؛ جاهای دیگر شیشه‌ی
     شفافِ بدون شکست نور می‌بینی (باز هم بدون blur). */
  const NS = "http://www.w3.org/2000/svg";
  const XL = "http://www.w3.org/1999/xlink";
  const defs = $("#defs");
  const cache = new Map();

  function makeMap(w, h, r, bezel) {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    const g = c.getContext("2d");
    const img = g.createImageData(w, h), d = img.data;
    r = Math.min(r, w / 2, h / 2);
    bezel = Math.min(bezel, Math.min(w, h) / 2);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const px = x + .5, py = y + .5;
        const qx = Math.abs(px - w / 2) - (w / 2 - r), qy = Math.abs(py - h / 2) - (h / 2 - r);
        const ox = Math.max(qx, 0), oy = Math.max(qy, 0);
        const sd = Math.hypot(ox, oy) + Math.min(Math.max(qx, qy), 0) - r;
        const depth = -sd;
        let R = 128, G = 128;
        if (depth > 0 && depth < bezel) {
          let nx, ny;
          if (qx > 0 || qy > 0) {
            nx = ox * Math.sign(px - w / 2); ny = oy * Math.sign(py - h / 2);
            const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
          } else if (qx > qy) { nx = Math.sign(px - w / 2); ny = 0; }
          else { nx = 0; ny = Math.sign(py - h / 2); }
          const mag = Math.pow(1 - depth / bezel, 2.2);
          R = 128 - nx * mag * 127;
          G = 128 - ny * mag * 127;
        }
        const i = (y * w + x) * 4;
        d[i] = R; d[i + 1] = G; d[i + 2] = 128; d[i + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    return c.toDataURL("image/png");
  }

  function getFilter(w, h, r, bezel, scale) {
    const key = [w, h, r, bezel, scale].join("_");
    if (cache.has(key)) return cache.get(key);
    if (cache.size > 90) { const k = cache.keys().next().value; const old = $("#" + cache.get(k), defs); if (old) old.remove(); cache.delete(k); }
    const id = "lg" + (getFilter.n = (getFilter.n || 0) + 1);
    const f = document.createElementNS(NS, "filter");
    f.setAttribute("id", id);
    f.setAttribute("filterUnits", "userSpaceOnUse");
    f.setAttribute("x", 0); f.setAttribute("y", 0); f.setAttribute("width", w); f.setAttribute("height", h);
    f.setAttribute("color-interpolation-filters", "sRGB");
    const im = document.createElementNS(NS, "feImage");
    const url = makeMap(w, h, r, bezel);
    im.setAttribute("href", url); im.setAttributeNS(XL, "xlink:href", url);
    im.setAttribute("x", 0); im.setAttribute("y", 0); im.setAttribute("width", w); im.setAttribute("height", h);
    im.setAttribute("preserveAspectRatio", "none"); im.setAttribute("result", "map");
    const disp = document.createElementNS(NS, "feDisplacementMap");
    disp.setAttribute("in", "SourceGraphic"); disp.setAttribute("in2", "map");
    disp.setAttribute("scale", scale); disp.setAttribute("xChannelSelector", "R"); disp.setAttribute("yChannelSelector", "G");
    disp.setAttribute("result", "d");
    const sat = document.createElementNS(NS, "feColorMatrix");
    sat.setAttribute("in", "d"); sat.setAttribute("type", "saturate"); sat.setAttribute("values", "1.35");
    f.append(im, disp, sat);
    defs.appendChild(f);
    cache.set(key, id);
    return id;
  }

  const ro = new ResizeObserver((es) => es.forEach((e) => applyGlass(e.target)));
  function applyGlass(el) {
    const o = el._g; if (!o) return;
    const w = Math.round(el.offsetWidth), h = Math.round(el.offsetHeight);
    if (!w || !h || (el._gw === w && el._gh === h)) return;
    el._gw = w; el._gh = h;
    const r = o.r === "full" ? Math.min(w, h) / 2 : o.r;
    const id = getFilter(w, h, r, o.bezel, o.scale);
    const v = `url(#${id})`;
    el.style.backdropFilter = v;
    el.style.webkitBackdropFilter = v;
  }
  function glassify(el) {
    if (el._g || !el.dataset.g) return;
    const [r, bezel, scale] = el.dataset.g.split(",");
    el._g = { r: r === "full" ? "full" : +r, bezel: +bezel, scale: +scale };
    ro.observe(el);
    applyGlass(el);
  }
  const scan = (root = document) => $$("[data-g]", root).forEach(glassify);

  /* ===================== داده (Supabase، همان جدول‌های برنامه‌ی اصلی) ===================== */
  const S = { bookings: [], disabled: false, total: 0, visits: 0, loaded: false };
  const rowToBooking = (r) => ({ id: r.id, dateKey: r.date_key, dateDisplay: r.date_display, weekday: r.weekday, time: r.time, name: r.name, phone: r.phone });
  const setDbError = (on) => $("#dberr").classList.toggle("on", !!on);

  async function fetchBookings() {
    const { data, error } = await supabase.from("bookings").select("*")
      .order("date_key", { ascending: true }).order("time", { ascending: true });
    if (error || !data) { setDbError(true); return null; }
    S.bookings = data.map(rowToBooking);
    setDbError(false);
    return S.bookings;
  }
  async function fetchStats() {
    const { data } = await supabase.from("stats").select("*").eq("id", 1).single();
    if (data) { S.total = data.total_bookings; S.visits = data.visit_count; }
  }

  /* ===================== تقویم شمسی (Intl) ===================== */
  const fShort = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { day: "numeric", month: "long" });
  const fFull = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { day: "numeric", month: "long", year: "numeric" });
  const WEEK = ["یک‌شنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنج‌شنبه", "جمعه", "شنبه"];   // دقیقاً مثل برنامه‌ی اصلی
  const fMon = new Intl.DateTimeFormat("en-US-u-ca-persian-nu-latn", { month: "numeric" });
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  function buildDay(off) {
    const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + off);
    return {
      off, key: iso(d), dateObj: d, label: ["امروز", "فردا", "پس‌فردا"][off], weekday: WEEK[d.getDay()],
      short: fShort.format(d), full: fFull.format(d), jm: parseInt(fMon.format(d), 10), closed: d.getDay() === 1,
    };
  }
  const days = [0, 1, 2].map(buildDay);
  const slotList = (jm) => jm <= 6
    ? ["08:00", "09:00", "10:00", "11:00", "12:00", "12:30", "17:00", "18:00", "19:00", "20:00", "21:00"]
    : ["08:00", "09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00", "18:00", "19:00"];
  function slotState(day, t) {
    if (S.bookings.some((b) => b.dateKey === day.key && b.time === t)) return "taken";
    if (day.off === 0) {
      const [h, m] = t.split(":").map(Number), n = new Date();
      if (h * 60 + m <= n.getHours() * 60 + n.getMinutes()) return "past";
    }
    return "free";
  }
  const freeCount = (day) => slotList(day.jm).filter((t) => slotState(day, t) === "free").length;

  /* ===================== منوی کپسولی (فنر + کشیدن) ===================== */
  const SLOT = 124;
  const stage = $("#stage"), strip = $("#strip"), dock = $("#dock"), lens = $("#lens");
  const modes = $$(".mode"), pages = $$(".page"), emblem = $(".emblem");
  let pos = 1, target = 1, vel = 0, sv = 0, press = 0, pressT = 0, drag = null, pre = null, raf = 0, last = 0, suppress = false, curTab = 1;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  function render() {
    const W = stage.clientWidth;
    strip.style.transform = `translate3d(${-pos * W}px,0,0)`;
    emblem.style.setProperty("--ex", (1 - pos) * W + "px");
    modes.forEach((m, i) => {
      const dd = i - pos, ad = Math.abs(dd);
      m.style.transform = `translate(-50%,-50%) translateX(${dd * SLOT}px) scale(${1 - Math.min(ad, 1) * .15})`;
      m.style.opacity = String(clamp(1 - Math.min(ad, 1.7) * .44, .08, 1));
    });
    pages.forEach((p, i) => { p.style.opacity = String(1 - Math.min(Math.abs(i - pos), 1) * .5); });
    const st = clamp(Math.abs(sv) * .1, 0, .3), s = 1 + press * .13;
    lens.style.transform = `scale(${(1 + st) * s},${(1 - st * .55) * s})`;
  }
  function tick(t) {
    const dt = Math.min(.033, (t - last) / 1000 || .016); last = t;
    press += (pressT - press) * Math.min(1, dt * 16);
    if (!drag) {
      const k = reduce ? 900 : 230, c = reduce ? 60 : 27;
      vel += (k * (target - pos) - c * vel) * dt;
      pos += vel * dt; sv = vel;
    }
    render();
    const settled = !drag && Math.abs(target - pos) < .0008 && Math.abs(vel) < .002 && Math.abs(pressT - press) < .004;
    if (settled) { pos = target; vel = 0; sv = 0; press = pressT; render(); raf = 0; }
    else raf = requestAnimationFrame(tick);
  }
  const kick = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };

  function beginDrag(e, fromDock) {
    drag = { x: e.clientX, p: pos, moved: false, fromDock, px: pos, pt: performance.now(), id: e.pointerId };
    pressT = 1; sv = 0; vel = 0; kick();
  }
  function moveDrag(e) {
    const dx = e.clientX - drag.x;
    if (Math.abs(dx) > 5) drag.moved = true;
    const unit = drag.fromDock ? SLOT : stage.clientWidth;
    pos = clamp(drag.p - dx / unit, -.25, 2.25);
    const now = performance.now(), dts = Math.max(.008, (now - drag.pt) / 1000);
    sv = sv * .6 + ((pos - drag.px) / dts) * .4;
    drag.px = pos; drag.pt = now;
  }
  function endDrag(e, cancelled) {
    if (!drag) return;
    const d = drag; drag = null; pressT = 0;
    let idx;
    if (d.fromDock && !d.moved && !cancelled) {
      const r = dock.getBoundingClientRect();
      idx = clamp(Math.round(pos + (e.clientX - (r.left + r.width / 2)) / SLOT), 0, 2);
      sv = 0;
    } else {
      if (performance.now() - d.pt > 90) sv = 0;
      idx = clamp(Math.round(pos + sv * .18), 0, 2);
    }
    vel = sv; target = idx; setTab(idx);
    if (d.moved) { suppress = true; setTimeout(() => { suppress = false; }, 60); }
    kick();
  }

  dock.addEventListener("pointerdown", (e) => { if (e.button > 0) return; dock.setPointerCapture(e.pointerId); beginDrag(e, true); });
  dock.addEventListener("pointermove", (e) => { if (drag && drag.fromDock) moveDrag(e); });
  dock.addEventListener("pointerup", (e) => endDrag(e, false));
  dock.addEventListener("pointercancel", (e) => endDrag(e, true));

  stage.addEventListener("pointerdown", (e) => { if (e.button > 0 || drag) return; pre = { x: e.clientX, y: e.clientY, id: e.pointerId }; });
  stage.addEventListener("pointermove", (e) => {
    if (drag && !drag.fromDock) { moveDrag(e); return; }
    if (!pre || drag) return;
    const dx = e.clientX - pre.x, dy = e.clientY - pre.y;
    if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      stage.setPointerCapture(e.pointerId);
      beginDrag({ clientX: e.clientX, pointerId: e.pointerId }, false);
      pre = null;
    } else if (Math.abs(dy) > 12) pre = null;
  });
  const stageEnd = (c) => (e) => { pre = null; if (drag && !drag.fromDock) endDrag(e, c); };
  stage.addEventListener("pointerup", stageEnd(false));
  stage.addEventListener("pointercancel", stageEnd(true));
  stage.addEventListener("click", (e) => { if (suppress) { e.stopPropagation(); e.preventDefault(); } }, true);

  modes.forEach((m, i) => m.addEventListener("click", (e) => { if (e.detail === 0) { target = i; setTab(i); kick(); } }));
  addEventListener("resize", () => { render(); });

  let lockTimer = 0;
  function setTab(i) {
    if (i === curTab) return;
    curTab = i;
    modes.forEach((m, k) => m.setAttribute("aria-selected", String(k === i)));
    clearTimeout(lockTimer);
    if (i !== 0) lockTimer = setTimeout(() => { adminIn = false; renderAdminView(); $("#aPw").value = ""; $("#aErr").textContent = ""; }, 700);
  }
  modes.forEach((m, k) => m.setAttribute("aria-selected", String(k === 1)));

  /* ===================== بازشدن از دل المان (FLIP) ===================== */
  const tfFrom = (el, from) => {
    const to = el.getBoundingClientRect(), fr = from.getBoundingClientRect();
    return `translate(${fr.left - to.left}px,${fr.top - to.top}px) scale(${fr.width / to.width},${fr.height / to.height})`;
  };
  async function flipOpen(el, from) {
    el.classList.add("open");
    el.style.transformOrigin = "0 0";
    scan(el);
    const tf = tfFrom(el, from);
    const a = el.animate([{ transform: tf }, { transform: "none" }], { duration: 640, easing: "cubic-bezier(.28,1.26,.42,1)" });
    el.classList.add("shown");
    await a.finished.catch(() => {});
  }
  async function flipClose(el, from) {
    el.classList.remove("shown");
    await sleep(130);
    const tf = tfFrom(el, from);
    const a = el.animate([{ transform: "none" }, { transform: tf }], { duration: 480, easing: "cubic-bezier(.5,0,.2,1)", fill: "forwards" });
    await a.finished.catch(() => {});
    el.classList.remove("open"); a.cancel();
  }

  /* ===================== صفحه‌ی نوبت‌گیری ===================== */
  const daysEl = $("#days"), p1 = $("#p1");
  function renderDays() {
    daysEl.innerHTML = "";
    $("#orb").classList.toggle("off", S.disabled);
    $("#orbTxt").textContent = S.disabled ? "رزرو موقتاً بسته است" : "دریافت نوبت";
    if (!S.loaded) {
      daysEl.innerHTML = `<div class="msg card glass" data-g="30,20,44"><b>در حال بارگذاری…</b><span>لطفاً چند لحظه صبر کنید.</span></div>`;
    } else if (S.disabled) {
      daysEl.innerHTML = `<div class="msg card glass" data-g="30,20,44">${ic("lock")}<b>رزرو موقتاً بسته است</b><span>آرایشگاه فعلاً در دسترس نیست. لطفاً بعداً دوباره سر بزنید.</span></div>`;
    } else {
      days.forEach((d, i) => {
        const full = !d.closed && freeCount(d) === 0;
        const b = document.createElement("button");
        b.type = "button"; b.dataset.i = i; b.dataset.g = "30,20,44";
        b.className = "day glass" + (d.closed ? " closed" : full ? " full" : "");
        b.innerHTML = `<span class="dtxt"><small>${d.label}</small><b>${d.weekday}</b><em>${d.full}</em></span>` +
          (d.closed ? '<span class="badge">تعطیل</span>' : full ? '<span class="badge">پر شده</span>' : `<span class="go glass" data-g="full,16,24">${ic("left")}</span>`);
        b.addEventListener("click", () => openDay(i, b));
        daysEl.appendChild(b);
      });
    }
    fillIcons(daysEl); scan(daysEl);
  }
  const shake = (el) => { el.classList.remove("shake"); void el.offsetWidth; el.classList.add("shake"); setTimeout(() => el.classList.remove("shake"), 450); };
  $("#orb").addEventListener("click", () => {
    if (S.disabled) { shake($("#orb")); return; }
    p1.scrollTo({ top: daysEl.offsetTop - 80, behavior: "smooth" });
  });

  /* ---- پنجره‌ی ساعت‌ها ---- */
  const dayModal = $("#dayModal"), scrim = $("#scrim"), hoursEl = $("#hours");
  let curDay = null, curCard = null, dayBusy = false;
  async function openDay(i, card) {
    const d = days[i];
    if (dayBusy || curDay !== null || S.disabled) return;
    if (d.closed || freeCount(d) === 0) { shake(card); return; }
    dayBusy = true; curDay = i; curCard = card;
    document.body.classList.add("modal-open");
    $("#mLab").textContent = d.label; $("#mWd").textContent = d.weekday; $("#mDt").textContent = d.full;
    renderHours();
    scrim.classList.add("on");
    card.style.visibility = "hidden";
    fetchBookings().then(() => { if (curDay === i && !formOpen) renderHours(); });   // آخرین وضعیت ساعت‌ها از دیتابیس
    await flipOpen(dayModal, card);
    dayBusy = false;
  }
  function renderHours() {
    const d = days[curDay];
    $("#mFree").textContent = toFa(freeCount(d)) + " ساعت خالی";
    hoursEl.innerHTML = "";
    slotList(d.jm).forEach((t) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "h glass"; b.dataset.g = "18,14,22"; b.textContent = toFa(t);
      b.disabled = slotState(d, t) !== "free";
      b.addEventListener("click", () => openForm(b, t));
      hoursEl.appendChild(b);
    });
    scan(hoursEl);
  }
  async function closeDay() {
    if (dayBusy || curDay === null || formOpen) return;
    dayBusy = true;
    scrim.classList.remove("on");
    document.body.classList.remove("modal-open");
    await flipClose(dayModal, curCard);
    curCard.style.visibility = "";
    curDay = null; curCard = null; dayBusy = false;
  }
  scrim.addEventListener("click", closeDay);
  $("#dayX").addEventListener("click", closeDay);

  /* ---- فرم ---- */
  const formModal = $("#formModal"), scrim2 = $("#scrim2"), fName = $("#fName"), fPhone = $("#fPhone"), fErr = $("#fErr"), fGo = $("#fGo");
  let formOpen = false, formChip = null, formTime = null, formBusy = false;
  const validNow = () => fName.value.trim().length > 0 && /^\d{11}$/.test(toEn(fPhone.value).trim());
  async function openForm(chip, t) {
    if (formBusy || formOpen) return;
    formBusy = true; formOpen = true; formChip = chip; formTime = t;
    fName.value = ""; fPhone.value = ""; fErr.textContent = ""; fGo.disabled = true;
    $("#bForm").style.display = ""; $("#okBox").classList.remove("on");
    const d = days[curDay];
    $("#fSub").textContent = `${d.weekday} ${d.short}، ساعت ${toFa(t)}`;
    scrim2.classList.add("on");
    document.body.classList.add("form-open");
    chip.style.visibility = "hidden";
    await flipOpen(formModal, chip);
    formBusy = false;
    fName.focus({ preventScroll: true });
  }
  async function closeForm() {
    if (formBusy || !formOpen) return;
    formBusy = true;
    scrim2.classList.remove("on");
    document.body.classList.remove("form-open");
    await flipClose(formModal, formChip);
    if (formChip) formChip.style.visibility = "";
    formOpen = false; formChip = null; formBusy = false;
  }
  scrim2.addEventListener("click", closeForm);
  [fName, fPhone].forEach((el) => el.addEventListener("input", () => { fErr.textContent = ""; fGo.disabled = !validNow(); }));
  $("#bForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = fName.value.trim(), phone = toEn(fPhone.value).trim();
    if (!name) { fErr.textContent = "نام و نام خانوادگی را وارد کنید."; return; }
    if (!/^\d{11}$/.test(phone)) { fErr.textContent = "شماره تماس باید دقیقاً ۱۱ رقم باشد."; return; }
    if (formBusy) return;
    const d = days[curDay], t = formTime;
    formBusy = true; fGo.disabled = true;
    const again = (msg) => { fErr.textContent = msg; formBusy = false; fGo.disabled = !validNow(); };

    // آخرین وضعیت را از دیتابیس بگیر تا دو نفر یک ساعت را نگیرند
    const fresh = await fetchBookings();
    if (fresh && fresh.some((b) => b.dateKey === d.key && b.time === t)) { again("این ساعت همین الان رزرو شد؛ لطفاً ساعت دیگری انتخاب کنید."); return; }

    const appt = new Date(d.dateObj);
    const [hh, mm] = t.split(":").map(Number);
    appt.setHours(hh, mm, 0, 0);
    const { data, error } = await supabase.from("bookings").insert({
      date_key: d.key, date_display: d.full, weekday: d.weekday, time: t, name, phone, appointment_at: appt.toISOString(),
    }).select().single();
    if (error || !data) { setDbError(true); again("ثبت نوبت با خطا مواجه شد، دوباره تلاش کنید."); return; }
    S.bookings.push(rowToBooking(data));
    $("#okTxt").textContent = `${d.weekday} ${d.short}، ساعت ${toFa(t)} به نام ${name}`;
    $("#bForm").style.display = "none"; $("#okBox").classList.add("on");
    scan(formModal);
    await sleep(1500);
    formBusy = false;
    await closeForm();
    await sleep(100);
    await closeDay();
    renderDays(); renderAdminView();
    toast(`نوبت شما برای ${d.weekday} ${d.short}، ساعت ${toFa(t)} ثبت شد`);
  });

  /* ===================== ادمین ===================== */
  let adminIn = false;
  function renderAdminView() {
    $("#adminGate").hidden = adminIn;
    $("#adminPanel").hidden = !adminIn;
    if (!adminIn) return;
    const sw = $("#sw");
    sw.classList.toggle("on", S.disabled); sw.setAttribute("aria-checked", String(S.disabled));
    $("#swTxt").textContent = S.disabled ? "الان رزرو برای مشتری‌ها بسته است" : "الان رزرو برای مشتری‌ها باز است";
    $("#stTotal").textContent = "مجموع نوبت‌های ثبت‌شده از ابتدا: " + toFa(S.total);
    $("#stVisit").textContent = "تعداد کل بازدیدها: " + toFa(S.visits);
    const list = [...S.bookings].sort((a, b) => a.dateKey.localeCompare(b.dateKey) || a.time.localeCompare(b.time));
    const box = $("#adminList"); box.innerHTML = "";
    $("#listH").textContent = list.length ? `نوبت‌های ثبت‌شده (${toFa(list.length)})` : "";
    if (!list.length) box.innerHTML = '<p class="none">هنوز نوبتی ثبت نشده است.</p>';
    list.forEach((b) => {
      const today = b.dateKey === days[0].key;
      const r = document.createElement("div");
      r.className = "row glass" + (today ? " today" : ""); r.dataset.g = "24,16,30";
      r.innerHTML = `<div><b></b><small></small></div><button class="del glass" data-g="full,14,20" type="button" aria-label="حذف نوبت">${ic("trash")}</button>`;
      $("b", r).textContent = b.name + (today ? " (امروز)" : "");
      $("small", r).textContent = `${b.weekday} ${b.dateDisplay}، ساعت ${toFa(b.time)}، ${toFa(b.phone)}`;
      $(".del", r).addEventListener("click", async () => {
        const { error } = await supabase.from("bookings").delete().eq("id", b.id);
        if (error) { setDbError(true); return; }
        S.bookings = S.bookings.filter((x) => x.id !== b.id);
        renderAdminView(); renderDays();
      });
      box.appendChild(r);
    });
    scan($("#adminPanel"));
  }
  $("#aForm").addEventListener("submit", (e) => {
    e.preventDefault();
    if (toEn($("#aPw").value).trim() === ADMIN_PASSWORD) {
      adminIn = true; $("#aPw").value = ""; $("#aErr").textContent = "";
      renderAdminView();
      adminSync();
    } else $("#aErr").textContent = "رمز اشتباه است.";
  });
  async function adminSync() {
    await fetchBookings();
    const pastIds = S.bookings.filter((b) => b.dateKey < days[0].key).map((b) => b.id);   // نوبت‌های گذشته خودکار پاک می‌شوند
    if (pastIds.length) {
      const { error } = await supabase.from("bookings").delete().in("id", pastIds);
      if (!error) S.bookings = S.bookings.filter((b) => !pastIds.includes(b.id));
    }
    await fetchStats();
    if (adminIn) renderAdminView();
    renderDays();
  }
  $("#aPw").addEventListener("input", () => { $("#aErr").textContent = ""; });
  $("#sw").addEventListener("click", async () => {
    const next = !S.disabled;
    S.disabled = next; renderAdminView(); renderDays();
    const { error } = await supabase.from("settings").update({ booking_disabled: next }).eq("id", 1);
    if (error) { S.disabled = !next; setDbError(true); renderAdminView(); renderDays(); }
  });

  /* ===================== تماس ===================== */
  $("#cPhone").href = "tel:" + CONTACT.phone; $("#cPhoneT").textContent = toFa(CONTACT.phone);
  $("#cInsta").href = "https://instagram.com/" + CONTACT.instagram; $("#cInstaT").innerHTML = "<bdi>@" + CONTACT.instagram + "</bdi>";
  $("#cRub").href = "https://rubika.ir/" + CONTACT.rubika; $("#cRubT").innerHTML = "<bdi>@" + CONTACT.rubika + "</bdi>";

  /* ===================== پیام شناور ===================== */
  let tT = 0;
  function toast(msg) {
    const t = $("#toast"); t.textContent = msg; t.classList.add("on");
    clearTimeout(tT); tT = setTimeout(() => t.classList.remove("on"), 4200);
  }

  /* ===================== کیبورد ===================== */
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { if (formOpen) closeForm(); else if (curDay !== null) closeDay(); else { target = 1; setTab(1); kick(); } return; }
    if (curDay !== null || formOpen || /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
    if (e.key === "ArrowLeft") { target = clamp(target - 1, 0, 2); setTab(target); kick(); }
    if (e.key === "ArrowRight") { target = clamp(target + 1, 0, 2); setTab(target); kick(); }
  });

  /* ===================== شروع ===================== */
  fillIcons(); renderDays(); renderAdminView(); scan(); render();
  (async function init() {
    await fetchBookings();
    const { data: s, error: sErr } = await supabase.from("settings").select("*").eq("id", 1).single();
    if (!sErr && s) S.disabled = !!s.booking_disabled;
    if (sErr) setDbError(true);
    await fetchStats();
    const { data: v, error: vErr } = await supabase.rpc("increment_visit_count");   // شمارنده‌ی بازدید
    if (!vErr && typeof v === "number") S.visits = v;
    S.loaded = true;
    renderDays(); renderAdminView();
  })();
  document.fonts && document.fonts.ready.then(() => { $$("[data-g]").forEach((el) => { el._gw = 0; applyGlass(el); }); });
})();
