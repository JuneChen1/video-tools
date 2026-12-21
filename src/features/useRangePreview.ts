import { useCallback, useEffect, useState, type RefObject } from 'react'

interface Range {
  start: number
  /** null 代表播到影片結尾 */
  end: number | null
}

export interface RangePreview {
  active: boolean
  play: (start: number, end: number | null) => void
  /** 停止預覽並暫停影片；沒有在預覽時什麼都不做 */
  stop: () => void
}

/**
 * 用原始影片播放選取的範圍，到終點自動暫停。
 * 使用者自己按暫停或拖曳進度，就視為結束預覽，不再限制播放範圍。
 */
export function useRangePreview(videoRef: RefObject<HTMLVideoElement | null>): RangePreview {
  const [range, setRange] = useState<Range | null>(null)

  useEffect(() => {
    const video = videoRef.current
    if (!video || !range) return
    let frame = 0
    let done = false

    const finish = () => {
      done = true
      setRange(null)
    }
    const checkEnd = () => {
      if (done || range.end === null || video.currentTime < range.end) return
      finish()
      video.pause()
      video.currentTime = range.end
    }
    // timeupdate 一秒只有幾次，只靠它會超過終點才停，所以播放中逐幀檢查；
    // 分頁在背景時逐幀檢查會暫停，仍保留 timeupdate。
    // 播到影片結尾（end 為 null）沒有要抓的終點，靠 pause 事件結束，不用逐幀檢查
    const tick = () => {
      checkEnd()
      if (!done) frame = requestAnimationFrame(tick)
    }
    // pause 事件是排隊送出的：重新開始預覽時，前一次的暫停可能這時才到，影片其實已經在播
    const onPause = () => {
      if (video.paused) finish()
    }
    // 跳到起點的那次 seeking 不算；使用者拖曳到別處才算
    const onSeeking = () => {
      if (Math.abs(video.currentTime - range.start) > 0.3) finish()
    }

    video.addEventListener('timeupdate', checkEnd)
    video.addEventListener('pause', onPause)
    video.addEventListener('seeking', onSeeking)
    if (range.end !== null) frame = requestAnimationFrame(tick)
    return () => {
      done = true
      cancelAnimationFrame(frame)
      video.removeEventListener('timeupdate', checkEnd)
      video.removeEventListener('pause', onPause)
      video.removeEventListener('seeking', onSeeking)
    }
  }, [range, videoRef])

  const play = useCallback(
    (start: number, end: number | null) => {
      const video = videoRef.current
      if (!video) return
      video.currentTime = start
      setRange({ start, end })
      // 手機上影片多半在畫面外，捲到看得到的位置
      video.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
      video.play().catch(() => setRange(null))
    },
    [videoRef],
  )

  const stop = useCallback(() => {
    if (!range) return
    setRange(null)
    videoRef.current?.pause()
  }, [range, videoRef])

  return { active: range !== null, play, stop }
}
