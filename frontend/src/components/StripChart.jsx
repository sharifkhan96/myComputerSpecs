import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatTime } from "../timeFormat";
import { useThemeColors } from "../hooks/useThemeColors";

function StripTooltip({ active, payload, label, lines, yFormatter }) {
  if (!active || !payload?.length) return null;
  const format = yFormatter ?? ((v) => v);
  return (
    <div
      style={{
        background: "var(--surface-1)",
        border: "1px solid var(--border)",
        borderRadius: 8,
        padding: "8px 12px",
        fontSize: 12,
      }}
    >
      <div style={{ color: "var(--text-muted)", marginBottom: 4 }}>{formatTime(label)}</div>
      {payload.map((p) => {
        const line = lines.find((l) => l.key === p.dataKey);
        if (!line) return null;
        return (
          <div key={p.dataKey} style={{ color: line.color }}>
            {line.label}: {format(p.value)}
          </div>
        );
      })}
    </div>
  );
}

export default function StripChart({ data, lines, yDomain = [0, 100], yFormatter, height = 180 }) {
  const colors = useThemeColors();

  if (!data?.length) return <div className="loading">Collecting live samples…</div>;

  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ left: 0, right: 8, top: 4, bottom: 0 }}>
        <CartesianGrid stroke={colors.grid} vertical={false} />
        <XAxis
          dataKey="t"
          tickFormatter={formatTime}
          stroke={colors.axis}
          tick={{ fill: colors.text, fontSize: 11 }}
          minTickGap={40}
        />
        <YAxis
          domain={yDomain}
          stroke={colors.axis}
          tick={{ fill: colors.text, fontSize: 11 }}
          width={44}
          tickFormatter={yFormatter}
        />
        <Tooltip content={<StripTooltip lines={lines} yFormatter={yFormatter} />} />
        {lines.map((line) => (
          <Line
            key={line.key}
            type="monotone"
            dataKey={line.key}
            stroke={line.color}
            strokeWidth={line.width ?? 2}
            strokeOpacity={line.opacity ?? 1}
            dot={false}
            isAnimationActive={false}
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}
