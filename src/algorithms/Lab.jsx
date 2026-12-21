import { useLayoutEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowUpRight, ChevronDown, Search } from 'lucide-react'
import Algorithms from './Algorithms'
import LabWave from './LabWave'
import LessonArt from './LessonArt'
import { labels } from './labels'
import { findLessons, lessonHash, topics } from './registry'
import './lab.css'

const pageSize = 20

export default function Lab({ lesson, locale, name, paused, onSelect, onBack }) {
  const t = labels[locale]
  const [query, setQuery] = useState('')
  const [topic, setTopic] = useState('')
  const [limit, setLimit] = useState(pageSize)
  const previous = useRef(null)
  const title = useRef(null)

  useLayoutEffect(() => {
    const position = !lesson && previous.current
    window.scrollTo({ top: position ? position.scrollY : 0, behavior: 'instant' })
    const entry = position && document.getElementById(position.id)
    const target = entry || title.current
    target.focus({ preventScroll: true })
  }, [lesson])

  const back = <button type="button" className="lab-back" onClick={onBack}>
    <ArrowLeft size={18} aria-hidden="true"/>{lesson ? t.back : t.tools}
  </button>

  if (lesson) return <main className="wrap lab-detail" key={lesson.id}>
    {back}
    <h1 ref={title} tabIndex={-1} id="lab-title">{lesson.title[locale]}</h1>
    <Algorithms lesson={lesson} locale={locale} paused={paused}/>
  </main>

  const matches = findLessons(query, topic)
  function filter(text, category) {
    setQuery(text)
    setTopic(category)
    setLimit(pageSize)
    previous.current = null
  }
  function select(event, item) {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    previous.current = { scrollY: window.scrollY, id: event.currentTarget.id }
    onSelect(item)
  }
  return <main className="wrap lab-index">
    {back}
    <div className="lab-intro">
      <h1 ref={title} tabIndex={-1} id="lab-title">{name}</h1>
      <p>{t.intro}</p>
      <LabWave paused={paused}/>
    </div>
    <div className="lab-filters">
      <h2 aria-live="polite">{t.count(matches.length)}</h2>
      <label className="lab-topic">
        <select value={topic} aria-label={t.filter} onChange={event => filter(query, event.target.value)}>
          <option value="">{t.allTopics}</option>
          {topics.map(item => <option key={item.en} value={item.en}>{item[locale]}</option>)}
        </select>
        <ChevronDown size={16} aria-hidden="true"/>
      </label>
      <div className="searchbox">
        <Search size={18} aria-hidden="true"/>
        <input type="search" value={query} placeholder={t.search} aria-label={t.search}
          onChange={event => filter(event.target.value, topic)}/>
      </div>
    </div>
    <div className="experiment-list">
      {matches.slice(0, limit).map(item =>
        <a className="experiment-link" key={item.id} id={'experiment-' + item.id}
          href={lessonHash(item)} onClick={event => select(event, item)}>
          <LessonArt id={item.id}/>
          <span>{item.topic[locale]}</span>
          <h3>{item.title[locale]}<ArrowUpRight size={23} aria-hidden="true"/></h3>
          {item.summary && <p>{item.summary[locale]}</p>}
        </a>
      )}
    </div>
    {matches.length > limit && <button className="pill secondary" onClick={() => setLimit(limit + pageSize)}>
      {t.showMore}<ChevronDown size={16}/>
    </button>}
    {!matches.length && <div className="lab-empty">
      <p>{t.empty}</p>
      <button onClick={() => filter('', '')}>{t.clearFilters}</button>
    </div>}
  </main>
}
