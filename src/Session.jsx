import React, { useEffect, useMemo, useRef, useState } from "react";
import { POINTS } from "./content";
import { Suds, SudsJourney } from "./Suds";

// The interactive Journal Tapping session:
// write → rate → 2 tapping rounds → re-rate → highlight → tap highlights → re-rate … until 0 or 1
export default function Session({ day, prompt, sb, user, onSaved }) {
  const [step, setStep] = useState("write");
  const [lines, setLines] = useState([""]);
  const [suds, setSuds] = useState([]); // [{label, value}]
  const [pending, setPending] = useState(null);
  const [hl, setHl] = useState({}); // "line:word" -> true
  const [cycle, setCycle] = useState(1);
  const [saved, setSaved] = useState(false);
  const topRef = useRef(null);

  const cleanLines = lines.map((l) => l.trim()).filter(Boolean);

  function go(s) {
    setStep(s);
    setPending(null);
    setTimeout(() => topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 30);
  }

  function rate(label, next) {
    const value = pending;
    const all = [...suds, { label, value }];
    setSuds(all);
    if (label !== "Before" && value <= 1) return finish(all);
    go(next);
  }

  async function finish(all) {
    setStep("done");
    setTimeout(() => topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 30);
    if (!sb || !user) return;
    const triggers = phrases(cleanLines, hl);
    const { error } = await sb.from("challenge_journal").insert({
      user_id: user.id, day_number: day, lines: cleanLines, triggers, suds: all,
    });
    if (!error) { setSaved(true); onSaved?.(); }
  }

  function restart() {
    setLines([""]); setSuds([]); setHl({}); setCycle(1); setSaved(false); go("write");
  }

  const triggerPhrases = useMemo(() => phrases(cleanLines, hl), [cleanLines.join("\n"), hl]);
  const stepNo = { write: 1, rate1: 2, tap: 3, rate2: 4, highlight: 5, taphl: 6, rate3: 7, done: 7 }[step];

  return (
    <section className="session" ref={topRef}>
      <div className="session-head">
        <span className="eyebrow">YOUR JOURNAL TAPPING SESSION</span>
        <div className="steps" aria-label="Progress">
          {["Write", "Rate", "Tap", "Re-rate", "Highlight", "Tap", "Release"].map((s, i) => (
            <span key={i} className={i + 1 < stepNo ? "done" : i + 1 === stepNo ? "on" : ""}>{s}</span>
          ))}
        </div>
      </div>

      {step === "write" && (
        <div className="panel">
          <div className="prompt-card">
            <span className="eyebrow">TODAY'S JOURNAL PROMPT</span>
            <p>{prompt}</p>
          </div>
          <h3>1. Write it</h3>
          <p className="hint">Write <strong>one sentence per line</strong>, going down the page. Press <em>Enter</em> to start a new line. Each line becomes one line of your tapping script.</p>
          <ListEditor lines={lines} setLines={setLines} />
          <button className="primary" disabled={cleanLines.length < 1} onClick={() => go("rate1")}>
            I've written it — rate how it feels →
          </button>
        </div>
      )}

      {step === "rate1" && (
        <div className="panel">
          <h3>2. Rate it</h3>
          <p className="hint">Read your entry back. How intense does it feel right now?</p>
          <Entry lines={cleanLines} />
          <Suds value={pending} onChange={setPending} />
          <button className="primary" disabled={pending === null} onClick={() => rate("Before", "tap")}>Start tapping →</button>
        </div>
      )}

      {step === "tap" && (
        <div className="panel">
          <h3>3. Tap it — two rounds</h3>
          <p className="hint">Tap gently on each point while you read the line out loud (or in your head). Then move to the next point.</p>
          <TapRounds lines={cleanLines} rounds={2} onDone={() => go("rate2")} />
        </div>
      )}

      {(step === "rate2" || step === "rate3") && (
        <div className="panel">
          <h3>{step === "rate2" ? "4. Re-rate it" : "Re-rate it"}</h3>
          <p className="hint">Take a breath. Read your entry again. How intense does it feel now?</p>
          <Entry lines={cleanLines} hl={hl} />
          <Suds value={pending} onChange={setPending} />
          {suds.length > 0 && <p className="prev">Last time: <strong>{suds[suds.length - 1].value}</strong></p>}
          <button className="primary" disabled={pending === null}
            onClick={() => { const lbl = step === "rate2" ? "After 2 rounds" : `After trigger round ${cycle}`; if (step === "rate3") setCycle(cycle + 1); rate(lbl, "highlight"); }}>
            {pending !== null && pending <= 1 ? "Release it ✓" : "Next →"}
          </button>
        </div>
      )}

      {step === "highlight" && (
        <div className="panel">
          <h3>5. Highlight what still feels charged</h3>
          <p className="hint">Read slowly. <strong>Tap any word</strong> that still gives you a jolt to highlight it, or use <em>whole line</em> to highlight a full sentence. Tap again to remove it.</p>
          <Highlighter lines={cleanLines} hl={hl} setHl={setHl} />
          <button className="primary" disabled={triggerPhrases.length < 1} onClick={() => go("taphl")}>
            Tap on my highlighted words →
          </button>
        </div>
      )}

      {step === "taphl" && (
        <div className="panel">
          <h3>6. Tap on your trigger words</h3>
          <p className="hint">This round uses only the words you highlighted.</p>
          <TapRounds lines={triggerPhrases} rounds={1} onDone={() => go("rate3")} />
        </div>
      )}

      {step === "done" && (
        <div className="panel done-panel">
          <div className="release">✓</div>
          <h3>Released</h3>
          <p>You brought it down from <strong>{suds[0]?.value}</strong> to <strong>{suds[suds.length - 1]?.value}</strong>. Notice how your body feels now.</p>
          <SudsJourney suds={suds} />
          {triggerPhrases.length > 0 && (
            <div className="trig-summary"><span className="eyebrow">WORDS YOU TAPPED ON</span>
              <p>{triggerPhrases.map((t, i) => <mark key={i}>{t}</mark>)}</p></div>
          )}
          <p className="hint">{saved ? "Saved to your journal." : sb ? "Saving…" : ""}</p>
          <button className="ghost" onClick={restart}>Start another session</button>
        </div>
      )}
    </section>
  );
}

function ListEditor({ lines, setLines }) {
  const refs = useRef([]);
  const focusNext = useRef(null);
  useEffect(() => {
    if (focusNext.current !== null) { refs.current[focusNext.current]?.focus(); focusNext.current = null; }
  });
  function update(i, v) { const n = [...lines]; n[i] = v; setLines(n); }
  function key(e, i) {
    if (e.key === "Enter") {
      e.preventDefault();
      const n = [...lines]; n.splice(i + 1, 0, ""); setLines(n); focusNext.current = i + 1;
    } else if (e.key === "Backspace" && lines[i] === "" && lines.length > 1) {
      e.preventDefault();
      const n = [...lines]; n.splice(i, 1); setLines(n); focusNext.current = Math.max(0, i - 1);
    }
  }
  return (
    <ol className="list-editor">
      {lines.map((l, i) => (
        <li key={i}>
          <input ref={(el) => (refs.current[i] = el)} value={l} placeholder={i === 0 ? "Start writing here…" : "Next sentence…"}
            onChange={(e) => update(i, e.target.value)} onKeyDown={(e) => key(e, i)} enterKeyHint="next" />
        </li>
      ))}
      <li className="add"><button type="button" onClick={() => { setLines([...lines, ""]); focusNext.current = lines.length; }}>+ Add a line</button></li>
    </ol>
  );
}

function Entry({ lines, hl = {} }) {
  return (
    <ol className="entry">
      {lines.map((l, i) => (
        <li key={i}>{words(l).map((w, j) => <span key={j} className={hl[`${i}:${j}`] ? "hl" : ""}>{w}{" "}</span>)}</li>
      ))}
    </ol>
  );
}

function Highlighter({ lines, hl, setHl }) {
  function toggle(k) { const n = { ...hl }; n[k] ? delete n[k] : (n[k] = true); setHl(n); }
  function toggleLine(i) {
    const ws = words(lines[i]); const all = ws.every((_, j) => hl[`${i}:${j}`]); const n = { ...hl };
    ws.forEach((_, j) => (all ? delete n[`${i}:${j}`] : (n[`${i}:${j}`] = true))); setHl(n);
  }
  return (
    <ol className="entry interactive">
      {lines.map((l, i) => (
        <li key={i}>
          <span className="line-words">{words(l).map((w, j) => (
            <button key={j} type="button" className={hl[`${i}:${j}`] ? "w hl" : "w"} onClick={() => toggle(`${i}:${j}`)}>{w}</button>
          ))}</span>
          <button type="button" className="whole" onClick={() => toggleLine(i)}>whole line</button>
        </li>
      ))}
    </ol>
  );
}

export function TapRounds({ lines, rounds, onDone }) {
  const perRound = Math.max(lines.length, POINTS.length);
  const total = perRound * rounds;
  const [i, setI] = useState(0);
  const round = Math.floor(i / perRound) + 1;
  const inRound = i % perRound;
  const point = POINTS[inRound % POINTS.length];
  const lineIdx = inRound % lines.length;
  const next = () => (i + 1 >= total ? onDone() : setI(i + 1));

  return (
    <div className="tap">
      <div className="tap-meta">
        <span>Round {round} of {rounds}</span>
        <span>{i + 1} / {total}</span>
      </div>
      <div className="tap-bar"><div style={{ width: `${((i + 1) / total) * 100}%` }} /></div>
      <div className="tap-grid">
        <div className="points-img">
          <img src="/tapping-points.webp" alt="The nine tapping points" />
          <span className="ring" style={{ left: `${point.x}%`, top: `${point.y}%` }} />
        </div>
        <div className="tap-now">
          <span className="eyebrow">TAP ON</span>
          <div className="point-name">{point.name}</div>
          <span className="eyebrow">AND SAY</span>
          <blockquote>{lines[lineIdx]}</blockquote>
        </div>
      </div>
      <ol className="script">
        {lines.map((l, k) => <li key={k} className={k === lineIdx ? "now" : ""}>{l}</li>)}
      </ol>
      <div className="tap-nav">
        <button className="ghost" disabled={i === 0} onClick={() => setI(i - 1)}>← Back</button>
        <button className="primary" onClick={next}>{i + 1 >= total ? "Finish round ✓" : "Next point →"}</button>
      </div>
    </div>
  );
}

function words(s) { return s.split(/\s+/).filter(Boolean); }

// Group consecutive highlighted words in each line into phrases
function phrases(lines, hl) {
  const out = [];
  lines.forEach((l, i) => {
    let cur = [];
    words(l).forEach((w, j) => {
      if (hl[`${i}:${j}`]) cur.push(w);
      else if (cur.length) { out.push(cur.join(" ")); cur = []; }
    });
    if (cur.length) out.push(cur.join(" "));
  });
  return out;
}
