# PerkPilot

Voice-first card and benefits concierge for the Bolna hackathon.

Perky talks in Hindi, English or Hinglish, reads the live wallet, and recommends which card to use. The agent waits for the caller to finish, keeps the detected language after a mid-call switch, and stores each call so the next conversation can continue from that context. The app follows the PerkPilot prototype flow: welcome slides, mobile sign-in, OTP, setup, home, wallet, offers, activity, profile, alerts, insights, voice overlay, compare, confirm and success.

## What you can do

- Sign in with a simulated 6-digit OTP
- Add debit or credit cards by camera scan, photo upload or catalogue search
- Keep identification separate from ownership; bank verification is simulated
- Browse offers matched to the cards you own
- Ask Perky, compare laptop checkout across Amazon, Croma and Flipkart, then approve a demo payment
- Preview an incoming Perky call

PerkPilot never stores CVV, PIN, bank OTP or a full card number. Card photos are processed in the browser and discarded.

## Demo lines

> What cards do I have connected?

> I have an HDFC Regalia and an ICICI Amazon Pay card. Which should I use to buy a laptop?

The Rahul demo wallet is available from the login screen with mobile `9000000001`.

## Run locally

```bash
cp .env.example .env
# add BOLNA_API_KEY
npm install
npm run test:tools
npm start
```

Expose the server, then create or refresh the agent through Bolna MCP:

```bash
cloudflared tunnel --url http://localhost:8787
# write the https URL into .tunnel-url
npm run setup:bolna
```

Open `http://localhost:8787`.

## Endpoints

| Endpoint | Purpose |
|---|---|
| `POST /api/auth/start` | Start simulated mobile OTP |
| `POST /api/auth/verify` | Create a wallet session |
| `GET /api/me` | Signed-in profile and cards |
| `GET /api/home` | Home feed, cards and savings |
| `GET /api/offers` | Offers matched to the wallet |
| `POST /api/compare` | Authenticated card comparison |
| `POST /api/cards/identify` | Match OCR or search text to the catalogue |
| `POST /api/cards` | Add a confirmed card |
| `POST /voice/session` | Mint a Bolna web-call session |
| `POST /voice/webhook` | Receive Bolna call events and persist the transcript |
| `POST /tools/user-wallet` | Live wallet for the caller |
| `POST /tools/card-benefits` | Card benefits |
| `POST /tools/search-offers` | Offer search |
| `POST /tools/compare-cards` | Payment comparison |
