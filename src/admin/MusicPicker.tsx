import { EVENTS } from '../lib/themes';
import { Check, Link2, Music, Pause, Play, Upload, Youtube } from 'lucide-react';
import { parseYouTube } from '../lib/util';
import { useEffect, useRef, useState } from 'react';
import type { Invitation, MusicMode, Settings } from '../types';
import { MusicPlayer } from '../lib/music';
import { hostingReady, MAX_SONG_MB, uploadSong } from '../lib/hosting';
import { go } from '../lib/router';
import { Btn, cx, toast } from './ui';

/** Famous Telugu songs families love at events — found on YouTube from their official channels. */
export const TELUGU_SONGS: { title: string; film: string; for: string }[] = [
  { title: 'Inkem Inkem Inkem Kaavaale', film: 'Geetha Govindam', for: 'Engagement · wedding' },
  { title: 'Vachindamma', film: 'Geetha Govindam', for: 'Wedding · bride entry' },
  { title: 'Samajavaragamana', film: 'Ala Vaikunthapurramuloo', for: 'Wedding · reception' },
  { title: 'Nee Kannu Neeli Samudram', film: 'Uppena', for: 'Love · pre-wedding' },
  { title: 'Priyathama Priyathama', film: 'Majili', for: 'Love · anniversary' },
  { title: 'Yenno Yenno', film: 'Malli Malli Idi Rani Roju', for: 'Engagement · love' },
  { title: 'Seetha Kalyana Vaibhogame', film: 'Govindudu Andarivadele', for: 'Wedding · muhurtham' },
  { title: 'Butta Bomma', film: 'Ala Vaikunthapurramuloo', for: 'Sangeet · reception' },
  { title: 'Bullettu Bandi', film: 'Telugu folk song', for: 'Haldi · baraat · bride' },
  { title: 'Saranga Dariya', film: 'Love Story', for: 'Sangeet · haldi' },
];

function OurSongField({ inv, up }: { inv: Invitation; up: (p: Partial<Invitation>) => void }) {
  const yt = parseYouTube(inv.songVideo);
  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-4">
      <p className="flex items-center gap-2 text-sm font-semibold text-stone-800"><Youtube className="h-4 w-4 text-red-600" /> Our Song — famous Telugu song</p>
      <p className="mt-0.5 text-xs text-stone-500">
        Plays automatically when the guest opens the envelope, in a small “Now playing” card they can close. When a song is set, the background tune above is switched off. Uses the official YouTube video, which is the allowed way to play film songs.
      </p>
      <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_1fr]">
        <input className="input" value={inv.songVideo || ''} onChange={(e) => up({ songVideo: e.target.value })} placeholder="Paste YouTube link (youtube.com/watch?v=… or youtu.be/…)" />
        <input className="input" value={inv.songTitle || ''} onChange={(e) => up({ songTitle: e.target.value })} placeholder="Song name (shown under the video)" />
      </div>
      {inv.songVideo && !yt && <p className="mt-1 text-xs text-red-600">That doesn't look like a YouTube video link.</p>}
      {yt && (
        <div className="mt-3 flex items-center gap-3">
          <img src={`https://i.ytimg.com/vi/${yt.id}/mqdefault.jpg`} alt="" className="h-14 w-24 rounded-lg object-cover" />
          <p className="flex-1 text-xs text-emerald-700">✓ Video found{yt.start ? ` · starts at ${Math.floor(yt.start / 60)}:${String(yt.start % 60).padStart(2, '0')}` : ''}</p>
          <button type="button" onClick={() => up({ songVideo: '', songTitle: '' })} className="text-xs text-red-500">Remove</button>
        </div>
      )}
      <details className="mt-3">
        <summary className="cursor-pointer text-xs font-semibold text-brand-600">Popular Telugu event songs — tap to find on YouTube</summary>
        <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
          {TELUGU_SONGS.map((s) => (
            <a
              key={s.title}
              href={`https://www.youtube.com/results?search_query=${encodeURIComponent(`${s.title} ${s.film} official`)}`}
              target="_blank"
              rel="noreferrer"
              onClick={() => !inv.songTitle && up({ songTitle: `${s.title} — ${s.film}` })}
              className="rounded-xl border border-stone-200 px-3 py-2 text-xs hover:border-brand-400 hover:bg-brand-50"
            >
              <span className="font-semibold text-stone-800">{s.title}</span>
              <span className="block text-stone-500">{s.film} · {s.for}</span>
            </a>
          ))}
        </div>
        <p className="mt-2 text-[11px] text-stone-400">Pick the video from the official music label's channel (e.g. Aditya Music, Lahari Music, T-Series Telugu), tap Share → Copy link, and paste it above. Add “?t=45” to the link to start at 45 seconds.</p>
      </details>
    </div>
  );
}

/** Real recorded songs stored on our own site (free licenses) — play in the background, no ads. */
export const SONG_LIBRARY: { file: string; title: string; mood: string; emoji: string }[] = [
  { file: 'music/love-bgm.mp3', title: 'Love BGM (South Indian)', mood: 'Romantic acoustic · weddings & engagements · 1:41', emoji: '💞' },
];

function SongLibrary({ inv, up, playing, preview }: { inv: Invitation; up: (p: Partial<Invitation>) => void; playing: string | null; preview: (m: MusicMode, url?: string) => void }) {
  return (
    <div className="rounded-2xl border border-brand-200 bg-gradient-to-br from-brand-50 to-white p-3">
      <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-stone-800">🎧 Song Library <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">real songs · no ads</span></p>
      <div className="grid gap-2 sm:grid-cols-2">
        {SONG_LIBRARY.map((s) => {
          const selected = inv.music === 'custom' && inv.musicUrl === s.file;
          const key = `custom:${s.file}`;
          return (
            <div key={s.file} className={cx('flex items-center gap-3 rounded-2xl border p-3', selected ? 'border-brand-500 bg-white ring-2 ring-brand-400/30' : 'border-stone-200 bg-white hover:border-brand-400')}>
              <button type="button" onClick={() => up({ music: 'custom', musicUrl: s.file, musicName: s.title, songVideo: '', songTitle: '' })} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-2xl">{s.emoji}</span>
                <span className="min-w-0">
                  <span className="flex items-center gap-1.5 text-sm font-semibold text-stone-800">{s.title}{selected && <Check className="h-4 w-4 text-brand-500" />}</span>
                  <span className="block text-xs text-stone-500">{s.mood}</span>
                </span>
              </button>
              <button type="button" onClick={() => preview('custom', s.file)} aria-label={`Preview ${s.title}`} className={cx('flex h-9 w-9 shrink-0 items-center justify-center rounded-full', playing === key ? 'bg-wine-800 text-white' : 'bg-stone-100 text-stone-700 hover:bg-brand-100')}>
                {playing === key ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export const SONGS:{ id: MusicMode; title: string; mood: string; emoji: string }[] = [
  { id: 'melody', title: 'Veena Melody', mood: 'Traditional · temple feel · weddings & housewarmings', emoji: '🪕' },
  { id: 'love', title: 'Love Theme', mood: 'Slow romantic flute · engagements & weddings', emoji: '💞' },
  { id: 'piano', title: 'Piano Romance', mood: 'Soft modern piano · receptions & anniversaries', emoji: '🎹' },
  { id: 'festive', title: 'Shehnai Celebration', mood: 'Festive reed & dholak · haldi, half saree, dhoti', emoji: '🎺' },
  { id: 'birthday', title: 'Birthday Music Box', mood: '“Happy Birthday” on a music box · birthdays', emoji: '🎂' },
  { id: 'lullaby', title: 'Lullaby', mood: 'Soft music-box lullaby · naming & seemantham', emoji: '🌙' },
];

/** Background-music chooser: built-in songs with preview, your own MP3 upload, or a link. */
export function MusicPicker({ inv, up, settings }: { inv: Invitation; up: (p: Partial<Invitation>) => void; settings: Settings }) {
  const [playing, setPlaying] = useState<string | null>(null);
  const [busy, setBusy] = useState('');
  const player = useRef<MusicPlayer | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const hosted = hostingReady(settings);

  const stop = () => {
    player.current?.dispose();
    player.current = null;
    setPlaying(null);
  };
  useEffect(() => stop, []);

  const preview = (mode: MusicMode, url?: string) => {
    const key = mode === 'custom' ? `custom:${url}` : mode;
    if (playing === key) return stop();
    stop();
    const p = new MusicPlayer(mode, url);
    p.start();
    player.current = p;
    setPlaying(key);
  };

  const onFile = async (f?: File) => {
    if (!f) return;
    if (!/audio|mpeg|mp3|m4a|aac|ogg|wav/i.test(f.type + f.name)) return toast('Please choose an audio file (MP3)');
    if (!hosted) return toast('Set up short links & photo hosting in Settings to upload songs');
    try {
      const url = await uploadSong(f, settings, setBusy);
      up({ music: 'custom', musicUrl: url, musicName: f.name.replace(/\.[^.]+$/, '') });
      toast('Song uploaded ✓');
    } catch (e: any) {
      toast(e.message || 'Upload failed');
    }
    setBusy('');
  };

  const card = (selected: boolean) =>
    cx('relative flex items-center gap-3 rounded-2xl border p-3 text-left transition', selected ? 'border-brand-500 bg-brand-50 ring-2 ring-brand-400/30' : 'border-stone-200 bg-white hover:border-brand-400');
  const hasOwn = inv.music === 'custom' && !!inv.musicUrl;

  return (
    <div className="space-y-3">
      <SongLibrary inv={inv} up={up} playing={playing} preview={preview} />
      <p className="pt-1 text-xs font-semibold uppercase tracking-wide text-stone-400">Instrumental tunes</p>
      <div className="grid gap-2 sm:grid-cols-2">
        {SONGS.map((s) => (
          <div key={s.id} className={card(inv.music === s.id)}>
            <button type="button" onClick={() => up({ music: s.id })} className="flex min-w-0 flex-1 items-center gap-3 text-left">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-2xl shadow-sm ring-1 ring-black/5">{s.emoji}</span>
              <span className="min-w-0">
                <span className="flex flex-wrap items-center gap-1.5 text-sm font-semibold text-stone-800">{s.title}{inv.music === s.id && <Check className="h-4 w-4 text-brand-500" />}{EVENTS[inv.type]?.defaultMusic === s.id && <span className="rounded-full bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-emerald-200">Recommended</span>}</span>
                <span className="block text-xs text-stone-500">{s.mood}</span>
              </span>
            </button>
            <button type="button" onClick={() => preview(s.id)} aria-label={`Preview ${s.title}`} className={cx('flex h-9 w-9 shrink-0 items-center justify-center rounded-full', playing === s.id ? 'bg-wine-800 text-white' : 'bg-stone-100 text-stone-700 hover:bg-brand-100')}>
              {playing === s.id ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            </button>
          </div>
        ))}
      </div>

      {/* own song */}
      <div className={cx(card(inv.music === 'custom'), 'flex-wrap sm:flex-nowrap')}>
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-brand-600 shadow-sm ring-1 ring-black/5"><Music className="h-5 w-5" /></span>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 text-sm font-semibold text-stone-800">
            {hasOwn ? inv.musicName || 'Your song' : 'Your own song'}
            {hasOwn && <Check className="h-4 w-4 text-brand-500" />}
          </p>
          <p className="text-xs text-stone-500">{busy || (hosted ? `Upload an MP3 (up to ${MAX_SONG_MB} MB)` : 'Uploading needs short links set up once in Settings — or paste a link below')}</p>
        </div>
        {hasOwn && (
          <button type="button" onClick={() => preview('custom', inv.musicUrl)} aria-label="Preview your song" className={cx('flex h-9 w-9 shrink-0 items-center justify-center rounded-full', playing?.startsWith('custom') ? 'bg-wine-800 text-white' : 'bg-stone-100 text-stone-700')}>
            {playing?.startsWith('custom') ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          </button>
        )}
        {hosted ? (
          <Btn size="sm" variant="primary" disabled={!!busy} onClick={() => file.current?.click()}><Upload className="h-3.5 w-3.5" /> {busy ? 'Uploading…' : hasOwn ? 'Replace' : 'Upload MP3'}</Btn>
        ) : (
          <Btn size="sm" onClick={() => go('/settings?hosting')}>Set up</Btn>
        )}
        <input ref={file} type="file" accept="audio/*,.mp3,.m4a" hidden onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ''; }} />
      </div>

      <details className="rounded-xl border border-dashed border-stone-200 px-3 py-2 text-sm">
        <summary className="flex cursor-pointer items-center gap-1.5 text-stone-600"><Link2 className="h-3.5 w-3.5" /> Use a song link instead</summary>
        <input
          className="input mt-2"
          value={inv.music === 'custom' ? inv.musicUrl || '' : ''}
          onChange={(e) => up({ music: e.target.value ? 'custom' : 'melody', musicUrl: e.target.value, musicName: undefined })}
          placeholder="https://…/song.mp3 (a direct link that plays in the browser)"
        />
      </details>

      <OurSongField inv={inv} up={up} />

      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] text-stone-400">Use only songs you have permission to use. Music starts when the guest taps the envelope.</p>
        <button type="button" onClick={() => { stop(); up({ music: 'none' }); }} className={cx('shrink-0 rounded-full px-3 py-1 text-xs', inv.music === 'none' ? 'bg-stone-800 text-white' : 'bg-stone-100 text-stone-600')}>🔇 No music</button>
      </div>
    </div>
  );
}
