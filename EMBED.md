# External website Connect integration

Use this when the **Connect** button lives on a **different website** (not the DialAI dashboard).

## 1. Vercel / server environment

| Variable | Example | Purpose |
|----------|---------|---------|
| `NEXT_PUBLIC_APP_URL` | `https://your-app.vercel.app` | Twilio webhooks (HTTPS required) |
| `ALLOWED_CONNECT_ORIGINS` | `https://hiloo.com,https://www.hiloo.com` | CORS allowlist for browser calls |
| `DIALAI_CONNECT_API_KEY` | `dial_...` | Optional global fallback key |
| `TWILIO_VOICE_MODE` | `gather` | Recommended on Vercel |
| `MONGODB_URI` / `MONGODB_URI_DIRECT` | (Atlas) | Call records |
| `TWILIO_*`, `OPENAI_API_KEY` | | Real calls + AI |

## 2. Generate an API key

1. Open **Dashboard → Settings → External website Connect**
2. Click **Generate new Connect API key**
3. Copy the key immediately (shown once)
4. Store it on your website backend in production (do not commit to git)

## 3. iframe embed (easiest — no API key on your site)

Set on Vercel:

```
DIALAI_EMBED_ENABLED=true
```

On your website:

```html
<iframe
  src="https://YOUR_APP.vercel.app/embed/connect"
  width="400"
  height="420"
  style="border:0;border-radius:12px"
  title="Connect with AI"
></iframe>
```

The form runs on DialAI’s domain, so Twilio credentials stay server-side.

Run locally: `npm run setup:connect` to generate keys and print this snippet.

## 4. JavaScript embed (custom styling)

```html
<label for="phone">Phone</label>
<input id="phone" type="tel" placeholder="+91..." />

<button id="connect-btn" type="button">Connect</button>

<script
  src="https://YOUR_APP.vercel.app/embed/connect.js"
  data-api-url="https://YOUR_APP.vercel.app"
  data-api-key="dial_YOUR_KEY"
  data-tenant="hiloo"
  data-phone-input="#phone"
  data-connect-button="#connect-btn"
  data-note="Visitor clicked Connect on homepage"
></script>
```

### Script attributes

| Attribute | Required | Description |
|-----------|----------|-------------|
| `data-api-url` | Yes | DialAI app URL (no trailing slash) |
| `data-api-key` | Yes | Connect API key from Settings |
| `data-tenant` | No | Tenant slug (default `hiloo`) |
| `data-phone-input` | No | CSS selector for phone field (default `#dialai-phone`) |
| `data-connect-button` | No | CSS selector for button (default `#dialai-connect`) |
| `data-note` | No | Saved as call script context in MongoDB |

## 5. Server-side proxy (most secure)

Never put the API key in public HTML. Your backend calls DialAI:

```http
POST https://YOUR_APP.vercel.app/api/calls/connect
Authorization: Bearer dial_YOUR_KEY
Content-Type: application/json

{
  "phone": "+918056497843",
  "tenantSlug": "hiloo",
  "note": "Contact form on hiloo.com"
}
```

Response:

```json
{
  "success": true,
  "callId": "...",
  "callSid": "CA...",
  "message": "We are calling you now. Please answer your phone."
}
```

## 6. Voice selection

- **Gather mode (phone calls on Vercel):** Dashboard → Settings → **Phone voice (Polly)**
- **Stream mode (local WebSocket):** Settings → **Stream voice (OpenAI TTS)**

## 7. Local testing

1. Add to `.env.local`:
   ```
   ALLOWED_CONNECT_ORIGINS=http://localhost:8080,http://127.0.0.1:5500
   DIALAI_CONNECT_API_KEY=dial_test_key
   ```
2. Run `npm run dev:all`
3. Open `public/embed/example.html` via a static server on an allowed origin
4. Or test with curl (no CORS):
   ```bash
   curl -X POST http://localhost:3001/api/calls/connect \
     -H "Authorization: Bearer dial_test_key" \
     -H "Content-Type: application/json" \
     -d "{\"phone\":\"+91...\",\"tenantSlug\":\"hiloo\"}"
   ```

## 8. Rate limits

Connect API allows **5 requests per minute per IP** to reduce abuse.

## Example page

Open `/embed/example.html` on your deployed app for a minimal demo (update `data-api-url` and `data-api-key`).
