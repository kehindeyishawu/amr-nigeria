import { type KeyboardEvent, type ReactNode, useId, useState } from "react";
import type { Scale } from "~/lib/scale";

type Tone = "nigeria" | "europe" | "other";

export interface Mark {
  tone: Tone;
  value: number;
  /** 95% interval, drawn as a line through the dot. */
  low?: number | null;
  high?: number | null;
  /** Outline only: the secondary version of the same thing (e.g. unadjusted). */
  hollow?: boolean;
  /** Small faint dots behind the mark, e.g. every European country. */
  spread?: number[];
}

export interface Row {
  key: string;
  label: ReactNode;
  /** Shown at the end of the row. */
  value: string;
  /** A second figure under the first, for the row's second mark. */
  value2?: string;
  /** The whole row as a sentence: read by screen readers, shown on hover and focus. */
  sentence: string;
  marks: Mark[];
  emphasis?: boolean;
}

interface Props {
  title: ReactNode;
  /** h2 when the chart stands directly under the page title, h3 inside a section. */
  heading?: "h2" | "h3";
  /** One or two sentences: what is counted, for whom, when. */
  note: ReactNode;
  rows: Row[];
  scale: Scale;
  tickLabel: (tick: number) => string;
  axisLabel: string;
  /** Highlighted vertical line, e.g. "no change" at 1. */
  reference?: { value: number; label: string };
  legend?: { tone: Tone; label: string; hollow?: boolean; spread?: boolean }[];
  table: ReactNode;
}

const strokeFor: Record<Tone, string> = {
  nigeria: "var(--nigeria)",
  europe: "var(--europe)",
  other: "var(--other)",
};

const LANE = 18; // height of one mark's lane in pixels
const PAD = 11;

/**
 * Dots with 95% intervals on one shared axis. Every chart on the site is this.
 *
 * Each row draws its own small SVG whose x positions are percentages, so the
 * chart stretches to any screen width without JavaScript measuring anything,
 * while labels stay ordinary HTML text that can wrap and be resized.
 */
export function IntervalChart(props: Props) {
  const { title, note, rows, scale, tickLabel, axisLabel, reference, legend, table } = props;
  const Heading = props.heading ?? "h3";
  const titleId = useId();
  const [active, setActive] = useState<string | null>(null);
  // Only one row is in the Tab order; arrow keys move between rows. Otherwise a
  // keyboard user would have to Tab through every row to get past the chart.
  const [tabStop, setTabStop] = useState(0);
  const stop = Math.min(tabStop, rows.length - 1);

  function onKeyDown(event: KeyboardEvent<HTMLLIElement>, index: number) {
    if (event.key === "Escape") return setActive(null);
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    const next = step === undefined ? undefined : rows[index + step];
    if (!next) return;
    event.preventDefault();
    const list = event.currentTarget.parentElement;
    (list?.children[index + (step ?? 0)] as HTMLElement | undefined)?.focus();
  }

  return (
    <figure className="rounded-xl border border-line bg-surface p-4 sm:p-6" aria-labelledby={titleId}>
      <figcaption>
        <Heading id={titleId} className="text-xl font-semibold">
          {title}
        </Heading>
        <p className="mt-1 max-w-[70ch] text-sm leading-relaxed text-muted">{note}</p>
      </figcaption>

      {legend && (
        <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm">
          {legend.map((item) => (
            <li key={item.label} className="flex items-center gap-2">
              <svg width="22" height="12" aria-hidden="true">
                {item.spread ? (
                  [4, 11, 18].map((x) => (
                    <circle key={x} cx={x} cy="6" r="3" fill={strokeFor[item.tone]} opacity="0.4" />
                  ))
                ) : (
                  <Dot x="11" y={6} tone={item.tone} hollow={item.hollow} />
                )}
              </svg>
              {item.label}
            </li>
          ))}
        </ul>
      )}

      <ul className="mt-4" aria-labelledby={titleId}>
        {rows.map((row, index) => (
          <li
            key={row.key}
            // Focusable so that keyboard users get the same detail as on hover.
            tabIndex={index === stop ? 0 : -1}
            onFocus={() => {
              setActive(row.key);
              setTabStop(index);
            }}
            onBlur={() => setActive(null)}
            onPointerEnter={() => setActive(row.key)}
            onPointerLeave={() => setActive(null)}
            onKeyDown={(event) => onKeyDown(event, index)}
            className={`relative rounded ${active === row.key ? "bg-tint" : ""}`}
          >
            <span className="sr-only">{row.sentence}</span>
            <div
              aria-hidden="true"
              className="grid grid-cols-[1fr_auto] items-center gap-x-4 px-2 pt-1.5 sm:grid-cols-[12rem_1fr_4.5rem] sm:pt-0"
            >
              <span className={`text-sm leading-tight ${row.emphasis ? "font-bold" : ""}`}>
                {row.label}
              </span>
              <span className="text-right text-sm font-semibold tabular-nums sm:order-last">
                {row.value}
                {row.value2 && (
                  <span className="ml-2 font-normal text-muted sm:ml-0 sm:block">{row.value2}</span>
                )}
              </span>
              <div className="col-span-2 px-2 sm:col-span-1">
                <Plot row={row} scale={scale} reference={reference?.value} />
              </div>
            </div>
            {active === row.key && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-2 top-full z-10 rounded-lg border border-line bg-surface px-3 py-2 text-sm leading-snug shadow-lg sm:left-48"
              >
                {row.sentence}
              </div>
            )}
          </li>
        ))}
      </ul>

      <div
        aria-hidden="true"
        className="grid gap-x-4 px-2 text-xs text-muted sm:grid-cols-[12rem_1fr_4.5rem]"
      >
        <div className="relative mx-2 h-10 sm:col-start-2">
          {scale.ticks.map((tick) => (
            <span
              key={tick}
              className={`absolute top-1 -translate-x-1/2 tabular-nums ${tick === reference?.value ? "font-bold text-ink" : ""}`}
              style={{ left: `${scale.position(tick)}%` }}
            >
              {tickLabel(tick)}
            </span>
          ))}
          <span className="absolute inset-x-0 top-5 text-center">
            {axisLabel}
            {reference && `; ${reference.label}`}
          </span>
        </div>
      </div>

      {/* <details> opens without JavaScript and is keyboard accessible by itself. */}
      <details className="mt-4 text-sm">
        <summary aria-describedby={titleId} className="link w-fit cursor-pointer">
          Show as table
        </summary>
        {/* Wide tables scroll inside this box, never the page. */}
        <div className="mt-3 overflow-x-auto" tabIndex={0} role="region" aria-labelledby={titleId}>
          {table}
        </div>
      </details>
    </figure>
  );
}

function Plot({ row, scale, reference }: { row: Row; scale: Scale; reference?: number }) {
  const height = row.marks.length * LANE + PAD * 2 - 4;
  return (
    <svg width="100%" height={height} className="block overflow-visible">
      {scale.ticks.map((tick) => (
        <line
          key={tick}
          x1={`${scale.position(tick)}%`}
          x2={`${scale.position(tick)}%`}
          y1="0"
          y2={height}
          stroke={tick === reference ? "var(--muted)" : "var(--line)"}
          strokeWidth={tick === reference ? 1.5 : 1}
          strokeDasharray={tick === reference ? "6 4" : undefined}
        />
      ))}
      {row.marks.map((mark, i) => {
        const y = height / 2 + (i - (row.marks.length - 1) / 2) * LANE;
        const hasInterval = typeof mark.low === "number" && typeof mark.high === "number";
        return (
          // Lanes never change order, so the index is a stable key here.
          <g key={i}>
            {mark.spread?.map((value, j) => (
              <circle
                key={j}
                cx={`${scale.position(value)}%`}
                cy={y}
                r="3"
                fill={strokeFor[mark.tone]}
                opacity="0.4"
              />
            ))}
            {hasInterval && (
              <line
                x1={`${scale.position(mark.low as number)}%`}
                x2={`${scale.position(mark.high as number)}%`}
                y1={y}
                y2={y}
                stroke={strokeFor[mark.tone]}
                strokeWidth={mark.hollow ? 1.5 : 2.5}
                strokeLinecap="round"
              />
            )}
            <Dot x={`${scale.position(mark.value)}%`} y={y} tone={mark.tone} hollow={mark.hollow} />
          </g>
        );
      })}
    </svg>
  );
}

function Dot({ x, y, tone, hollow }: { x: string; y: number; tone: Tone; hollow?: boolean }) {
  return (
    <circle
      cx={x}
      cy={y}
      r={hollow ? 4.5 : 5.5}
      fill={hollow ? "var(--surface)" : strokeFor[tone]}
      stroke={hollow ? strokeFor[tone] : "var(--surface)"}
      strokeWidth="2"
    />
  );
}
