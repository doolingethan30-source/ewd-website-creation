/**
 * Stylesheet for generated websites. Uses container queries (not media queries)
 * so the same markup is responsive inside the editor's device frames and on the live site.
 * Per-breakpoint overrides are passed as CSS custom properties on each section.
 */
export const SITE_CSS = `
.ewd-site{container-type:inline-size;container-name:site;background:var(--c-bg);color:var(--c-text);font-family:var(--font-b),system-ui,sans-serif;font-size:calc(16px * var(--b-scale,1));line-height:1.6;-webkit-font-smoothing:antialiased;min-height:100%}
.ewd-site *{box-sizing:border-box}
.ewd-site img{max-width:100%;display:block}
.ewd-site a{color:inherit;text-decoration:none}
.ewd-site h1,.ewd-site h2,.ewd-site h3,.ewd-site h4{font-family:var(--font-h),Georgia,serif;line-height:1.1;margin:0;letter-spacing:-.02em;font-weight:600;text-wrap:balance;overflow-wrap:break-word}
.ewd-site p{margin:0;text-wrap:pretty}
.ewd-wrap{width:100%;max-width:var(--wrap,1160px);margin:0 auto;padding:0 28px}
.ewd-sec{position:relative;padding-block:var(--pad-d);text-align:var(--align-d);display:var(--disp-d,block)}
.ewd-sec[data-bg=muted]{background:var(--c-surface)}
.ewd-sec[data-bg=primary]{background:var(--c-primary);color:#fff;--c-muted-text:rgba(255,255,255,.78);--c-line:rgba(255,255,255,.18);--c-card:rgba(255,255,255,.07)}
.ewd-sec[data-bg=dark]{background:color-mix(in srgb,var(--c-primary) 35%,#05090f);color:#F5F2EC;--c-muted-text:rgba(245,242,236,.72);--c-line:rgba(255,255,255,.12);--c-card:rgba(255,255,255,.05)}
.ewd-sec[data-bg=accent]{background:var(--c-accent);color:#fff;--c-muted-text:rgba(255,255,255,.85);--c-line:rgba(255,255,255,.25);--c-card:rgba(255,255,255,.12)}
.ewd-muted{color:var(--c-muted-text)}
.ewd-eyebrow{display:inline-block;font-size:12px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:var(--c-accent);margin-bottom:14px}
.ewd-sec[data-bg=accent] .ewd-eyebrow,.ewd-sec[data-bg=primary] .ewd-eyebrow{color:rgba(255,255,255,.9)}
.ewd-h1{font-size:calc(clamp(40px,6.2cqi,72px) * var(--h-scale,1))}
.ewd-h2{font-size:calc(clamp(30px,3.6cqi,46px) * var(--h-scale,1))}
.ewd-h3{font-size:20px}
.ewd-lead{font-size:clamp(17px,1.5cqi,20px);color:var(--c-muted-text);max-width:640px}
.ewd-sec[style*="--align-d:center"] .ewd-lead,.ewd-center .ewd-lead{margin-inline:auto}
.ewd-head{margin-bottom:48px}
.ewd-h1+.ewd-lead{margin-top:22px}
.ewd-h2+.ewd-lead{margin-top:16px}
.ewd-eyebrow+.ewd-h1,.ewd-eyebrow+.ewd-h2{margin-top:0}
.ewd-head .ewd-lead{margin-top:14px}
.ewd-btns{display:flex;gap:12px;flex-wrap:wrap;margin-top:32px;justify-content:var(--justify-d,flex-start)}
.ewd-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:48px;padding:0 24px;border-radius:var(--radius-btn);font-weight:600;font-size:15px;transition:transform .15s,box-shadow .15s,background .15s;cursor:pointer;border:0;font-family:inherit}
.ewd-btn:hover{transform:translateY(-1px)}
.ewd-site .ewd-btn-primary{background:var(--c-accent);color:#fff;box-shadow:0 8px 20px -10px var(--c-accent)}
.ewd-site .ewd-btn-secondary{background:transparent;color:inherit;box-shadow:inset 0 0 0 1.5px var(--c-line)}
.ewd-site .ewd-sec[data-bg=accent] .ewd-btn-primary{background:#fff;color:var(--c-accent)}
.ewd-grid{display:grid;gap:24px;grid-template-columns:repeat(var(--cols-d,3),minmax(0,1fr))}
.ewd-card{background:var(--c-card);border:1px solid var(--c-line);border-radius:var(--radius);padding:28px;text-align:left}
.ewd-img{width:100%;height:100%;object-fit:cover;border-radius:var(--radius)}
.ewd-split{display:grid;grid-template-columns:1.05fr 1fr;gap:64px;align-items:center}
.ewd-split.rev>:first-child{order:2}
.ewd-ratio{aspect-ratio:4/3;overflow:hidden;border-radius:var(--radius)}
/* nav */
.ewd-nav{padding-block:18px;border-bottom:1px solid var(--c-line);background:color-mix(in srgb,var(--c-bg) 88%,transparent);backdrop-filter:blur(12px);z-index:20}
.ewd-nav.sticky{position:sticky;top:0}
.ewd-nav .ewd-wrap{display:flex;align-items:center;justify-content:space-between;gap:24px}
.ewd-brand{display:flex;align-items:center;gap:10px;font-family:var(--font-h),serif;font-weight:600;font-size:21px;letter-spacing:-.01em}
.ewd-brand img{height:34px;width:auto}
.ewd-links{display:flex;gap:28px;font-size:15px;align-items:center}
.ewd-links a{opacity:.8;transition:opacity .15s}
.ewd-links a:hover,.ewd-links a.active{opacity:1}
.ewd-links a.active{font-weight:600}
.ewd-burger{display:none;background:none;border:0;color:inherit;cursor:pointer;padding:6px}
.ewd-mobile-menu{display:none}
/* hero */
.ewd-hero-cover{min-height:min(88vh,760px);display:flex;align-items:center;color:#fff;overflow:hidden}
.ewd-hero-cover .ewd-bgimg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.ewd-hero-cover::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(5,9,15,.25),rgba(5,9,15,.7))}
.ewd-hero-cover .ewd-wrap{position:relative;z-index:1}
.ewd-hero-cover .ewd-lead{color:rgba(255,255,255,.85)}
.ewd-site .ewd-hero-cover .ewd-btn-secondary{box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.5)}
.ewd-hero-img{aspect-ratio:5/4;border-radius:calc(var(--radius) * 1.5);overflow:hidden;box-shadow:0 40px 80px -40px rgba(10,20,40,.45)}
.ewd-hero-centered .ewd-hero-img{aspect-ratio:21/9;margin-top:56px}
.ewd-full{min-height:100cqh}
/* logos */
.ewd-logos{display:flex;flex-wrap:wrap;justify-content:center;gap:16px 48px;margin-top:18px;font-family:var(--font-h),serif;font-size:22px;font-weight:600;opacity:.55}
/* stats */
.ewd-stat-v{font-family:var(--font-h),serif;font-size:clamp(34px,4cqi,52px);font-weight:600;line-height:1}
.ewd-stat-l{margin-top:8px;font-size:14px;color:var(--c-muted-text)}
/* features */
.ewd-icon{display:inline-flex;width:46px;height:46px;align-items:center;justify-content:center;border-radius:calc(var(--radius) * .8);background:color-mix(in srgb,var(--c-accent) 14%,transparent);color:var(--c-accent);font-size:22px;margin-bottom:18px}
.ewd-card h3{margin-bottom:8px}
.ewd-card p{color:var(--c-muted-text);font-size:15px}
/* testimonials */
.ewd-quote{font-size:17px;line-height:1.6;margin-bottom:22px}
.ewd-person{display:flex;align-items:center;gap:12px}
.ewd-person img{width:44px;height:44px;border-radius:999px;object-fit:cover}
.ewd-person b{display:block;font-size:15px}
.ewd-person span{font-size:13px;color:var(--c-muted-text)}
/* pricing */
.ewd-plan{display:flex;flex-direction:column}
.ewd-plan.featured{border-color:var(--c-accent);box-shadow:0 0 0 1px var(--c-accent),0 30px 60px -30px color-mix(in srgb,var(--c-accent) 60%,transparent);position:relative}
.ewd-plan .tag{position:absolute;top:-11px;left:24px;background:var(--c-accent);color:#fff;font-size:11px;font-weight:700;padding:3px 10px;border-radius:99px;letter-spacing:.06em;text-transform:uppercase}
.ewd-price{font-family:var(--font-h),serif;font-size:42px;font-weight:600;margin:14px 0 4px}
.ewd-price small{font-size:15px;font-weight:400;color:var(--c-muted-text);font-family:var(--font-b)}
.ewd-plan ul{list-style:none;padding:0;margin:18px 0 26px;display:grid;gap:10px;font-size:15px;flex:1}
.ewd-plan li{display:flex;gap:10px}
.ewd-plan li::before{content:"✓";color:var(--c-accent);font-weight:700}
/* team */
.ewd-member img{aspect-ratio:1;width:100%;object-fit:cover;border-radius:var(--radius);margin-bottom:14px}
.ewd-member b{display:block}
.ewd-member span{color:var(--c-muted-text);font-size:14px}
/* faq */
.ewd-faq{max-width:780px;margin:0 auto}
.ewd-faq details{border-bottom:1px solid var(--c-line);padding:20px 0}
.ewd-faq summary{cursor:pointer;font-weight:600;font-size:17px;list-style:none;display:flex;justify-content:space-between;gap:16px}
.ewd-faq summary::after{content:"+";font-size:22px;line-height:1;color:var(--c-accent);transition:transform .2s}
.ewd-faq details[open] summary::after{transform:rotate(45deg)}
.ewd-faq p{margin-top:10px;color:var(--c-muted-text)}
/* cta */
.ewd-cta{max-width:720px;margin:0 auto;text-align:center}
.ewd-cta .ewd-btns{justify-content:center}
/* contact */
.ewd-form{display:grid;gap:14px}
.ewd-form label{display:grid;gap:6px;font-size:14px;font-weight:500}
.ewd-form input,.ewd-form textarea{font:inherit;color:var(--c-text);background:var(--c-bg);border:1px solid var(--c-line);border-radius:calc(var(--radius) * .7);padding:12px 14px;width:100%}
.ewd-form input:focus,.ewd-form textarea:focus{outline:none;border-color:var(--c-accent);box-shadow:0 0 0 4px color-mix(in srgb,var(--c-accent) 18%,transparent)}
.ewd-form textarea{min-height:130px;resize:vertical}
.ewd-success{padding:18px;border-radius:var(--radius);background:color-mix(in srgb,var(--c-accent) 12%,transparent);font-weight:500}
.ewd-info{display:grid;gap:18px;margin-top:28px}
.ewd-info>div{display:flex;gap:12px;align-items:flex-start}
.ewd-info i{font-style:normal;width:36px;height:36px;border-radius:10px;display:inline-flex;align-items:center;justify-content:center;background:color-mix(in srgb,var(--c-accent) 14%,transparent);color:var(--c-accent);flex-shrink:0}
/* blog & products */
.ewd-post{cursor:pointer}
.ewd-post .ewd-ratio{margin-bottom:16px;aspect-ratio:16/10}
.ewd-post h3{margin:6px 0 8px;font-size:21px}
.ewd-meta{font-size:13px;color:var(--c-muted-text)}
.ewd-product .ewd-ratio{aspect-ratio:1;margin-bottom:14px;background:var(--c-surface)}
.ewd-product-row{display:flex;justify-content:space-between;align-items:baseline;gap:8px}
.ewd-product .ewd-btn{height:40px;width:100%;margin-top:14px;font-size:14px}
.ewd-article{max-width:720px;margin:0 auto}
.ewd-article .ewd-ratio{aspect-ratio:16/8;margin:32px 0}
.ewd-article .body{font-size:18px;line-height:1.75;white-space:pre-line}
/* gallery */
.ewd-gallery figure{margin:0}
.ewd-gallery .ewd-ratio{aspect-ratio:1}
.ewd-gallery figcaption{font-size:13px;margin-top:8px;color:var(--c-muted-text)}
/* video */
.ewd-video{position:relative;aspect-ratio:16/9;border-radius:var(--radius);overflow:hidden;background:#000;max-width:960px;margin:0 auto}
.ewd-video iframe,.ewd-video video,.ewd-video img{position:absolute;inset:0;width:100%;height:100%;border:0;object-fit:cover}
.ewd-play{position:absolute;inset:0;margin:auto;width:76px;height:76px;border-radius:99px;background:var(--c-accent);color:#fff;border:0;font-size:26px;cursor:pointer;box-shadow:0 10px 30px rgba(0,0,0,.35)}
/* text / image */
.ewd-text{max-width:760px}
.ewd-sec[style*="--align-d:center"] .ewd-text{margin-inline:auto}
.ewd-text .body{margin-top:16px;font-size:18px;white-space:pre-line;color:var(--c-muted-text)}
.ewd-image.narrow{max-width:640px;margin:0 auto}
.ewd-image.full{max-width:none;padding:0}
.ewd-image figcaption{margin-top:10px;font-size:14px;color:var(--c-muted-text)}
/* footer */
.ewd-foot{display:grid;grid-template-columns:2fr 1fr 1fr;gap:40px}
.ewd-foot h4{font-size:13px;letter-spacing:.12em;text-transform:uppercase;font-family:var(--font-b);margin-bottom:14px;opacity:.65}
.ewd-foot ul{list-style:none;padding:0;margin:0;display:grid;gap:8px;font-size:15px}
.ewd-foot-bottom{margin-top:48px;padding-top:24px;border-top:1px solid var(--c-line);font-size:13px;color:var(--c-muted-text);display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap}
.ewd-brandbar{background:#0B1726;color:#F4F1EA;font:500 13px/1.3 system-ui,-apple-system,'Segoe UI',sans-serif;position:relative;z-index:60;border-bottom:1px solid rgba(247,136,47,.35)}
.ewd-site .ewd-brandbar a.ewd-brandbar-in{display:flex;align-items:center;justify-content:center;gap:10px;padding:9px 16px;color:#F4F1EA;text-decoration:none;flex-wrap:wrap;text-align:center}
.ewd-brandbar b{color:#F7882F;font-weight:700}
.ewd-brandbar-cta{background:#F7882F;color:#fff;border-radius:999px;padding:3px 11px;font-weight:600;font-size:12px;transition:background .2s}
.ewd-site .ewd-brandbar a:hover .ewd-brandbar-cta{background:#e06f15}
.ewd-badge{display:inline-flex;align-items:center;gap:6px;font-size:12px;opacity:.75}
/* cart */
.ewd-cart-btn{position:fixed;right:20px;bottom:20px;z-index:40;height:52px;padding:0 20px;border-radius:99px;background:var(--c-primary);color:#fff;border:0;font-weight:600;font-family:inherit;box-shadow:0 12px 30px -10px rgba(0,0,0,.4);cursor:pointer}
.ewd-drawer{position:fixed;inset:0;z-index:60;display:flex;justify-content:flex-end;background:rgba(5,9,15,.45)}
.ewd-drawer>div{width:min(420px,100%);height:100%;background:var(--c-bg);color:var(--c-text);padding:28px;display:flex;flex-direction:column;gap:16px;overflow:auto}
.ewd-line{display:flex;gap:12px;align-items:center;border-bottom:1px solid var(--c-line);padding-bottom:12px}
.ewd-line img{width:56px;height:56px;border-radius:10px;object-fit:cover}
/* editor affordances */
.ewd-edit [data-edit]{outline:1px dashed transparent;outline-offset:3px;border-radius:3px;transition:outline-color .12s;cursor:text}
.ewd-edit [data-edit]:hover{outline-color:color-mix(in srgb,var(--c-accent) 70%,transparent)}
.ewd-edit [data-edit]:focus{outline:2px solid var(--c-accent);background:color-mix(in srgb,var(--c-accent) 6%,transparent)}
.ewd-edit [data-img]{cursor:pointer}
.ewd-edit [data-img]:hover{filter:brightness(.9)}
.ewd-edit a{cursor:default}
[data-edit]:empty::before{content:attr(data-placeholder);opacity:.4}

/* ===== v2: sections, media, motion ===== */
.ewd-sec-inner{position:relative;z-index:1}
.ewd-sec-media{position:absolute;inset:0;overflow:hidden;z-index:0}
.ewd-sec-media img,.ewd-sec-media video,.ewd-sec-media iframe{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;border:0}
.ewd-sec-media iframe{width:177.77vh;min-width:100%;min-height:56.25vw;left:50%;top:50%;transform:translate(-50%,-50%);pointer-events:none}
.ewd-sec-overlay{position:absolute;inset:0;background:#05090f}
.ewd-has-media{color:#fff;--c-muted-text:rgba(255,255,255,.82);--c-line:rgba(255,255,255,.2);--c-card:rgba(255,255,255,.08)}
.ewd-divider{position:absolute;left:0;right:0;bottom:-1px;width:100%;height:48px;z-index:2;fill:var(--c-bg)}
.ewd-site[data-btn=outline] .ewd-btn-primary{background:transparent;color:var(--c-accent);box-shadow:inset 0 0 0 2px var(--c-accent)}
.ewd-site [data-anim]{opacity:0;transition:opacity .9s cubic-bezier(.2,.7,.2,1),transform .9s cubic-bezier(.2,.7,.2,1),filter .9s;transition-delay:var(--anim-delay,0ms)}
.ewd-site [data-anim=fade-up]{transform:translateY(36px)}
.ewd-site [data-anim=rise]{transform:translateY(80px) scale(.98)}
.ewd-site [data-anim=zoom]{transform:scale(.94)}
.ewd-site [data-anim=slide-left]{transform:translateX(-60px)}
.ewd-site [data-anim=slide-right]{transform:translateX(60px)}
.ewd-site [data-anim=blur]{filter:blur(14px)}
.ewd-site [data-anim].ewd-in{opacity:1;transform:none;filter:none}
.ewd-site [data-anim][data-stagger] .ewd-grid>*,.ewd-site [data-anim][data-stagger] .ewd-bento>*{opacity:0;transform:translateY(24px);transition:opacity .7s,transform .7s}
.ewd-site [data-anim][data-stagger].ewd-in .ewd-grid>*,.ewd-site [data-anim][data-stagger].ewd-in .ewd-bento>*{opacity:1;transform:none}
.ewd-site [data-anim][data-stagger].ewd-in .ewd-grid>*:nth-child(2),.ewd-site [data-anim][data-stagger].ewd-in .ewd-bento>*:nth-child(2){transition-delay:.08s}
.ewd-site [data-anim][data-stagger].ewd-in .ewd-grid>*:nth-child(3),.ewd-site [data-anim][data-stagger].ewd-in .ewd-bento>*:nth-child(3){transition-delay:.16s}
.ewd-site [data-anim][data-stagger].ewd-in .ewd-grid>*:nth-child(4),.ewd-site [data-anim][data-stagger].ewd-in .ewd-bento>*:nth-child(4){transition-delay:.24s}
.ewd-site [data-anim][data-stagger].ewd-in .ewd-grid>*:nth-child(n+5){transition-delay:.32s}
.ewd-edit [data-anim],.ewd-edit [data-stagger] .ewd-grid>*,.ewd-edit [data-stagger] .ewd-bento>*{opacity:1!important;transform:none!important;filter:none!important}
.ewd-hover{transition:transform .35s cubic-bezier(.2,.7,.2,1),box-shadow .35s}
.ewd-hover:hover{transform:translateY(-4px);box-shadow:0 24px 50px -28px rgba(10,20,40,.35)}
.ewd-tilt{transition:transform .8s cubic-bezier(.2,.7,.2,1)}
.ewd-ratio img,.ewd-bento-img img,.ewd-citem img{transition:transform 1.1s cubic-bezier(.2,.7,.2,1)}
.ewd-gallery figure:hover .ewd-ratio img,.ewd-citem:hover img,.ewd-product:hover .ewd-ratio img,.ewd-bento-cell:hover .ewd-bento-img img{transform:scale(1.045)}
.ewd-bento-img img{width:100%;height:100%;object-fit:cover}
.ewd-tilt:hover{transform:perspective(1200px) rotateY(-4deg) rotateX(2deg) scale(1.01)}
@media (prefers-reduced-motion:reduce){.ewd-site *{animation:none!important;transition:none!important}.ewd-site [data-anim],.ewd-site [data-anim][data-stagger] .ewd-grid>*{opacity:1!important;transform:none!important;filter:none!important}}
/* hero variants */
.ewd-hero-cover .ewd-bgimg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.ewd-bgembed{overflow:hidden}.ewd-bgembed iframe{position:absolute;width:177.77vh;min-width:100%;min-height:56.25vw;height:100%;left:50%;top:50%;transform:translate(-50%,-50%);border:0;pointer-events:none}
.ewd-hero-wave::after{background:linear-gradient(180deg,rgba(5,9,15,.15),rgba(5,9,15,.55))}
.ewd-scroll-cue{position:absolute;left:50%;bottom:26px;z-index:2;width:22px;height:36px;border:2px solid rgba(255,255,255,.6);border-radius:12px;transform:translateX(-50%)}
.ewd-scroll-cue span{position:absolute;left:50%;top:7px;width:3px;height:7px;border-radius:2px;background:#fff;transform:translateX(-50%);animation:ewd-cue 1.8s infinite}
@keyframes ewd-cue{0%{opacity:0;transform:translate(-50%,0)}40%{opacity:1}100%{opacity:0;transform:translate(-50%,12px)}}
.ewd-display{font-size:calc(clamp(52px,9cqi,128px) * var(--h-scale,1));line-height:.95;letter-spacing:-.035em}
.ewd-hero-editorial .ewd-ed-top{display:flex;align-items:center;gap:20px;margin-bottom:28px}.ewd-ed-top .ewd-eyebrow{margin:0}
.ewd-ed-rule{flex:1;height:1px;background:var(--c-line)}
.ewd-ed-grid{display:grid;grid-template-columns:1fr 1.25fr;gap:56px;margin-top:48px;align-items:end}
.ewd-ed-img{aspect-ratio:16/10;border-radius:var(--radius);overflow:hidden}
.ewd-hero-minimal{padding-block:40px}
/* features variants */
.ewd-flist{list-style:none;margin:0;padding:0;display:grid;gap:0}
.ewd-flist li{display:flex;gap:22px;padding:24px 0;border-top:1px solid var(--c-line);text-align:left}
.ewd-flist li:last-child{border-bottom:1px solid var(--c-line)}
.ewd-fnum{font-family:var(--font-h),serif;font-size:28px;color:var(--c-accent);min-width:48px;line-height:1}
.ewd-fmin{text-align:inherit}.ewd-fmin .ewd-icon{background:none;width:auto;height:auto;font-size:30px;margin-bottom:12px}.ewd-fmin p{color:var(--c-muted-text)}
/* gallery variants */
.ewd-gallery figure{cursor:zoom-in}
.ewd-edit .ewd-gallery figure{cursor:default}
.ewd-masonry{columns:var(--cols-d,3);column-gap:16px}
.ewd-masonry figure{break-inside:avoid;margin:0 0 16px}
.ewd-mitem{overflow:hidden;border-radius:var(--radius)}
.ewd-carousel{position:relative}
.ewd-track{display:grid;grid-auto-flow:column;grid-auto-columns:calc((100% - 32px)/var(--cols-d,3));gap:16px;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;padding-bottom:4px}
.ewd-track::-webkit-scrollbar{display:none}.ewd-track figure{scroll-snap-align:start;margin:0}
.ewd-car-nav{display:flex;gap:8px;justify-content:flex-end;margin-top:16px}
.ewd-car-nav button{width:44px;height:44px;border-radius:99px;border:1px solid var(--c-line);background:var(--c-bg);color:inherit;font-size:18px;cursor:pointer}
.ewd-lightbox{position:fixed;inset:0;z-index:80;background:rgba(5,9,15,.92);display:flex;align-items:center;justify-content:center;padding:40px}
.ewd-lightbox img{max-width:100%;max-height:100%;border-radius:8px}
.ewd-lightbox button{position:absolute;background:rgba(255,255,255,.1);color:#fff;border:0;width:48px;height:48px;border-radius:99px;font-size:28px;cursor:pointer}
.ewd-lb-close{top:20px;right:20px}.ewd-lb-prev{left:20px}.ewd-lb-next{right:20px}
/* testimonials variants */
.ewd-spot{text-align:center;max-width:880px}
.ewd-spot-mark{font-family:var(--font-h),serif;font-size:120px;line-height:.6;color:var(--c-accent);height:56px}
.ewd-spot-q{font-family:var(--font-h),serif;font-size:calc(clamp(24px,3cqi,38px) * var(--h-scale,1));line-height:1.3;margin:0 0 32px;letter-spacing:-.01em}
.ewd-dots{display:flex;justify-content:center;gap:8px;margin-top:28px}
.ewd-dots button{width:8px;height:8px;border-radius:99px;border:0;background:var(--c-line);cursor:pointer;padding:0;transition:width .3s}
.ewd-dots button.on{width:26px;background:var(--c-accent)}
.ewd-mq{overflow:hidden;mask-image:linear-gradient(90deg,transparent,#000 8%,#000 92%,transparent)}
.ewd-mq-track{display:flex;gap:20px;width:max-content;animation:ewd-mq linear infinite}
.ewd-mq:hover .ewd-mq-track{animation-play-state:paused}
@keyframes ewd-mq{to{transform:translateX(-33.333%)}}
.ewd-tmarquee .ewd-mq-track{animation-name:ewd-mq2}@keyframes ewd-mq2{to{transform:translateX(-50%)}}
.ewd-mq-card{width:380px;flex-shrink:0}
.ewd-mq-band{padding:22px 0}
.ewd-mq-item{display:inline-flex;align-items:center;gap:20px;font-family:var(--font-h),serif;font-size:calc(clamp(22px,3cqi,40px) * var(--h-scale,1));white-space:nowrap;padding-right:20px}
.ewd-mq-item i{font-style:normal;color:var(--c-accent);font-size:.6em}
/* bento */
.ewd-bento{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));grid-auto-rows:minmax(180px,auto);gap:16px}
.ewd-bento-cell{background:var(--c-card);border:1px solid var(--c-line);border-radius:calc(var(--radius) * 1.3);overflow:hidden;display:flex;flex-direction:column;text-align:left}
.ewd-bento-cell.size-large{grid-column:span 2;grid-row:span 2}.ewd-bento-cell.size-wide{grid-column:span 2}.ewd-bento-cell.size-tall{grid-row:span 2}
.ewd-bento-img{flex:1;min-height:140px;overflow:hidden}.ewd-bento-img .ewd-img{border-radius:0}
.ewd-bento-body{padding:24px}.ewd-bento-body p{margin-top:6px;font-size:15px}
/* countdown */
.ewd-count{display:flex;justify-content:center;gap:14px;margin:32px 0 8px;flex-wrap:wrap}
.ewd-count div{min-width:92px;padding:18px 10px;border-radius:var(--radius);background:var(--c-card);border:1px solid var(--c-line)}
.ewd-count b{display:block;font-family:var(--font-h),serif;font-size:44px;line-height:1}.ewd-count span{font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:var(--c-muted-text)}
/* widgets: shared */
.ewd-field{display:grid;gap:6px;font-size:14px;font-weight:500;text-align:left}
.ewd-field input,.ewd-field select,.ewd-field textarea,.ewd-filters input,.ewd-filters select,.ewd-search,.ewd-news input,.ewd-date,.ewd-form>input,.ewd-form>textarea{font:inherit;font-weight:400;color:var(--c-text);background:var(--c-bg);border:1px solid var(--c-line);border-radius:calc(var(--radius) * .7);padding:11px 13px;width:100%}
.ewd-field input:focus,.ewd-field select:focus,.ewd-field textarea:focus,.ewd-search:focus,.ewd-news input:focus{outline:none;border-color:var(--c-accent);box-shadow:0 0 0 4px color-mix(in srgb,var(--c-accent) 18%,transparent)}
.ewd-field textarea{min-height:90px;resize:vertical}
.ewd-notice{padding:12px 14px;border-radius:calc(var(--radius) * .7);font-size:14px;background:color-mix(in srgb,var(--c-primary) 8%,transparent);text-align:left}
.ewd-notice-error{background:rgba(220,38,38,.1);color:#b91c1c}.ewd-notice-success{background:color-mix(in srgb,var(--c-accent) 12%,transparent)}
.ewd-row2{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.ewd-check{display:flex;gap:8px;align-items:center;font-size:14px}
.ewd-link{background:none;border:0;color:var(--c-accent);font:inherit;font-weight:600;cursor:pointer;padding:0;text-align:left}
.ewd-tabs{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:24px;justify-content:var(--justify-d,flex-start)}
.ewd-tabs button{border:1px solid var(--c-line);background:transparent;color:inherit;font:inherit;font-size:14px;padding:8px 16px;border-radius:99px;cursor:pointer}
.ewd-tabs button.on{background:var(--c-primary);border-color:var(--c-primary);color:#fff}
.ewd-chip{display:inline-block;font-size:12px;padding:2px 8px;border-radius:99px;background:color-mix(in srgb,var(--c-accent) 14%,transparent);color:var(--c-accent);margin-right:8px;font-weight:600}
.ewd-tags{margin-top:28px}
/* store */
.ewd-product .ewd-ratio{position:relative}
.ewd-tag{position:absolute;top:10px;left:10px;background:var(--c-accent);color:#fff;font-size:11px;font-weight:700;padding:3px 9px;border-radius:99px;letter-spacing:.04em;text-transform:uppercase}
.ewd-tag.alt{left:auto;right:10px;background:var(--c-primary)}
.ewd-variants{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
.ewd-safe{overflow-x:clip}.ewd-safe h1,.ewd-safe h2,.ewd-safe h3,.ewd-safe p{overflow-wrap:anywhere}.ewd-safe img,.ewd-safe video,.ewd-safe iframe{max-width:100%}
.ewd-pop{position:fixed;inset:0;z-index:80;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(10,14,22,.5);animation:ewdPopIn .25s ease}
.ewd-pop-bottom,.ewd-pop-side{background:none;pointer-events:none;align-items:flex-end}.ewd-pop-bottom{justify-content:center}.ewd-pop-side{justify-content:flex-end}
.ewd-pop-card{pointer-events:auto;position:relative;width:min(460px,100%);max-height:calc(100vh - 40px);overflow:auto;background:var(--c-bg);color:var(--c-text);border-radius:calc(var(--radius) + 4px);box-shadow:0 24px 60px -12px rgba(0,0,0,.35),0 0 0 1px var(--c-line);animation:ewdPopUp .3s cubic-bezier(.2,.8,.2,1)}
.ewd-pop-bottom .ewd-pop-card{width:min(720px,100%);display:flex;align-items:center}.ewd-pop-bottom .ewd-pop-img{width:160px;height:100%;aspect-ratio:auto;align-self:stretch}.ewd-pop-side .ewd-pop-card{width:min(360px,100%)}
.ewd-pop-img{display:block;width:100%;aspect-ratio:16/9;object-fit:cover}.ewd-pop-body{padding:26px;display:grid;gap:12px}.ewd-pop-body .ewd-h3{margin:0}.ewd-pop-body p{margin:0}
.ewd-pop-x{position:absolute;top:10px;right:10px;z-index:2;background:color-mix(in srgb,var(--c-bg) 85%,transparent);border-radius:999px;width:32px;height:32px}
.ewd-pop-form{display:flex;gap:8px}.ewd-pop-form input{flex:1;min-width:0;height:44px;border:1px solid var(--c-line);border-radius:var(--radius-btn);padding:0 14px;background:var(--c-bg);color:inherit;font:inherit}.ewd-pop-form .ewd-btn{height:44px}
.ewd-pop-coupon{display:flex;gap:8px;align-items:center}.ewd-pop-coupon code{flex:1;font-size:20px;font-weight:700;letter-spacing:.12em;text-align:center;padding:10px;border:1.5px dashed var(--c-primary);border-radius:var(--radius)}
@keyframes ewdPopIn{from{opacity:0}}@keyframes ewdPopUp{from{opacity:0;transform:translateY(12px) scale(.98)}}
@media (max-width:640px){.ewd-pop-bottom .ewd-pop-card{flex-direction:column}.ewd-pop-bottom .ewd-pop-img{width:100%;aspect-ratio:16/9}}
.ewd-wa{position:fixed;right:20px;bottom:20px;z-index:70;width:56px;height:56px;border-radius:50%;background:#25D366;display:flex;align-items:center;justify-content:center;box-shadow:0 8px 24px -6px rgba(0,0,0,.35);transition:transform .2s}.ewd-wa:hover{transform:scale(1.06)}
.ewd-cart-btn~.ewd-wa{bottom:88px}
.ewd-lang{display:inline-flex;align-items:center;gap:4px;color:inherit;opacity:.85}.ewd-lang select{appearance:none;background:none;border:0;color:inherit;font:inherit;font-size:14px;cursor:pointer;padding:4px 2px}
.ewd-stars{letter-spacing:1px;color:color-mix(in srgb,var(--c-text) 22%,transparent);line-height:1}.ewd-stars .on{color:#E8A317}.ewd-stars .half{background:linear-gradient(90deg,#E8A317 50%,color-mix(in srgb,var(--c-text) 22%,transparent) 50%);-webkit-background-clip:text;background-clip:text;color:transparent}
.ewd-rating{display:flex;align-items:center;gap:6px;margin-top:6px;font-size:13px;color:var(--c-muted-text);background:none;border:0;padding:0;cursor:pointer;text-align:left}.ewd-rating:hover span{text-decoration:underline}
.ewd-diet{display:flex;flex-wrap:wrap;gap:4px;margin-top:8px}.ewd-diet span{font-size:11px;padding:2px 7px;border:1px solid var(--c-line);border-radius:999px;color:var(--c-muted-text)}
.ewd-mods{margin-top:12px;display:grid;gap:10px}.ewd-mods fieldset{border:1px solid var(--c-line);border-radius:var(--radius);padding:10px 12px;margin:0}.ewd-mods legend{font-size:13px;font-weight:600;padding:0 4px;display:flex;gap:8px;align-items:baseline}.ewd-mods legend em{font-style:normal;font-weight:400;color:var(--c-muted-text);font-size:12px}
.ewd-mods label{display:flex;align-items:center;gap:8px;font-size:14px;padding:4px 0;cursor:pointer}.ewd-mods label span{flex:1}.ewd-mods label em{font-style:normal;color:var(--c-muted-text);font-size:13px}
.ewd-reviews{display:grid;gap:16px;margin-top:8px}.ewd-reviews article{border-bottom:1px solid var(--c-line);padding-bottom:14px;display:grid;gap:4px}.ewd-reviews p{margin:0;font-size:14.5px}.ewd-reviews blockquote{margin:6px 0 0;padding:8px 12px;border-left:2px solid var(--c-primary);font-size:13.5px;background:var(--c-surface);border-radius:4px}
.ewd-verified{font-size:11px;font-weight:600;color:#1a7f4b;margin-left:6px}
.ewd-star-input{border:0;padding:0;margin:0;display:flex;gap:2px}.ewd-star-input legend{font-size:13px;font-weight:600;margin-bottom:4px;padding:0}.ewd-star-input button{font-size:26px;background:none;border:0;cursor:pointer;color:color-mix(in srgb,var(--c-text) 22%,transparent);padding:0 2px;line-height:1}.ewd-star-input button.on{color:#E8A317}
.ewd-variants button{font:inherit;font-size:13px;padding:5px 11px;border-radius:8px;border:1px solid var(--c-line);background:transparent;color:inherit;cursor:pointer}
.ewd-variants button.on{border-color:var(--c-accent);box-shadow:inset 0 0 0 1px var(--c-accent)}
.ewd-variants button:disabled{opacity:.35;text-decoration:line-through;cursor:not-allowed}
.ewd-low{font-size:12px;color:#c2410c;margin-top:6px;font-weight:600}
.ewd-drawer-head{display:flex;justify-content:space-between;align-items:center}
.ewd-x{background:none;border:0;color:inherit;font-size:28px;line-height:1;cursor:pointer;opacity:.6}
.ewd-qty{display:flex;align-items:center;gap:8px;border:1px solid var(--c-line);border-radius:99px;padding:2px}
.ewd-qty button{width:28px;height:28px;border-radius:99px;border:0;background:transparent;color:inherit;cursor:pointer;font-size:16px}
.ewd-sum{display:flex;justify-content:space-between;font-size:16px;padding:6px 0}
.ewd-form input[type=radio],.ewd-form input[type=checkbox]{width:auto;padding:0;accent-color:var(--c-accent);flex-shrink:0}
.ewd-form .ewd-radios label,.ewd-form .ewd-check{display:flex;grid-template-columns:none}
.ewd-radios{border:1px solid var(--c-line);border-radius:calc(var(--radius) * .7);padding:6px 12px;margin:0;display:grid}
.ewd-radios legend{font-size:14px;font-weight:500;padding:0 4px}
.ewd-radios label{display:flex;align-items:center;gap:10px;padding:8px 0;font-size:14px;cursor:pointer}.ewd-radios label span{flex:1}.ewd-radios em{font-style:normal;font-size:13px;color:var(--c-muted-text)}
.ewd-totals{display:grid;gap:6px;padding:14px 0;border-top:1px solid var(--c-line);font-size:14px}
.ewd-totals div{display:flex;justify-content:space-between}.ewd-totals .muted{color:var(--c-muted-text);font-size:13px}.ewd-totals .total{font-weight:700;font-size:17px;padding-top:6px}
.ewd-mini{list-style:none;padding:0;margin:10px 0;font-size:14px;display:grid;gap:4px}.ewd-mini li{display:flex;justify-content:space-between;gap:8px}
.ewd-dl{display:block;margin-top:6px;color:var(--c-accent);font-weight:600;font-size:14px}
/* bookings */
.ewd-book{display:grid;grid-template-columns:minmax(0,.9fr) minmax(0,1.4fr);gap:24px;align-items:start}
.ewd-book-svcs{display:grid;gap:10px;min-width:0}
.ewd-book>*{min-width:0}
.ewd-book-main{grid-template-columns:minmax(0,1fr)}.ewd-book-main>*{min-width:0}
.ewd-svc{display:grid;gap:3px;text-align:left;font:inherit;color:inherit;background:var(--c-card);border:1px solid var(--c-line);border-radius:var(--radius);padding:16px 18px;cursor:pointer;transition:border-color .2s}
.ewd-svc.on{border-color:var(--c-accent);box-shadow:0 0 0 1px var(--c-accent)}.ewd-svc span{font-size:14px;color:var(--c-accent);font-weight:600}.ewd-svc small{color:var(--c-muted-text);font-size:13px}
.ewd-book-main{display:grid;gap:16px;text-align:left}
.ewd-days{display:grid;grid-auto-flow:column;grid-auto-columns:64px;gap:8px;overflow-x:auto;max-width:100%;min-width:0;padding-bottom:6px;scrollbar-width:thin}
.ewd-days button{display:grid;place-items:center;padding:8px 0;border-radius:12px;border:1px solid var(--c-line);background:transparent;color:inherit;font:inherit;cursor:pointer}
.ewd-days button b{font-size:20px;line-height:1.2}.ewd-days button small{font-size:11px;color:var(--c-muted-text)}
.ewd-days button.on{background:var(--c-primary);border-color:var(--c-primary);color:#fff}.ewd-days button.on small{color:rgba(255,255,255,.75)}
.ewd-date{margin:10px 0;max-width:200px}
.ewd-slots{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:8px}
.ewd-slots button{display:grid;gap:1px;padding:10px 6px;border-radius:10px;border:1px solid var(--c-line);background:transparent;color:inherit;font:inherit;font-weight:600;cursor:pointer}
.ewd-slots button small{font-size:11px;font-weight:400;color:var(--c-muted-text)}
.ewd-slots button.on{border-color:var(--c-accent);background:color-mix(in srgb,var(--c-accent) 12%,transparent)}
.ewd-book-done{max-width:560px;margin:0 auto;text-align:center;display:grid;gap:12px}
.ewd-check-big{width:64px;height:64px;margin:0 auto;border-radius:99px;background:var(--c-accent);color:#fff;font-size:32px;display:grid;place-items:center}
.ewd-manage{text-align:left}
/* events */
.ewd-events{display:grid;gap:16px}
.ewd-event{display:grid;grid-template-columns:auto 1fr auto;gap:24px;align-items:start}
.ewd-ev-date{width:72px;padding:12px 0;text-align:center;border-radius:var(--radius);background:var(--c-primary);color:#fff}
.ewd-ev-date b{display:block;font-family:var(--font-h),serif;font-size:32px;line-height:1}.ewd-ev-date span{font-size:12px;text-transform:uppercase;letter-spacing:.1em}
.ewd-ev-img{width:220px;aspect-ratio:4/3;border-radius:var(--radius);overflow:hidden}
/* collections */
.ewd-filters{display:flex;gap:10px;margin-bottom:24px;flex-wrap:wrap}.ewd-filters input{flex:1;min-width:200px}.ewd-filters select{width:auto}
.ewd-citem{cursor:pointer;background:var(--c-card);border:1px solid var(--c-line);border-radius:var(--radius);overflow:hidden;text-align:left}
.ewd-citem .ewd-ratio{border-radius:0;aspect-ratio:4/3}.ewd-citem .ewd-img{border-radius:0}
.ewd-citem-body{padding:18px}
.ewd-citem dl,.ewd-detail{display:grid;gap:4px;margin:10px 0 0;font-size:14px}
.ewd-citem dl div,.ewd-detail div{display:flex;justify-content:space-between;gap:12px;border-bottom:1px dashed var(--c-line);padding:4px 0}
.ewd-citem dt,.ewd-detail dt{color:var(--c-muted-text)}.ewd-citem dd,.ewd-detail dd{margin:0;font-weight:500;text-align:right}
.ewd-clist{display:grid;gap:12px}.ewd-clist .ewd-citem{display:grid;grid-template-columns:220px 1fr}
/* lead capture / search */
.ewd-news{display:flex;gap:8px;max-width:480px;margin:24px auto 0}.ewd-news .ewd-btn{flex-shrink:0}
.ewd-search{font-size:17px;padding:15px 18px}
.ewd-results{list-style:none;margin:16px 0 0;padding:0;display:grid;gap:4px}
.ewd-results a{display:grid;gap:2px;padding:12px 14px;border-radius:12px;text-align:left}.ewd-results a:hover{background:var(--c-surface)}
.ewd-results small{font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:var(--c-accent)}.ewd-results span{font-size:14px;color:var(--c-muted-text)}
/* members & courses */
.ewd-member{display:grid;gap:12px;text-align:left}.ewd-member .ewd-tabs{margin-bottom:4px}
.ewd-lock{font-size:42px;margin-bottom:12px}
.ewd-progress{height:6px;border-radius:99px;background:var(--c-line);overflow:hidden;margin:6px 0}.ewd-progress span{display:block;height:100%;background:var(--c-accent);border-radius:99px;transition:width .5s}
.ewd-course{display:grid;grid-template-columns:280px 1fr;gap:24px;margin-top:24px;align-items:start}
.ewd-lessons{list-style:none;margin:0;padding:0;display:grid;gap:6px}
.ewd-lessons button{display:flex;align-items:center;gap:10px;width:100%;text-align:left;font:inherit;font-size:14px;color:inherit;background:transparent;border:1px solid var(--c-line);border-radius:12px;padding:10px 12px;cursor:pointer}
.ewd-lessons button.on{border-color:var(--c-accent)}.ewd-lessons button small{margin-left:auto;color:var(--c-muted-text);font-size:12px}
.ewd-lessons button span{width:24px;height:24px;flex-shrink:0;border-radius:99px;display:grid;place-items:center;font-size:12px;background:var(--c-surface)}.ewd-lessons button span.done{background:var(--c-accent);color:#fff}
.ewd-lesson{text-align:left}.ewd-course-card{cursor:pointer}
@container site (max-width:900px){
  .ewd-ed-grid,.ewd-book,.ewd-course{grid-template-columns:minmax(0,1fr)}
  .ewd-bento{grid-template-columns:repeat(2,minmax(0,1fr))}
  .ewd-event{grid-template-columns:auto 1fr}.ewd-ev-img{display:none}
  .ewd-masonry{columns:var(--cols-t,2)}
  .ewd-track{grid-auto-columns:calc((100% - 16px)/2)}
}
@container site (max-width:600px){
  .ewd-bento{grid-template-columns:1fr}.ewd-bento-cell.size-large,.ewd-bento-cell.size-wide{grid-column:auto;grid-row:auto}
  .ewd-row2{grid-template-columns:1fr}
  .ewd-masonry{columns:var(--cols-m,1)}
  .ewd-track{grid-auto-columns:85%}
  .ewd-clist .ewd-citem{grid-template-columns:1fr}
  .ewd-news{flex-direction:column}
  .ewd-event{gap:14px}.ewd-ev-date{width:56px}
  .ewd-display{font-size:calc(46px * var(--h-scale,1))}
  .ewd-count div{min-width:70px}.ewd-count b{font-size:32px}
}

@container site (max-width:900px){
  .ewd-sec{padding-block:var(--pad-t,var(--pad-d));text-align:var(--align-t,var(--align-d));display:var(--disp-t,var(--disp-d,block))}
  .ewd-grid{grid-template-columns:repeat(var(--cols-t,min(var(--cols-d,3),2)),minmax(0,1fr))}
  .ewd-split{grid-template-columns:1fr;gap:40px}
  .ewd-split.rev>:first-child{order:0}
  .ewd-foot{grid-template-columns:1fr 1fr}
  .ewd-links{display:none}
  .ewd-burger{display:block}
  .ewd-mobile-menu.open{display:grid;gap:4px;padding:12px 28px 20px}
  .ewd-mobile-menu a{padding:10px 0;border-bottom:1px solid var(--c-line)}
  .ewd-nav .ewd-nav-cta{display:none}
  .ewd-btns{justify-content:var(--justify-t,var(--justify-d,flex-start))}
}
@container site (max-width:600px){
  .ewd-sec{padding-block:var(--pad-m,var(--pad-t,var(--pad-d)));text-align:var(--align-m,var(--align-t,var(--align-d)));display:var(--disp-m,var(--disp-t,var(--disp-d,block)))}
  .ewd-wrap{padding:0 20px}
  .ewd-grid{grid-template-columns:repeat(var(--cols-m,1),minmax(0,1fr))}
  .ewd-gallery .ewd-grid{grid-template-columns:repeat(var(--cols-m,2),minmax(0,1fr));gap:10px}
  .ewd-foot{grid-template-columns:1fr}
  .ewd-head{margin-bottom:32px}
  .ewd-btn{height:46px;padding:0 20px}
  .ewd-hero-centered .ewd-hero-img{aspect-ratio:4/3}
  .ewd-btns{justify-content:var(--justify-m,var(--justify-t,var(--justify-d,flex-start)))}
}
/* ---- design variants ---- */
.ewd-nav-centered .ewd-wrap{flex-direction:column;gap:12px}
.ewd-nav-centered .ewd-brand{font-size:26px}
.ewd-nav-centered .ewd-wrap>div:last-child{position:absolute;right:28px;top:18px}
.ewd-nav-centered{position:relative}
.ewd-nav-minimal{border-bottom:0;background:transparent;backdrop-filter:none}
.ewd-nav-minimal .ewd-links{font-size:12px;letter-spacing:.16em;text-transform:uppercase}
.ewd-nav-floating{border:0;background:transparent;backdrop-filter:none;padding-block:14px}
.ewd-nav-floating>.ewd-wrap{background:color-mix(in srgb,var(--c-bg) 86%,transparent);backdrop-filter:blur(14px);border:1px solid var(--c-line);border-radius:999px;padding:10px 12px 10px 24px;max-width:calc(var(--wrap,1160px) - 40px);box-shadow:0 12px 40px -24px rgba(10,20,40,.35)}
.ewd-nav-dark{background:color-mix(in srgb,var(--c-primary) 40%,#05090f);color:#F5F2EC;border-bottom-color:rgba(255,255,255,.08)}
.ewd-shape-arch{border-radius:999px 999px var(--radius) var(--radius)!important;aspect-ratio:4/5!important}
.ewd-shape-arch .ewd-img{border-radius:0}
.ewd-shape-circle{border-radius:999px!important;aspect-ratio:1!important;box-shadow:none!important}
.ewd-shape-circle .ewd-img{border-radius:999px}
.ewd-shape-blob{border-radius:62% 38% 46% 54% / 48% 56% 44% 52%!important;aspect-ratio:1!important}
.ewd-shape-blob .ewd-img{border-radius:0}
.ewd-shape-framed{padding:14px;background:var(--c-surface);box-shadow:none!important;border:1px solid var(--c-line)}
.ewd-shape-portrait{aspect-ratio:3/4!important}
.ewd-collage{display:grid;grid-template-columns:1.2fr 1fr;grid-template-rows:1fr 1fr;gap:14px;aspect-ratio:1/1}
.ewd-collage>div{overflow:hidden;border-radius:var(--radius)}
.ewd-collage .c1{grid-row:1/3}
.ewd-hero-framed{position:relative;border-radius:calc(var(--radius) * 2);overflow:hidden;min-height:560px;display:flex;align-items:flex-end;color:#fff}
.ewd-hero-framed .ewd-bgimg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.ewd-hero-framed::after{content:"";position:absolute;inset:0;background:linear-gradient(200deg,transparent 30%,rgba(5,9,15,.78))}
.ewd-framed-copy{position:relative;z-index:1;padding:clamp(28px,5cqi,64px);max-width:760px}
.ewd-framed-copy .ewd-lead{color:rgba(255,255,255,.85)}
.ewd-site .ewd-hero-framed .ewd-btn-secondary{box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.5);color:#fff}
.ewd-about-wide{aspect-ratio:21/9;overflow:hidden;border-radius:var(--radius)}
.ewd-about-cols{display:grid;grid-template-columns:1fr 1.2fr;gap:56px;margin-top:48px;text-align:left}
.ewd-about-overlap{display:grid;grid-template-columns:1.3fr 1fr;align-items:center}
.ewd-ov-img{grid-column:1/2;grid-row:1;aspect-ratio:5/4;overflow:hidden;border-radius:var(--radius)}
.ewd-ov-card{grid-column:2/3;grid-row:1;margin-left:-90px;position:relative;z-index:1;background:var(--c-bg);color:var(--c-text);padding:clamp(28px,4cqi,52px);border-radius:var(--radius);box-shadow:0 30px 70px -36px rgba(10,20,40,.4);text-align:left}
.ewd-about-overlap.rev .ewd-ov-img{grid-column:2/3}.ewd-about-overlap.rev{grid-template-columns:1fr 1.3fr}
.ewd-about-overlap.rev .ewd-ov-card{grid-column:1/2;margin-left:0;margin-right:-90px}
.ewd-stats-cards .ewd-stat{background:var(--c-card);border:1px solid var(--c-line);border-radius:var(--radius);padding:28px}
.ewd-stats-divided{gap:0}
.ewd-stats-divided .ewd-stat{padding:8px 28px;border-left:1px solid var(--c-line)}
.ewd-stats-divided .ewd-stat:first-child{border-left:0}
.ewd-cta-split{display:flex;align-items:center;justify-content:space-between;gap:32px;text-align:left}
.ewd-cta-split .ewd-lead{margin-top:10px}
.ewd-cta-boxed{max-width:none;background:var(--c-primary);color:#fff;border-radius:calc(var(--radius) * 1.5);padding:clamp(40px,6cqi,80px);--c-muted-text:rgba(255,255,255,.8)}
.ewd-cta-image{position:relative;border-radius:calc(var(--radius) * 1.5);overflow:hidden;color:#fff}
.ewd-cta-image .ewd-bgimg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.ewd-cta-image::after{content:"";position:absolute;inset:0;background:rgba(5,9,15,.55)}
.ewd-cta-in{position:relative;z-index:1;padding:clamp(48px,8cqi,110px) 24px;--c-muted-text:rgba(255,255,255,.85)}
.ewd-foot-compact{display:flex;align-items:center;justify-content:space-between;gap:20px;flex-wrap:wrap}
.ewd-foot-compact nav{display:flex;gap:22px;flex-wrap:wrap;font-size:14px}
.ewd-wordmark{font-family:var(--font-h),serif;font-weight:600;font-size:clamp(56px,15cqi,220px);line-height:.85;letter-spacing:-.05em;margin-top:56px;opacity:.95;white-space:nowrap;overflow:hidden;text-overflow:clip}
@container site (max-width:900px){
  .ewd-about-cols{grid-template-columns:1fr;gap:20px}
  .ewd-about-overlap,.ewd-about-overlap.rev{grid-template-columns:1fr}
  .ewd-ov-img,.ewd-about-overlap.rev .ewd-ov-img{grid-column:1;grid-row:1}
  .ewd-ov-card,.ewd-about-overlap.rev .ewd-ov-card{grid-column:1;grid-row:2;margin:-60px 16px 0}
  .ewd-nav-centered .ewd-wrap{flex-direction:row}.ewd-nav-centered .ewd-wrap>div:last-child{position:static}
  .ewd-nav-floating>.ewd-wrap{border-radius:20px}
  .ewd-cta-split{flex-direction:column;align-items:flex-start}
  .ewd-stats-divided .ewd-stat:nth-child(odd){border-left:0}
  .ewd-stats-divided .ewd-stat{padding:16px}
}
@container site (max-width:600px){
  .ewd-collage{aspect-ratio:4/3}
  .ewd-hero-framed{min-height:480px}
  .ewd-about-wide{aspect-ratio:4/3}
}
`;

export const PAD: Record<string, string> = { none: '0px', sm: '28px', md: '64px', lg: '96px', xl: '136px' };
export const PAD_MOBILE_SCALE = 0.65;
