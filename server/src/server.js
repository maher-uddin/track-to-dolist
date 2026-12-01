import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import qrRoutes from "./routes/qrRoutes.js";
import { initStore, getMode } from "./store.js";

dotenv.config();
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const app = express();
app.use(cors());
app.use(express.json({ limit: "20kb" }));

app.get("/api/health", (_req, res) => res.json({ status: "ok", storage: getMode() }));
app.use("/api/qr", qrRoutes);

// If the client has been built (`npm start` from the root), serve it from this server too.
const clientDist = path.resolve(__dirname, "../../client/dist");
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get(/^\/(?!api).*/, (_req, res) => res.sendFile(path.join(clientDist, "index.html")));
}

app.use((err, _req, res, _next) => {
  console.error(err);
  if (err.name === "CastError") return res.status(400).json({ message: "Invalid QR code ID." });
  res.status(500).json({ message: "Something went wrong on the server." });
});

const PORT = process.env.PORT || 5000;
(async () => {
  await initStore(process.env.MONGODB_URI);
  app.listen(PORT, () => console.log(`API running at http://localhost:${PORT}`));
})();
