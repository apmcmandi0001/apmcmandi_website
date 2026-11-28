import { useEffect, useState } from 'react'
import { fetchTraderNews } from '../trader/traderApi'

// =============================================================================
// News strip (website) — same look as the app's news on My Accounts:
//   dark teal strip · cyan tag · pulsing 📢 · moving text with ◆ between items.
//   "banner" news is shown as a still box with a cyan left border.
//   One strip per mandi of my accounts (only mandis that have news).
//   Refreshes every 5 minutes. Shows nothing if there is no news.
// =============================================================================

const TAG = { en: 'NEWS', hi: 'सूचना', mr: 'सूचना' }

const CSS = `
@keyframes dmNewsMove { from { transform: translateX(0) } to { transform: translateX(-50%) } }
@keyframes dmNewsPulse { 0%,100% { transform: scale(1); opacity: 1 } 50% { transform: scale(1.18); opacity: .75 } }
.dm-news { display: flex; align-items: stretch; height: 52px; margin: 10px 0; border-radius: 14px; overflow: hidden;
  background: linear-gradient(90deg, #04161a, #0b2a30 60%, #04161a); border: 1.5px solid #22d3ee; box-shadow: 0 4px 18px #0e749033; }
.dm-news-tag { display: flex; align-items: center; gap: 6px; padding: 0 12px; background: #22d3ee; color: #04161a;
  font-weight: 900; font-size: 13px; letter-spacing: .5px; white-space: nowrap; }
.dm-news-tag i { font-style: normal; font-size: 18px; display: inline-block; animation: dmNewsPulse 1.4s ease-in-out infinite; }
.dm-news-run { flex: 1; overflow: hidden; display: flex; align-items: center; }
.dm-news-track { display: inline-flex; white-space: nowrap; animation: dmNewsMove linear infinite; will-change: transform; }
.dm-news-run:hover .dm-news-track { animation-play-state: paused; }
.dm-news-track span { color: #e6fbff; font-weight: 700; font-size: 15.5px; padding-right: 26px; }
.dm-news-track b { color: #22d3ee; padding-right: 26px; }
.dm-news-banner { margin: 10px 0; padding: 12px 14px; border-radius: 12px; background: #0b2a30; color: #e6fbff;
  border-left: 5px solid #22d3ee; font-weight: 700; font-size: 15px; line-height: 1.4; }
.dm-news-banner small { display: block; color: #22d3ee; font-weight: 800; font-size: 11.5px; margin-bottom: 3px; letter-spacing: .4px; }
@media (prefers-reduced-motion: reduce) { .dm-news-track { animation: none } .dm-news-tag i { animation: none } }
`

export default function NewsStrip({ token, lang = 'hi' }) {
  const [list, setList] = useState([])

  useEffect(() => {
    let alive = true
    const load = () =>
      fetchTraderNews(token)
        .then((d) => alive && setList(d))
        .catch(() => {}) // no news strip if it can't load
    load()
    const timer = setInterval(load, 5 * 60000)
    return () => {
      alive = false
      clearInterval(timer)
    }
  }, [token])

  if (!list.length) return null
  const many = list.length > 1
  const tag = TAG[lang] || TAG.en

  return (
    <>
      <style>{CSS}</style>
      {list.map((m) => {
        const items = m.items || []
        const banners = items.filter((i) => i.style === 'banner')
        const tickers = items.filter((i) => i.style !== 'banner')
        const text = tickers.map((i) => String(i.body || '').trim()).filter(Boolean)
        // speed: about 70 px per second, whatever the length
        const secs = Math.max(12, Math.round(text.join(' ').length * 0.18))
        const run = (p) => text.flatMap((t, k) => [<span key={p + 't' + k}>{t}</span>, <b key={p + 'd' + k}>◆</b>])
        return (
          <div key={m.mandi_id}>
            {banners.map((b) => (
              <div key={b.id} className="dm-news-banner">
                <small>📢 {many ? `${tag} · ${m.mandi_name}` : tag}</small>
                {b.body}
              </div>
            ))}
            {text.length > 0 && (
              <div className="dm-news" role="marquee" aria-label={text.join(' · ')}>
                <div className="dm-news-tag">
                  <i>📢</i>
                  {many ? m.mandi_name : tag}
                </div>
                <div className="dm-news-run">
                  {/* the text is written twice so the loop has no gap */}
                  <div className="dm-news-track" style={{ animationDuration: `${secs}s` }}>
                    {run('a')}
                    {run('b')}
                  </div>
                </div>
              </div>
            )}
          </div>
        )
      })}
    </>
  )
}