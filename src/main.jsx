import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { createClient } from "@supabase/supabase-js";
import { DEFAULT_DAYS } from "./content";
import Session from "./Session";
import { Breathe, Library, Media, MediaInput } from "./Toolkit";
import "./style.css";

const url = import.meta.env.VITE_SUPABASE_URL, key = import.meta.env.VITE_SUPABASE_ANON_KEY;
const sb = url && key ? createClient(url, key) : null;
const TOTAL = 7;

const TOOLKIT = [
  { id: "breathe", title: "Breathing Bubble", sub: "Calm in the moment — breathe with the bubble.", icon: "◯" },
  { id: "regulation", title: "Nervous System Regulation", sub: "Short exercises to settle fight, flight and freeze.", icon: "≋" },
  { id: "meditation", title: "Tapping Meditations", sub: "Follow-along tapping to listen or watch anytime.", icon: "♪" },
];

function md(s = "") {
  const esc = s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const inline = (x) => x.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>").replace(/\*(.*?)\*/g, "<em>$1</em>");
  return esc.split(/\n{2,}/).map((b) => {
    if (/^# /.test(b)) return "";
    if (/^## /.test(b)) return `<h2>${inline(b.slice(3))}</h2>`;
    if (/^(- |\d+\. )/m.test(b) && b.split("\n").every((l) => /^(- |\d+\. )/.test(l))) {
      const tag = /^\d/.test(b) ? "ol" : "ul";
      return `<${tag}>${b.split("\n").map((l) => `<li>${inline(l.replace(/^(- |\d+\. )/, ""))}</li>`).join("")}</${tag}>`;
    }
    return `<p>${inline(b).replace(/\n/g, "<br>")}</p>`;
  }).join("");
}

function Header({ onHome }) {
  return (
    <header>
      <button className="brand" onClick={onHome}><img src="/jtm-icon.png" alt="" /><span>THE JOURNAL TAPPING METHOD™</span></button>
      {sb && <button className="signout" onClick={() => sb.auth.signOut()}>Sign out</button>}
    </header>
  );
}

function Auth() {
  const [signup, setSignup] = useState(false);
  const [f, setF] = useState({ name: "", email: "", password: "" });
  const [msg, setMsg] = useState("");
  async function submit(e) {
    e.preventDefault(); setMsg("");
    if (!sb) return setMsg("Add Supabase environment variables first.");
    if (signup) {
      const { error } = await sb.auth.signUp({ email: f.email, password: f.password, options: { data: { name: f.name }, emailRedirectTo: location.origin } });
      if (error) return setMsg(error.message);
      setMsg("Account created. If an email arrives, tap the link to confirm, then sign in here."); setSignup(false);
    } else {
      const { error } = await sb.auth.signInWithPassword({ email: f.email, password: f.password });
      if (error) setMsg(error.message);
    }
  }
  async function reset() {
    if (!f.email) return setMsg("Type your email above first, then tap 'Forgot password?'");
    const { error } = await sb.auth.resetPasswordForEmail(f.email, { redirectTo: location.origin });
    setMsg(error ? error.message : "Check your email for a link to reset your password.");
  }
  return (
    <main className="auth"><section>
      <img className="auth-logo" src="/jtm-icon.png" alt="JTM" />
      <span className="eyebrow">THE JOURNAL TAPPING METHOD™</span>
      <h1>7-Day Challenge</h1>
      <p>A gentle introduction to understanding anxiety, your child's nervous system and journal tapping.</p>
      <form onSubmit={submit}>
        {signup && <input placeholder="Your name" required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />}
        <input placeholder="Email" type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
        <input placeholder="Password" type="password" minLength="6" required value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
        <button className="primary">{signup ? "Create My Account" : "Sign In"}</button>
      </form>
      {msg && <p className="msg">{msg}</p>}
      <button className="link" onClick={() => { setSignup(!signup); setMsg(""); }}>{signup ? "Already registered? Sign in" : "New here? Create an account"}</button>
      {!signup && <button className="link small" onClick={reset}>Forgot password?</button>}
    </section></main>
  );
}

function SetPassword() {
  const [pw, setPw] = useState(""); const [msg, setMsg] = useState("");
  async function save(e) { e.preventDefault(); const { error } = await sb.auth.updateUser({ password: pw }); setMsg(error ? error.message : "Password updated."); if (!error) setTimeout(() => location.replace("/"), 800); }
  return <main className="auth"><section><h1>New password</h1><form onSubmit={save}><input type="password" minLength="6" required placeholder="New password" value={pw} onChange={(e) => setPw(e.target.value)} /><button className="primary">Save password</button></form>{msg && <p className="msg">{msg}</p>}</section></main>;
}

function Home({ days, done, open, name }) {
  const unlocked = (n) => n === 1 || done.includes(n - 1);
  return (
    <main className="wrap">
      <div className="hero">
        <span className="eyebrow">WRITE IT. TAP IT. RELEASE IT.</span>
        <h1>{name ? `Welcome, ${name.split(" ")[0]}` : "Your 7-Day Challenge"}</h1>
        <p>One short learning and one journal tapping session each day. Finish a day to open the next — anything you've unlocked stays available.</p>
        <div className="progress"><div style={{ width: `${(done.length / TOTAL) * 100}%` }} /></div>
        <small>{done.length} of {TOTAL} days complete</small>
      </div>

      <h2 className="section-title">Your 7 days</h2>
      <ol className="timeline">
        {days.map((d) => {
          const u = unlocked(d.day), c = done.includes(d.day);
          return (
            <li key={d.day} className={(c ? "complete " : "") + (u ? "" : "locked")}>
              <span className="dot">{c ? "✓" : d.day}</span>
              <button className="day-card" disabled={!u} onClick={() => open({ type: "day", day: d.day })}>
                <span className="eyebrow">DAY {d.day}</span>
                <strong>{d.title}</strong>
                <small>{d.subtitle}</small>
                <span className="status">{c ? "Completed — open again" : u ? "Open day →" : "Locked — finish the day before"}</span>
              </button>
            </li>
          );
        })}
      </ol>

      <h2 className="section-title">Your calming toolkit</h2>
      <p className="hint center">Use these anytime — on their own, or alongside each day.</p>
      <div className="toolkit">
        {TOOLKIT.map((t) => (
          <button key={t.id} className="tool-card" onClick={() => open({ type: "tool", id: t.id })}>
            <span className="tool-icon">{t.icon}</span>
            <span><strong>{t.title}</strong><small>{t.sub}</small></span>
          </button>
        ))}
      </div>
    </main>
  );
}

function DayEditor({ d, onSave, onClose }) {
  const [f, setF] = useState({ title: d.title, subtitle: d.subtitle, prompt: d.prompt, learning: d.learning, video_url: d.video_url || "" });
  return (
    <div className="modal"><div>
      <h2>Edit Day {d.day}</h2>
      <label>Title<input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></label>
      <label>Subtitle<input value={f.subtitle} onChange={(e) => setF({ ...f, subtitle: e.target.value })} /></label>
      <label>Journal prompt<textarea className="short" value={f.prompt} onChange={(e) => setF({ ...f, prompt: e.target.value })} /></label>
      <label>Follow-along video</label>
      <MediaInput sb={sb} value={f.video_url} onChange={(v) => setF({ ...f, video_url: v })} accept="video/*" folder={`day-${d.day}`} />
      <label>Learning <small>(## makes a heading, **bold**, - for a bullet)</small><textarea value={f.learning} onChange={(e) => setF({ ...f, learning: e.target.value })} /></label>
      <div className="row"><button className="primary" onClick={() => onSave(f)}>Publish changes</button><button className="ghost" onClick={onClose}>Cancel</button></div>
    </div></div>
  );
}

function DayPage({ d, done, admin, user, onFinish, onEdit, back }) {
  const [tab, setTab] = useState("learn");
  const [history, setHistory] = useState([]);
  async function loadHistory() {
    if (!sb) return;
    const { data } = await sb.from("challenge_journal").select("*").eq("day_number", d.day).order("created_at", { ascending: false });
    setHistory(data || []);
  }
  useEffect(() => { loadHistory(); window.scrollTo(0, 0); }, [d.day]);
  const c = done.includes(d.day);
  return (
    <main className="wrap">
      <button className="back" onClick={back}>← Challenge home</button>
      <div className="title">
        <span className="eyebrow">DAY {d.day} OF {TOTAL}</span>
        <h1>{d.title}</h1>
        <p>{d.subtitle}</p>
        {admin && <button className="admin-add" onClick={onEdit}>✎ Edit Day {d.day}</button>}
      </div>

      <div className="tabs">
        <button className={tab === "learn" ? "on" : ""} onClick={() => setTab("learn")}>1 · Learn</button>
        <button className={tab === "tap" ? "on" : ""} onClick={() => setTab("tap")}>2 · Journal &amp; Tap</button>
      </div>

      {tab === "learn" && (
        <>
          <article className="learning" dangerouslySetInnerHTML={{ __html: md(d.learning) }} />
          <button className="primary wide" onClick={() => { setTab("tap"); window.scrollTo({ top: 0, behavior: "smooth" }); }}>Continue to today's journal tapping →</button>
        </>
      )}

      {tab === "tap" && (
        <>
          <section className="follow">
            <span className="eyebrow">FOLLOW ALONG WITH MICHELLE</span>
            <h2>Today's guided session</h2>
            {d.video_url ? <Media url={d.video_url} title={`Day ${d.day} follow-along`} />
              : <div className="placeholder">Michelle's follow-along video for today is coming soon. You can still do the session below on your own.</div>}
          </section>
          <Session day={d.day} prompt={d.prompt} sb={sb} user={user} onSaved={loadHistory} />
          {history.length > 0 && (
            <details className="history">
              <summary>Your saved entries for Day {d.day} ({history.length})</summary>
              {history.map((h) => (
                <div key={h.id} className="hist-item">
                  <small>{new Date(h.created_at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })} · {h.suds.map((s) => s.value).join(" → ")}</small>
                  <ol>{h.lines.map((l, i) => <li key={i}>{l}</li>)}</ol>
                </div>
              ))}
            </details>
          )}
        </>
      )}

      <button className={"finish" + (c ? " is-done" : "")} onClick={onFinish}>
        {c ? `✓ Day ${d.day} completed` : `I've finished Day ${d.day}`}
      </button>
    </main>
  );
}

function ToolPage({ id, admin, back }) {
  const t = TOOLKIT.find((x) => x.id === id);
  return (
    <main className="wrap">
      <button className="back" onClick={back}>← Challenge home</button>
      <div className="title"><span className="eyebrow">CALMING TOOLKIT</span><h1>{t.title}</h1><p>{t.sub}</p></div>
      <section className="panel">
        {id === "breathe" && <Breathe />}
        {id === "regulation" && <Library sb={sb} section="regulation" admin={admin} intro="Gentle movement and body-based exercises to help the nervous system move out of fight, flight or freeze and back towards calm." />}
        {id === "meditation" && <Library sb={sb} section="meditation" admin={admin} intro="Find a quiet moment, press play and tap along." />}
      </section>
    </main>
  );
}

function App() {
  const [s, setS] = useState(null);
  const [ready, setReady] = useState(!sb);
  const [recovery, setRecovery] = useState(false);
  const [view, setView] = useState({ type: "home" });
  const [done, setDone] = useState([]);
  const [days, setDays] = useState(DEFAULT_DAYS);
  const [admin, setAdmin] = useState(false);
  const [editing, setEditing] = useState(null);

  useEffect(() => {
    if (!sb) return;
    sb.auth.getSession().then((x) => { setS(x.data.session); setReady(true); });
    const { data } = sb.auth.onAuthStateChange((ev, x) => { setS(x); if (ev === "PASSWORD_RECOVERY") setRecovery(true); });
    return () => data.subscription.unsubscribe();
  }, []);

  async function loadContent() {
    const c = await sb.from("challenge_content").select("*");
    const rows = c.data || [];
    setDays(DEFAULT_DAYS.map((d) => { const r = rows.find((x) => x.day_number === d.day); return r ? { ...d, title: r.title || d.title, subtitle: r.subtitle || d.subtitle, prompt: r.prompt || d.prompt, learning: r.learning || d.learning, video_url: r.video_url || "" } : d; }));
  }

  useEffect(() => {
    if (!s || !sb) return;
    (async () => {
      const p = await sb.from("challenge_progress").select("day_number").eq("user_id", s.user.id).eq("completed", true);
      setDone((p.data || []).map((x) => x.day_number));
      await loadContent();
      const a = await sb.from("challenge_admins").select("user_id").eq("user_id", s.user.id).maybeSingle();
      setAdmin(!!a.data);
    })();
  }, [s]);

  const open = (v) => { setView(v); window.scrollTo(0, 0); };
  const home = () => open({ type: "home" });

  async function finish(n) {
    if (!done.includes(n)) {
      await sb.from("challenge_progress").upsert({ user_id: s.user.id, day_number: n, completed: true, completed_at: new Date().toISOString() }, { onConflict: "user_id,day_number" });
      setDone([...new Set([...done, n])]);
    }
    home();
  }

  async function saveDay(n, f) {
    const { error } = await sb.from("challenge_content").upsert({ day_number: n, ...f, published: true, updated_at: new Date().toISOString() }, { onConflict: "day_number" });
    if (error) return alert(error.message);
    await loadContent(); setEditing(null);
  }

  if (!ready) return null;
  if (recovery && s) return <SetPassword />;
  if (!s) return <Auth />;
  const d = view.type === "day" && days.find((x) => x.day === view.day);

  return (
    <>
      <Header onHome={home} />
      {view.type === "home" && <Home days={days} done={done} open={open} name={s.user.user_metadata?.name} />}
      {d && <DayPage d={d} done={done} admin={admin} user={s.user} back={home} onFinish={() => finish(d.day)} onEdit={() => setEditing(d)} />}
      {view.type === "tool" && <ToolPage id={view.id} admin={admin} back={home} />}
      {editing && <DayEditor d={editing} onSave={(f) => saveDay(editing.day, f)} onClose={() => setEditing(null)} />}
      <footer>The Journal Tapping Method™ · Self-help for you and your child at home. This challenge is not a substitute for professional support.</footer>
    </>
  );
}

createRoot(document.getElementById("root")).render(<App />);
