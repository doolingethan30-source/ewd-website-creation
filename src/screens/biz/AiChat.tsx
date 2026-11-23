'use client';
import { ArrowLeft, BotMessageSquare, CalendarDays, Check, CircleHelp, MessageCircle, Plus, Sparkles, Trash2, UserPlus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { biz } from '@/core/biz/defaults';
import { bookableServices, waNumber } from '@/core/biz/chat';
import { moduleActive, planIncludes } from '@/core/modules';
import { PLANS } from '@/core/plans';
import type { ChatAnswer, ChatConversation, ChatSettings } from '@/core/biz/types';
import { uid } from '@/core/blocks';
import { useNav } from '@/lib/nav';
import { useSession } from '@/ui/brand';
import { Badge, Button, Card, IconButton, Input, Label, Segmented, Spinner, Textarea, Toggle, cn, confirmDialog, toast } from '@/ui/kit';
import { Stat, SubTabs, ago, useHub, useRecords } from './ui';

const firstQuestion = (c: ChatConversation) => c.messages.find((m) => m.role === 'visitor')?.text ?? '';

export function AiChatTab() {
  const { site, saveBiz } = useHub();
  const { user } = useSession();
  const nav = useNav();
  const plan = user?.plan ?? 'free';
  const b = biz(site);
  const included = planIncludes(plan, 'pro');
  const active = moduleActive(site, 'aichat', plan);

  if (!active) return (
    <div className="mx-auto max-w-xl py-6">
      <div className="rounded-2xl border border-line bg-white p-8 dark:border-line-dark dark:bg-denim-900">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-denim-900 text-white dark:bg-salt dark:text-denim-900"><BotMessageSquare className="h-5 w-5" /></span>
        <h3 className="t-heading mt-5">An assistant on your website, day and night</h3>
        <p className="mt-2 text-[14.5px] leading-relaxed text-ink-muted dark:text-denim-200">It answers visitors’ questions from your own website, books tables and appointments into your Bookings, and passes leads to your customer list. It uses your site’s colours and fonts.</p>
        <ul className="mt-5 space-y-2.5 text-[14px]">
          {['Answers only from your pages, menu, prices and hours', 'Takes bookings straight into your calendar', 'Collects names and numbers when it can’t help', 'You see every conversation and can teach it answers'].map((x) => <li key={x} className="flex gap-2.5"><Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />{x}</li>)}
        </ul>
        <p className="mt-5 text-[13px] text-ink-faint">Uses 1 AI credit per visitor conversation, from your plan’s monthly credits ({PLANS.pro.limits.aiCreditsPerMonth.toLocaleString()} on Pro, {PLANS.business.limits.aiCreditsPerMonth.toLocaleString()} on Business).</p>
        <div className="mt-6">
          {included
            ? <Button onClick={() => saveBiz({ modules: { ...b.modules, aichat: true } }, 'AI chat switched on. Publish to show it on your site.')} icon={<Sparkles className="h-4 w-4" />} data-testid="chat-enable">Switch on AI chat</Button>
            : <Button onClick={() => nav.navigate('/dashboard/billing')}>Available on Pro and Business. Upgrade</Button>}
        </div>
      </div>
    </div>
  );
  return <ChatManager />;
}

function ChatManager() {
  const { site, saveBiz } = useHub();
  const b = biz(site);
  const chats = useRecords<ChatConversation>('chat');
  const [tab, setTab] = useState<'inbox' | 'answers' | 'settings'>('inbox');
  const [teach, setTeach] = useState<string | null>(null);
  const since = Date.now() - 30 * 864e5;
  const list = useMemo(() => [...(chats.items ?? [])].sort((x, y) => y.data.lastAt.localeCompare(x.data.lastAt)), [chats.items]);
  const month = list.filter((c) => new Date(c.data.startedAt).getTime() > since);
  const needs = list.filter((c) => c.data.unanswered.length > 0).length;
  const saveChat = (patch: Partial<ChatSettings>, msg?: string) => saveBiz({ chat: { ...b.chat, ...patch } }, msg);

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <Badge tone={site.status === 'published' ? 'success' : 'warning'} dot>{site.status === 'published' ? 'Shows on your live site' : 'Publish your site to show the chat'}</Badge>
        <span className="text-[13px] text-ink-faint">1 AI credit per conversation</span>
        <Button size="sm" variant="secondary" className="ml-auto" onClick={async () => { if (await confirmDialog({ title: 'Switch off AI chat?', body: 'The chat disappears from your site when you publish. Conversations are kept.', confirmLabel: 'Switch off' })) saveBiz({ modules: { ...b.modules, aichat: false } }, 'AI chat switched off. Publish to remove it.'); }}>Switch off</Button>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Conversations · 30 days" value={month.length} sub={`${month.reduce((n, c) => n + (c.data.credits ?? 1), 0)} credits used`} icon={<MessageCircle className="h-4 w-4 text-ink-faint" />} />
        <Stat label="Bookings from chat" value={month.filter((c) => c.data.booking).length} sub="Last 30 days" icon={<CalendarDays className="h-4 w-4 text-ink-faint" />} />
        <Stat label="Leads from chat" value={month.filter((c) => c.data.lead).length} sub="In your customer list" icon={<UserPlus className="h-4 w-4 text-ink-faint" />} />
        <Stat label="Needs an answer" value={needs} sub={needs ? 'Teach it so it knows next time' : 'All questions answered'} icon={<CircleHelp className="h-4 w-4 text-ink-faint" />} />
      </div>
      <div className="mt-8"><SubTabs tabs={[['inbox', 'Conversations'], ['answers', `Answers (${b.chat.answers.length})`], ['settings', 'Settings']]} value={tab} onChange={setTab} /></div>
      {tab === 'inbox' && <Inbox items={list} loading={chats.items === null} onDelete={chats.remove} onTeach={(q) => { setTeach(q); setTab('answers'); }} />}
      {tab === 'answers' && <Answers answers={b.chat.answers} prefill={teach} clearPrefill={() => setTeach(null)} onSave={(answers, msg) => saveChat({ answers }, msg)} />}
      {tab === 'settings' && <Settings value={b.chat} onSave={saveChat} canBook={bookableServices(site).length > 0} />}
    </>
  );
}

function Inbox({ items, loading, onDelete, onTeach }: { items: { id: string; data: ChatConversation }[]; loading: boolean; onDelete: (id: string) => Promise<void>; onTeach: (q: string) => void }) {
  const [sel, setSel] = useState<string | null>(null);
  const cur = items.find((c) => c.id === sel) ?? null;
  if (loading) return <div className="flex justify-center py-16"><Spinner /></div>;
  if (!items.length) return (
    <div className="rounded-2xl border border-dashed border-line-strong px-6 py-14 text-center dark:border-line-dark-strong">
      <MessageCircle className="mx-auto h-5 w-5 text-ink-faint" />
      <h3 className="mt-3 font-semibold">No conversations yet</h3>
      <p className="mx-auto mt-1 max-w-sm text-sm text-ink-muted">When visitors chat on your published site, every conversation shows up here, with any bookings and leads it created.</p>
    </div>
  );
  return (
    <div className="grid gap-5 lg:grid-cols-[340px_1fr]">
      <ul className={cn('divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white dark:divide-line-dark dark:border-line-dark dark:bg-denim-900', cur && 'hidden lg:block')} data-testid="chat-list">
        {items.map((c) => (
          <li key={c.id}>
            <button onClick={() => setSel(c.id)} className={cn('block w-full px-4 py-3.5 text-left transition-colors hover:bg-salt-50 dark:hover:bg-denim-800', sel === c.id && 'bg-salt-50 dark:bg-denim-800')}>
              <div className="flex items-baseline gap-2"><b className="truncate text-[14px] font-medium">{c.data.lead?.name || c.data.booking?.name || 'Visitor'}</b><span className="ml-auto shrink-0 text-[12px] text-ink-faint">{ago(c.data.lastAt)}</span></div>
              <p className="mt-0.5 truncate text-[13px] text-ink-muted dark:text-denim-200">{firstQuestion(c.data)}</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {c.data.booking && <Badge tone="success">Booked</Badge>}
                {c.data.lead && <Badge tone="accent">Lead</Badge>}
                {c.data.unanswered.length > 0 && <Badge tone="warning">Needs an answer</Badge>}
                <span className="text-[12px] text-ink-faint">{c.data.messages.filter((m) => m.role === 'visitor').length} messages</span>
              </div>
            </button>
          </li>
        ))}
      </ul>
      {cur ? (
        <Card className="flex min-h-[420px] flex-col p-0">
          <div className="flex items-center gap-3 border-b border-line px-5 py-3.5 dark:border-line-dark">
            <IconButton label="Back" className="lg:hidden" onClick={() => setSel(null)}><ArrowLeft className="h-4 w-4" /></IconButton>
            <div className="min-w-0"><b className="block truncate text-[14.5px]">{cur.data.lead?.name || cur.data.booking?.name || 'Visitor'}</b><span className="text-[12.5px] text-ink-faint">Started {new Date(cur.data.startedAt).toLocaleString()} on {cur.data.page}</span></div>
            <IconButton label="Delete conversation" className="ml-auto" onClick={async () => { if (await confirmDialog({ title: 'Delete this conversation?', body: 'Bookings and contacts it created are kept.', confirmLabel: 'Delete', danger: true })) { await onDelete(cur.id); setSel(null); } }}><Trash2 className="h-4 w-4" /></IconButton>
          </div>
          {(cur.data.booking || cur.data.lead) && (
            <div className="flex flex-wrap gap-2 border-b border-line px-5 py-3 text-[13px] dark:border-line-dark">
              {cur.data.booking && <span className="rounded-lg bg-emerald-600/[.08] px-2.5 py-1 text-emerald-800 dark:text-emerald-300">Booked {cur.data.booking.service}, {cur.data.booking.start.replace('T', ' ')}</span>}
              {cur.data.lead && <span className="rounded-lg bg-denim-900/[.05] px-2.5 py-1 dark:bg-white/[.07]">Lead: {cur.data.lead.name}, {cur.data.lead.contact}</span>}
            </div>
          )}
          <div className="flex-1 space-y-2.5 overflow-y-auto px-5 py-5" data-testid="chat-transcript">
            {cur.data.messages.map((m, i) => (
              <div key={i} className={cn('flex', m.role === 'visitor' ? 'justify-end' : 'justify-start')}>
                <div className={cn('max-w-[78%] rounded-2xl px-3.5 py-2 text-[14px] leading-relaxed', m.role === 'visitor' ? 'rounded-br-md bg-denim-900 text-white dark:bg-salt dark:text-denim-900' : 'rounded-bl-md bg-salt-100 dark:bg-denim-800')}>
                  {m.text}
                  {cur.data.unanswered.includes(m.text) && m.role === 'visitor' && <button onClick={() => onTeach(m.text)} className="mt-1.5 flex items-center gap-1 text-[12px] font-medium underline underline-offset-2 opacity-90">Teach an answer</button>}
                </div>
              </div>
            ))}
          </div>
        </Card>
      ) : (
        <div className="hidden items-center justify-center rounded-2xl border border-dashed border-line-strong text-sm text-ink-faint lg:flex dark:border-line-dark-strong">Select a conversation</div>
      )}
    </div>
  );
}

function Answers({ answers, prefill, clearPrefill, onSave }: { answers: ChatAnswer[]; prefill: string | null; clearPrefill: () => void; onSave: (a: ChatAnswer[], msg: string) => Promise<void> }) {
  const [q, setQ] = useState(prefill ?? '');
  const [a, setA] = useState('');
  const [busy, setBusy] = useState(false);
  const add = async () => {
    if (!q.trim() || !a.trim()) return;
    if (answers.length >= 100) { toast.error('Up to 100 answers.'); return; }
    setBusy(true);
    await onSave([{ id: uid('ans'), question: q.trim().slice(0, 300), answer: a.trim().slice(0, 1200) }, ...answers], 'Answer saved. Publish to update your live chat.');
    setQ(''); setA(''); clearPrefill(); setBusy(false);
  };
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
      <Card className="h-fit p-6">
        <h3 className="font-semibold">Teach an answer</h3>
        <p className="mt-1 text-sm text-ink-muted">For things that aren’t on your website. The assistant uses these first.</p>
        <div className="mt-4"><Label htmlFor="ans-q">Question</Label><Input id="ans-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Is there parking?" /></div>
        <div className="mt-3"><Label htmlFor="ans-a">Answer</Label><Textarea id="ans-a" rows={4} value={a} onChange={(e) => setA(e.target.value)} placeholder="Yes, free parking behind the building on Du Toitspan Road." /></div>
        <Button className="mt-4" loading={busy} disabled={!q.trim() || !a.trim()} onClick={add} icon={<Plus className="h-4 w-4" />}>Save answer</Button>
      </Card>
      <div>
        {answers.length === 0 ? <p className="rounded-2xl border border-dashed border-line-strong px-6 py-12 text-center text-sm text-ink-faint dark:border-line-dark-strong">No answers yet. Questions the assistant couldn’t answer show up in Conversations with a “Teach an answer” link.</p> : (
          <ul className="divide-y divide-line rounded-2xl border border-line bg-white dark:divide-line-dark dark:border-line-dark dark:bg-denim-900">
            {answers.map((x) => (
              <li key={x.id} className="flex gap-3 px-5 py-4">
                <div className="min-w-0 flex-1"><b className="block text-[14px] font-medium">{x.question}</b><p className="mt-1 text-[13.5px] leading-relaxed text-ink-muted dark:text-denim-200">{x.answer}</p></div>
                <IconButton label="Delete answer" onClick={() => onSave(answers.filter((y) => y.id !== x.id), 'Answer removed')}><Trash2 className="h-4 w-4" /></IconButton>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function Settings({ value, onSave, canBook }: { value: ChatSettings; onSave: (p: Partial<ChatSettings>, msg?: string) => Promise<void>; canBook: boolean }) {
  const [v, setV] = useState(value);
  const [busy, setBusy] = useState(false);
  const waOk = !v.whatsapp.trim() || !!waNumber(v.whatsapp);
  const save = async () => {
    if (!waOk) { toast.error('Enter a valid WhatsApp number, like 082 123 4567.'); return; }
    setBusy(true); await onSave({ ...v, welcome: v.welcome.trim().slice(0, 200), whatsapp: v.whatsapp.trim() }, 'Chat settings saved. Publish to update your live site.'); setBusy(false);
  };
  return (
    <Card className="max-w-2xl p-6">
      <div className="space-y-6">
        <div><Label>Tone</Label><Segmented value={v.tone} onChange={(tone) => setV({ ...v, tone })} options={[{ value: 'friendly', label: 'Friendly' }, { value: 'professional', label: 'Professional' }, { value: 'short', label: 'Short' }]} /></div>
        <div><Label htmlFor="chat-welcome" hint="Optional">Welcome message</Label><Input id="chat-welcome" value={v.welcome} maxLength={200} onChange={(e) => setV({ ...v, welcome: e.target.value })} placeholder="Ask about our menu, hours or booking a table." /></div>
        <div><Label htmlFor="chat-wa" hint="Optional">WhatsApp number for “talk to a person”</Label><Input id="chat-wa" value={v.whatsapp} inputMode="tel" onChange={(e) => setV({ ...v, whatsapp: e.target.value })} placeholder="082 123 4567" />{!waOk && <p className="mt-1 text-[12.5px] text-red-600">That doesn’t look like a phone number.</p>}</div>
        <div className="flex items-start justify-between gap-4"><div><b className="text-[14px] font-medium">Take bookings in the chat</b><p className="text-[13px] text-ink-muted">{canBook ? 'Visitors pick a time; it lands in Bookings.' : 'Add a bookable service in Bookings first.'}</p></div><Toggle checked={v.bookings && canBook} onChange={(bookings) => setV({ ...v, bookings })} label="Take bookings" /></div>
        <div className="flex items-start justify-between gap-4"><div><b className="text-[14px] font-medium">Collect leads</b><p className="text-[13px] text-ink-muted">When it can’t help, it asks for a name and number and adds them to your customers.</p></div><Toggle checked={v.leads} onChange={(leads) => setV({ ...v, leads })} label="Collect leads" /></div>
      </div>
      <Button className="mt-7" loading={busy} onClick={save}>Save settings</Button>
    </Card>
  );
}
