import React from "react";
import { SUDS_COLOURS, SUDS_LABELS } from "./content";

function Face({ n }) {
  return <img src={`/suds-${n}.webp`} alt="" draggable="false" />;
}

export function Suds({ value, onChange }) {
  return (
    <div className="suds">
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
