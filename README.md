## Copertine degli eventi

La raccolta in `public/images/running/` contiene 60 fotografie locali in formato
WebP, selezionate da Wikimedia Commons fra immagini CC0 o di pubblico dominio.
Fonti, autori, licenze e trasformazioni sono registrati in
[`credits.json`](public/images/running/credits.json).
Le foto sono illustrative: non documentano le uscite del club e non implicano
affiliazione o approvazione da parte delle persone o organizzazioni raffigurate.

Il campo Immagine (URL) e' facoltativo. Alla creazione di un evento, o quando
si svuota il campo durante una modifica, il server sceglie una foto casuale e
salva il suo percorso locale nel campo `img` esistente. Una modifica parziale
che non include `img` conserva la copertina salvata. Gli eventi precedenti con
immagine mancante mostrano un fallback stabile basato sull'ID; nessun record
viene modificato durante la lettura. Gli URL e le immagini personalizzate non
vengono sostituiti.

my-app/
├── app/
│   ├── (public)/                      # Pagine pubbliche
│   │   ├── layout.tsx                 # Layout pubblico (Navbar + Footer)
│   │   ├── page2.tsx                   # Homepage
│   │   ├── about/page2.tsx
│   │   └── login/page2.tsx
│   │
│   ├── (private)/                     # Pagine utenti autenticati
│   │   ├── layout.tsx                 # Layout con auth guard
│   │   ├── dashboard/page2.tsx
│   │   ├── profile/page2.tsx
│   │   └── settings/page2.tsx
│   │
│   ├── (admin)/                       # Pagine admin (ruolo admin richiesto)
│   │   ├── layout.tsx                 # Layout admin (sidebar + guard)
│   │   ├── users/page2.tsx
│   │   ├── stats/page2.tsx
│   │   └── config/page2.tsx
│   │
│   ├── api/                           # Route handlers server-side
│   │   ├── posts/route.ts
│   │   └── admin/route.ts
│   │
│   ├── [locale]/                      # next-intl routing localizzato
│   │   ├── (public)/page2.tsx
│   │   └── (private)/dashboard/page2.tsx
│   │
│   ├── layout.tsx                     # Root layout globale (providers)
│   ├── globals.css                    # Tailwind + stili globali
│   └── not-found.tsx
│
├── components/
│   ├── ui/                            # Componenti base (Radix UI estesi)
│   │   ├── button.tsx
│   │   ├── input.tsx
│   │   ├── modal.tsx
│   │   ├── dropdown.tsx
│   │   └── ...
│   │
│   ├── layout/                        # Navbar, Footer, Sidebar
│   │   ├── Navbar.tsx
│   │   ├── Footer.tsx
│   │   └── Sidebar.tsx
│   │
│   ├── auth/                          # Componenti login/register/reset
│   │   ├── LoginForm.tsx
│   │   ├── RegisterForm.tsx
│   │   └── PasswordReset.tsx
│   │
│   ├── dashboard/                     # Componenti dashboard (Card, Chart)
│   │   ├── CardStat.tsx
│   │   └── Chart.tsx
│   │
│   └── common/                        # Loader, Toast, EmptyState, ecc.
│       ├── Loader.tsx
│       ├── Toast.tsx
│       └── EmptyState.tsx
│
├── hooks/                              # Hook custom
│   ├── useAuth.ts                      # Stato utente / sessione
│   ├── useAdmin.ts                     # Verifica ruolo admin
│   ├── useLocale.ts                    # Helpers next-intl
│   └── useToast.ts                     # Notifiche
│
├── lib/                                # Librerie / helpers
│   ├── supabaseClient.ts               # Client Supabase browser-side
│   ├── supabaseServer.ts               # Client Supabase server-side
│   ├── auth.ts                         # Helpers login/logout
│   ├── i18n.ts                         # Setup next-intl
│   ├── utils.ts                        # Funzioni generiche
│   └── constants.ts                    # Costanti globali (ruoli, routes)
│
├── types/
│   ├── database.ts                     # Tipi generati da Supabase
│   ├── models.ts                       # Modelli / DTO per UI
│   └── index.d.ts
│
├── messages/                           # File traduzioni next-intl
│   ├── en.json
│   ├── it.json
│   └── id.json
│
├── public/
│   ├── locales/                        # File statici localizzati
│   └── images/
│       ├── logo.svg
│       └── ...
│
├── middleware.ts                        # Middleware auth + admin guard
├── styles/
│   ├── globals.css
│   ├── tailwind.css
│   └── themes.css
├── .env.local
├── next.config.mjs
├── tailwind.config.ts
├── postcss.config.js
├── package.json
└── tsconfig.json

## Test

```bash
npm test                  # unit + integration
npm run test:unit         # unit test (Supabase mockato)
npm run test:integration  # integration test contro Supabase reale
```

Gli integration test usano l'account di test configurato in `.env.test.local` (gitignored,
vedi `.env.test.example`) e l'URL/anon key Supabase in `.env`. Se le credenziali mancano,
gli integration test vengono saltati.
