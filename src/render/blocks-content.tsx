'use client';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
void (0 as unknown as CSSProperties);
import { FlowWave } from '@/three/FlowWave';
import { A, Btn, Head, Img, T, useB, useR, videoEmbed, PImg } from './core';
import { biz } from '@/core/biz/defaults';
import { defaultLang, langNative, langPath } from '@/core/i18n';

// ---------- blocks ----------

function Navbar() {
  const { props } = useB();
  const { currentPath } = useR();
  const [open, setOpen] = useState(false);
  return (
    <div className={`ewd-nav ewd-nav-${props.variant ?? 'standard'} ${props.sticky ? 'sticky' : ''}`}>
      <div className="ewd-wrap">
        <A href="/" className="ewd-brand">{props.logo ? <Img k="logo" alt={props.brand} /> : null}<T k="brand" /></A>
        <nav className="ewd-links">
          {(props.links ?? []).map((l: any, i: number) => (
            <A key={l.id ?? i} href={l.href} className={l.href === currentPath ? 'active' : ''}><T k={`links.${i}.label`} /></A>
          ))}
        </nav>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <LangSwitch />
          {props.ctaLabel && <A href={props.ctaHref} className="ewd-btn ewd-btn-primary ewd-nav-cta" style={{ height: 40, fontSize: 14, padding: '0 18px' } as any}><T k="ctaLabel" /></A>}
          <button className="ewd-burger" aria-label="Menu" onClick={() => setOpen(!open)}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d={open ? 'M6 6l12 12M18 6L6 18' : 'M4 7h16M4 12h16M4 17h16'} /></svg>
          </button>
        </div>
      </div>
      <div className={`ewd-mobile-menu ${open ? 'open' : ''}`}>
        {(props.links ?? []).map((l: any, i: number) => <A key={l.id ?? i} href={l.href} onClick={() => setOpen(false)}>{l.label}</A>)}
        {props.ctaLabel && <A href={props.ctaHref}>{props.ctaLabel}</A>}
      </div>
    </div>
  );
}

/** Language switcher — shown when the site has more than one language. */
export function LangSwitch() {
  const { site, lang, currentPath, onNavigate, editable, thumbnail } = useR();
  const i = biz(site).i18n;
  if (!i.languages.length || !i.showSwitcher || thumbnail) return null;
  const def = defaultLang(site);
  const all = [def, ...i.languages.filter((l) => l !== def)];
  return (
    <label className="ewd-lang" title="Language">
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" /></svg>
      <select aria-label="Language" value={lang ?? def} disabled={editable} onChange={(e) => { const l = e.target.value; const to = langPath(l === def ? null : l, currentPath); if (onNavigate) onNavigate(to); else window.location.href = to; }}>
        {all.map((l) => <option key={l} value={l}>{langNative(l)}</option>)}
      </select>
    </label>
  );
}

function Hero() {
  const b = useB();
  const { props } = b;
  const { editable, site } = useR();
  const layout = props.layout ?? 'split';
  const content = (
    <div className="ewd-hero-copy">
      <T k="eyebrow" as="div" className="ewd-eyebrow" placeholder="Eyebrow" />
      <T k="title" as="h1" className="ewd-h1" multiline placeholder="Your headline" />
      <T k="subtitle" as="p" className="ewd-lead" multiline placeholder="Supporting text" />
      <div className="ewd-btns" style={{ marginTop: 28 }}>
        <Btn k="primaryLabel" label={props.primaryLabel} href={props.primaryHref} />
        <Btn k="secondaryLabel" label={props.secondaryLabel} href={props.secondaryHref} variant="secondary" />
      </div>
    </div>
  );
  const shape = `ewd-shape-${props.imageShape ?? 'rect'}`;
  const centerWrap = (node: React.ReactNode) => <div className={b.style.align === 'center' ? 'ewd-center' : undefined} style={{ maxWidth: 820, marginInline: b.style.align === 'center' ? 'auto' : undefined }}>{node}</div>;
  if (layout === 'cover' || layout === 'video' || layout === 'wave') {
    const embed = layout === 'video' && props.videoUrl ? videoEmbed(props.videoUrl, true) : null;
    const direct = layout === 'video' && props.videoUrl && !embed;
    return (
      <div className={`ewd-hero-cover ewd-hero-${layout}`} style={{ position: 'relative', minHeight: b.style.fullHeight ? 'min(94vh,860px)' : undefined }}>
        {layout === 'wave' ? (
          <div className="ewd-bgimg" style={{ background: `radial-gradient(120% 90% at 70% 100%, color-mix(in srgb, var(--c-accent) 30%, transparent), transparent 60%), color-mix(in srgb, var(--c-primary) 55%, #04070c)` }}>
            {!editable && <FlowWave interactive colors={{ a: site.theme.primary, b: site.theme.accent, c: site.theme.surface }} />}
          </div>
        ) : direct ? (
          <video className="ewd-bgimg" src={props.videoUrl} autoPlay muted loop playsInline poster={props.image} />
        ) : embed && !editable ? (
          <div className="ewd-bgimg ewd-bgembed"><iframe src={embed} title="Background video" allow="autoplay; encrypted-media" tabIndex={-1} /></div>
        ) : <Img k="image" className="ewd-bgimg" />}
        <div className="ewd-wrap" style={{ paddingBlock: 56 }}>{centerWrap(content)}</div>
        {layout !== 'wave' && b.props.scrollCue !== false && <div className="ewd-scroll-cue" aria-hidden><span /></div>}
      </div>
    );
  }
  if (layout === 'collage') {
    return (
      <div className="ewd-wrap ewd-split ewd-hero-collage">
        {content}
        <div className="ewd-collage">
          <div className="c1"><Img k="image" className="ewd-img" /></div>
          <div className="c2"><Img k="image2" className="ewd-img" /></div>
          <div className="c3"><Img k="image3" className="ewd-img" /></div>
        </div>
      </div>
    );
  }
  if (layout === 'framed') {
    return (
      <div className="ewd-wrap">
        <div className="ewd-hero-framed" style={{ minHeight: b.style.fullHeight ? 'min(86vh,820px)' : undefined }}>
          <Img k="image" className="ewd-bgimg" />
          <div className="ewd-framed-copy">{content}</div>
        </div>
      </div>
    );
  }
  if (layout === 'editorial') {
    return (
      <div className="ewd-wrap ewd-hero-editorial">
        <div className="ewd-ed-top"><T k="eyebrow" as="div" className="ewd-eyebrow" /><span className="ewd-ed-rule" /></div>
        <T k="title" as="h1" className="ewd-h1 ewd-display" multiline />
        <div className="ewd-ed-grid">
          <div><T k="subtitle" as="p" className="ewd-lead" multiline /><div className="ewd-btns"><Btn k="primaryLabel" label={props.primaryLabel} href={props.primaryHref} /><Btn k="secondaryLabel" label={props.secondaryLabel} href={props.secondaryHref} variant="secondary" /></div></div>
          <div className="ewd-ed-img"><Img k="image" className="ewd-img" /></div>
        </div>
      </div>
    );
  }
  if (layout === 'minimal') {
    return <div className="ewd-wrap ewd-hero-minimal">{centerWrap(<><T k="eyebrow" as="div" className="ewd-eyebrow" /><T k="title" as="h1" className="ewd-h1 ewd-display" multiline /><T k="subtitle" as="p" className="ewd-lead" multiline /><div className="ewd-btns"><Btn k="primaryLabel" label={props.primaryLabel} href={props.primaryHref} /><Btn k="secondaryLabel" label={props.secondaryLabel} href={props.secondaryHref} variant="secondary" /></div></>)}</div>;
  }
  if (layout === 'centered') {
    return (
      <div className="ewd-wrap ewd-hero-centered">
        <div style={{ maxWidth: 820, marginInline: 'auto' }}>{content}</div>
        {props.image && <div className="ewd-hero-img ewd-tilt"><Img k="image" className="ewd-img" /></div>}
      </div>
    );
  }
  return (
    <div className="ewd-wrap ewd-split">
      {content}
      <div className="ewd-hero-img ewd-tilt"><Img k="image" className="ewd-img" /></div>
    </div>
  );
}

function Logos() {
  const { props } = useB();
  return (
    <div className="ewd-wrap">
      <T k="title" as="p" className="ewd-muted" placeholder="Trusted by" />
      <div className="ewd-logos">{(props.items ?? []).map((x: any, i: number) => <T key={x.id ?? i} k={`items.${i}.name`} />)}</div>
    </div>
  );
}

function Features() {
  const { props } = useB();
  const v = props.variant ?? 'cards';
  const items = props.items ?? [];
  if (v === 'list' || v === 'numbered') {
    return (
      <div className="ewd-wrap ewd-split" style={{ alignItems: 'start' }}>
        <Head eyebrow title subtitle />
        <ol className={`ewd-flist ${v}`}>
          {items.map((x: any, i: number) => (
            <li key={x.id ?? i}>
              <span className="ewd-fnum">{v === 'numbered' ? String(i + 1).padStart(2, '0') : <T k={`items.${i}.icon`} />}</span>
              <div><T k={`items.${i}.title`} as="h3" className="ewd-h3" /><T k={`items.${i}.text`} as="p" className="ewd-muted" multiline /></div>
            </li>
          ))}
        </ol>
      </div>
    );
  }
  return (
    <div className="ewd-wrap">
      <Head eyebrow title subtitle />
      <div className={`ewd-grid ${v === 'minimal' ? 'ewd-fminimal' : ''}`}>
        {items.map((x: any, i: number) => (
          <div key={x.id ?? i} className={v === 'minimal' ? 'ewd-fmin' : 'ewd-card ewd-hover'}>
            {x.icon && <div className="ewd-icon"><T k={`items.${i}.icon`} /></div>}
            <T k={`items.${i}.title`} as="h3" className="ewd-h3" />
            <T k={`items.${i}.text`} as="p" multiline />
          </div>
        ))}
      </div>
    </div>
  );
}

function About() {
  const b = useB();
  const v = b.props.variant ?? 'split';
  const copy = (
    <div>
      <T k="eyebrow" as="div" className="ewd-eyebrow" placeholder="Eyebrow" />
      <T k="title" as="h2" className="ewd-h2" />
      <T k="text" as="p" className="ewd-lead" multiline />
      {b.props.ctaLabel && <div className="ewd-btns"><Btn k="ctaLabel" label={b.props.ctaLabel} href={b.props.ctaHref} /></div>}
    </div>
  );
  if (v === 'banner') {
    return (
      <div className="ewd-wrap ewd-about-banner">
        <div className="ewd-about-wide"><Img k="image" className="ewd-img" /></div>
        <div className="ewd-about-cols">
          <div><T k="eyebrow" as="div" className="ewd-eyebrow" /><T k="title" as="h2" className="ewd-h2" /></div>
          <div><T k="text" as="p" className="ewd-lead" multiline />{b.props.ctaLabel && <div className="ewd-btns"><Btn k="ctaLabel" label={b.props.ctaLabel} href={b.props.ctaHref} /></div>}</div>
        </div>
      </div>
    );
  }
  if (v === 'overlap') {
    return (
      <div className={`ewd-wrap ewd-about-overlap ${b.props.imageSide === 'right' ? 'rev' : ''}`}>
        <div className="ewd-ov-img"><Img k="image" className="ewd-img" /></div>
        <div className="ewd-ov-card">{copy}</div>
      </div>
    );
  }
  return (
    <div className={`ewd-wrap ewd-split ${b.props.imageSide === 'right' ? 'rev' : ''}`}>
      <div className={`ewd-ratio ewd-shape-${b.props.imageShape ?? 'rect'}`}><Img k="image" className="ewd-img" /></div>
      {copy}
    </div>
  );
}

function Stats() {
  const { props } = useB();
  return (
    <div className="ewd-wrap">
      {props.title && <div className="ewd-head"><T k="title" as="h2" className="ewd-h2" /></div>}
      <div className={`ewd-grid ewd-stats-${props.variant ?? 'plain'}`} style={{ '--cols-d': Math.min(4, (props.items ?? []).length || 1), '--cols-m': 2 } as CSSProperties}>
        {(props.items ?? []).map((x: any, i: number) => (
          <div key={x.id ?? i} className="ewd-stat"><T k={`items.${i}.value`} as="div" className="ewd-stat-v" /><T k={`items.${i}.label`} as="div" className="ewd-stat-l" /></div>
        ))}
      </div>
    </div>
  );
}

function Gallery() {
  const { props } = useB();
  const { editable } = useR();
  const v = props.variant ?? 'grid';
  const imgs = props.images ?? [];
  const [lightbox, setLightbox] = useState<number | null>(null);
  const track = useRef<HTMLDivElement>(null);
  const open = (i: number) => !editable && setLightbox(i);
  return (
    <div className={`ewd-wrap ewd-gallery ewd-gallery-${v}`}>
      <Head title />
      {v === 'carousel' ? (
        <div className="ewd-carousel">
          <div className="ewd-track" ref={track}>
            {imgs.map((x: any, i: number) => <figure key={x.id ?? i} onClick={() => open(i)}><div className="ewd-ratio"><Img k={`images.${i}.src`} className="ewd-img" alt={x.alt || x.caption || ""} /></div>{x.caption && <T k={`images.${i}.caption`} as="figcaption" />}</figure>)}
          </div>
          <div className="ewd-car-nav"><button aria-label="Previous" onClick={() => track.current?.scrollBy({ left: -track.current.clientWidth * 0.8, behavior: 'smooth' })}>←</button><button aria-label="Next" onClick={() => track.current?.scrollBy({ left: track.current.clientWidth * 0.8, behavior: 'smooth' })}>→</button></div>
        </div>
      ) : (
        <div className={v === 'masonry' ? 'ewd-masonry' : 'ewd-grid'}>
          {imgs.map((x: any, i: number) => (
            <figure key={x.id ?? i} onClick={() => open(i)}>
              <div className={v === 'masonry' ? 'ewd-mitem' : 'ewd-ratio'} style={v === 'masonry' ? { aspectRatio: ['3/4', '1/1', '4/3', '4/5'][i % 4] } : undefined}><Img k={`images.${i}.src`} className="ewd-img" alt={x.alt || x.caption || ""} /></div>
              {x.caption && <T k={`images.${i}.caption`} as="figcaption" />}
            </figure>
          ))}
        </div>
      )}
      {lightbox !== null && imgs[lightbox] && (
        <div className="ewd-lightbox" onClick={() => setLightbox(null)} role="dialog" aria-label="Image viewer">
          <button className="ewd-lb-close" aria-label="Close">×</button>
          <button className="ewd-lb-prev" aria-label="Previous" onClick={(e) => { e.stopPropagation(); setLightbox((lightbox - 1 + imgs.length) % imgs.length); }}>‹</button>
          <img src={imgs[lightbox].src} alt={imgs[lightbox].caption ?? ''} onClick={(e) => e.stopPropagation()} />
          <button className="ewd-lb-next" aria-label="Next" onClick={(e) => { e.stopPropagation(); setLightbox((lightbox + 1) % imgs.length); }}>›</button>
        </div>
      )}
    </div>
  );
}

function Testimonials() {
  const { props } = useB();
  const v = props.variant ?? 'cards';
  const items = props.items ?? [];
  const [i, setI] = useState(0);
  const { editable } = useR();
  useEffect(() => {
    if (v !== 'spotlight' || editable || items.length < 2) return;
    const t = setInterval(() => setI((x) => (x + 1) % items.length), 6000);
    return () => clearInterval(t);
  }, [v, editable, items.length]);
  if (v === 'spotlight' && items.length) {
    const x = items[Math.min(i, items.length - 1)];
    const idx = Math.min(i, items.length - 1);
    return (
      <div className="ewd-wrap ewd-spot">
        <div className="ewd-spot-mark">“</div>
        <T key={idx} k={`items.${idx}.quote`} as="blockquote" className="ewd-spot-q" multiline />
        <div className="ewd-person" style={{ justifyContent: 'center' }}><Img k={`items.${idx}.avatar`} alt={x.name} /><div style={{ textAlign: 'left' }}><T k={`items.${idx}.name`} as="b" /><T k={`items.${idx}.role`} /></div></div>
        {items.length > 1 && <div className="ewd-dots">{items.map((_: any, j: number) => <button key={j} aria-label={`Testimonial ${j + 1}`} className={j === idx ? 'on' : ''} onClick={() => setI(j)} />)}</div>}
      </div>
    );
  }
  if (v === 'marquee') {
    const row = [...items, ...items];
    return (
      <div className="ewd-tmarquee">
        <div className="ewd-wrap"><Head title /></div>
        <div className="ewd-mq"><div className="ewd-mq-track" style={{ animationDuration: `${Math.max(20, items.length * 9)}s` }}>
          {row.map((x: any, j: number) => <div key={j} className="ewd-card ewd-mq-card"><p className="ewd-quote">{x.quote}</p><div className="ewd-person"><img src={x.avatar} alt="" /><div><b>{x.name}</b><span>{x.role}</span></div></div></div>)}
        </div></div>
      </div>
    );
  }
  return (
    <div className="ewd-wrap">
      <Head title />
      <div className="ewd-grid">
        {items.map((x: any, j: number) => (
          <div key={x.id ?? j} className="ewd-card ewd-hover">
            <div style={{ color: 'var(--c-accent)', fontSize: 18, letterSpacing: 2, marginBottom: 12 }}>★★★★★</div>
            <T k={`items.${j}.quote`} as="p" className="ewd-quote" multiline />
            <div className="ewd-person"><Img k={`items.${j}.avatar`} alt={x.name} /><div><T k={`items.${j}.name`} as="b" /><T k={`items.${j}.role`} /></div></div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Pricing() {
  const { props } = useB();
  return (
    <div className="ewd-wrap">
      <Head title subtitle />
      <div className="ewd-grid" style={{ '--cols-d': Math.min(4, (props.plans ?? []).length || 1) } as CSSProperties}>
        {(props.plans ?? []).map((x: any, i: number) => (
          <div key={x.id ?? i} className={`ewd-card ewd-plan ${x.featured ? 'featured' : ''}`}>
            {x.featured && <span className="tag">Popular</span>}
            <T k={`plans.${i}.name`} as="h3" className="ewd-h3" />
            <div className="ewd-price"><T k={`plans.${i}.price`} /> <small><T k={`plans.${i}.period`} /></small></div>
            <ul>{String(x.features ?? '').split('\n').filter(Boolean).map((f: string, j: number) => <li key={j}>{f}</li>)}</ul>
            <A href={x.ctaHref} className={`ewd-btn ${x.featured ? 'ewd-btn-primary' : 'ewd-btn-secondary'}`}><T k={`plans.${i}.ctaLabel`} /></A>
          </div>
        ))}
      </div>
    </div>
  );
}

function Team() {
  const { props } = useB();
  return (
    <div className="ewd-wrap">
      <Head title />
      <div className="ewd-grid">
        {(props.items ?? []).map((x: any, i: number) => (
          <div key={x.id ?? i} className="ewd-member"><Img k={`items.${i}.photo`} alt={x.name} /><T k={`items.${i}.name`} as="b" /><T k={`items.${i}.role`} /></div>
        ))}
      </div>
    </div>
  );
}

function Faq() {
  const { props } = useB();
  const { editable } = useR();
  return (
    <div className="ewd-wrap">
      <div className="ewd-faq">
        <Head title />
        {(props.items ?? []).map((x: any, i: number) => (
          <details key={x.id ?? i} open={editable || undefined}>
            <summary><T k={`items.${i}.q`} /></summary>
            <T k={`items.${i}.a`} as="p" multiline />
          </details>
        ))}
      </div>
    </div>
  );
}

function Cta() {
  const { props } = useB();
  const v = props.variant ?? 'center';
  if (v === 'split') {
    return (
      <div className="ewd-wrap ewd-cta-split">
        <div><T k="title" as="h2" className="ewd-h2" /><T k="text" as="p" className="ewd-lead" multiline /></div>
        <div className="ewd-btns" style={{ marginTop: 0 }}><Btn k="buttonLabel" label={props.buttonLabel} href={props.buttonHref} /></div>
      </div>
    );
  }
  if (v === 'image') {
    return (
      <div className="ewd-wrap">
        <div className="ewd-cta-image">
          <Img k="image" className="ewd-bgimg" />
          <div className="ewd-cta ewd-cta-in"><T k="title" as="h2" className="ewd-h2" /><T k="text" as="p" className="ewd-lead" multiline /><div className="ewd-btns"><Btn k="buttonLabel" label={props.buttonLabel} href={props.buttonHref} /></div></div>
        </div>
      </div>
    );
  }
  return (
    <div className="ewd-wrap">
      <div className={`ewd-cta ${v === 'boxed' ? 'ewd-cta-boxed' : ''}`}>
        <T k="title" as="h2" className="ewd-h2" />
        <T k="text" as="p" className="ewd-lead" multiline />
        <div className="ewd-btns"><Btn k="buttonLabel" label={props.buttonLabel} href={props.buttonHref} /></div>
      </div>
    </div>
  );
}

function Contact() {
  const { props } = useB();
  const { editable, onSubmitForm } = useR();
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [err, setErr] = useState('');
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (editable) return;
    const fd = new FormData(e.currentTarget);
    const data: Record<string, string> = {};
    (props.fields ?? []).forEach((f: any) => (data[f.label] = String(fd.get(f.id ?? f.label) ?? '')));
    if (String(fd.get('_hp') ?? '')) return; // honeypot
    setState('sending');
    try { await onSubmitForm?.(props.formName || 'Contact', data); setState('sent'); } catch (x: any) { setErr(x?.message ?? 'Could not send. Please try again.'); setState('error'); }
  };
  return (
    <div className="ewd-wrap ewd-split" style={{ alignItems: 'start' }}>
      <div>
        <T k="title" as="h2" className="ewd-h2" />
        <T k="text" as="p" className="ewd-lead" multiline />
        <div className="ewd-info">
          {(props.email || editable) && <div><i>✉</i><div><b style={{ display: 'block', fontSize: 14 }}>Email</b><T k="email" /></div></div>}
          {(props.phone || editable) && <div><i>☏</i><div><b style={{ display: 'block', fontSize: 14 }}>Phone</b><T k="phone" /></div></div>}
          {(props.address || editable) && <div><i>⌖</i><div><b style={{ display: 'block', fontSize: 14 }}>Address</b><T k="address" multiline /></div></div>}
        </div>
      </div>
      <div className="ewd-card" style={{ background: 'var(--c-bg)' }}>
        {state === 'sent' ? (
          <div className="ewd-success">{props.successMessage}</div>
        ) : (
          <form className="ewd-form" onSubmit={submit}>
            <input type="text" name="_hp" tabIndex={-1} autoComplete="off" style={{ position: 'absolute', left: -9999 }} aria-hidden />
            {(props.fields ?? []).map((f: any, i: number) => (
              <label key={f.id ?? i}>
                <span>{f.label}{f.required ? ' *' : ''}</span>
                {f.kind === 'textarea' ? <textarea name={f.id ?? f.label} required={f.required} readOnly={editable} /> : <input name={f.id ?? f.label} type={f.kind || 'text'} required={f.required} readOnly={editable} />}
              </label>
            ))}
            {state === 'error' && <div style={{ color: '#dc2626', fontSize: 14 }}>{err}</div>}
            <button className="ewd-btn ewd-btn-primary" disabled={state === 'sending'} type="submit">{state === 'sending' ? 'Sending…' : <T k="submitLabel" />}</button>
          </form>
        )}
      </div>
    </div>
  );
}

function Blog() {
  const { props } = useB();
  const { site, onNavigate, editable } = useR();
  const posts = site.collections.posts.filter((p) => p.status === 'published' && (!p.publishAt || new Date(p.publishAt) <= new Date()) && (!props.category || p.category === props.category)).slice(0, Number(props.limit) || 3);
  return (
    <div className="ewd-wrap">
      <Head title />
      {posts.length === 0 && <p className="ewd-muted">No posts yet{editable ? ' — add posts from the Blog tab.' : '.'}</p>}
      <div className="ewd-grid">
        {posts.map((p) => (
          <article key={p.id} className="ewd-post" onClick={() => !editable && onNavigate?.(`/blog/${p.slug}`)}>
            <div className="ewd-ratio"><PImg src={p.cover} alt="" className="ewd-img" /></div>
            <div className="ewd-meta">{p.category ? <span className="ewd-chip">{p.category}</span> : null}{new Date(p.date).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })}{p.membersOnly ? ' · Members' : ''}</div>
            <h3>{p.title}</h3>
            <p className="ewd-muted" style={{ fontSize: 15 }}>{p.excerpt}</p>
          </article>
        ))}
      </div>
    </div>
  );
}

function Video() {
  const { props } = useB();
  const { editable } = useR();
  const [playing, setPlaying] = useState(false);
  const embed = props.url ? videoEmbed(props.url) : null;
  const direct = props.url && !embed && /^(https?:|data:|blob:)/.test(props.url);
  return (
    <div className="ewd-wrap">
      {(props.title || editable) && <div className="ewd-head"><T k="title" as="h2" className="ewd-h2" placeholder="Video title (optional)" /></div>}
      <div className="ewd-video">
        {playing && embed ? <iframe src={embed} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen title={props.title || 'Video'} /> :
          playing && direct ? <video src={props.url} controls autoPlay poster={props.poster} /> : (
            <>
              <Img k="poster" />
              <button className="ewd-play" aria-label="Play video" onClick={() => !editable && props.url && setPlaying(true)}>▶</button>
              {!props.url && editable && <div style={{ position: 'absolute', bottom: 12, left: 12, color: '#fff', fontSize: 13, background: 'rgba(0,0,0,.5)', padding: '4px 10px', borderRadius: 6 }}>Add a video URL in the inspector</div>}
            </>
          )}
      </div>
    </div>
  );
}

function TextBlock() {
  return (
    <div className="ewd-wrap">
      <div className="ewd-text">
        <T k="title" as="h2" className="ewd-h2" placeholder="Heading" />
        <T k="body" as="div" className="body" multiline placeholder="Write something…" />
      </div>
    </div>
  );
}

function ImageBlock() {
  const { props } = useB();
  return (
    <figure className={`ewd-wrap ewd-image ${props.width}`} style={{ margin: '0 auto' }}>
      <Img k="src" alt={props.alt} className="ewd-img" style={props.width === 'full' ? { borderRadius: 0 } : undefined} />
      {props.caption && <T k="caption" as="figcaption" />}
    </figure>
  );
}

function Custom() {
  const { props } = useB();
  const { site } = useR();
  const doc = `<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0;font-family:${site.theme.bodyFont},system-ui,sans-serif;color:${site.theme.text}}</style></head><body>${props.html ?? ''}</body></html>`;
  return <div className="ewd-wrap"><iframe title="Custom code" sandbox="allow-scripts allow-popups allow-forms" srcDoc={doc} style={{ width: '100%', height: Number(props.height) || 160, border: 0, display: 'block' }} /></div>;
}

function Footer() {
  const { props } = useB();
  const { showBranding } = useR();
  const v = props.variant ?? 'columns';
  if (v === 'compact') {
    return (
      <div className="ewd-wrap ewd-foot-compact">
        <T k="brand" as="div" className="ewd-brand" />
        <nav>{(props.links ?? []).map((l: any, i: number) => <A key={l.id ?? i} href={l.href}><T k={`links.${i}.label`} /></A>)}{(props.socials ?? []).map((l: any, i: number) => <A key={'s' + (l.id ?? i)} href={l.href}><T k={`socials.${i}.label`} /></A>)}</nav>
        <div className="ewd-muted" style={{ fontSize: 13 }}><T k="copyright" />{showBranding && <> · <a className="ewd-badge" href="https://ewdmarketing.co.za" target="_blank" rel="noopener">Made with <b>EWD</b></a></>}</div>
      </div>
    );
  }
  return (
    <div className={`ewd-wrap ${v === 'wordmark' ? 'ewd-foot-wm' : ''}`}>
      <div className="ewd-foot">
        <div>
          <T k="brand" as="div" className="ewd-brand" />
          <T k="tagline" as="p" className="ewd-muted" multiline />
        </div>
        <div><h4>Explore</h4><ul>{(props.links ?? []).map((l: any, i: number) => <li key={l.id ?? i}><A href={l.href}><T k={`links.${i}.label`} /></A></li>)}</ul></div>
        <div><h4>Follow</h4><ul>{(props.socials ?? []).map((l: any, i: number) => <li key={l.id ?? i}><A href={l.href}><T k={`socials.${i}.label`} /></A></li>)}</ul></div>
      </div>
      {v === 'wordmark' && <div className="ewd-wordmark" aria-hidden>{props.brand}</div>}
      <div className="ewd-foot-bottom">
        <T k="copyright" />
        {showBranding && <a className="ewd-badge" href="https://ewdmarketing.co.za" target="_blank" rel="noopener">Made with <b>EWD Website Creation</b></a>}
      </div>
    </div>
  );
}

function Bento() {
  const { props } = useB();
  return (
    <div className="ewd-wrap">
      <Head eyebrow title subtitle />
      <div className="ewd-bento">
        {(props.items ?? []).map((x: any, i: number) => (
          <div key={x.id ?? i} className={`ewd-bento-cell ewd-hover size-${x.size ?? 'small'}`}>
            {x.image && <div className="ewd-bento-img"><Img k={`items.${i}.image`} className="ewd-img" /></div>}
            <div className="ewd-bento-body"><T k={`items.${i}.title`} as="h3" className="ewd-h3" /><T k={`items.${i}.text`} as="p" className="ewd-muted" multiline /></div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Marquee() {
  const { props } = useB();
  const items: any[] = props.items ?? [];
  const row = [...items, ...items, ...items];
  return (
    <div className="ewd-mq ewd-mq-band" aria-label={items.map((x) => x.text).join(', ')}>
      <div className="ewd-mq-track" style={{ animationDuration: `${Number(props.speed) || 30}s` }}>
        {row.map((x, i) => <span key={i} className="ewd-mq-item">{x.text}<i aria-hidden>{props.separator || '✦'}</i></span>)}
      </div>
    </div>
  );
}

function Countdown() {
  const { props } = useB();
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const target = new Date(props.target || Date.now()).getTime();
  const left = Math.max(0, target - now);
  const parts = [['Days', Math.floor(left / 864e5)], ['Hours', Math.floor(left / 36e5) % 24], ['Minutes', Math.floor(left / 6e4) % 60], ['Seconds', Math.floor(left / 1e3) % 60]] as const;
  return (
    <div className="ewd-wrap ewd-cta">
      <T k="title" as="h2" className="ewd-h2" />
      <T k="text" as="p" className="ewd-lead" multiline />
      <div className="ewd-count" role="timer">{parts.map(([l, n]) => <div key={l}><b>{String(n).padStart(2, '0')}</b><span>{l}</span></div>)}</div>
      {left === 0 && props.doneText && <p className="ewd-lead">{props.doneText}</p>}
      <div className="ewd-btns"><Btn k="ctaLabel" label={props.ctaLabel} href={props.ctaHref} /></div>
    </div>
  );
}

export const CONTENT_RENDERERS = {
  navbar: Navbar, hero: Hero, logos: Logos, features: Features, about: About, stats: Stats, gallery: Gallery, testimonials: Testimonials,
  pricing: Pricing, team: Team, faq: Faq, cta: Cta, contact: Contact, blog: Blog, video: Video, text: TextBlock,
  image: ImageBlock, custom: Custom, footer: Footer, bento: Bento, marquee: Marquee, countdown: Countdown,
};
