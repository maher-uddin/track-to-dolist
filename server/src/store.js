// Storage layer: MongoDB when available, otherwise a simple JSON file.
// Both expose the same API so the routes don't care which one is active.
import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import mongoose from "mongoose";
import QRCodeModel from "./models/QRCode.js";

const DATA_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../data");
const DATA_FILE = path.join(DATA_DIR, "qrcodes.json");

let mode = "file"; // "file" | "mongo"
export const getMode = () => mode;

export async function initStore(mongoUri) {
  if (mongoUri) {
    try {
      await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 4000 });
      mode = "mongo";
      console.log("Storage: connected to MongoDB");
      return;
    } catch (error) {
      console.warn(`MongoDB unavailable (${error.message}).`);
      console.warn("Falling back to local file storage.");
    }
  }
  await fs.mkdir(DATA_DIR, { recursive: true });
  try { await fs.access(DATA_FILE); } catch { await fs.writeFile(DATA_FILE, "[]"); }
  mode = "file";
  console.log(`Storage: local file (${DATA_FILE})`);
}

async function readFile() {
  try { return JSON.parse(await fs.readFile(DATA_FILE, "utf8")); }
  catch { return []; }
}
const writeFile = (items) => fs.writeFile(DATA_FILE, JSON.stringify(items, null, 2));

export async function listItems() {
  if (mode === "mongo") return QRCodeModel.find().sort({ createdAt: -1 }).limit(100);
  const items = await readFile();
  return items.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 100);
}

export async function createItem(data) {
  if (mode === "mongo") return QRCodeModel.create(data);
  const item = { _id: crypto.randomUUID(), ...data, createdAt: new Date().toISOString() };
  const items = await readFile();
  items.push(item);
  await writeFile(items);
  return item;
}

export async function deleteItem(id) {
  if (mode === "mongo") return QRCodeModel.findByIdAndDelete(id);
  const items = await readFile();
  const found = items.find((i) => i._id === id);
  if (!found) return null;
  await writeFile(items.filter((i) => i._id !== id));
  return found;
}
