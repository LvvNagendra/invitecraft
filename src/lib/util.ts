import type { Invitation, Lang, Person, PublicInvitation, Settings } from '../types';
import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from 'lz-string';
import { EVENTS } from './themes';

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

/* ---------------- dates ---------------- */

export function eventDate(date: string, time?: string): Date {
  const [y, m, d] = date.split('-').map(Number);
  const [hh, mm] = (time || '00:00').split(':').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, hh || 0, mm || 0);
}

const LOCALE: Record<Lang, string> = { en: 'en-IN', te: 'te-IN', hi: 'hi-IN' };

export function fmtDate(date: string, lang: Lang = 'en', opts?: Intl.DateTimeFormatOptions) {
  if (!date) return '';
  return eventDate(date).toLocaleDateString(LOCALE[lang], opts ?? { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

export function fmtTime(time: string, lang: Lang = 'en') {
  if (!time) return '';
  const d = eventDate('2000-01-01', time);
  return d.toLocaleTimeString(LOCALE[lang], { hour: 'numeric', minute: '2-digit', hour12: true });
}

export function daysUntil(date: string) {
  const ms = eventDate(date).getTime() - new Date(new Date().toDateString()).getTime();
  return Math.round(ms / 86400000);
}

/* ---------------- names ---------------- */

export function displayNames(inv: Pick<Invitation, 'type' | 'hostA' | 'hostB'>, joiner = ' & ') {
  const a = inv.hostA?.name?.trim() || '';
  const b = inv.hostB?.name?.trim() || '';
  return EVENTS[inv.type].twoHosts && b ? `${a}${joiner}${b}` : a;
}

export function initials(p?: Person) {
  return (p?.name || '?').trim().charAt(0).toUpperCase();
}

/* ---------------- link encoding ---------------- */

export function toPublic(inv: Invitation, settings?: Settings): PublicInvitation {
  const { clientId, guests, status, price, paid, notes, photoInLink, createdAt, updatedAt, publishedSig, publishedPath, ...pub } = inv;
  const out: PublicInvitation = JSON.parse(JSON.stringify(pub));
  const isData = (s?: string) => !!s && s.startsWith('data:');
  if (photoInLink === 'none') {
    if (isData(out.hostA.photo)) delete out.hostA.photo;
    if (out.hostB && isData(out.hostB.photo)) delete out.hostB.photo;
  }
  if (photoInLink !== 'all') out.gallery = out.gallery.filter((g) => !isData(g));
  if (settings?.showBranding) out.brand = settings.businessName;
  return out;
}

function strip(o: any): any {
  if (Array.isArray(o)) return o.map(strip);
  if (o && typeof o === 'object') {
    const r: any = {};
    for (const [k, v] of Object.entries(o)) {
      if (v === '' || v === undefined || v === null) continue;
      if (Array.isArray(v) && v.length === 0) continue;
      r[k] = strip(v);
    }
    return r;
  }
  return o;
}

export function encodeInvite(pub: PublicInvitation) {
  return compressToEncodedURIComponent(JSON.stringify(strip(pub)));
}

export function decodeInvite(s: string): PublicInvitation | null {
  try {
    const json = decompressFromEncodedURIComponent(s);
    if (!json) return null;
    const p = JSON.parse(json);
    return { events: [], gallery: [], rsvpEnabled: false, effects: true, music: 'melody', ...p, hostA: p.hostA || { name: '' } };
  } catch {
    return null;
  }
}

/** The published GitHub Pages site — used for share links when working locally. */
export const LIVE_URL = 'https://lvvnagendra.github.io/invitecraft/';

export function baseUrl(settings: Settings) {
  let u = (settings.publicUrl || '').trim();
  if (!u) u = isLocalUrl(location.href) ? LIVE_URL : location.origin + location.pathname;
  u = u.split('#')[0];
  return u;
}

/**
 * The public data that goes into the share link, trimmed so the link fits in a WhatsApp message:
 * embedded (data:) gallery photos are dropped from the end until it fits, then embedded portraits.
 * Hosted photo URLs are tiny and always kept.
 */
export function fitPublic(inv: Invitation, settings?: Settings, budget = LINK_BUDGET): PublicInvitation {
  const pub = toPublic(inv, settings);
  const isData = (x?: string) => !!x && x.startsWith('data:');
  const size = () => encodeInvite(pub).length;
  if (size() <= budget) return pub;
  for (let i = pub.gallery.length - 1; i >= 0 && size() > budget; i--) {
    if (isData(pub.gallery[i])) pub.gallery.splice(i, 1);
  }
  if (size() > budget && isData(pub.hostB?.photo)) delete pub.hostB!.photo;
  if (size() > budget && isData(pub.hostA.photo)) delete pub.hostA.photo;
  return pub;
}

export const DEFAULT_REPO = 'LvvNagendra/invitecraft';

/** Pretty name for short links: "lilly-nagendra" (or the custom link name set in the editor). */
export function linkSlug(inv: Pick<Invitation, 'slug' | 'type' | 'hostA' | 'hostB'>) {
  const base = (inv.slug || '').trim() || displayNames(inv as Invitation, '-');
  const s = base.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48);
  return s.length >= 3 ? s : `invite-${s || 'card'}`;
}

/** Fingerprint of the public data — tells whether the published short link is up to date. */
export function inviteSig(inv: Invitation, settings?: Settings) {
  const t = JSON.stringify(toPublic(inv, settings));
  let h = 5381;
  for (let i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) | 0;
  return `${t.length}-${(h >>> 0).toString(36)}`;
}

export const isPublished = (inv: Invitation, settings: Settings) => !!inv.publishedSig && inv.publishedSig === inviteSig(inv, settings);

export function inviteLink(inv: Invitation, settings: Settings, guestName?: string, opts?: { noPhotos?: boolean }) {
  if (isPublished(inv, settings)) {
    // short link: the invitation lives in the repository, the link only carries its id
    const q = new URLSearchParams();
    if (guestName?.trim()) q.set('to', guestName.trim());
    if (settings.ghRepo && settings.ghRepo.trim() !== DEFAULT_REPO) q.set('r', settings.ghRepo.trim());
    const qs = q.toString();
    return `${baseUrl(settings)}#/v/${inv.publishedPath || inv.id}${qs ? `?${qs}` : ''}`;
  }
  const pub = opts?.noPhotos ? toPublic({ ...inv, photoInLink: 'none' }, settings) : fitPublic(inv, settings);
  if (opts?.noPhotos) {
    if (pub.hostA.photo?.startsWith('data:')) delete pub.hostA.photo;
    if (pub.hostB?.photo?.startsWith('data:')) delete pub.hostB.photo;
    pub.gallery = pub.gallery.filter((g) => !g.startsWith('data:'));
  }
  let link = `${baseUrl(settings)}#/i/${encodeInvite(pub)}`;
  if (guestName?.trim()) link += `?to=${encodeURIComponent(guestName.trim())}`;
  return link;
}

export function isLocalUrl(u: string) {
  return /localhost|127\.0\.0\.1|192\.168\.|file:/.test(u);
}

/* ---------------- phone / whatsapp ---------------- */

export function cleanPhone(p?: string) {
  let d = (p || '').replace(/\D/g, '');
  if (d.length === 10) d = '91' + d; // default India
  return d;
}

export function waLink(text: string, phone?: string) {
  const p = cleanPhone(phone);
  return `https://wa.me/${p}?text=${encodeURIComponent(text)}`;
}

/* ---------------- maps ---------------- */

/** Reads a YouTube link (watch, youtu.be, shorts, embed, music) → { id, start seconds }. */
export function parseYouTube(url?: string): { id: string; start: number } | null {
  if (!url) return null;
  const m = url.trim().match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/|v\/))([A-Za-z0-9_-]{11})/);
  if (!m) return null;
  const t = url.match(/[?&](?:t|start)=(\d+h)?(\d+m)?(\d+)s?/);
  const start = t ? (parseInt(t[1] || '0') * 3600 + parseInt(t[2] || '0') * 60 + parseInt(t[3] || '0')) : 0;
  return { id: m[1], start };
}

export function mapsLink(inv: Pick<Invitation, 'mapUrl' | 'venueName' | 'venueAddress'>) {
  const m = inv.mapUrl?.trim() || '';
  if (/^https?:\/\//i.test(m)) return m;
  // not a link (e.g. a village name typed in the map field) — use it as part of the search
  const q = [inv.venueName, inv.venueAddress, m].filter(Boolean).join(', ');
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
}

/* ---------------- files ---------------- */

export function downloadBlob(blob: Blob, name: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

export function downloadDataUrl(url: string, name: string) {
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export function slug(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'invitation';
}

export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  }
}

/** WhatsApp cuts messages at ~65,000 characters; very long links also get broken while forwarding. */
export const WA_LIMIT = 60000;
/** Share links are kept under this size so they always arrive intact. */
export const LINK_BUDGET = 16000;

export function kb(n: number) {
  return n < 1024 ? `${n} chars` : `${(n / 1024).toFixed(1)} KB`;
}
