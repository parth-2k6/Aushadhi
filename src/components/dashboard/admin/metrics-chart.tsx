"use client"

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts"

import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
} from "@/components/ui/chart"

const chartConfig = {
  users: {
    label: "New Users",
    color: "hsl(var(--chart-1))",
  },
  consultations: {
    label: "Consultations",
    color: "hsl(var(--chart-2))",
  },
}

interface MetricsChartProps {
    data: {
        month: string;
        users: number;
        consultations: number;
    }[];
}

export function MetricsChart({ data }: MetricsChartProps) {
  return (
    <ChartContainer config={chartConfig} className="min-h-[200px] w-full">
      <BarChart accessibilityLayer data={data}>
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey="month"
          tickLine={false}
          tickMargin={10}
          axisLine={false}
        />
        <YAxis />
        <ChartTooltip content={<ChartTooltipContent />} />
        <ChartLegend content={<ChartLegendContent />} />
        <Bar dataKey="users" fill="var(--color-users)" radius={4} />
        <Bar dataKey="consultations" fill="var(--color-consultations)" radius={4} />
      </BarChart>
    </ChartContainer>
  )
}
