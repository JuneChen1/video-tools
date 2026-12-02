import { memo, useMemo } from 'react'
import { useI18n } from '../i18n'
import { canShareFiles, isTouchDevice, toFiles, type NamedBlob } from '../utils/share'

/**
 * 放在結果下方的說明：手機請點「分享」才存得進相簿。
 * 只在觸控裝置且支援分享（也就是真的有那個按鈕）時顯示，桌機不顯示。
 * items 沒變就不重算（呼叫端要保持 items 穩定，例如用 useMemo）
 */
function ShareHint({ items }: { items: NamedBlob[] }) {
  const { m } = useI18n()
  const show = useMemo(() => isTouchDevice() && canShareFiles(toFiles(items)), [items])
  if (!show) return null
  return <p className="hint">{m.common.shareHint}</p>
}

export default memo(ShareHint)
