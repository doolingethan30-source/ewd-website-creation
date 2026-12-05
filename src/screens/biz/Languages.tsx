'use client';
import { Globe2, Languages as LanguagesIcon, Plus, Search, Sparkles, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { biz } from '@/core/biz/defaults';
import { LANGUAGES, defaultLang, langName, langPath, textEntries, translationProgress } from '@/core/i18n';
import { moduleActive } from '@/core/modules';
import { repo } from '@/data';
import { useNav } from '@/lib/nav';
import { openLiveSite } from '@/lib/live-site';
import { useSession } from '@/ui/brand';
import { Badge, Button, IconButton, Input, Label, Select, Textarea, Toggle, cn, confirmDialog, toast } from '@/ui/kit';
import { siteHost } from '../dashboard';
import { useHub } from './ui';

export function LanguagesTab() {
  const { site, saveBiz } = useHub();
  const { user } = useSession();
  const nav = useNav();
  const i18n = biz(site).i18n;
  const def = defaultLang(site);
  const [add, setAdd] = useState('');
  const [lang, setLang] = useState<string | null>(i18n.languages[0] ?? null);
  const active = moduleActive(site, 'multilingual', user?.plan ?? 'free');

  if (!active) return (
    <div className="mx-auto max-w-lg rounded-2xl border border-dashed border-line-strong p-10 text-center dark:border-line-dark-strong">
      <Globe2 className="mx-auto h-6 w-6 text-ink-faint" />
      <h3 className="t-heading mt-3">Reach customers in their language</h3>
      <p className="mt-1 text-sm text-ink-muted">Translate your site into Afrikaans, isiZulu, French and more — each language gets its own address (like /af/about), its own search listing and a language switcher.</p>
      {user?.plan === 'pro' || user?.plan === 'business'
        ? <Button className="mt-5" onClick={() => saveBiz({ modules: { ...biz(site).modules, multilingual: true } }, 'Multilingual switched on')}>Switch on multilingual</Button>
        : <Button className="mt-5" onClick={() => nav.navigate('/dashboard/billing')}>Available on Pro — upgrade</Button>}
    </div>
  );

  const addLang = async () => {
    if (!add || add === def || i18n.languages.includes(add)) return;
    if (i18n.languages.length >= 10) { toast.error('Up to 10 extra languages per site.'); return; }
    await saveBiz({ i18n: { ...i18n, languages: [...i18n.languages, add], translations: { ...i18n.translations, [add]: i18n.translations[add] ?? {} } } }, `${langName(add)} added`);
    setLang(add); setAdd('');
  };
  const removeLang = async (l: string) => {
    if (!(await confirmDialog({ title: `Remove ${langName(l)}?`, body: 'Its pages go offline when you publish. Translations are kept in case you add it back.', confirmLabel: 'Remove', danger: true }))) return;
    await saveBiz({ i18n: { ...i18n, languages: i18n.languages.filter((x) => x !== l) } }, `${langName(l)} removed`);
    if (lang === l) setLang(null);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
      <aside className="space-y-4">
        <div className="rounded-2xl border border-line bg-white p-4 dark:border-line-dark dark:bg-denim-900">
          <div className="t-label mb-3">Languages</div>
          <div className="flex items-center justify-between rounded-lg bg-salt-50 px-3 py-2 text-[13.5px] dark:bg-denim-800"><span><b>{langName(def)}</b> <span className="text-ink-faint">· main</span></span><code className="font-mono text-[11px] text-ink-faint">/</code></div>
          <div className="mt-1.5 space-y-1">
            {i18n.languages.map((l) => { const pr = translationProgress(site, l); return (
              <div key={l} className={cn('group flex items-center gap-2 rounded-lg px-3 py-2 text-[13.5px]', lang === l ? 'bg-white ring-1 ring-line dark:bg-denim-800 dark:ring-line-dark' : 'hover:bg-salt-50 dark:hover:bg-denim-800')}>
                <button className="flex-1 text-left" onClick={() => setLang(l)} data-lang={l}><b>{langName(l)}</b><div className="mt-1 h-1 rounded-full bg-denim-900/[.08] dark:bg-white/10"><div className="h-full rounded-full bg-denim-600" style={{ width: `${pr.pct}%` }} /></div><span className="t-num text-[11px] text-ink-faint">{pr.pct}% · /{l}</span></button>
                <IconButton label={`Remove ${langName(l)}`} onClick={() => removeLang(l)}><Trash2 className="h-3.5 w-3.5" /></IconButton>
              </div>
            ); })}
          </div>
          <div className="mt-3 flex gap-2">
            <Select value={add} onChange={(e) => setAdd(e.target.value)} aria-label="Add language" data-testid="add-language"><option value="">Add a language…</option>{LANGUAGES.filter((l) => l.code !== def && !i18n.languages.includes(l.code)).map((l) => <option key={l.code} value={l.code}>{l.name}</option>)}</Select>
            <Button variant="secondary" disabled={!add} onClick={addLang} icon={<Plus className="h-4 w-4" />} data-testid="add-language-btn">Add</Button>
          </div>
        </div>
        <div className="flex items-center justify-between rounded-2xl border border-line bg-white p-4 dark:border-line-dark dark:bg-denim-900"><div><Label>Language switcher</Label><p className="text-xs text-ink-faint">Shown in your navigation bar.</p></div><Toggle checked={i18n.showSwitcher} onChange={(v) => saveBiz({ i18n: { ...i18n, showSwitcher: v } })} label="Language switcher" /></div>
        <p className="px-1 text-xs text-ink-faint">Each language is indexed separately with hreflang tags and its own sitemap entries. Untranslated text falls back to {langName(def)}.</p>
      </aside>
      <div>{lang ? <Translator lang={lang} key={lang} /> : <div className="rounded-2xl border border-dashed border-line-strong p-10 text-center text-sm text-ink-muted dark:border-line-dark-strong"><LanguagesIcon className="mx-auto mb-2 h-5 w-5 text-ink-faint" />Add a language to start translating.</div>}</div>
    </div>
  );
}

function Translator({ lang }: { lang: string }) {
  const { site, saveBiz } = useHub();
  const nav = useNav();
  const i18n = biz(site).i18n;
  const entries = useMemo(() => textEntries(site), [site]);
  const [t, setT] = useState<Record<string, string>>(i18n.translations[lang] ?? {});
  const [q, setQ] = useState('');
  const [only, setOnly] = useState<'all' | 'todo'>('todo');
  const [busy, setBusy] = useState(false);
  const dirty = JSON.stringify(t) !== JSON.stringify(i18n.translations[lang] ?? {});
  const shown = entries.filter((e) => (only === 'all' || !t[e.key]?.trim()) && (!q || (e.source + ' ' + (t[e.key] ?? '')).toLowerCase().includes(q.toLowerCase())));
  const groups = Array.from(new Set(shown.map((e) => e.group)));
  const done = entries.filter((e) => t[e.key]?.trim()).length;
  const save = () => saveBiz({ i18n: { ...i18n, translations: { ...i18n.translations, [lang]: Object.fromEntries(Object.entries(t).filter(([, v]) => v.trim())) } } }, `${langName(lang)} saved — publish to update your live site`);
  const autoTranslate = async () => {
    const todo = entries.filter((e) => !t[e.key]?.trim()).slice(0, 120);
    if (!todo.length) { toast('Everything is already translated.'); return; }
    setBusy(true);
    try {
      const r = await repo.aiTranslate({ siteName: site.name, from: defaultLang(site), to: lang, items: todo.map((e) => ({ key: e.key, text: e.source })) });
      setT((cur) => ({ ...cur, ...r.result }));
      toast.success(`Translated ${Object.keys(r.result).length} items · ${r.creditsUsed} AI credits. Review, then save.`);
    } catch (e: any) { toast.error(e.message); } finally { setBusy(false); }
  };
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <h3 className="t-heading">{langName(lang)}</h3>
        <Badge>{done}/{entries.length} translated</Badge>
        {site.status === 'published' ? <button className="text-[13px] font-medium text-ink underline decoration-line-strong underline-offset-[3px] dark:text-white" onClick={() => openLiveSite(nav, siteHost(site), site.slug, langPath(lang, '/'))}>{siteHost(site)}{langPath(lang, '/')}</button> : <span className="text-[13px] text-ink-faint">{siteHost(site)}{langPath(lang, '/')}</span>}
        <div className="ml-auto flex gap-2">
          <Button variant="secondary" loading={busy} icon={<Sparkles className="h-4 w-4" />} onClick={autoTranslate} data-testid="ai-translate">Translate missing with AI</Button>
          <Button disabled={!dirty} onClick={save} data-testid="save-translations">Save</Button>
        </div>
      </div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative w-full max-w-xs"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" /><Input className="pl-9" placeholder="Search text" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <Select className="w-44" value={only} onChange={(e) => setOnly(e.target.value as any)}><option value="todo">Needs translation</option><option value="all">All text</option></Select>
      </div>
      {shown.length === 0 && <p className="rounded-xl border border-line bg-white p-8 text-center text-sm dark:border-line-dark dark:bg-denim-900">{only === 'todo' ? 'All done — every piece of text is translated. 🎉' : 'No matching text.'}</p>}
      <div className="space-y-6">
        {groups.map((g) => (
          <section key={g}>
            <h4 className="t-label mb-2">{g}</h4>
            <div className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-white dark:divide-line-dark dark:border-line-dark dark:bg-denim-900">
              {shown.filter((e) => e.group === g).map((e) => (
                <div key={e.key} className="grid gap-3 p-3.5 md:grid-cols-2" data-tkey={e.key}>
                  <div><div className="mb-1 text-[11px] uppercase tracking-wide text-ink-faint">{e.label}</div><p className="whitespace-pre-line text-[13.5px] text-ink-soft dark:text-denim-100">{e.source.length > 600 ? e.source.slice(0, 600) + '…' : e.source}</p></div>
                  {e.long ? <Textarea rows={Math.min(8, Math.ceil(e.source.length / 70) + 1)} aria-label={`${langName(lang)} translation`} value={t[e.key] ?? ''} placeholder={`In ${langName(lang)}…`} onChange={(x) => setT({ ...t, [e.key]: x.target.value })} />
                    : <Input aria-label={`${langName(lang)} translation`} value={t[e.key] ?? ''} placeholder={`In ${langName(lang)}…`} onChange={(x) => setT({ ...t, [e.key]: x.target.value })} />}
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
