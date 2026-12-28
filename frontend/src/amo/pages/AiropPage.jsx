// AI ROP ga to'g'ridan-to'g'ri o'tish. AI ROP egasining kompyuterida ishlaydi (127.0.0.1:8766).
// /airop        -> AI ROP ochiladi (ulangan bo'lsa — boshqaruv, ulanmagan bo'lsa — shu CRM ga ruxsat so'rab qaytadi)
// /airop/ulash  -> «Ruxsat berish»: CRM kalit yaratadi, AI ROP ga faqat bir martalik kod uzatiladi (kalit brauzerga chiqmaydi)
import React, { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { api } from '../../lib/apiClient'
import { useT } from '../i18n'

export const AIROP_URL = 'http://127.0.0.1:8766'
const RET = /^http:\/\/(127\.0\.0\.1|localhost):(\d{2,5})\/kvant\/qaytish$/

export default function AiropPage() {
  const t = useT()
  const loc = useLocation()
  const q = new URLSearchParams(loc.search)
  const ulash = loc.pathname.startsWith('/airop/ulash')
  const ret = q.get('ret') || '', state = q.get('state') || ''
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => { if (!ulash) window.location.href = AIROP_URL + '/kvant/boshlash' }, [ulash])

  const approve = async () => {
    setBusy(true); setErr('')
    try { const r = await api.post('/settings/api-keys/airop-code', { ret, state }); window.location.href = r.redirect }
    catch (e) { setErr(e?.message || t('Xatolik yuz berdi')); setBusy(false) }
  }

  const box = { maxWidth: 520, margin: '72px auto', padding: 28, background: 'var(--ac-card, #fff)', borderRadius: 14, boxShadow: '0 10px 40px -18px rgba(0,0,0,.35)' }
  if (!ulash) {
    return (
      <div style={box}>
        <h2 style={{ margin: '0 0 8px' }}>{t('AI ROP ochilmoqda…')}</h2>
        <p style={{ margin: '0 0 16px', opacity: .75 }}>{t("AI ROP shu kompyuterda ishlaydi. Ochilmasa, Mac'dagi AI ROP xizmati yoqilganini tekshiring.")}</p>
        <a className="ac-btn ac-btn--blue" href={AIROP_URL + '/kvant/boshlash'}>{t('AI ROP ni ochish')}</a>
      </div>
    )
  }
  const okRet = RET.test(ret) && /^[A-Za-z0-9_-]{16,128}$/.test(state)
  return (
    <div style={box}>
      <h2 style={{ margin: '0 0 8px' }}>{t('AI ROP ni CRM ga ulash')}</h2>
      {okRet ? (
        <>
          <p style={{ margin: '0 0 6px' }}>{t("Shu kompyuterdagi AI ROP CRM ma'lumotlarini o'qiydi va nazorat uchun vazifa, izoh, bosqich va mas'ul yozadi. Mijozlarga xabar yubormaydi.")}</p>
          <p style={{ margin: '0 0 18px', opacity: .7, fontSize: 13 }}>{t("AI ROP uchun yangi kalit yaratiladi; eski AI ROP kaliti bekor bo'ladi.")}</p>
          {err && <p style={{ color: '#d23b3b', margin: '0 0 12px' }}>{err}</p>}
          <button className="ac-btn ac-btn--blue" disabled={busy} onClick={approve}>{busy ? t('Ulanmoqda…') : t('Ruxsat berish va ulash')}</button>
        </>
      ) : <p style={{ color: '#d23b3b' }}>{t("Havola noto'g'ri. AI ROP ni chap menyudagi «AI ROP» tugmasidan oching.")}</p>}
    </div>
  )
}
