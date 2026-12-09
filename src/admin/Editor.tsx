import { Camera, Eye, ImagePlus, Link2, Plus, RotateCcw, Save, Share2, Trash2, Wand2, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { EventItem, EventType, Invitation, Lang, Person, ThemeId } from '../types';
import { EVENTS, THEMES } from '../lib/themes';
import { getState, newInvitation, saveInvitation, useStore } from '../lib/store';
import { go } from '../lib/router';
import { compressImage, LINK_PORTRAIT } from '../lib/media';
import { BLESSINGS, studioMessages } from '../lib/messages';
import { cleanPhone, encodeInvite, fitPublic, kb, linkSlug, toPublic, uid, WA_LIMIT } from '../lib/util';
import { INFO_PRESETS } from '../guest/Extras';
import { hostingReady, uploadPhoto } from '../lib/hosting';
import type { Settings } from '../types';
import { Experience } from '../guest/Experience';
import { Btn, Card, cx, Field, PageHeader, PhoneFrame, toast, Toggle } from './ui';
import { MusicPicker } from './MusicPicker';

const TABS = ['Occasion', 'People', 'Date & Venue', 'Message', 'Story & Family', 'Guest Info', 'Music & Effects', 'Client'] as const;
type Tab = (typeof TABS)[number];

export function Editor({ id, newType }: { id?: string; newType?: EventType }) {
  const existing = useStore((s) => s.invitations.find((i) => i.id === id));
  const clients = useStore((s) => s.clients);
  const settings = useStore((s) => s.settings);
  const [inv, setInv] = useState<Invitation>(() => existing ? JSON.parse(JSON.stringify(existing)) : newInvitation(newType && EVENTS[newType] ? newType : 'wedding'));
  const [tab, setTab] = useState<Tab>(existing ? 'People' : 'Occasion');
  const [previewStage, setPreviewStage] = useState<'envelope' | 'intro' | 'main'>('main');
  const [previewKey, setPreviewKey] = useState(0);
  const [showPreviewMobile, setShowPreviewMobile] = useState(false);
  const ev = EVENTS[inv.type];
  const [saveState, setSaveState] = useState<'saved' | 'saving' | 'unsaved'>(existing ? 'saved' : 'unsaved');
  const firstRun = useRef(true);

  // Autosave: every change (including uploaded photos) is stored automatically
  useEffect(() => {
    if (firstRun.current) { firstRun.current = false; return; }
    setSaveState('unsaved');
    if (!inv.hostA.name.trim()) return; // a new invitation is saved once it has a name
    const t = setTimeout(async () => {
      setSaveState('saving');
      await saveInvitation(inv);
      setSaveState('saved');
    }, 700);
    return () => clearTimeout(t);
  }, [inv]);

  useEffect(() => {
    // keep the active step visible in the tab strip (e.g. after jumping from the checklist)
    document.querySelector('[data-active="true"]')?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
  }, [tab]);

  const up = (patch: Partial<Invitation>) => setInv((x) => ({ ...x, ...patch }));
  const upA = (p: Partial<Person>) => setInv((x) => ({ ...x, hostA: { ...x.hostA, ...p } }));
  const upB = (p: Partial<Person>) => setInv((x) => ({ ...x, hostB: { ...(x.hostB || { name: '' }), ...p } }));

  const full = useMemo(() => toPublic(inv, settings), [inv, settings]);
  const pub = useMemo(() => fitPublic(inv, settings), [inv, settings]); // what guests actually receive
  const fullSize = useMemo(() => encodeInvite(full).length, [full]);
  const linkSize = useMemo(() => encodeInvite(pub).length, [pub]);
  const droppedGallery = full.gallery.length - pub.gallery.length;

  const setType = (t: EventType) => {
    const e = EVENTS[t];
    setInv((x) => ({
      ...x, type: t, theme: e.defaultTheme, timeLabel: e.defaultTimeLabel,
      hostB: e.twoHosts ? x.hostB || { name: '' } : undefined,
      headline: e.twoHosts ? 'Together with their families' : 'With joy in our hearts',
      music: x.music === 'custom' || x.music === 'none' ? x.music : e.defaultMusic,
    }));
  };

  const save = async (andShare?: boolean) => {
    if (!inv.hostA.name.trim()) {
      setTab('People');
      return toast(`Please enter the ${ev.hostALabel.toLowerCase()}'s name`);
    }
    if (!inv.date) {
      setTab('Date & Venue');
      return toast('Please choose the event date');
    }
    const saved = await saveInvitation({ ...inv, status: inv.status === 'draft' && andShare ? 'ready' : inv.status });
    setSaveState('saved');
    toast(andShare ? 'Saved! Ready to share 🎉' : 'Saved ✓');
    if (andShare) go(`/share/${saved.id}`);
    else if (!existing) go(`/edit/${saved.id}`);
  };

  const preview = (
    <div className="space-y-3">
      <PhoneFrame>
        <Experience key={previewKey} data={pub} embedded startAt={previewStage} link="#" />
      </PhoneFrame>
      <div className="flex flex-wrap items-center justify-center gap-1.5">
        {(['envelope', 'intro', 'main'] as const).map((s) => (
          <button key={s} type="button" onClick={() => { setPreviewStage(s); setPreviewKey((k) => k + 1); }} className={cx('rounded-full px-3 py-1 text-xs font-medium', previewStage === s ? 'bg-wine-800 text-white' : 'bg-white text-stone-600 ring-1 ring-stone-200')}>
            {s === 'envelope' ? '💌 Envelope' : s === 'intro' ? '✨ Welcome' : '📜 Invitation'}
          </button>
        ))}
        <button type="button" onClick={() => setPreviewKey((k) => k + 1)} className="rounded-full p-1.5 text-stone-500 ring-1 ring-stone-200 hover:bg-white" aria-label="Replay"><RotateCcw className="h-3.5 w-3.5" /></button>
      </div>
      {fullSize > linkSize ? (
        <div className="rounded-xl bg-amber-50 p-3 text-center text-xs text-amber-900">
          <b>{pub.gallery.length} of {full.gallery.length} gallery photos</b> fit in a WhatsApp link{droppedGallery ? '' : ' (portraits trimmed)'}.
          <button type="button" onClick={() => go('/settings?hosting')} className="ml-1 font-semibold underline">Turn on free photo hosting</button> to include all photos.
        </div>
      ) : (
        <p className={cx('text-center text-xs', linkSize > 15000 ? 'text-amber-600' : 'text-stone-400')}>
          Share link size: {kb(linkSize)} {linkSize > 15000 ? '— works; photo hosting makes it shorter' : '✓ all photos included'}
        </p>
      )}
    </div>
  );

  return (
    <div>
      <PageHeader
        title={existing ? `Edit ${inv.code}` : 'Create Invitation'}
        sub={`${ev.emoji} ${ev.label} · ${THEMES[inv.theme].name} · ${saveState === 'saved' ? '✓ All changes saved' : saveState === 'saving' ? 'Saving…' : inv.hostA.name.trim() ? 'Unsaved changes' : 'Enter a name to start auto-saving'}`}
        actions={
          <>
            <Btn className="xl:hidden" onClick={() => setShowPreviewMobile(true)}><Eye className="h-4 w-4" /> Preview</Btn>
            <Btn onClick={() => save(false)}><Save className="h-4 w-4" /> Save</Btn>
            <Btn variant="primary" onClick={() => save(true)}><Share2 className="h-4 w-4" /> Save & Share</Btn>
          </>
        }
      />

      <div className="grid min-w-0 gap-8 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0">
          <Readiness inv={inv} onGo={setTab} />
          <div className="no-scrollbar -mx-4 mb-5 flex gap-1 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            {TABS.map((t, i) => (
              <button key={t} type="button" data-active={tab === t || undefined} onClick={() => setTab(t)} className={cx('flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition', tab === t ? 'bg-wine-800 text-white shadow' : 'bg-white text-stone-600 ring-1 ring-stone-200 hover:ring-brand-400')}>
                <span className={cx('flex h-5 w-5 items-center justify-center rounded-full text-[10px]', tab === t ? 'bg-white/20' : 'bg-stone-100')}>{i + 1}</span>{t}
              </button>
            ))}
          </div>

          <Card className="p-5 sm:p-6">
            {tab === 'Occasion' && (
              <div className="space-y-6">
                <Field label="Occasion">
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                    {(Object.keys(EVENTS) as EventType[]).map((t) => (
                      <button key={t} type="button" onClick={() => setType(t)} className={cx('rounded-xl border p-3 text-center transition', inv.type === t ? 'border-brand-500 bg-brand-50 ring-2 ring-brand-400/30' : 'border-stone-200 hover:border-brand-400')}>
                        <span className="text-2xl">{EVENTS[t].emoji}</span>
                        <p className="mt-1 text-[11px] font-medium">{EVENTS[t].label}</p>
                      </button>
                    ))}
                  </div>
                </Field>
                <Field label="Design theme">
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {(Object.keys(THEMES) as ThemeId[]).map((id) => {
                      const th = THEMES[id];
                      return (
                        <button key={id} type="button" onClick={() => up({ theme: id })} className={cx('overflow-hidden rounded-xl border-2 text-left transition', inv.theme === id ? 'border-brand-500 shadow-lg' : 'border-transparent ring-1 ring-stone-200 hover:ring-brand-400')}>
                          <div className="relative flex h-20 items-center justify-center" style={{ background: `linear-gradient(135deg, ${th.bg1}, ${th.bg2})` }}>
                            <div className="flex h-12 w-9 items-center justify-center rounded border-2 font-script text-lg" style={{ background: th.card, borderColor: th.gold, color: th.cardInk }}>A</div>
                            <span className="absolute bottom-2 right-2 h-4 w-4 rounded-full ring-2 ring-white/60" style={{ background: th.gold }} />
                            <span className="absolute bottom-2 right-7 h-4 w-4 rounded-full ring-2 ring-white/60" style={{ background: th.accent }} />
                          </div>
                          <p className="px-3 py-2 text-xs font-medium">{th.name}</p>
                        </button>
                      );
                    })}
                  </div>
                </Field>
                <Field label="Guest-facing language" hint="Buttons, countdown labels and greetings on the invitation.">
                  <div className="flex gap-2">
                    {([['en', 'English'], ['te', 'తెలుగు'], ['hi', 'हिन्दी']] as [Lang, string][]).map(([l, n]) => (
                      <button key={l} type="button" onClick={() => up({ lang: l })} className={cx('rounded-xl border px-4 py-2 text-sm', inv.lang === l ? 'border-brand-500 bg-brand-50 font-semibold' : 'border-stone-200')}>{n}</button>
                    ))}
                  </div>
                </Field>
              </div>
            )}

            {tab === 'People' && (
              <div className="space-y-6">
                <PersonEditor settings={settings} label={ev.hostALabel} p={inv.hostA} onChange={upA} parentsHint={inv.type === 'wedding' || inv.type === 'engagement' || inv.type === 'anniversary' || inv.type === 'halfsaree' ? 'D/o Sri … & Smt. …' : inv.type === 'dhoti' || inv.type === 'upanayanam' ? 'S/o Sri … & Smt. …' : inv.type === 'seemantham' ? 'W/o Sri … · D/o Sri … & Smt. …' : inv.type === 'birthday' || inv.type === 'naming' ? 'Son/Daughter of …' : ''} />
                {ev.twoHosts && <PersonEditor settings={settings} label={ev.hostBLabel!} p={inv.hostB || { name: '' }} onChange={upB} parentsHint="S/o Sri … & Smt. …" />}
                {ev.ageLabel && (
                  <Field label={ev.ageLabel} hint={inv.type === 'birthday' ? 'e.g. "1st Birthday" or "Turning 60"' : 'e.g. "25 Years Together"'}>
                    <input className="input" value={inv.age || ''} onChange={(e) => up({ age: e.target.value })} />
                  </Field>
                )}
              </div>
            )}

            {tab === 'Date & Venue' && (
              <div className="space-y-5">
                <div className="grid gap-4 sm:grid-cols-3">
                  <Field label="Date"><input type="date" className="input" value={inv.date} onChange={(e) => up({ date: e.target.value })} /></Field>
                  <Field label="Time"><input type="time" className="input" value={inv.time} onChange={(e) => up({ time: e.target.value })} /></Field>
                  <Field label="Time label"><input className="input" value={inv.timeLabel} onChange={(e) => up({ timeLabel: e.target.value })} placeholder="Muhurtham" /></Field>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Venue name"><input className="input" value={inv.venueName} onChange={(e) => up({ venueName: e.target.value })} placeholder="Sri Convention Hall" /></Field>
                  <Field label="Address / City"><input className="input" value={inv.venueAddress} onChange={(e) => up({ venueAddress: e.target.value })} placeholder="Banjara Hills, Hyderabad" /></Field>
                </div>
                <Field label="Google Maps link (optional)" hint="Paste the exact pin from Google Maps → Share. If empty we search the venue name.">
                  <input className="input" value={inv.mapUrl || ''} onChange={(e) => up({ mapUrl: e.target.value })} placeholder="https://maps.app.goo.gl/…" />
                </Field>

                <div className="border-t border-stone-100 pt-5">
                  <div className="mb-3 flex items-center justify-between">
                    <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">Event schedule</p>
                    <Btn size="sm" onClick={() => up({ events: [...inv.events, { id: uid(), title: '', date: inv.date, time: '18:00' }] })}><Plus className="h-3.5 w-3.5" /> Add event</Btn>
                  </div>
                  <div className="mb-3 flex flex-wrap gap-1.5">
                    {ev.scheduleIdeas.map((s) => (
                      <button key={s} type="button" onClick={() => up({ events: [...inv.events, { id: uid(), title: s, date: inv.date, time: '10:00', venue: inv.venueName }] })} className="rounded-full bg-brand-50 px-3 py-1 text-xs text-brand-600 hover:bg-brand-100">+ {s}</button>
                    ))}
                  </div>
                  <div className="space-y-3">
                    {inv.events.map((e, idx) => (
                      <EventRow key={e.id} e={e} onChange={(p) => up({ events: inv.events.map((x, i) => (i === idx ? { ...x, ...p } : x)) })} onRemove={() => up({ events: inv.events.filter((_, i) => i !== idx) })} />
                    ))}
                    {inv.events.length === 0 && <p className="rounded-xl border border-dashed border-stone-200 p-4 text-center text-sm text-stone-400">Optional — add Haldi, Sangeet, Reception etc.</p>}
                  </div>
                </div>

                <div className="grid gap-4 border-t border-stone-100 pt-5 sm:grid-cols-2">
                  <Field label="Dress code (optional)"><input className="input" value={inv.dressCode || ''} onChange={(e) => up({ dressCode: e.target.value })} placeholder="Traditional attire" /></Field>
                  <Field label="Hashtag (optional)"><input className="input" value={inv.hashtag || ''} onChange={(e) => up({ hashtag: e.target.value })} placeholder="#PriyaWedsRahul" /></Field>
                </div>
              </div>
            )}

            {tab === 'Message' && (
              <div className="space-y-5">
                <Field label="Blessing / invocation line">
                  <input className="input" value={inv.blessing} onChange={(e) => up({ blessing: e.target.value })} />
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {BLESSINGS[inv.lang].map((b) => (
                      <button key={b} type="button" onClick={() => up({ blessing: b })} className="rounded-full bg-stone-100 px-3 py-1 text-xs hover:bg-brand-100">{b}</button>
                    ))}
                    <button type="button" onClick={() => up({ blessing: '' })} className="rounded-full px-3 py-1 text-xs text-stone-400 hover:bg-stone-100">None</button>
                  </div>
                </Field>
                <Field label="Headline"><input className="input" value={inv.headline} onChange={(e) => up({ headline: e.target.value })} /></Field>
                <Field label="Invitation message">
                  <textarea className="input" rows={5} value={inv.message} onChange={(e) => up({ message: e.target.value })} placeholder="Write your message or pick one below…" />
                </Field>
                <div className="rounded-2xl bg-gradient-to-br from-brand-50 to-rose-50 p-4">
                  <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-wine-800"><Wand2 className="h-4 w-4" /> Message Studio suggestions</p>
                  <div className="space-y-2">
                    {[...studioMessages(inv.type, inv.lang), ...(inv.lang !== 'en' ? studioMessages(inv.type, 'en').slice(0, 2) : [])].map((m, i) => (
                      <button key={i} type="button" onClick={() => up({ message: m.text })} className="block w-full rounded-xl bg-white/80 p-3 text-left text-sm text-stone-700 ring-1 ring-black/5 hover:ring-brand-400">
                        <span className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-brand-600">{m.tone}</span>{m.text}
                      </button>
                    ))}
                  </div>
                </div>
                <Field label="Signed by" hint="Shown at the end of the card and WhatsApp message.">
                  <textarea className="input" rows={2} value={inv.invitedBy} onChange={(e) => up({ invitedBy: e.target.value })} placeholder={"With love,\nSharma & Rao Families"} />
                </Field>
              </div>
            )}

            {tab === 'Music & Effects' && (
              <div className="space-y-5">
                <Field label="Opening headline" hint="Shown on the envelope / book screen before the guest taps to open.">
                  <input className="input" value={inv.envelopeText || ''} onChange={(e) => up({ envelopeText: e.target.value })} placeholder="A Special Invitation Awaits You" />
                </Field>
                <Field label="Opening style" hint="What guests see first, before the invitation opens.">
                  <div className="grid grid-cols-2 gap-2">
                    {([['envelope', '💌', 'Envelope', 'Wax-sealed envelope, letter slides out'], ['book', '📖', 'Royal book', 'Album cover swings open like a card book']] as const).map(([v, ic, l, d]) => (
                      <button key={v} type="button" onClick={() => up({ opening: v })} className={cx('rounded-2xl border p-3 text-left transition', (inv.opening || 'envelope') === v ? 'border-brand-500 bg-brand-50 ring-2 ring-brand-400/30' : 'border-stone-200 hover:border-brand-400')}>
                        <span className="text-2xl">{ic}</span>
                        <span className="mt-1 block text-sm font-semibold text-stone-800">{l}</span>
                        <span className="block text-xs text-stone-500">{d}</span>
                      </button>
                    ))}
                  </div>
                </Field>
                <Field label="Save-the-date surprise" hint="An interactive moment before the countdown — petals shower when revealed.">
                  <div className="grid grid-cols-3 gap-2">
                    {([['scroll', '🎐', 'Pull the scroll'], ['scratch', '🪙', 'Scratch card'], ['none', '—', 'None']] as const).map(([v, ic, l]) => (
                      <button key={v} type="button" onClick={() => up({ reveal: v, scratchReveal: v === 'scratch' })} className={cx('rounded-2xl border p-3 text-center transition', (inv.reveal ?? (inv.scratchReveal ? 'scratch' : 'scroll')) === v ? 'border-brand-500 bg-brand-50 ring-2 ring-brand-400/30' : 'border-stone-200 hover:border-brand-400')}>
                        <span className="text-xl">{ic}</span>
                        <span className="mt-1 block text-xs font-semibold text-stone-800">{l}</span>
                      </button>
                    ))}
                  </div>
                </Field>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Toggle label={`Animated effects (${ev.particles.join(' + ')})`} checked={inv.effects} onChange={(v) => up({ effects: v })} />
                  <Toggle label="RSVP on WhatsApp" checked={inv.rsvpEnabled} onChange={(v) => up({ rsvpEnabled: v })} />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Family WhatsApp number" hint="RSVPs & wishes are sent here. 10-digit Indian numbers get +91.">
                    <input className="input" inputMode="tel" value={inv.hostPhone} onChange={(e) => up({ hostPhone: e.target.value })} placeholder="98765 43210" />
                  </Field>
                  {inv.rsvpEnabled && <Field label="RSVP by (optional)"><input type="date" className="input" value={inv.rsvpBy || ''} onChange={(e) => up({ rsvpBy: e.target.value })} /></Field>}
                </div>
                <Field label="Background music">
                  <MusicPicker inv={inv} up={up} settings={settings} />
                </Field>
                <Field label="Couple / host photos inside the share link" hint={hostingReady(settings) ? 'Photo hosting is ON — photos are uploaded and the link stays short.' : 'Without photo hosting, photos travel inside the link and only the 2 portraits fit in a WhatsApp-safe link — gallery photos need free photo hosting (Settings). Turn on free photo hosting (Settings) for bigger galleries.'}>
                  <div className="flex flex-wrap gap-2">
                    {([['all', 'All photos'], ['couple', 'Portraits only'], ['none', 'No photos']] as const).map(([m, l]) => (
                      <button key={m} type="button" onClick={() => up({ photoInLink: m })} className={cx('rounded-xl border px-4 py-2 text-sm', inv.photoInLink === m ? 'border-brand-500 bg-brand-50 font-semibold' : 'border-stone-200')}>{l}</button>
                    ))}
                  </div>
                </Field>
                <GalleryEditor settings={settings} gallery={inv.gallery} onChange={(g) => up({ gallery: g })} />
              </div>
            )}

            {tab === 'Story & Family' && <StoryFamilyTab inv={inv} up={up} />}

            {tab === 'Guest Info' && <GuestInfoTab inv={inv} up={up} />}

            {tab === 'Client' && (
              <div className="space-y-5">
                <Field label="Client">
                  <select className="input" value={inv.clientId || ''} onChange={(e) => up({ clientId: e.target.value || undefined })}>
                    <option value="">— No client —</option>
                    {clients.map((c) => <option key={c.id} value={c.id}>{c.name}{c.phone ? ` · ${c.phone}` : ''}</option>)}
                  </select>
                  <button type="button" onClick={() => go('/clients')} className="mt-1 text-xs text-brand-600 hover:underline">+ Manage clients</button>
                </Field>
                <div className="grid gap-4 sm:grid-cols-3">
                  <Field label="Price (₹)"><input type="number" className="input" value={inv.price ?? ''} onChange={(e) => up({ price: e.target.value ? Number(e.target.value) : undefined })} /></Field>
                  <Field label="Payment"><select className="input" value={inv.paid ? '1' : '0'} onChange={(e) => up({ paid: e.target.value === '1' })}><option value="0">Pending</option><option value="1">Paid</option></select></Field>
                  <Field label="Status"><select className="input" value={inv.status} onChange={(e) => up({ status: e.target.value as any })}><option value="draft">Draft</option><option value="ready">Ready</option><option value="sent">Sent</option></select></Field>
                </div>
                <Field label="Private notes"><textarea className="input" rows={3} value={inv.notes || ''} onChange={(e) => up({ notes: e.target.value })} placeholder="Never shown to guests" /></Field>
              </div>
            )}

            <div className="mt-6 flex justify-between border-t border-stone-100 pt-5">
              <Btn variant="ghost" disabled={tab === TABS[0]} onClick={() => setTab(TABS[TABS.indexOf(tab) - 1])}>← Back</Btn>
              {tab !== TABS[TABS.length - 1] ? (
                <Btn variant="primary" onClick={() => setTab(TABS[TABS.indexOf(tab) + 1])}>Next →</Btn>
              ) : (
                <Btn variant="gold" onClick={() => save(true)}><Share2 className="h-4 w-4" /> Save & Share</Btn>
              )}
            </div>
          </Card>
        </div>

        <div className="hidden xl:block">
          <div className="sticky top-6">{preview}</div>
        </div>
      </div>

      {showPreviewMobile && (
        <div className="fixed inset-0 z-50 flex flex-col bg-stone-900/95 p-4 xl:hidden">
          <div className="mb-3 flex justify-end"><button type="button" onClick={() => setShowPreviewMobile(false)} className="rounded-full bg-white/10 p-2 text-white" aria-label="Close"><X className="h-5 w-5" /></button></div>
          <div className="flex-1 overflow-y-auto">{preview}</div>
        </div>
      )}
    </div>
  );
}

function PersonEditor({ label, p, onChange, parentsHint, settings }: { label: string; p: Person; onChange: (p: Partial<Person>) => void; parentsHint?: string; settings: Settings }) {
  return (
    <div className="rounded-2xl border border-stone-100 bg-stone-50/50 p-4">
      <p className="mb-3 font-display text-base font-semibold text-wine-900">{label}</p>
      <div className="flex flex-col gap-4 sm:flex-row">
        <PhotoInput settings={settings} value={p.photo} onChange={(photo) => onChange({ photo })} />
        <div className="grid flex-1 gap-3">
          <Field label="Name"><input className="input" value={p.name} onChange={(e) => onChange({ name: e.target.value })} placeholder={label} /></Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Parents / relation"><input className="input" value={p.parents || ''} onChange={(e) => onChange({ parents: e.target.value })} placeholder={parentsHint} /></Field>
            <Field label="Family surname / native"><input className="input" value={p.family || ''} onChange={(e) => onChange({ family: e.target.value })} placeholder="Kommineni family" /></Field>
          </div>
          <Field label="Grandparents line (optional)"><input className="input" value={p.grand || ''} onChange={(e) => onChange({ grand: e.target.value })} placeholder={parentsHint?.startsWith('S/o') ? 'Grandson of Late Sri … & Smt. …' : parentsHint?.startsWith('D/o') || parentsHint?.startsWith('W/o') ? 'Granddaughter of Late Sri … & Smt. …' : 'Grandchild of Late Sri … & Smt. …'} /></Field>
          <Field label="About (optional — shows in “Meet the Couple”)"><textarea className="input" rows={2} value={p.bio || ''} onChange={(e) => onChange({ bio: e.target.value })} placeholder="Creative, adventurous and always ready for a new experience…" /></Field>
        </div>
      </div>
    </div>
  );
}

/** Compresses, and uploads to photo hosting when it is set up. */
export async function preparePhoto(file: File, settings: Settings, kind: 'portrait' | 'gallery') {
  const hosted = hostingReady(settings);
  const data = kind === 'portrait'
    ? await compressImage(file, hosted ? 640 : LINK_PORTRAIT.size, hosted ? 0.82 : LINK_PORTRAIT.quality)
    : await compressImage(file, hosted ? 1080 : 480, hosted ? 0.78 : 0.5);
  if (!hosted) return data;
  try {
    return await uploadPhoto(data, settings);
  } catch (e: any) {
    toast(`Photo hosting failed (${e.message}) — photo kept inside the link`);
    return data;
  }
}

function PhotoInput({ value, onChange, settings }: { value?: string; onChange: (v?: string) => void; settings: Settings }) {
  const ref = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <div className="flex shrink-0 flex-col items-center gap-2">
      <button type="button" onClick={() => ref.current?.click()} className="group relative h-28 w-28 overflow-hidden rounded-full border-2 border-dashed border-brand-400 bg-white">
        {busy ? <span className="text-xs text-brand-600">Uploading…</span> : value ? <img src={value} alt="" className="h-full w-full object-cover" /> : <Camera className="mx-auto h-7 w-7 text-brand-400" />}
        <span className="absolute inset-0 flex items-center justify-center bg-black/40 text-xs font-medium text-white opacity-0 transition group-hover:opacity-100">{value ? 'Change' : 'Upload'}</span>
      </button>
      <input ref={ref} type="file" accept="image/*" hidden onChange={async (e) => {
        const f = e.target.files?.[0];
        if (f) { setBusy(true); onChange(await preparePhoto(f, settings, 'portrait')); setBusy(false); }
        e.target.value = '';
      }} />
      <div className="flex gap-2 text-[11px]">
        <button type="button" onClick={() => setUrl(!url)} className="flex items-center gap-1 text-brand-600"><Link2 className="h-3 w-3" /> URL</button>
        {value && <button type="button" onClick={() => onChange(undefined)} className="text-red-500">Remove</button>}
      </div>
      {url && <input className="input !py-1.5 !text-xs" placeholder="https://…jpg" onBlur={(e) => e.target.value && onChange(e.target.value)} />}
    </div>
  );
}

function EventRow({ e, onChange, onRemove }: { e: EventItem; onChange: (p: Partial<EventItem>) => void; onRemove: () => void }) {
  return (
    <div className="space-y-2 rounded-xl border border-stone-200 p-3">
      <div className="flex gap-2">
        <input className="input" value={e.title} onChange={(x) => onChange({ title: x.target.value })} placeholder="Event name (e.g. Sangeet)" />
        <Btn variant="ghost" onClick={onRemove} aria-label="Remove"><Trash2 className="h-4 w-4 text-red-500" /></Btn>
      </div>
      <div className="grid grid-cols-3 gap-2">
        <input type="date" className="input" value={e.date} onChange={(x) => onChange({ date: x.target.value })} aria-label="Date" />
        <input type="time" className="input" value={e.time} onChange={(x) => onChange({ time: x.target.value })} aria-label="Start time" />
        <input type="time" className="input" value={e.endTime || ''} onChange={(x) => onChange({ endTime: x.target.value })} aria-label="End time (optional)" title="End time (optional)" />
      </div>
      <input className="input" value={e.venue || ''} onChange={(x) => onChange({ venue: x.target.value })} placeholder="Venue (tap opens Google Maps for guests)" />
      <div className="grid gap-2 sm:grid-cols-2">
        <input className="input" value={e.note || ''} onChange={(x) => onChange({ note: x.target.value })} placeholder="Short description (A night of song & dance)" />
        <input className="input" value={e.dress || ''} onChange={(x) => onChange({ dress: x.target.value })} placeholder="Dress code (optional)" />
      </div>
    </div>
  );
}

function GalleryEditor({ gallery, onChange, settings }: { gallery: string[]; onChange: (g: string[]) => void; settings: Settings }): ReactNode {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  return (
    <Field label={`Photo gallery (${gallery.length}/8)`} hint="Pre-wedding shoot or family photos. Shown as a cinematic slideshow.">
      <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
        {gallery.map((g, i) => (
          <div key={i} className="group relative aspect-square overflow-hidden rounded-xl">
            <img src={g} alt="" className="h-full w-full object-cover" />
            <button type="button" onClick={() => onChange(gallery.filter((_, k) => k !== i))} className="absolute right-1 top-1 rounded-full bg-black/60 p-1 text-white opacity-0 group-hover:opacity-100" aria-label="Remove"><X className="h-3 w-3" /></button>
          </div>
        ))}
        {gallery.length < 8 && (
          <button type="button" disabled={busy} onClick={() => ref.current?.click()} className="flex aspect-square items-center justify-center rounded-xl border-2 border-dashed border-stone-300 text-stone-400 hover:border-brand-400 hover:text-brand-500">{busy ? <span className="text-[10px]">Uploading…</span> : <ImagePlus className="h-6 w-6" />}</button>
        )}
      </div>
      <input ref={ref} type="file" accept="image/*" multiple hidden onChange={async (e) => {
        const files = Array.from(e.target.files || []).slice(0, 8 - gallery.length);
        setBusy(true);
        const imgs = await Promise.all(files.map((f) => preparePhoto(f, settings, 'gallery')));
        setBusy(false);
        onChange([...gallery, ...imgs]);
        e.target.value = '';
      }} />
    </Field>
  );
}

const STORY_IDEAS = [
  { emoji: '💌', title: 'Where it all began', text: 'A simple message started a story we never saw coming.' },
  { emoji: '❤️', title: 'Falling in love', text: 'Friendship slowly turned into love, and moments into memories.' },
  { emoji: '💍', title: 'The proposal', text: 'One question, one answer — and a lifetime of yes.' },
  { emoji: '🌸', title: 'Our forever', text: 'Through every high and low we chose each other. Now we begin our forever.' },
];

function StoryFamilyTab({ inv, up }: { inv: Invitation; up: (p: Partial<Invitation>) => void }) {
  const story = inv.story || [];
  const families = inv.families || [];
  const wishes = inv.wishes || [];
  const ev = EVENTS[inv.type];
  const setStory = (i: number, p: Partial<NonNullable<Invitation['story']>[number]>) => up({ story: story.map((x, k) => (k === i ? { ...x, ...p } : x)) });
  const setFam = (i: number, p: Partial<NonNullable<Invitation['families']>[number]>) => up({ families: families.map((x, k) => (k === i ? { ...x, ...p } : x)) });
  const setWish = (i: number, p: Partial<NonNullable<Invitation['wishes']>[number]>) => up({ wishes: wishes.map((x, k) => (k === i ? { ...x, ...p } : x)) });

  return (
    <div className="space-y-8">
      <div>
        <div className="mb-2 flex items-center justify-between">
          <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">Our story timeline</p>
          <Btn size="sm" onClick={() => up({ story: [...story, { id: uid(), emoji: '❤️', title: '', text: '' }] })}><Plus className="h-3.5 w-3.5" /> Add moment</Btn>
        </div>
        {story.length === 0 && (
          <div className="flex flex-wrap gap-1.5">
            {STORY_IDEAS.map((s) => (
              <button key={s.title} type="button" onClick={() => up({ story: [...story, { id: uid(), ...s }] })} className="rounded-full bg-brand-50 px-3 py-1 text-xs text-brand-600 hover:bg-brand-100">+ {s.emoji} {s.title}</button>
            ))}
            <button type="button" onClick={() => up({ story: STORY_IDEAS.map((s) => ({ id: uid(), ...s })) })} className="rounded-full bg-wine-800 px-3 py-1 text-xs text-white">Use all 4</button>
          </div>
        )}
        <div className="space-y-2">
          {story.map((st, i) => (
            <div key={st.id} className="space-y-2 rounded-xl border border-stone-200 p-3">
              <div className="flex gap-2">
                <input className="input !w-16 text-center" value={st.emoji} onChange={(e) => setStory(i, { emoji: e.target.value })} aria-label="Emoji" />
                <input className="input" value={st.title} onChange={(e) => setStory(i, { title: e.target.value })} placeholder="Title" />
                <input className="input !w-32" value={st.when || ''} onChange={(e) => setStory(i, { when: e.target.value })} placeholder="When" />
                <Btn variant="ghost" onClick={() => up({ story: story.filter((_, k) => k !== i) })} aria-label="Remove"><Trash2 className="h-4 w-4 text-red-500" /></Btn>
              </div>
              <textarea className="input" rows={2} value={st.text} onChange={(e) => setStory(i, { text: e.target.value })} placeholder="A line or two about this moment" />
            </div>
          ))}
        </div>
      </div>

      <div className="border-t border-stone-100 pt-6">
        <div className="mb-2 flex items-center justify-between">
          <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">Families (“awaiting your gracious presence”)</p>
          <Btn size="sm" onClick={() => up({ families: [...families, { id: uid(), title: 'With Love', members: '' }] })}><Plus className="h-3.5 w-3.5" /> Add family</Btn>
        </div>
        {families.length === 0 && (
          <button type="button" onClick={() => up({ families: ev.twoHosts ? [{ id: uid(), title: `${ev.hostBLabel}'s Family`, members: '' }, { id: uid(), title: `${ev.hostALabel}'s Family`, members: '' }] : [{ id: uid(), title: 'With Love', members: '' }] })} className="rounded-full bg-brand-50 px-3 py-1 text-xs text-brand-600 hover:bg-brand-100">
            + {ev.twoHosts ? `${ev.hostALabel}'s & ${ev.hostBLabel}'s families` : 'Family'}
          </button>
        )}
        <div className="grid gap-2 sm:grid-cols-2">
          {families.map((f, i) => (
            <div key={f.id} className="space-y-2 rounded-xl border border-stone-200 p-3">
              <div className="flex gap-2">
                <input className="input" value={f.title} onChange={(e) => setFam(i, { title: e.target.value })} placeholder="Groom's Family" />
                <Btn variant="ghost" onClick={() => up({ families: families.filter((_, k) => k !== i) })} aria-label="Remove"><Trash2 className="h-4 w-4 text-red-500" /></Btn>
              </div>
              <textarea className="input" rows={4} value={f.members} onChange={(e) => setFam(i, { members: e.target.value })} placeholder={'Mr. Ashok Goudar\nMrs. Jayashree Ashok\n(one name per line)'} />
            </div>
          ))}
        </div>
      </div>

      <div className="border-t border-stone-100 pt-6">
        <div className="mb-2 flex items-center justify-between">
          <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">Wishes wall</p>
          <Btn size="sm" onClick={() => up({ wishes: [...wishes, { id: uid(), name: '', text: '' }] })}><Plus className="h-3.5 w-3.5" /> Add wish</Btn>
        </div>
        <p className="mb-2 text-xs text-stone-400">Paste lovely wishes received on WhatsApp — they appear as a swipeable wall on the invitation.</p>
        <div className="space-y-2">
          {wishes.map((w, i) => (
            <div key={w.id} className="space-y-2 rounded-xl border border-stone-200 p-3">
              <div className="flex gap-2">
                <input className="input" value={w.name} onChange={(e) => setWish(i, { name: e.target.value })} placeholder="From (e.g. Uncle Ramesh)" />
                <Btn variant="ghost" onClick={() => up({ wishes: wishes.filter((_, k) => k !== i) })} aria-label="Remove"><Trash2 className="h-4 w-4 text-red-500" /></Btn>
              </div>
              <textarea className="input" rows={2} value={w.text} onChange={(e) => setWish(i, { text: e.target.value })} placeholder="Wishing you a lifetime of love…" />
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-3 border-t border-stone-100 pt-6">
        <Field label="Link name (for short links)" hint={`Guests get …/invitecraft/#/v/${linkSlug(inv)} — letters, numbers and dashes.`}>
          <input className="input" value={inv.slug || ''} onChange={(e) => up({ slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]+/g, '-') })} placeholder={linkSlug({ ...inv, slug: '' })} />
        </Field>
      </div>
    </div>
  );
}

/* ---------------- readiness checklist ---------------- */

function Readiness({ inv, onGo }: { inv: Invitation; onGo: (t: Tab) => void }) {
  const ev = EVENTS[inv.type];
  const checks: { ok: boolean; label: string; tab: Tab; must?: boolean }[] = [
    { ok: !!inv.hostA.name.trim() && (!ev.twoHosts || !!inv.hostB?.name?.trim()), label: 'Names', tab: 'People', must: true },
    { ok: !!inv.date, label: 'Date', tab: 'Date & Venue', must: true },
    { ok: !!inv.time, label: 'Time', tab: 'Date & Venue', must: true },
    { ok: !!inv.venueName.trim(), label: 'Venue', tab: 'Date & Venue', must: true },
    { ok: /^https?:\/\//.test(inv.mapUrl || ''), label: 'Exact map pin', tab: 'Date & Venue' },
    { ok: cleanPhone(inv.hostPhone).length >= 12, label: 'WhatsApp number', tab: 'Music & Effects', must: true },
    { ok: !!inv.message.trim(), label: 'Message', tab: 'Message' },
    { ok: !!inv.hostA.photo, label: 'Photo', tab: 'People' },
    { ok: inv.events.length > 0, label: 'Schedule', tab: 'Date & Venue' },
    { ok: inv.gallery.length > 0, label: 'Gallery', tab: 'Music & Effects' },
    { ok: (inv.contacts || []).some((c) => c.name.trim() && c.phone.trim()), label: 'Contact person', tab: 'Guest Info' },
    { ok: inv.music !== 'none', label: 'Music', tab: 'Music & Effects' },
  ];
  const done = checks.filter((c) => c.ok).length;
  const pct = Math.round((done / checks.length) * 100);
  const missing = checks.filter((c) => !c.ok);
  const blocking = missing.some((c) => c.must);
  return (
    <div className="mb-4 rounded-2xl bg-white p-3 ring-1 ring-stone-200">
      <div className="flex items-center gap-3">
        <span className={cx('text-xs font-semibold', pct === 100 ? 'text-emerald-600' : blocking ? 'text-amber-600' : 'text-wine-800')}>
          {pct === 100 ? '✨ Premium & ready to send' : blocking ? 'Needs details' : 'Ready — add extras for premium'}
        </span>
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-stone-100">
          <div className="h-full rounded-full bg-gradient-to-r from-brand-500 to-brand-400 transition-all duration-500" style={{ width: `${pct}%` }} />
        </div>
        <span className="text-xs font-semibold text-stone-600">{pct}%</span>
      </div>
      {missing.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {missing.map((c) => (
            <button key={c.label} type="button" onClick={() => onGo(c.tab)} className={cx('rounded-full px-2.5 py-1 text-[11px] font-medium', c.must ? 'bg-amber-50 text-amber-800 ring-1 ring-amber-200' : 'bg-stone-50 text-stone-600 ring-1 ring-stone-200 hover:ring-brand-400')}>
              + {c.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------------- guest info: live stream, contacts, good to know ---------------- */

function GuestInfoTab({ inv, up }: { inv: Invitation; up: (p: Partial<Invitation>) => void }) {
  const contacts = inv.contacts || [];
  const info = inv.info || [];
  const setC = (i: number, p: Partial<NonNullable<Invitation['contacts']>[number]>) => up({ contacts: contacts.map((x, k) => (k === i ? { ...x, ...p } : x)) });
  const setI = (i: number, p: Partial<NonNullable<Invitation['info']>[number]>) => up({ info: info.map((x, k) => (k === i ? { ...x, ...p } : x)) });
  const unused = INFO_PRESETS.filter((p) => !info.some((n) => n.title === p.title));

  return (
    <div className="space-y-8">
      <Field label="Live stream link (optional)" hint="YouTube Live, Zoom or Google Meet — relatives abroad can watch. On the day it glows ● LIVE NOW.">
        <input className="input" inputMode="url" value={inv.liveUrl || ''} onChange={(e) => up({ liveUrl: e.target.value.trim() })} placeholder="https://youtube.com/live/…" />
      </Field>

      <div className="border-t border-stone-100 pt-6">
        <div className="mb-2 flex items-center justify-between">
          <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">Contact persons</p>
          <Btn size="sm" onClick={() => up({ contacts: [...contacts, { id: uid(), name: '', role: '', phone: '' }] })}><Plus className="h-3.5 w-3.5" /> Add contact</Btn>
        </div>
        <p className="mb-2 text-xs text-stone-400">Guests get one-tap Call and WhatsApp buttons — perfect for directions or travel help.</p>
        <div className="space-y-2">
          {contacts.map((c, i) => (
            <div key={c.id} className="grid gap-2 rounded-xl border border-stone-200 p-3 sm:grid-cols-[1fr_1fr_1fr_auto]">
              <input className="input" value={c.name} onChange={(e) => setC(i, { name: e.target.value })} placeholder="Name (e.g. Ravi)" />
              <input className="input" value={c.role || ''} onChange={(e) => setC(i, { role: e.target.value })} placeholder="Role (e.g. Bride’s brother)" />
              <input className="input" inputMode="tel" value={c.phone} onChange={(e) => setC(i, { phone: e.target.value })} placeholder="98765 43210" />
              <Btn variant="ghost" onClick={() => up({ contacts: contacts.filter((_, k) => k !== i) })} aria-label="Remove"><Trash2 className="h-4 w-4 text-red-500" /></Btn>
            </div>
          ))}
          {contacts.length === 0 && <p className="rounded-xl border border-dashed border-stone-200 p-4 text-center text-sm text-stone-400">Optional — add 1–3 people guests can call.</p>}
        </div>
      </div>

      <div className="border-t border-stone-100 pt-6">
        <div className="mb-2 flex items-center justify-between">
          <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">Good to know</p>
          <Btn size="sm" onClick={() => up({ info: [...info, { id: uid(), icon: '✨', title: '', text: '' }] })}><Plus className="h-3.5 w-3.5" /> Add note</Btn>
        </div>
        <p className="mb-2 text-xs text-stone-400">Tap a suggestion to add it, then edit the text.</p>
        {unused.length > 0 && (
          <div className="mb-3 flex flex-wrap gap-1.5">
            {unused.map((p) => (
              <button key={p.title} type="button" onClick={() => up({ info: [...info, { id: uid(), ...p }] })} className="rounded-full bg-brand-50 px-3 py-1 text-xs text-brand-600 hover:bg-brand-100">+ {p.icon} {p.title}</button>
            ))}
          </div>
        )}
        <div className="space-y-2">
          {info.map((n, i) => (
            <div key={n.id} className="space-y-2 rounded-xl border border-stone-200 p-3">
              <div className="flex gap-2">
                <input className="input !w-16 text-center" value={n.icon} onChange={(e) => setI(i, { icon: e.target.value })} aria-label="Icon" />
                <input className="input" value={n.title} onChange={(e) => setI(i, { title: e.target.value })} placeholder="Title" />
                <Btn variant="ghost" onClick={() => up({ info: info.filter((_, k) => k !== i) })} aria-label="Remove"><Trash2 className="h-4 w-4 text-red-500" /></Btn>
              </div>
              <textarea className="input" rows={2} value={n.text} onChange={(e) => setI(i, { text: e.target.value })} placeholder="Details for guests" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
