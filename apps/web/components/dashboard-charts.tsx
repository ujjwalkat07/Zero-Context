"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  XAxis,
  YAxis,
} from "recharts";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import type { DailyMemoryCount } from "@/lib/api";

const memoryChartConfig = {
  count: {
    label: "Memories",
    color: "#7dd3fc",
  },
} satisfies ChartConfig;

const keyChartConfig = {
  count: {
    label: "Keys",
    color: "#ffffff",
  },
} satisfies ChartConfig;

interface DashboardChartsProps {
  memoriesByDay: DailyMemoryCount[];
  activeKeys: number;
  revokedKeys: number;
}

export function DashboardCharts({
  memoriesByDay,
  activeKeys,
  revokedKeys,
}: DashboardChartsProps) {
  const formattedDays = memoriesByDay.map((d) => ({
    ...d,
    label: d.date.slice(5), // MM-DD
  }));

  const keyStatusData = [
    { status: "Active", count: activeKeys },
    { status: "Revoked", count: revokedKeys },
  ];

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <Card className="border-neutral-800 bg-neutral-950 lg:col-span-2">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-white">
            Memory Ingestion (Last 7 Days)
          </CardTitle>
          <CardDescription className="text-xs text-neutral-400">
            Daily facts stored in PostgreSQL PGvector
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ChartContainer config={memoryChartConfig} className="h-[220px] w-full">
            <AreaChart
              data={formattedDays}
              margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
            >
              <defs>
                <linearGradient id="memoryFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#7dd3fc" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#7dd3fc" stopOpacity={0.0} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis
                dataKey="label"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
              />
              <YAxis
                allowDecimals={false}
                tickLine={false}
                axisLine={false}
                tickMargin={8}
              />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Area
                type="monotone"
                dataKey="count"
                stroke="#7dd3fc"
                strokeWidth={2}
                fill="url(#memoryFill)"
              />
            </AreaChart>
          </ChartContainer>
        </CardContent>
      </Card>

      <Card className="border-neutral-800 bg-neutral-950">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-white">
            API Key Status
          </CardTitle>
          <CardDescription className="text-xs text-neutral-400">
            Active vs revoked SDK credentials
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ChartContainer config={keyChartConfig} className="h-[220px] w-full">
            <BarChart
              data={keyStatusData}
              margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
            >
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis
                dataKey="status"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
              />
              <YAxis
                allowDecimals={false}
                tickLine={false}
                axisLine={false}
                tickMargin={8}
              />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Bar dataKey="count" fill="#ffffff" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ChartContainer>
        </CardContent>
      </Card>
    </div>
  );
}
