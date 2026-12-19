# PerkPilot

Voice-first card and benefits concierge for the Bolna hackathon.

Perky talks in Hindi, English or Hinglish, reads the live wallet, and recommends which card to use. The agent waits for the caller to finish, keeps the detected language after a mid-call switch, and stores each call so the next conversation can continue from that context. Phase 2 adds eligibility, reward value and objective-based ranking. Phase 3 lets Perky orchestrate those tools, sync results onto the PWA while the call continues, and ask for approval before checkout.

## What you can do

- Sign in with any 10-digit mobile number and the dummy code `123456`
- Add debit or credit cards by camera scan, photo upload or catalogue search
- Keep identification separate from ownership; bank verification is simulated
- Browse offers matched to the cards you own, including eligibility, verification and expiry
- Compare by overall value, cash due now, cashback, rewards or travel perks
- Ask Perky about a laptop, flight, hotel, cab, rewards or a friend's shared cards
- Watch the comparison appear in the app while the Bolna call continues, then approve a demo payment
- Preview an incoming Perky call

PerkPilot never stores CVV, PIN, bank OTP or a full card number. Card photos are processed in the browser and discarded.

## Demo lines

> What cards do I have connected?

> I have an HDFC Regalia and an ICICI Amazon Pay card. Which should I use to buy a laptop?

> Find the best flight from Delhi to Goa next Friday.

> How many reward points do I have?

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
| `POST /api/eligibility` | Check whether an offer applies |
| `GET /api/rewards` | Demo reward balances |
| `POST /api/orchestrate` | Run a discovery workflow and publish PWA events |
| `POST /api/travel` | Rank demo flights or hotels with wallet offers |
| `POST /mcp` | PerkPilot MCP tools |
| `POST /api/cards/identify` | Match OCR or search text to the catalogue |
| `POST /api/cards` | Add a confirmed card |
| `POST /voice/session` | Mint a Bolna web-call session |
| `POST /voice/webhook` | Receive Bolna call events and persist the transcript |
| `POST /tools/user-wallet` | Live wallet for the caller |
| `POST /tools/card-benefits` | Card benefits |
| `POST /tools/search-offers` | Offer search |
| `POST /tools/compare-cards` | Payment comparison |
| `POST /tools/offer-eligibility` | Offer eligibility |
| `POST /tools/best-payment` | Best payment method |
| `POST /tools/search-travel` | Flight and hotel search |
| `POST /tools/request-approval` | Checkout approval summary |
