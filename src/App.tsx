import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { english, links, loadDict, portrait, projects, skills, usedIn, type Dict, type Lang } from './content'
import { base, paint, sectionGlow, sections, type Section, type Theme } from './theme'
import Hero from './Hero'
import type { Stage } from './stage'

const store = {
  get: (k: string) => { try { return localStorage.getItem(k) } catch { return null } },
  set: (k: string, v: string) => { try { localStorage.setItem(k, v) } catch { /* private mode */ } },
}
const matches = (q: string) => matchMedia(q).matches
const slugIndex = (hash: string) => projects.findIndex(p => '#' + p.slug === hash)
const linked = skills.map(s => ({ ...s, in: usedIn(s) }))

// Old addresses such as /about or /project/annodoc still land in the right place.
const old = location.pathname.match(/\/(about|project|resume)(?:\/([\w-]+))?\/?$/)
if (old) history.replaceState(null, '', '/#' + (old[2] ?? (old[1] === 'project' ? 'work' : 'about')))

export default function App() {
  const [lang, setLang] = useState<Lang>('en')
  const [dict, setDict] = useState<Dict>(english)
  const [theme, setTheme] = useState<Theme>(() => (store.get('look') === 'light' ? 'light' : 'dark'))
  const [section, setSection] = useState<Section>('top')
  const [active, setActive] = useState(0)
  const [skill, setSkill] = useState('React.js')
  const [open, setOpen] = useState(-1)
  const [peek, setPeek] = useState(-1) // the layer pulled out of the stack in the about section
  const [flat, setFlat] = useState(false) // no WebGL: plain images instead
  const [langOpen, setLangOpen] = useState(false)
  const canvas = useRef<HTMLCanvasElement>(null), tip = useRef<HTMLDivElement>(null), sheet = useRef<HTMLDialogElement>(null), index = useRef<HTMLUListElement>(null)
  const stage = useRef<Stage | null>(null)
  const t = dict.ui, rtl = lang === 'ar'
  const calm = matches('(prefers-reduced-motion: reduce)')

  const pickLang = useCallback(async (l: Lang) => {
    setDict(await loadDict(l)); setLang(l); store.set('lang', l)
  }, [])
  useEffect(() => {
    const l = store.get('lang') ?? navigator.language.slice(0, 2)
    if (l === 'fr' || l === 'ar') pickLang(l)
  }, [pickLang])
  useLayoutEffect(() => {
    const d = document.documentElement
    d.lang = lang; d.dir = rtl ? 'rtl' : 'ltr'; document.title = t.meta.title
  }, [lang, rtl, t])

  // Close language dropdown when clicking outside
  useEffect(() => {
    if (!langOpen) return
    const close = (e: MouseEvent) => {
      if (!(e.target as Element).closest('.lang-picker')) setLangOpen(false)
    }
    document.addEventListener('click', close)
    return () => document.removeEventListener('click', close)
  }, [langOpen])

  // ---- 3D stage, loaded after the text is on screen
  useEffect(() => {
    let dead = false
    import('./stage').then(({ Stage }) => {
      if (dead || !canvas.current) return
      const s = new Stage(canvas.current, projects, portrait, calm, {
        onReady: () => document.documentElement.classList.add('ready'),
        onHover(i, x, y) {
          const e = tip.current!
          e.hidden = i < 0; document.documentElement.classList.toggle('pick', i >= 0)
          if (i >= 0) { e.textContent = projects[i].title; e.style.translate = `${x}px ${y}px` }
        },
        onPick: i => go(i),
      })
      stage.current = s; latest.current(true); s.start()
      if (import.meta.env.DEV) (window as any).__stage = s
    }).catch(() => setFlat(true))
    return () => { dead = true; stage.current?.dispose(); stage.current = null }
  }, [])

  const sync = (jump = false) => {
    paint(theme, open >= 0 ? projects[open].glow : section === 'work' ? projects[active].glow : sectionGlow[section])
    stage.current?.set({ ...base[theme], light: theme === 'light', pill: t.home.available, rtl, peek, lit: section === 'skills' ? linked.find(s => s.name === skill)!.in : null, open }, jump)
  }
  const latest = useRef(sync)
  latest.current = sync
  useLayoutEffect(() => { sync() }, [theme, section, rtl, t, skill, open, active, peek])
  useEffect(() => { const d = document.documentElement.dataset; d.mode = theme; d.at = open >= 0 ? 'case' : section }, [theme, section, open])

  // ---- which section and project the reader is on
  useEffect(() => {
    const read = () => {
      const mid = scrollY + innerHeight * 0.5
      const els = sections.map(id => document.getElementById(id)!)
      const k = els.findLastIndex(e => e.offsetTop <= mid)
      setSection(sections[Math.max(0, k)])
      const w = els[2], span = w.offsetHeight - innerHeight
      setActive(Math.round(Math.min(1, Math.max(0, (scrollY - w.offsetTop) / span)) * (projects.length - 1)))
    }
    read()
    addEventListener('scroll', read, { passive: true }); addEventListener('resize', read)
    return () => { removeEventListener('scroll', read); removeEventListener('resize', read) }
  }, [])

  const scrollToProject = (i: number, behavior: ScrollBehavior = calm ? 'auto' : 'smooth') => {
    const w = document.getElementById('work')!
    scrollTo({ top: w.offsetTop + (i / (projects.length - 1)) * (w.offsetHeight - innerHeight), behavior })
  }

  useEffect(() => { // keep the current name in view where the list scrolls sideways
    const u = index.current!, li = u.children[active] as HTMLElement
    u.scrollTo({ left: li.offsetLeft - u.offsetLeft - (u.clientWidth - li.offsetWidth) / 2, behavior: calm ? 'auto' : 'smooth' })
  }, [active])

  // ---- case studies open from the address (#annodoc) so they can be linked
  const go = (i: number) => { history.replaceState(null, '', '#' + projects[i].slug); setOpen(i) }
  useEffect(() => {
    const route = () => { const i = slugIndex(location.hash); setOpen(i); if (i >= 0) scrollToProject(i, 'auto') }
    route(); addEventListener('hashchange', route)
    return () => removeEventListener('hashchange', route)
  }, [])
  useEffect(() => {
    const d = sheet.current!
    if (open >= 0) { if (!d.open) d.showModal(); d.scrollTop = 0 } else if (d.open) d.close()
    document.documentElement.classList.toggle('reading', open >= 0)
  }, [open])
  const closed = () => { if (open >= 0) { history.replaceState(null, '', '#work'); scrollToProject(open, 'auto'); setOpen(-1) } }

  const now = projects[active], look = projects[Math.max(0, open)], study = dict.projects[look.slug]
  const say = (k: 'role' | 'year' | 'type' | 'linkLabel', v?: string) => (v && dict.meta[k]?.[v]) || v
  const visit = (p: typeof now) => (p.linkLabel ? say('linkLabel', p.linkLabel) : t.card.visit)
  /** Words that open the 3D stack at their project on hover, and its case study on click. */
  const layer = (slug: string, words: string) => {
    const i = slugIndex('#' + slug), on = () => setPeek(i), off = () => setPeek(-1)
    return <a className="layer" href={'#' + slug} onPointerEnter={on} onPointerLeave={off} onFocus={on} onBlur={off} onClick={off}>{words}</a>
  }
  const words = t.me.title.split(' ')
  const next = (open + 1) % projects.length

  return (
    <>
      <div id="sky" aria-hidden="true"><div id="sun" /></div>
      <canvas ref={canvas} id="stage" aria-hidden="true" hidden={flat} />
      <div ref={tip} id="tip" hidden aria-hidden="true" />

      <div id="page" className={flat ? 'flat' : ''}>
        <header>
          <a className="skip" href="#about">{t.x.skip}</a>
          <a className="name" href="#top">{t.brand.name}</a>
          <nav>
            <a className="wide" href="#about">{t.nav.about}</a>
            <a href="#work">{t.nav.projects}</a>
            <a href={links.cv} target="_blank" rel="noreferrer">{t.nav.resume}</a>
          </nav>
          <div className="lang-picker">
            <button 
              className="lang-btn" 
              aria-label={t.nav.language}
              onClick={() => setLangOpen(!langOpen)}
              aria-expanded={langOpen}
            >
              {lang === 'en' ? '🇬🇧 EN' : lang === 'fr' ? '🇫🇷 FR' : '🇹🇳 ع'}
            </button>
            {langOpen && (
              <div className="lang-dropdown">
                <button onClick={() => { pickLang('en'); setLangOpen(false); }} className={lang === 'en' ? 'active' : ''}>
                  🇬🇧 English
                </button>
                <button onClick={() => { pickLang('fr'); setLangOpen(false); }} className={lang === 'fr' ? 'active' : ''}>
                  🇫🇷 Français
                </button>
                <button onClick={() => { pickLang('ar'); setLangOpen(false); }} className={lang === 'ar' ? 'active' : ''}>
                  🇹🇳 العربية
                </button>
              </div>
            )}
          </div>
          <button className="icon" aria-label={theme === 'dark' ? t.nav.toLight : t.nav.toDark}
            onClick={() => { const n = theme === 'dark' ? 'light' : 'dark'; setTheme(n); store.set('look', n) }}>
            <svg viewBox="0 0 24 24" aria-hidden="true">{theme === 'dark'
              ? <><circle cx="12" cy="12" r="4.5" /><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M5 5l1.8 1.8M17.2 17.2 19 19M5 19l1.8-1.8M17.2 6.8 19 5" /></>
              : <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5Z" />}</svg>
          </button>
        </header>

        <main>
          <Hero t={t} />

          <section id="about">
            <div className="text">
              <div className="intro">
                <h2 style={{ '--n': words.length } as React.CSSProperties}>
                  {words.map((w, i) => <Fragment key={i}><span style={{ '--i': i } as React.CSSProperties}>{w}</span> </Fragment>)}
                </h2>
                <p className="lead">{t.me.work[0]}{layer('softyword', t.me.work[1])}{t.me.work[2]}{layer('imtiyaz-academy', t.me.work[3])}{t.me.work[4]}</p>
                <p>{t.me.cycle} {t.me.self}</p>
              </div>

              <ul className="tiles">
                {t.me.figures.slice(0, 2).map(([v, k]) => <li key={k} className="figure"><b dir="ltr">{v}</b>{k}</li>)}
                {(t.me.stacks as [string, string[]][]).map(([k, v]) => (
                  <li key={k}>{k}<ul className="chips" dir="ltr">{v.map(x => <li key={x}>{x}</li>)}</ul></li>))}
                <li className="place">
                  <b>{t.me.figures[2][0]}</b>{t.me.figures[2][1]}
                </li>
              </ul>

              <div className="path">
                <h3>{t.me.path}</h3>
                <ol className="jobs">{t.me.jobs.map(j => (
                  <li key={j.title}>
                    <h4>{j.title}</h4>
                    <span className="when">{j.from}–{j.to || t.me.now}</span>
                    <p>{j.org}</p>
                    {j.notes.length > 1 ? <ul>{j.notes.map(n => <li key={n}>{n}</li>)}</ul> : j.notes[0] && <p className="note">{j.notes[0]}</p>}
                  </li>))}</ol>
                <a className="btn line" href={links.cv} target="_blank" rel="noreferrer">{t.home.downloadCV}</a>
              </div>
            </div>
          </section>

          <section id="work" style={{ '--n': projects.length } as React.CSSProperties}>
            <div className="pin">
              <div className="text">
                <h2>{t.projects.titleA}{t.projects.titleB}</h2>
                <article key={now.slug}>
                  {flat && <img src={now.img} alt="" width="1024" height="539" />}
                  <h3 dir="ltr">{now.title}</h3>
                  <p>{dict.projects[now.slug].summary}</p>
                  {now.stack.length > 0 && <p className="stack" dir="ltr">{now.stack.slice(0, 5).join(', ')}</p>}
                  <div className="row">
                    <button className="btn" onClick={() => go(active)}>{t.card.caseStudy}</button>
                    <a className="btn line" href={now.demoLink} target="_blank" rel="noreferrer">{visit(now)}</a>
                  </div>
                </article>
                <ul className="index" dir="ltr" ref={index}>{projects.map((p, i) => (
                  <li key={p.slug}><button aria-current={i === active} onClick={() => scrollToProject(i)}>{p.title}</button></li>))}</ul>
              </div>
            </div>
          </section>

          <section id="skills">
            <div className="text">
              <h2>{t.about.skillsTitleA}{t.about.skillsTitleB}</h2>
              <p>{t.x.skillHint}</p>
              <ul className="words" dir="ltr">{linked.filter(s => s.in.length).map(s => (
                <li key={s.name}><button aria-pressed={s.name === skill} onClick={() => setSkill(s.name)}>{s.name}</button></li>))}</ul>
              <div className="also">
                <h3>{t.x.more}</h3>
                <ul dir="ltr">{linked.filter(s => !s.in.length).map(s => <li key={s.name}>{s.name}</li>)}</ul>
              </div>
            </div>
          </section>

          <section id="contact">
            <div className="text">
              <h2>{t.home2.ctaTitle}</h2>
              <p>{t.home2.ctaSub}</p>
              <a className="btn big" href={links.compose} target="_blank" rel="noreferrer">{t.home2.ctaButton}</a>
              <p className="mail" dir="ltr">{links.email}</p>
              <p className="row mid"><a href={links.github} target="_blank" rel="noreferrer">GitHub</a><a href={links.linkedin} target="_blank" rel="noreferrer">LinkedIn</a><a href={links.cv} target="_blank" rel="noreferrer">{t.nav.resume}</a></p>
            </div>
            <footer>{t.footer.tagline} {new Date().getFullYear()}</footer>
          </section>
        </main>
      </div>

      <dialog ref={sheet} id="sheet" aria-labelledby="case" onClose={closed} onClick={e => e.target === sheet.current && e.clientX && sheet.current!.close()}>
        <div className="case">
          <div className="bar">
            <button className="btn line" onClick={() => sheet.current!.close()}>{t.x.close}</button>
            <button className="btn line" onClick={() => go(next)}>{t.x.next}</button>
          </div>
          <img src={look.img} alt="" width="1024" height="539" loading="lazy" />
          <h2 id="case" dir="ltr">{look.title}</h2>
          <p className="lead">{study.summary}</p>
          <a className="btn" href={look.demoLink} target="_blank" rel="noreferrer">{look.linkLabel ? visit(look) : t.detail.visitSite}</a>
          <dl className="facts">
            {([[t.detail.role, say('role', look.role)], [t.detail.year, say('year', look.year)], [t.detail.type, say('type', look.type)], [t.detail.builtAt, look.company]] as const)
              .filter(([, v]) => v).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
          </dl>
          <h3>{t.detail.overview}</h3><p>{study.overview}</p>
          <h3>{t.detail.whatIBuilt}</h3><ul className="built">{study.highlights.map(h => <li key={h}>{h}</li>)}</ul>
          {look.stack.length > 0 && <><h3>{t.detail.techStack}</h3><p dir="ltr" className="stack">{look.stack.join(', ')}</p></>}
        </div>
      </dialog>
    </>
  )
}
