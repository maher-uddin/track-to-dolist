import { Router } from "express";
import { listItems, createItem, deleteItem } from "../store.js";

const router = Router();
const HEX = /^#[0-9A-Fa-f]{6}$/;

// List the most recently saved QR codes.
router.get("/", async (_req, res, next) => {
  try { res.json(await listItems()); } catch (error) { next(error); }
});

// Save QR details. The QR image itself is generated in the browser.
router.post("/", async (req, res, next) => {
  try {
    const { title, content, foreground = "#111827", background = "#ffffff" } = req.body || {};
    if (!content || typeof content !== "string" || !content.trim()) {
      return res.status(400).json({ message: "QR content is required." });
    }
    if (content.length > 2000) {
      return res.status(400).json({ message: "Content must be 2,000 characters or fewer." });
    }
    if (!HEX.test(foreground) || !HEX.test(background)) {
      return res.status(400).json({ message: "Colors must be 6-digit hex values like #111827." });
    }
    const cleanTitle = (typeof title === "string" && title.trim() ? title.trim() : "Untitled QR code").slice(0, 80);
    const item = await createItem({ title: cleanTitle, content: content.trim(), foreground, background });
    res.status(201).json(item);
  } catch (error) { next(error); }
});

router.delete("/:id", async (req, res, next) => {
  try {
    const item = await deleteItem(req.params.id);
    if (!item) return res.status(404).json({ message: "QR code not found." });
    res.json({ message: "QR code deleted." });
  } catch (error) { next(error); }
});

export default router;
