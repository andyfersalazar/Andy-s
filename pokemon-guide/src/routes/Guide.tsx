import { useEffect, useState } from 'preact/hooks'
import { CHAPTERS, GLOSSARY, type Block } from '../data/guide'
import { load, save } from '../lib/storage'
import { TopBar } from '../components/TopBar'
import { Header } from '../components/ui'
import { Icon } from '../components/Icon'

const readSet = () => new Set(load<string[]>('read', []))

export default function Guide({ chapter }: { chapter?: string }) {
  const ch = CHAPTERS.find((c) => c.id === chapter)
  return ch ? <Chapter id={ch.id} /> : <Index />
}

function Index() {
  const read = readSet()
  const [q, setQ] = useState('')
  const gl = GLOSSARY.filter(([t, d]) => !q || (t + d).toLowerCase().includes(q.toLowerCase()))
  return (
    <>
      <TopBar />
      <div class="page">
        <h1 class="h-display">La <em>guía</em></h1>
        <p class="lede">Diez capítulos breves, del primer sobre a tu estrategia de inversión. Unos 45 minutos en total.</p>
        <div style="display:flex;align-items:center;gap:12px;margin-bottom:14px">
          <div class="progress" style="flex:1"><i style={{ width: `${(read.size / CHAPTERS.length) * 100}%` }} /></div>
          <span class="label num">{read.size}/{CHAPTERS.length}</span>
        </div>
        <div class="card list">
          {CHAPTERS.map((c, i) => (
            <a key={c.id} href={`#/guia/${c.id}`} class={`li press chapter-li tile${read.has(c.id) ? ' done' : ''}`} style={{ '--i': i }}>
              <span class="n">{read.has(c.id) ? <Icon n="check" s={16} w={2.4} /> : c.n}</span>
              <div class="grow"><div class="t">{c.title}</div><div class="s">{c.kicker}</div><div class="s faint" style="margin-top:2px">{c.level} · {c.min} min</div></div>
              <Icon n="chev" s={18} class="chev" />
            </a>
          ))}
        </div>

        <section class="sec">
          <div class="sec-h"><h2>Glosario</h2><span class="label">{GLOSSARY.length} términos</span></div>
          <label class="search" style="margin-bottom:12px"><Icon n="search" s={18} /><input type="search" placeholder="Busca un término (EV, SIR, OOP…)" value={q} onInput={(e) => setQ((e.target as HTMLInputElement).value)} aria-label="Buscar en el glosario" /></label>
          <div class="card list">
            {gl.map(([t, d]) => <div key={t} class="li" style="display:block"><div class="t">{t}</div><div class="s" style="font-size:13.5px">{d}</div></div>)}
            {!gl.length ? <div class="li muted">Sin coincidencias.</div> : null}
          </div>
        </section>
      </div>
    </>
  )
}

function Chapter({ id }: { id: string }) {
  const i = CHAPTERS.findIndex((c) => c.id === id)
  const ch = CHAPTERS[i]
  const next = CHAPTERS[i + 1]
  const [prog, setProg] = useState(0)
  useEffect(() => {
    let raf = 0
    const on = () => {
      if (raf) return
      raf = requestAnimationFrame(() => {
        raf = 0
        const h = document.documentElement.scrollHeight - innerHeight
        const p = h > 0 ? Math.min(1, scrollY / h) : 1
        setProg(p)
        if (p > 0.85) { const r = readSet(); if (!r.has(id)) { r.add(id); save('read', [...r]) } }
      })
    }
    on()
    addEventListener('scroll', on, { passive: true })
    return () => removeEventListener('scroll', on)
  }, [id])
  return (
    <>
      <Header title={`${ch.n}. ${ch.title}`} backTo="#/guia" />
      <div style="position:sticky;top:calc(env(safe-area-inset-top,0px) + 60px);z-index:19;height:2px;margin-top:-2px"><div class="progress" style="height:2px;border-radius:0;background:transparent"><i style={{ width: `${prog * 100}%`, transition: 'none' }} /></div></div>
      <article class="page">
        <div class="label" style="margin-top:8px">Capítulo {ch.n} · {ch.level} · {ch.min} min de lectura</div>
        <h1 class="h-display" style="font-size:36px">{ch.title}</h1>
        <p class="lede">{ch.kicker}</p>
        <div class="prose">{ch.blocks.map((b, k) => <BlockView key={k} b={b} />)}</div>
        {next ? (
          <a href={`#/guia/${next.id}`} class="card pad press" style="display:flex;align-items:center;gap:12px;margin-top:28px">
            <div class="grow"><div class="label">Siguiente capítulo</div><b style="font-size:16px">{next.n}. {next.title}</b></div>
            <Icon n="chev" s={20} />
          </a>
        ) : (
          <a href="#/portafolio" class="card pad press" style="display:flex;align-items:center;gap:12px;margin-top:28px">
            <div class="grow"><div class="label">Completaste la guía</div><b style="font-size:16px">Empieza tu portafolio</b></div>
            <Icon n="chev" s={20} />
          </a>
        )}
      </article>
    </>
  )
}

function BlockView({ b }: { b: Block }) {
  switch (b.t) {
    case 'p': return <p>{b.x}</p>
    case 'h': return <h3>{b.x}</h3>
    case 'list': return <ul>{b.x.map((x) => <li key={x}>{x}</li>)}</ul>
    case 'tip': return <div class="callout tip"><Icon n="bulb" s={18} /><span>{b.x}</span></div>
    case 'warn': return <div class="callout warn"><Icon n="alert" s={18} /><span>{b.x}</span></div>
    case 'steps': return <div class="steps">{b.x.map(([t, d]) => <div class="step" key={t}><div><b>{t}</b><p>{d}</p></div></div>)}</div>
    case 'table': return (
      <div class="tbl-wrap"><table class="t"><thead><tr>{b.head.map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>{b.rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} style={j === 0 ? 'font-weight:600;color:var(--ink)' : ''}>{c}</td>)}</tr>)}</tbody></table></div>
    )
    case 'cta': return <a href={b.to} class="btn ghost block" style="margin:6px 0 18px">{b.label}<Icon n="chev" s={17} /></a>
  }
}
