# TaskFlow — Full-Stack To-Do App

A full-stack task manager built with React, HTML, CSS, JavaScript, Express, and MongoDB.

## Features
- Create, view, edit, complete, and delete tasks
- Set task priority and due date
- Filter tasks: All, Active, Completed
- Search tasks
- Persistent storage with MongoDB
- Responsive interface

## Requirements
- Node.js 18+
- MongoDB running locally, or a MongoDB Atlas connection string

## 1. Start the backend

```bash
cd server
cp .env.example .env
npm install
```

Edit `server/.env` and set `MONGO_URI` to your MongoDB connection string.

```bash
npm run dev
```

The API runs at `http://localhost:5000`.

## 2. Start the frontend

Open another terminal:

```bash
cd client
npm install
npm run dev
```

Open the URL Vite prints (normally `http://localhost:5173`).

## API routes
| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/tasks` | List tasks |
| POST | `/api/tasks` | Create a task |
| PUT | `/api/tasks/:id` | Update a task |
| DELETE | `/api/tasks/:id` | Delete a task |

## Deploy to Streamlit Community Cloud

This repo also includes a Streamlit version of the app (`streamlit_app.py`) that stores tasks in a local SQLite database (`tasks.db`) — no backend or external database needed.

1. Push this repo to GitHub.
2. Go to [share.streamlit.io](https://share.streamlit.io) → **New app** → select the repo, main file `streamlit_app.py`, branch `main`.

> **Note:** Streamlit Community Cloud has an ephemeral filesystem — `tasks.db` is recreated on each deploy/restart, so data does not persist between deployments. For persistent cloud storage, switch back to MongoDB Atlas or another hosted database.

## Notes
- The frontend expects the backend at `http://localhost:5000` by default.
- Change `VITE_API_URL` in `client/.env` if your backend uses another URL.
- Do not commit `.env` files or expose database credentials.
