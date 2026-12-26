// «Telegram bot: @umbusinessbot» — diagnostika arizasini ko'rish/tahrirlash. Xabar zanjirlari endi «Botlar ro'yxati»dagi oddiy Salesbot'lar.
// Sozlama CRM'da saqlanadi (/crm/kitob-bot), bot uni o'qiydi va statistikani shu yerga yuboradi.
import React, { useState } from 'react'
import { createPortal } from 'react-dom'
import { api } from '../lib/apiClient'
import { useApi } from '../lib/useApi'
import { Ico } from './AmoIcons'
import { useT } from './i18n'
import { bars, mmss, PhotoMsg } from './tgMedia'

const STALE_MS = 30 * 60 * 1000
const clone = (o) => JSON.parse(JSON.stringify(o))
const errMsg = (e) => e?.data?.message || e?.message || 'Xatolik'

const slug = (s) => String(s || '').toLowerCase().replace(/[^a-z]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 30)
function newKey(q, existing) {
  const base = slug(q)
  if (base && !existing.includes(base)) return base
  let n = existing.length + 1
  while (existing.includes(`savol_${n}`)) n++
  return `savol_${n}`
}
const move = (arr, i, d) => {
  const j = i + d
  if (j < 0 || j >= arr.length) return arr
  const a = arr.slice(); [a[i], a[j]] = [a[j], a[i]]
  return a
}

function Shell({ title, onClose, onSave, busy, err, canEdit, children }) {
  const t = useT()
  return createPortal(
    <div className="ac-bb ac-kb-modal">
      <div className="ac-bb__head">
        <span className="ac-kb-modal__title">{title}</span>
        <span className="grow" />
        {err && <span className="ac-bb__err">{err}</span>}
        <button className="ac-bb__cancel" onClick={onClose}>{t('Bekor qilish')}</button>
        {canEdit && <button className="ac-btn ac-btn--blue" disabled={busy} onClick={onSave}>{t('Saqlash')}</button>}
        <button className="ac-bb__close" onClick={onClose}><Ico name="close" size={16} /></button>
      </div>
      <div className="ac-kb-modal__body">{children}</div>
    </div>,
    document.body,
  )
}

function Bubble({ text, button, tur = 'matn', media }) {
  const dur = media ? mmss(media.davomiylik) : '0:00'
  return (
    <div className="ac-kb-tg">
      {tur === 'video' ? (
        <div className="ac-kb-vnote"><span className="ac-kb-vnote__play" /><span className="ac-kb-vnote__dur">{dur}</span></div>
      ) : tur === 'photo' ? (
        <PhotoMsg media={media} caption={text} />
      ) : tur === 'audio' ? (
        <div className="ac-bb-pv-bot ac-kb-voice">
          <div className="ac-kb-voice__row">
            <span className="ac-kb-voice__btn"><span className="ac-kb-voice__tri" /></span>
            <span className="ac-kb-voice__wave">{bars(media?.id).map((v, i) => <i key={i} style={{ height: `${v}%` }} />)}</span>
            <span className="ac-kb-voice__dur">{dur}</span>
          </div>
          {text ? <div className="ac-kb-voice__cap">{text}</div> : null}
        </div>
      ) : (
        <div className="ac-bb-pv-bot">{text || '…'}</div>
      )}
      {button && <div className="ac-kb-tg__btn">{button}</div>}
    </div>
  )
}

function ArizaEditor({ config, stats, canEdit, onClose, onSaved }) {
  const t = useT()
  const [cfg, setCfg] = useState(() => clone(config))
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const a = cfg.ariza
  const setA = (p) => setCfg((c) => ({ ...c, ariza: { ...c.ariza, ...p } }))
  const setQ = (i, p) => setA({ savollar: a.savollar.map((q, j) => (j === i ? { ...q, ...p } : q)) })
  const save = async () => {
    setBusy(true); setErr('')
    try { await api.put('/crm/kitob-bot/config', cfg); onSaved() } catch (e) { setErr(errMsg(e)) } finally { setBusy(false) }
  }
  const dis = !canEdit
  return (
    <Shell title={t('Diagnostika arizasi')} onClose={onClose} onSave={save} busy={busy} err={err} canEdit={canEdit}>
      <div className="ac-kb-cols">
        <div className="ac-kb-main">
          <label className="ac-bb-check"><input type="checkbox" className="ac-check" checked={a.faol} disabled={dis} onChange={(e) => setA({ faol: e.target.checked })} /> {t('Faol')}</label>
          <label className="ac-kb-f"><span>{t('Kirish matni')} ({a.kirish.length}/1000)</span><textarea className="ac-input ac-kb-ta" rows={4} value={a.kirish} disabled={dis} onChange={(e) => setA({ kirish: e.target.value })} /></label>
          <div className="ac-kb-line">
            {a.savollar.map((q, i) => (
              <div key={i} className="ac-kb-step on">
                <div className="ac-kb-step__dot" />
                <div className="ac-kb-step__head">
                  <b>{i + 1}-{t('savol')}</b><span className="ac-muted">{q.k}</span><span className="grow" />
                  {canEdit && (
                    <span className="ac-kb-step__tools">
                      <button disabled={i === 0} onClick={() => setA({ savollar: move(a.savollar, i, -1) })}><Ico name="chevronDown" size={12} style={{ transform: 'rotate(180deg)' }} /></button>
                      <button disabled={i === a.savollar.length - 1} onClick={() => setA({ savollar: move(a.savollar, i, 1) })}><Ico name="chevronDown" size={12} /></button>
                      <button disabled={a.savollar.length <= 1} onClick={() => setA({ savollar: a.savollar.filter((_, j) => j !== i) })}><Ico name="trash" size={12} /></button>
                    </span>
                  )}
                </div>
                <textarea className="ac-input ac-kb-ta" rows={2} value={q.q} disabled={dis} onChange={(e) => setQ(i, { q: e.target.value })} />
                <label className="ac-kb-f"><span>{t('Variantlar (har biri alohida qatorda, ixtiyoriy)')}</span>
                  <textarea className="ac-input ac-kb-ta" rows={3} value={(q.opts || []).join('\n')} disabled={dis} onChange={(e) => setQ(i, { opts: e.target.value.split('\n') })} />
                </label>
                <label className="ac-bb-check"><input type="checkbox" className="ac-check" checked={!!q.tel} disabled={dis} onChange={(e) => setQ(i, { tel: e.target.checked })} /> {t("Telefon so'raladi (kontakt tugmasi)")}</label>
              </div>
            ))}
            {canEdit && a.savollar.length < 12 && (
              <a className="ac-bb-add ac-kb-addmsg" onClick={() => setA({ savollar: [...a.savollar, { k: newKey('', a.savollar.map((q) => q.k)), q: '' }] })}>+ {t("Savol qo'shish")}</a>
            )}
          </div>
          <label className="ac-kb-f"><span>{t('Tasdiq matni')} ({a.tasdiq.length}/1500)</span><textarea className="ac-input ac-kb-ta" rows={4} value={a.tasdiq} disabled={dis} onChange={(e) => setA({ tasdiq: e.target.value })} /></label>
        </div>
        <div className="ac-kb-side">
          <div className="ac-bb-cap">{t('Telegramda ko\'rinishi')}</div>
          <Bubble text={a.kirish} />
          {a.savollar.map((q, i) => (
            <div key={i}><Bubble text={q.q} button={q.tel ? t('Kontaktni yuborish') : (q.opts || []).filter(Boolean).join(' · ') || null} /></div>
          ))}
          <Bubble text={a.tasdiq} />
        </div>
      </div>
    </Shell>
  )
}

export default function KitobBotSection({ canEdit }) {
  const t = useT()
  const { data, reload } = useApi(() => api.get('/crm/kitob-bot').catch(() => null), [], 'kitob-bot')
  const [edit, setEdit] = useState(null) // { type: 'z', index } | { type: 'ariza' }
  const [saving, setSaving] = useState(false)
  const cfg = data?.config
  const stats = data?.stats
  const upd = data?.statsUpdatedAt
  const stale = !stats || !upd || Date.now() - new Date(upd).getTime() > STALE_MS
  const fmt = (iso) => (iso ? new Date(iso).toLocaleString('uz-UZ', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—')

  const toggle = async (patch) => {
    if (saving || !cfg) return
    setSaving(true)
    try { await api.put('/crm/kitob-bot/config', patch(clone(cfg))) } catch (e) { window.alert(errMsg(e)) }
    setSaving(false); reload()
  }
  const closeEd = (changed) => { setEdit(null); if (changed) reload() }
  const zs = (id) => stats?.zanjirlar?.[id] || {}

  return (
    <>
      <h2 className="ac-bots__h">{t('Telegram bot')}: @umbusinessbot</h2>
      <div className="ac-bots__card ac-kb-card">
        <div className="ac-bots__card-title">{t('Ariza sozlamalari')}</div>
        <p className="ac-bots__card-desc">
          {t("Bot mijozlarga avtomatik yuboradigan xabarlar. Matnni o'zgartirsangiz, bot keyingi yuborishda yangisini ishlatadi")}
          {' · '}{t('Oxirgi yangilanish')}: {fmt(upd)}
        </p>
        {cfg && stale && <div className="ac-kb-warn">{t('Bot statistikasi kelmayapti')}</div>}
        {!cfg ? (
          <div className="ac-muted ac-kb-empty">{data === null ? <div className="ac-spinner" style={{ margin: 10 }} /> : t("Bot hali ulanmagan — bot ishga tushganda matnlar shu yerda paydo bo'ladi")}</div>
        ) : (
          <table className="ac-table ac-bots__table ac-kb-table">
            <thead>
              <tr>
                <th>{t('bot§Nomi')}</th><th>{t('Trigger')}</th><th className="num">{t('Jami')}</th><th className="num">{t('Hozir zanjirda')}</th>
                <th className="num">{t('Diagnostikaga yozildi')}</th><th className="num">{t('Bloklagan')}</th><th />
              </tr>
            </thead>
            <tbody>
              <tr className={cfg.ariza.faol ? '' : 'off'}>
                <td data-l={t('bot§Nomi')}><a className="ac-bots__name" onClick={() => setEdit({ type: 'ariza' })}>{t('Diagnostika arizasi')}</a></td>
                <td data-l={t('Trigger')}><span className="ac-bots__chip">{t('Tugma bosilganda')}</span></td>
                <td className="num" data-l={t('Jami')}>{stats?.ariza?.jami ?? '—'}</td>
                <td className="num" data-l={t('Bugun')}>{stats?.ariza?.bugun != null ? `${stats.ariza.bugun} ${t('bugun')}` : '—'}</td>
                <td className="num" />
                <td className="num" />
                <td className="ac-bots__sw">{canEdit && <span className={`ac-switch ${cfg.ariza.faol ? 'on' : ''}`} title={t(cfg.ariza.faol ? 'bots§Faol' : "O'chirilgan")} onClick={() => toggle((c) => { c.ariza.faol = !cfg.ariza.faol; return c })} />}</td>
              </tr>
            </tbody>
          </table>
        )}
      </div>
      {cfg && edit?.type === 'ariza' && <ArizaEditor config={cfg} stats={stats?.ariza} canEdit={canEdit} onClose={() => closeEd(false)} onSaved={() => closeEd(true)} />}
    </>
  )
}
