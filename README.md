# Signal Terminal — Trading Signal Dashboard v2

> Full-stack professional trading signal management platform.
> TradingView Pine Script → Webhook → PostgreSQL → Real-time Dashboard → Telegram

---

## Stack

| Layer    | Tech                              |
|----------|-----------------------------------|
| Frontend | Next.js 14 · TailwindCSS          |
| Backend  | Node.js · Express.js              |
| Database | PostgreSQL · Prisma ORM           |
| Alerts   | Telegram Bot API                  |
| Infra    | Docker · Nginx · Docker Compose   |

---

## Project Structure

```
trading-dashboard/
├── backend/
│   ├── src/
│   │   ├── index.js                 # Express server
│   │   ├── routes/
│   │   │   ├── webhook.js           # POST /webhook/tradingview
│   │   │   ├── signals.js           # CRUD + backtest
│   │   │   └── stats.js             # Analytics data
│   │   ├── services/
│   │   │   ├── signalService.js     # Core business logic
│   │   │   └── telegram.js          # Bot notifications
│   │   ├── middleware/
│   │   │   └── errorHandler.js
│   │   └── utils/
│   │       └── logger.js
│   └── prisma/
│       ├── schema.prisma
│       └── seed.js
│
├── frontend/
│   └── src/
│       ├── app/
│       │   ├── page.tsx             # Dashboard
│       │   ├── signals/page.tsx     # Signal list + management
│       │   ├── analytics/page.tsx   # Backtest + charts
│       │   └── settings/page.tsx    # Configuration
│       ├── components/
│       │   ├── Sidebar.tsx
│       │   ├── ui/
│       │   │   ├── StatCards.tsx
│       │   │   └── SignalTable.tsx
│       │   └── charts/
│       │       └── Tooltip.tsx
│       ├── lib/api.ts               # Type-safe API client
│       └── types/index.ts
│
├── nginx/nginx.conf
├── docker-compose.yml
├── .env.example
└── README.md
```

---

## Quick Start (Docker)

```bash
# 1. Clone and configure
git clone <repo> trading-dashboard && cd trading-dashboard
cp .env.example .env
nano .env   # fill in your values

# 2. Launch all services
docker compose up -d --build

# 3. Run migrations
docker compose exec backend npx prisma migrate deploy

# 4. Seed sample data (optional)
docker compose exec backend node prisma/seed.js
```

| Service   | URL                         |
|-----------|-----------------------------|
| Dashboard | http://localhost:3000       |
| API       | http://localhost:4000       |
| Health    | http://localhost:4000/health |
| DB Studio | `docker compose exec backend npx prisma studio` |

---

## Local Development

```bash
# Start PostgreSQL (if not using Docker)
# Update DATABASE_URL in .env

# Backend
cd backend
npm install
npx prisma generate
npx prisma db push
npm run dev         # → http://localhost:4000

# Frontend (new terminal)
cd frontend
npm install
npm run dev         # → http://localhost:3000
```

---

## API Reference

### `POST /webhook/tradingview`
Receive TradingView alerts.

**Headers (optional):**
```
X-Webhook-Secret: your-secret
```

**Body:**
```json
{
  "symbol"    : "XAUUSD",
  "signal"    : "BUY",
  "price"     : "2350.50",
  "timeframe" : "15",
  "confidence": "87",
  "sl"        : "2344.00",
  "tp"        : "2362.00"
}
```

**Response 201:**
```json
{ "success": true, "signal": { "id": "...", "status": "active" } }
```

---

### `GET /signals`
Query params: `page`, `limit`, `symbol`, `signalType`, `status`

### `GET /signals/:id`
### `GET /signals/active`
### `GET /signals/backtest?symbol=XAUUSD&limit=100`

### `PATCH /signals/:id/status`
```json
{ "status": "win", "closedPrice": 2362.00 }
```

### `DELETE /signals/:id`

### `GET /stats`
Returns full platform statistics including monthly/daily breakdown.

---

## TradingView Integration

1. Add the `SmartEntryAIPro.pine` indicator to a chart
2. Create an Alert → select **BUY Signal** or **SELL Signal**
3. Set **Webhook URL**: `https://yourdomain.com/webhook/tradingview`
4. Paste into **Alert Message**:
```json
{
  "symbol"    : "{{ticker}}",
  "signal"    : "BUY",
  "price"     : "{{close}}",
  "timeframe" : "{{interval}}",
  "confidence": "85",
  "sl"        : "{{plot_1}}",
  "tp"        : "{{plot_2}}"
}
```
5. If using Webhook Secret, add to TradingView: **Header** `X-Webhook-Secret: your-secret`

---

## Telegram Setup

1. Message `@BotFather` → `/newbot` → copy token → `TELEGRAM_BOT_TOKEN`
2. Start chat with your bot
3. Get your Chat ID from `@userinfobot` → `TELEGRAM_CHAT_IDS`
4. Restart backend

**Sample notification:**
```
🚀 BUY SIGNAL 📈
━━━━━━━━━━━━━━━━━━━━
💎 Symbol    | XAUUSD
⏱  Timeframe | 15
━━━━━━━━━━━━━━━━━━━━
💰 Entry     | 2,350.50
🛑 Stop Loss | 2,344.00
🎯 TP        | 2,362.00
📊 R/R Ratio | 1.93R
━━━━━━━━━━━━━━━━━━━━
🔥 Confidence 87%
█████████░  87%
```

---

## Railway Deployment

```bash
npm install -g @railway/cli
railway login && railway new

# Backend service
cd backend
railway up --service backend
railway variables set DATABASE_URL=...
railway variables set TELEGRAM_BOT_TOKEN=...
railway variables set CORS_ORIGIN=https://your-frontend.up.railway.app

# Frontend service
cd ../frontend
railway up --service frontend
railway variables set NEXT_PUBLIC_API_URL=https://your-backend.up.railway.app
```

## Render Deployment

1. Create **PostgreSQL** database → copy connection string
2. Create **Web Service** for backend:
   - Root: `backend/`
   - Build: `npm install && npx prisma generate`
   - Start: `npx prisma migrate deploy && node src/index.js`
3. Create **Static Site** or **Web Service** for frontend:
   - Root: `frontend/`
   - Build: `npm install && npm run build`
   - Start: `npm start`
   - Env: `NEXT_PUBLIC_API_URL=<backend-url>`

## VPS (Ubuntu) Deployment

```bash
sudo apt update && sudo apt install -y docker.io docker-compose-v2 certbot python3-certbot-nginx
git clone <repo> /opt/trading-dashboard && cd /opt/trading-dashboard
cp .env.example .env && nano .env
docker compose up -d --build
docker compose exec backend npx prisma migrate deploy

# SSL
sudo certbot --nginx -d yourdomain.com
```

---

## Security

- ✅ Helmet.js security headers
- ✅ CORS restricted to frontend origin  
- ✅ Rate limiting (60/min webhook · 300/min API)
- ✅ Zod schema validation on all input
- ✅ Optional webhook secret token
- ✅ Parameterized Prisma queries
- ✅ Winston structured logging
- ⚠️ Add HTTPS for production (Certbot + Nginx)

---

## License

MIT
