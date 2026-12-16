import { BarChart, LineChart, RadarChart } from "echarts/charts";
import {
  GridComponent,
  LegendComponent,
  RadarComponent,
  TooltipComponent,
} from "echarts/components";
import * as echarts from "echarts/core";
import type { ECharts, EChartsCoreOption } from "echarts/core";
import { CanvasRenderer } from "echarts/renderers";
import { createEffect, onCleanup, onMount } from "solid-js";

echarts.use([
  BarChart,
  LineChart,
  RadarChart,
  GridComponent,
  TooltipComponent,
  LegendComponent,
  RadarComponent,
  CanvasRenderer,
]);

export interface EChartProps {
  option: EChartsCoreOption;
  height?: string;
  class?: string;
}

export function EChart(props: EChartProps) {
  let container: HTMLDivElement | undefined;
  let instance: ECharts | undefined;

  onMount(() => {
    if (!container) return;
    try {
      instance = echarts.init(container);
      instance.setOption(props.option, true);

      if (typeof ResizeObserver !== "undefined") {
        const observer = new ResizeObserver(() => {
          instance?.resize();
        });
        observer.observe(container);
        onCleanup(() => observer.disconnect());
      }
    } catch {
      // Canvas may not be fully supported in headless jsdom environments
    }

    onCleanup(() => {
      instance?.dispose();
      instance = undefined;
    });
  });

  createEffect(() => {
    const nextOption = props.option;
    if (instance) {
      instance.setOption(nextOption, true);
    }
  });

  return (
    <div
      ref={container}
      style={{ height: props.height ?? "280px" }}
      class={`w-full ${props.class ?? ""}`}
    />
  );
}
