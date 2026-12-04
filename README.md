# Web Labs Starter (Vite + json-server)

A forkable starter for a 4-lab web course (HTML, SCSS, JS + API).
- **No UI frameworks**; SCSS with mixins & functions.
- **ES Modules**, simple class-based structure.
- **json-server** bundled for mock API.
- **ESLint** preconfigured.

[API documentation](./api/API_MAP.md)

## ЛР4 — JS-інтерактивність та API (json-server)

Сторінки з ЛР3 тепер беруть дані з локального json-server через axios. У JS немає жодних захардкоджених монет: таблиця, деталі, дашборд і форма будуються з відповідей API власним кодом роботи з DOM (без React, Vue і jQuery, лише `axios` і `dayjs`).

### Як запустити

```bash
npm install
npm run dev:vite      # Vite (http://localhost:5173) + json-server (http://localhost:5174)
```

Окремо:

```bash
npm run api           # тільки json-server: api/db.json + api/routes.json, затримка 300 мс, щоб було видно стани завантаження
npm run seed          # перегенерувати api/db.json (26 монет, 12 транзакцій, watchlist), скидає додані транзакції
```

Адресу API можна змінити змінною `VITE_API_URL` у файлі `.env`. Опис маршрутів і параметрів: [api/API_MAP.md](./api/API_MAP.md).

> **Live-preview:** https://denmmm120.github.io/WEB-L4/ (`npm run deploy`). GitHub Pages віддає тільки статику, тому під час перегляду json-server має працювати локально (`npm run api`). Без нього сторінки показують стан помилки з кнопкою **Try again**.

### Що зроблено

| Вимога | Реалізація |
|---|---|
| **Обов'язкова частина** | |
| Дані з json-server через axios | `src/js/api/http.js`: екземпляр axios і `ApiError` зі зрозумілими повідомленнями (немає зв'язку, 404, 5xx, таймаут). Маршрути `/topic1/assets`, `/topic1/transactions`, `/topic1/watchlist` (`api/routes.json`) |
| Класова організація | `ItemService` (CRUD + кеш, `X-Total-Count`), `ListView` (рендер колекції, скелетони, порожній стан, помилка), `Paginator`, `StatusView`, `FormValidator`, `HashRouter`, `RequestCache`, `WatchlistStore`, `AssetsListView`, `AssetDetailsView`, `TransactionDialog`, `Toast` |
| Фільтр, пошук, сортування | Assets: пошук за назвою або тікером (debounce 350 мс, `search_like`), фільтр категорії (All / Layer 1 / DeFi / NFT), фільтр Gainers / Losers (`change24h_gte` / `_lte`), 9 варіантів сортування (`_sort`, `_order`). Усе фільтрується на сервері |
| Стан в URL | `#/list?q=sol&category=defi&trend=losers&sort=price:desc&page=2`. Посилання можна скопіювати, сторінку можна оновити, працюють кнопки Назад / Вперед. Невідомі значення замінюються дефолтними |
| Пагінація | кнопки `‹ Prev 1 … 4 5 6 … Next ›` по 8 монет (`_page`, `_limit`), «Showing 9–16 of 26 assets». Якщо сторінки не існує, відкривається остання |
| Форма з валідацією | **Add Transaction** (модальний `<dialog>`, доступний з будь-якої сторінки): `required`, `min`, `max`, `minlength`, `maxlength`, `pattern`, `step`, а також власні правила (дата не в майбутньому, ліміт суми). Чернетка зберігається в `localStorage`, після сабміту транзакція йде **POST** у json-server. **Profile**: 3 форми з `required`, `pattern` (ім'я, телефон), `min` / `max` / `step` (бюджет, поріг алертів) і `maxlength`. Дані зберігаються в `localStorage`, Cancel повертає збережені значення |
| **Додаткова частина** | |
| Кешування запитів | `src/js/core/cache.js`: in-memory `Map`, що дублюється в `localStorage`, TTL 60 с, до 60 записів. Запис через сервіс скидає кеш ресурсу. Якщо дані прийшли з кешу, у підсумку списку з'являється мітка `cached` |
| Loading / error | скелетони рядків і карток, спінер, `aria-busy`, блок помилки з **Try again**, повідомлення «нічого не знайдено» з кнопкою **Reset filters**, тости (`role="status"`) |
| Hash-роутер | `src/js/core/router.js` без бібліотек: `#/list`, `#/item/:id`, параметри, `replaceState` для пошуку, fallback. На `assets.html` список і деталі є двома виглядами однієї сторінки, а «Back to all assets» повертає до тих самих фільтрів. `asset-details.html#/item/eth?tf=1M` — окрема сторінка деталей з тим самим view. Таймфрейм графіка (`1D / 1W / 1M / 1Y / All`) теж зберігається в URL |
| **Бонус** | |
| Оптимістичне оновлення з відкатом | Зірочка Watchlist у таблиці й на сторінці деталей (`WatchlistStore.toggle`): `aria-pressed` змінюється одразу, потім іде POST / DELETE у json-server. Якщо запит падає, стан повертається назад і з'являється тост «The change was undone». Щоб перевірити, зупиніть `npm run api` і натисніть зірочку |

### Доступність

- Після переходу між виглядами фокус переходить на заголовок. Після закриття діалогу він повертається на кнопку, яка діалог відкрила.
- Помилка форми виводиться текстом під полем і пов'язана з ним через `aria-describedby`, а поле отримує `aria-invalid`. При сабміті фокус переходить на перше невалідне поле.
- Стани оголошуються через `role="status"` / `aria-live`. Сортування позначено `aria-sort` на заголовках таблиці, а фільтри, зірочки й таймфрейми мають `aria-pressed`.
- Skip-link фокусує `<main>` і не ламає хеш роутера. Анімації (спінер, скелетони) враховують `prefers-reduced-motion`.

### Структура JS

```
src/js/
  app.js                      # меню, skip-link, діалог транзакції, запуск сторінки за класом body
  api/http.js, endpoints.js   # axios + ApiError, адреси ресурсів
  core/
    router.js                 # HashRouter
    cache.js                  # RequestCache (memory + localStorage, TTL)
    FormValidator.js          # Constraint Validation API + власні повідомлення
    dom.js, format.js         # h()/svg() без innerHTML, форматування чисел і дат (dayjs)
  services/
    ItemService.js            # list/get/create/update/remove + кеш
    WatchlistStore.js         # оптимістичне оновлення з відкатом
  views/
    ListView.js, Paginator.js, StatusView.js
    AssetsListView.js, AssetDetailsView.js, TransactionDialog.js
  components/coin.js, Toast.js
  pages/dashboard.js, assets.js, details.js, profile.js
api/
  db.json, routes.json, seed.js
```

---

## ЛР3 — SCSS, адаптив, архітектура 7-1

**Preview:** https://denmmm120.github.io/WEB_CRYPTO/ (публікується командою `npm run deploy`)

Дизайн з ЛР1 перенесено на розмітку з ЛР2 засобами SCSS. Звичайний CSS не пишеться: усі значення беруться з токенів, а все, що повторюється, винесено в міксини, функції та плейсхолдери.

### Що зроблено

| Вимога | Де в коді |
|---|---|
| Архітектура 7-1, точка входу `main.scss` | `src/styles/` (папки `abstracts`, `vendors`, `base`, `components`, `layout`, `pages`, `themes`) |
| BEM | блоки `header`, `nav`, `crypto-card`, `assets-table`, `asset-hero`, `user-card`, `settings-panel` …, модифікатори `--active`, `--positive`, `--small` |
| Токени у змінних | `abstracts/_variables.scss`: кольори (2 палітри), відступи, брейкпоінти, типографіка, радіуси, тіні, z-index, тривалості анімацій |
| Функції | `abstracts/_functions.scss`: `rem()`, `fluid()` (clamp), `space()`, `color()`, `mix-color()` (CSS `color-mix`), `tint()`, `shade()`, `translucent()`, `radius()`, `z()` … |
| Міксини | `abstracts/_mixins.scss`: `mq()`, `responsive()`, `container()`, `flex()`, `flex-center()`, `flex-between()`, `stack()`, `grid()`, `grid-auto()`, `text()` (типографіка), `focus-visible()`, `visually-hidden()`, `trend()`, `button-variant()`, `transition()`, `animate()`, `stagger()` |
| 3 брейкпоінти | mobile-first: база 360–390px, `mq(md)` від 768px, `mq(lg)` від 1280px |
| Responsive images | `<picture>` + `webp` + `srcset` (1x/2x і `w` + `sizes`) у `partials/coin-logo.ejs`, `header.ejs`, `asset-details.html`, `profile.html` |
| Utility-класи | `base/_utilities.scss`: `.u-m-*`, `.u-mt-*`, `.u-px-*`, `.u-gap-*`, `.u-hidden`, `.u-hidden-md-up`, `.u-hidden-lg-down`, `.visually-hidden`, `.u-text-muted` … |
| Print-стилі | `base/_print.scss`: чорний текст на білому, без меню і кнопок, усі колонки таблиці, URL посилань, без розривів карток |
| Анімації | `base/_animations.scss`: keyframes `appear`, `fade-in/out`, `slide-up/down/left/right`, `draw`; класи `.a-*`, затримки `.a-delay-1…5`; transitions через міксин `transition()`; вимикаються при `prefers-reduced-motion` |
| Бонус: власний grid | `abstracts/_grid.scss`: `grid-container()`, `grid-row($gutters)`, `grid-col($span)`, `grid-offset()`; gutters адаптивні через `--gutter`. Класи `.l-row`, `.l-col-*`, `.l-col-md-*`, `.l-col-lg-*` у `layout/_grid.scss`. Використано на сторінках Asset details (8 + 4 колонки) і Profile (3 + 9) |
| Теми | `themes/_dark.scss` (за замовчуванням), `themes/_light.scss` (вмикається через `<html data-theme="light">`) |

### Структура стилів

```
src/styles/
  main.scss              # точка входу, порядок підключення
  abstracts/             # нічого не виводять у CSS
    _variables.scss      # дизайн-токени
    _functions.scss      # rem, fluid, color, mix-color …
    _mixins.scss         # mq, container, flex, grid, text …
    _grid.scss           # власна grid-система (bonus)
    _placeholders.scss   # %surface, %chip, %input, %table … для @extend
    _index.scss          # @forward усього вище
  vendors/_normalize.scss
  themes/_dark.scss, _light.scss      # кольори як CSS custom properties
  base/                  # root vars, reset, typography, animations, utilities, print
  components/            # button, badge, chip-group, form, table, crypto-card, transaction-item, skip-link
  layout/                # header, navigation, main, footer, grid classes
  pages/                 # dashboard, assets, asset-details, profile
```

### Як уникнуто дублювання

- Кольори зберігаються в одному місці і стають CSS-змінними (`--c-primary`). Темна, світла і print-тема лише підміняють ці змінні.
- Однакові блоки (картки-поверхні, чіпи фільтрів, інпути, таблиці, рядки транзакцій) оформлено через **плейсхолдери + `@extend`**. У зібраному CSS це один набір властивостей зі списком селекторів, а не копії.
- `activity-item` і `history-item` будуються одним міксином `transaction-item()`.

### Деплой на GitHub Pages

```bash
npm run deploy
```

Скрипт збирає проєкт (`npm run build:vite`, з лінтером) і публікує `dist/` у гілку `gh-pages`. У налаштуваннях репозиторію треба один раз вибрати **Settings → Pages → Source: Deploy from a branch → `gh-pages` / root**.

---

## Quick start
```bash
npm install
npm run dev:vite
```
- App: http://localhost:5173
- API: http://localhost:5174

## Scripts Vite
- `npm run dev:vite` – starts Vite + json-server concurrently
- `npm run build:vite` – builds for production
- `npm run preview:vite` – preview build locally
- `npm run lint` – run ESLint
- `npm run deploy` – build and publish `dist/` to GitHub Pages (gh-pages branch)

## Scripts Webpack
- `npm run dev:webpack` – starts Webpack + json-server concurrently
- `npm run build:webpack` – builds for production
- `npm run preview:webpack` – preview build locally
- `npm run lint` – run ESLint

## Folder structure
```
public/
src/
  assets/
  styles/        # SCSS 7–1 architecture
    abstracts/   # _variables.scss, _functions.scss, _mixins.scss
    base/        # _reset.scss, _typography.scss
    components/  # _button.scss, _card.scss ...
    layout/      # _grid.scss, _header.scss, _footer.scss
    pages/       # _home.scss, _list.scss, ...
    themes/
    vendors/
    main.scss
  js/            # see "Структура JS" in the ЛР4 section
  index.html
vite.config.js
eslint.config.js
DEVLOG.md
Prompts.md
```

---

## LAB 1 – Figma (Web + Mobile), 4 pages (BEGINNER-FRIENDLY)
**Goal:** build simple desktop & mobile mockups and reusable elements.

### Required (6 pts)
1) Colors: pick 3–5 main colors (background, text, accent).  
2) Fonts: define 2 text styles (Headings, Body).  
3) Components: Button (default + hover), Input (default).  
4) Grids: 12-col (desktop ≥1280px), 4-col (mobile 360–390px).  
5) Pages: Design **4 pages** in both desktop & mobile.

### Optional (to 8 pts)
6) Use Auto layout on sections (cards, lists, forms).  
7) Create a small library: buttons, inputs, cards.

### Bonus (to 10–12 pts)
8) Prototype one flow (e.g., Search → Details → Form).  
9) Basic accessibility: check color contrast, add focus state.

**Submit:** Figma view link + short description of pages and chosen colors/fonts.

---

## LAB 2 – HTML & Semantics (skeleton)
- 4 pages with semantic tags (header/nav/main/section/article/aside/footer).
- Accessible images (alt), forms with labels.  
- (+) Extra: server-side templating (EJS/Pug) for repeated parts.

## LAB 3 – SCSS & Responsive
- SCSS 7–1, BEM.
- Mixins & functions (grid, container, rem(), color helpers).
- 3 breakpoints: 360–390 / 768 / ≥1280, responsive images.

## LAB 4 – JS + API (json-server)
- axios-based API client, list + filters + search + sort.
- Pagination (buttons or infinite scroll).
- Form with validation; localStorage cache.
- (+) Optional: hash-router; debounce search; optimistic UI for likes.

---

## Academic honesty / AI usage
- Keep a weekly **DEVLOG.md** and **Prompts.md** if AI was used.
- Unique prefixes in class/selectors encouraged to reduce plagiarism.
