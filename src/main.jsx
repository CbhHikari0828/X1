import { StrictMode, createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowDown, ArrowRight, ArrowUpRight, ArrowUp, ChevronDown, Code2, Globe, History, LayoutGrid,
  List, Menu, Moon, Search, Star, Sun, X,
} from 'lucide-react'
import '@fontsource-variable/dm-sans'
import 'misans/lib/Normal/MiSans-Regular.min.css'
import 'misans/lib/Normal/MiSans-Medium.min.css'
import ParticleField from './ParticleField'
import ToolScene from './ToolScene'
import ToolArt from './ToolArt'
import ToolPanel from './ToolPanel'
import { toolsByLocale } from './tools'
import { strings } from './strings'
import { changeView } from './transitions'
import Lab from './algorithms/Lab'
import { findLessons, lessonHash, lessons } from './algorithms/registry'
import './style.css'
import './motion.css'

function Brand() {
  return <span className="brand"><img src="/mark.svg" alt="" /><span className="brand-name">NewFac</span></span>
}

function usePreference(key, initial) {
  const name = 'newfac.' + key
  const [value, set] = useState(() => {
    try {
      const saved = localStorage.getItem(name)
      return saved === null ? initial : JSON.parse(saved)
    } catch { return initial }
  })
  useEffect(() => {
    try { localStorage.setItem(name, JSON.stringify(value)) } catch { /* private browsing */ }
  }, [name, value])
  return [value, set]
}

const Site = createContext(null)
const apple = /Mac|iPhone|iPad/.test(navigator.platform)

function LanguageSwitch({ onSwitch }) {
  const { t, locale, switchLanguage } = useContext(Site)
  return <button className="locale-switch" lang={locale === 'en' ? 'zh-CN' : 'en'}
    aria-label={t.switchLanguage} title={t.switchLanguage}
    onClick={() => { onSwitch?.(); switchLanguage() }}>
    <Globe size={17} aria-hidden="true"/>{t.nextLanguage}
  </button>
}

function Header({ open }) {
  const { t, tools } = useContext(Site)
  const [menu, setMenu] = useState('')
  const [dark, setDark] = useState(document.documentElement.dataset.theme === 'dark')
  const header = useRef(null)
  const menuTrigger = useRef(null)
  const allTrigger = useRef(null)
  function toggleTheme(event) {
    const root = document.documentElement
    const { left, top, width, height } = event.currentTarget.getBoundingClientRect()
    const x = left + width / 2, y = top + height / 2
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
    root.style.setProperty('--theme-origin', `${x}px ${y}px`)
    root.style.setProperty('--theme-radius', radius + 'px')
    changeView('theme', () => {
      const theme = root.dataset.theme === 'dark' ? 'light' : 'dark'
      root.dataset.theme = theme
      try { localStorage.setItem('newfac.theme', theme) } catch { /* private browsing */ }
      setDark(theme === 'dark')
    })
  }
  useEffect(() => {
    function closeOutside(event) {
      if (!header.current.contains(event.target)) setMenu('')
    }
    function keys(event) {
      if (event.key === 'Escape' && menu) {
        if (menu === 'tools') allTrigger.current.focus()
        else menuTrigger.current.focus()
        setMenu('')
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        if (!document.querySelector('dialog[open], .lab-detail.presenting')) {
          setMenu('')
          open('search')
        }
      }
    }
    document.addEventListener('pointerdown', closeOutside)
    document.addEventListener('focusin', closeOutside)
    document.addEventListener('keydown', keys)
    return () => {
      document.removeEventListener('pointerdown', closeOutside)
      document.removeEventListener('focusin', closeOutside)
      document.removeEventListener('keydown', keys)
    }
  }, [open, menu])

  const show = (id) => {
    if (menu) (menu === 'tools' ? allTrigger : menuTrigger).current.focus()
    setMenu('')
    open(id)
  }
  return <header ref={header}>
    <div className="topbar">
      <a className="home" href="#top" onClick={() => setMenu('')}><Brand /></a>
      <nav className="desktop-nav" aria-label={t.mainNav}>
        <button ref={allTrigger} className="tool-nav" onClick={() => setMenu(menu === 'tools' ? '' : 'tools')}
          aria-expanded={menu === 'tools'} aria-controls="all-links">{t.all} <ChevronDown size={15} /></button>
        <div id="all-links" className="popover" hidden={menu !== 'tools'}>
          {tools.map(tool => <button key={tool.id} onClick={() => show(tool.id)}>
            <img src={'/' + tool.id + '.svg'} alt="" />{tool.name}
          </button>)}
          <a href="#tools" onClick={() => setMenu('')}>{t.viewAll} <ArrowDown size={16} /></a>
        </div>
        <button onClick={() => show('myTools')} aria-haspopup="dialog">{t.myTools}</button>
      </nav>
      <div className="header-actions">
        <button className="search-trigger" aria-label={t.search} onClick={() => show('search')}>
          <Search size={17} /><span>{t.search}</span><kbd>{apple ? '⌘ K' : 'Ctrl K'}</kbd>
        </button>
        <LanguageSwitch onSwitch={() => setMenu('')} />
        <button className="icon theme" aria-label={dark ? t.light : t.dark} onClick={toggleTheme}>
          {dark ? <Sun /> : <Moon />}
        </button>
        <button ref={menuTrigger} className="icon menu" aria-label={t.menu} aria-expanded={menu === 'nav'}
          aria-controls="mobile-links" onClick={() => setMenu(menu === 'nav' ? '' : 'nav')}>
          {menu === 'nav' ? <X /> : <Menu />}
        </button>
      </div>
      <nav id="mobile-links" className="popover mobile-nav" hidden={menu !== 'nav'} aria-label={t.mobileNav}>
        <a href="#tools" onClick={() => setMenu('')}>{t.all}</a>
        <button onClick={() => show('myTools')} aria-haspopup="dialog">{t.myTools}</button>
      </nav>
    </div>
  </header>
}

function Hero({ paused, hidden }) {
  const { t, locale } = useContext(Site)
  const parts = locale === 'en' ? t.headline.split(/(\s+)/) : [...t.headline]
  const [entering, setEntering] = useState(!paused)
  return <section className="hero" aria-labelledby="headline">
    <ParticleField paused={paused || hidden} />
    <div className={entering ? 'intro entering' : 'intro'}>
      <h1 id="headline" aria-label={t.headline}>
        {parts.map((part, index) => part.trim() === '' ? part :
          <span aria-hidden="true" key={index} style={{ '--order': index }}>{part}</span>)}
      </h1>
      <p>{t.tagline}</p>
      <a className="pill primary explore" href="#tools"
        onAnimationEnd={event => { if (event.animationName === 'appear') setEntering(false) }}>
        {t.explore} <ArrowDown size={18} aria-hidden="true"/>
      </a>
    </div>
  </section>
}

function Directory({ open, favorites, favorite, paused }) {
  const { tools, t } = useContext(Site)
  const [preferList, setList] = usePreference('list', false)
  const canSwitch = tools.length > 4
  const list = canSwitch && preferList
  const directory = useRef(null)
  useLayoutEffect(() => {
    // A shared #tools URL can arrive before React has mounted the directory.
    if (location.hash === '#tools') directory.current.scrollIntoView({ behavior: 'instant' })
  }, [])
  useEffect(() => {
    const el = directory.current
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      el.classList.add('is-visible')
      observer.disconnect()
    })
    observer.observe(el.querySelector('.cards'))
    return () => observer.disconnect()
  }, [])

  function changeLayout(next) {
    if (list === next) return
    changeView('layout', () => setList(next))
  }

  function launch(event, id) {
    const cover = event.currentTarget.closest('.card').querySelector('.tool-scene')
    if (!cover) return open(id)
    changeView('cover', () => open(id), cover)
  }

  return <section ref={directory} className="directory wrap" id="tools" aria-labelledby="tool-heading">
    <div className="section-title">
      <h2 id="tool-heading">{t.all}</h2>
      {canSwitch && <div className="switcher" role="group" aria-label={t.layout}>
        <button aria-label={t.grid} aria-pressed={!list} onClick={() => changeLayout(false)}><LayoutGrid size={18}/></button>
        <button aria-label={t.list} aria-pressed={list} onClick={() => changeLayout(true)}><List size={20}/></button>
      </div>}
    </div>
    <div className={'cards' + (list ? ' list' : '')}>
      {tools.map((tool, index) => {
        const active = favorites.includes(tool.id)
        return <article key={tool.id} className={'card ' + tool.id}
          onAnimationEnd={e => { if (e.animationName === 'settle') e.currentTarget.dataset.revealed = '' }}
          style={{ '--order': index, '--card-name': 'tool-' + tool.id }}>
          {list ? <ToolArt id={tool.id} /> : <ToolScene id={tool.id} paused={paused} />}
          <div className="tool-label">
            <h3><button className="card-link" onClick={event => launch(event, tool.id)}>{tool.name}</button></h3>
            <p>{tool.description}</p>
          </div>
          {tool.id !== 'algorithms' && <button className="icon star" aria-label={active ? t.removeFavorite(tool.name) : t.addFavorite(tool.name)}
            aria-pressed={active} onClick={() => favorite(tool.id)}>
            <Star size={20} fill={active ? 'currentColor' : 'none'} />
          </button>}
          <ArrowUpRight className="arrow" size={23} aria-hidden="true" />
        </article>
      })}
    </div>
  </section>
}

function ToolLinks({ page, ids, open, remove }) {
  const { getTool, t, locale } = useContext(Site)
  const [query, setQuery] = useState('')
  const q = query.toLowerCase().trim().replaceAll(' ', '')
  const search = page === 'search'
  const matches = search && q ? findLessons(q) : []
  const items = ids.map(getTool).filter(Boolean).filter(tool =>
    tool.keywords.includes(q)
  )
  return <>
    {search && <div className="searchbox">
      <Search size={20} />
      <input type="search" autoFocus aria-label={t.search} placeholder={t.searchHint} value={query}
        onChange={e => setQuery(e.target.value)}
        onKeyDown={e => {
          if (e.key === 'Enter' && !e.nativeEvent.isComposing && (items.length || matches.length)) {
            e.preventDefault()
            if (items.length) open(items[0].id)
            else open('algorithms', matches[0])
          }
        }} />
    </div>}
    {items.length || matches.length ? <div className="links">
      {items.map(tool => <div key={tool.id}>
        <button onClick={() => open(tool.id)}>
          <img src={'/' + tool.id + '.svg'} alt="" />
          <span>{tool.name}<small>{tool.description}</small></span>
          {page !== 'favorites' && <ArrowUpRight size={18}/>}
        </button>
        {page === 'favorites' && <button className="icon star" aria-label={t.removeFavorite(tool.name)} aria-pressed="true"
          onClick={() => remove(tool.id)}><Star size={19} fill="currentColor" /></button>}
      </div>)}
      {matches.map(lesson => {
        const Icon = lesson.icon ?? Code2
        return <div key={lesson.id}>
          <button className="lesson-link" onClick={() => open('algorithms', lesson)}>
            <Icon size={23}/><span>{lesson.title[locale]}<small>{getTool('algorithms').name}</small></span>
            <ArrowUpRight size={18}/>
          </button>
        </div>
      })}
      {page === 'recent' && <button className="clear" onClick={() => remove()}>{t.clear}</button>}
    </div> : <div className="empty">
      {search ? <><Search />{t.noMatches}</> :
        page === 'recent' ? <><History />{t.noHistory}</> :
        <><Star />{t.noFavorites}</>}
      {!search && <a className="pill primary" href="#tools" onClick={() => open('')}>{t.browse} <ArrowRight size={17}/></a>}
    </div>}
  </>
}

function MyTools({ open, favorites, favorite, recent, clear }) {
  const { t } = useContext(Site)
  const [view, setView] = useState(favorites.length || !recent.length ? 'favorites' : 'recent')
  const activeButton = useRef(null)

  // Both actions remove the focused control from the dialog.
  function remove(id) {
    activeButton.current.focus({ preventScroll: true })
    if (view === 'favorites') favorite(id)
    else clear()
  }

  return <>
    <div className="collection-switch" role="group" aria-label={t.myTools}>
      {['favorites', 'recent'].map(id =>
        <button key={id} ref={view === id ? activeButton : null}
          aria-pressed={view === id} onClick={() => setView(id)}>{t[id]}</button>
      )}
    </div>
    <ToolLinks page={view} ids={view === 'favorites' ? favorites : recent} open={open} remove={remove}/>
  </>
}

function Panel({ page, open, favorites, favorite, recent, clear }) {
  const { t, locale, tools, getTool } = useContext(Site)
  const dialog = useRef(null)
  const tool = getTool(page)
  useLayoutEffect(() => {
    const el = dialog.current
    el.showModal()
    // Native autofocus gives way to the search field when opening via shortcut.
    el.querySelector('input[type=search]')?.focus()
    return () => el.close()
  }, [])
  return <dialog aria-labelledby="panel-title" ref={dialog} onCancel={() => open('')}
    onClick={e => { if (e.target === e.currentTarget) open('') }}>
    <div className="panel">
      <div className="panel-heading">
        {tool && <img width="38" src={'/' + page + '.svg'} alt="" />}
        <h2 id="panel-title">{tool?.name ?? t[page]}</h2>
        <button className="icon close" aria-label={t.close} onClick={() => open('')}><X /></button>
      </div>
      {tool && <ToolPanel tool={tool} locale={locale} />}
      {page === 'guide' && <div className="guide">
        {tools.map(item => <section key={item.id}>
          <h3><button onClick={() => open(item.id)}>{item.name} <ArrowUpRight size={17}/></button></h3>
          <p>{item.guide}</p>
        </section>)}
        <p>{t.privacy}</p>
        <small>{t.fontCredit}</small>
      </div>}
      {page === 'myTools' && <MyTools {...{ open, favorites, favorite, recent, clear }}/>}
      {page === 'search' && <ToolLinks page={page} open={open} ids={tools.map(tool => tool.id)}/>}
    </div>
  </dialog>
}

function App() {
  const [preference, setLocale] = usePreference('locale', 'en')
  const locale = preference === 'zh' ? 'zh' : 'en'
  const t = strings[locale]
  const tools = toolsByLocale[locale]
  const getTool = id => tools.find(tool => tool.id === id)
  const [panel, setPanel] = useState('')
  const [hash, setHash] = useState(location.hash)
  const lab = hash === '#algorithms' || hash.startsWith('#algorithms/')
  const lesson = lab && lessons.find(item => lessonHash(item) === hash)
  const title = lab ? lesson?.title[locale] ?? getTool('algorithms').name : t.headline
  useLayoutEffect(() => {
    document.documentElement.lang = t.lang
    document.title = 'NewFac · ' + title
    document.querySelector('meta[name="description"]').content = t.description
  }, [t, title])

  useEffect(() => {
    function navigate() {
      const target = location.hash
      function update() {
        setHash(target)
        setPanel('')
      }
      if (lab || target.startsWith('#algorithms')) changeView('page', update)
      else update()
    }
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [lab])
  const [favorites, setFavorites] = usePreference('favorites', [])
  const [recent, setRecent] = usePreference('recent', [])
  const [paused, setPaused] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    const query = matchMedia('(prefers-reduced-motion: reduce)')
    const change = () => setPaused(query.matches)
    query.addEventListener('change', change)
    return () => query.removeEventListener('change', change)
  }, [])
  function favorite(id) {
    setFavorites(prev => prev.includes(id) ? prev.filter(x => x !== id) : [id, ...prev])
  }
  function open(id, item) {
    if (getTool(id) && id !== panel) setRecent(prev => [id, ...prev.filter(x => x !== id)])
    if (id === 'algorithms') {
      const target = item ? lessonHash(item) : '#algorithms'
      setPanel('')
      if (hash === target) return
      history.pushState({ from: hash }, '', target)
      setHash(target)
      return
    }
    setPanel(id)
  }
  function backFromLab() {
    const target = lesson ? '#algorithms' : '#tools'
    // Direct links have no parent page in this tab.
    if (history.state?.from === target) return history.back()
    history.replaceState(null, '', target)
    changeView('page', () => setHash(target))
  }
  const switchLanguage = () => changeView('language', () => setLocale(current => current === 'zh' ? 'en' : 'zh'))
  return <Site.Provider value={{ t, locale, tools, getTool, switchLanguage }}>
    <div data-motion={paused ? 'off' : 'on'}>
      {!lab && <a className="skip" href="#tools">{t.skip}</a>}
      <Header open={open} />
      {lab ? <Lab name={getTool('algorithms').name} lesson={lesson} locale={locale} paused={paused || !!panel}
        onSelect={item => changeView('page', () => open('algorithms', item))} onBack={backFromLab}/> :
        <main>
          <Hero paused={paused} hidden={!!panel} />
          <Directory open={open} favorites={favorites} favorite={favorite} paused={paused || !!panel} />
        </main>}
      <footer className="wrap">
        <span>© {new Date().getFullYear()} NewFac</span>
        <button onClick={() => open('guide')} aria-haspopup="dialog">{t.guide}</button>
        <a href="#top" onClick={lab ? event => { event.preventDefault(); window.scrollTo(0, 0) } : undefined}>
          {t.top} <ArrowUp size={16}/>
        </a>
      </footer>
      {panel && <Panel key={panel} page={panel} open={open} favorites={favorites} favorite={favorite}
        recent={recent} clear={() => setRecent([])}/>}
    </div>
  </Site.Provider>
}

createRoot(document.getElementById('root')).render(<StrictMode><App /></StrictMode>)
