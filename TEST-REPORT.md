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
- 🟡 «Отчет по сотрудникам»: «Сделок/Задач в работе» faqat davrda yaratilganlarni sanardi (amo'da — hozirgi ochiq); xodimlar ro'yxati to'liq emas edi — `analytics.service.ts`. Bazadan tekshirildi: 42 bitim / 659 mln, 33 vazifa — mos.
- 🟡 «Список событий»: bitimga bog'lanmagan qo'ng'iroqlarda nom «—», obyekt noto'g'ri «Сделка» — endi kontakt (telefon bo'yicha) yoki raqam.
- ⚪ Ro'yxatlarda qo'ng'iroq tugmasi uslubsiz (oq kvadrat) chiqardi — `phonelink.css`.

## 20.12 (2-qism) — amoCRM bilan tenglashtirildi
Bitim lentasi (bosqich chipi), Ro'yxatlar (telefon, oxirgi ro'yxat eslanadi), Analitika: Анализ продаж (bo'sh holat, prognoz doirasi), Сводный отчет («Контакты», «Задачи» bloklari, top-6 + «Показать все»), Отчет по сотрудникам, Список событий.

## Qoldi / tekshirilmadi
- ⚠ `/settings/chats` telefonda (375px) 72px gorizontal siljish (UI-smoke ogohlantirishi, avvaldan bor).
- ⏭ Mobil ko'rinish qo'lda sinalmadi (Chrome oynasi kichraymadi) — faqat UI-smoke'ning 3 rejimi.
- ⏭ Telegram/Instagram'ga haqiqiy xabar yuborish, OnlinePBX, to'lovlar — tashqi xizmatlar, sinalmadi.

## 20.12 (3-qism) — Analitika oxirigacha + katta audit
amoCRM bilan tenglashtirildi: Звонки («За все время», «Продолжительность/Статус звонка» filtri, «Робот»), Цели (guruh sarlavhalari, «19 дней из 31»), AI-агенты (token bloki, «Запуск бота»), Маркет sarlavhasi, Счет и оплата (ruscha tarif nomlari), amoCRM manzillari (/settings/pay/, /settings/widgets/, /catalogs/, /settings/ai/, /mail/…, /leads/list/pipeline/… — avval 404).

### Audit: tuzatilgan buglar
- 🔴 Xavfsizlik: yangi bitimga begona kontakt/kompaniya ID'sini berib, uning telefon/email'ini ochish mumkin edi (IDOR) — `crm.service.ts` createLead.
- 🔴 Xavfsizlik: «Сводный отчет» da `userIds` filtri huquqni kengaytirardi (cheklangan menejer boshqaning kontakt/vazifa sonini ko'rardi) — `analytics.service.ts` summary.
- 🟡 Kontakt importi (dublikat → yangilash) begona kontaktni qayta yozib, egasini almashtirardi — `crm-import.service.ts`.
- 🟡 Kompaniya kartasida barcha kontaktlar huquqsiz ko'rinardi — `contacts.service.ts`.
- 🟡 Voqealar ro'yxatida qo'ng'iroq→kontakt nomi huquqsiz; NPS va Dono «voronka xulosasi» butun kompaniya bo'yicha edi.
- 🟡 Unumdorlik: Звонки hisoboti, Отчет по сотрудникам, dashboard vidjetlari, chat statistikasi butun jadvalni xotiraga yuklardi — groupBy / kerakli ustunlar / davr cheklovi.
- 🟡 Bitim kartasida nom ostidagi «#raqam» nomdagidan farq qilardi; kontakt qo'shishda Enter ishlamasdi.
- ⚪ Nofaol xodim nomi o'rniga ID; `Redir` da takroriy `view=` parametri; o'chirilgan vazifalar ro'yxati huquqdan oldin kesilardi.
- ⚪ Telefon (375px): Сводный отчет donut va Sozlamalar → Чаты textarea gorizontal siljish berardi.
- ⚪ `react-router` 7.18.8 ga (npm audit: high).

### Qoldi
- ⚠ Backend `npm audit`: cross-spawn (critical, faqat Windows'da), effect (high, majburiy yangilash kerak) — dev/build zanjiri; `backend/package-lock.json` da avvaldan commit qilinmagan o'zgarish bor, tegilmadi.
- ⏭ Mobil ko'rinish Chrome'da 375px'ga kichraymadi — faqat UI-smoke'ning telefon rejimi.

## 20.12 (4-qism) — Profil xavfsizligi (amoCRM bilan tenglashtirish)
- ✅ «Двухфакторная аутентификация»: profilda QR + kalit bilan yoqish/o'chirish, kirishda 6 xonali kod bosqichi (TOTP, sir shifrlangan, kod qayta ishlatilmaydi), administrator xodimning 2FA'sini o'chira oladi. Sinaldi: e2e `71-twofa` (yoqish, kodsiz/noto'g'ri/takroriy kod rad, to'g'ri kod bilan kirish, sotuvchi tiklay olmaydi, admin tiklaydi) + brauzerda lokal test xodim bilan to'liq oqim (noto'g'ri kod → «Kod noto'g'ri», to'g'ri kod → Ish stoli). Test xodim keyin nofaol qilindi.
- ✅ Bildirishnomalar: «EMAIL» ustuni (SMTP sozlangan bo'lsa). Sozlama saqlanishi e2e bilan sinaldi.
- ⏭ Haqiqiy email yuborilishi sinalmadi — lokal muhitda SMTP yo'q.
- ⏭ «Мобильные» (push) ustuni — mobil ilova yo'q, qo'yilmadi.

