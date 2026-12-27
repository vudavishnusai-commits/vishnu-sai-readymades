"use client";

import React, { useState } from "react";

export interface TimelinePoint {
  label: string;
  visits: number;
  enquiries: number;
}

/**
 * Lightweight, zero-dependency interactive SVG Area/Line chart styled in
 * luxury black & metallic gold with hover tooltip readout.
 */
export function GoldTimelineChart({ data }: { data: TimelinePoint[] }) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  if (!data || data.length === 0) {
    return (
      <div className="flex h-52 items-center justify-center rounded-2xl border border-dashed border-[#d4af37]/25 bg-black/25 text-xs text-[#9e9788]">
        No visitor or enquiry events recorded in this date range yet.
      </div>
    );
  }

  const width = 640;
  const height = 210;
  const padL = 34;
  const padR = 16;
  const padT = 18;
  const padB = 34;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;
  const maxVal = Math.max(1, ...data.map((d) => Math.max(d.visits, d.enquiries)));
  const xFor = (i: number) =>
    data.length === 1 ? padL + innerW / 2 : padL + (i / (data.length - 1)) * innerW;
  const yFor = (v: number) => padT + innerH - (v / maxVal) * innerH;

  const visitLine = data.map((d, i) => `${i === 0 ? "M" : "L"} ${xFor(i)} ${yFor(d.visits)}`).join(" ");
  const visitArea = `${visitLine} L ${xFor(data.length - 1)} ${padT + innerH} L ${xFor(0)} ${padT + innerH} Z`;
  const enqLine = data.map((d, i) => `${i === 0 ? "M" : "L"} ${xFor(i)} ${yFor(d.enquiries)}`).join(" ");

  const active = hoverIdx !== null ? data[hoverIdx] : null;
  const tickStep = Math.max(1, Math.ceil(data.length / 6));

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5 text-[#f1d78a]">
            <span className="h-2 w-2 rounded-full bg-[#d4af37]" /> Visits / Events
          </span>
          <span className="inline-flex items-center gap-1.5 text-emerald-300">
            <span className="h-2 w-2 rounded-full bg-emerald-400" /> Enquiries
          </span>
        </div>
        {active && (
          <div className="rounded-full border border-[#d4af37]/35 bg-[#121216] px-3 py-1 text-[11px] text-[#f8f5ee]">
            <strong className="text-[#f1d78a]">{active.label}</strong> • {active.visits} visits •{" "}
            <span className="text-emerald-300">{active.enquiries} enquiries</span>
          </div>
        )}
      </div>

      <div className="w-full overflow-x-auto">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full min-w-[320px] h-auto">
          <defs>
            <linearGradient id="vsrGoldArea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#d4af37" stopOpacity="0.42" />
              <stop offset="100%" stopColor="#d4af37" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {[0, 0.25, 0.5, 0.75, 1].map((t) => {
            const y = padT + innerH * (1 - t);
            const label = Math.round(maxVal * t);
            return (
              <g key={t}>
                <line
                  x1={padL}
                  y1={y}
                  x2={width - padR}
                  y2={y}
                  stroke="rgba(255,255,255,0.08)"
                  strokeDasharray="3 4"
                />
                <text x={padL - 8} y={y + 4} textAnchor="end" fontSize="10" fill="#8f897d">
                  {label}
                </text>
              </g>
            );
          })}

          <path d={visitArea} fill="url(#vsrGoldArea)" />
          <path d={visitLine} fill="none" stroke="#d4af37" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d={enqLine} fill="none" stroke="#34d399" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />

          {data.map((d, i) => (
            <g
              key={d.label}
              onMouseEnter={() => setHoverIdx(i)}
              onMouseLeave={() => setHoverIdx(null)}
              className="cursor-pointer"
            >
              <rect
                x={xFor(i) - Math.max(12, innerW / Math.max(data.length * 2, 1))}
                y={padT}
                width={Math.max(24, innerW / Math.max(data.length, 1))}
                height={innerH}
                fill="transparent"
              />
              <circle
                cx={xFor(i)}
                cy={yFor(d.visits)}
                r={hoverIdx === i ? 5 : 3}
                fill="#f1d78a"
                stroke="#09090b"
                strokeWidth="1.5"
              />
              <circle
                cx={xFor(i)}
                cy={yFor(d.enquiries)}
                r={hoverIdx === i ? 4.5 : 2.5}
                fill="#34d399"
                stroke="#09090b"
                strokeWidth="1.5"
              />
              {(i % tickStep === 0 || i === data.length - 1) && (
                <text
                  x={xFor(i)}
                  y={height - 10}
                  textAnchor="middle"
                  fontSize="9.5"
                  fill="#9b9486"
                >
                  {d.label.length > 7 ? d.label.slice(5) : d.label}
                </text>
              )}
            </g>
          ))}
        </svg>
      </div>
    </div>
  );
}

/**
 * Clean horizontal bar chart for category / device / product comparisons.
 */
export function GoldBarList({
  items,
  unit = "",
}: {
  items: Array<{ label: string; value: number; sublabel?: string }>;
  unit?: string;
}) {
  if (!items || items.length === 0) {
    return <p className="text-xs text-[#9b9486]">No data recorded yet.</p>;
  }
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <div className="space-y-3">
      {items.map((item) => (
        <div key={item.label} className="space-y-1">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-[#eee6d6] truncate">{item.label}</span>
            <span className="shrink-0 font-semibold text-[#f1d78a]">
              {item.value}
              {unit ? ` ${unit}` : ""}
              {item.sublabel ? <span className="ml-1 font-normal text-[#9b9486]">({item.sublabel})</span> : null}
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#9c7a1f] via-[#d4af37] to-[#f1d78a] transition-all duration-500"
              style={{ width: `${Math.max(item.value > 0 ? 4 : 0, (item.value / max) * 100)}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
