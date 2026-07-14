export function statusForPercent(percent) {
  if (percent == null) return "var(--text-muted)";
  if (percent < 60) return "var(--status-good)";
  if (percent < 80) return "var(--status-warning)";
  if (percent < 92) return "var(--status-serious)";
  return "var(--status-critical)";
}

export function statusForBattery(percent, plugged) {
  if (percent == null) return "var(--text-muted)";
  if (plugged) return "var(--status-good)";
  if (percent > 40) return "var(--status-good)";
  if (percent > 20) return "var(--status-warning)";
  if (percent > 10) return "var(--status-serious)";
  return "var(--status-critical)";
}

export function statusForTemperature(current, high, critical) {
  if (current == null) return "var(--text-muted)";
  const ceiling = critical ?? high ?? 100;
  return statusForPercent((current / ceiling) * 100);
}
