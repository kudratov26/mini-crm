# Demo video va kod himoyasi ssenariysi

Bu hujjat 3–5 daqiqalik demo video va 20–30 daqiqalik kod himoyasiga
tayyorgarlik uchun. Video yozishdan oldin quyidagi tayyorgarlikni bajaring.

## 0. Tayyorgarlik (video oldidan)

```bash
cp .env.example .env
docker compose up --build
```

Tekshirish:

- [ ] http://localhost:3000 ochiladi
- [ ] http://localhost:8000/api/docs/ Swagger ko'rinadi
- [ ] Demo hisoblar bilan login ishlaydi
- [ ] Dashboard'da ma'lumotlar bor
- [ ] Brauzer zoom 100%, ekran 1440×900 yoki 1920×1080
- [ ] Bildirishnomalar (Telegram, Slack) o'chirilgan
- [ ] Brauzerda faqat kerakli tablar ochiq

Demo hisoblar:

| Rol | Email | Parol |
| --- | --- | --- |
| Admin | `admin@webtexno.uz` | `Admin123!` |
| Menejer | `manager@webtexno.uz` | `Manager123!` |
| Xodim | `shoxrux@webtexno.uz` | `Employee123!` |

---

## 1. Demo video (3–5 daqiqa)

### 0:00–0:30 — Kirish

- Loyiha nomi: **Webtexno Mini CRM**.
- Muammo: mijozlar, topshiriqlar va jamoa nazorati bir joyda emas.
- Yechim: rollarga asoslangan yagona platforma.
- Stack: Django REST + Next.js + PostgreSQL + Docker.

### 0:30–1:00 — Login va Dashboard

1. `admin@webtexno.uz` bilan kiring.
2. Dashboard statistikasini ko'rsating: mijozlar, topshiriqlar, yakunlangan,
   muddati o'tgan.
3. Donut diagramma, muhimlik barlari, haftalik grafik.
4. So'nggi va muddati o'tgan topshiriqlar ro'yxati.

### 1:00–1:50 — Mijozlar

1. **Mijozlar** bo'limiga o'ting.
2. Qidiruv: `Techno` deb yozing — natija filtrlanadi.
3. Saralashni o'zgartiring.
4. **Yangi mijoz** modali: maydonlarni to'ldiring, saqlang.
5. Tahrirlash va o'chirish (soft delete) ni ko'rsating.

### 1:50–2:50 — Topshiriqlar va Kanban

1. **Topshiriqlar** bo'limiga o'ting.
2. Jadval ko'rinishida qidiruv va filtrlarni ko'rsating.
3. **Kanban** ga o'ting: 4 ustun.
4. Kartochkani sudrab holatini o'zgartiring (masalan, `new` →
   `in_progress`).
5. Kartochkani bosing — o'ng panelda tafsilotlar ochiladi.
6. Holat tugmalari orqali `completed` qiling.
7. Izoh qoldiring, izohni tahrirlang.

### 2:50–3:30 — Rollar

1. Chiqing va `manager@webtexno.uz` bilan kiring.
   - Faqat o'zi yaratgan mijozlar va topshiriqlar ko'rinadi.
   - **Foydalanuvchilar** menyusi yo'q.
2. Chiqing va `shoxrux@webtexno.uz` bilan kiring.
   - Faqat o'ziga biriktirilgan topshiriqlar.
   - **Mijozlar** menyusi yo'q, topshiriq yaratish tugmasi yo'q.
   - Holatni o'zgartirish va izoh qoldirish mumkin.

### 3:30–4:00 — Admin panel va API

1. Admin bilan `/users` sahifasida foydalanuvchi yaratish va
   faolsizlantirishni ko'rsating.
2. http://localhost:8000/api/docs/ — Swagger, endpointlar, JWT authorize.
3. http://localhost:8000/api/redoc/ — Redoc.

### 4:00–4:30 — Yakun

- Docker bilan bir buyruqli ishga tushish.
- 55 ta backend test.
- README va hujjatlar.
- Git branch strategiyasi va merge requestlar.

---

## 2. Kod himoyasi (20–30 daqiqa)

### Blok 1 — Loyiha tuzilishi (3 daq.)

- Nega alohida app'lar: `accounts`, `clients`, `tasks`, `dashboard`,
  `common`?
- `config/` nima qiladi?
- Frontend App Router tuzilishi, `(app)` route group nima uchun?

### Blok 2 — Ma'lumot modeli (4 daq.)

- Nega UUID PK?
- Nega custom User model va email asosidagi login?
- `Client.created_by` va `Task.created_by` nima uchun?
- `PROTECT` vs `CASCADE` vs `SET_NULL` qayerda va nega?
- Soft delete qanday ishlaydi va nega kerak?
- `is_overdue` nega bazada saqlanmaydi?

### Blok 3 — Autentifikatsiya (4 daq.)

- JWT access/refresh hayotiy sikli.
- Rotating refresh + blacklist.
- `is_active=False` bo'lsa login nega ishlamaydi?
- Frontend token refresh mexanizmi, `refreshPromise` nima uchun?
- `localStorage` tanlovi va uning xavfsizlik jihatlari (XSS).

### Blok 4 — Ruxsatlar (5 daq.)

- Queryset scoping va object permission farqi.
- `visible_tasks()` ni ko'rsating.
- Menejer nega faqat o'zi yaratgan topshiriqlarni ko'radi?
- Xodim nega mijozlar endpointiga kira olmaydi?
- `TaskPermission` actionlar jadvali.
- Oxirgi admin himoyasi qanday ishlaydi?
- Izohni faqat muallif tahrirlashi qanday ta'minlangan?

### Blok 5 — API va validatsiya (4 daq.)

- Serializerlar: create/update/read uchun alohida serializerlar.
- `RegisterSerializer` nega rolni qabul qilmaydi?
- Mijoz o'chirilgan bo'lsa topshiriq yaratish qanday bloklanadi?
- Filtrlar: `TaskFilter`, `overdue` filteri.
- Pagination, search, ordering.
- Yagona xato formati va exception handler.

### Blok 6 — Frontend (5 daq.)

- `apiFetch` qanday ishlaydi: token, 401, refresh, xato.
- `AuthProvider` va `ProtectedShell`.
- Kanban drag & drop va optimistik update.
- Task drawer: ma'lumot yuklash, izohlar, status/assign.
- Responsive yondashuv: jadval → kartochka, sidebar → drawer.
- Nega chart kutubxonasi ishlatilmadi?

### Blok 7 — Testlar va DevOps (3 daq.)

- 55 ta test qanday guruhlangan?
- Test factory va SQLite fallback.
- Docker Compose: healthcheck, depends_on, volume, non-root user.
- Entrypoint: migrate → collectstatic → seed → gunicorn.
- GitLab CI: backend testlari, frontend typecheck + build.
- Git workflow: `main`, `develop`, `feature/*`, merge requestlar.

### Mumkin bo'lgan qo'shimcha savollar

1. **Nega DRF, nega FastAPI emas?** — Django ORM, admin, auth va
   permissions tayyor; loyiha hajmi uchun tez va ishonchli.
2. **Nega Next.js?** — App Router, TypeScript, standalone Docker output,
   kelajakda SSR/SEO uchun imkoniyat.
3. **Tokenlarni cookie'da saqlash kerakmi?** — Ha, production uchun
   `HttpOnly` cookie afzal; hozirgi variant API-first SPA uchun soddaroq.
   Bu trade-off'ni aniq ayting.
4. **Race condition Kanbanda?** — Optimistik update + xato bo'lsa refetch;
   backend har doim yakuniy haqiqat manbai.
5. **Nega `page_size=100` Kanbanda?** — Kanban to'liq ko'rinish talab qiladi;
   100 tadan ko'p bo'lsa ogohlantirish chiqadi va filtrlash tavsiya etiladi.
6. **Soft delete'ni qanday qaytarish mumkin?** — `is_deleted=False` qilish
   yetarli; hozircha UI'da restore yo'q, lekin model tayyor.
7. **Masshtablash?** — PostgreSQL indekslari, select_related, pagination;
   keyingi qadam — Redis cache va Celery.
8. **Xavfsizlik?** — `SECRET_KEY` env orqali, DEBUG production'da `False`,
   CORS cheklangan, parol validators, oxirgi admin himoyasi.

---

## 3. Video yozish bo'yicha maslahatlar

- 1080p, 30 fps, mikrofon ovozini oldindan tekshiring.
- Har bir bo'lim oldidan 1–2 soniya pauza qiling (montaj uchun).
- Sichqonchani sekin harakatlantiring, bosishlarni ko'rsating.
- Xato bo'lsa, videoni to'xtatmang — qayta urinib ko'ring yoki keyin
  kesib tashlang.
- Yakunda video havolasini README yoki hisobotga qo'shing.

## 4. Topshirish checklist

- [ ] GitLab repository'ga barcha branchlar push qilingan
- [ ] `main` va `develop` branchlari mavjud
- [ ] Kamida bitta feature branch va merge request tarixi bor
- [ ] README to'liq va havolalar ishlaydi
- [ ] `.env.example` mavjud, `.env` commit qilinmagan
- [ ] `docker compose up --build` toza muhitda ishlaydi
- [ ] Swagger/Redoc ochiladi
- [ ] Demo hisoblar ishlaydi
- [ ] Backend testlari o'tadi
- [ ] Frontend build xatosiz
- [ ] Demo video (3–5 daq.) yuklangan
- [ ] Kod himoyasiga tayyorgarlik ko'rilgan
