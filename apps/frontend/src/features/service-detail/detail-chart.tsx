"use client";

import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { RangeOption } from "@/features/incidents/types";
import type { ChartBucket } from "./types";

interface DetailChartProps {
  data: ChartBucket[];
  range: RangeOption;
}

interface Row {
  t: number;
  latency: number | null;
  fail: number | null;
}

const hourFormat = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});
const dayFormat = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta",
  day: "numeric",
  month: "short",
});
const fullFormat = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta",
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

interface TipProps {
  active?: boolean;
  payload?: ReadonlyArray<{ payload?: Row }>;
}

function ChartTip({ active, payload }: TipProps) {
  const row = payload?.[0]?.payload;
  if (!active || !row) return null;
  return (
    <div className="rs-dt-tip">
      <p>{fullFormat.format(new Date(row.t))} WIB</p>
      {row.latency !== null ? <p>Waktu respons: {row.latency} ms</p> : null}
      {row.fail !== null ? <p className="rs-dt-tip-bad">Ada pengecekan gagal</p> : null}
    </div>
  );
}

// Grafik waktu respons. Titik merah di dasar grafik menandai pengecekan gagal,
// karena layanan yang tidak merespons tidak punya angka latensi.
export function DetailChart({ data, range }: DetailChartProps) {
  const rows: Row[] = data.map((b) => ({ t: b.t, latency: b.latency, fail: b.failed ? 0 : null }));
  const tickFormat = (value: number) =>
    range === "24h" ? hourFormat.format(new Date(value)) : dayFormat.format(new Date(value));

  return (
    <div className="rs-dt-chart" role="img" aria-label="Grafik waktu respons layanan">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={rows} margin={{ top: 8, right: 12, bottom: 4, left: 0 }}>
          <CartesianGrid stroke="var(--rs-line)" vertical={false} />
          <XAxis
            dataKey="t"
            type="number"
            scale="time"
            domain={["dataMin", "dataMax"]}
            tickFormatter={tickFormat}
            tick={{ fill: "var(--rs-text-3)", fontSize: 12 }}
            stroke="var(--rs-line)"
            minTickGap={40}
          />
          <YAxis
            width={48}
            domain={[0, "auto"]}
            tickFormatter={(v: number) => `${v}`}
            tick={{ fill: "var(--rs-text-3)", fontSize: 12 }}
            stroke="var(--rs-line)"
            unit=" ms"
          />
          <Tooltip content={<ChartTip />} />
          <Line
            type="monotone"
            dataKey="latency"
            stroke="var(--rs-accent)"
            strokeWidth={2}
            dot={false}
            connectNulls={false}
            isAnimationActive={false}
          />
          <Line
            dataKey="fail"
            stroke="none"
            dot={{ r: 3.5, fill: "var(--rs-bad)", stroke: "var(--rs-bad)" }}
            activeDot={false}
            isAnimationActive={false}
            legendType="none"
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}