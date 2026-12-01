# QR Studio — Full-stack QR Code Generator

React (Vite) frontend + Express API. QR images are generated in the browser with the `qrcode` package. Saved QR codes are stored in a local JSON file by default, or in MongoDB if you configure it.

## Quick start (2 commands)

Requires **Node.js 18+**. No database or `.env` file needed.

```bash
npm install      # installs root, server and client dependencies
npm run dev      # starts API (port 5000) and client (port 5173)
```

Open **http://localhost:5173**

## Production-style run (single port)

```bash
npm install
npm start        # builds the client, then serves everything at http://localhost:5000
```

## Optional: use MongoDB
Copy `server/.env.example` to `server/.env` and uncomment `MONGODB_URI` (local or Atlas). If MongoDB can't be reached the server falls back to the JSON file automatically.

## Features
- Generate QR codes from URLs or plain text, live preview
- Custom foreground/background colors, PNG size, download
- Save, reload, and delete saved QR records
- Responsive layout

## API
| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Health check (shows active storage) |
| GET | `/api/qr` | List saved QR codes |
| POST | `/api/qr` | Save `{ title, content, foreground, background }` |
| DELETE | `/api/qr/:id` | Delete a saved QR code |

## Troubleshooting
- **Port in use:** set `PORT` in `server/.env` and update the proxy target in `client/vite.config.js`.
- **History says unavailable:** the server isn't running; use `npm run dev` from the project root.
