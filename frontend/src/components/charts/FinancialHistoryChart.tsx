import type { EChartsCoreOption } from "echarts/core";
import { createMemo } from "solid-js";

import type { FinancialRecord } from "../../services/companies";
import { convertAmount, displayCurrency, locale } from "../../stores/preferences";
import { theme } from "../../stores/theme";
import { EChart } from "./EChart";

export interface FinancialHistoryChartProps {
  records: FinancialRecord[];
}

export function FinancialHistoryChart(props: FinancialHistoryChartProps) {
  const option = createMemo<EChartsCoreOption>(() => {
    const isDark = theme() === "dark";
    const isEn = locale() === "en";
    const targetCurrency = displayCurrency();
    const textColor = isDark ? "#A6A199" : "#77736D";
    const splitLineColor = isDark ? "rgba(244, 241, 235, 0.1)" : "rgba(36, 36, 36, 0.1)";

    const chronological = [...props.records].sort((a, b) => a.fiscal_year - b.fiscal_year);
    const years = chronological.map((r) => String(r.fiscal_year));

    const revenues = chronological.map((r) => {
      if (r.revenue === null) return null;
      const converted = convertAmount(Number(r.revenue), r.currency, targetCurrency);
      return Number((converted / 1_000_000).toFixed(2));
    });

    const ebitdas = chronological.map((r) => {
      if (r.ebitda === null) return null;
      const converted = convertAmount(Number(r.ebitda), r.currency, targetCurrency);
      return Number((converted / 1_000_000).toFixed(2));
    });

    const margins = chronological.map((r) => {
      if (r.revenue === null || r.ebitda === null) return null;
      const rev = Number(r.revenue);
      if (rev <= 0) return null;
      return Number(((Number(r.ebitda) / rev) * 100).toFixed(1));
    });

    const revLabel = isEn
      ? `Revenue (M ${targetCurrency})`
      : `Chiffre d'affaires (M ${targetCurrency})`;
    const ebitdaLabel = isEn ? `EBITDA (M ${targetCurrency})` : `EBITDA (M ${targetCurrency})`;
    const marginLabel = isEn ? "EBITDA Margin (%)" : "Marge EBITDA (%)";

    return {
      tooltip: {
        trigger: "axis",
        backgroundColor: isDark ? "#242424" : "#FFFFFF",
        borderColor: splitLineColor,
        textStyle: { color: isDark ? "#F4F1EB" : "#242424", fontSize: 12 },
      },
      legend: {
        bottom: 0,
        textStyle: { color: textColor, fontSize: 11 },
      },
      grid: { left: 52, right: 48, top: 20, bottom: 40 },
      xAxis: {
        type: "category",
        data: years,
        axisLabel: { color: textColor },
        axisLine: { lineStyle: { color: splitLineColor } },
      },
      yAxis: [
        {
          type: "value",
          name: `M ${targetCurrency}`,
          nameTextStyle: { color: textColor, fontSize: 11 },
          axisLabel: { color: textColor },
          splitLine: { lineStyle: { color: splitLineColor } },
        },
        {
          type: "value",
          name: "%",
          nameTextStyle: { color: textColor, fontSize: 11 },
          axisLabel: { color: textColor, formatter: "{value}%" },
          splitLine: { show: false },
        },
      ],
      series: [
        {
          name: revLabel,
          type: "bar",
          barMaxWidth: 28,
          itemStyle: { color: isDark ? "#77736D" : "#242424", borderRadius: [2, 2, 0, 0] },
          data: revenues,
        },
        {
          name: ebitdaLabel,
          type: "bar",
          barMaxWidth: 28,
          itemStyle: { color: "#B8A17E", borderRadius: [2, 2, 0, 0] },
          data: ebitdas,
        },
        {
          name: marginLabel,
          type: "line",
          yAxisIndex: 1,
          smooth: true,
          symbolSize: 7,
          itemStyle: { color: isDark ? "#4FA882" : "#1F6F50" },
          lineStyle: { width: 2 },
          data: margins,
        },
      ],
    };
  });

  return <EChart option={option()} height="280px" />;
}
