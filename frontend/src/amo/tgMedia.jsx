// Telegram ko'rinishidagi media bo'laklari: yumaloq video (video_note) va ovozli xabar (voice) — BotBuilder pufagi va preview uchun.
import React from 'react'

export const mmss = (sec) => { const n = Math.max(0, Math.round(Number(sec) || 0)); return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}` }

// media id'dan deterministik "to'lqin" balandliklari (30 ta ustun)
export function bars(id) {
  let h = 2166136261
  for (const ch of String(id || 'x')) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0 }
  return Array.from({ length: 30 }, () => { h = (Math.imul(h, 1103515245) + 12345) >>> 0; return 15 + ((h >>> 16) % 86) })
}


/** Yumaloq video: doira, play, davomiylik (size px) */
export function VideoNote({ media, size = 200 }) {
  return (
    <div className="ac-kb-vnote" style={{ width: size, height: size }}>
      <span className="ac-kb-vnote__play" /><span className="ac-kb-vnote__dur">{mmss(media?.davomiylik)}</span>
    </div>
  )
}

/** Telegram rasm pufagi: yuqori yumaloq rasm (url bo'lsa) yoki kulrang joy, ostida caption */
export function PhotoMsg({ media, caption }) {
  return (
    <div className="ac-bb-pv-bot ac-kb-photo" style={{ padding: 0, overflow: 'hidden' }}>
      {media?.url
        ? <img src={media.url} alt={media.nom || ''} style={{ display: 'block', width: '100%', maxHeight: 220, objectFit: 'cover', borderRadius: '12px 12px 0 0' }} />
        : <div style={{ height: 120, background: '#d9dde1', color: '#6b7280', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, fontSize: 13, borderRadius: '12px 12px 0 0' }}><span style={{ fontSize: 24 }}>🖼</span><span>{media?.nom || ''}</span></div>}
      {caption ? <div style={{ padding: '6px 10px' }}>{caption}</div> : null}
    </div>
  )
}

/** Telegram ovozli xabari: play, to'lqin, davomiylik + caption */
export function VoiceNote({ media, caption }) {
  return (
    <div className="ac-bb-pv-bot ac-kb-voice">
      <div className="ac-kb-voice__row">
        <span className="ac-kb-voice__btn"><span className="ac-kb-voice__tri" /></span>
        <span className="ac-kb-voice__wave">{bars(media?.id).map((v, i) => <i key={i} style={{ height: `${v}%` }} />)}</span>
        <span className="ac-kb-voice__dur">{mmss(media?.davomiylik)}</span>
      </div>
      {caption ? <div className="ac-kb-voice__cap">{caption}</div> : null}
    </div>
  )
}
