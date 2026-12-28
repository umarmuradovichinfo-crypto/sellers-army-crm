// amoCRM mavzusi: data-color-scheme="dark" (amoCRM "amo" skin) yoki yorug'.
import './palette.css'
import './base.css'
import './shell.css'

// amoCRM standarti — yorug' mavzu. Eski 'amo_theme' kaliti har yuklanishda 'dark' standartni saqlab qo'ygan,
// shuning uchun foydalanuvchining o'z tanlovi yangi kalitda saqlanadi (eski qiymat o'qilmaydi).
const KEY = 'amo_theme_v2'

export function getTheme() {
  try { return localStorage.getItem(KEY) || 'light' } catch { return 'light' }
}

// 'auto' — tizim mavzusi (prefers-color-scheme) bo'yicha, o'zgarsa darhol almashadi (amoCRM "auto")
const mq = typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null
let current = null
function paint(theme) {
  const dark = theme === 'dark' || (theme === 'auto' && (!mq || mq.matches))
  const root = document.documentElement
  if (dark) root.setAttribute('data-color-scheme', 'dark')
  else root.removeAttribute('data-color-scheme')
}
if (mq) mq.addEventListener?.('change', () => { if (current === 'auto') paint('auto') })

// save=false — faqat bo'yash (yuklanishda standartni saqlab qo'ymaslik uchun)
export function applyTheme(theme, save = true) {
  current = theme
  paint(theme)
  if (save) { try { localStorage.setItem(KEY, theme) } catch { /* */ } }
}
