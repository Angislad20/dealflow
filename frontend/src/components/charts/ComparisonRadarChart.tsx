import type { EChartsCoreOption } from "echarts/core";
import { createMemo } from "solid-js";

import type { ScreeningResult } from "../../services/screenings";
import { locale } from "../../stores/preferences";
import { theme } from "../../stores/theme";
import { EChart } from "./EChart";

export interface ComparisonRadarChartProps {
  items: ScreeningResult[];
}

export function ComparisonRadarChart(props: ComparisonRadarChartProps) {
  const option = createMemo<EChartsCoreOption>(() => {
    const isDark = theme() === "dark";
    const isEn = locale() === "en";
    const textColor = isDark ? "#A6A199" : "#77736D";
    const lineColor = isDark ? "rgba(244, 241, 235, 0.14)" : "rgba(36, 36, 36, 0.12)";

    const palette = [isDark ? "#F4F1EB" : "#242424", "#B8A17E", isDark ? "#4FA882" : "#1F6F50"];

    return {
      tooltip: {
        backgroundColor: isDark ? "#242424" : "#FFFFFF",
        borderColor: lineColor,
        textStyle: { color: isDark ? "#F4F1EB" : "#242424", fontSize: 12 },
      },
      legend: {
        bottom: 0,
        textStyle: { color: textColor, fontSize: 12 },
      },
      radar: {
        radius: "62%",
        center: ["50%", "46%"],
        indicator: [
          { name: isEn ? "Financial" : "Financier", max: 100 },
          { name: isEn ? "Operational" : "Opérationnel", max: 100 },
          { name: isEn ? "Strategic" : "Stratégique", max: 100 },
          { name: isEn ? "Risk Profile" : "Profil de risque", max: 100 },
        ],
        axisName: { color: textColor, fontSize: 11 },
        splitLine: { lineStyle: { color: lineColor } },
        axisLine: { lineStyle: { color: lineColor } },
        splitArea: { show: false },
      },
      series: [
        {
          type: "radar",
          data: props.items.map((item, idx) => ({
            name: item.company_name_snapshot,
            value: [
              item.financial_score !== null ? Number(item.financial_score) : 0,
              item.operational_score !== null ? Number(item.operational_score) : 0,
              item.strategic_score !== null ? Number(item.strategic_score) : 0,
              item.risk_score !== null ? Number(item.risk_score) : 0,
            ],
            itemStyle: { color: palette[idx % palette.length] },
            lineStyle: { width: 2 },
            areaStyle: { opacity: 0.12 },
          })),
        },
      ],
    };
  });

  return <EChart option={option()} height="310px" />;
}
