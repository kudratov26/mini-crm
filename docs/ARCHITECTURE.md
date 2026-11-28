# Arxitektura va ma'lumot modeli

## Umumiy ko'rinish

```
┌────────────────────┐        HTTPS/JSON        ┌─────────────────────┐
│  Next.js (3000)    │  ──────────────────────▶ │  Django DRF (8000)  │
│  React + TS        │  Authorization: Bearer   │  JWT + permissions  │
└────────────────────┘                          └──────────┬──────────┘
                                                           │
                                                ┌──────────▼──────────┐
                                                │  PostgreSQL 16      │
                                                │  UUID primary keys  │
                                                └─────────────────────┘
```

Frontend — sof SPA (App Router, client components). Barcha ma'lumotlar
`/api/v1/` orqali olinadi, server-side session ishlatilmaydi. Tokenlar
`localStorage`da saqlanadi va har bir so'rovga `Bearer` sarlavhasi qo'shiladi.
Access token muddati tugasa, frontend avtomatik ravishda refresh endpointiga
murojaat qiladi (parallel so'rovlar bitta refresh promise'ini bo'lishadi).

Backend — klassik qatlamli Django ilovasi:

```
config/            sozlamalar, URL mounting, WSGI/ASGI
apps/common/       pagination, base permissions, exception handler, test factory
apps/accounts/     custom User, JWT auth, user CRUD, seed
apps/clients/      Client CRUD, soft delete, scoping
apps/tasks/        Task + TaskComment, filterlar, actionlar, scoping
apps/dashboard/    agregat statistikalar
```

## Ma'lumot modeli

```
User 1 ──────< Client (created_by)
  │                 │
  │                 │ 1
  │                 ▼
  │            Task (client)
  │              │  │
  │  created_by  │  │ assigned_to
  └──────────────┘  └───────────▶ User
                   │
                   │ 1..n
                   ▼
              TaskComment (task, user)
```

### User

| Maydon | Tur | Izoh |
| --- | --- | --- |
| `id` | UUID | PK |
| `first_name`, `last_name` | CharField | `full_name`, `initials` propertylari bor |
| `email` | EmailField, unique | `USERNAME_FIELD`, har doim lowercase |
| `phone` | CharField | ixtiyoriy |
| `role` | CharField | `admin` / `manager` / `employee` |
| `is_active` | Boolean | `False` bo'lsa login rad etiladi |
| `is_staff`, `is_superuser` | Boolean | Django admin uchun |
| `created_at`, `updated_at` | DateTime | avtomatik |

Custom manager `create_user` / `create_superuser` bilan. Standart
`AbstractBaseUser + PermissionsMixin` ishlatiladi, lekin username maydoni yo'q.

### Client

| Maydon | Tur | Izoh |
| --- | --- | --- |
| `id` | UUID | PK |
| `full_name` | CharField(200) | majburiy |
| `company_name`, `phone`, `address` | CharField | ixtiyoriy |
| `email` | EmailField | ixtiyoriy |
| `description` | TextField | ixtiyoriy |
| `created_by` | FK → User, `PROTECT` | menejer scoping uchun |
| `is_deleted` | Boolean | soft delete belgisi |
| `created_at`, `updated_at` | DateTime | |

`DELETE /clients/{id}/` yozuvni o'chirmaydi, `is_deleted=True` qiladi.
`Task.client` `PROTECT` bo'lgani uchun tarixiy topshiriqlar saqlanadi.

### Task

| Maydon | Tur | Izoh |
| --- | --- | --- |
| `id` | UUID | PK |
| `title` | CharField(255) | majburiy |
| `description` | TextField | ixtiyoriy |
| `client` | FK → Client, `PROTECT` | faol mijoz bo'lishi shart |
| `assigned_to` | FK → User, `SET_NULL`, nullable | faqat faol xodim |
| `created_by` | FK → User, `PROTECT` | |
| `status` | CharField | `new`, `in_progress`, `completed`, `cancelled` |
| `priority` | CharField | `low`, `medium`, `high`, `urgent` |
| `due_date` | DateField, nullable | |
| `created_at`, `updated_at` | DateTime | |

`is_overdue` — hisoblanadigan property:

```python
due_date < today and status not in ("completed", "cancelled")
```

Bu qiymat serializerda `is_overdue` maydoni sifatida qaytadi, lekin bazada
saqlanmaydi. Shu sababli "muddati o'tgan" holatni qo'lda o'zgartirib
bo'lmaydi — u har doim real vaqtda hisoblanadi.

Indekslar: `(status, priority)` va `(assigned_to, status)`.

### TaskComment

| Maydon | Tur | Izoh |
| --- | --- | --- |
| `id` | UUID | PK |
| `task` | FK → Task, `CASCADE` | |
| `user` | FK → User, `PROTECT` | muallif |
| `comment` | TextField | |
| `created_at`, `updated_at` | DateTime | |

Tahrirlash va o'chirish faqat muallifga ruxsat etiladi (admin ham boshqa
odamning izohini o'zgartira olmaydi).

## Rolga asoslangan ko'rinish (scoping)

Scoping ikki darajada amalga oshiriladi:

1. **Queryset darajasi** — foydalanuvchi umuman ko'ra olmaydigan yozuvlar
   ro'yxatga ham, detail endpointga ham tushmaydi.
2. **Object-level permission** — mavjud yozuv ustida amal bajarish mumkinmi.

`apps/tasks/services.py`:

```python
def visible_tasks(user):
    if user.role == "admin":
        return Task.objects.all()
    if user.role == "manager":
        return Task.objects.filter(created_by=user)
    return Task.objects.filter(assigned_to=user)
```

`visible_clients(user)` ham xuddi shu mantiqda: admin — hammasi, menejer —
o'zi yaratganlari, xodim — topshiriqlari bog'langan mijozlar (dashboard uchun;
`/clients/` endpointi xodimga yopiq).

`TaskPermission` action bo'yicha qoida belgilaydi:

| Action | Admin | Menejer (yaratgan) | Xodim (biriktirilgan) |
| --- | :---: | :---: | :---: |
| `create` | ✅ | ✅ | ❌ |
| `update` / `destroy` | ✅ | ✅ | ❌ |
| `set_status` | ✅ | ✅ | ✅ |
| `assign` | ✅ | ✅ | ❌ |
| `comments` | ✅ | ✅ | ✅ |

## Autentifikatsiya oqimi

```
POST /auth/login/  {email, password}
        │
        ▼
  access (60 min) + refresh (7 kun)
        │
        ▼
  localStorage: webtexno_crm_access / webtexno_crm_refresh
        │
        ▼
  har bir so'rov: Authorization: Bearer <access>
        │
        ├── 401 ──▶ POST /auth/token/refresh/ {refresh}
        │              │
        │              ├── 200: yangi access (+ rotating refresh)
        │              └── 401: tokenlar tozalanadi, logout event
        │
        ▼
  POST /auth/logout/ {refresh}  → blacklist
```

SimpleJWT sozlamalari: `ROTATE_REFRESH_TOKENS=True`,
`BLACKLIST_AFTER_ROTATION=True`, `UPDATE_LAST_LOGIN=True`.

## Xatolarni qayta ishlash

`apps/common/exceptions.py` barcha DRF xatolarini yagona formatga keltiradi:

```json
{
  "detail": "Umumiy xabar",
  "errors": {
    "maydon": ["Maydon xatosi"]
  }
}
```

Frontend `ApiError` klassi `status`, `detail` va `errors`ni saqlaydi.
Formalar `getFieldErrors()` orqali maydon xatolarini inputlar ostida
ko'rsatadi, umumiy xato esa alert sifatida chiqadi.

## Frontend arxitekturasi

```
src/
├── app/
│   ├── (app)/                 # ProtectedShell ostidagi sahifalar
│   │   ├── dashboard/
│   │   ├── clients/
│   │   ├── tasks/
│   │   └── users/
│   ├── login/
│   ├── register/
│   ├── layout.tsx             # AuthProvider + ToastProvider
│   └── globals.css
├── components/
│   ├── ui/                    # Button, Field, Modal, Badge, ...
│   ├── layout/                # AppShell, AuthShell, Brand
│   ├── charts/                # DonutChart, SimpleBars, WeeklyChart
│   ├── clients/               # ClientModal
│   ├── tasks/                 # TaskModal, TaskTable, KanbanBoard, TaskDrawer
│   └── users/                 # UserModal
└── lib/
    ├── api.ts                 # fetch wrapper, token refresh, ApiError
    ├── auth.tsx               # AuthProvider / useAuth
    ├── toast.tsx              # ToastProvider / useToast
    ├── constants.ts           # status/priority/role meta
    ├── types.ts               # API interfeyslari
    ├── hooks.ts               # useDebounce
    └── utils.ts               # sana, matn, xato helperlari
```

Muhim qarorlar:

- **Chart kutubxonasi yo'q** — donut va bar grafiklar SVG/CSS bilan
  chizilgan, bundle kichik qoladi.
- **Kanban drag & drop** — HTML5 `draggable` API, qo'shimcha kutubxonasiz.
  Status o'zgarishi optimistik tarzda UI'da ko'rsatiladi, xato bo'lsa
  ro'yxat qayta yuklanadi.
- **Token refresh** — bitta `refreshPromise` orqali, bir vaqtda kelgan
  bir nechta 401 uchun faqat bitta refresh so'rovi yuboriladi.
- **Route guards** — `ProtectedShell` autentifikatsiyani, sahifalar esa
  rolni tekshiradi (`employee` → `/clients` ga kira olmaydi, admin bo'lmagan
  → `/users` ga kira olmaydi).
- **Responsive** — jadvallar `lg` dan yuqorida, mobil kartochkalar pastda;
  sidebar 1024 px dan pastda drawer'ga aylanadi.

## Docker

- `db` — PostgreSQL 16, healthcheck bilan, ma'lumotlar `postgres_data`
  volume'ida.
- `backend` — `python:3.12-slim`, non-root `django` foydalanuvchisi,
  entrypoint migratsiya → collectstatic → seed → Gunicorn.
- `frontend` — multi-stage build, Next.js `standalone` output, non-root
  `node` foydalanuvchisi.
- `backend` `db` sog'lom bo'lgach, `frontend` `backend` sog'lom bo'lgach
  ishga tushadi.

## Test strategiyasi

Backend testlari `apps/common/testing.py` dagi factory yordamida izolyatsiya
qilingan ma'lumot yaratadi. `POSTGRES_DB` o'rnatilmagan muhitda SQLite
fallback ishlaydi, shuning uchun CI va lokal testlar uchun alohida DB shart
emas. Testlar 55 ta va quyidagi guruhlarga bo'lingan:

- auth: register, login, noto'g'ri parol, inactive user, logout, refresh;
- users: admin-only CRUD, assignable, last-admin guard, self-protection;
- clients: CRUD, search, ordering, soft delete, manager scoping;
- tasks: CRUD, status/assign actions, filters, search, overdue, comments;
- dashboard: rolga mos agregatlar, haftalik dinamika.

Frontend uchun `tsc --noEmit` va `next build` CI'da majburiy.
