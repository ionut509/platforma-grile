# Platformă Grile — Java & Ingineria Programării

Platformă web interactivă pentru pregătirea examenelor universitare, optimizată pentru **mobil** și **desktop**, construită într-un stil inspirat de **Apple iOS Liquid Glass** (cu **Dark Mode** implicit și comutare rapidă pe **Light Mode**).

- **Link live:** https://java-grile.netlify.app/

---

## Funcționalități principale

- **Meniu principal multi-materie:**
  - **Programare Java** (`84` grile unice verificate, `6` capitole: Baze Java & Excepții, OOP, Stream & Java 8+, Colecții, JDBC & JPA, Spring & REST)
  - **Ingineria Programării** (`89` grile, `5` capitole: Paradigme & Modele de Dezvoltare, UML, Șabloane de proiectare, Arhitectură & SOA, Calitate & Redundanță)
  - Arhitectură extensibilă în `public/data/subjects.js` pentru adăugarea ușoară de noi materii.
- **Cronometru dual:**
  - **Mod Practică:** verificare instantă cu explicație; cronometrul pornește de la `00:00` și măsoară durata.
  - **Mod Examen Real:** cronometru descrescător de la **`N:00`** (`1 minut / grilă`, ex. `20:00` pentru 20 grile), cu avertizare vizuală și **auto-predare automată la `00:00`** + calcul notă (`X.XX / 10`).
- **Mod Studiu & Swipe fluid:**
  - Navigare pe capitole cu căutare și filtru *„Doar cu cod”*.
  - Răspunsul corect evidențiat și explicația completă pentru fiecare grilă (cu posibilitate de ascundere temporară).
  - Tranziții fluide prin gesturi swipe stânga/dreapta pe telefon (fără a bloca scroll-ul orizontal din blocurile de cod) sau săgeți pe tastatură.
- **Conturi opționale & Progres sincronizat (Netlify DB):**
  - Acces complet la toate grilele fără cont.
  - Cu un cont simplu (nume de utilizator + parolă), progresul pe capitole (`mastered_ids`, `wrong_ids`, `studied_ids`) și istoricul run-urilor (`quiz_runs`) se salvează persistent în **PostgreSQL (Netlify DB)** și se sincronizează între telefon și PC.

---

## Structura proiectului

```text
Platforma_Grile/
├── .gitignore
├── .env.example
├── netlify.toml
├── package.json
├── scripts/
│   └── sync-data.mjs                  # Sincronizează întrebările în public/data/subjects.js
├── netlify/
│   ├── database/
│   │   └── migrations/
│   │       └── 20261201190000_create_users_progress.sql
│   ├── lib/
│   │   └── auth.ts                    # scrypt + token HMAC-SHA256 + helper DB
│   └── functions/
│       ├── auth.mts                   # /api/auth/:action (register, login, me, logout)
│       ├── progress.mts               # /api/progress (GET, PUT, DELETE)
│       └── runs.mts                   # /api/runs (GET, POST)
└── public/
    ├── index.html
    ├── styles.css
    ├── app.js
    └── data/
        └── subjects.js
```

---

## Adăugarea unei materii noi

1. Adaugă un nou obiect în array-ul `window.PLATFORM_SUBJECTS` din `public/data/subjects.js` (sau în `scripts/sync-data.mjs`), respectând schema:
   `{ key, name, shortName, icon, accent, summary, examDefaultCount, counts, categoryOrder, questions }`.
2. Cardul nou va apărea automat în meniul principal și va avea progres și istoric separat în `user_progress` / `quiz_runs`.

---

## Variabile de mediu & Deploy pe Netlify

- `AUTH_SESSION_SECRET` — cheie secretă aleatorie (ex. 64 caractere hex) setată în Netlify Environment Variables (vezi `.env.example`).
- Baza de date **Netlify DB (PostgreSQL)** este provizionată automat pe baza `@netlify/database`, iar migrările din `netlify/database/migrations/` se aplică automat la deploy.
- Directorul publicat static este `public/`, iar funcțiile serverless sunt în `netlify/functions/` (excluse din fișierele publice).
