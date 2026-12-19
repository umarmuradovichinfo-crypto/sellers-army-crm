# Test hisoboti — 20.12.2026 (localhost)

Muhit: frontend `localhost:5173`, backend `localhost:8000`, mahalliy Postgres (demo ma'lumot). amoCRM (decopoluzz) faqat ko'rish uchun solishtirildi.

## Avtomatik
- `npm run build && npm run test:qa`: E2E **305/305**, UI smoke **58 sahifa × 3 rejim** — xato yo'q, ma'lumotlar yaxlitligi tekshiruvi toza.

## Qo'lda (brauzer) sinalgan oqimlar
| Oqim | Natija |
|---|---|
| Ish stoli: filtrlar, vidjetlar, manzil (sel/period) | ✅ |
| Bitim kartochkasi: izoh, vazifa, byudjet, bosqich, yangilangandan keyin saqlanishi | ✅ |
| Yangi bitim + yangi kontakt + telefon | 🔧 tuzatildi |
| Vazifalar: lenta, bajarish (natija bilan), kalendar | ✅ |
| imBox: onlayn chatga javob | ✅ |
| Bitimlar ro'yxati: qidiruv, filtr paneli | 🔧 tuzatildi (Enter/Esc) |
| Kontaktlar: ro'yxat, kartochka, email tahriri | ✅ |
| Analitika → Анализ продаж: raqamlar voronka bilan mos | ✅ |
| Sozlamalar: Umumiy, Foydalanuvchilar, Chatlar, Xavfsizlik | 🔧 amo bilan tenglashtirildi |

## Tuzatilgan buglar
- 🔴 Kontakt telefoni birinchi belgidan keyin yo'qolardi (bitim va kontakt kartochkasi) — `LeadCard.jsx`, `ContactCard.jsx`.
- 🔴 Voronkada yangi/ko'chirilgan bitim ustun oxiriga tushardi — 50+ bitimli ustunda ko'rinmasdi; endi tepada — `crm.service.ts`, `automation.service.ts`, `pipeline-settings.service.ts`.
- 🟡 Telefon/emailli, lekin kontaktsiz bitimlarda kartochkada telefon ko'rinmasdi — kontakt avtomatik yaratiladi (forma, Lead Ads, yangi bitim, eski ma'lumot backfill), mas'uli bitim mas'uli — `lead-contact.util.ts`.
- 🟡 Ish stolida `period=day` manzili e'tiborsiz qolardi — `DashboardPage.jsx`.
- ⚪ Qidiruvda Enter filtr panelini yopmasdi; `/contacts/list/*` amo manzillari 404 edi.

## Qoldi / tekshirilmadi
- ⚠ `/settings/chats` telefonda (375px) 72px gorizontal siljish (UI-smoke ogohlantirishi, avvaldan bor).
- ⏭ Mobil ko'rinish qo'lda sinalmadi (Chrome oynasi kichraymadi) — faqat UI-smoke'ning 3 rejimi.
- ⏭ Telegram/Instagram'ga haqiqiy xabar yuborish, OnlinePBX, to'lovlar — tashqi xizmatlar, sinalmadi.
