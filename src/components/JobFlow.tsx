/**
 * The confidential construction build, drawn as its six flows on JobTread. A
 * concept diagram: it shows the order of the work and nothing of the client's.
 *
 * SVG text does not wrap, so each step's copy is written as two short lines.
 */
const STEPS = [
  { title: "Intake and pre-qualification", lines: ["Form or email in, checked, scored,", "site walk booked"] },
  { title: "Takeoff", lines: ["Models read the plans, every line", "traced to its page"] },
  { title: "Trade packages, bid leveling", lines: ["Packages out per trade, quotes back", "on the same lines"] },
  { title: "Supplier pricing", lines: ["Live prices, with the time", "beside the rate"] },
  { title: "Estimate to proposal", lines: ["Code applies the money rules,", "a person approves the price"] },
  { title: "Signature to live job", lines: ["Budget, deposit invoice, schedule", "of values, team notified"] },
];
const SIGNED = STEPS.length - 1;
const W = 290;
const H = 118;

function Drawing({ cols, className }: { cols: 1 | 3; className: string }) {
  const across = cols === 3;
  const gapX = 125;
  const gapY = across ? 84 : 58;
  const at = STEPS.map((_, i) => ({ x: 1 + (i % cols) * (W + gapX), y: 1 + Math.floor(i / cols) * (H + gapY) }));
  const width = cols * W + (cols - 1) * gapX + 2;
  const baseY = at[SIGNED].y + H + 34;
  const wire = (i: number) => {
    const a = at[i - 1];
    const b = at[i];
    if (a.y === b.y) return `M${a.x + W} ${a.y + H / 2}H${b.x - 9}`;
    const mid = a.y + H + gapY / 2;
    return `M${a.x + W / 2} ${a.y + H}V${mid}H${b.x + W / 2}V${b.y - 9}`;
  };
  const head = (i: number) => {
    const b = at[i];
    return at[i - 1].y === b.y
      ? `M${b.x - 10} ${b.y + H / 2 - 5}l8 5l-8 5z`
      : `M${b.x + W / 2 - 5} ${b.y - 10}l5 8l5 -8z`;
  };
  const signed = at[SIGNED];
  return (
    <svg className={className} viewBox={`0 0 ${width} ${baseY + 58}`} role="img" aria-label="The flow: intake and pre-qualification, takeoff, trade packages and bid leveling, supplier pricing, estimate to proposal, then a signature in Documenso that turns the estimate into a live job. JobTread is the system of record under all six.">
      {STEPS.slice(1).map((s, k) => {
        const colour = k + 1 === SIGNED ? "var(--color-electric)" : "var(--color-brown)";
        return (
          <g key={s.title}>
            <path d={wire(k + 1)} fill="none" stroke={colour} strokeWidth={k + 1 === SIGNED ? 2.5 : 1.25} />
            <path d={head(k + 1)} fill={colour} />
          </g>
        );
      })}
      {across ? (
        <text x={signed.x - gapX / 2} y={signed.y + H / 2 - 30} textAnchor="middle" fontSize="13" fontWeight="500" fill="var(--color-ink)">
          Signed in
          <tspan x={signed.x - gapX / 2} dy="17">Documenso</tspan>
        </text>
      ) : (
        <text x={signed.x + W / 2 + 14} y={signed.y - gapY / 2 + 2} fontSize="13" fontWeight="500" fill="var(--color-ink)">
          Signed in Documenso
        </text>
      )}
      {STEPS.map((s, i) => (
        <g key={s.title} transform={`translate(${at[i].x} ${at[i].y})`}>
          <rect width={W} height={H} rx="10" fill="var(--color-canvas)" stroke={i === SIGNED ? "var(--color-electric)" : "var(--color-hairline)"} strokeWidth={i === SIGNED ? 2 : 1} />
          <text x="18" y="28" fontSize="12" fill="var(--color-brown)">{i + 1}</text>
          <text x="18" y="54" fontSize="17" fontWeight="500" fill="var(--color-ink)" style={{ fontFamily: "var(--font-display)" }}>{s.title}</text>
          <text x="18" y="79" fontSize="14" fill="var(--color-muted)">
            {s.lines[0]}
            <tspan x="18" dy="19">{s.lines[1]}</tspan>
          </text>
        </g>
      ))}
      <rect x="1" y={baseY} width={width - 2} height="56" rx="10" fill="var(--color-ink)" />
      <text x={width / 2} y={baseY + 33} textAnchor="middle" fontSize="14" fill="var(--color-inkfg)">
        {across ? "JobTread, the system of record: one field, one owner, nothing written in two places" : "JobTread, the system of record"}
      </text>
    </svg>
  );
}

export default function JobFlow() {
  return (
    <div className="job-flow" data-od-id="job-flow">
      <Drawing cols={3} className="job-flow__across" />
      <Drawing cols={1} className="job-flow__down" />
    </div>
  );
}
