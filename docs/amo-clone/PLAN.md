# amoCRM klon — ish rejasi

Maqsad: Sellers Army CRM'ni nom va logodan tashqari hamma narsada amoCRM bilan 1:1 qilish —
bo'limlar, joylashuv, har bir detal, animatsiyalar, ochilish/yopilish harakatlari, funksiyalar.
Manba: foydalanuvchining amoCRM akkaunti (decopoluzz.amocrm.ru, faqat ko'rish), uning CSS'i va skrinshotlar.

Qoidalar
- amoCRM'da boshqa joyda turgan narsa → amoCRM'dagi joyiga ko'chiriladi.
- amoCRM'da yo'q narsa → olib tashlanadi. Istisno: biznes uchun zarur integratsiyalar
  (Facebook Lead Ads, OnlinePBX, lid formalari) — amoCRM'dagi joyiga (voronka sozlamalari →
  "Bitim manbalari", integratsiyalar) ko'chiriladi.
- Interfeys ikki tilda: o'zbekcha va ruscha (amoCRM'dagi asl ruscha nomlar).
- Yangi so'rovlar shu rejaga qo'shiladi va navbati kelganda bajariladi.

## QA (foydalanuvchi talabi)
Dev jamoadagi tester kabi: har bir tugma, funksiya, detal alohida test-keys sifatida sinaladi; natija `docs/amo-clone/QA.md` da
(bo'lim → test-keys → kutilgan → haqiqiy → holat). Xatolar BUGS.md ga, tuzatilgach qayta sinaladi.

## Har bir bosqichdan keyin (majburiy)
Kod yozilgach shu bo'lim uchun:
1. Test: brauzerda har bir tugma, forma, drag-and-drop, filtr, modal, ochilish/yopilish, ikki til, ikki mavzu, mobil o'lcham.
2. Diagnostika: build, konsol xatolari, tarmoq so'rovlari (4xx/5xx), backend loglari.
3. Topilgan xatolar `docs/amo-clone/BUGS.md` ga yoziladi (qayerda, qanday takrorlanadi, holati) va tuzatiladi.
4. amoCRM bilan yonma-yon solishtirish (joylashuv, o'lcham, rang, matn, animatsiya, funksiya) — farqlar ham BUGS.md ga.
Bo'lim faqat shu to'rttasi o'tgandan keyin [x] bo'ladi.

## Bosqichlar

1. [x] Asos: rang tokenlari (yorug'/qorong'i), PT Sans shriftlari, tugma/input/checkbox/switch
2. [x] Qobiq: chap menyu, Bitimlar flyout, akkaunt paneli, bildirishnomalar paneli, amoCRM URL'lari
3. [x] Bitimlar
   - [x] Voronka: ustunlar, kartalar, saralanmagan, tez qo'shish, drag-and-drop, yopish zonalari, yo'qotish sababi
   - [x] Filtr paneli (presetlar, xususiyatlar, teglar)
   - [x] Lid kartasi (/leads/detail/:id): chap maydonlar paneli, status dropdown, tablar, lenta, composer (chat/eslatma/vazifa), "…" menyu
   - [x] Yangi bitim (/leads/add)
   - [x] Ro'yxat ko'rinishi (/leads/list): jadval, ommaviy amallar
   - [x] Import sahifasi ("…" menyudan)
4. [x] Vazifalar: kun/hafta/oy, ro'yxat, kalendar, vazifa qo'shish oynasi
5. [x] Ro'yxatlar: [x] kontaktlar/kompaniyalar jadvali; [x] kontakt/kompaniya kartochkasi (/contacts/detail, /companies/detail, /contacts/add); [x] backend: kontakt/kompaniyaga assigneeId va teglar, bulk endpoint, 200 ta limitni olib tashlash (sahifalash), import sahifasi
6. [x] imBox: suhbatlar ro'yxati + chat lentasi
7. [x] Analitika: sotuv tahlili, umumiy hisobot, xodimlar hisoboti, voqealar ro'yxati, qo'ng'iroqlar, maqsadlar
   - [x] Tuzatish: sotuv tahlilida o'rtacha davomiylik "11k." chiqyapti (avgDays birligi), tor ekranda bloklar ustma-ust
   - [x] Voqealar: "qiymat oldin/keyin" uchun backend activity'da before/after saqlash
8. [x] Ish stoli: vidjetlar, davr tanlagich, voronka statistikasi
9. [x] Sozlamalar: [x] umumiy (til tanlash), foydalanuvchilar, chatlar, xavfsizlik; [x] Market/Integratsiyalar (OnlinePBX, Facebook, Telegram, formalar); [x] voronka sozlash (bitim manbalari, digital pipeline); [x] maydonlar sozlash (/settings/fields/leads)
   - [x] Integratsiyalar: "O'rnatilganlar" tabi ulangan integratsiyalarni ko'rsatadi (holat tekshiruvi bor)
   - [x] O'z parolini o'zgartirish uchun /settings/me/password (joriy parol tekshiruvi bilan)
   - [x] Umumiy sozlamalardagi sana/vaqt/valyuta formatlarini format.js ishlatishi
10. [x] Eski kodni tozalash: 14 ta ishlatilmaydigan fayl (CRM.jsx, Settings.jsx, components/crm/*, FormBuilder), eski CSS 55KB→12KB (faqat Login/LeadForm/CallWidget/Dialog ishlatadigan qoidalar qoldi)
    - [x] Login sahifasi va CallWidget (telefoniya, dial-pad bilan) amoCRM uslubida
11. [x] (31-banddan keyin) Yakuniy to'liq test va diagnostika: butun tizim, barcha bo'limlar o'zaro bog'liqligi (bitim → kontakt → vazifa → analitika), xatolar ro'yxati va tuzatish
12. [x] Funksiyalar pariteti: amoCRM'dagi har bir bo'lim, funksiya, tugma, detal ro'yxati (FEATURES.md) — bizda bor/yo'q;
    yo'qlari qo'shiladi
13. [x] Bog'liq mantiq testi: funksiyalar bir-biriga ta'siri (bitim bosqichi → avtomatlashtirish → vazifa → bildirishnoma → analitika;
    kontakt ↔ bitim ↔ kompaniya; foydalanuvchi huquqlari → har bir bo'lim)
14. [x] Voronka sozlamalari (Digital Pipeline) amoCRM'dagi BARCHA funksiyalari bilan: manbalar, saralanmagan, dublikat qoidalari,
    har bosqich uchun barcha trigger/amal turlari, bosqich tavsiflari (podskazki), yo'qotish sabablari va h.k. — avval amoCRM'dan
    to'liq ro'yxat olinadi; umumiy sozlamalar ham 1:1
15. [x] Integratsiyalar amoCRM mantiqi bilan 1:1 (amoCRM'da qanday ulansa — xuddi shunday):
    - Facebook Lead Ads: Meta OAuth → sahifa → formalar → maydon moslash → voronka/bosqich/mas'ul/teglar → lidlar real vaqtda (webhook),
      dublikat qoidalari, manba sifatida voronka sozlamalarida ko'rinishi
    - Instagram: Direct va izohlar (Meta Graph API, webhook) → imBox suhbatlari, saralanmaganga lid, javob yozish, manba kartochkasi
    - Facebook Messenger: xuddi shunday
    - Forma konstruktori (Конструктор форм) va sayt-vizitka: maydonlar, dizayn, saytga joylash kodi/havola, voronka/mas'ul/teglar,
      dublikat nazorati, "rahmat" xabari, UTM yig'ish
    - Telegram: amoCRM'dagi ulanish oqimi bilan bir xil
    (Meta ilovasi va ruxsatlari foydalanuvchi bilan kelishiladi)
    ARXITEKTURA: CRM har mijozga alohida o'rnatiladi → vendor'ning BITTA markaziy Meta ilovasi + markaziy
    "Meta Connector" xizmati (connector/). Har yangi mijoz hech narsa sozlamasdan bitta tugma bilan ulaydi (amoCRM kabi):
    OAuth va webhook connector orqali, sahifa tokenlari va lid hodisalari imzolangan so'rov bilan mijoz CRM'iga uzatiladi.
    [x] Facebook Lead Ads — connector + bir tugma (ishladi, formalar sahifa ostida, voronka/bosqich tanlanadi)
    [x] Instagram Direct/izohlar va Messenger — xuddi shu connector orqali
16. [ ] amoCRM akkauntini Chrome orqali TO'LIQ ko'rib chiqish (har bo'lim, har oyna, har menyu, har tugma, hover/ochilish holatlari,
    sozlamalarning har bir sahifasi) — FEATURES.md'ga ro'yxat; bizda yo'q/boshqacha bo'lgan har bir narsa amoCRM'dagi mantiq,
    dizayn, joylashuv va ko'rinish bilan 1:1 qo'shiladi; so'ng hammasi qayta test qilinadi (faqat ko'rish, akkauntda hech narsa o'zgartirilmaydi)
17. [x] (31-banddan keyin) Yakuniy dizayn solishtirish 1:1: har bir ekran amoCRM bilan yonma-yon (o'lcham, rang, shrift, joylashuv, animatsiya; desktop + mobil), farqlar tuzatiladi

18. [x] Tarmoq nazoratchisi / offline rejim: /health ping, GET retry, yozuvlar navbati (Idempotency-Key), banner, PWA app-shell
19. [x] Bitimlar filtrlari/saralash/statistika amoCRM bilan 1:1 (FILTERS-SPEC.md) — 256 ta tekshiruv psql bilan mos (qa/filtrlar.md)
    - [x] Analitika sahifasiga ham to'liq filtr paneli (amoCRM .analytics-sidebar: davr, voronka, menejerlar, qo'shimcha maydonlar, UTM, «Применить»)
20. [x] Meta Connector Railway'da (sellers-army-crm-production.up.railway.app) — FB_APP_SECRET foydalanuvchi kiritadi

21. [x] Instagram Direct/izohlar + Facebook Messenger connector orqali (bir tugma) → imBox; Meta obunalari ok
23. [x] CRM'ni Railway'ga joylash (HTTPS, Postgres): https://crm-production-5e25.up.railway.app (servis `crm`, branch amo-clone)
    - [x] Foydalanuvchi birinchi admin yaratadi va "Facebook bilan ulash"ni haqiqiy sahifa bilan sinaydi
24. [x] Lid kartochkasi amoCRM bilan 1:1: akkauntdan har bir detal (sarlavha, teglar, status, tablar, maydonlar tartibi va ko'rinishi,
    kontakt/kompaniya bloklari, lenta turlari, composer rejimlari, "…" menyu, pastki panel, hover/tahrirlash holatlari) olinadi;
    yetishmaganlari qo'shiladi, amoCRM'da yo'q ortiqcha narsalar olib tashlanadi; so'ng test
    - [x] Sarlavha (nomsiz bo'lsa "Bitim #id" kulrang), teglar rangi, bosqichlar rangidagi bo'lakli progress
    - [x] Kontakt bloki ("…": kartochkaga o'tish/ismni nusxalash/uzish; Kompaniya, Ish tel. havola, "yana"), kompaniya bloki
    - [x] Statistika tabi (manba, ishdagi kunlar, qo'ng'iroq/vazifa/eslatma/chat sonlari, 19 ta UTM belgisi)
    - [x] Saralanmagan bitimda pastki "Qabul qilish | Rad etish" paneli
    - [x] Lenta: vaqt soniya.ms bilan, bir turdagi 3+ voqea "N voqea — Yoyish"; ochiq vazifalar composer ustida
    - [x] Composer: rejim menyusida belgi, "qo'shish" havolasi vazifa rejimini ochadi
    - [x] Bitimga bir nechta kontakt (crm_lead_contacts; "Asosiy qilish", uzishda keyingisi asosiy bo'ladi; kontakt filtri ham hisobga oladi)
    - [x] Uzun lenta yozuvi bir qatorda, "⌄" bilan yoyiladi
    - [x] Lenta qatorining o'ng tomonida obyekt havolasi (kontakt nomi) — kontakt voqealari lentaga tushganda
    - [x] Vazifa turi ikonkalari
    - [x] Composer'da sana tanlagich amoCRM uslubida ("31.10.2026" tugmasi, tezkor variantlar, sana+vaqt)
25. [x] (USTUVOR, foydalanuvchi so'rovi 24.10) amoCRM'ni qaytadan to'liq ko'rib chiqish va CRM'ni har bo'lim bo'yicha
    1:1 solishtirish: joylashuv, dizayn, funksiya, mantiq; har bir farq/xato docs/amo-clone/AUDIT.md ga yoziladi va tuzatiladi.
    Tartib: qobiq/menyu → Bitimlar voronka → ro'yxat → kartochka → Vazifalar → Ro'yxatlar (kontakt/kompaniya + kartochkalar)
    → imBox → Analitika → Ish stoli → Sozlamalar (har sahifa)
27. [x] Facebook ulash ishladi (domen/redirect, Instagram ruxsatlari, pages_manage_ads; formalar sahifa ostida ko'rinadi) — foydalanuvchi tasdiqladi: "Invalid Scopes: instagram_basic, instagram_manage_messages, instagram_manage_comments".
    Sabab: Meta ilovasida Instagram ruxsatlari (use case "Instagram'da xabar va kontentni boshqarish") qo'shilmagan.
    Tuzatish: ilovaga Instagram use case/ruxsatlarini qo'shish; connector so'raydigan scope'larni ilovada yoqilganlari bilan
    moslash (yoqilmaganini so'ramaslik), shunda Facebook Lead Ads ulanishi Instagram'siz ham ishlasin. Qilingan: App Domains va
    Valid OAuth Redirect URI (connector /fb/callback) qo'shildi.
28. [x] Vazifalar: "Удаленные" (vazifalarni soft-delete + tiklash), "Управление типами задач" (o'z turlari + ikonka), kalendar sinxronizatsiyasi (iCal havola)
26. [x] (25-banddan keyin) Har bir qurilma ekraniga moslashish: avval amoCRM turli o'lchamlarda (desktop 1920/1440/1280,
    planshet 1024/768, telefon 414/375) qanday moslashishi ko'riladi (menyu, voronka ustunlari, kartochka, jadval, modallar),
    so'ng bizniki xuddi shunday qilinadi va har o'lchamda test qilinadi
22. [x] Sozlamalar → Chatlar va messenjerlar: "Javob shablonlari" (nom, holat, matn; chat composer'da tanlash) va "Беседы" qoidasi (yangi bitim qachon ochiladi) — imBox/notif switch'lari keraksiz (imBox doim yoqiq)

29. [x] (25.10 audit) «AI-агенты и боты» bo'limi (/agents-and-bots): «Ваши боты — Список ботов» (nom, triggerlar, konversiya,
    jami ishga tushish), Salesbot konstruktori (xabar yuborish, tugmalar, javobni kutish, shartlar, harakatlar: bosqich/teg/vazifa/maydon)
    — Telegram/Instagram/Messenger chatlarida ishlaydi, voronka triggerlarida «Salesbot» harakati. Taxminan 6–10 soat. FOYDALANUVCHI TASDIG'I KUTILMOQDA.
30. [x] (25.10) amoCRM «Амма» AI-yordamchisi: ish stolidagi chat qutisi, o'ng pastdagi avatar → o'ng panel (takliflar, ogohlantirish),
    «AI-агенты» sahifasida «Агент внутри продукта — АММА» kartasi (ishlangan bitimlar, javobsiz chatlar). Backend: crm/amma (Claude API,
    tool use: get_lead, search_leads, list_tasks, create_task, add_note, pipeline_summary, unanswered_chats). Railway'da
    ANTHROPIC_API_KEY o'rnatilishi kerak (ixtiyoriy AMMA_MODEL); kalitsiz «sozlanmagan» xabari chiqadi.
    («Покупатели» bo'limi bu akkauntda o'chirilgan — ochilganda ish stoliga qaytaradi, shuning uchun klonlanmaydi.)

31. [x] (foydalanuvchi so'rovi 25.10) Ish stoli amoCRM bilan TO'LIQ 1:1: amoCRM'da ish stoli qanday ishlashini to'liq o'rganish —
    «Настроить» rejimi, vidjet qo'shish/o'chirish/surish, istalgan statistikani vidjet qilib yaratish (vidjet turlari, manba,
    filtrlar, davr, voronka/xodim), joylashuvni saqlash — hammasini bizga ko'chirish.
    31b. [x] (foydalanuvchi so'rovi 25.10) Voronkadagi istalgan filtr natijasini ish stoliga qo'shish (amoCRM: filtrdan
    «добавить на рабочий стол»), 2-3 xil ko'rinishda (son, bosqichlar bo'yicha ro'yxat, diagramma) — amoCRM'dagi barcha ko'rinishlar.
32. [x] (foydalanuvchi so'rovi 26.10) Eski CRM qoldiqlarini tozalash, eski versiyadagi kerakli funksiyalar yangisida bo'lishi:
    - [x] kartochkadan qo'ng'iroq (telefon menyusi), mahsulotlar katalogi va bitimdagi mahsulotlar, forma «rahmat» xabari va rangi,
      teglarni birlashtirish; eski demo (mock) rejim, ishlatilmaydigan metod/komponentlar olib tashlandi
    - [x] eski scripts/smoke tekshiruvlari E2E'ga ko'chirildi (birinchi sozlash, FB webhook), skript o'chirildi
33. [x] (foydalanuvchi so'rovi 26.10) Telefoniya eski versiyadagidek ishlashi: OnlinePBX + MicroSIP + tel:.
    CRM'da raqam yonidagi «Qo'ng'iroq qilish» bosilganda MicroSIP (OnlinePBX'ga ulangan) avtomatik qo'ng'iroq qiladi
    (softphone rejimi, tel:/sip:/callto: sxemasi), qo'ng'iroq jurnalga yoziladi, kiruvchi/chiquvchi qo'ng'iroqlar
    OnlinePBX webhook orqali bitimga bog'lanadi. Eski versiya (ae16497) bilan solishtirib tekshirish, xatolarni topib tuzatish.
    Bajarildi: raqam yonida bir bosishli qo'ng'iroq tugmasi (MicroSIP tel:), qo'ng'iroq usuli sotuvchiga ham ko'rinadi;
    qo'ng'iroq bitimga KONTAKT telefoni bo'yicha ham bog'lanadi (oldin faqat bitim telefoni — mavjud mijozga dublikat yaratilardi),
    bitim kartochkasi lentasi qo'ng'iroq/xabarlarni o'zi yangilaydi; test/e2e/50-telephony (7 test).
    OnlinePBX panelidagi webhook manzili — Sozlamalar → Telefoniya'da ko'rsatilgan manzil (?secret= bilan).

34. [x] (foydalanuvchi so'rovi 26.10) Telefoniya amoCRM + OnlinePBX vidjeti mantig'ida (eski CRM'dan to'g'ridan-to'g'ri ko'chirmasdan).
    amoCRM'da o'rganildi (Маркет → onlinePBX vidjeti tavsifi va sozlamasi):
    - bir bosishda qo'ng'iroq (bor: raqam yonidagi tugma / raqam menyusi);
    - kiruvchi qo'ng'iroqda qalqib chiquvchi oyna: mijoz nomi, kartochkaga o'tish; sozlama «Показывать всплывающие уведомления?»;
    - yangi raqamdan kiruvchi → kontakt avtomatik yaratiladi (+ «Неразобранное»); o'tkazib yuborilgan → mas'ulga vazifa;
    - qo'ng'iroqlar tarixi va yozuv kartochkada (bor);
    - kiruvchi qo'ng'iroqni kontakt mas'uliga yo'naltirish — OnlinePBX tomonidagi funksiya (CRM'dan mas'ul ichki raqamini berish imkoniyatini o'rganish).
    Eski CRM'dagi «Qo'ng'iroqlar» ro'yxatining amoCRM'dagi o'rni: Аналитика → Список событий → Типы событий → «Звонки»
    (Входящий/Исходящий звонок) — alohida sahifa emas (35-band).
    Bajarildi: kiruvchi qo'ng'iroq oynasi (mijoz nomi, «Перейти в карточку», ovoz; Sozlamalar → Telefoniya'da yoqish/o'chirish);
    jiringlayotgan qo'ng'iroq «ringing» (oldin darhol «o'tkazib yuborilgan» bo'lardi); yangi raqam → kontakt + Saralanmagan bitim;
    o'tkazib yuborilgan → mas'ulga «Qayta qo'ng'iroq qiling» vazifasi (takrorlanmaydi; eski tarix sinxronida faqat so'nggi sutka).
    Ochiq: qo'ng'iroqni mas'ulga yo'naltirish OnlinePBX panelida sozlanadi (CRM'da API yo'q).
35. [x] Аналитика → Список событий amoCRM kabi: filtr paneli (Все события / Мои события / Сегодня / Вчера / Месяц / За все время,
    «Все сущности», «Типы событий» guruhlari bilan), ro'yxatga qo'ng'iroqlar (yozuvni tinglash/yuklab olish) va chat voqealari
    (Входящее/Исходящее сообщение, Беседа создана/закрыта, Внутреннее сообщение) ham tushadi.
    Bajarildi: filtr paneli (5 preset, davr, menejerlar, obyekt, turlar qidiruv/hammasini tanlash bilan, oldin/keyin qiymat),
    qo'ng'iroqlar (davomiylik, raqam, xodim, tinglash/yuklab olish), kiruvchi/chiquvchi xabarlar, yopilgan suhbatlar, bitimga havola,
    umumiy son. MultiSelect uslublari endi har sahifada yuklanadi.
36. [x] Bitim lentasi (chat tarixi) amoCRM mantig'ida. amoCRM'da: tepada «Поиск и фильтр» — chapda «Все события / Только чаты /
    Только чаты с клиентами», o'ngda «Сообщения чатов», «Связанные объекты», «Типы событий» (Активные задачи, Входящий звонок,
    Выполненные задачи, …); oy/kun bo'yicha guruhlash; tizim voqealari yig'ilgan «Создание: N события — Развернуть»;
    xabarlar «Беседа № A8176» suhbatlariga bog'langan, «Закрыть», yopilgan suhbat bir qatorga yig'iladi; xabarda vaqt, muallif,
    kanal va holat («Доставлено»). Bizda bor: suhbat bloki va «Yopish», xato belgisi. Yo'q: lenta filtri, yig'ilgan tizim
    voqealari, suhbat raqami, yetkazildi/o'qildi holati, oy ajratgichlari.
    Bajarildi: «Поиск и фильтр» paneli (3 preset, xabarlar, bog'langan obyektlar, 11 tur; «…: Все»), haqiqiy suhbat raqami
    (migratsiya: crm_conversations.number, crm_messages.convNo; yopilgan suhbatga mijoz yozsa — yangi raqam), eski/yopilgan suhbat
    bitta qatorga yig'iladi, xabar holati (Отправлено/Доставлено/Прочитано; Messenger/Instagram message_reads), oy sarlavhalari,
    chat jurnali (email) lentada va voqealarda takrorlanmaydi; IMBOX ham shu raqamlar bilan. test/e2e/60-chat.
37. [ ] (foydalanuvchi so'rovi 26.10) Sozlamalar bo'limi amoCRM bilan har bir detalda bir xil: amoCRM «Настройки»dagi har bir sahifa
    (Общие, Пользователи, Чаты и мессенджеры, Безопасность, Коммуникации, …) bilan bizdagini birma-bir solishtirib, farqlar
    ro'yxatini tuzish va bir xil qilish.
    Farqlar (amoCRM ko'rildi 26.10):
    a) [x] Profil: amoCRM'da alohida sahifa /settings/profile «Настройки профиля» (akkaunt paneli → «профиль»): avatar, ID
       пользователя (nusxalash), Language/Язык, Имя, Телефон, Email, Пароль (••••• → almashtirish), Примечание; «Безопасность» →
       «Сеансы» (brauzer+OS, oxirgi kirish, IP, «Текущий», har biri «Выйти»); «Настройки уведомлений» (tur × kanal jadvali);
       «Доступ к аккаунту». Bizda: kichik modal (til + parol). → Profil sahifasi, sessiyalar (refresh-token oilasi = sessiya).
    b) [x] Общие: amoCRM'da «Язык» yo'q (u profilda) → olib tashlash. «Товары» (katalog yoqish/o'chirish) qo'shish — o'chsa
       Ro'yxatlar → Mahsulotlar va kartochkadagi «Mahsulotlar» yashiriladi. Yo'q (keyinroq, tarif/katta funksiya): Периодические
       покупки, Счета/покупки, Личные чаты, Кабинет клиента, Автоматическая загрузка больших файлов, Удаление файлов.
    c) [x] Безопасность: amoCRM'da faqat «Белый список IP-адресов» + «Резервное копирование». Bizdagi «Смена пароля» → profilga.
       «Резервное копирование» qo'shish (admin barcha ma'lumotni JSON arxiv qilib yuklab oladi).
    d) [x] Чаты и мессенджеры: amoCRM'da kanal ulash bloki yo'q (u amoМаркет'da) → Telegram blokini olib tashlash (Integratsiyalarda
       bor). Qo'shish: «Меню imBox + центр нотификаций» / «Центр нотификаций» tanlovi, «Отмечать событие, если превышено время
       ответа на сообщение» (daqiqa). Beseda qoidalari matni amoCRM'dagidek («…в последнем созданном покупателе…» bizda покупатели
       yo'q — sdelka). Pro-tarif bloklari (Список ботов, Онлайн чаты, Сокращать ссылки, Типовые вопросы, Обращения и NPS) — keyin.
    e) [x] Пользователи: amoCRM'da guruhlar (otdel: ADMINS, CALL CENTRE…) rollardan alohida; «ГРУППА» ustuni guruhni ko'rsatadi.
    f) [x] Chap panel: amoCRM tartibi — Общие настройки, Счет и оплата, Пользователи, Чаты и мессенджеры, Безопасность (27.10 tartib tenglashtirildi; «Hisob va to'lov» bizda qo'lda to'lov sahifasi). amoAI kerak emas.
    g) [x] Huquqlar matritsasi amoCRM kabi: qatorlar — Сделки, Контакты, Компании, Задачи, Товары, har voronka «Неразобранное» va
       bosqichlari; ustunlar — Создание / Просмотр / Правка / Удаление / Экспорт; darajalar — Запрещено / Если ответственный /
       Для группы / Разрешено (backendda ko'rinish va amallar shu darajaga qarab cheklanadi). Hozir bizda oddiy ruxsat kalitlari.
       Bajarildi: Role.rightsJson + common/rights (RightsService): bitimlar ro'yxati/voronka/eksport/ommaviy amal/analitika
       (leadConds orqali), kartochka va uning amallari, vazifalar (ro'yxat + tahrir/o'chirish), kontakt/kompaniya, imBox, qo'ng'iroqlar,
       mahsulotlar; «Неразобранное» voronka bo'yicha. Standart — hammasi «Разрешено» (eski xatti-harakat). test/e2e/75-rights.
    h) [x] Profil → «Настройки уведомлений»: tur (yangi vazifa, bugungi/kechikkan vazifa, bitim/so'rov, chat, avtomatlashtirish)
       × kanal (markaz, brauzer oynasi). Ikkalasi o'chsa yozilmaydi; brauzer — Notification API (ruxsat so'raladi).
       Keyin: Telegram kanali, «Один раз в день» rejimi, «Регулярный отчет».
    Bajarildi (a–e): /settings/profile sahifasi (avatar, ID, til, ism, telefon, email, parol, izoh), «Сеансы» — har kirish
    alohida sessiya (sid tokenda), «Выйти» boshqa qurilmani darhol chiqaradi, parol almashsa boshqa sessiyalar yopiladi; Umumiy →
    «Язык» olib tashlandi, «Товары» yoqish/o'chirish; Xavfsizlik → parol profilga ko'chdi, «Резервное копирование» (JSON, oqim,
    maxfiy maydonlarsiz); Chatlar → Telegram bloki olib tashlandi, «Меню imBox + центр нотификаций» / «Центр нотификаций»
    (imBox menyudan yashiriladi), «Отмечать событие, если превышено время ответа» (imBox'da qizil); Foydalanuvchilar → guruhlar
    alohida model (crm_user_groups, mavjudlari rol nomi bilan ko'chirildi), kartochka: Активность, Группа, huquq profili tablari.
    test/e2e/70-profile.

38. [ ] (foydalanuvchi so'rovi 26.10) BARCHA bo'limlar amoCRM bilan har bir detalda — 34-37-bandlardagi usulda: avval amoCRM'da
    bo'lim qanday ishlashini, nomlar, joylashuv, filtrlar, menyular, holatlar, bo'sh holat matnlarini o'rganish (faqat ko'rish),
    keyin bizdagi bilan birma-bir solishtirib farqlar ro'yxatini shu yerga yozish va bir xil qilish. Navbat:
    a) Ish stoli  b) Bitimlar (voronka, ro'yxat, kartochka, saralanmagan, dublikatlar, import)  c) imBox  d) Vazifalar (ro'yxat,
    kalendar)  e) Ro'yxatlar (kontaktlar, kompaniyalar, mahsulotlar, kartochkalar)  f) Analitika (barcha hisobotlar, Список
    событий, Звонки, Цели)  g) AI-agentlar va botlar  h) amoМаркет / integratsiyalar  i) Sozlamalar (37-band)  j) umumiy: chap menyu,
    bildirishnomalar, akkaunt paneli, qidiruv.
    a) Ish stoli — farqlar (26.10): [x] Amma qutisi amoCRM'dagidek (chapda katta avatar halqa bilan, ko'p qatorli maydon, kamalak
       ramka, yumaloq yuborish); [x] filtr holati manzilda (?sel=all|my|u:…|g:…&period=…&pipeline_id=…); [x] «Мои ▾» — qidiruvli
       ro'yxat: bo'limlar rangli sarlavha + «Весь отдел», ulardagi xodimlar (crm/members → groups). Qolgan bloklar (voronka
       lentasi, vidjetlar, «Настроить», «События») avval moslangan.
    b) Bitimlar — farqlar (26.10): [x] kartochkada vazifa holati faqat nuqta (matn tooltip'da), kontakt telefoni pastki qatorda
       chip (standart maydonlarda); [x] ochilganda filtr yo'q («Поиск и фильтр», hamma bitimlar) — oldin «Открытые сделки».
       [x] kartochka: bosqichda turgan muddat «(130 дней)» (oldin sana), «Дубль?» pushti chip — shu telefon/email bilan boshqa
       bitimlar ro'yxati.
       [x] «Найти и объединить дубли»: maydonlar «Имя / Отв-ный / Статус», status — voronka + rangli bosqich chipi, tugmalar
       oddiy yozuvda. [x] Import: .ods, «Примечание» ustuni (bitimga izoh), «Создание» huquqi. [x] Saralanmagan: chatdan
       kelganda hover'da faqat qizil savat, kartani bosqichga sudrash — qabul, «O'chirish» zonasiga — rad etish. test/e2e/80-import.
    c) imBox / kartochka lentasi — farqlar (26.10): [x] bitim yopilganda lentada katta blok («Сделка закрыта и не реализована
       26.10.2026, Admin; sabab»); [x] mijoz chati bo'lsa yozish maydoni «Чат» rejimida ochiladi; [x] ichki chat «Чат с <hamkasb>»
       (standart — mas'ul), lentada «Admin → Akmal» pufakcha, oluvchiga bildirishnoma, voqealar ro'yxatida. test/e2e/85-team-chat.
    d) Vazifalar — [x] filtrda sana oralig'i faqat «Период» tanlanganda; [x] oy kalendarida oy nomi faqat oyning 1-kunida.
       Lenta, «День/Неделя/Месяц», filtr presetlari avval moslangan.
    e) Ro'yxatlar — kontaktlar/kompaniyalar jadvali bir xil (telefon yonidagi qo'ng'iroq tugmasi — MicroSIP uchun ataylab qoldirildi).
    f) Analitika — [x] «Аналитика» oxirgi ochilgan bo'limda ochiladi («Список событий» ham); [x] voqealar ro'yxatida sana doim
       vaqt bilan, ichki chat qatori «→ oluvchi: matn», «Новая сделка» qiymatsiz. Hisobotlar (Анализ продаж, Сводный, По
       сотрудникам, Звонки, Цели) avval moslangan.
    g) AI-agentlar va botlar — [x] «Агент внутри продукта»: katta Amma kartochkasi (chapda tavsif + avatar, o'ngda «За последние
       7 дней»: ishlangan bitimlar, javobsiz chatlar); [x] «Расходование токенов» — amoCRM'da «Скоро», bizda haqiqiy: har Amma
       so'rovining kirish/chiqish/kesh tokenlari kunlar bo'yicha (amma:stats), 14 kunlik ustunli grafik; [x] jadval sarlavhasi
       «НАЗВАНИЕ». «Внешние агенты» (pullik tarif) — qo'yilmadi.
    h) Market — «Установленные» ulangan integratsiyalarni ko'rsatadi (prod'da tekshirildi); amoCRM do'kon katalogi bizga kerak emas.
    j) Umumiy — [x] bildirishnomalar markazi: sarlavha — voqea turi («Задача на сегодня», «Просроченная задача», «Новая заявка»),
       pastida bitim/vazifa nomi; ruscha interfeysda ham to'liq tarjima.
    i) Sozlamalar — 37-band.
    20.12 (localhost, QA + amoCRM bilan qayta solishtirish): Ish stoli — davr va «Все/Мои» alohida bloklar, «Настроить» amo
       uslubida, period=day manzili, vidjetda top-3 + «Другие»; Analitika — «Новые» bloki o'lchami; Sozlamalar → Umumiy matnlar,
       Foydalanuvchilar (profil nomi faqat birinchi huquq ustunida), Chatlar (amo tartibi, «Список ботов», «Обращения и NPS»);
       qidiruvda Enter/Esc panelni yopadi, term=; /contacts/list/* manzillari. BUGLAR: kontakt telefoni birinchi belgidan
       keyin yo'qolardi (bitim + kontakt kartochkasi); telefon/emailli kontaktsiz bitimlar — kontakt avtomatik (forma, Lead Ads,
       yangi bitim, eski ma'lumot backfill), kontakt mas'uli = bitim mas'uli. QOLDI: Xavfsizlik — amo'da IP/zaxira yig'iladigan
       bo'limlar + Enterprise bloklar (bizga kerak emas).
    20.12 (2-qism): bitim lentasi — «Новый этап: [VORONKA | rangli bosqich] из …»; Ro'yxatlar — telefon tagiga chizilgan,
       qo'ng'iroq tugmasi hover'da, «Списки» oxirgi ro'yxatni eslaydi, /contacts/list → «Все контакты и компании»;
       Analitika: Анализ продаж (xira namunaviy voronka + «Мало данных», prognoz doirasi «Всего продаж»), Сводный отчет
       (tablar sarlavha qatorida, top-6 + «Показать все», «Контакты» va «Задачи» bloklari, /crm/analytics/summary),
       Отчет по сотрудникам (hozirgi ochiq bitim/vazifalar, barcha xodimlar, «14 дек 2026 — сегодня»),
       Список событий (obyekt havola, bog'lanmagan qo'ng'iroq → kontakt/raqam).
    20.12 (3-qism): Звонки, Цели, AI-agentlar, Маркет, Счет и оплата, amoCRM manzil taxalluslari; katta audit (xavfsizlik IDOR/huquq, unumdorlik) — TEST-REPORT.md.
    20.12 (4-qism): profil — «Двухфакторная аутентификация» (TOTP, QR, admin tiklashi), bildirishnomalarda «EMAIL» kanali.
    k) Keyinga qoldirilganlardan: [x] «Обращения» — javobsiz suhbatni N soat/kundan keyin avtomatik yopish (Robot, har 10 daqiqa;
       mijoz qayta yozsa yangi raqamli suhbat).
       [x] «Сокращать ссылки» — mijozga yuborilgan havolalar /api/v1/l/:code qisqa havolasiga almashadi; mijoz bosganda 302, bitim
       lentasida «Клиент перешёл по ссылке», mas'ulga bildirishnoma (PUBLIC_URL kerak). test/e2e/60-chat.
       [x] Bildirishnoma kanali Telegram: profilda «Telegram'ga ulash» (t.me/<bot>?start=<kod>, bir martalik 15 daqiqalik kod),
       ulangach «TELEGRAM» ustuni paydo bo'ladi (standart o'chiq), yoqilgan turlar bot orqali keladi. Qolgan: «kuniga bir marta».
       [x] «kuniga bir marta 18:00» jamlanma (Toshkent vaqti). [x] «Типовые вопросы» — Sozlamalar → Chatlar: mavzu + kalit so'zlar →
       shablon bilan javob yoki Salesbot ishga tushirish, ishga tushishlar hisobi, e'tiborsiz iboralar; faqat bot javob kutmayotganda.
       [x] «Регулярный отчет» — profilda: har kuni tanlangan soatda (Toshkent) shaxsiy natijalar Telegram'ga + «Hozir yuborish».
       [x] «Онлайн чаты» — Sozlamalar → Chatlar: sayt vidjeti (nom, salomlashuv, rang, faol), `<script>` kodi; mehmon yozsa bitim +
       suhbat (kanal «Onlayn chat»), operator javobi vidjetda (4 soniyalik polling), imBox belgisi; ommaviy API /api/v1/webchat/:kalit/*,
       rate-limit. [x] NPS («Обращения и NPS»): suhbat yopilganda baho so'rovi (Telegram/Messenger/Instagram/Onlayn chat), mijoz 1–10
       yozsa lentada «Baho» + mas'ulga bildirishnoma, rahmat xabari, suhbat qayta ochilmaydi; Sozlamalarda o'rtacha/NPS/taqsimot.
       Qolgan pullik bloklar: tashqi AI-agentlar, davriy xaridlar, hisob-fakturalar.

39. [ ] (foydalanuvchi so'rovi 27.10) Haftalik kuzatuvchi: har hafta amoCRM'da yangi qo'shilgan/o'zgargan narsalarni topib, loyihaga
    avtomatik shunday qilib klonlash. Ishlash tartibi: rejalashtirilgan vazifa `amo-clone-weekly-watch` (har dushanba) →
    amoCRM'ni faqat KO'RADI (hech narsani o'zgartirmaydi) → `docs/amo-clone/WATCH.md` dagi oldingi holat bilan solishtiradi
    (menyular, Sozlamalar chap paneli, har bo'lim «…» menyusi, filtrlar, ustunlar, «Обновление» yangiliklari) → farqlarni shu
    rejaga yozadi → bir xil qilib amalga oshiradi (37–38-bandlardagi usulda: test, commit, push) → WATCH.md ni yangilaydi.
    amoCRM'ga kirilmagan bo'lsa — to'xtab, WATCH.md ga eslatma qoldiradi (parol so'ralmaydi).

40. [x] (foydalanuvchi so'rovi 27.10; tanlandi: «Dono») O'zimizning AI-agent: «Amma» (amoCRM'niki) o'rniga o'zbekcha, kreativ nom (ism bo'lishi shart
    emas) + personaj (xarakter, ovoz, muomala uslubi, tashqi ko'rinish/avatar) o'ylab topish va CRM'ga joylash:
    a) nom va personaj tavsifi (taklif ro'yxati: «Dono», «Zukko», «Mirzo», «Oqshom», «Barchin»…) — foydalanuvchi bilan kelishib tanlanadi;
    b) joylash: ish stolidagi qutisi, o'ng panel (FAB/sarlavha), «AI-агенты и боты» kartochkasi, bildirishnoma/chat sarlavhalari,
       tizim prompti (Amma haqidagi barcha matn va ruscha tarjimalar), avatar (SVG, uz/ru mos), test va hujjatlar;
    c) personaj muomalasi: salomlashuv, xato/«sozlanmagan» holatidagi gaplar, hazil darajasi — tizim promptida.
    Bajarildi: nom «Dono» (barcha kod, fayl, ruscha «Доно»); personaj — docs/amo-clone/DONO.md (milliy ustoz-maslahatchi: Samarqand
    firuza, do'ppi bodom naqshli, atlas yoqa; «siz»lab, iliq, maqol bilan, «Barakalla!»); yangi SVG avatar; tizim prompti, salom,
    taklif, kartochka tagline'i. Statistika kaliti (amma:stats) eski ma'lumot yo'qolmasligi uchun o'zgarmadi.

41. [x] (foydalanuvchi so'rovi 27.10) URL/navigatsiya — standart qoidalar: har sahifa o'z manziliga ega, nomlar mazmunli (prefikssiz, `/crm` kerak emas —
    foydalanuvchi qarori). Yangi manzillar: `/dashboard`, `/leads/pipeline/:id`, `/leads/list`, `/leads/new`, `/leads/:id`, `/inbox`, `/inbox/:leadId`,
    `/tasks/{line,list,calendar/{day,week,month}}`, `/contacts`, `/contacts/new`, `/contacts/:id`, `/companies…` (xuddi shunday), `/products`,
    `/stats/{pipeline,consolidated,activities,calls,goals}`, `/events`, `/settings/{general,users,chats,security,profile,pipelines/:id,fields/:entity}`,
    `/integrations`, `/bots`; ochiq forma `/lead/:slug`. Eski manzillar (`/todo`, `/imbox`, `/amo-market`, `/leads/detail/:id`, `/contacts/list`…) yangisiga
    yo'naltiriladi (param/query/hash saqlanadi — bildirishnoma va Facebook qaytish havolasi buzilmaydi). Noma'lum manzil — 404 sahifa;
    kirmagan foydalanuvchi `/login?next=…` ga, kirgach shu joyga qaytadi (faqat ichki yo'l); brauzer `<title>` har bo'limda. UI smoke eski manzillar
    yo'naltirishi va 404 ni tekshiradi. Qoldi (ixtiyoriy): bitim kartochkasi tablari va Integratsiyalar tablarini ham URL (`?tab=`) ga chiqarish, breadcrumb.
42. [~] AMALGA OSHIRILDI 26.10 (qo'lda to'lov: karta + Telegram chek + litsenziya kodi, `backend/src/billing`, `/settings/billing`, scripts/license.mjs, docs/amo-clone/PRICING.md). 27.10: OnlinePBX litsenziyalar modeliga o'tkazildi — har kod alohida litsenziya qatori (plan, users, from–until), o'rindiqlar faol qatorlar yig'indisi, oldindan to'langan kelajak davr o'zi faollashadi; kod turlari renew/new/addon (`--type`), addon narxi qolgan kunlarga proporsional (kunlik = oylik/30); eski holat lazy ko'chiriladi; «Hisob va to'lov» va Telefoniya → Litsenziyalar sahifalarida faol/kelajak ro'yxatlar (batafsil: PRICING.md «Litsenziyalar modeli»). Tarif imkoniyatlari (feature gating, `@RequireFeature`) BAJARILDI: Kengaytirilgan — avtomatlashtirish/Salesbot, KPI va rejalar, kataloglar (yozish); Professional — zaxira nusxa, mijoz savollariga avto-javob; faqat BILLING_ENFORCE=1 da, sinov davrida hammasi ochiq, obuna tugasa faqat backup (ma'lumotni olib chiqish) ochiq. QOLDI: prod'da BILLING_* o'zgaruvchilarini o'rnatish va cheklovni yoqish (foydalanuvchi). (foydalanuvchi so'rovi 27.10; QAROR 26.10: Payme/Stripe KERAK EMAS — to'lov QO'LDA: karta raqami + chek Telegramdagi adminga, tasdiqni super-admin qo'lda beradi; tariflar/narx foydalanuvchi o'ylab aytadi) Stripe orqali to'lov va obunalar (billing). Muhim: Stripe O'zbekistonda ro'yxatdan o'tgan biznes uchun
    to'g'ridan-to'g'ri qo'llab-quvvatlanmaydi (hisob xorijiy yuridik shaxs — masalan AQSh LLC/Stripe Atlas — orqali ochiladi; mahalliy
    to'lovlar uchun Payme/Click/Uzum alohida). Reja: to'lov provayderi abstraksiyasi + Stripe Checkout/Customer Portal/webhook; tariflar
    (plan), sinov muddati, o'rindiq (foydalanuvchi) bo'yicha yoki tarif bo'yicha narx, limitlar (foydalanuvchi, bitim, kanal), holatlar
    (trial → active → past_due → canceled), cheklov o'rnatish (to'lanmasa faqat o'qish), hisob-fakturalar, «Счет и оплата» sahifasi
    (amoCRM'dagi kabi) — Sozlamalar → Hisob va to'lov. Kalitlar faqat Railway o'zgaruvchilarida (STRIPE_SECRET_KEY,
    STRIPE_WEBHOOK_SECRET). Tariflar tuzilmasi foydalanuvchi bilan kelishiladi.

43. [~] TAYYOR (sinalmagan): `deploy/` — compose (Postgres+Caddy), new-customer.sh, update.sh, backup.sh (age+rclone), check-backup.sh, restore-drill.sh, harden.sh, README. Rahbar qulfi (LeaderService, app_settings ijarasi; barcha fon taymerlari faqat rahbarda) BAJARILDI + test. Haqiqiy serverda sinash (foydalanuvchi VPS olgach), B daraja replikatsiya QOLDI. (foydalanuvchi so'rovi 26.10) Railway'dan o'z serverimizga (VPS) ko'chish. Reja: Docker Compose (ilova + umumiy Postgres + Caddy HTTPS),
    har mijoz uchun alohida nusxa (subdomen), `new-customer` skripti, har kecha `pg_dump` zaxira (boshqa joyga), yangilash skripti.
    Server joyi: O'zbekiston fuqarolari shaxsiy ma'lumoti (telefon, ism) uchun mahalliy server xavfsizroq (Shaxsiy ma'lumotlar qonuni, 2026-03 tahriri).
    Xarajat hisobi chatda berildi (6–20$/server, 1 serverga ~4–10 mijoz). Qaror kutilmoqda: server provayderi va joyi.

44. [~] (foydalanuvchi so'rovi 26.10) «Xarajat» tarifi — eksklyuziv mijozlar faqat haqiqiy xarajatni to'laydi (server ulushi + zaxira + domen; Dono — mijozning
    o'z kaliti). Tarif menyusida KO'RINMAYDI, faqat bizda (back-office): `scripts/license.mjs --plan cost --users N --months 3|6|12 --customer "Nom"` bilan kod
    beramiz — to'lovni olgach. Hisob boshqa mijozlardek ishlaydi; eng kam 3 oy oldindan to'lov, tugasa amoCRM kabi cheklanadi (3 kun qo'shimcha, so'ng faqat
    o'qish; BILLING_ENFORCE=1). Xavf: xarajatim mijoz hisobiga o'tmasligi uchun — faqat oldindan to'lov, har chorakda xarajat qayta hisoblanadi, Dono/SMS
    kabi o'zgaruvchan xarajat mijoz kaliti orqali. Qoldi: back-office jadvali (har mijoz bazasi hajmi/trafigi — haqiqiy xarajatni o'lchash).

45. [~] (26.10 YANGI QAROR: «Telefoniya» CRM chap menyusida alohida bo'lim — /pbx/*, OnlinePBX ko'rinishi 1:1: Roboto, #EFEEF5/#F7F7FA/#4E4963/#0D71D7/#01C716; yuqori menyu Bosh sahifa·ATS sozlamalari·Qo'ng'iroqlar·Chatlar·Analitika·Servislar; eski manzillar yo'naltiriladi) 1-BOSQICH BAJARILDI (PbxProvider interfeysi, PbxGateway, OwnPbxProvider stub). 2-BOSQICH (boshqaruv paneli): backend modullar/qora ro'yxat/musiqa/chiquvchi qoidalar + «Telefoniya (ATS)» sahifasi (/settings/pbx/{incoming,outgoing,blacklist,music,diagnostic}) BAJARILDI (168/168). Asterisk generatori (pjsip/extensions/queues, matn testlari + oldindan ko'rish) BAJARILDI (173/173), haqiqiy Asterisk'da sinalmagan. «Qo'ng'iroqlar jurnali» (/calls: plitalar, filtrlar, suhbat/jiringlash, jami, yozuvni tinglash; call_logs.talkSec/hangup/rating) BAJARILDI (174/174). Qo'ng'iroq hisobotlari (/calls/reports: xodimlar guruhi, xodim, o'tkazib yuborilganlar, muvaffaqiyatli/muvaffaqiyatsiz; /crm/calls/stats) BAJARILDI (175/175). Callback vidjeti (sayt skripti, ommaviy so'rov → lid+vazifa+ixtiyoriy avto-terish, tezlik cheklovi; Telefoniya → Callback vidjeti) BAJARILDI (178/178). Avto-qayta qo'ng'iroq (sof tanlash funksiyasi + timer rahbar qulfida + sozlama sahifasi) BAJARILDI (184/184). Audio kutubxona (yuklash/tinglash/o'chirish, formalarda va musiqada tanlash, generatorda custom/<id>) BAJARILDI (186/186). Konfigurator (Yealink/Panasonic/Cisco/PhonerLite fayl generatori, /crm POST /pbx/configurator; qurilmada sinalmagan) BAJARILDI (191/191). Asterisk bilan bog'lanish (AMI mijozi, OwnPbxProvider: Originate + CDR → qo'ng'iroqlar jurnali, yozuv fayllari, «Stansiyaga qo'llash» (fayl yozish + AMI reload), deploy/asterisk asosiy konfiguratsiyalari va compose profili) BAJARILDI, soxta AMI bilan testlandi (198/198). Jonli kiruvchi oyna (dialplan UserEvent CrmRing → call_start) va brauzer WebRTC telefonining o'z stansiya WSS manziliga ulanishi BAJARILDI (200/200). DIAGNOSTIKA 27.10: injeksiya himoyasi, toll-fraud, callback limitlari, CDR bog'lanishi (CRM_UUID), qora ro'yxat/chiquvchi qoida, pickRecalls, AMI keepalive, hisobot validatsiyasi tuzatildi (225/225). Frontend UI qolgan: callback prefiks/limit, yozib olish yoqish, xodim webrtc sozlamasi. 27.10 HAQIQIY ASTERISK 23 (Docker) bilan sinaldi: ichki/kiruvchi/chiquvchi qo'ng'iroq (soxta provayder trunk), navbat, qora ro'yxat, IVR audio (ffmpeg), yozuv, CDR→CRM, brauzer telefoni (ws) — topilgan xatolar tuzatildi (docs/amo-clone/SERVER-DAY.md, scripts/pbx-live). 28.10 SERVISLAR BAJARILDI va jonli Asterisk 23 da sinaldi: ovoz sintezi (espeak/Azure/Google, POST /pbx/tts → audio kutubxona, sutkalik limit), sifat bahosi (crm-rate IVR, UserEvent CrmRate → call_logs.rating, kiruvchi va chiquvchi; hisobot: o'rtacha/taqsimot/past baholar), avtoinformator (kampaniyalar, CSV import, rahbar runner, soxta provayder orqali 3 raqam sinovi), Chatlar → Sozlamalar tabi, hisobotlarda davr/xodim/guruh filtri; topilma: AMI `user` huquqi yo'q edi (CrmRing/CrmRate kelmasdi) — tuzatildi (docs/amo-clone/PBX.md «Servislar»). 29.10 AI-MENEJER BAJARILDI (OnlinePBX «ИИ-менеджер»): call_ai jadvali, STT provayderlari (OpenAI Whisper | Deepgram | Azure | mock), Claude tahlili (structured outputs + qat'iy sxema, prompt-injection himoyasi), rahbar fon ishchisi (30 s, ≤2 parallel, kunlik limit, ≤2 qayta urinish), bitim lentasiga «AI xulosa» (bir marta) va ixtiyoriy vazifa, huquqlar bo'yicha ro'yxat, retainDays tozalash; UI Servislar → AI-menejer, bitim kartochkasi va jurnalda AI; kerakli env: OPENAI_API_KEY | DEEPGRAM_API_KEY | AZURE_STT_KEY+AZURE_STT_REGION, ANTHROPIC_API_KEY (docs/amo-clone/PBX.md «AI-menejer»); haqiqiy kalitlar bilan sinalmagan. QOLDI: haqiqiy operator trunki va haqiqiy server (docs/amo-clone/PBX.md «Haqiqiy serverda tekshirish kerak»), Azure/Google haqiqiy kalit bilan sinov, SIP-diagnostika. Klon katalogi: docs/amo-clone/PBX-CLONE.md. (foydalanuvchi so'rovi 26.10) O'z telefon stansiyamiz (PBX, Asterisk) — dizayn: docs/amo-clone/PBX.md. 1) PbxProvider qatlami, 2) Asterisk sinov (ichki qo'ng'iroq, WebRTC, hodisalar, yozuv),
    3) SIP trunk (operator tanlanishi kerak), 4) navbat/IVR, 5) ishonchlilik. Boshlash sharti: 1–2-bosqich operatorsiz; 3-bosqich operator shartlari aniq bo'lgach.

46. [~] BAJARILDI (asosiy qismi): barcha «Yuklanmoqda…» yozuvlari olib tashlandi, useApi standart 60 s fon yangilanishi + sahifaga qaytganda yangilash, UI-smoke «Yuklanmoqda» yo'qligini tekshiradi (200/200). 19 ta sahifa/komponent yuklovchisi useApi'ga o'tkazildi (BotsPage, TagsManage, BotBuilder, ImBox, AmoShell sozlamalari, Dashboard maketi, Mahsulotlar, Sozlamalar va b.). QOLDI (ataylab tegilmagan, forma-draft/maxfiy): LeadCard asosiy effekti, IntegrationsPage yig'ma effekti, IntegrationsFacebook/Pbx konfig formalari, ProfilePage, TasksPage iCal/task-types. (foydalanuvchi so'rovi 27.10) Butun tizimda «Yuklanmoqda…» yozuvlarini olib tashlash va kesh+fon yangilanishi: sahifa yangilanganda (F5) ham hech qayerda «Yuklanmoqda» chiqmasin — oxirgi ma'lumot keshdan (localStorage) darrov ko'rinsin; barcha ma'lumot har 1 daqiqada fonda bazadan jimgina yangilansin; tizim «o'ylanib» turmasin. Hozirgi holat: `frontend/src/lib/useApi.js` SWR keshi bor (localStorage + RAM, refreshMs ixtiyoriy); lekin ko'p sahifalar hali `t('Yuklanmoqda…')`/skeleton ko'rsatadi (kesh bo'sh bo'lgan birinchi kirishda) va useApi'dan tashqari to'g'ridan-to'g'ri fetch qiladigan joylar bor. Reja: 1) `grep Yuklanmoqda` bo'yicha hammasini ro'yxatlash; 2) useApi'ga standart refreshMs=60000 va oynaga qaytganda (focus) yangilash; 3) useApi'siz fetch'larni useApi'ga o'tkazish; 4) birinchi kirishda ham skeleton o'rniga bo'sh/oldingi holat (layout sakramasin); 5) Telefoniya (/pbx/*) sahifalarini ham shunday; 6) UI-smoke testga «Yuklanmoqda» matni yo'qligini tekshirish; 7) mobil/PWA'da ham tekshirish.

## Kutilayotgan so'rovlar (navbati kelganda)
- Ruscha til — asos qo'shildi (i18n.jsx, uz/ru, akkaunt panelida almashtirish). Qolgani: har bir yangi bo'lim
  matnlari tarjimasi; Sozlamalar → Umumiy sozlamalarga "Til" maydoni (9-bosqich).
