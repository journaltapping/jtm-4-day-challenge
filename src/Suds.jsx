import React from "react";
import { SUDS_COLOURS, SUDS_LABELS } from "./content";

function Face({ n }) {
  const ink = "#1E2E48";
  // mouth curve goes from smile (0) to frown (10); tears from 5 up
  const curve = 10 - n * 2.2; // + smile, - frown
  const mouthY = 34 - (curve < 0 ? 3 : 0);
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <circle cx="24" cy="24" r="22" fill={SUDS_COLOURS[n]} />
      <circle cx="24" cy="24" r="22" fill="url(#shine)" />
      <circle cx="17" cy="20" r="2.6" fill={ink} />
      <circle cx="31" cy="20" r="2.6" fill={ink} />
      {n >= 4 && <path d={`M12 ${14 + (n > 6 ? 2 : 1)} L20 ${13 - (n > 6 ? 1 : 0)} M36 ${14 + (n > 6 ? 2 : 1)} L28 ${13 - (n > 6 ? 1 : 0)}`} stroke={ink} strokeWidth="2" strokeLinecap="round" />}
      <path d={`M15 ${mouthY} Q24 ${mouthY + curve} 33 ${mouthY}`} stroke={ink} strokeWidth="2.6" fill="none" strokeLinecap="round" />
      {n >= 5 && <path d="M13 25 q-2 4 0 6 q2 -2 0 -6" fill="#8CD3F5" />}
      {n >= 7 && <path d="M35 25 q-2 4 0 6 q2 -2 0 -6" fill="#8CD3F5" />}
    </svg>
  );
}

export function Suds({ value, onChange }) {
  return (
    <div className="suds">
      <svg width="0" height="0" style={{ position: "absolute" }}>
        <defs><radialGradient id="shine" cx="35%" cy="30%" r="70%"><stop offset="0" stopColor="#fff" stopOpacity=".45" /><stop offset=".6" stopColor="#fff" stopOpacity="0" /></radialGradient></defs>
      </svg>
      <div className="suds-title">How intense does it feel right now?</div>
      <div className="suds-row" role="radiogroup" aria-label="SUDS rating 0 to 10">
        {Array.from({ length: 11 }, (_, n) => (
          <button key={n} type="button" role="radio" aria-checked={value === n}
            className={"suds-btn" + (value === n ? " on" : "") + (value !== null && value !== n ? " dim" : "")}
            onClick={() => onChange(n)}>
            <Face n={n} />
            <span>{n}</span>
          </button>
        ))}
      </div>
      <div className="suds-scale"><span>Calm &amp; safe</span><span>Moderate</span><span>Highest distress</span></div>
      {value !== null && (
        <div className="suds-chosen" style={{ borderColor: SUDS_COLOURS[value] }}>
          <strong>{value}</strong> — {SUDS_LABELS[value]}
        </div>
      )}
    </div>
  );
}

export function SudsJourney({ suds }) {
  return (
    <div className="journey">
      {suds.map((s, i) => (
        <div key={i} className="jbar">
          <div className="jcol"><div style={{ height: `${Math.max(s.value, 0.3) * 10}%`, background: i === suds.length - 1 ? "#BDA070" : "#1E2E48" }} /></div>
          <strong>{s.value}</strong>
          <small>{s.label}</small>
        </div>
      ))}
    </div>
  );
}
