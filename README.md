# Web Labs Starter (Vite + json-server)

A forkable starter for a 4-lab web course (HTML, SCSS, JS + API).
- **No UI frameworks**; SCSS with mixins & functions.
- **ES Modules**, simple class-based structure.
- **json-server** bundled for mock API.
- **ESLint** preconfigured.

[API documentation](./api/API_MAP.md)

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
  js/
    api/
      http.js        # axios instance
      endpoints.js   # REST endpoints
    core/
      store.js       # minimal state/pubsub
      utils.js
    components/
      # class-based components (ListView, Paginator, etc.)
    pages/
      # controllers per route/page
    main.js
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
