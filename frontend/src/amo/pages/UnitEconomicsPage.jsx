// «Unit-ekonomika»: CRM'dagi jonli raqamlar (Kitob voronkasi + Mentorlik: diagnostika) + qo'lda kiritiladigan xarajatlar → P&L va KPI.
import React, { useEffect, useState } from 'react'
import { crmService } from '../../services/crm.service'
import { useApi } from '../../lib/useApi'
import { useAuth } from '../../context/AuthContext'
import TopBar from '../TopBar'
import { money } from '../format'
import { useT } from '../i18n'
import '../leads.css'
import './unitEconomics.css'

const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
// Toshkent (UTC+5) bo'yicha bugungi sana — brauzer mintaqasiga bog'liq emas
const tzNow = () => new Date(Date.now() + 5 * 3600000)
function monthRange(offset) {
  const n = tzNow()
  const y = n.getUTCFullYear(), m = n.getUTCMonth() + offset
  const p = (d) => d.toISOString().slice(0, 10)
  return { from: p(new Date(Date.UTC(y, m, 1))), to: p(new Date(Date.UTC(y, m + 1, 0))) }
}
const pct = (v) => (v == null ? '—' : `${(v * 100).toFixed(1)}%`)
const mny = (v) => (v == null ? '—' : money(v))
const neg = (v) => (v < 0 ? 'neg' : '')

const PRODS = [['kitob', 'Kitob'], ['bump', 'Bump (mashq daftari)'], ['oto1', 'OTO 1 (kodeks / mini kurs)'], ['oto2', 'OTO 2 (kurs)'], ['oto3', 'OTO 3 (bo\'lib to\'lash)']]

function Kpi({ label, value, hint }) {
  return <div className="ue-kpi" title={hint}><div className="ue-kpi__v">{value}</div><div className="ue-kpi__l">{label}</div></div>
}

function Row({ label, v, bold, sub, minus }) {
  return (
    <tr className={`${bold ? 'bold' : ''} ${sub ? 'sub' : ''}`}>
      <td>{label}</td>
      <td className={`num ${neg(v)}`}>{minus && v ? '−' : ''}{money(minus ? Math.abs(v) : v)}</td>
    </tr>
  )
}

function Field({ label, children }) {
  return <label className="ue-field"><span>{label}</span>{children}</label>
}

function InputsForm({ inputs, canEdit, onSaved }) {
  const t = useT()
  const [d, setD] = useState(inputs)
  const [busy, setBusy] = useState(false)
  useEffect(() => { setD(inputs) }, [JSON.stringify(inputs)]) // eslint-disable-line
  const set = (k, v) => setD((s) => ({ ...s, [k]: v }))
  const setIn = (g, k, v) => setD((s) => ({ ...s, [g]: { ...s[g], [k]: v } }))
  const numIn = (val, on) => <input className="ac-input" type="number" min="0" step="any" disabled={!canEdit} value={val} onChange={(e) => on(e.target.value)} />
  const setFixed = (i, k, v) => setD((s) => ({ ...s, fixed: s.fixed.map((f, j) => (j === i ? { ...f, [k]: v } : f)) }))
  const save = async () => {
    setBusy(true)
    try {
      const num = (x) => Number(x) || 0
      const body = {
        ...d, usdRate: num(d.usdRate), reklama: num(d.reklama), komissiyaPct: num(d.komissiyaPct), soliqPct: num(d.soliqPct),
        pochtaPerParcel: num(d.pochtaPerParcel), pochtaWithOto1: num(d.pochtaWithOto1), qadoqPerParcel: num(d.qadoqPerParcel),
        refunds: { count: num(d.refunds.count), amount: num(d.refunds.amount) },
        cost: Object.fromEntries(Object.entries(d.cost).map(([k, v]) => [k, num(v)])),
        match: { ...d.match, oto1: Array.isArray(d.match.oto1) ? d.match.oto1 : String(d.match.oto1).split(',') },
        fixed: d.fixed.map((f) => ({ ...f, summa: num(f.summa) })),
      }
      await crmService.saveUnitEconomicsInputs(body)
      onSaved()
    } catch (e) { window.alert(e?.message || t('Xatolik')) } finally { setBusy(false) }
  }
  const oto1Str = Array.isArray(d.match.oto1) ? d.match.oto1.join(', ') : d.match.oto1
  return (
    <div className="ue-card">
      <div className="ue-card__title">{t("Kirish ma'lumotlari")}</div>
      <div className="ue-hint">{t("Jonli raqamlar (lid, to'lov, mahsulot soni, mentorlik) CRM'dan avtomatik olinadi. Faqat quyidagilar qo'lda kiritiladi.")}</div>
      <div className="ue-grid">
        <Field label={t('Dollar kursi (so\'m)')}>{numIn(d.usdRate, (v) => set('usdRate', v))}</Field>
        <Field label={t("Reklama xarajati (davr uchun, so'm)")}>{numIn(d.reklama, (v) => set('reklama', v))}</Field>
        <Field label={t('To\'lov komissiyasi, %')}>{numIn(d.komissiyaPct, (v) => set('komissiyaPct', v))}</Field>
        <Field label={t('Soliq, %')}>{numIn(d.soliqPct, (v) => set('soliqPct', v))}</Field>
        <Field label={t('Pochta (bitta posilka)')}>{numIn(d.pochtaPerParcel, (v) => set('pochtaPerParcel', v))}</Field>
        <Field label={t('Pochta (kitob + jismoniy OTO 1)')}>{numIn(d.pochtaWithOto1, (v) => set('pochtaWithOto1', v))}</Field>
        <Field label={t('Qadoqlash (posilka)')}>{numIn(d.qadoqPerParcel, (v) => set('qadoqPerParcel', v))}</Field>
        <Field label={t('Qaytarishlar soni')}>{numIn(d.refunds.count, (v) => setIn('refunds', 'count', v))}</Field>
        <Field label={t("Qaytarishlar summasi (so'm)")}>{numIn(d.refunds.amount, (v) => setIn('refunds', 'amount', v))}</Field>
      </div>

      <div className="ue-sub">{t('Tannarx (1 dona, so\'m)')}</div>
      <div className="ue-grid">
        {PRODS.map(([k, l]) => <Field key={k} label={t(l)}>{numIn(d.cost[k], (v) => setIn('cost', k, v))}</Field>)}
        <label className="ue-check"><input type="checkbox" disabled={!canEdit} checked={!!d.oto1Physical} onChange={(e) => set('oto1Physical', e.target.checked)} /> {t('OTO 1 jismoniy (bosma) mahsulot')}</label>
      </div>

      <div className="ue-sub">{t('Mahsulotni bitim pozitsiyasi nomidan topish (nom tarkibida)')}</div>
      <div className="ue-grid">
        <Field label={t('Kitob')}><input className="ac-input" disabled={!canEdit} value={d.match.kitob} onChange={(e) => setIn('match', 'kitob', e.target.value)} /></Field>
        <Field label={t('Bump')}><input className="ac-input" disabled={!canEdit} value={d.match.bump} onChange={(e) => setIn('match', 'bump', e.target.value)} /></Field>
        <Field label={t('OTO 1 (vergul bilan bir nechta)')}><input className="ac-input" disabled={!canEdit} value={oto1Str} onChange={(e) => setIn('match', 'oto1', e.target.value)} /></Field>
        <Field label={t('OTO 2')}><input className="ac-input" disabled={!canEdit} value={d.match.oto2} onChange={(e) => setIn('match', 'oto2', e.target.value)} /></Field>
        <Field label={t('OTO 3')}><input className="ac-input" disabled={!canEdit} value={d.match.oto3} onChange={(e) => setIn('match', 'oto3', e.target.value)} /></Field>
      </div>

      <div className="ue-sub">{t('Doimiy xarajatlar')}</div>
      <div className="ue-fixed">
        {d.fixed.map((f, i) => (
          <div className="ue-fixed__row" key={i}>
            <input className="ac-input" disabled={!canEdit} value={f.nomi} placeholder={t('Nomi')} onChange={(e) => setFixed(i, 'nomi', e.target.value)} />
            <input className="ac-input" type="number" min="0" step="any" disabled={!canEdit} value={f.summa} onChange={(e) => setFixed(i, 'summa', e.target.value)} />
            <select className="ac-select" disabled={!canEdit} value={f.valyuta} onChange={(e) => setFixed(i, 'valyuta', e.target.value)}><option value="so'm">so'm</option><option value="$">$</option></select>
            <select className="ac-select" disabled={!canEdit} value={f.davr} onChange={(e) => setFixed(i, 'davr', e.target.value)}><option value="oy">{t('oyiga')}</option><option value="yil">{t('yiliga')}</option><option value="bir martalik">{t('bir martalik')}</option></select>
            {canEdit && <button className="ac-btn" onClick={() => setD((s) => ({ ...s, fixed: s.fixed.filter((_, j) => j !== i) }))} title={t("O'chirish")}>×</button>}
          </div>
        ))}
        {canEdit && <button className="ac-btn" onClick={() => setD((s) => ({ ...s, fixed: [...s.fixed, { nomi: '', summa: 0, valyuta: "so'm", davr: 'oy' }] }))}>+ {t("Qo'shish")}</button>}
      </div>
      <div className="ue-hint">{t("Bir martalik xarajat 12 oyga bo'linadi; oylik xarajatlar davr kunlariga (kun/30) proporsional hisoblanadi.")}</div>
      {canEdit && <div className="ue-save"><button className="ac-btn ac-btn--blue" disabled={busy} onClick={save}>{t('Saqlash')}</button></div>}
    </div>
  )
}

export default function UnitEconomicsPage() {
  const t = useT()
  const { can } = useAuth()
  const canEdit = !can || can('crm.settings')
  const [preset, setPreset] = useState('cur')
  const [custom, setCustom] = useState(() => monthRange(0))
  const range = preset === 'cur' ? monthRange(0) : preset === 'prev' ? monthRange(-1) : custom
  const { data, reload, error } = useApi(() => crmService.unitEconomics(range), [range.from, range.to], null, 60000)
  const live = data?.live, calc = data?.calc

  return (
    <div className="ac-lists ue">
      <TopBar title={t('Unit-ekonomika')}>
        <div className="ue-period">
          <select className="ac-select" value={preset} onChange={(e) => setPreset(e.target.value)}>
            <option value="cur">{t('Bu oy')}</option><option value="prev">{t("O'tgan oy")}</option><option value="custom">{t('Boshqa davr')}</option>
          </select>
          {preset === 'custom' && (
            <>
              <input className="ac-input" type="date" value={custom.from} max={custom.to} onChange={(e) => e.target.value && setCustom((c) => ({ ...c, from: e.target.value }))} />
              <span>—</span>
              <input className="ac-input" type="date" value={custom.to} min={custom.from} onChange={(e) => e.target.value && setCustom((c) => ({ ...c, to: e.target.value }))} />
            </>
          )}
        </div>
      </TopBar>
      <div className="ue-wrap">
        {!data && !error && <div className="ac-lists-empty"><span className="ac-spinner" /></div>}
        {error && !data && <div className="ac-lists-empty">{t("Yuklab bo'lmadi")}</div>}
        {data && (
          <>
            <div className="ue-kpis">
              <Kpi label={t('Sof foyda')} value={<span className={neg(calc.sofFoyda)}>{mny(calc.sofFoyda)}</span>} />
              <Kpi label={t('Sof marja')} value={pct(calc.sofMarja)} />
              <Kpi label={t('Lid → to\'lov')} value={pct(calc.kpi.conversion)} />
              <Kpi label={t("O'rtacha chek")} value={mny(calc.kpi.ortachaChek)} />
              <Kpi label="CAC" value={mny(calc.kpi.cac)} hint={t("Reklama / to'lagan xaridorlar")} />
              <Kpi label="CPL" value={mny(calc.kpi.cpl)} hint={t('Reklama / lidlar')} />
              <Kpi label={t('Xaridordan qoladigan pul')} value={mny(calc.kpi.xaridordanQoladi)} hint={t('Yalpi foyda / xaridorlar (reklama va doimiy xarajatsiz)')} />
              <Kpi label={t('Zararsiz lid narxi')} value={mny(calc.kpi.zararsizLidNarxi)} hint={t('Xaridordan qoladigan pul × konversiya')} />
              <Kpi label="ROMI" value={pct(calc.kpi.romi)} />
              <Kpi label={t('Bump olish')} value={pct(calc.kpi.take.bump)} />
              <Kpi label="OTO 1" value={pct(calc.kpi.take.oto1)} />
              <Kpi label="OTO 2" value={pct(calc.kpi.take.oto2)} />
              <Kpi label="OTO 3" value={pct(calc.kpi.take.oto3)} />
              <Kpi label={t('Diagnostika → mentorlik')} value={pct(calc.kpi.diagnostikaMentorlik)} />
            </div>

            <div className="ue-cols">
              <div className="ue-card">
                <div className="ue-card__title">{t('Foyda va zarar')} <small>{data.period.from} — {data.period.to} ({data.period.days} {t('kun')})</small></div>
                <div className="ue-scroll">
                  <table className="ac-table ue-table">
                    <tbody>
                      {PRODS.map(([k, l]) => <Row key={k} sub label={`${t(l)} · ${live.products[k].count} ${t('dona')}`} v={calc.tushum[k]} />)}
                      {calc.tushum.boshqa > 0 && <Row sub label={t('Boshqa mahsulotlar')} v={calc.tushum.boshqa} />}
                      <Row sub label={t('Mentorlik')} v={calc.tushum.mentorlik} />
                      <Row bold label={t('Jami tushum')} v={calc.tushum.jami} />
                      <Row sub minus label={t('Qaytarishlar')} v={calc.refunds} />
                      <Row bold label={t('Sof tushum')} v={calc.sofTushum} />
                      <Row sub minus label={t('Tannarx: mahsulotlar')} v={calc.tannarx.mahsulot} />
                      <Row sub minus label={t('Tannarx: pochta')} v={calc.tannarx.pochta} />
                      <Row sub minus label={t('Tannarx: qadoqlash')} v={calc.tannarx.qadoq} />
                      <Row sub minus label={t('Tannarx: to\'lov komissiyasi')} v={calc.tannarx.komissiya} />
                      <Row bold label={`${t('Yalpi foyda')} (${pct(calc.yalpiMarja)})`} v={calc.yalpiFoyda} />
                      <Row sub minus label={t('Reklama')} v={calc.reklama} />
                      {calc.fixed.map((f, i) => <Row key={i} sub minus label={f.nomi} v={f.summa} />)}
                      <Row sub minus label={t('Soliq')} v={calc.soliq} />
                      <Row bold label={`${t('Sof foyda')} (${pct(calc.sofMarja)})`} v={calc.sofFoyda} />
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="ue-card">
                <div className="ue-card__title">{t('Voronka')}</div>
                <div className="ue-funnel">
                  {[[t('Botga kirganlar'), live.botVisitors], [t('Lidlar'), live.leads], [t("To'laganlar"), live.paid], [t('Bekor qilinganlar'), live.cancelled],
                    ['Bump', live.products.bump.count], ['OTO 1', live.products.oto1.count], ['OTO 2', live.products.oto2.count], ['OTO 3', live.products.oto3.count]].map(([l, v]) => (
                    <div className="ue-funnel__row" key={l}><span>{l}</span><b>{v}</b></div>
                  ))}
                </div>
                <div className="ue-sub">{t('Mentorlik: diagnostika')}</div>
                {live.mentorlik.exists ? (
                  <div className="ue-funnel">
                    {live.mentorlik.stages.map((s) => <div className="ue-funnel__row" key={s.name}><span>{s.name}</span><b>{s.count}</b></div>)}
                    <div className="ue-funnel__row"><span>{t('Mentorlik tushumi')}</span><b>{money(live.mentorlik.revenue)}</b></div>
                  </div>
                ) : <div className="ue-hint">{t("«Mentorlik: diagnostika» voronkasi hali yaratilmagan")}</div>}
                {!live.bookExists && <div className="ue-hint">{t("«Kitob voronkasi» topilmadi")}</div>}
              </div>
            </div>

            <InputsForm inputs={data.inputs} canEdit={canEdit} onSaved={reload} />
          </>
        )}
      </div>
    </div>
  )
}
