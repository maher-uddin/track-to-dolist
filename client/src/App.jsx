import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";

const API = import.meta.env.VITE_API_URL || "/api";

export default function App() {
  const [content, setContent] = useState("https://example.com");
  const [title, setTitle] = useState("My website");
  const [foreground, setForeground] = useState("#111827");
  const [background, setBackground] = useState("#ffffff");
  const [size, setSize] = useState(280);
  const [qrData, setQrData] = useState("");
  const [history, setHistory] = useState([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [apiError, setApiError] = useState("");

  const valid = content.trim().length > 0 && content.length <= 2000;

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(content || " ", {
      width: Number(size), margin: 2, errorCorrectionLevel: "H",
      color: { dark: foreground, light: background }
    }).then(url => { if (active) setQrData(url); })
      .catch(() => { if (active) setQrData(""); });
    return () => { active = false; };
  }, [content, foreground, background, size]);

  async function loadHistory() {
    try {
      const response = await fetch(`${API}/qr`);
      if (!response.ok) throw new Error("Could not load saved QR codes.");
      setHistory(await response.json());
      setApiError("");
    } catch {
      setApiError("Saved history is unavailable. Make sure the server is running (npm run dev).");
    }
  }

  useEffect(() => { loadHistory(); }, []);

  async function saveQR() {
    if (!valid) return setMessage("Enter content (up to 2,000 characters) before saving.");
    setBusy(true); setMessage("");
    try {
      const response = await fetch(`${API}/qr`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: title.trim() || "Untitled QR code", content: content.trim(), foreground, background })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Could not save QR code.");
      setMessage("QR code saved to your history.");
      await loadHistory();
    } catch (error) { setMessage(error.message); }
    finally { setBusy(false); }
  }

  function downloadQR() {
    if (!qrData) return;
    const link = document.createElement("a");
    link.href = qrData;
    link.download = `${(title.trim() || "qr-code").replace(/[^a-z0-9-_]/gi, "-")}.png`;
    link.click();
  }

  async function deleteQR(id) {
    try {
      const response = await fetch(`${API}/qr/${id}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Could not delete this item.");
      setHistory(items => items.filter(item => item._id !== id));
    } catch (error) { setMessage(error.message); }
  }

  function loadSaved(item) {
    setTitle(item.title); setContent(item.content);
    setForeground(item.foreground); setBackground(item.background);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const charCount = useMemo(() => content.length, [content]);

  return (
    <main className="shell">
      <header className="topbar">
        <a className="brand" href="#"><span className="brand-mark">▦</span> QR Studio</a>
        <span className="top-note">Simple. Fast. Yours.</span>
      </header>

      <section className="intro">
        <div className="eyebrow"><span></span> FREE QR CODE GENERATOR</div>
        <h1>Make a QR code.<br /><em>Make it yours.</em></h1>
        <p>Turn links, text, and more into a QR code you can download and share.</p>
      </section>

      <section className="workspace">
        <div className="editor panel">
          <div className="panel-heading"><div><span className="step">01</span><h2>Customize your QR</h2></div><span className="live">LIVE PREVIEW</span></div>

          <label htmlFor="title">QR code name</label>
          <input id="title" value={title} maxLength={80} onChange={e => setTitle(e.target.value)} placeholder="e.g. My portfolio" />

          <div className="label-line"><label htmlFor="content">Website URL or text</label><span>{charCount}/2000</span></div>
          <textarea id="content" rows="4" maxLength={2000} value={content} onChange={e => setContent(e.target.value)} placeholder="Paste a URL or type any text..." />
          <p className="hint">Tip: Include https:// for website links.</p>

          <div className="field-divider"></div>
          <div className="panel-heading compact"><div><span className="step">02</span><h2>Style your code</h2></div></div>
          <div className="color-row">
            <div><label htmlFor="foreground">QR color</label><div className="color-input"><input id="foreground" type="color" value={foreground} onChange={e => setForeground(e.target.value)} /><code>{foreground}</code></div></div>
            <div><label htmlFor="background">Background</label><div className="color-input"><input id="background" type="color" value={background} onChange={e => setBackground(e.target.value)} /><code>{background}</code></div></div>
          </div>
          <div className="size-row"><label htmlFor="size">Download size</label><strong>{size} × {size}px</strong></div>
          <input className="range" id="size" type="range" min="160" max="600" step="20" value={size} onChange={e => setSize(e.target.value)} />
          <div className="range-labels"><span>160px</span><span>600px</span></div>
          <button className="save-button" onClick={saveQR} disabled={busy || !valid}>{busy ? "Saving..." : "Save to history"} <span>↗</span></button>
          {message && <p className="notice" role="status">{message}</p>}
        </div>

        <aside className="preview panel">
          <div className="panel-heading"><div><span className="step">03</span><h2>Your QR code</h2></div><span className="ready"><i></i> READY</span></div>
          <div className="qr-stage">
            {qrData ? <img src={qrData} alt="Generated QR code" /> : <div className="qr-placeholder">Enter text to generate your QR code</div>}
          </div>
          <h3>{title.trim() || "Untitled QR code"}</h3>
          <p className="preview-copy">{content || "Your content will appear here"}</p>
          <button className="download-button" onClick={downloadQR} disabled={!valid || !qrData}>↓ &nbsp; Download PNG</button>
          <p className="privacy-note"><span>✓</span> QR generated in your browser. No account needed.</p>
        </aside>
      </section>

      <section className="history-section">
        <div className="history-title"><div><span className="step">04</span><h2>Recent QR codes</h2></div><button className="refresh" onClick={loadHistory}>↻ Refresh</button></div>
        {apiError && <p className="api-error">{apiError}</p>}
        {history.length === 0 ? <div className="empty-state"><span>▦</span><p>Your saved QR codes will show up here.</p></div> :
          <div className="history-list">{history.map(item => (
            <article className="history-item" key={item._id}>
              <div className="mini-qr" style={{ color: item.foreground }}>▦</div>
              <div className="history-info"><strong>{item.title}</strong><span>{item.content}</span><small>{new Date(item.createdAt).toLocaleString()}</small></div>
              <button className="text-button" onClick={() => loadSaved(item)}>Use</button>
              <button className="delete-button" aria-label={`Delete ${item.title}`} onClick={() => deleteQR(item._id)}>×</button>
            </article>
          ))}</div>}
      </section>
      <footer><span>QR STUDIO</span><span>Built for sharing good things.</span></footer>
    </main>
  );
}
