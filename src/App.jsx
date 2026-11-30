import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { flushSync } from "react-dom";
import { supabase } from "./lib/supabaseClient";

/* ============================================================
   تنظیمات قابل تغییر (فقط همین بخش را ویرایش کن)
   ============================================================ */
const CONTACT = {
  phone: "09010508174",
  instagram: "mohsengholami.84",
  rubika: "newface",
};
const ADMIN_PASSWORD = "MNewface2284";

// عکس پشت دایره‌ی اول صفحه: یکی از این فایل‌ها را داخل پوشه‌ی public آپلود کن
// (emblem.jpg یا emblem.png یا emblem.webp). اگر چیزی آپلود نکنی، طرح قیچی و شانه نشان داده می‌شود.
const EMBLEM_FILES = ["/emblem.jpg", "/emblem.jpeg", "/emblem.webp", "/emblem.png", "/emblem.svg"];
const EMBLEM_BLUR = 7;        // میزان تاری عکس (پیکسل)
const EMBLEM_OPACITY = 0.5;   // شفافیت عکس (بین ۰ و ۱)

/* ---------------- helpers ---------------- */
const FA = "۰۱۲۳۴۵۶۷۸۹";
const toFa = (s) => String(s).replace(/\d/g, (d) => FA[d]);
const toEn = (s) => String(s).replace(/[۰-۹]/g, (d) => String(FA.indexOf(d)));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const nextFrame = () => new Promise((r) => requestAnimationFrame(() => r()));
const DVH = typeof CSS !== "undefined" && CSS.supports && CSS.supports("height", "100dvh") ? "100dvh" : "100vh";

/* ---------------- Jalali calendar ---------------- */
const div = (a, b) => ~~(a / b);
const mod = (a, b) => a - ~~(a / b) * b;
function g2d(gy, gm, gd) {
  let d = div((gy + div(gm - 8, 6) + 100100) * 1461, 4) + div(153 * mod(gm + 9, 12) + 2, 5) + gd - 34840408;
  d = d - div(div(gy + 100100 + div(gm - 8, 6), 100) * 3, 4) + 752;
  return d;
}
function jalCal(jy) {
  const br = [-61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097, 2192, 2262, 2324, 2394, 2456, 3178];
  const gy = jy + 621;
  let leapJ = -14, jp = br[0], jm, jump, n, i = 1;
  for (; i < br.length; i++) {
    jm = br[i]; jump = jm - jp;
    if (jy < jm) break;
    leapJ += div(jump, 33) * 8 + div(mod(jump, 33), 4); jp = jm;
  }
  n = jy - jp;
  leapJ += div(n, 33) * 8 + div(mod(n, 33) + 3, 4);
  if (mod(jump, 33) === 4 && jump - n === 4) leapJ += 1;
  const leapG = div(gy, 4) - div((div(gy, 100) + 1) * 3, 4) - 150;
  const march = 20 + leapJ - leapG;
  if (jump - n < 6) n = n - jump + div(jump + 4, 33) * 33;
  let leap = mod(mod(n + 1, 33) - 1, 4);
  if (leap === -1) leap = 4;
  return { leap, gy, march };
}
function d2gy(jdn) {
  let j = 4 * jdn + 139361631;
  j = j + div(div(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908;
  const i = div(mod(j, 1461), 4) * 5 + 308;
  const gm = mod(div(i, 153), 12) + 1;
  return div(j, 1461) - 100100 + div(8 - gm, 6);
}
function toJalaali(gy, gm, gd) {
  const jdn = g2d(gy, gm, gd);
  let jy = d2gy(jdn) - 621;
  const r = jalCal(jy);
  const jdn1f = g2d(r.gy, 3, r.march);
  let k = jdn - jdn1f, jm, jd;
  if (k >= 0) {
    if (k <= 185) { jm = 1 + div(k, 31); jd = mod(k, 31) + 1; return { jy, jm, jd }; }
    k -= 186;
  } else { jy -= 1; k += 179; if (r.leap === 1) k += 1; }
  jm = 7 + div(k, 30); jd = mod(k, 30) + 1;
  return { jy, jm, jd };
}
const MONTHS = ["فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور", "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"];
const WEEK = ["یک‌شنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنج‌شنبه", "جمعه", "شنبه"];
const isoKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

function buildDay(off) {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + off);
  const j = toJalaali(d.getFullYear(), d.getMonth() + 1, d.getDate());
  const month = MONTHS[j.jm - 1];
  return {
    off,
    key: isoKey(d),
    dateObj: d,
    label: ["امروز", "فردا", "پس‌فردا"][off],
    wi: d.getDay(),            // 0 = یک‌شنبه ... 1 = دوشنبه (تعطیل)
    weekday: WEEK[d.getDay()],
    jm: j.jm,
    shortDate: `${toFa(j.jd)} ${month}`,
    fullDate: `${toFa(j.jd)} ${month} ${toFa(j.jy)}`,
  };
}
function slotList(jm) {
  return jm <= 6
    ? ["08:00", "09:00", "10:00", "11:00", "12:00", "12:30", "17:00", "18:00", "19:00", "20:00", "21:00"]
    : ["08:00", "09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00", "18:00", "19:00"];
}
const rowToBooking = (row) => ({
  id: row.id,
  dateKey: row.date_key,
  dateDisplay: row.date_display,
  weekday: row.weekday,
  time: row.time,
  name: row.name,
  phone: row.phone,
});

/* ---------------- animation helpers ---------------- */
const setRect = (el, r, radius) => {
  el.style.top = r.top + "px";
  el.style.left = r.left + "px";
  el.style.width = r.width + "px";
  el.style.height = r.height + "px";
  el.style.borderRadius = radius + "px";
};
const goFull = (el) => {
  el.style.top = "0px";
  el.style.left = "0px";
  el.style.width = "100vw";
  el.style.height = DVH;
  el.style.borderRadius = "0px";
};
const instant = (el, fn) => {
  el.style.transition = "none";
  fn();
  void el.offsetWidth;
  el.style.transition = "";
};
const lockScroll = (on) => {
  document.documentElement.style.overflow = on ? "hidden" : "";
  document.body.style.overflow = on ? "hidden" : "";
};
const shake = (el) => {
  if (!el) return;
  el.classList.remove("shake");
  void el.offsetWidth;
  el.classList.add("shake");
  setTimeout(() => el.classList.remove("shake"), 420);
};

/* ---------------- icons ---------------- */
const Svg = ({ children }) => (
  <svg className="ic" viewBox="0 0 24 24" aria-hidden="true">{children}</svg>
);
const I = {
  calendar: (<Svg><rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18M12 13v5M9.5 15.5h5" /></Svg>),
  scissors: (<Svg><circle cx="6" cy="6" r="3" /><path d="M8.12 8.12 12 12" /><path d="M20 4 8.12 15.88" /><circle cx="6" cy="18" r="3" /><path d="M14.8 14.8 20 20" /></Svg>),
  down: (<Svg><path d="m6 9 6 6 6-6" /></Svg>),
  left: (<Svg><path d="m15 18-6-6 6-6" /></Svg>),
  right: (<Svg><path d="m9 18 6-6-6-6" /></Svg>),
  lock: (<Svg><rect width="18" height="11" x="3" y="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></Svg>),
  trash: (<Svg><path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></Svg>),
  check: (<Svg><path d="M20 6 9 17l-5-5" /></Svg>),
  shield: (<Svg><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /><path d="m9 12 2 2 4-4" /></Svg>),
  phone: (<Svg><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" /></Svg>),
  insta: (<Svg><rect width="20" height="20" x="2" y="2" rx="5" ry="5" /><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" /><path d="M17.5 6.5h.01" /></Svg>),
  chat: (<Svg><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" /></Svg>),
};

/* ---------------- emblem behind the first circle ---------------- */
function EmblemFallback({ style }) {
  return (
    <svg viewBox="0 0 200 200" fill="none" stroke="#EADFD2" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" style={style}>
      <g transform="rotate(34 100 100)">
        <rect x="38" y="66" width="124" height="20" rx="7" />
        <path d="M48 86v34M58 86v34M68 86v34M78 86v34M88 86v34M98 86v34M108 86v34M118 86v34M128 86v34M138 86v34M148 86v34M158 86v34" strokeWidth="4" />
      </g>
      <g transform="rotate(-26 100 100)">
        <path d="M68 14 114 128" />
        <path d="M132 14 86 128" />
        <circle cx="78" cy="152" r="20" />
        <circle cx="122" cy="152" r="20" />
        <circle cx="100" cy="70" r="3.5" fill="#EADFD2" />
      </g>
    </svg>
  );
}
function Emblem() {
  const [k, setK] = useState(0);
  const style = {
    width: "min(96vw, 480px)",
    height: "auto",
    maxHeight: "70vh",
    objectFit: "contain",
    filter: `blur(${EMBLEM_BLUR}px)`,
    opacity: EMBLEM_OPACITY,
  };
  if (k >= EMBLEM_FILES.length) return <EmblemFallback style={style} />;
  return <img src={EMBLEM_FILES[k]} alt="" style={style} onError={() => setK((x) => x + 1)} />;
}

function DayBody({ day, closed, full }) {
  return (
    <>
      <div className="dtxt">
        <span className="dlab">{day.label}</span>
        <b className="dwd">{day.weekday}</b>
        <span className="ddt">{day.fullDate}</span>
      </div>
      {closed ? <span className="badge">تعطیل</span> : full ? <span className="badge">پر شده</span> : <span className="dgo">{I.left}</span>}
    </>
  );
}

const TAB_X = { admin: 100, book: 200, contact: 300 };

/* ============================================================ */
export default function App() {
  const days = useMemo(() => [0, 1, 2].map(buildDay), []);

  const [bookings, setBookings] = useState([]);
  const [disabled, setDisabled] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [dbError, setDbError] = useState(false);
  const [stats, setStats] = useState({ visits: null, total: null });

  const [curDay, setCurDay] = useState(null);
  const [formTime, setFormTime] = useState(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [formErr, setFormErr] = useState("");
  const [okText, setOkText] = useState("");

  const [tab, setTab] = useState("book");
  const [adminIn, setAdminIn] = useState(false);
  const [pw, setPw] = useState("");
  const [pwErr, setPwErr] = useState("");
  const [toastMsg, setToastMsg] = useState("");
  const [toastOn, setToastOn] = useState(false);

  const panelRef = useRef(null);
  const innerRef = useRef(null);
  const drawerRef = useRef(null);
  const cardRef = useRef(null);
  const dimRef = useRef(null);
  const finRef = useRef(null);
  const fokRef = useRef(null);
  const daylistRef = useRef(null);
  const orbRef = useRef(null);
  const humpLineRef = useRef(null);
  const humpFillRef = useRef(null);

  const busy = useRef(false);
  const curRef = useRef(null);
  const formOpen = useRef(false);
  const formChip = useRef(null);
  const bookingsRef = useRef([]);
  const visited = useRef(false);
  const humpC = useRef(TAB_X.book);
  const humpRaf = useRef(0);
  const toastTimer = useRef(0);
  const fnRef = useRef({});
  bookingsRef.current = bookings;

  /* ---------- day / slot logic ---------- */
  const taken = (i, t) => bookingsRef.current.some((b) => b.dateKey === days[i].key && b.time === t);
  const slotState = (i, t) => {
    if (taken(i, t)) return "taken";
    if (i === 0) {
      const [h, m] = t.split(":").map(Number);
      const n = new Date();
      if (h * 60 + m <= n.getHours() * 60 + n.getMinutes()) return "past";
    }
    return "free";
  };
  const isClosed = (i) => days[i].wi === 1;
  const freeCount = (i) => slotList(days[i].jm).filter((t) => slotState(i, t) === "free").length;
  const isFull = (i) => !isClosed(i) && freeCount(i) === 0;
  const cardEl = (i) => (daylistRef.current ? daylistRef.current.querySelector('[data-i="' + i + '"]') : null);

  /* ---------- data ---------- */
  const fetchBookings = useCallback(async () => {
    const { data, error } = await supabase
      .from("bookings")
      .select("*")
      .order("date_key", { ascending: true })
      .order("time", { ascending: true });
    if (error || !data) { setDbError(true); return null; }
    const list = data.map(rowToBooking);
    setBookings(list);
    setDbError(false);
    return list;
  }, []);

  useEffect(() => {
    let alive = true;
    (async () => {
      await fetchBookings();
      const { data: s, error: sErr } = await supabase.from("settings").select("*").eq("id", 1).single();
      if (alive && !sErr && s) setDisabled(!!s.booking_disabled);
      if (sErr) setDbError(true);
      const { data: st } = await supabase.from("stats").select("*").eq("id", 1).single();
      if (alive && st) setStats((p) => ({ ...p, total: st.total_bookings, visits: st.visit_count }));
      if (!visited.current) {
        visited.current = true;
        const { data: v, error: vErr } = await supabase.rpc("increment_visit_count");
        if (alive && !vErr && typeof v === "number") setStats((p) => ({ ...p, visits: v }));
      }
      if (alive) setLoaded(true);
    })();
    return () => { alive = false; };
  }, [fetchBookings]);

  /* ---------- toast ---------- */
  const showToast = (msg) => {
    setToastMsg(msg);
    setToastOn(true);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastOn(false), 4200);
  };

  /* ---------- day page (grows out of the day card) ---------- */
  const openDay = async (i) => {
    if (busy.current || curRef.current !== null || disabled) return;
    const card = cardEl(i);
    if (!card) return;
    if (isClosed(i) || isFull(i)) { shake(card); return; }
    busy.current = true;
    curRef.current = i;
    lockScroll(true);
    fetchBookings();
    flushSync(() => setCurDay(i));
    const panel = panelRef.current, inner = innerRef.current, drawer = drawerRef.current;
    const r = card.getBoundingClientRect();
    panel.classList.add("on");
    instant(panel, () => {
      setRect(panel, r, 26);
      inner.classList.remove("show");
      if (drawer) drawer.classList.remove("up");
      panel.classList.remove("exp");
    });
    card.style.visibility = "hidden";
    await nextFrame();
    panel.classList.add("exp");
    goFull(panel);
    await sleep(430);
    inner.classList.add("show");
    await sleep(140);
    if (drawerRef.current) drawerRef.current.classList.add("up");
    await sleep(520);
    busy.current = false;
  };

  const closeDay = async (force) => {
    if ((!force && busy.current) || curRef.current === null || formOpen.current) return;
    busy.current = true;
    const i = curRef.current, card = cardEl(i);
    const panel = panelRef.current, inner = innerRef.current;
    if (drawerRef.current) drawerRef.current.classList.remove("up");
    await sleep(380);
    inner.classList.remove("show");
    panel.classList.remove("exp");
    await sleep(260);
    if (card) setRect(panel, card.getBoundingClientRect(), 26);
    await sleep(520);
    panel.classList.remove("on");
    if (card) card.style.visibility = "";
    curRef.current = null;
    flushSync(() => setCurDay(null));
    lockScroll(false);
    busy.current = false;
  };

  const switchDay = async (j) => {
    if (busy.current || formOpen.current || curRef.current === null || j < 0 || j > 2 || isClosed(j) || isFull(j)) return;
    busy.current = true;
    const i = curRef.current, from = cardEl(i), to = cardEl(j);
    const panel = panelRef.current, inner = innerRef.current;
    if (drawerRef.current) drawerRef.current.classList.remove("up");
    await sleep(380);
    inner.classList.remove("show");
    panel.classList.remove("exp");
    await sleep(260);
    setRect(panel, from.getBoundingClientRect(), 26);   // shrink back onto its own day
    await sleep(520);
    from.style.visibility = "";
    to.style.visibility = "hidden";
    curRef.current = j;
    flushSync(() => setCurDay(j));
    instant(panel, () => setRect(panel, to.getBoundingClientRect(), 26));
    await nextFrame();
    panel.classList.add("exp");
    goFull(panel);                                       // grow again from the chosen day
    await sleep(430);
    inner.classList.add("show");
    await sleep(140);
    if (drawerRef.current) drawerRef.current.classList.add("up");
    await sleep(520);
    busy.current = false;
  };

  /* ---------- booking form (grows out of the hour) ---------- */
  const openForm = async (chip, time) => {
    if (busy.current || formOpen.current || curRef.current === null) return;
    busy.current = true;
    formOpen.current = true;
    formChip.current = chip;
    flushSync(() => { setFormTime(time); setName(""); setPhone(""); setFormErr(""); });
    const card = cardRef.current, dim = dimRef.current, fin = finRef.current, fok = fokRef.current;
    fin.classList.remove("show");
    fok.classList.remove("show");
    const r = chip.getBoundingClientRect();
    card.classList.add("on");
    dim.classList.add("on");
    instant(card, () => setRect(card, r, 14));
    chip.style.visibility = "hidden";
    await nextFrame();
    const w = Math.min(window.innerWidth * 0.92, 380);
    const h = Math.min(366, window.innerHeight - 40);
    setRect(card, { top: Math.max(16, (window.innerHeight - h) / 2 - 24), left: (window.innerWidth - w) / 2, width: w, height: h }, 26);
    await sleep(420);
    fin.classList.add("show");
    busy.current = false;
  };

  const closeForm = async (force) => {
    if ((!force && busy.current) || !formOpen.current) return;
    busy.current = true;
    const card = cardRef.current, dim = dimRef.current, chip = formChip.current;
    finRef.current.classList.remove("show");
    fokRef.current.classList.remove("show");
    await sleep(200);
    if (chip) setRect(card, chip.getBoundingClientRect(), 14);
    dim.classList.remove("on");
    await sleep(470);
    card.classList.remove("on");
    if (chip) chip.style.visibility = "";
    formOpen.current = false;
    formChip.current = null;
    busy.current = false;
  };

  const validNow = name.trim().length > 0 && /^\d{11}$/.test(toEn(phone).trim());

  const submitForm = async (e) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanPhone = toEn(phone).trim();
    if (!cleanName) { setFormErr("نام و نام خانوادگی را وارد کنید."); return; }
    if (!/^\d{11}$/.test(cleanPhone)) { setFormErr("شماره تماس باید دقیقاً ۱۱ رقم باشد."); return; }
    if (busy.current) return;
    const i = curRef.current, t = formTime;
    if (i === null || !t) return;
    busy.current = true;
    const day = days[i];

    // آخرین وضعیت را از دیتابیس بگیر تا دو نفر یک ساعت را نگیرند
    const fresh = await fetchBookings();
    if (fresh && fresh.some((b) => b.dateKey === day.key && b.time === t)) {
      setFormErr("این ساعت همین الان رزرو شد؛ لطفاً ساعت دیگری انتخاب کنید.");
      busy.current = false;
      return;
    }

    const appt = new Date(day.dateObj);
    const [hh, mm] = t.split(":").map(Number);
    appt.setHours(hh, mm, 0, 0);
    const { data, error } = await supabase
      .from("bookings")
      .insert({
        date_key: day.key,
        date_display: day.fullDate,
        weekday: day.weekday,
        time: t,
        name: cleanName,
        phone: cleanPhone,
        appointment_at: appt.toISOString(),
      })
      .select()
      .single();
    if (error || !data) {
      setFormErr("ثبت نوبت با خطا مواجه شد، دوباره تلاش کنید.");
      busy.current = false;
      return;
    }

    flushSync(() => {
      setBookings((prev) => [...prev, rowToBooking(data)]);
      setOkText(`${day.weekday} ${day.shortDate}، ساعت ${toFa(t)} به نام ${cleanName}`);
    });
    finRef.current.classList.remove("show");
    await sleep(200);
    fokRef.current.classList.add("show");
    await sleep(1500);
    await closeForm(true);          // فرم داخل همان ساعت جمع می‌شود (ساعت حالا بسته است)
    await sleep(120);
    await closeDay(true);           // صفحه‌ی روز هم روی کارت خودش جمع می‌شود
    showToast(`نوبت شما برای ${day.weekday} ${day.shortDate}، ساعت ${toFa(t)} ثبت شد`);
  };

  /* ---------- bottom nav: neon bump follows the active tab ---------- */
  const drawHump = useCallback((c) => {
    const line = humpLineRef.current, fill = humpFillRef.current;
    if (!line || !fill) return;
    line.setAttribute("d", `M12 84H${c - 64}C${c - 40} 84 ${c - 42} 10 ${c} 10C${c + 42} 10 ${c + 40} 84 ${c + 64} 84H388`);
    fill.setAttribute("d", `M${c - 64} 84C${c - 40} 84 ${c - 42} 10 ${c} 10C${c + 42} 10 ${c + 40} 84 ${c + 64} 84Z`);
  }, []);
  useEffect(() => {
    cancelAnimationFrame(humpRaf.current);
    const from = humpC.current, to = TAB_X[tab], t0 = performance.now();
    const step = (t) => {
      const k = Math.min(1, (t - t0) / 340), e = 1 - Math.pow(1 - k, 3);
      humpC.current = from + (to - from) * e;
      drawHump(humpC.current);
      if (k < 1) humpRaf.current = requestAnimationFrame(step);
    };
    humpRaf.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(humpRaf.current);
  }, [tab, drawHump]);

  const goBook = () => {
    setTab("book");
    const el = document.getElementById("days");
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };
  const onOrb = () => {
    if (disabled) { shake(orbRef.current); return; }
    const el = document.getElementById("days");
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };
  const onPanelClick = (e) => {
    if (e.target.closest(".drawer") || formOpen.current) return;
    closeDay();
  };

  /* ---------- admin ---------- */
  const submitAdmin = (e) => {
    e.preventDefault();
    if (toEn(pw).trim() === ADMIN_PASSWORD) { setAdminIn(true); setPwErr(""); setPw(""); }
    else setPwErr("رمز اشتباه است.");
  };
  useEffect(() => {
    if (tab === "admin") return undefined;
    const t = setTimeout(() => { setAdminIn(false); setPw(""); setPwErr(""); }, 500);
    return () => clearTimeout(t);
  }, [tab]);
  useEffect(() => {
    if (!adminIn) return undefined;
    let alive = true;
    (async () => {
      // نوبت‌های گذشته خودکار پاک می‌شوند
      const today = days[0].key;
      const pastIds = bookingsRef.current.filter((b) => b.dateKey < today).map((b) => b.id);
      if (pastIds.length) {
        const { error } = await supabase.from("bookings").delete().in("id", pastIds);
        if (!error && alive) setBookings((prev) => prev.filter((b) => !pastIds.includes(b.id)));
      }
      const { data } = await supabase.from("stats").select("*").eq("id", 1).single();
      if (alive && data) setStats((p) => ({ ...p, total: data.total_bookings, visits: data.visit_count }));
    })();
    return () => { alive = false; };
  }, [adminIn, days]);

  const toggleDisabled = async () => {
    const next = !disabled;
    setDisabled(next);
    const { error } = await supabase.from("settings").update({ booking_disabled: next }).eq("id", 1);
    if (error) { setDisabled(!next); setDbError(true); }
  };
  const deleteBooking = async (id) => {
    const { error } = await supabase.from("bookings").delete().eq("id", id);
    if (error) { setDbError(true); return; }
    setBookings((prev) => prev.filter((b) => b.id !== id));
  };

  /* ---------- keyboard ---------- */
  fnRef.current = { closeDay, closeForm };
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      if (formOpen.current) fnRef.current.closeForm();
      else if (curRef.current !== null) fnRef.current.closeDay();
      else setTab("book");
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  /* ---------- render helpers ---------- */
  const dayBtn = (j, dir) => {
    const lab = dir === "prev" ? "روز قبل" : "روز بعد";
    let txt = "—", dis = true;
    if (j >= 0 && j <= 2) {
      if (isClosed(j)) txt = "تعطیل";
      else if (isFull(j)) txt = "پر شده";
      else { txt = `${days[j].weekday} ${days[j].shortDate}`; dis = false; }
    }
    const body = (<span><small>{lab}</small><b>{txt}</b></span>);
    return (
      <button className="nd" type="button" disabled={dis} onClick={() => switchDay(j)}>
        {dir === "prev" ? <>{I.right}{body}</> : <>{body}{I.left}</>}
      </button>
    );
  };

  const adminList = [...bookings].sort((a, b) => a.dateKey.localeCompare(b.dateKey) || a.time.localeCompare(b.time));
  const todayKey = days[0].key;

  return (
    <>
      <style>{NEON_CSS}</style>

      {dbError && <div className="dberr">ارتباط با سرور برقرار نشد. اینترنت را بررسی کنید.</div>}

      <main>
        <section className="hero" id="hero">
          <div className="emblem" aria-hidden="true"><Emblem /></div>
          <div className="glowbg" />
          <div className="salon">{I.scissors} سالن نیوفیس</div>
          <div className="orbwrap">
            <button className={"orb" + (disabled ? " off" : "")} ref={orbRef} type="button" onClick={onOrb} aria-label="دریافت نوبت">
              {I.calendar}
              <b>{disabled ? "رزرو موقتاً بسته است" : "دریافت نوبت"}</b>
            </button>
            <span className="bounce">{I.down}</span>
          </div>
        </section>

        <section className="days" id="days">
          <div className="dwrap">
            <div className="daylist" ref={daylistRef}>
              {!loaded ? (
                <p className="loadmsg">در حال بارگذاری...</p>
              ) : disabled ? (
                <div className="closedmsg">
                  {I.lock}
                  <b>رزرو موقتاً بسته است</b>
                  <span>آرایشگاه فعلاً در دسترس نیست. لطفاً بعداً دوباره سر بزنید.</span>
                </div>
              ) : (
                days.map((d, i) => (
                  <button
                    key={d.key}
                    type="button"
                    data-i={i}
                    className={"day" + (isClosed(i) ? " closed" : isFull(i) ? " full" : "")}
                    onClick={() => openDay(i)}
                  >
                    <DayBody day={d} closed={isClosed(i)} full={isFull(i)} />
                  </button>
                ))
              )}
            </div>
          </div>
        </section>
      </main>

      {/* day page */}
      <div className="panel" ref={panelRef} onClick={onPanelClick}>
        <div className="mini">{curDay !== null && <DayBody day={days[curDay]} closed={false} full={false} />}</div>
        <div className="inner" ref={innerRef}>
          {curDay !== null && (
            <>
              <div className="phead">
                <span className="plab">{days[curDay].label}</span>
                <b className="pwd">{days[curDay].weekday}</b>
                <span className="pdt">{days[curDay].fullDate}</span>
              </div>
              <div className="drawer" ref={drawerRef}>
                <div className="navday">{dayBtn(curDay - 1, "prev")}{dayBtn(curDay + 1, "next")}</div>
                <div className="htitle"><span>ساعت‌های خالی</span><small>{toFa(freeCount(curDay))} ساعت خالی</small></div>
                <div className="hours">
                  {slotList(days[curDay].jm).map((t) => (
                    <button
                      key={t}
                      className="h"
                      type="button"
                      data-t={t}
                      disabled={slotState(curDay, t) !== "free"}
                      onClick={(e) => openForm(e.currentTarget, t)}
                    >
                      {toFa(t)}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* booking form */}
      <div className="dim" ref={dimRef} onClick={() => closeForm()} />
      <div className="formcard" ref={cardRef}>
        <form className="fin" ref={finRef} onSubmit={submitForm} noValidate>
          <h3 className="ftitle">ثبت نوبت</h3>
          <p className="fsub">{formTime && curDay !== null ? `${days[curDay].weekday} ${days[curDay].shortDate}، ساعت ${toFa(formTime)}` : ""}</p>
          <div className="fld">
            <label htmlFor="fName">نام و نام خانوادگی</label>
            <input id="fName" type="text" value={name} placeholder="مثلاً محسن غلامی" autoComplete="name" onChange={(e) => { setName(e.target.value); setFormErr(""); }} />
          </div>
          <div className="fld">
            <label htmlFor="fPhone">شماره تماس (۱۱ رقم)</label>
            <input id="fPhone" type="tel" inputMode="numeric" maxLength={11} value={phone} placeholder="09xxxxxxxxx" autoComplete="tel" onChange={(e) => { setPhone(e.target.value); setFormErr(""); }} />
          </div>
          <p className="ferr">{formErr}</p>
          <button className="go" type="submit" disabled={!validNow}>ثبت نوبت</button>
        </form>
        <div className="fok" ref={fokRef}>
          <div className="okring">{I.check}</div>
          <b>نوبت شما ثبت شد</b>
          <span>{okText}</span>
        </div>
      </div>

      {/* bottom navigation */}
      <nav className="nav" aria-label="منوی اصلی">
        <svg className="navbg" viewBox="0 0 400 88" aria-hidden="true">
          <defs>
            <clipPath id="pillclip"><rect x="2" y="2" width="396" height="84" rx="42" /></clipPath>
            <linearGradient id="humpgrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopOpacity=".26" />
              <stop offset="1" stopOpacity="0" />
            </linearGradient>
          </defs>
          <rect className="pill" x="2" y="2" width="396" height="84" rx="42" />
          <g clipPath="url(#pillclip)">
            <path ref={humpFillRef} fill="url(#humpgrad)" />
            <path ref={humpLineRef} className="neonline" />
          </g>
        </svg>
        <button className={"tab" + (tab === "admin" ? " active" : "")} type="button" style={{ left: "25%" }} onClick={() => setTab("admin")}>
          {I.shield}<i className="dot" /><span>ورود مدیر</span>
        </button>
        <button className={"tab" + (tab === "book" ? " active" : "")} type="button" style={{ left: "50%" }} onClick={goBook}>
          {I.calendar}<i className="dot" /><span>نوبت‌گیری</span>
        </button>
        <button className={"tab" + (tab === "contact" ? " active" : "")} type="button" style={{ left: "75%" }} onClick={() => setTab("contact")}>
          {I.phone}<i className="dot" /><span>ارتباط با ما</span>
        </button>
      </nav>

      {/* sheets */}
      <div className={"scrim" + (tab !== "book" ? " on" : "")} onClick={() => setTab("book")} />

      <div className={"sheet" + (tab === "contact" ? " up" : "")} role="dialog" aria-label="اطلاعات تماس">
        <div className="grip" />
        <h3>ارتباط با ما</h3>
        <a className="crow" href={`tel:${CONTACT.phone}`}>
          <span className="ring">{I.phone}</span>
          <span><b>{toFa(CONTACT.phone)}</b><small>تماس تلفنی</small></span>
        </a>
        <a className="crow" href={`https://instagram.com/${CONTACT.instagram}`} target="_blank" rel="noreferrer">
          <span className="ring">{I.insta}</span>
          <span><b><bdi>@{CONTACT.instagram}</bdi></b><small>اینستاگرام</small></span>
        </a>
        <a className="crow" href={`https://rubika.ir/${CONTACT.rubika}`} target="_blank" rel="noreferrer">
          <span className="ring">{I.chat}</span>
          <span><b><bdi>@{CONTACT.rubika}</bdi></b><small>کانال روبیکا</small></span>
        </a>
      </div>

      <div className={"sheet" + (tab === "admin" ? " up" : "")} role="dialog" aria-label="ورود مدیر">
        <div className="grip" />
        {!adminIn ? (
          <div>
            <h3>ورود مدیر</h3>
            <form onSubmit={submitAdmin} noValidate>
              <div className="fld">
                <label htmlFor="aPw">رمز عبور</label>
                <input id="aPw" type="password" autoComplete="off" value={pw} onChange={(e) => { setPw(e.target.value); setPwErr(""); }} />
              </div>
              <p className="ferr">{pwErr}</p>
              <button className="abtn" type="submit">ورود</button>
            </form>
          </div>
        ) : (
          <div>
            <h3>پنل مدیریت</h3>
            <div className="switch">
              <div>
                <b>غیرفعال کردن رزرو (مسافرت)</b>
                <small>{disabled ? "الان رزرو برای مشتری‌ها بسته است" : "الان رزرو برای مشتری‌ها باز است"}</small>
              </div>
              <button className={"sw" + (disabled ? " on" : "")} type="button" role="switch" aria-checked={disabled} aria-label="غیرفعال کردن رزرو" onClick={toggleDisabled}><i /></button>
            </div>
            {stats.total !== null && <p className="atot">مجموع نوبت‌های ثبت‌شده از ابتدا: {toFa(stats.total)}</p>}
            {stats.visits !== null && <p className="atot">تعداد کل بازدیدها: {toFa(stats.visits)}</p>}
            {adminList.length > 0 ? (
              <>
                <div style={{ fontSize: 14, fontWeight: 700, margin: "6px 0 8px" }}>نوبت‌های ثبت‌شده ({toFa(adminList.length)})</div>
                {adminList.map((b) => {
                  const isToday = b.dateKey === todayKey;
                  return (
                    <div key={b.id} className={"brow" + (isToday ? " today" : "")}>
                      <div>
                        <b>{b.name}{isToday ? " (امروز)" : ""}</b>
                        <small>{b.weekday} {b.dateDisplay}، ساعت {toFa(b.time)}، {toFa(b.phone)}</small>
                      </div>
                      <button className="del" type="button" aria-label="حذف نوبت" onClick={() => deleteBooking(b.id)}>{I.trash}</button>
                    </div>
                  );
                })}
              </>
            ) : (
              <p className="none">هنوز نوبتی ثبت نشده است.</p>
            )}
          </div>
        )}
      </div>

      <div className={"toast" + (toastOn ? " on" : "")} role="status" aria-live="polite">{toastMsg}</div>
    </>
  );
}

const NEON_CSS = `  :root {
    --ink: #120F0E;
    --glass: rgba(30, 26, 24, .82);
    --line: rgba(255, 255, 255, .12);
    --nrgb: 61, 242, 210;
    --neon: rgb(var(--nrgb));
    --neon-dim: rgba(var(--nrgb), .55);
    --bone: #F3EFEA;
    --smoke: #A39C96;
    --ember: #FF5A3C;
    --glow: 0 0 4px rgba(var(--nrgb), .9), 0 0 14px rgba(var(--nrgb), .55), 0 0 34px rgba(var(--nrgb), .28);
    --ease: cubic-bezier(.22, .8, .2, 1);
  }
  * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
  html { scroll-behavior: smooth; scroll-snap-type: y proximity; scrollbar-gutter: stable; }
  html, body { margin: 0; padding: 0; }
  body {
    background: radial-gradient(120% 80% at 50% 0%, #2A211C 0%, #161211 55%, #0E0B0A 100%);
    background-attachment: fixed;
    color: var(--bone);
    font-family: 'Vazirmatn', Tahoma, 'Segoe UI', Arial, sans-serif;
    -webkit-font-smoothing: antialiased;
    line-height: 1.6;
  }
  button { font: inherit; color: inherit; border: none; background: none; padding: 0; cursor: pointer; }
  input { font: inherit; color: inherit; }
  :focus-visible { outline: 2px solid var(--neon); outline-offset: 3px; }
  .ic { display: block; width: 24px; height: 24px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; flex-shrink: 0; }

  /* ---------------- hero ---------------- */
  .hero {
    position: relative; min-height: 100vh; min-height: 100svh;
    display: flex; flex-direction: column; align-items: center; justify-content: center;
    padding: 70px 20px 130px; overflow: hidden; scroll-snap-align: start;
  }
  .emblem { position: absolute; inset: 0; display: grid; place-items: center; pointer-events: none; }
  .emblem svg { width: min(96vw, 480px); height: auto; filter: blur(7px); opacity: .5; transform: translateY(-2%); }
  .glowbg {
    position: absolute; inset: 0; pointer-events: none;
    background:
      radial-gradient(40% 30% at 50% 46%, rgba(var(--nrgb), .16), transparent 70%),
      radial-gradient(50% 30% at 85% 85%, rgba(255,150,90,.10), transparent 70%);
  }
  .salon { position: absolute; top: 30px; left: 0; right: 0; display: flex; align-items: center; justify-content: center; gap: 8px; font-size: 14px; font-weight: 600; color: #DAD3CC; }
  .salon .ic { width: 18px; height: 18px; color: var(--neon); }

  .orbwrap { position: relative; z-index: 2; display: flex; flex-direction: column; align-items: center; gap: 20px; }
  .orb {
    width: clamp(210px, 60vw, 260px); aspect-ratio: 1; border-radius: 50%;
    border: 3px solid var(--neon);
    background: radial-gradient(circle at 50% 36%, rgba(var(--nrgb), .18), rgba(22,18,17,.74) 64%);
    backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px);
    box-shadow: var(--glow), inset 0 0 30px rgba(var(--nrgb), .22);
    display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px;
    animation: breathe 3.4s ease-in-out infinite;
    transition: transform .2s var(--ease);
  }
  .orb .ic { width: 38px; height: 38px; color: var(--neon); filter: drop-shadow(0 0 6px rgba(var(--nrgb), .8)); }
  .orb b { font-size: 27px; font-weight: 800; text-shadow: 0 0 14px rgba(var(--nrgb), .45); }
  .orb:active { transform: scale(.97); }
  .orb.off { border-color: rgba(255,255,255,.22); box-shadow: none; animation: none; }
  .orb.off .ic { color: var(--smoke); filter: none; }
  .orb.off b { font-size: 20px; color: var(--smoke); text-shadow: none; }
  @keyframes breathe {
    0%, 100% { box-shadow: 0 0 3px rgba(var(--nrgb), .8), 0 0 10px rgba(var(--nrgb), .45), 0 0 24px rgba(var(--nrgb), .2), inset 0 0 24px rgba(var(--nrgb), .18); }
    50% { box-shadow: 0 0 5px rgba(var(--nrgb), 1), 0 0 18px rgba(var(--nrgb), .65), 0 0 46px rgba(var(--nrgb), .34), inset 0 0 36px rgba(var(--nrgb), .28); }
  }
  .bounce { display: block; color: var(--neon-dim); animation: bob 1.8s ease-in-out infinite; }
  @keyframes bob { 0%,100% { transform: translateY(0); } 50% { transform: translateY(6px); } }

  /* ---------------- days ---------------- */
  .days { min-height: 100vh; min-height: 100svh; display: flex; align-items: center; justify-content: center; padding: 40px 20px 140px; scroll-snap-align: start; }
  .dwrap { width: 100%; max-width: 440px; }
  .daylist { display: grid; gap: 16px; }
  .day {
    position: relative; width: 100%; min-height: 112px; padding: 22px 24px; border-radius: 26px; text-align: right;
    display: flex; align-items: center; justify-content: space-between; gap: 12px;
    background: var(--glass); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px);
    border: 1.5px solid var(--neon-dim);
    box-shadow: inset 0 0 0 1px rgba(var(--nrgb), .1), 0 0 18px rgba(var(--nrgb), .22), 0 0 44px rgba(var(--nrgb), .1);
    transition: transform .2s var(--ease), box-shadow .2s;
  }
  .day:active { transform: scale(.985); }
  .dtxt { display: flex; flex-direction: column; gap: 2px; }
  .dlab { font-size: 13px; font-weight: 600; color: var(--neon); }
  .dwd { font-size: 25px; font-weight: 800; line-height: 1.3; }
  .ddt { font-size: 14px; color: var(--smoke); }
  .dgo { width: 44px; height: 44px; border-radius: 50%; border: 1.5px solid var(--neon-dim); display: grid; place-items: center; color: var(--neon); box-shadow: 0 0 12px rgba(var(--nrgb), .3); }
  .day.closed, .day.full { cursor: not-allowed; border-color: rgba(255,255,255,.14); box-shadow: none; }
  .day.closed .dtxt, .day.full .dtxt { opacity: .45; }
  .day.closed .dlab, .day.full .dlab { color: var(--smoke); }
  .day.closed .dgo, .day.full .dgo { display: none; }
  .badge { display: inline-flex; align-items: center; gap: 8px; font-size: 14px; font-weight: 700; color: #D9D2CB; }
  .badge::before { content: ""; width: 9px; height: 9px; border-radius: 50%; background: var(--ember); box-shadow: 0 0 8px var(--ember); }
  .ghost { visibility: hidden; }
  .shake { animation: shake .4s; }
  @keyframes shake { 0%,100% { transform: translateX(0); } 20% { transform: translateX(-7px); } 40% { transform: translateX(7px); } 60% { transform: translateX(-4px); } 80% { transform: translateX(4px); } }
  .closedmsg { padding: 28px 22px; border-radius: 26px; text-align: center; background: var(--glass); border: 1.5px solid rgba(255,255,255,.16); }
  .closedmsg .ic { width: 30px; height: 30px; color: var(--smoke); margin: 0 auto 8px; }
  .closedmsg b { display: block; font-size: 18px; margin-bottom: 4px; }
  .closedmsg span { font-size: 14px; color: var(--smoke); }

  /* ---------------- day page (grows out of the card) ---------------- */
  .panel {
    position: fixed; z-index: 60; top: 0; left: 0; width: 100vw; height: 100vh; height: 100dvh; display: none; overflow: hidden;
    background: rgba(30,26,24,.82); backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px);
    border: 1.5px solid var(--neon-dim); box-shadow: 0 0 18px rgba(var(--nrgb), .22);
    transition: top .5s var(--ease), left .5s var(--ease), width .5s var(--ease), height .5s var(--ease), border-radius .5s var(--ease), background .5s, border-color .5s, box-shadow .5s;
  }
  .panel.exp { background: rgba(22,18,17,.2); backdrop-filter: blur(20px) brightness(1.12); -webkit-backdrop-filter: blur(20px) brightness(1.12); border-color: transparent; box-shadow: none; }
  .panel.on { display: block; }
  .mini { position: absolute; inset: 0; display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 22px 24px; transition: opacity .25s; }
  .panel.exp .mini { opacity: 0; pointer-events: none; }
  .inner { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; padding: calc(env(safe-area-inset-top) + 30px) 16px 24px; opacity: 0; transition: opacity .28s; pointer-events: none; }
  .inner.show { opacity: 1; pointer-events: auto; }
  .phead { display: flex; flex-direction: column; align-items: center; gap: 2px; text-align: center; margin-bottom: 16px; }
  .plab { font-size: 13px; font-weight: 700; color: var(--neon); }
  .pwd { font-size: 34px; font-weight: 800; line-height: 1.25; text-shadow: 0 0 20px rgba(var(--nrgb), .35); }
  .pdt { font-size: 15px; color: #D9D2CB; }

  .drawer {
    width: 100%; max-width: 440px; max-height: calc(100% - 128px); overflow: auto;
    background: rgba(24,20,19,.96); border: 1.5px solid var(--neon-dim); border-radius: 26px;
    box-shadow: 0 0 22px rgba(var(--nrgb), .22); padding: 16px;
    transform: translateY(-14px); opacity: 0; clip-path: inset(0 -34px 100% -34px round 26px);
    transition: clip-path .55s var(--ease), transform .55s var(--ease), opacity .3s;
  }
  .drawer.up { transform: none; opacity: 1; clip-path: inset(-34px -34px -34px -34px round 60px); }
  .grip { width: 44px; height: 4px; border-radius: 2px; background: rgba(255,255,255,.25); margin: 0 auto 14px; }
  .navday { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 18px; }
  .nd { display: flex; align-items: center; gap: 10px; padding: 10px 12px; border-radius: 16px; border: 1px solid var(--line); background: rgba(255,255,255,.04); text-align: right; transition: border-color .2s, box-shadow .2s; }
  .nd .ic { width: 20px; height: 20px; color: var(--neon); }
  .nd span { flex: 1; min-width: 0; }
  .nd small { display: block; font-size: 11px; color: var(--smoke); }
  .nd b { display: block; font-size: 14px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .nd:not(:disabled):active { border-color: var(--neon); box-shadow: var(--glow); }
  .nd:disabled { opacity: .35; cursor: not-allowed; }
  .htitle { display: flex; align-items: baseline; justify-content: space-between; margin-bottom: 12px; font-size: 14px; font-weight: 700; }
  .htitle small { font-weight: 400; font-size: 12px; color: var(--smoke); }
  .hours { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; }
  .h {
    padding: 13px 0; border-radius: 14px; font-size: 15px; font-weight: 600;
    border: 1px solid var(--neon-dim); background: rgba(var(--nrgb), .06); box-shadow: 0 0 10px rgba(var(--nrgb), .15);
    transition: box-shadow .2s, background .2s;
  }
  .h:not(:disabled):active { box-shadow: var(--glow); background: rgba(var(--nrgb), .16); }
  .h:disabled { border-color: rgba(255,255,255,.12); background: transparent; color: #6F6862; text-decoration: line-through; box-shadow: none; cursor: not-allowed; }

  /* ---------------- booking form (grows out of the hour) ---------------- */
  .dim { position: fixed; inset: 0; z-index: 65; background: rgba(6,5,5,.6); backdrop-filter: blur(4px); -webkit-backdrop-filter: blur(4px); opacity: 0; pointer-events: none; transition: opacity .35s; }
  .dim.on { opacity: 1; pointer-events: auto; }
  .formcard {
    position: fixed; z-index: 70; display: none; overflow: hidden;
    background: linear-gradient(180deg, rgba(34,29,27,.99), rgba(18,15,14,.99)); border: 1.5px solid var(--neon); box-shadow: var(--glow);
    transition: top .45s var(--ease), left .45s var(--ease), width .45s var(--ease), height .45s var(--ease), border-radius .45s var(--ease);
  }
  .formcard.on { display: block; }
  .fin, .fok { position: absolute; inset: 0; padding: 22px 20px; opacity: 0; pointer-events: none; transition: opacity .22s; }
  .fin.show, .fok.show { opacity: 1; pointer-events: auto; }
  .ftitle { margin: 0; font-size: 20px; font-weight: 800; }
  .fsub { margin: 2px 0 14px; font-size: 14px; color: var(--neon); }
  .fld { margin-bottom: 10px; }
  .fld label { display: block; margin-bottom: 5px; font-size: 12px; color: var(--smoke); }
  .fld input {
    width: 100%; height: 46px; padding: 0 14px; border-radius: 14px; font-size: 15px; outline: none;
    background: rgba(255,255,255,.05); border: 1px solid var(--line); transition: border-color .2s, box-shadow .2s;
  }
  .fld input::placeholder { color: #6F6862; }
  .fld input:focus { border-color: var(--neon); box-shadow: 0 0 12px rgba(var(--nrgb), .35); }
  .ferr { min-height: 20px; margin: 0 0 8px; font-size: 12px; color: #FF8E74; }
  .go {
    width: 100%; height: 50px; border-radius: 16px; font-size: 16px; font-weight: 800;
    border: 1.5px solid var(--neon); background: rgba(var(--nrgb), .14); box-shadow: var(--glow);
    transition: opacity .2s, transform .15s;
  }
  .go:active { transform: scale(.985); }
  .go:disabled { opacity: .35; box-shadow: none; cursor: not-allowed; }
  .fok { display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; gap: 8px; }
  .okring { width: 64px; height: 64px; border-radius: 50%; border: 2px solid var(--neon); display: grid; place-items: center; color: var(--neon); box-shadow: var(--glow); margin-bottom: 6px; }
  .okring .ic { width: 32px; height: 32px; }
  .fok b { font-size: 20px; }
  .fok span { font-size: 14px; color: var(--smoke); }

  /* ---------------- bottom navigation (neon bump follows the active tab) ---------------- */
  .nav { position: fixed; left: 50%; bottom: calc(12px + env(safe-area-inset-bottom)); transform: translateX(-50%); width: min(calc(100vw - 24px), 420px); aspect-ratio: 400 / 88; z-index: 40; }
  .nav::before { content: ""; position: absolute; inset: 2.27% .5%; border-radius: 9999px; background: rgba(28,24,22,.62); backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px); }
  .navbg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; pointer-events: none; }
  .navbg .pill { fill: none; stroke: rgba(255,255,255,.18); stroke-width: 1.2; }
  .navbg .neonline { fill: none; stroke: var(--neon); stroke-width: 2.4; stroke-linecap: round; filter: drop-shadow(0 0 3px rgba(var(--nrgb), .95)) drop-shadow(0 0 9px rgba(var(--nrgb), .55)); }
  .navbg stop { stop-color: var(--neon); }
  .tab { position: absolute; top: 50%; transform: translate(-50%, -50%); width: 30%; display: flex; flex-direction: column; align-items: center; gap: 1px; padding: 2px 0; font-size: 12.5px; line-height: 16px; font-weight: 600; white-space: nowrap; color: #CFC8C1; transition: color .25s; }
  .tab .ic { width: 24px; height: 24px; transition: filter .25s; }
  .tab .dot { width: 5px; height: 5px; margin: 1px 0; border-radius: 50%; background: var(--neon); box-shadow: 0 0 8px var(--neon); opacity: 0; transition: opacity .25s; }
  .tab.active { color: #fff; }
  .tab.active .ic { filter: drop-shadow(0 0 6px rgba(var(--nrgb), .85)); }
  .tab.active .dot { opacity: 1; }

  /* ---------------- sheets ---------------- */
  .scrim { position: fixed; inset: 0; z-index: 75; background: rgba(6,5,5,.55); opacity: 0; pointer-events: none; transition: opacity .3s; }
  .scrim.on { opacity: 1; pointer-events: auto; }
  .sheet {
    position: fixed; left: 0; right: 0; bottom: 0; z-index: 80; max-width: 480px; margin: 0 auto; max-height: 86dvh; overflow: auto;
    background: rgba(20,16,15,.97); backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px);
    border-top: 2px solid var(--neon); border-radius: 30px 30px 0 0; box-shadow: 0 -10px 40px rgba(var(--nrgb), .18);
    padding: 12px 20px calc(26px + env(safe-area-inset-bottom));
    transform: translateY(108%); transition: transform .45s var(--ease);
  }
  .sheet.up { transform: none; }
  .sheet h3 { margin: 0 0 14px; font-size: 20px; font-weight: 800; }
  .crow { display: flex; align-items: center; gap: 14px; padding: 12px 14px; margin-bottom: 10px; border-radius: 18px; border: 1px solid var(--line); background: rgba(255,255,255,.04); color: inherit; text-decoration: none; }
  .crow .ring { width: 42px; height: 42px; border-radius: 50%; border: 1.5px solid var(--neon-dim); display: grid; place-items: center; color: var(--neon); box-shadow: 0 0 10px rgba(var(--nrgb), .3); }
  .crow b { display: block; font-size: 16px; }
  .crow small { display: block; font-size: 12px; color: var(--smoke); }
  .abtn { width: 100%; height: 48px; border-radius: 16px; font-size: 15px; font-weight: 800; border: 1.5px solid var(--neon); background: rgba(var(--nrgb), .14); box-shadow: var(--glow); margin-top: 10px; }
  .ahint { margin: 8px 0 0; font-size: 12px; color: var(--smoke); }
  .switch { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 14px; border-radius: 18px; border: 1px solid var(--line); background: rgba(255,255,255,.04); margin-bottom: 14px; }
  .switch b { display: block; font-size: 14px; }
  .switch small { font-size: 12px; color: var(--smoke); }
  .sw { width: 52px; height: 30px; border-radius: 9999px; background: rgba(255,255,255,.14); position: relative; flex-shrink: 0; transition: background .25s, box-shadow .25s; }
  .sw i { position: absolute; top: 3px; right: 3px; width: 24px; height: 24px; border-radius: 50%; background: #fff; transition: transform .25s var(--ease); }
  .sw.on { background: rgba(var(--nrgb), .35); box-shadow: 0 0 14px rgba(var(--nrgb), .5); }
  .sw.on i { transform: translateX(-22px); background: var(--neon); }
  .atot { margin: 0 0 12px; font-size: 13px; color: var(--smoke); }
  .brow { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 12px 14px; margin-bottom: 8px; border-radius: 16px; border: 1px solid var(--line); background: rgba(255,255,255,.03); }
  .brow.today { border-color: var(--neon-dim); background: rgba(var(--nrgb), .08); box-shadow: 0 0 14px rgba(var(--nrgb), .2); }
  .brow b { display: block; font-size: 14px; }
  .brow small { display: block; font-size: 12px; color: var(--smoke); }
  .brow .del { width: 36px; height: 36px; border-radius: 50%; display: grid; place-items: center; color: #FF8E74; }
  .none { font-size: 14px; color: var(--smoke); }

  /* ---------------- toast + demo helper ---------------- */
  .toast { position: fixed; left: 50%; bottom: calc(118px + env(safe-area-inset-bottom)); z-index: 90; transform: translate(-50%, 18px); max-width: 92vw; padding: 12px 18px; border-radius: 9999px; background: rgba(20,16,15,.96); border: 1.5px solid var(--neon); box-shadow: var(--glow); font-size: 14px; opacity: 0; pointer-events: none; transition: opacity .3s, transform .3s var(--ease); text-align: center; }
  .toast.on { opacity: 1; transform: translate(-50%, 0); }
  @media (prefers-reduced-motion: reduce) {
    .orb, .bounce { animation: none; }
    .panel, .formcard, .drawer, .sheet, .tab { transition-duration: .01s; }
  }

  .dberr { position: fixed; top: 10px; left: 50%; transform: translateX(-50%); z-index: 95; padding: 8px 14px; border-radius: 9999px; background: rgba(40,16,12,.95); border: 1px solid var(--ember); font-size: 12px; white-space: nowrap; }
  .loadmsg { text-align: center; color: var(--smoke); padding: 30px 0; font-size: 14px; }
`;
