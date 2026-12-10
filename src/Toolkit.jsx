import React, { useEffect, useRef, useState } from "react";

const BUCKET = "challenge-media";

/* ---------- Breathing bubble: 4 in / 2 hold / 8 out ---------- */
const PHASES = [
  { name: "Breathe in", secs: 4, scale: 1 },
  { name: "Hold", secs: 2, scale: 1 },
  { name: "Breathe out", secs: 8, scale: 0.45 },
];

export function Breathe() {
  const [mins, setMins] = useState(1);
  const [running, setRunning] = useState(false);
  const [t, setT] = useState(0);
  const [finished, setFinished] = useState(false);
  const total = mins * 60;

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setT((x) => x + 1), 1000);
    return () => clearInterval(id);
  }, [running]);
  useEffect(() => { if (running && t >= total) { setRunning(false); setFinished(true); } }, [t, running, total]);

  function start() { setT(0); setFinished(false); setRunning(true); }
  function stop() { setRunning(false); }

  const cyc = t % 14;
  const phase = cyc < 4 ? 0 : cyc < 6 ? 1 : 2;
  const count = phase === 0 ? 4 - cyc : phase === 1 ? 6 - cyc : 14 - cyc;
  const left = Math.max(total - t, 0);
  const p = PHASES[phase];
  const done = finished;
  return (
    <div className="breathe">
      <p className="hint">A long, slow out-breath tells your nervous system it's safe. Breathe in for 4, hold for 2, and breathe out for 8.</p>
      <div className="bubble-wrap">
        <div className="bubble" style={{ transform: `scale(${running ? p.scale : 0.55})`, transitionDuration: `${running ? p.secs : 0.6}s` }}>
          <div className="bubble-text">
            {running ? <><span>{p.name}</span><strong>{count || ""}</strong></> : done ? <span>Well done</span> : <span>Ready</span>}
          </div>
        </div>
      </div>
      {running && <div className="time-left">{Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")} left</div>}
      {!running && (
        <div className="mins">
          {[1, 2, 5].map((m) => <button key={m} className={mins === m ? "on" : ""} onClick={() => setMins(m)}>{m} min</button>)}
        </div>
      )}
      <button className="primary" onClick={running ? stop : start}>{running ? "Stop" : done ? "Go again" : "Start breathing"}</button>
    </div>
  );
}

/* ---------- Media player for uploads or links ---------- */
export function Media({ url, title }) {
  if (!url) return null;
  const yt = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{6,})/);
  if (yt) return <div className="embed"><iframe src={`https://www.youtube.com/embed/${yt[1]}`} title={title || "Video"} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen /></div>;
  const vm = url.match(/vimeo\.com\/(?:video\/)?(\d+)(?:\/(\w+))?/);
  if (vm) return <div className="embed"><iframe src={`https://player.vimeo.com/video/${vm[1]}${vm[2] ? `?h=${vm[2]}` : ""}`} title={title || "Video"} allow="autoplay; fullscreen; picture-in-picture" allowFullScreen /></div>;
  if (/\.(mp3|m4a|wav|aac|ogg)(\?|$)/i.test(url)) return <audio className="audio" controls preload="metadata" src={url} />;
  return <video className="video" controls playsInline preload="metadata" src={url} />;
}

/* ---------- Upload a file to Supabase Storage, or paste a link ---------- */
export function MediaInput({ sb, value, onChange, accept = "video/*,audio/*", folder = "uploads" }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  async function upload(e) {
    const f = e.target.files?.[0]; if (!f) return;
    setErr(""); setBusy(true);
    const path = `${folder}/${Date.now()}-${f.name.replace(/[^\w.-]+/g, "-")}`;
    const { error } = await sb.storage.from(BUCKET).upload(path, f, { contentType: f.type, upsert: false });
    setBusy(false);
    if (error) return setErr(error.message.includes("exceeded") || error.message.includes("size")
      ? "That file is too big to upload here. Try a smaller file, or upload it to YouTube (unlisted) or Vimeo and paste the link instead."
      : error.message);
    onChange(sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl);
  }
  return (
    <div className="media-input">
      <label className="upload-btn">{busy ? "Uploading… please wait" : "Upload a file"}
        <input type="file" accept={accept} onChange={upload} disabled={busy} hidden />
      </label>
      <span className="or">or paste a link (YouTube, Vimeo or file link)</span>
      <input placeholder="https://…" value={value || ""} onChange={(e) => onChange(e.target.value)} />
      {err && <p className="err">{err}</p>}
      {value && <div className="preview"><Media url={value} /></div>}
    </div>
  );
}

/* ---------- Library section: regulation exercises / tapping meditations ---------- */
export function Library({ sb, section, admin, intro }) {
  const [items, setItems] = useState([]);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ title: "", description: "", url: "" });
  const [open, setOpen] = useState(null);

  async function load() {
    if (!sb) return;
    const { data } = await sb.from("challenge_media").select("*").eq("section", section).order("sort").order("created_at");
    setItems(data || []);
  }
  useEffect(() => { load(); }, [section]);

  async function save() {
    if (!form.title || !form.url) return alert("Please add a title and a file or link.");
    const { error } = await sb.from("challenge_media").insert({ ...form, section, sort: items.length });
    if (error) return alert(error.message);
    setForm({ title: "", description: "", url: "" }); setAdding(false); load();
  }
  async function remove(it) {
    if (!confirm(`Remove "${it.title}"?`)) return;
    await sb.from("challenge_media").delete().eq("id", it.id);
    const marker = `/object/public/${BUCKET}/`;
    if (it.url.includes(marker)) await sb.storage.from(BUCKET).remove([decodeURIComponent(it.url.split(marker)[1])]);
    load();
  }

  return (
    <div className="library">
      {intro && <p className="hint">{intro}</p>}
      {items.length === 0 && !admin && <p className="empty">New sessions are on their way — check back soon.</p>}
      <ul className="media-list">
        {items.map((it) => (
          <li key={it.id} className={open === it.id ? "open" : ""}>
            <button className="media-row" onClick={() => setOpen(open === it.id ? null : it.id)}>
              <span className="play">{open === it.id ? "▾" : "▶"}</span>
              <span><strong>{it.title}</strong>{it.description && <small>{it.description}</small>}</span>
            </button>
            {open === it.id && <div className="media-body"><Media url={it.url} title={it.title} /></div>}
            {admin && <button className="link danger" onClick={() => remove(it)}>Remove</button>}
          </li>
        ))}
      </ul>
      {admin && (adding ? (
        <div className="admin-box">
          <h4>Add to this section</h4>
          <input placeholder="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <input placeholder="Short description (optional)" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <MediaInput sb={sb} value={form.url} onChange={(url) => setForm({ ...form, url })} folder={section} />
          <div className="row"><button className="primary" onClick={save}>Save</button><button className="ghost" onClick={() => setAdding(false)}>Cancel</button></div>
        </div>
      ) : <button className="admin-add" onClick={() => setAdding(true)}>+ Add video or audio</button>)}
    </div>
  );
}
