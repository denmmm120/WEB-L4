# Topic 1 – Crypto Portfolio Tracker API (json-server)

Run from the project root:
```bash
npm run api     # json-server --watch api/db.json --routes api/routes.json --port 5174 --delay 300
npm run seed    # regenerate api/db.json
```

Routes (`api/routes.json` maps them to the collections in `db.json`):

| Route | Collection | Methods used by the app |
|---|---|---|
| `/topic1/assets`, `/topic1/assets/:id` | `t1_assets` | GET |
| `/topic1/transactions`, `/topic1/transactions/:id` | `t1_transactions` | GET, POST |
| `/topic1/assets/:id/transactions` | `t1_transactions?assetId=:id` | GET |
| `/topic1/watchlist`, `/topic1/watchlist/:id` | `t1_watchlist` | GET, POST, DELETE |

Query params used by the app:

- `_page`, `_limit`: pagination (the total is in the `X-Total-Count` header)
- `_sort`, `_order`: e.g. `_sort=marketCap&_order=desc`
- `category=defi`: field filter
- `change24h_gte=0`, `change24h_lte=-0.01`: gainers / losers
- `search_like=bit`: case-insensitive regex over the "name symbol" field
- `id=btc&id=eth`: several items in one request (dashboard)

Examples:
- `/topic1/assets?_page=1&_limit=8&_sort=price&_order=desc&category=defi`
- `/topic1/transactions?assetId=btc&_sort=date&_order=desc`
