# Webtexno Mini CRM

Kichik va o'rta biznes uchun mijozlar (CRM) va topshiriqlar boshqaruv tizimi.
Loyiha **Django REST Framework** backend, **Next.js** frontend va **PostgreSQL**
ma'lumotlar bazasidan iborat bo'lib, to'liq **Docker Compose** orqali ishga
tushadi.

---

## Texnologiyalar

| Qatlam | Texnologiyalar |
| --- | --- |
| Backend | Python 3.12, Django 5.2, Django REST Framework, SimpleJWT, drf-spectacular, django-filter, WhiteNoise, Gunicorn |
| Frontend | Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, lucide-react |
| Ma'lumotlar bazasi | PostgreSQL 16 |
| Infratuzilma | Docker, Docker Compose, GitLab CI |
| Hujjatlashtirish | Swagger UI, Redoc (`drf-spectacular`) |

---

## Tezkor start (Docker)

Talab: Docker va Docker Compose o'rnatilgan bo'lishi kerak.

```bash
cp .env.example .env
docker compose up --build
```

Birinchi ishga tushirishda backend avtomatik ravishda:

1. PostgreSQL tayyor bo'lishini kutadi;
2. migratsiyalarni qo'llaydi;
3. statik fayllarni yig'adi;
4. `SEED_DEMO=true` bo'lsa, demo ma'lumotlarni yaratadi;
5. Gunicorn orqali `8000`-portda ishga tushadi.

Ishga tushgach quyidagi manzillar mavjud bo'ladi:

| Xizmat | Manzil |
| --- | --- |
| Frontend | http://localhost:3000 |
| Backend API | http://localhost:8000/api/v1/ |
| Swagger UI | http://localhost:8000/api/docs/ |
| Redoc | http://localhost:8000/api/redoc/ |
| OpenAPI schema | http://localhost:8000/api/schema/ |
| Django admin | http://localhost:8000/admin/ |
| Health check | http://localhost:8000/api/v1/health/ |

To'xtatish:

```bash
docker compose down          # konteynerlarni to'xtatish
docker compose down -v       # ma'lumotlar bazasi bilan birga o'chirish
```

---

## Demo hisoblar

`SEED_DEMO=true` bo'lganda quyidagi hisoblar yaratiladi:

| Rol | Email | Parol |
| --- | --- | --- |
| Admin | `admin@webtexno.uz` | `Admin123!` |
| Menejer | `manager@webtexno.uz` | `Manager123!` |
| Xodim | `shoxrux@webtexno.uz` | `Employee123!` |
| Xodim | `jasur@webtexno.uz` | `Employee123!` |
| Xodim | `malika@webtexno.uz` | `Employee123!` |

Demo ma'lumotlarni qayta yaratish:

```bash
docker compose exec backend python manage.py seed_demo
```

> Demo hisoblar faqat namoyish uchun. Ishlab chiqarish muhitida
> `SEED_DEMO=false` qilib qo'ying va `SECRET_KEY` ni albatta almashtiring.

---

## Rollar va ruxsatlar

| Imkoniyat | Admin | Menejer | Xodim |
| --- | :---: | :---: | :---: |
| Foydalanuvchilarni boshqarish | ✅ | ❌ | ❌ |
| Barcha mijozlarni ko'rish | ✅ | faqat o'zi yaratganlari | ❌ |
| Mijoz yaratish / tahrirlash / o'chirish | ✅ | faqat o'zi yaratganlari | ❌ |
| Barcha topshiriqlarni ko'rish | ✅ | faqat o'zi yaratganlari | faqat o'ziga biriktirilganlari |
| Topshiriq yaratish | ✅ | ✅ | ❌ |
| Topshiriqni tahrirlash / o'chirish | ✅ | faqat o'zi yaratganlari | ❌ |
| Topshiriq holatini o'zgartirish | ✅ | faqat o'zi yaratganlari | faqat o'ziga biriktirilganlari |
| Topshiriqni xodimga biriktirish | ✅ | faqat o'zi yaratganlari | ❌ |
| Izoh qoldirish | ✅ | ✅ | ✅ |
| Izohni tahrirlash / o'chirish | faqat o'zi yozganini | faqat o'zi yozganini | faqat o'zi yozganini |
| Dashboard statistikasi | barcha ma'lumotlar | o'z ma'lumotlari | o'z topshiriqlari |

Qo'shimcha biznes qoidalari:

- Ro'yxatdan o'tish (`/auth/register/`) har doim **employee** rolini beradi;
  rolni faqat admin o'zgartira oladi.
- Faolsizlantirilgan (`is_active=false`) foydalanuvchi tizimga kira olmaydi.
- Mijozlar **soft delete** qilinadi: yozuv bazada qoladi, lekin ro'yxatda
  ko'rinmaydi. O'chirilgan mijozga yangi topshiriq biriktirib bo'lmaydi.
- **Muddati o'tgan** holat alohida status emas — `due_date < bugun` va holati
  `completed`/`cancelled` bo'lmagan topshiriqlar uchun hisoblanadi.
- Oxirgi faol adminni o'chirish yoki rolini o'zgartirish taqiqlangan.
- Foydalanuvchi o'zini o'chira yoki faolsizlantira olmaydi.

---

## Asosiy funksiyalar

### Frontend

- **Login / Register** — validatsiya, parolni ko'rsatish/yashirish, JWT saqlash,
  avtomatik token yangilash.
- **Dashboard** — mijozlar va topshiriqlar statistikasi, holat diagrammasi
  (donut), muhimlik taqsimoti, so'nggi 7 kun grafigi, so'nggi va muddati o'tgan
  topshiriqlar.
- **Mijozlar** — jadval, qidiruv, saralash, pagination, yaratish/tahrirlash
  modali, tasdiqlash bilan o'chirish (soft delete), mobil kartochkalar.
- **Topshiriqlar** — jadval va **Kanban** ko'rinishi (4 ustun), drag & drop
  orqali holat o'zgarishi, qidiruv, holat/muhimlik/mas'ul/mijoz filtrlari,
  pagination, topshiriq tafsilotlari paneli va izohlar.
- **Foydalanuvchilar** (admin) — ro'yxat, qidiruv, rol/holat filtri,
  yaratish/tahrirlash, faollashtirish/faolsizlantirish.
- To'liq moslashuvchan dizayn: 1440, 1024, 768 va 375 px ekranlar uchun.

### Backend

- UUID primary key: `User`, `Client`, `Task`, `TaskComment`.
- JWT autentifikatsiya (access + rotating refresh token, logout/blacklist).
- Rolga asoslangan queryset scoping va object-level permissions.
- Barcha ro'yxatlar uchun pagination, qidiruv, saralash va filtrlash.
- Yagona xato formati: `{"detail": "...", "errors": {...}}`.
- Swagger/Redoc hujjatlari avtomatik generatsiya qilinadi.
- 55 ta avtomatik test (auth, rollar, CRUD, ruxsatlar, dashboard).

---

## API

Barcha endpointlar `/api/v1/` prefiksi ostida. Himoyalangan endpointlarga
`Authorization: Bearer <access_token>` sarlavhasi qo'shiladi.

### Autentifikatsiya

| Metod | Endpoint | Tavsif |
| --- | --- | --- |
| POST | `/auth/register/` | Ro'yxatdan o'tish (har doim employee) |
| POST | `/auth/login/` | Email + parol bilan kirish, tokenlar qaytadi |
| POST | `/auth/token/refresh/` | Access tokenni yangilash |
| POST | `/auth/logout/` | Refresh tokenni blacklist qilish |
| GET | `/auth/me/` | Joriy foydalanuvchi profili |

### Foydalanuvchilar

| Metod | Endpoint | Ruxsat |
| --- | --- | --- |
| GET/POST | `/users/` | Admin |
| GET/PUT/PATCH/DELETE | `/users/{id}/` | Admin |
| POST | `/users/{id}/deactivate/` | Admin |
| POST | `/users/{id}/activate/` | Admin |
| GET | `/users/assignable/` | Admin, menejer |

`GET /users/` query parametrlari: `search`, `role`, `is_active`, `ordering`,
`page`, `page_size`.

### Mijozlar

| Metod | Endpoint | Ruxsat |
| --- | --- | --- |
| GET/POST | `/clients/` | Admin, menejer |
| GET/PUT/PATCH/DELETE | `/clients/{id}/` | Admin, menejer (o'zi yaratgani) |

Query parametrlari: `search` (ism, kompaniya, telefon, email), `ordering`
(`created_at`, `full_name`, `company_name`, `updated_at`), `page`, `page_size`.
`DELETE` soft delete bajaradi.

### Topshiriqlar

| Metod | Endpoint | Tavsif |
| --- | --- | --- |
| GET/POST | `/tasks/` | Ro'yxat / yaratish |
| GET/PUT/PATCH/DELETE | `/tasks/{id}/` | Batafsil / tahrirlash / o'chirish |
| PATCH | `/tasks/{id}/status/` | Holatni o'zgartirish |
| PATCH | `/tasks/{id}/assign/` | Xodimga biriktirish |
| GET/POST | `/tasks/{id}/comments/` | Izohlar ro'yxati / yangi izoh |
| PATCH/DELETE | `/comments/{id}/` | Izohni tahrirlash / o'chirish (muallif) |

Query parametrlari: `search`, `status`, `priority`, `assigned_to`, `client`,
`due_date`, `due_date_from`, `due_date_to`, `overdue`, `ordering`, `page`,
`page_size`.

Holatlar: `new`, `in_progress`, `completed`, `cancelled`.
Muhimliklar: `low`, `medium`, `high`, `urgent`.

### Dashboard

| Metod | Endpoint | Tavsif |
| --- | --- | --- |
| GET | `/dashboard/summary/` | Umumiy statistika, so'nggi va muddati o'tgan topshiriqlar |
| GET | `/dashboard/tasks/` | Holat/muhimlik taqsimoti va haftalik dinamika |

Statistika foydalanuvchi roliga qarab avtomatik cheklanadi.

### Xato formati

```json
{
  "detail": "Ma'lumotlar noto'g'ri.",
  "errors": {
    "email": ["Bu email allaqachon ro'yxatdan o'tgan."]
  }
}
```

---

## Loyiha tuzilishi

```
mini-crm/
├── backend/
│   ├── apps/
│   │   ├── accounts/      # User model, auth, foydalanuvchilar, seed
│   │   ├── clients/       # Mijozlar, soft delete, ruxsatlar
│   │   ├── tasks/         # Topshiriqlar, izohlar, filtrlar, scoping
│   │   ├── dashboard/     # Statistika va grafiklar
│   │   └── common/        # Pagination, permissions, exception handler
│   ├── config/            # Django settings, urls, wsgi/asgi
│   ├── docker/            # Entrypoint
│   ├── Dockerfile
│   ├── manage.py
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── app/           # App Router sahifalari
│   │   ├── components/    # UI, layout, chart, feature komponentlari
│   │   └── lib/           # API client, auth, types, utils
│   ├── Dockerfile
│   └── package.json
├── docs/
│   ├── DEMO.md            # Video va himoya ssenariysi
│   └── ARCHITECTURE.md    # Arxitektura va ma'lumot modeli
├── docker-compose.yml
├── .env.example
├── .gitlab-ci.yml
└── Makefile
```

---

## Lokal rejimda ishga tushirish (Docker'siz)

### Backend

```bash
cd backend
python3.12 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

# PostgreSQL bo'lmasa, SQLite fallback ishlatiladi:
python manage.py migrate
python manage.py seed_demo
python manage.py runserver 8000
```

`POSTGRES_DB` o'rnatilgan bo'lsa, PostgreSQL ishlatiladi; aks holda
`backend/db.sqlite3` ishlatiladi.

### Frontend

```bash
cd frontend
npm install
NEXT_PUBLIC_API_URL=http://localhost:8000/api/v1 npm run dev
```

Frontend `http://localhost:3000` manzilida ochiladi.

---

## Testlar

```bash
# Backend (55 ta test)
cd backend
.venv/bin/python manage.py test apps

# Frontend typecheck + production build
cd frontend
npm run typecheck
npm run build
```

Testlar quyidagilarni qamrab oladi: register/login/logout, noto'g'ri parol,
faolsiz foydalanuvchi, rolga asoslangan ko'rinish, mijozlar CRUD va soft
delete, topshiriq CRUD, status/assign actionlari, izohlar, dashboard scoping,
oxirgi admin himoyasi.

---

## Muhit o'zgaruvchilari

| O'zgaruvchi | Standart | Tavsif |
| --- | --- | --- |
| `SECRET_KEY` | dev qiymat | Django maxfiy kaliti |
| `DEBUG` | `True` (lokal) | Debug rejimi |
| `ALLOWED_HOSTS` | `localhost,127.0.0.1,...` | Ruxsat etilgan hostlar |
| `CSRF_TRUSTED_ORIGINS` | `http://localhost:3000,...` | CSRF uchun ishonchli originlar |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:3000` | Frontend originlari |
| `POSTGRES_DB` | — | Bo'sh bo'lsa SQLite ishlatiladi |
| `POSTGRES_USER` | `crm_user` | PostgreSQL foydalanuvchisi |
| `POSTGRES_PASSWORD` | `crm_password` | PostgreSQL paroli |
| `POSTGRES_HOST` | `localhost` (compose: `db`) | DB hosti |
| `POSTGRES_PORT` | `5432` | DB porti |
| `SEED_DEMO` | `false` (compose: `true`) | Demo ma'lumotlarni yaratish |
| `GUNICORN_WORKERS` | `3` | Gunicorn workerlar soni |
| `NEXT_PUBLIC_API_URL` | `http://localhost:8000/api/v1` | Frontend API manzili |

To'liq namuna: [`.env.example`](.env.example).

---

## Git workflow

Loyiha quyidagi branch strategiyasiga amal qiladi:

- `main` — barqaror, relizga tayyor kod;
- `develop` — integratsiya branchi;
- `feature/<nomi>` — yangi funksiyalar;
- o'zgarishlar merge request orqali `develop` ga, so'ng `main` ga qo'shiladi.

Commit xabarlari ingliz tilida, Conventional Commits uslubida yoziladi
(`feat: ...`, `fix: ...`, `docs: ...`, `test: ...`, `chore: ...`).

---

## Hujjatlar

- [Demo va himoya ssenariysi](docs/DEMO.md)
- [Arxitektura va ma'lumot modeli](docs/ARCHITECTURE.md)
- [Swagger UI](http://localhost:8000/api/docs/)
- [Redoc](http://localhost:8000/api/redoc/)

---

## Muallif

**Laziz Qudratov** — Webtexno X/K uchun texnik topshiriq asosida ishlab
chiqilgan.
