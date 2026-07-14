import { useEffect, useState } from "react";

const LIGHT = {
  series1: "#2a78d6",
  series2: "#1baf7a",
  grid: "#e1e0d9",
  axis: "#c3c2b7",
  text: "#898781",
  categorical: ["#2a78d6", "#1baf7a", "#eda100", "#008300", "#4a3aa7", "#e34948", "#e87ba4", "#eb6834"],
};

const DARK = {
  series1: "#3987e5",
  series2: "#199e70",
  grid: "#2c2c2a",
  axis: "#383835",
  text: "#898781",
  categorical: ["#3987e5", "#199e70", "#c98500", "#008300", "#9085e9", "#e66767", "#d55181", "#d95926"],
};

export function useThemeColors() {
  const query = typeof window !== "undefined" ? window.matchMedia("(prefers-color-scheme: dark)") : null;
  const [isDark, setIsDark] = useState(query?.matches ?? false);

  useEffect(() => {
    if (!query) return;
    const listener = (e) => setIsDark(e.matches);
    query.addEventListener("change", listener);
    return () => query.removeEventListener("change", listener);
  }, [query]);

  return isDark ? DARK : LIGHT;
}
