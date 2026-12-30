# Frontend structure

```
frontend/
├── src/                   code, with the tests next to it
├── public/                files served as they are (favicon)
├── scripts/               generates the API types
├── docs/                  this file
├── index.html             the page that loads the code
├── vite.config.ts         development server, build and test settings
├── components.json        settings of shadcn/ui
├── node_modules/          installed packages (not in Git)
└── dist/                  build output (not in Git)
```

Settings come from the `.env` file of the repository root, see `.env.example` there.

## Code

```
src/
├── main.tsx               entry point
├── routes.tsx             every page: address, code, data, required role
├── routeLoaders.ts        what happens before a page opens: login check, loading
├── pageData.ts            which requests each page needs
├── index.css              colors, fonts, common styles
├── features/              what users can do on the website
│   ├── news/              home page
│   ├── faq/
│   ├── equipment/         list, search, details
│   ├── renting/           period, cart, own rentings
│   ├── gymbooking/        weekly calendar, own bookings
│   ├── login/             login page, test users
│   ├── profile/           own data, bookings, rentings and events
│   ├── eventlog/          who did what and when, shown on the profile
│   └── admin/             every management page
├── auth/                  current user, roles, protected pages, logout
├── api/                   client, error handling, types of the backend
├── components/            common elements: select, pagination, states
│   └── ui/                basic elements from shadcn/ui
├── layout/                header, footer, error pages
├── hooks/                 common hooks, for example filters in the URL
├── lib/                   code without React: time, visitor statistics
└── test/                  common tools of the tests
```

`@/` in the imports means `src/`.

## Files of a feature

A feature has only the folders it needs:

| Folder | Role |
|---|---|
| `pages/` | what an address opens |
| `components/` | parts of the pages |
| `hooks/` | requests to the backend, state |
| `utils/` | calculations and constants, without React |
| `*.test.tsx` | tests of the whole feature |

A new page needs a component in `pages/`, a route in `routes.tsx` and its requests in `pageData.ts`.

## Pages

| Address | Page | Who can open it |
|---|---|---|
| `/` | `HomePage` | everybody |
| `/faq` | `FaqPage` | everybody |
| `/equipment` | `EquipmentPage` | everybody |
| `/gym` | `GymPage` | everybody, booking needs a login |
| `/login` | `LoginPage` | guests |
| `/renting` | `RentingPage` | logged in users |
| `/profile` | `ProfilePage` | logged in users |
| `/admin/rentings` | `RentingsPage` | `EQUIPMENT_RENTER` |
| `/admin/equipment` | `InventoryPage` | `EQUIPMENT_RENTER` |
| `/admin/gym` | `ReservationsPage` | `GYM_RENTER` |
| `/admin/news` | `NewsEditorPage` | `BLOGGER` |
| `/admin/faq` | `FaqEditorPage` | `ADMIN` |
| `/admin/users` | `UsersPage` | `ADMIN` |
| `/admin/visitors` | `VisitorsPage` | `ADMIN` |

An `ADMIN` has every role. The frontend only decides what to show, the backend checks every permission again.

## Data from the backend

- `api/schema.d.ts` is generated, never edit it. After a change of the API start the backend and run `pnpm generate-api`.
- `api/types.ts` gives short names to the generated types.
- Requests are in the `hooks/` of the features and use TanStack Query. After a successful change everything visible is loaded again.
- Filters and page numbers are in the URL, so they survive a reload and can be shared.
- The backend sends UTC, the website shows Budapest time everywhere. Use `lib/time.ts` for converting.

## Commands

| Command | What it does |
|---|---|
| `pnpm install` | installs the packages |
| `pnpm dev` | starts the website on http://localhost:5173, the backend must be running |
| `pnpm test` | runs the tests |
| `pnpm typecheck` | checks the types |
| `pnpm build` | checks the types and builds into `dist/` |
| `pnpm generate-api` | regenerates the API types from the running backend |

## Tests

Run with `pnpm test`, the backend is not needed: `test/server.ts` answers instead of it. The comment above each test says
what it checks and what should happen.

| Area | Tests | What they check |
|---|---|---|
| **Renting**<br>`renting.test.tsx`<br>`cart.test.ts`<br>`period.test.ts` | 24 | period, free pieces, cart, sending a request |
| **Management**<br>`management.test.tsx`<br>`access.test.tsx` | 20 | requests, inventory, roles, statistics, who sees which page |
| **Gym booking**<br>`gym.test.tsx`<br>`slots.test.ts` | 16 | calendar, booking, free slots, cancelling, moving |
| **Login**<br>`login.test.tsx` | 10 | returning to the page, expired session, logout |
| **Time**<br>`time.test.ts` | 9 | Budapest time in any time zone, clock changes |
| **Equipment**<br>`equipment.test.tsx` | 6 | search, filters, details |
| **Layout**<br>`layout.test.tsx` | 4 | menu, changing pages, contacts |
| **API client**<br>`client.test.ts` | 3 | CSRF, error messages |
| **News**<br>`news.test.tsx` | 3 | opening an article, author, editing |
| **Event log**<br>`eventlog.test.tsx` | 2 | who did what, filters |

`test/` contains only the common tools of the tests.
