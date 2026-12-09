import { AnimatePresence, motion } from 'framer-motion';
import {
  CalendarPlus, ChevronDown, Gem, Heart, MapPin, Music, Music2, RotateCcw, Send, Shirt, Sparkles, X,
} from 'lucide-react';
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';
import type { PublicInvitation } from '../types';
import { EVENTS, isLight, LANG_FONT, T, THEMES, type Theme } from '../lib/themes';
import { displayNames, downloadBlob, eventDate, fmtDate, fmtTime, mapsLink, parseYouTube, waLink } from '../lib/util';
import { buildIcs, googleCalendarLink } from '../lib/media';
import { MusicPlayer } from '../lib/music';
import { Particles, type ParticlesHandle } from '../components/Particles';
import { Avatar, Corner, Divider, GoldText, Mandala } from '../components/Ornaments';
import { BookCover, Envelope } from './Envelope';
import { Contacts, EventCards, GoodToKnow, isLiveNow, LiveStream, SaveTheDateScroll, ScrollProgress, ShareInvite, Toran, TORAN_TYPES, VenueActions } from './Extras';

type Stage = 'envelope' | 'intro' | 'main';

interface Ctx {
  inv: PublicInvitation;
  theme: Theme;
  t: Record<string, string>;
  root: RefObject<HTMLDivElement>;
  guest?: string;
  link?: string;
  pauseMusic: () => void;
  celebrate: () => void;
}
const C = createContext<Ctx>(null as any);
const useC = () => useContext(C);

export function Experience({ data, guest, embedded, link, startAt, backdrop = !embedded }: {
  data: PublicInvitation; guest?: string; embedded?: boolean; link?: string; startAt?: Stage; backdrop?: boolean;
}) {
  const theme = THEMES[data.theme] || THEMES.royal;
  const ev = EVENTS[data.type] || EVENTS.wedding;
  const t = T[data.lang] || T.en;
  const [stage, setStage] = useState<Stage>(startAt ?? 'envelope');
  const [musicOn, setMusicOn] = useState(false);
  const fx = useRef<ParticlesHandle>(null);
  const root = useRef<HTMLDivElement>(null);
  const song = parseYouTube(data.songVideo); // a famous song replaces the background tune
  const player = useMemo(() => new MusicPlayer(song ? 'none' : data.music, data.musicUrl), [data.music, data.musicUrl, !!song]);
  const songPlayer = useRef<any>(null);
  const songBox = useRef<HTMLDivElement>(null);
  const wantSong = useRef(false);
  const [songState, setSongState] = useState<'idle' | 'playing' | 'paused'>('idle');
  const [songShown, setSongShown] = useState(false);

  useEffect(() => {
    if (!song) return;
    let alive = true;
    let p: any;
    loadYouTubeApi().then((YT) => {
      if (!alive || !songBox.current) return;
      p = new YT.Player(songBox.current, {
        videoId: song.id,
        host: 'https://www.youtube-nocookie.com',
        width: '100%',
        height: '100%',
        playerVars: { start: song.start, playsinline: 1, rel: 0, modestbranding: 1, loop: 1, playlist: song.id },
        events: {
          onReady: () => { songPlayer.current = p; if (wantSong.current) p.playVideo(); },
          onStateChange: (e: any) => {
            if (e.data === 1) setSongState('playing');
            else if (e.data === 2 || e.data === 0) setSongState('paused');
          },
        },
      });
    });
    return () => { alive = false; songPlayer.current = null; try { p?.destroy(); } catch { /* gone */ } };
  }, [song?.id, song?.start]);

  const playSong = () => {
    wantSong.current = true;
    setSongShown(true);
    songPlayer.current?.playVideo?.(); // runs inside the tap, so phones allow the sound
  };
  const stopSong = () => {
    wantSong.current = false;
    songPlayer.current?.pauseVideo?.();
    setSongShown(false);
  };

  useEffect(() => () => player.dispose(), [player]);
  useEffect(() => {
    // full-page invitations (and demos) name the browser tab after the couple / host
    if (!embedded || backdrop) document.title = `💌 ${displayNames(data)} — ${ev.title.en}`;
  }, [data, embedded, backdrop]);
  useEffect(() => {
    if (embedded) return;
    // full-screen invitation: the page itself must never scroll (only the invitation inside it)
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    window.scrollTo(0, 0);
    return () => { html.style.overflow = prev; document.body.style.overflow = ''; };
  }, [embedded]);
  useEffect(() => setStage(startAt ?? 'envelope'), [startAt]);

  const startMusic = () => {
    if (song) return playSong();
    if (data.music === 'none') return;
    player.start();
    setMusicOn(true);
  };

  const monogram = ev.twoHosts && data.hostB?.name
    ? `${data.hostA.name.charAt(0)}${data.hostB.name.charAt(0)}`
    : data.hostA.name.charAt(0) || '✦';

  const pauseMusic = () => { player.stop(); setMusicOn(false); };
  const celebrate = () => { if (data.effects !== false) fx.current?.burst(undefined, undefined, ev.burst, 80); };
  const ctx: Ctx = { inv: data, theme, t, root, guest, link, pauseMusic, celebrate };
  const Cover = data.opening === 'book' ? BookCover : Envelope;
  const toranType = data.effects !== false && TORAN_TYPES.includes(data.type);
  const toran = stage === 'main' && toranType;

  return (
    <C.Provider value={ctx}>
      <div
        data-lang={data.lang}
        onScroll={(e) => { const el = e.currentTarget; if (el.scrollTop || el.scrollLeft) { el.scrollTop = 0; el.scrollLeft = 0; } }}
        className={`relative overflow-hidden ${embedded ? 'h-full w-full' : 'h-[100dvh] w-full'}`}
        style={{ background: `linear-gradient(170deg, ${theme.bg1} 0%, ${theme.bg2} 55%, ${theme.bg1} 100%)`, color: theme.ink, fontFamily: LANG_FONT[data.lang], ['--glass' as any]: isLight(theme) ? 'rgba(255,255,255,.7)' : 'rgba(255,255,255,.05)' }}
      >
        {/* desktop: soft photo backdrop fills the wide screen around the invitation column */}
        {stage === 'main' && data.gallery?.[0] && backdrop && (
          <div className="pointer-events-none absolute inset-0 hidden md:block" aria-hidden>
            <div className="absolute inset-0 scale-110 bg-cover bg-center opacity-40 blur-2xl" style={{ backgroundImage: `url("${data.gallery[0]}")` }} />
            <div className="absolute inset-0" style={{ background: `radial-gradient(ellipse at center, transparent 0%, ${theme.bg1}cc 70%)` }} />
          </div>
        )}
        <Particles
          ref={fx}
          kinds={ev.particles}
          gold={theme.gold2}
          active={data.effects !== false && stage !== 'envelope'}
          density={stage === 'intro' ? 34 : 16}
          className={`pointer-events-none absolute inset-0 ${stage === 'main' ? 'z-[1]' : 'z-20'}`}
        />

        <AnimatePresence mode="wait">
          {stage === 'envelope' && (
            <Cover
              key="env"
              theme={theme}
              monogram={monogram}
              title={ev.title[data.lang]}
              awaits={t.awaits}
              tapLabel={t.tap}
              skipLabel={t.skip}
              dear={t.dear}
              guest={guest}
              envelopeText={data.envelopeText}
              onTap={() => {
                startMusic();
                setTimeout(() => fx.current?.burst(undefined, undefined, ev.burst, 90), 700);
              }}
              onOpened={() => setStage('intro')}
              onSkip={() => {
                startMusic();
                setStage('main');
              }}
            />
          )}
          {stage === 'intro' && <Welcome key="intro" onDone={() => setStage('main')} />}
          {stage === 'main' && (
            <motion.div
              key="main"
              ref={root}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.9 }}
              className="no-scrollbar absolute inset-0 z-[2] overflow-y-auto overflow-x-hidden scroll-smooth"
            >
              <Main onReplay={() => setStage('envelope')} onFireworks={() => fx.current?.fireworks(6)} />
            </motion.div>
          )}
        </AnimatePresence>

        {toran && <Toran />}

        {/* Now playing: the famous song in a small visible player (starts when the envelope is tapped) */}
        {song && (
          <div
            className={`absolute bottom-[84px] left-3 z-40 transition-all duration-500 ${songShown ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-6 opacity-0'}`}
            style={{ width: 200 }}
          >
            <div className="mb-1.5 flex items-center justify-between gap-2 rounded-full px-3 py-1 text-[11px] shadow-lg backdrop-blur-md" style={{ background: `${theme.bg1}e6`, color: theme.gold2, border: `1px solid ${theme.gold}66` }}>
              <span className="truncate">{songState === 'playing' ? '🎶 Now playing' : '🎵 Our song'}{data.songTitle ? ` · ${data.songTitle.split(' — ')[0]}` : ''}</span>
              <button type="button" onClick={stopSong} aria-label="Close song" className="shrink-0 rounded-full px-1 text-sm leading-none opacity-80 hover:opacity-100">✕</button>
            </div>
            <div className="overflow-hidden rounded-2xl shadow-2xl" style={{ width: 200, height: 200, border: `2px solid ${theme.gold}`, background: '#000' }}>
              <div className="relative h-full w-full [&_iframe]:absolute [&_iframe]:inset-0 [&_iframe]:h-full [&_iframe]:w-full"><div ref={songBox} /></div>
            </div>
          </div>
        )}

        {stage !== 'envelope' && song && (
          <button
            type="button"
            onClick={() => (songShown && songState === 'playing' ? stopSong() : playSong())}
            aria-label={t.music}
            className={`absolute right-3 ${toranType ? 'top-9' : 'top-3'} z-40 flex h-10 w-10 items-center justify-center rounded-full border backdrop-blur-md`}
            style={{ borderColor: `${theme.gold}88`, background: '#00000040', color: theme.gold2 }}
          >
            {songShown && songState === 'playing' ? <Music className="h-4 w-4 animate-pulse" /> : <Music2 className="h-4 w-4 opacity-50" />}
            {!(songShown && songState === 'playing') && <span className="absolute h-[2px] w-5 rotate-45 rounded" style={{ background: theme.gold2 }} />}
          </button>
        )}
        {stage !== 'envelope' && !song && data.music !== 'none' && (
          <button
            type="button"
            onClick={() => setMusicOn(player.toggle())}
            aria-label={t.music}
            className={`absolute right-3 ${toranType ? 'top-9' : 'top-3'} z-40 flex h-10 w-10 items-center justify-center rounded-full border backdrop-blur-md`}
            style={{ borderColor: `${theme.gold}88`, background: '#00000040', color: theme.gold2 }}
          >
            {musicOn ? <Music className="h-4 w-4 animate-pulse" /> : <Music2 className="h-4 w-4 opacity-50" />}
            {!musicOn && <span className="absolute h-[2px] w-5 rotate-45 rounded" style={{ background: theme.gold2 }} />}
          </button>
        )}
      </div>
    </C.Provider>
  );
}

/* ====================================================================== */
/* Stage 2 — cinematic welcome                                           */
/* ====================================================================== */

function Welcome({ onDone }: { onDone: () => void }) {
  const { inv, theme, t } = useC();
  const ev = EVENTS[inv.type];
  const line = ev.welcomeLine[inv.lang];
  const two = ev.twoHosts && !!inv.hostB?.name;
  const [canGo, setCanGo] = useState(false);

  useEffect(() => {
    const a = setTimeout(() => setCanGo(true), 2600);
    const b = setTimeout(onDone, 7500);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, []);

  const Icon = inv.type === 'birthday' ? Sparkles : inv.type === 'housewarming' ? Sparkles : two ? Gem : Heart;

  return (
    <motion.div
      className="absolute inset-0 z-10 flex flex-col items-center justify-center px-6 text-center"
      style={{ background: `radial-gradient(ellipse at 50% 40%, ${theme.bg2}, ${theme.bg1} 80%)` }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, filter: 'blur(8px)', transition: { duration: 0.8 } }}
      onClick={() => canGo && onDone()}
    >
      <Mandala color={theme.gold} className="spin-slow pointer-events-none absolute left-1/2 top-1/2 w-[520px] -translate-x-1/2 -translate-y-1/2 opacity-[0.12]" />

      <motion.p
        className="relative z-10 mb-10 max-w-xs font-serif text-xl italic leading-relaxed"
        initial="h" animate="s"
        variants={{ s: { transition: { staggerChildren: 0.12 } } }}
      >
        {line.split(' ').map((w, i) => (
          <motion.span key={i} className="inline-block whitespace-pre" variants={{ h: { opacity: 0, y: 12, filter: 'blur(6px)' }, s: { opacity: 1, y: 0, filter: 'blur(0px)' } }} transition={{ duration: 0.7 }}>
            {w}{' '}
          </motion.span>
        ))}
      </motion.p>

      <div className="relative z-10 flex items-center justify-center">
        <motion.div initial={{ x: -140, opacity: 0, rotate: -12 }} animate={{ x: two ? 14 : 0, opacity: 1, rotate: 0 }} transition={{ delay: 0.9, duration: 1.3, ease: [0.22, 1, 0.36, 1] }}>
          <Avatar person={inv.hostA} ring={theme.gold} size={two ? 118 : 150} />
        </motion.div>
        {two && (
          <>
            <motion.div
              className="relative z-10 flex h-12 w-12 items-center justify-center rounded-full"
              style={{ background: `radial-gradient(circle, ${theme.gold2}, ${theme.gold})`, boxShadow: `0 0 30px ${theme.gold}` }}
              initial={{ scale: 0, rotate: -180 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ delay: 2, type: 'spring', stiffness: 160, damping: 12 }}
            >
              <Icon className="h-6 w-6" style={{ color: theme.onGold || theme.bg1 }} fill={theme.bg1} />
            </motion.div>
            <motion.div initial={{ x: 140, opacity: 0, rotate: 12 }} animate={{ x: -14, opacity: 1, rotate: 0 }} transition={{ delay: 0.9, duration: 1.3, ease: [0.22, 1, 0.36, 1] }}>
              <Avatar person={inv.hostB} ring={theme.gold} size={118} />
            </motion.div>
          </>
        )}
      </div>

      <motion.h1
        className="relative z-10 mt-10 font-script text-5xl leading-tight sm:text-6xl"
        initial={{ opacity: 0, scale: 0.85, letterSpacing: '0.2em' }}
        animate={{ opacity: 1, scale: 1, letterSpacing: '0em' }}
        transition={{ delay: 2.3, duration: 1.4 }}
      >
        <GoldText gold={theme.gold} gold2={theme.gold2}>
          {two ? (
            <>
              {inv.hostA.name} <span className="font-serif text-3xl not-italic" style={{ color: theme.accent, WebkitTextFillColor: theme.accent }}>❤</span> {inv.hostB!.name}
            </>
          ) : (
            inv.hostA.name
          )}
        </GoldText>
      </motion.h1>
      <motion.p className="relative z-10 mt-3 font-display text-sm uppercase tracking-[0.4em]" initial={{ opacity: 0 }} animate={{ opacity: 0.85 }} transition={{ delay: 3.4, duration: 1 }}>
        {ev.tagline[inv.lang]}
        {inv.age ? ` · ${inv.age}` : ''}
      </motion.p>

      <motion.button
        type="button"
        onClick={onDone}
        className="relative z-10 mt-12 flex items-center gap-2 rounded-full border px-6 py-2.5 font-display text-xs tracking-[0.3em] backdrop-blur"
        style={{ borderColor: theme.gold, color: theme.gold2, background: '#0003' }}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: canGo ? 1 : 0, y: canGo ? 0 : 10 }}
      >
        {t.continue.toUpperCase()} <ChevronDown className="h-4 w-4" />
      </motion.button>

      <button type="button" onClick={onDone} className="absolute left-4 top-4 z-20 text-xs tracking-wider opacity-60">
        {t.skip} ›
      </button>
    </motion.div>
  );
}

/* ====================================================================== */
/* Stage 3+ — scrolling invitation                                        */
/* ====================================================================== */

function Reveal({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  const { root } = useC();
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ root, once: true, amount: 0.2 }}
      transition={{ duration: 0.9, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

function SectionTitle({ children }: { children: ReactNode }) {
  const { theme } = useC();
  return (
    <div className="mb-6 text-center">
      <h2 className="font-display text-lg uppercase tracking-[0.3em]">
        <GoldText gold={theme.gold} gold2={theme.gold2}>{children}</GoldText>
      </h2>
      <Divider color={theme.gold} className="mx-auto mt-2 h-5 w-48" />
    </div>
  );
}

function Main({ onReplay, onFireworks }: { onReplay: () => void; onFireworks: () => void }) {
  const { inv, theme, t, guest, root, celebrate } = useC();
  const ev = EVENTS[inv.type];
  const two = ev.twoHosts && !!inv.hostB?.name;
  const reveal = inv.reveal ?? (inv.scratchReveal ? 'scratch' : 'scroll');
  const [calOpen, setCalOpen] = useState(false);
  const heroPhoto = inv.gallery?.[0];

  return (
    <div className="relative mx-auto max-w-md pb-28 md:max-w-xl">
      <ScrollProgress root={root} theme={theme} />
      {/* hero */}
      <section className="relative flex min-h-[100%] flex-col items-center justify-center overflow-hidden px-6 pb-16 pt-20 text-center" style={{ minHeight: '92vh' }}>
        {heroPhoto && (
          <motion.div
            className="pointer-events-none absolute inset-0"
            initial={{ opacity: 0, scale: 1.15 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 2.4, ease: 'easeOut' }}
            style={{ backgroundImage: isLight(theme) ? `linear-gradient(180deg, ${theme.bg2}f2 0%, ${theme.bg2}d0 40%, ${theme.bg2}e8 75%, ${theme.bg1} 100%), url("${heroPhoto}")` : `linear-gradient(180deg, ${theme.bg1}e6 0%, ${theme.bg1}88 40%, ${theme.bg1}cc 75%, ${theme.bg1} 100%), url("${heroPhoto}")`, backgroundSize: 'cover', backgroundPosition: 'center 25%' }}
          />
        )}
        <Mandala color={theme.gold} className="spin-slow pointer-events-none absolute left-1/2 top-[44%] w-[460px] -translate-x-1/2 -translate-y-1/2 opacity-[0.1]" />
        {guest && (
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="relative mb-8 rounded-2xl border px-5 py-3 backdrop-blur-sm" style={{ borderColor: `${theme.gold}66`, background: '#00000025' }}>
            <p className="font-serif text-lg italic" style={{ color: theme.gold2 }}>{t.dear} {guest},</p>
            <p className="mt-1 font-serif text-[15px] leading-snug opacity-90">
              {inv.lang === 'en' ? 'we warmly invite you to bless us on our special day.' : t.celebrate}
            </p>
          </motion.div>
        )}
        {inv.blessing && <motion.p initial={{ opacity: 0 }} animate={{ opacity: 0.85 }} transition={{ delay: 0.4 }} className="relative font-serif text-sm tracking-wider" style={{ color: theme.gold2 }}>{inv.blessing}</motion.p>}
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 0.8 }} transition={{ delay: 0.6 }} className="relative mt-4 font-display text-xs uppercase tracking-[0.45em]">{ev.title[inv.lang]}</motion.p>
        <motion.h1 initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8, duration: 1.2 }} className="relative mt-6 font-script text-[3.6rem] leading-[1.05]">
          <GoldText gold={theme.gold} gold2={theme.gold2}>
            {two ? (<>{inv.hostA.name}<br /><span className="font-serif text-3xl">&amp;</span><br />{inv.hostB!.name}</>) : inv.hostA.name}
          </GoldText>
        </motion.h1>
        {inv.age && <p className="relative mt-2 font-display text-sm tracking-[0.3em] opacity-80">{inv.age}</p>}
        <Divider color={theme.gold} className="relative mx-auto mt-6 h-6 w-60" />
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.3 }} className="relative mt-4 font-display text-base tracking-[0.2em]">
          {fmtDate(inv.date, inv.lang, { day: 'numeric', month: 'long', year: 'numeric' })}
        </motion.p>
        {inv.venueName && <p className="relative mt-1 font-serif text-base italic opacity-80">{inv.venueName}</p>}
        <motion.div className="absolute bottom-6 left-1/2 -translate-x-1/2" animate={{ y: [0, 8, 0] }} transition={{ repeat: Infinity, duration: 2 }}>
          <ChevronDown className="h-6 w-6" style={{ color: theme.gold }} />
        </motion.div>
      </section>

      {/* main card */}
      <section className="px-4">
        <Reveal>
          <InviteCard />
        </Reveal>
      </section>

      {/* meet the couple */}
      {(inv.hostA.bio || inv.hostB?.bio) && (
        <section className="px-5 pt-20">
          <SectionTitle>{inv.lang === 'te' ? 'మా గురించి' : inv.lang === 'hi' ? 'हमारे बारे में' : two ? 'Meet the Couple' : 'About'}</SectionTitle>
          <div className="space-y-5">
            {[inv.hostA, ...(two ? [inv.hostB!] : [])].filter((p) => p.bio).map((p, i) => (
              <Reveal key={i} delay={i * 0.1}>
                <div className={`flex items-center gap-4 rounded-3xl border p-4 ${i % 2 ? 'flex-row-reverse text-right' : ''}`} style={{ borderColor: `${theme.gold}55`, background: 'var(--glass)' }}>
                  <Avatar person={p} ring={theme.gold} size={84} />
                  <div className="min-w-0">
                    <p className="font-script text-3xl leading-tight" style={{ color: theme.gold2 }}>{p.name}</p>
                    <p className="mt-1 font-serif text-[15px] italic leading-snug opacity-90">“{p.bio}”</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {/* love story */}
      {inv.story && inv.story.length > 0 && (
        <section className="px-5 pt-20">
          <SectionTitle>{inv.lang === 'te' ? 'మా ప్రేమ కథ' : inv.lang === 'hi' ? 'हमारी कहानी' : 'Our Story'}</SectionTitle>
          <div className="relative">
            <div className="absolute bottom-4 left-1/2 top-4 w-px -translate-x-1/2" style={{ background: `linear-gradient(${theme.gold}00, ${theme.gold}, ${theme.gold}00)` }} />
            {inv.story.map((st, i) => (
              <Reveal key={st.id} delay={i * 0.08} className={`relative mb-8 flex ${i % 2 ? 'justify-start' : 'justify-end'}`}>
                <span className="absolute left-1/2 top-3 z-10 flex h-10 w-10 -translate-x-1/2 items-center justify-center rounded-full text-lg shadow-lg" style={{ background: `linear-gradient(135deg, ${theme.gold}, ${theme.gold2})` }}>{st.emoji || '❤️'}</span>
                <div className={`w-[calc(50%-28px)] rounded-2xl border p-3 ${i % 2 ? 'text-right' : ''}`} style={{ borderColor: `${theme.gold}55`, background: 'var(--glass)' }}>
                  {st.when && <p className="text-[10px] font-semibold uppercase tracking-widest opacity-70">{st.when}</p>}
                  <p className="font-display text-sm tracking-wide" style={{ color: theme.gold2 }}>{st.title}</p>
                  <p className="mt-1 font-serif text-sm leading-snug opacity-90">{st.text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {/* schedule */}
      {inv.events?.length > 0 && (
        <section className="pt-20">
          <div className="px-5"><SectionTitle>{t.schedule}</SectionTitle></div>
          <EventCards inv={inv} theme={theme} />
        </section>
      )}

      {/* countdown */}
      <section className="px-5 pt-20">
        {reveal === 'scratch' && <Reveal className="mb-6"><ScratchDate onReveal={() => { celebrate(); onFireworks(); }} /></Reveal>}
        {reveal === 'scroll' && <Reveal className="mb-10"><SaveTheDateScroll inv={inv} theme={theme} onReveal={() => { celebrate(); onFireworks(); }} /></Reveal>}
        <Reveal><Countdown /></Reveal>
      </section>

      {/* live stream */}
      {inv.liveUrl && (
        <section className="px-5 pt-10">
          <Reveal><LiveStream inv={inv} theme={theme} /></Reveal>
        </section>
      )}

      {/* gallery */}
      {inv.gallery?.length > 0 && (
        <section className="pt-20">
          <SectionTitle>{t.gallery}</SectionTitle>
          <Gallery />
        </section>
      )}

      {/* families */}
      {inv.families && inv.families.some((f) => f.members.trim()) && (
        <section className="px-5 pt-20">
          <SectionTitle>{inv.lang === 'te' ? 'ఆహ్వానించువారు' : inv.lang === 'hi' ? 'निवेदक' : 'With Love'}</SectionTitle>
          <p className="-mt-3 mb-6 text-center font-serif text-base italic opacity-80">{inv.lang === 'te' ? 'మీ రాకకై ఎదురుచూస్తూ' : inv.lang === 'hi' ? 'आपके आगमन की प्रतीक्षा में' : 'Awaiting your gracious presence'}</p>
          <div className={`grid gap-4 ${inv.families.length > 1 ? 'sm:grid-cols-2' : ''}`}>
            {inv.families.filter((f) => f.members.trim()).map((f, i) => (
              <Reveal key={f.id} delay={i * 0.1}>
                <div className="h-full rounded-3xl border p-5 text-center" style={{ borderColor: `${theme.gold}55`, background: 'var(--glass)' }}>
                  <p className="font-display text-xs uppercase tracking-[0.3em]" style={{ color: theme.gold2 }}>{f.title}</p>
                  <Divider color={theme.gold} className="mx-auto my-2 h-4 w-28" />
                  {f.members.split(/\r?\n/).filter(Boolean).map((m, k) => <p key={k} className="font-serif text-[17px] leading-relaxed">{m}</p>)}
                </div>
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {/* wishes wall */}
      {inv.wishes && inv.wishes.length > 0 && (
        <section className="pt-20">
          <div className="px-5"><SectionTitle>{inv.lang === 'te' ? 'శుభాకాంక్షలు' : inv.lang === 'hi' ? 'शुभकामनाएं' : 'Wishes from Loved Ones'}</SectionTitle></div>
          <div className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-2">
            {inv.wishes.map((w) => (
              <div key={w.id} className="w-[78%] shrink-0 snap-center rounded-3xl border p-5 sm:w-[60%]" style={{ borderColor: `${theme.gold}55`, background: 'var(--glass)' }}>
                <p className="font-serif text-3xl leading-none" style={{ color: theme.gold }}>“</p>
                <p className="font-serif text-[15px] italic leading-relaxed opacity-90">{w.text}</p>
                <p className="mt-3 text-xs font-semibold uppercase tracking-widest" style={{ color: theme.gold2 }}>— {w.name}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* location & actions */}
      <section className="px-5 pt-20">
        <SectionTitle>{t.venue}</SectionTitle>
        <Reveal>
          <div className="overflow-hidden rounded-3xl border" style={{ borderColor: `${theme.gold}66`, background: 'var(--glass)' }}>
            {(inv.venueName || inv.venueAddress) && (
              <iframe
                title="map"
                loading="lazy"
                className="h-48 w-full border-0 grayscale-[30%]"
                src={`https://www.google.com/maps?q=${encodeURIComponent([inv.venueName, inv.venueAddress].filter(Boolean).join(', '))}&output=embed`}
              />
            )}
            <div className="p-5 text-center">
              <p className="font-display text-lg tracking-wider" style={{ color: theme.gold2 }}>{inv.venueName}</p>
              {inv.venueAddress && <p className="mt-1 font-serif text-base opacity-85">{inv.venueAddress}</p>}
              <VenueActions inv={inv} theme={theme} label={t.location} />
            </div>
          </div>
        </Reveal>
        <div className="mt-6 grid grid-cols-2 gap-3">
          <ActionBtn icon={<CalendarPlus className="h-5 w-5" />} label={t.save} onClick={() => setCalOpen(true)} />
          <ActionBtn icon={<Heart className="h-5 w-5" />} label={t.wishes} href={waLink(wishText(inv, guest), inv.hostPhone)} />
        </div>
        {(inv.dressCode || inv.hashtag) && (
          <div className="mt-6 flex flex-wrap justify-center gap-2 text-sm">
            {inv.dressCode && <span className="flex items-center gap-1.5 rounded-full border px-3 py-1.5" style={{ borderColor: `${theme.gold}55` }}><Shirt className="h-3.5 w-3.5" /> {t.dress}: {inv.dressCode}</span>}
            {inv.hashtag && <span className="rounded-full border px-3 py-1.5" style={{ borderColor: `${theme.gold}55`, color: theme.gold2 }}>{inv.hashtag}</span>}
          </div>
        )}
      </section>

      {/* good to know */}
      {inv.info?.some((n) => n.title.trim() || n.text.trim()) && (
        <section className="px-5 pt-20">
          <SectionTitle>{inv.lang === 'te' ? 'ముఖ్య సమాచారం' : inv.lang === 'hi' ? 'ज़रूरी जानकारी' : 'Good to Know'}</SectionTitle>
          <GoodToKnow inv={inv} theme={theme} />
        </section>
      )}

      {/* contact persons */}
      {inv.contacts?.some((c) => c.name.trim() && c.phone.trim()) && (
        <section className="px-5 pt-20">
          <SectionTitle>{inv.lang === 'te' ? 'సంప్రదించండి' : inv.lang === 'hi' ? 'संपर्क करें' : 'For Any Help'}</SectionTitle>
          <Reveal><Contacts inv={inv} theme={theme} /></Reveal>
        </section>
      )}

      {/* RSVP */}
      {inv.rsvpEnabled && (
        <section className="px-5 pt-20">
          <SectionTitle>RSVP</SectionTitle>
          <Reveal><Rsvp /></Reveal>
        </section>
      )}

      {/* thank you */}
      <section className="px-6 pb-10 pt-24 text-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true, amount: 0.6 }}
          transition={{ duration: 1 }}
          onViewportEnter={() => inv.effects !== false && onFireworks()}
        >
          <p className="font-script text-6xl"><GoldText gold={theme.gold} gold2={theme.gold2}>{t.thanks}</GoldText></p>
          <p className="mx-auto mt-4 max-w-xs font-serif text-lg italic opacity-90">{t.thanksMsg}</p>
          <Divider color={theme.gold} className="mx-auto mt-6 h-6 w-56" />
          {inv.invitedBy && <p className="mt-4 whitespace-pre-line font-serif text-lg" style={{ color: theme.gold2 }}>{inv.invitedBy}</p>}
          <ShareInvite inv={inv} theme={theme} />
          <button type="button" onClick={onReplay} className="mx-auto mt-10 flex items-center gap-2 rounded-full border px-5 py-2 text-xs tracking-widest opacity-80" style={{ borderColor: `${theme.gold}88` }}>
            <RotateCcw className="h-3.5 w-3.5" /> {t.replay}
          </button>
          {inv.brand && <p className="mt-10 text-[11px] tracking-wider opacity-50">Crafted with ❤ by {inv.brand}</p>}
        </motion.div>
      </section>

      {/* sticky dock */}
      <div className="pointer-events-none sticky bottom-3 z-30 flex justify-center px-4">
        <div className="pointer-events-auto flex items-center gap-1 rounded-full border p-1.5 shadow-2xl backdrop-blur-xl" style={{ borderColor: `${theme.gold}66`, background: `${theme.bg1}cc` }}>
          {isLiveNow(inv) && <a href={inv.liveUrl} target="_blank" rel="noreferrer" className="flex h-11 animate-pulse items-center gap-1 rounded-full bg-red-600 px-3 text-[11px] font-bold text-white" aria-label="Watch live">● LIVE</a>}
          <DockBtn href={mapsLink(inv)} label={t.location}><MapPin className="h-4 w-4" /></DockBtn>
          <DockBtn onClick={() => setCalOpen(true)} label={t.save}><CalendarPlus className="h-4 w-4" /></DockBtn>
          {inv.rsvpEnabled && <DockBtn onClick={() => document.getElementById('rsvp')?.scrollIntoView({ behavior: 'smooth' })} label="RSVP"><Send className="h-4 w-4" /></DockBtn>}
          <DockBtn href={waLink(wishText(inv, guest), inv.hostPhone)} label={t.wishes} primary><Heart className="h-4 w-4" fill="currentColor" /></DockBtn>
        </div>
      </div>

      <AnimatePresence>{calOpen && <CalendarSheet onClose={() => setCalOpen(false)} />}</AnimatePresence>
    </div>
  );
}

function wishText(inv: PublicInvitation, guest?: string) {
  const ev = EVENTS[inv.type];
  return `💐 Heartiest congratulations, ${displayNames(inv)}! 💐\n\nWishing you a lifetime of love, happiness and togetherness on your ${ev.label.toLowerCase()}. 🎉❤️${guest ? `\n\n— ${guest}` : ''}`;
}

function ActionBtn({ icon, label, href, onClick }: { icon: ReactNode; label: string; href?: string; onClick?: () => void }) {
  const { theme } = useC();
  const cls = 'flex flex-col items-center gap-2 rounded-2xl border px-2 py-4 text-center text-[12px] font-medium leading-tight transition active:scale-95';
  const style = { borderColor: `${theme.gold}66`, background: `linear-gradient(160deg, #ffffff14, #ffffff05)` };
  const inner = (
    <>
      <span className="flex h-11 w-11 items-center justify-center rounded-full" style={{ background: `linear-gradient(135deg, ${theme.gold}, ${theme.gold2})`, color: theme.onGold || theme.bg1 }}>{icon}</span>
      {label}
    </>
  );
  return href ? <a href={href} target="_blank" rel="noreferrer" className={cls} style={style}>{inner}</a> : <button type="button" onClick={onClick} className={cls} style={style}>{inner}</button>;
}

function DockBtn({ children, label, href, onClick, primary }: { children: ReactNode; label: string; href?: string; onClick?: () => void; primary?: boolean }) {
  const { theme } = useC();
  const cls = 'flex h-11 items-center gap-1.5 rounded-full px-4 text-xs font-medium';
  const style = primary ? { background: `linear-gradient(135deg, ${theme.gold}, ${theme.gold2})`, color: theme.onGold || theme.bg1 } : { color: theme.ink };
  return href ? (
    <a href={href} target="_blank" rel="noreferrer" className={cls} style={style} aria-label={label}>{children}{primary && <span>{label}</span>}</a>
  ) : (
    <button type="button" onClick={onClick} className={cls} style={style} aria-label={label}>{children}</button>
  );
}

/* ---------------- the premium card ---------------- */

export function InviteCard() {
  const { inv, theme, t } = useC();
  const ev = EVENTS[inv.type];
  const two = ev.twoHosts && !!inv.hostB?.name;
  const ink = theme.cardInk;
  return (
    <div className="relative rounded-[28px] p-[3px] shadow-[0_30px_80px_-20px_rgba(0,0,0,.7)]" style={{ background: `linear-gradient(135deg, ${theme.gold}, ${theme.gold2}, ${theme.gold}, #8a6414, ${theme.gold})` }}>
      <div className="paper-texture relative overflow-hidden rounded-[25px] px-6 py-12 text-center" style={{ background: theme.card, color: ink }}>
        <div className="pointer-events-none absolute inset-3 rounded-[18px] border" style={{ borderColor: `${theme.gold}aa` }} />
        <div className="pointer-events-none absolute inset-[18px] rounded-[14px] border border-dashed" style={{ borderColor: `${theme.gold}66` }} />
        <Corner color={theme.gold} className="absolute left-2 top-2 h-20 w-20" />
        <Corner color={theme.gold} className="absolute right-2 top-2 h-20 w-20 -scale-x-100" />
        <Corner color={theme.gold} className="absolute bottom-2 left-2 h-20 w-20 -scale-y-100" />
        <Corner color={theme.gold} className="absolute bottom-2 right-2 h-20 w-20 -scale-100" />
        <Mandala color={theme.gold} className="pointer-events-none absolute left-1/2 top-1/2 w-[380px] -translate-x-1/2 -translate-y-1/2 opacity-[0.08]" />

        <div className="relative">
          {inv.blessing && <p className="font-serif text-sm font-semibold tracking-wide" style={{ color: theme.accent }}>{inv.blessing}</p>}
          <p className="mt-3 font-display text-[11px] uppercase tracking-[0.35em] opacity-70">{inv.headline}</p>

          <div className="mt-6 flex items-center justify-center gap-3">
            <Avatar person={inv.hostA} ring={theme.gold} size={two ? 92 : 120} />
            {two && <Avatar person={inv.hostB} ring={theme.gold} size={92} />}
          </div>

          <div className="mt-6">
            <PersonBlock name={inv.hostA.name} parents={inv.hostA.parents} family={inv.hostA.family} grand={inv.hostA.grand} />
            {two && (
              <>
                <p className="my-2 font-script text-3xl" style={{ color: theme.accent }}>{inv.type === 'wedding' ? 'weds' : '&'}</p>
                <PersonBlock name={inv.hostB!.name} parents={inv.hostB!.parents} family={inv.hostB!.family} grand={inv.hostB!.grand} />
              </>
            )}
            {inv.age && <p className="mt-1 font-display text-sm tracking-[0.25em]">{inv.age}</p>}
          </div>

          <Divider color={theme.gold} className="mx-auto my-6 h-6 w-52" />

          {inv.message && <p className="mx-auto max-w-[19rem] whitespace-pre-line font-serif text-[17px] leading-relaxed">{inv.message}</p>}

          <div className="mx-auto mt-8 grid max-w-[18rem] grid-cols-[1fr_auto_1fr] items-center gap-3">
            <div className="border-y py-2 font-display text-xs uppercase tracking-[0.2em]" style={{ borderColor: `${theme.gold}aa` }}>
              {fmtDate(inv.date, inv.lang, { weekday: 'long' })}
            </div>
            <div className="leading-none">
              <p className="font-display text-[11px] uppercase tracking-widest opacity-70">{fmtDate(inv.date, inv.lang, { month: 'short' })}</p>
              <p className="font-deco text-5xl" style={{ color: theme.accent }}>{eventDate(inv.date).getDate()}</p>
              <p className="font-display text-[11px] tracking-widest opacity-70">{eventDate(inv.date).getFullYear()}</p>
            </div>
            <div className="border-y py-2 font-display text-xs uppercase tracking-[0.2em]" style={{ borderColor: `${theme.gold}aa` }}>
              {inv.time ? fmtTime(inv.time, inv.lang) : inv.lang === 'te' ? 'సమయం త్వరలో' : inv.lang === 'hi' ? 'समय जल्द' : 'Time TBC'}
            </div>
          </div>
          {inv.time && <p className="mt-3 font-serif text-sm italic opacity-80">{inv.timeLabel}: {fmtTime(inv.time, inv.lang)}</p>}

          {inv.venueName && (
            <div className="mt-6">
              <p className="font-display text-[11px] uppercase tracking-[0.35em] opacity-60">{t.venue}</p>
              <p className="mt-1 font-display text-base font-semibold tracking-wide">{inv.venueName}</p>
              {inv.venueAddress && <p className="font-serif text-[15px] opacity-80">{inv.venueAddress}</p>}
            </div>
          )}

          {inv.invitedBy && (
            <p className="mt-8 whitespace-pre-line font-serif text-base italic" style={{ color: theme.accent }}>{inv.invitedBy}</p>
          )}
        </div>
      </div>
    </div>
  );

  function PersonBlock({ name, parents, family, grand }: { name: string; parents?: string; family?: string; grand?: string }) {
    return (
      <div>
        {grand && <p className="mb-1 font-serif text-[13px] italic opacity-70">{grand}</p>}
        <p className="font-script text-[2.6rem] leading-tight" style={{ color: ink }}>{name}</p>
        {family && <p className="font-display text-[11px] uppercase tracking-[0.3em]" style={{ color: theme.gold }}>{family}</p>}
        {parents && <p className="mt-1 font-serif text-[15px] italic opacity-80">{parents}</p>}
      </div>
    );
  }
}

/* ---------------- countdown ---------------- */

function Countdown() {
  const { inv, theme, t } = useC();
  const ev = EVENTS[inv.type];
  const target = eventDate(inv.date, inv.time).getTime();
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const diff = target - now;
  const passed = diff <= 0;
  const sameDay = passed && now - target < 24 * 3600 * 1000;
  const d = Math.max(0, diff);
  const parts = [
    { v: Math.floor(d / 86400000), l: t.days },
    { v: Math.floor((d / 3600000) % 24), l: t.hours },
    { v: Math.floor((d / 60000) % 60), l: t.mins },
    { v: Math.floor((d / 1000) % 60), l: t.secs },
  ];
  return (
    <div className="relative overflow-hidden rounded-[28px] border px-4 py-10 text-center" style={{ borderColor: `${theme.gold}77`, background: `radial-gradient(ellipse at top, ${theme.bg2}, ${theme.bg1})` }}>
      <Mandala color={theme.gold} className="spin-slow pointer-events-none absolute -right-24 -top-24 w-72 opacity-10" />
      <p className="font-display text-sm uppercase tracking-[0.4em]"><GoldText gold={theme.gold} gold2={theme.gold2}>{t.ourDay}</GoldText></p>
      {passed ? (
        <p className="mt-6 font-script text-4xl" style={{ color: theme.gold2 }}>{sameDay ? t.arrived : t.passed}</p>
      ) : (
        <div className="mt-6 grid grid-cols-4 gap-2">
          {parts.map((p) => (
            <div key={p.l} className="rounded-2xl border py-3" style={{ borderColor: `${theme.gold}55`, background: 'var(--glass)' }}>
              <AnimatePresence mode="popLayout">
                <motion.p key={p.v} initial={{ y: -14, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 14, opacity: 0 }} className="font-display text-3xl font-semibold tabular-nums" style={{ color: theme.gold2 }}>
                  {String(p.v).padStart(2, '0')}
                </motion.p>
              </AnimatePresence>
              <p className="mt-1 text-[10px] uppercase tracking-wider opacity-75">{p.l}</p>
            </div>
          ))}
        </div>
      )}
      {!passed && <p className="mt-6 font-script text-3xl">{ev.countdownTail[inv.lang]}</p>}
    </div>
  );
}

/* ---------------- gallery ---------------- */

function Gallery() {
  const { inv, theme } = useC();
  const [i, setI] = useState(0);
  const [zoom, setZoom] = useState<string | null>(null);
  const n = inv.gallery.length;
  const [hold, setHold] = useState(0); // restart the timer after a swipe
  useEffect(() => {
    if (n < 2) return;
    const id = setInterval(() => setI((x) => (x + 1) % n), 3800);
    return () => clearInterval(id);
  }, [n, hold]);
  const step = (d: number) => { setI((x) => (x + d + n) % n); setHold((h) => h + 1); };
  return (
    <div className="px-5">
      <div className="relative aspect-[4/5] overflow-hidden rounded-[28px] border-2 shadow-2xl" style={{ borderColor: theme.gold }}>
        <AnimatePresence mode="sync">
          <motion.img
            key={i}
            src={inv.gallery[i]}
            alt=""
            onClick={() => setZoom(inv.gallery[i])}
            className="absolute inset-0 h-full w-full cursor-zoom-in touch-pan-y object-cover"
            drag={n > 1 ? 'x' : false}
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.6}
            onDragEnd={(_, info) => { if (info.offset.x < -50) step(1); else if (info.offset.x > 50) step(-1); }}
            initial={{ opacity: 0, scale: 1.12 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.4 }}
          />
        </AnimatePresence>
        {n > 1 && (
          <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center gap-1.5">
            {inv.gallery.map((_, k) => <span key={k} className="h-1.5 rounded-full bg-white shadow transition-all" style={{ width: k === i ? 18 : 6, opacity: k === i ? 1 : 0.55 }} />)}
          </div>
        )}
      </div>
      {n > 1 && (
        <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">
          {inv.gallery.map((g, k) => (
            <button type="button" key={k} onClick={() => { setI(k); setHold((h) => h + 1); }} className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border-2 transition" style={{ borderColor: k === i ? theme.gold2 : 'transparent', opacity: k === i ? 1 : 0.6 }}>
              <img src={g} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
      <AnimatePresence>
        {zoom && (
          <motion.div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setZoom(null)}>
            <img src={zoom} alt="" className="max-h-full max-w-full rounded-xl" />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ---------------- RSVP ---------------- */

function Rsvp() {
  const { inv, theme, t, guest } = useC();
  const [name, setName] = useState(guest || '');
  const [going, setGoing] = useState<boolean | null>(null);
  const [count, setCount] = useState(2);
  const [note, setNote] = useState('');
  const ev = EVENTS[inv.type];

  const msg = () =>
    [
      `🙏 RSVP — ${ev.title.en} of ${displayNames(inv)}`,
      '',
      `👤 Name: ${name || '-'}`,
      `${going ? '✅ Joyfully attending' : '❌ Sorry, can’t make it'}`,
      going ? `👨‍👩‍👧 Guests: ${count}` : '',
      note ? `💬 ${note}` : '',
    ].filter(Boolean).join('\n');

  const field = 'w-full rounded-xl border bg-white/10 px-4 py-3 text-[15px] outline-none placeholder:opacity-60 focus:bg-white/15';
  return (
    <div id="rsvp" className="rounded-[28px] border p-5" style={{ borderColor: `${theme.gold}66`, background: 'var(--glass)' }}>
      <p className="text-center font-serif text-xl italic">{t.rsvp}</p>
      {inv.rsvpBy && <p className="mt-1 text-center text-xs opacity-70">{t.rsvpBy} {fmtDate(inv.rsvpBy, inv.lang, { day: 'numeric', month: 'long' })}</p>}
      <div className="mt-5 space-y-3">
        <input className={field} style={{ borderColor: `${theme.gold}55` }} placeholder={t.yourName} value={name} onChange={(e) => setName(e.target.value)} />
        <div className="grid grid-cols-2 gap-2">
          {[true, false].map((v) => (
            <button
              type="button"
              key={String(v)}
              onClick={() => setGoing(v)}
              className="rounded-xl border px-3 py-3 text-sm font-medium transition"
              style={going === v ? { background: `linear-gradient(135deg, ${theme.gold}, ${theme.gold2})`, color: theme.onGold || theme.bg1, borderColor: theme.gold2 } : { borderColor: `${theme.gold}55` }}
            >
              {v ? `🎉 ${t.yes}` : `🙏 ${t.no}`}
            </button>
          ))}
        </div>
        {going && (
          <div className="flex items-center justify-between rounded-xl border px-4 py-2" style={{ borderColor: `${theme.gold}55` }}>
            <span className="text-sm opacity-85">{t.guests}</span>
            <div className="flex items-center gap-3">
              <button type="button" className="h-8 w-8 rounded-full border text-lg" style={{ borderColor: theme.gold }} onClick={() => setCount((c) => Math.max(1, c - 1))}>−</button>
              <span className="w-6 text-center font-display text-lg">{count}</span>
              <button type="button" className="h-8 w-8 rounded-full border text-lg" style={{ borderColor: theme.gold }} onClick={() => setCount((c) => Math.min(20, c + 1))}>+</button>
            </div>
          </div>
        )}
        <textarea className={field} style={{ borderColor: `${theme.gold}55` }} rows={2} placeholder={t.note} value={note} onChange={(e) => setNote(e.target.value)} />
        <a
          href={going === null ? undefined : waLink(msg(), inv.hostPhone)}
          target="_blank"
          rel="noreferrer"
          aria-disabled={going === null}
          className={`flex items-center justify-center gap-2 rounded-xl px-4 py-3.5 text-sm font-semibold text-white shadow-lg transition ${going === null ? 'pointer-events-none opacity-40' : 'active:scale-[.98]'}`}
          style={{ background: '#25D366' }}
        >
          <Send className="h-4 w-4" /> {t.sendRsvp}
        </a>
      </div>
    </div>
  );
}

/* ---------------- calendar sheet ---------------- */

function CalendarSheet({ onClose }: { onClose: () => void }) {
  const { inv, theme, t, link } = useC();
  const ics = () => {
    downloadBlob(new Blob([buildIcs(inv, link || location.href)], { type: 'text/calendar' }), 'save-the-date.ics');
    onClose();
  };
  return (
    <motion.div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 sm:items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
      <motion.div
        className="w-full max-w-sm rounded-t-3xl p-6 sm:rounded-3xl"
        style={{ background: theme.card, color: theme.cardInk }}
        initial={{ y: 80 }} animate={{ y: 0 }} exit={{ y: 80 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <p className="font-display text-base tracking-wider">{t.save}</p>
          <button type="button" onClick={onClose} aria-label="Close"><X className="h-5 w-5" /></button>
        </div>
        <div className="mt-4 space-y-2">
          <a href={googleCalendarLink(inv)} target="_blank" rel="noreferrer" onClick={onClose} className="block rounded-xl border px-4 py-3 text-sm font-medium" style={{ borderColor: `${theme.gold}88` }}>📅 Google Calendar</a>
          <button type="button" onClick={ics} className="block w-full rounded-xl border px-4 py-3 text-left text-sm font-medium" style={{ borderColor: `${theme.gold}88` }}>🍎 Apple / Outlook / Other (.ics)</button>
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ---------------- scratch to reveal the date ---------------- */

function ScratchDate({ onReveal }: { onReveal: () => void }) {
  const { inv, theme, t } = useC();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [done, setDone] = useState(false);
  const drawing = useRef(false);

  useEffect(() => {
    const c = canvas.current!;
    const r = c.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = Math.max(1, r.width * dpr);
    c.height = Math.max(1, r.height * dpr);
    const ctx = c.getContext('2d')!;
    ctx.scale(dpr, dpr);
    const g = ctx.createLinearGradient(0, 0, r.width, r.height);
    g.addColorStop(0, theme.gold);
    g.addColorStop(0.5, '#f7e7a6');
    g.addColorStop(1, theme.gold);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, r.width, r.height);
    for (let i = 0; i < 40; i++) {
      ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.5})`;
      ctx.fillRect(Math.random() * r.width, Math.random() * r.height, 2, 2);
    }
    ctx.fillStyle = 'rgba(70,40,5,.8)';
    ctx.font = "600 13px 'Cinzel', serif";
    ctx.textAlign = 'center';
    ctx.fillText(inv.lang === 'te' ? '👆 గీకి చూడండి' : inv.lang === 'hi' ? '👆 खुरच कर देखें' : '👆 SCRATCH TO REVEAL', r.width / 2, r.height / 2 + 5);
  }, []);

  const scratch = (e: React.PointerEvent) => {
    if (!drawing.current || done) return;
    const c = canvas.current!;
    const r = c.getBoundingClientRect();
    const ctx = c.getContext('2d')!;
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(e.clientX - r.left, e.clientY - r.top, 22, 0, Math.PI * 2);
    ctx.fill();
  };
  const check = () => {
    drawing.current = false;
    const c = canvas.current!;
    const data = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
    let clear = 0;
    let total = 0;
    for (let i = 3; i < data.length; i += 64) {
      total++;
      if (data[i] === 0) clear++;
    }
    if (clear / total > 0.45) {
      setDone(true);
      onReveal();
    }
  };

  return (
    <div className="text-center">
      <p className="mb-3 font-display text-xs uppercase tracking-[0.35em] opacity-80">{t.save}</p>
      <div className="relative mx-auto h-28 max-w-xs overflow-hidden rounded-2xl border-2 shadow-xl" style={{ borderColor: theme.gold, background: theme.card, color: theme.cardInk }}>
        <div className="flex h-full flex-col items-center justify-center">
          <p className="font-script text-4xl" style={{ color: theme.accent }}>{fmtDate(inv.date, inv.lang, { day: 'numeric', month: 'long' })}</p>
          <p className="font-display text-sm tracking-[0.3em]">{eventDate(inv.date).getFullYear()}</p>
        </div>
        <canvas
          ref={canvas}
          className="absolute inset-0 h-full w-full cursor-pointer touch-none transition-opacity duration-700"
          style={{ opacity: done ? 0 : 1, pointerEvents: done ? 'none' : 'auto' }}
          onPointerDown={(e) => { drawing.current = true; scratch(e); }}
          onPointerMove={scratch}
          onPointerUp={check}
          onPointerLeave={() => drawing.current && check()}
        />
      </div>
      {!done && <button type="button" onClick={() => { setDone(true); onReveal(); }} className="mt-2 text-[11px] underline opacity-60">{t.skip}</button>}
    </div>
  );
}

/* ---------------- "Our Song": official YouTube video (shown in the Now Playing card) ---------------- */

function loadYouTubeApi(): Promise<any> {
  const w = window as any;
  if (w.YT?.Player) return Promise.resolve(w.YT);
  return new Promise((resolve) => {
    const prev = w.onYouTubeIframeAPIReady;
    w.onYouTubeIframeAPIReady = () => { prev?.(); resolve(w.YT); };
    if (!document.getElementById('yt-iframe-api')) {
      const sc = document.createElement('script');
      sc.id = 'yt-iframe-api';
      sc.src = 'https://www.youtube.com/iframe_api';
      document.head.appendChild(sc);
    }
  });
}

