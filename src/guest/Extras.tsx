import { motion } from 'framer-motion';
import { CalendarHeart, Check, Clock, Copy, MapPin, MessageCircle, Navigation, Phone, Radio, Share2, Shirt } from 'lucide-react';
import { useEffect, useId, useRef, useState, type RefObject } from 'react';
import type { EventItem, EventType, Lang, PublicInvitation } from '../types';
import { isLight, type Theme } from '../lib/themes';
import { cleanPhone, copyText, displayNames, eventDate, fmtDate, fmtTime, mapsLink, waLink } from '../lib/util';
import { EVENTS } from '../lib/themes';

/* ====================================================================== */
/* Marigold & mango-leaf toran swaying at the top of the invitation       */
/* ====================================================================== */

export const TORAN_TYPES: EventType[] = ['wedding', 'engagement', 'housewarming', 'naming', 'halfsaree', 'dhoti', 'seemantham', 'upanayanam'];

export function Toran() {
  const id = useId().replace(/:/g, '');
  return (
    <svg className="toran-sway pointer-events-none absolute inset-x-0 top-0 z-30 block" width="100%" height="34" aria-hidden>
      <defs>
        <pattern id={`tor${id}`} width="44" height="34" patternUnits="userSpaceOnUse">
          <path d="M0 3H44" stroke="#9a6b1f" strokeWidth="1.5" />
          <path d="M22 4C27.5 12 26.5 24 22 32 17.5 24 16.5 12 22 4Z" fill="#3f7d2c" />
          <path d="M22 6V30" stroke="#2c5a1e" strokeWidth=".8" />
          <circle cx="11" cy="8" r="6.5" fill="#f59e0b" />
          <circle cx="11" cy="8" r="3.4" fill="#fcd34d" />
          <circle cx="33" cy="8" r="6.5" fill="#ea580c" />
          <circle cx="33" cy="8" r="3.4" fill="#fb923c" />
        </pattern>
      </defs>
      <rect width="100%" height="34" fill={`url(#tor${id})`} />
    </svg>
  );
}

/* ====================================================================== */
/* Thin gold reading-progress bar                                         */
/* ====================================================================== */

export function ScrollProgress({ root, theme }: { root: RefObject<HTMLDivElement>; theme: Theme }) {
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const on = () => {
      const max = el.scrollHeight - el.clientHeight;
      if (bar.current) bar.current.style.transform = `scaleX(${max > 0 ? el.scrollTop / max : 0})`;
    };
    on();
    el.addEventListener('scroll', on, { passive: true });
    return () => el.removeEventListener('scroll', on);
  }, [root]);
  return (
    <div className="pointer-events-none sticky top-0 z-40 h-0">
      <div ref={bar} className="h-[3px] origin-left" style={{ transform: 'scaleX(0)', background: `linear-gradient(90deg, ${theme.gold}, ${theme.gold2})`, boxShadow: `0 0 8px ${theme.gold}` }} />
    </div>
  );
}

/* ====================================================================== */
/* Save the Date — pull the tassel to unroll the scroll                   */
/* ====================================================================== */

const PULL: Record<Lang, string> = { en: 'Pull the tassel', te: 'దారాన్ని లాగండి', hi: 'डोरी खींचें' };
const STD: Record<Lang, string> = { en: 'Save the Date', te: 'తేదీ గుర్తుంచుకోండి', hi: 'तारीख याद रखें' };

export function SaveTheDateScroll({ inv, theme, onReveal }: { inv: PublicInvitation; theme: Theme; onReveal: () => void }) {
  const FULL = 236;
  const [h, setH] = useState(0);
  const [drag, setDrag] = useState(false);
  const [done, setDone] = useState(false);
  const y0 = useRef<number | null>(null);
  const moved = useRef(0);

  const reveal = () => {
    if (done) return;
    setDone(true);
    setH(FULL);
    onReveal();
  };
  const down = (e: React.PointerEvent) => {
    if (done) return;
    y0.current = e.clientY;
    moved.current = 0;
    setDrag(true);
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
  };
  const move = (e: React.PointerEvent) => {
    if (y0.current == null) return;
    const v = Math.max(0, Math.min(FULL, e.clientY - y0.current));
    moved.current = v;
    setH(v);
  };
  const up = () => {
    if (y0.current == null) return;
    y0.current = null;
    setDrag(false);
    if (moved.current > 70 || moved.current < 6) reveal(); // a pull or a simple tap
    else setH(0);
  };

  const d = eventDate(inv.date);
  return (
    <div className="flex flex-col items-center text-center">
      <p className="mb-4 font-display text-xs uppercase tracking-[0.35em] opacity-85">{STD[inv.lang]}</p>
      <div className="h-[10px] w-[270px] rounded-full shadow-md" style={{ background: `linear-gradient(${theme.gold2}, ${theme.gold} 60%, #7a5a1a)` }} />
      <div
        className="paper-texture w-[236px] overflow-hidden rounded-b-xl border-2 border-t-0 shadow-xl"
        style={{ height: h, background: theme.card, color: theme.cardInk, borderColor: theme.gold, transition: drag ? 'none' : 'height .8s cubic-bezier(.22,1,.36,1)' }}
      >
        <div className="flex h-[236px] flex-col items-center justify-center px-4">
          <span className="text-2xl">🪔</span>
          <p className="mt-1 font-display text-[11px] uppercase tracking-[0.3em] opacity-70">{fmtDate(inv.date, inv.lang, { weekday: 'long' })}</p>
          <p className="font-deco text-6xl leading-none" style={{ color: theme.accent }}>{d.getDate()}</p>
          <p className="font-display text-sm uppercase tracking-[0.25em]">{fmtDate(inv.date, inv.lang, { month: 'long', year: 'numeric' })}</p>
          {inv.time && <p className="mt-2 font-serif text-[15px] italic">{inv.timeLabel ? `${inv.timeLabel}: ` : ''}{fmtTime(inv.time, inv.lang)}</p>}
          {inv.venueName && <p className="mt-1 font-serif text-sm opacity-80">{inv.venueName}</p>}
        </div>
      </div>
      {!done && (
        <>
          <div
            role="button"
            tabIndex={0}
            aria-label={PULL[inv.lang]}
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={up}
            onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && reveal()}
            className="relative flex h-16 w-12 cursor-grab touch-none justify-center"
          >
            <span className="h-12 w-[3px]" style={{ background: theme.gold }} />
            <span className="absolute bottom-0 h-6 w-5 rounded-b-full rounded-t-md shadow-md" style={{ background: `linear-gradient(${theme.gold2}, ${theme.gold})` }} />
          </div>
          <motion.p className="mt-2 text-2xl" animate={{ y: [0, 8, 0] }} transition={{ repeat: Infinity, duration: 1.3 }}>👆</motion.p>
          <p className="text-xs tracking-wider opacity-75">{PULL[inv.lang]}</p>
        </>
      )}
    </div>
  );
}

/* ====================================================================== */
/* Festivity cards — swipeable, one colourful card per ceremony           */
/* ====================================================================== */

const LOOKS: [RegExp, string, string][] = [
  [/half ?saree|langa|\b(v?oni|onila)\b|ఓణీ/i, '🥻', 'linear-gradient(160deg,#ffd9ec,#e97fb0)'],
  [/dhoti|pancha|పంచె/i, '🧣', 'linear-gradient(160deg,#fff1c9,#d4a437)'],
  [/seemant|srimant|baby ?shower|godh|valaikappu|సీమంత/i, '🤰', 'linear-gradient(160deg,#e3f6ee,#9fd8bf)'],
  [/gajulu|bangle|choodi/i, '💛', 'linear-gradient(160deg,#fff0c2,#f2c14e)'],
  [/upanayan|janeu|thread|brahmopadesam|bhiksha|udakashanti|ఉపనయన/i, '🔱', 'linear-gradient(160deg,#ffe0b3,#e8590c)'],
  [/haldi|pasupu|mangala ?snanam/i, '🌼', 'linear-gradient(160deg,#fff3b0,#f7c948)'],
  [/mehe?n?di|gorintaku/i, '🌿', 'linear-gradient(160deg,#d9f2c4,#7fb85e)'],
  [/sangeet|music|dj|dance/i, '🎶', 'linear-gradient(160deg,#e9dcff,#a98bdf)'],
  [/pellikuthuru|pellikoduku|bride|groom/i, '🌺', 'linear-gradient(160deg,#ffe1d6,#f3a3a0)'],
  [/engage|nischitartham|ring|roka|sagai/i, '💍', 'linear-gradient(160deg,#ffe4ec,#e889a6)'],
  [/baraat|procession|edurukolu/i, '🐎', 'linear-gradient(160deg,#ffe2bf,#f0a35e)'],
  [/sumuhurt|muhurt|wedding|kalyan|vivah|marriage|talambralu|pheras/i, '🪔', 'linear-gradient(160deg,#b8475d,#6e1f2f)'],
  [/reception|party|cocktail/i, '🥂', 'linear-gradient(160deg,#d9e4ff,#8aa3e0)'],
  [/dinner|lunch|breakfast|bhojan|vindu|feast/i, '🍛', 'linear-gradient(160deg,#ffecc7,#f2b75e)'],
  [/vratham|puja|pooja|homam|gruha|griha|pravesh/i, '🪔', 'linear-gradient(160deg,#ffd9a8,#e8590c)'],
  [/birthday|cake/i, '🎂', 'linear-gradient(160deg,#ffd6e8,#f28bb6)'],
  [/naming|namakaranam|barasala|cradle|uyyala/i, '👶', 'linear-gradient(160deg,#d8f1ff,#88c6ea)'],
];

export function eventLook(title: string, theme: Theme): { emoji: string; bg: string } {
  const hit = LOOKS.find(([re]) => re.test(title));
  return hit ? { emoji: hit[1], bg: hit[2] } : { emoji: '✨', bg: `linear-gradient(160deg, ${theme.gold2}, ${theme.gold})` };
}

const COLORS: Record<string, string> = {
  yellow: '#f4c20d', red: '#c62828', maroon: '#7a1426', green: '#2e7d32', pink: '#ec7fa4', white: '#ffffff', cream: '#f8efd8',
  beige: '#e8d7b9', gold: '#d4a437', golden: '#d4a437', blue: '#2f6fd1', navy: '#1e2a5a', orange: '#f57c00', purple: '#7e57c2',
  lavender: '#b39ddb', peach: '#ffb38a', black: '#222', silver: '#c0c0c0', pastel: '#f6d5e5',
};
const swatch = (s: string) => Object.entries(COLORS).find(([k]) => new RegExp(`\\b${k}\\b`, 'i').test(s))?.[1];

const STATUS = {
  en: { today: 'Today ✨', tomorrow: 'Tomorrow', in: (n: number) => `In ${n} days`, done: 'Completed', dir: 'Directions' },
  te: { today: 'ఈ రోజు ✨', tomorrow: 'రేపు', in: (n: number) => `${n} రోజుల్లో`, done: 'పూర్తయింది', dir: 'దారి' },
  hi: { today: 'आज ✨', tomorrow: 'कल', in: (n: number) => `${n} दिन में`, done: 'संपन्न', dir: 'रास्ता' },
};

function status(e: EventItem, lang: Lang) {
  const s = STATUS[lang] || STATUS.en;
  const start = eventDate(e.date, e.time || '00:00');
  const day = eventDate(e.date);
  const today = new Date(new Date().toDateString());
  const n = Math.round((day.getTime() - today.getTime()) / 86400000);
  if (n < 0 || (n === 0 && Date.now() - start.getTime() > 6 * 3600000)) return { text: s.done, live: false, past: true };
  if (n === 0) return { text: s.today, live: true, past: false };
  if (n === 1) return { text: s.tomorrow, live: true, past: false };
  return { text: s.in(n), live: false, past: false };
}

export function EventCards({ inv, theme }: { inv: PublicInvitation; theme: Theme }) {
  const list = inv.events;
  const strip = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const single = list.length === 1;
  const s = STATUS[inv.lang] || STATUS.en;

  const onScroll = () => {
    const el = strip.current;
    if (!el) return;
    const card = el.firstElementChild as HTMLElement | null;
    const w = card ? card.offsetWidth + 14 : el.clientWidth;
    setAt(Math.max(0, Math.min(list.length - 1, Math.round(el.scrollLeft / w))));
  };
  const go = (i: number) => {
    const el = strip.current;
    const card = el?.children[i] as HTMLElement | undefined;
    if (el && card) el.scrollTo({ left: card.offsetLeft - (el.clientWidth - card.offsetWidth) / 2, behavior: 'smooth' });
  };

  return (
    <div>
      <div
        ref={strip}
        onScroll={onScroll}
        className={`no-scrollbar flex snap-x snap-mandatory gap-[14px] overflow-x-auto pb-4 ${single ? 'px-5' : 'px-[9%]'}`}
      >
        {list.map((e, i) => {
          const look = eventLook(e.title, theme);
          const st = status(e, inv.lang);
          const sw = e.dress ? swatch(e.dress) : undefined;
          return (
            <motion.div
              key={e.id}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.7, delay: Math.min(i, 3) * 0.08 }}
              className={`relative shrink-0 snap-center overflow-hidden rounded-[22px] border shadow-xl ${single ? 'w-full' : 'w-[82%]'} ${st.past ? 'opacity-70' : ''}`}
              style={{ borderColor: `${theme.gold}aa`, background: theme.card, color: theme.cardInk }}
            >
              <div className="relative flex h-32 items-center justify-center" style={{ background: look.bg }}>
                <span className="float-y text-6xl drop-shadow-lg">{look.emoji}</span>
                <span
                  className={`absolute right-3 top-3 rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider shadow ${st.live ? 'glow-pulse' : ''}`}
                  style={{ background: st.live ? theme.accent : '#ffffffd9', color: st.live ? '#fff' : '#4a1020' }}
                >
                  {st.text}
                </span>
                {list.length > 1 && <span className="absolute left-3 top-3 rounded-full bg-white/85 px-2 py-0.5 text-[10px] font-semibold text-stone-700">{i + 1}/{list.length}</span>}
              </div>
              <div className="px-5 pb-5 pt-4 text-center">
                <p className="font-display text-lg font-semibold tracking-wider" style={{ color: theme.accent }}>{e.title}</p>
                <div className="mx-auto mt-2 space-y-1 text-sm">
                  <p className="flex items-center justify-center gap-1.5"><CalendarHeart className="h-3.5 w-3.5 opacity-70" /> {fmtDate(e.date, inv.lang, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</p>
                  {e.time && <p className="flex items-center justify-center gap-1.5"><Clock className="h-3.5 w-3.5 opacity-70" /> {fmtTime(e.time, inv.lang)}{e.endTime ? ` – ${fmtTime(e.endTime, inv.lang)}` : ''}</p>}
                </div>
                {e.note && <p className="mt-2 font-serif text-[15px] italic leading-snug opacity-85">{e.note}</p>}
                {e.dress && (
                  <p className="mt-2 flex items-center justify-center gap-1.5 text-sm opacity-85">
                    {sw ? <i className="inline-block h-3.5 w-3.5 rounded-full border border-black/20" style={{ background: sw }} /> : <Shirt className="h-3.5 w-3.5" />} {e.dress}
                  </p>
                )}
                {e.venue && (
                  <a
                    href={mapsLink({ venueName: e.venue, venueAddress: '', mapUrl: '' })}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-3 inline-flex max-w-full items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium"
                    style={{ borderColor: `${theme.gold}aa` }}
                  >
                    <MapPin className="h-3.5 w-3.5 shrink-0" /> <span className="truncate">{e.venue}</span>
                  </a>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>
      {list.length > 1 && (
        <div className="flex justify-center gap-2">
          {list.map((e, i) => (
            <button key={e.id} type="button" aria-label={e.title} onClick={() => go(i)} className="h-2 rounded-full transition-all" style={{ width: i === at ? 22 : 8, background: theme.gold, opacity: i === at ? 1 : 0.4 }} />
          ))}
        </div>
      )}
      <p className="sr-only">{s.dir}</p>
    </div>
  );
}

/* ====================================================================== */
/* Venue actions: big directions button + copy address                    */
/* ====================================================================== */

export function VenueActions({ inv, theme, label }: { inv: PublicInvitation; theme: Theme; label: string }) {
  const [copied, setCopied] = useState(false);
  const addr = [inv.venueName, inv.venueAddress].filter(Boolean).join(', ');
  return (
    <div className="mt-4 flex flex-wrap justify-center gap-2">
      <a
        href={mapsLink(inv)}
        target="_blank"
        rel="noreferrer"
        className="flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold shadow-lg active:scale-95"
        style={{ background: `linear-gradient(135deg, ${theme.gold}, ${theme.gold2})`, color: theme.onGold || theme.bg1 }}
      >
        <Navigation className="h-4 w-4" /> {label}
      </a>
      {addr && (
        <button
          type="button"
          onClick={async () => { if (await copyText(addr)) { setCopied(true); setTimeout(() => setCopied(false), 2200); } }}
          className="flex items-center gap-2 rounded-full border px-5 py-2.5 text-sm font-medium active:scale-95"
          style={{ borderColor: `${theme.gold}99`, color: isLight(theme) ? theme.cardInk : theme.ink }}
        >
          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} {copied ? (inv.lang === 'te' ? 'కాపీ అయింది' : inv.lang === 'hi' ? 'कॉपी हो गया' : 'Copied') : (inv.lang === 'te' ? 'చిరునామా కాపీ' : inv.lang === 'hi' ? 'पता कॉपी करें' : 'Copy address')}
        </button>
      )}
    </div>
  );
}

/* ====================================================================== */
/* Live stream — for relatives who cannot travel                          */
/* ====================================================================== */

const LIVE = {
  en: { title: 'Watch Live', soon: 'Can’t make it in person? Join us online', now: 'LIVE NOW', btn: 'Watch the ceremony live', later: 'The live link opens on the day' },
  te: { title: 'ప్రత్యక్ష ప్రసారం', soon: 'రాలేకపోతున్నారా? ఆన్‌లైన్‌లో వీక్షించండి', now: 'ప్రత్యక్షం', btn: 'ప్రత్యక్ష ప్రసారం చూడండి', later: 'శుభదినాన లింక్ తెరుచుకుంటుంది' },
  hi: { title: 'लाइव देखें', soon: 'नहीं आ पा रहे? ऑनलाइन जुड़ें', now: 'लाइव', btn: 'समारोह लाइव देखें', later: 'लिंक शुभ दिन पर खुलेगा' },
};

/** True from 3 hours before the main event until the end of that day. */
export function isLiveNow(inv: PublicInvitation) {
  if (!inv.liveUrl || !inv.date) return false;
  const start = eventDate(inv.date, inv.time || '00:00').getTime() - 3 * 3600000;
  const end = eventDate(inv.date, '23:59').getTime() + 6 * 3600000;
  const now = Date.now();
  return now >= start && now <= end;
}

export function LiveStream({ inv, theme }: { inv: PublicInvitation; theme: Theme }) {
  const L = LIVE[inv.lang] || LIVE.en;
  const live = isLiveNow(inv);
  return (
    <div className="relative overflow-hidden rounded-[28px] border p-6 text-center" style={{ borderColor: `${theme.gold}77`, background: 'var(--glass)' }}>
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full" style={{ background: live ? '#dc2626' : `linear-gradient(135deg, ${theme.gold}, ${theme.gold2})`, color: live ? '#fff' : theme.onGold || theme.bg1 }}>
        <Radio className={`h-6 w-6 ${live ? 'animate-pulse' : ''}`} />
      </div>
      {live && <span className="mt-3 inline-block animate-pulse rounded-full bg-red-600 px-3 py-1 text-[11px] font-bold tracking-widest text-white">● {L.now}</span>}
      <p className="mt-3 font-display text-base tracking-wider" style={{ color: theme.gold2 }}>{L.title}</p>
      <p className="mt-1 font-serif text-[15px] italic opacity-85">{L.soon}</p>
      <a
        href={inv.liveUrl}
        target="_blank"
        rel="noreferrer"
        className={`mt-4 inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold shadow-lg active:scale-95 ${live ? 'glow-pulse' : ''}`}
        style={live ? { background: '#dc2626', color: '#fff' } : { background: `linear-gradient(135deg, ${theme.gold}, ${theme.gold2})`, color: theme.onGold || theme.bg1 }}
      >
        <Radio className="h-4 w-4" /> {L.btn}
      </a>
      {!live && <p className="mt-2 text-[11px] opacity-60">{fmtDate(inv.date, inv.lang, { day: 'numeric', month: 'long' })}{inv.time ? ` · ${fmtTime(inv.time, inv.lang)}` : ''}</p>}
    </div>
  );
}

/* ====================================================================== */
/* Contact persons — one tap to call or WhatsApp                          */
/* ====================================================================== */

export function Contacts({ inv, theme }: { inv: PublicInvitation; theme: Theme }) {
  const list = (inv.contacts || []).filter((c) => c.name.trim() && cleanPhone(c.phone).length >= 10);
  if (!list.length) return null;
  return (
    <div className="space-y-3">
      {list.map((c) => (
        <div key={c.id} className="flex items-center gap-3 rounded-2xl border p-3" style={{ borderColor: `${theme.gold}55`, background: 'var(--glass)' }}>
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full font-display text-lg" style={{ background: `linear-gradient(135deg, ${theme.gold}, ${theme.gold2})`, color: theme.onGold || theme.bg1 }}>
            {c.name.trim().charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0 flex-1 text-left">
            <p className="truncate font-serif text-lg leading-tight">{c.name}</p>
            {c.role && <p className="truncate text-xs opacity-70">{c.role}</p>}
          </div>
          <a href={`tel:+${cleanPhone(c.phone)}`} aria-label={`Call ${c.name}`} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border active:scale-95" style={{ borderColor: `${theme.gold}99`, color: theme.gold2 }}>
            <Phone className="h-4 w-4" />
          </a>
          <a href={waLink(`🙏 Namaste ${c.name}, `, c.phone)} target="_blank" rel="noreferrer" aria-label={`WhatsApp ${c.name}`} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white active:scale-95" style={{ background: '#25D366' }}>
            <MessageCircle className="h-4 w-4" />
          </a>
        </div>
      ))}
    </div>
  );
}

/* ====================================================================== */
/* Good to know — parking, stay, travel, food …                           */
/* ====================================================================== */

export const INFO_PRESETS: { icon: string; title: string; text: string }[] = [
  { icon: '🚗', title: 'Parking', text: 'Free parking is available at the venue.' },
  { icon: '🏨', title: 'Stay', text: 'Rooms are arranged for outstation guests — please let us know your travel plans.' },
  { icon: '🚆', title: 'Travel', text: 'The venue is 15 minutes from the railway station. Pick-up can be arranged.' },
  { icon: '🍽️', title: 'Food', text: 'Traditional vegetarian lunch will be served after the ceremony.' },
  { icon: '👶', title: 'Kids', text: 'Little ones are most welcome!' },
  { icon: '🎁', title: 'Gifts', text: 'Your blessings are the only gift we need.' },
  { icon: '☔', title: 'Weather', text: 'It may rain in the evening — please carry an umbrella.' },
  { icon: '📸', title: 'Photos', text: 'Share your photos with us using our hashtag.' },
];

export function GoodToKnow({ inv, theme }: { inv: PublicInvitation; theme: Theme }) {
  const list = (inv.info || []).filter((n) => n.title.trim() || n.text.trim());
  if (!list.length) return null;
  return (
    <div className={`grid gap-3 ${list.length > 1 ? 'grid-cols-2' : ''}`}>
      {list.map((n, i) => (
        <motion.div
          key={n.id}
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.6, delay: (i % 2) * 0.08 }}
          className={`rounded-2xl border p-4 text-center ${list.length % 2 === 1 && i === list.length - 1 && list.length > 1 ? 'col-span-2' : ''}`}
          style={{ borderColor: `${theme.gold}55`, background: 'var(--glass)' }}
        >
          <span className="text-3xl">{n.icon || '✨'}</span>
          <p className="mt-1 font-display text-sm tracking-wider" style={{ color: theme.gold2 }}>{n.title}</p>
          <p className="mt-1 font-serif text-[15px] leading-snug opacity-90">{n.text}</p>
        </motion.div>
      ))}
    </div>
  );
}

/* ====================================================================== */
/* Share with family — guests forward the invitation                      */
/* ====================================================================== */

export function ShareInvite({ inv, theme }: { inv: PublicInvitation; theme: Theme }) {
  const [done, setDone] = useState(false);
  const ev = EVENTS[inv.type];
  const label = inv.lang === 'te' ? 'కుటుంబంతో పంచుకోండి' : inv.lang === 'hi' ? 'परिवार के साथ साझा करें' : 'Share with family';
  const share = async () => {
    // never forward a personalised greeting: drop ?to=Name from the link
    const url = location.href.replace(/([?&])to=[^&#]*&?/, '$1').replace(/[?&]$/, '');
    const text = `💌 ${displayNames(inv)} — ${ev.title.en}\n${fmtDate(inv.date, 'en', { day: 'numeric', month: 'long', year: 'numeric' })}${inv.venueName ? ` · ${inv.venueName}` : ''}\n\nOpen the invitation:`;
    const nav = navigator as any;
    if (nav.share) {
      try { await nav.share({ title: document.title, text, url }); return; } catch { return; }
    }
    window.open(waLink(`${text}\n${url}`), '_blank');
    setDone(true);
  };
  return (
    <button
      type="button"
      onClick={share}
      className="mx-auto mt-6 flex items-center gap-2 rounded-full border px-6 py-2.5 text-sm font-medium active:scale-95"
      style={{ borderColor: `${theme.gold}99`, color: theme.gold2 }}
    >
      {done ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />} {label}
    </button>
  );
}
