// AI ROP (AiROP) ulanishi: integratsiya API kaliti. Kalit bir marta ko'rsatiladi; AiROP «Ulash» sahifasiga qo'yiladi.
import React, { useEffect, useState } from 'react'
import { api } from '../../lib/apiClient'
import { useT } from '../i18n'

export default function IntegrationsAirop({ onStatus }) {
  const t = useT()
  const [keys, setKeys] = useState(null)
  const [fresh, setFresh] = useState(null)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const load = async () => {
    try { const r = await api.get('/settings/api-keys'); setKeys(r || []); onStatus?.((r || []).length > 0) } catch (e) { setErr(e?.message || t('Xatolik yuz berdi')) }
  }
  useEffect(() => { load() }, []) // eslint-disable-line
  const create = async () => {
    setBusy(true); setErr('')
    try { const r = await api.post('/settings/api-keys', { name: 'AI ROP' }); setFresh(r); await load() } catch (e) { setErr(e?.message || t('Xatolik yuz berdi')) } finally { setBusy(false) }
  }
  const revoke = async (id) => {
    if (!window.confirm(t("Kalit o'chirilsinmi? Shu kalit bilan ishlayotgan AI ROP ulanishi to'xtaydi."))) return
    await api.del(`/settings/api-keys/${id}`).catch(() => null); if (fresh?.id === id) setFresh(null); load()
  }
  const fmt = (s) => (s ? new Date(s).toLocaleString('uz-UZ') : '—')
  return (
    <div>
      <p className="ac-muted" style={{ fontSize: 14, marginTop: 0 }}>
        {t("AI ROP — kompyuteringizda ishlaydigan sotuv bo'limi rahbari: voronka, chat va qo'ng'iroqlarni tahlil qiladi, menejerlarga vazifa va izoh yozadi. Ulash uchun kalit yarating va uni AI ROP «Ulash» sahifasiga qo'ying.")}
      </p>
      {fresh && (
        <div className="ac-set-ok" style={{ padding: 12, borderRadius: 6, background: 'rgba(76,175,80,.1)', marginBottom: 14 }}>
          <div style={{ fontWeight: 700, marginBottom: 6 }}>{t("Yangi kalit (faqat hozir ko'rinadi):")}</div>
          <div style={{ display: 'flex', gap: 8 }}>
            <input className="ac-input" readOnly value={fresh.key} onFocus={(e) => e.target.select()} style={{ fontFamily: 'monospace' }} />
            <button className="ac-btn" onClick={() => navigator.clipboard?.writeText(fresh.key)}>{t('Nusxalash')}</button>
          </div>
        </div>
      )}
      {keys && keys.length > 0 && (
        <table className="ac-table" style={{ marginBottom: 14 }}>
          <thead><tr><th>{t('Nomi')}</th><th>{t('Yaratilgan')}</th><th>{t('Oxirgi ishlatilgan')}</th><th /></tr></thead>
          <tbody>{keys.map((k) => (
            <tr key={k.id}><td>{k.name}</td><td>{fmt(k.createdAt)}</td><td>{fmt(k.lastUsedAt)}</td>
              <td><a className="ac-link" onClick={() => revoke(k.id)}>{t("O'chirish")}</a></td></tr>
          ))}</tbody>
        </table>
      )}
      {err && <div className="ac-set-err" style={{ marginBottom: 10 }}>{err}</div>}
      <a className="ac-btn ac-btn--blue" href="/airop" style={{ marginRight: 8 }}>{t('Bir bosishda ulash va ochish')}</a>
      <button className="ac-btn" disabled={busy} onClick={create}>{t('Kalit yaratish (qo\'lda)')}</button>
    </div>
  )
}
