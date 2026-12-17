# Charambe Secondary School - Mfumo wa Usimamizi wa Shule

**Charambe Secondary School Management System**

A bilingual (English / Kiswahili) web application for managing school operations: student marks, NECTA results, announcements, and dashboard views for headmaster, office staff, teachers, students, and parents.

---

## 인터넷과 사용 언어 / Language

- **English** — `/en`
- **Kiswahili** — `/sw`

Toggle language from the header. The app remembers your choice.

---

## Mkakati wa Urejeshaji / Deployment

This project uses **Cloudflare Pages** for hosting.

### Maadili / Requirements to Deploy

1. **Cloudflare account** — free tier works
2. **GitHub repo** — already pushed to `https://github.com/galaxymushi/charambe-school-management`
3. **PostgreSQL database** — Supabase (or any Postgres). The connection string goes in Cloudflare environment variables, not in the repo.

### Jinsi ya Kurejesha / How to Deploy

1. Open Cloudflare dashboard → **Pages** → **Create a project**
2. Connect to GitHub → select `charambe-school-management`
3. Set build settings:
   - **Build command:** `npm run build`
   - **Build output directory:** `.next`
   - **Framework preset:** `Next.js`
4. Add environment variables in Cloudflare Pages settings:
   - `DATABASE_URL` — your PostgreSQL connection string
   - `SESSION_SECRET` — a random 32-character string (generate fresh; do not reuse secrets from .env files)
5. Deploy

The first deploy takes a few minutes. After that, each push to `main` triggers a new deploy.

---

## Mifumo / Features

- **Login / Register** — login for existing users; new students register with full name + admission number
- **Dashboards** — separate views for headmaster, office, teachers, students, parents
- **Marks entry** — teachers enter exam marks per class/subject
- **NECTA results** — results page (published by headmaster/office)
- **Announcements** — school announcements, visible on landing page
- **Bilingual** — full EN/SW support, switch anytime
- **Theme** — light / dark mode

---

## Vifurushi / Tech Stack

- **Next.js 16** (App Router, server-side rendering)
- **React 19**
- **Tailwind CSS 4** (with custom design tokens)
- **Drizzle ORM** + **PostgreSQL** (`pg` driver)
- **Lucide React** icons (no emoji)
- **Bilingual i18n** — English and Kiswahili

---

## Mavazi / Login Credentials (Demo)

These are demo accounts for testing:

| Role        | Username   | Password    |
|-------------|------------|-------------|
| Headmaster  | admin      | admin123    |
| Teacher     | teacher1   | teacher123  |
| Teacher     | juma1      | pass1234    |

New students register via `/register` with full name + admission number.

---

## Usomaji / Notes

- **Database:** The app connects to a PostgreSQL database. Without a valid `DATABASE_URL`, the app will not work.
- **Secrets:** Never commit `.env` or `.env.local` files. Set secrets only in your hosting platform's environment variables.
- **Real photos:** The app uses real school photos stored in `public/`. The logo is `public/charambe-logo-screenshot.jpg`.

---

## Mabadiliko / Changelog

### v1.0 — Initial Release

- Minimal landing page (school name, logo, brief description, Login/Register)
- Bilingual EN/SW, theme toggle
- Dashboards: headmaster, office, teacher, student, parent
- Marks entry for teachers
- NECTA results page
- Announcements
- Real school photos, custom logo, warm cream/green/gold identity

---

## Ujenzi / Build Locally

```bash
# Install dependencies
npm install

# Set environment variables
cp .env.example .env.local
# Edit .env.local with your DATABASE_URL and SESSION_SECRET

# Run dev server
npm run dev

# Build for production
npm run build

# Type check
npx tsc --noEmit
```

Open `http://localhost:3000` in your browser.

---

## Ramani ya Mti / Project Structure

```
school-management/
├── public/              # Static assets (photos, logo)
├── src/
│   ├── app/             # Next.js App Router pages
│   │   ├── api/         # API routes (auth, marks, meta, announcements)
│   │   ├── dashboard/   # Role-based dashboards
│   │   ├── marks/       # Marks entry page
│   │   ├── login/       # Login page
│   │   ├── register/    # Registration page
│   │   ├── results/     # NECTA results page
│   │   └── page.tsx     # Landing page
│   ├── components/      # Reusable React components
│   ├── lib/             # Auth, grading, i18n, reports, results
│   └── db/              # Drizzle schema + DB connection
├── scripts/             # Seed scripts
├── wrangler.toml        # Cloudflare Pages config
├── package.json
└── README.md
```

---

## Wasiliana / Contact

**Charambe Secondary School**  
S3225 — NECTA Registered

For questions about the system, contact the school administration.

---

*Built with Next.js, Tailwind CSS, Drizzle ORM, and PostgreSQL.*
