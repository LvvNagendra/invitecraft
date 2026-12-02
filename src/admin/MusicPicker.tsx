import { Check, Link2, Music, Pause, Play, Upload } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { Invitation, MusicMode, Settings } from '../types';
import { MusicPlayer } from '../lib/music';
import { hostingReady, MAX_SONG_MB, uploadSong } from '../lib/hosting';
import { go } from '../lib/router';
import { Btn, cx, toast } from './ui';

export const SONGS: { id: MusicMode; title: string; mood: string; emoji: string }[] = [
  { id: 'melody', title: 'Veena Melody', mood: 'Traditional · temple feel · weddings & housewarmings', emoji: '🪕' },
  { id: 'love', title: 'Love Theme', mood: 'Slow romantic flute · engagements & weddings', emoji: '💞' },
  { id: 'piano', title: 'Piano Romance', mood: 'Soft modern piano · receptions & anniversaries', emoji: '🎹' },
  { id: 'festive', title: 'Shehnai Celebration', mood: 'Festive reed & dholak · sangeet, haldi, birthdays', emoji: '🎺' },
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
      <div className="grid gap-2 sm:grid-cols-2">
        {SONGS.map((s) => (
          <div key={s.id} className={card(inv.music === s.id)}>
            <button type="button" onClick={() => up({ music: s.id })} className="flex min-w-0 flex-1 items-center gap-3 text-left">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-2xl shadow-sm ring-1 ring-black/5">{s.emoji}</span>
              <span className="min-w-0">
                <span className="flex items-center gap-1.5 text-sm font-semibold text-stone-800">{s.title}{inv.music === s.id && <Check className="h-4 w-4 text-brand-500" />}</span>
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

      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] text-stone-400">Use only songs you have permission to use. Music starts when the guest taps the envelope.</p>
        <button type="button" onClick={() => { stop(); up({ music: 'none' }); }} className={cx('shrink-0 rounded-full px-3 py-1 text-xs', inv.music === 'none' ? 'bg-stone-800 text-white' : 'bg-stone-100 text-stone-600')}>🔇 No music</button>
      </div>
    </div>
  );
}
