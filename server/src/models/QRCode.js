import mongoose from "mongoose";

const qrCodeSchema = new mongoose.Schema({
  title: { type: String, trim: true, maxlength: 80, default: "Untitled QR code" },
  content: { type: String, required: true, trim: true, maxlength: 2000 },
  foreground: { type: String, default: "#111827", match: /^#[0-9A-Fa-f]{6}$/ },
  background: { type: String, default: "#ffffff", match: /^#[0-9A-Fa-f]{6}$/ },
  createdAt: { type: Date, default: Date.now }
});

export default mongoose.model("QRCode", qrCodeSchema);
