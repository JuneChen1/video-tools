import { useCallback, useEffect, useRef, useState } from 'react'
import AnalyticsConsent from './components/AnalyticsConsent'
import GifTab from './features/GifTab'
import FrameTab from './features/FrameTab'
import TrimTab from './features/TrimTab'
import { useI18n, type Lang } from './i18n'
import type { Tool } from './analyticsEvents'
import './App.css'

const TAB_IDS = ['gif', 'trim', 'frame'] as const satisfies readonly Tool[]
type TabId = (typeof TAB_IDS)[number]

// 語言名稱固定用該語言自己的寫法，不隨介面語言變動
const LANGS: { id: Lang; label: string; htmlLang: string }[] = [
  { id: 'zh', label: '中文', htmlLang: 'zh-Hant' },
  { id: 'en', label: 'English', htmlLang: 'en' },
  { id: 'ja', label: '日本語', htmlLang: 'ja' },
]

function App() {
  const { lang, m, setLang } = useI18n()
  const [tab, setTab] = useState<TabId>('gif')
  // 哪個分頁正在處理影片。ffmpeg 一次只跑一個，另一個分頁要等它結束才能開始
  const [busyTool, setBusyTool] = useState<Tool | null>(null)
  const setGifBusy = useCallback((busy: boolean) => setBusyTool(busy ? 'gif' : null), [])
  const setTrimBusy = useCallback((busy: boolean) => setBusyTool(busy ? 'trim' : null), [])
  const mainRef = useRef<HTMLElement>(null)

  // 分頁只是用 hidden 藏起來，<video> 不會自己停；切換分頁時把被藏起來的影片暫停，避免背景繼續出聲
  useEffect(() => {
    for (const video of mainRef.current?.querySelectorAll('[hidden] video') ?? []) {
      ;(video as HTMLVideoElement).pause()
    }
  }, [tab])

  return (
    <main className="app" ref={mainRef}>
      <header className="app-head">
        <div className="head-title">
          <h1>{m.siteTitle}</h1>
          {/* 姊妹站：圖片工具箱，放在標題右側，開新分頁，不會丟失已選的檔案 */}
          <a className="other-tool" href="https://imagetools.junenaga.com/" target="_blank" rel="noopener">
            {m.otherTool} <span aria-hidden="true">↗</span>
          </a>
        </div>
        <select
          className="lang-select"
          value={lang}
          aria-label={m.langSwitchLabel}
          onChange={(e) => setLang(e.target.value as Lang)}
        >
          {/* 目前的語言只在收合時顯示，展開的清單只列其他語言 */}
          {LANGS.map((l) => (
            <option key={l.id} value={l.id} lang={l.htmlLang} hidden={l.id === lang}>
              {l.label}
            </option>
          ))}
        </select>
      </header>

      <p className="hint privacy">{m.privacy}</p>

      <nav className="tabs" role="tablist">
        {TAB_IDS.map((id) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            className={tab === id ? 'active' : ''}
            onClick={() => setTab(id)}
          >
            {m.tabs[id]}
          </button>
        ))}
      </nav>

      {/* 分頁都保持掛載，切換時不會丟失已選的影片與處理中的進度 */}
      <div hidden={tab !== 'gif'}>
        <GifTab otherBusy={busyTool === 'trim'} setBusy={setGifBusy} />
      </div>
      <div hidden={tab !== 'trim'}>
        <TrimTab otherBusy={busyTool === 'gif'} setBusy={setTrimBusy} />
      </div>
      {/* 擷取畫面用瀏覽器本身的影片播放，不經過 ffmpeg，所以不受「一次只跑一個」的限制 */}
      <div hidden={tab !== 'frame'}>
        <FrameTab />
      </div>

      <AnalyticsConsent />
    </main>
  )
}

export default App
