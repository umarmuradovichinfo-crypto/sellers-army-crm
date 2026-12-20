// Profil → Xavfsizlik → «Двухфакторная аутентификация» (amoCRM): autentifikator ilovasi (TOTP) orqali kirishni himoyalash.
import React, { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { api } from '../../lib/apiClient'
import { useI18n } from '../i18n'

export default function TwoFaBlock() {
  const { t } = useI18n()
  const [on, setOn] = useState(null) // null — noma'lum
  const [setup, setSetup] = useState(null) // { secret, otpauth, qr }
  const [code, setCode] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [off, setOff] = useState(false) // o'chirish uchun kod maydoni ochiq

  useEffect(() => { api.get('/auth/2fa').then((r) => setOn(!!r.enabled)).catch(() => setOn(false)) }, [])

  const start = async () => {
    setBusy(true); setErr('')
    try {
      const r = await api.post('/auth/2fa/setup')
      const qr = await QRCode.toDataURL(r.otpauth, { width: 180, margin: 1 })
      setSetup({ ...r, qr }); setCode('')
    } catch (e) { setErr(e?.message || t('Xatolik')) } finally { setBusy(false) }
  }
  const run = async (path) => {
    if (!/^\d{6}$/.test(code)) return setErr(t('6 xonali kodni kiriting'))
    setBusy(true); setErr('')
    try {
      const r = await api.post(path, { code })
      setOn(!!r.enabled); setSetup(null); setOff(false); setCode('')
    } catch (e) { setErr(e?.data?.error === 'TOTP_INVALID' ? t("Kod noto'g'ri") : (e?.message || t('Xatolik'))); setCode('') } finally { setBusy(false) }
  }
  const codeInput = (
    <input className="ac-input ac-prof-2fa__code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="000000" value={code}
      onChange={(e) => { setCode(e.target.value.replace(/\D/g, '')); setErr('') }} onKeyDown={(e) => { if (e.key === 'Enter') run(on ? '/auth/2fa/disable' : '/auth/2fa/enable') }} />
  )

  if (on === null) return null
  return (
    <div className="ac-set-block">
      <h2 className="ac-set-block__title">{t('Ikki bosqichli kirish')}</h2>
      <div className="ac-set-block__desc">{t("Kirishda paroldan tashqari autentifikator ilovasidagi (Google Authenticator, Яндекс Ключ, Microsoft Authenticator) bir martalik kod so'raladi.")}</div>
      {on ? (
        <div className="ac-prof-2fa">
          <span className="ac-prof-cur">{t('Yoqilgan')}</span>
          {!off
            ? <button className="ac-prof-out" onClick={() => { setOff(true); setErr('') }}>{t("O'chirish")}</button>
            : <>{codeInput}<button className="ac-btn ac-btn--blue" disabled={busy} onClick={() => run('/auth/2fa/disable')}>{t("O'chirish")}</button>
              <button className="ac-prof-out" onClick={() => { setOff(false); setCode(''); setErr('') }}>{t('Bekor qilish')}</button></>}
        </div>
      ) : !setup ? (
        <div className="ac-prof-2fa"><button className="ac-btn ac-btn--blue" disabled={busy} onClick={start}>{t('Yoqish')}</button></div>
      ) : (
        <div className="ac-prof-2fa ac-prof-2fa--setup">
          <img className="ac-prof-2fa__qr" src={setup.qr} alt="QR" width={180} height={180} />
          <div className="ac-prof-2fa__steps">
            <div>{t('1. Ilovada QR-kodni skanerlang yoki kalitni qo‘lda kiriting:')}</div>
            <code className="ac-prof-2fa__secret">{setup.secret.replace(/(.{4})/g, '$1 ').trim()}</code>
            <div>{t('2. Ilova ko‘rsatgan 6 xonali kodni kiriting:')}</div>
            <div className="ac-prof-2fa">
              {codeInput}
              <button className="ac-btn ac-btn--blue" disabled={busy} onClick={() => run('/auth/2fa/enable')}>{t('Tasdiqlash')}</button>
              <button className="ac-prof-out" onClick={() => { setSetup(null); setCode(''); setErr('') }}>{t('Bekor qilish')}</button>
            </div>
          </div>
        </div>
      )}
      {err && <div className="ac-set-err" style={{ marginTop: 8 }}>{err}</div>}
    </div>
  )
}
