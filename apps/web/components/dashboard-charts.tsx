"use client";

import * as React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Database, KeyRound, Layers, TrendingUp } from "lucide-react";
import type { DailyMemoryCount } from "@/lib/api";

interface DashboardChartsProps {
  memoriesByDay: DailyMemoryCount[];
  totalMemories: number;
  activeKeys: number;
  revokedKeys: number;
}

export function DashboardCharts({
  memoriesByDay,
  totalMemories,
  activeKeys,
  revokedKeys,
}: DashboardChartsProps) {
  // Format real daily counts from backend
  const chartData = React.useMemo(() => {
    if (!memoriesByDay || memoriesByDay.length === 0) {
      return [];
    }
    return memoriesByDay.map((d) => {
      const parts = d.date.split("-");
      const monthNames = [
        "Jan", "Feb", "Mar", "Apr", "May", "Jun",
        "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
      ];
      const monthIdx = parseInt(parts[1] || "1", 10) - 1;
      const day = parseInt(parts[2] || "1", 10);
      const label = `${monthNames[monthIdx] || ""} ${day}`;

      return {
        date: d.date,
        label,
        count: d.count,
      };
    });
  }, [memoriesByDay]);

  // Total vectors ingested in the 7-day window
  const weekIngestionTotal = React.useMemo(() => {
    return (memoriesByDay ?? []).reduce((acc, curr) => acc + curr.count, 0);
  }, [memoriesByDay]);

  // Quota calculation (1,000 vectors free tier)
  const quotaLimit = 1000;
  const totalTicks = 54;
  const usageFraction = Math.min(1, Math.max(totalMemories > 0 ? 0.06 : 0, totalMemories / quotaLimit));
  const filledTicks = Math.round(totalTicks * usageFraction);

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* Left 8/12: Real 7-Day Memory Ingestion Trend */}
      <div className="rounded-2xl border border-neutral-800/80 bg-[#0d0d10] p-6 lg:col-span-8">
        {/* Top Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <span className="flex size-7 items-center justify-center rounded-lg bg-neutral-900 text-emerald-400">
              <TrendingUp className="size-4" />
            </span>
            <div>
              <div className="text-sm font-semibold text-white">
                Memory Ingestion Trend
              </div>
              <div className="text-xs text-neutral-400">
                Daily facts embedded &amp; stored in PostgreSQL (pgvector)
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="rounded-lg border border-neutral-800 bg-[#121216] px-2.5 py-1 font-mono text-[11px] text-neutral-300">
              Last 7 Days
            </span>
            <span className="rounded-lg border border-neutral-800 bg-[#121216] px-2.5 py-1 font-mono text-[11px] text-emerald-400">
              {weekIngestionTotal} this week
            </span>
          </div>
        </div>

        {/* Sub-Metric Header */}
        <div className="mt-5 flex items-baseline justify-between">
          <div>
            <div className="font-mono text-3xl font-bold tracking-tight text-white">
              {totalMemories}{" "}
              <span className="text-xs font-normal text-neutral-500">
                total vectors in pgvector
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs text-neutral-400">
            <span className="size-2 rounded-full bg-white" />
            <span>Daily Ingested Facts</span>
          </div>
        </div>

        {/* Chart */}
        <div className="mt-6 h-[220px] w-full">
          {chartData.length === 0 ? (
            <div className="flex h-full items-center justify-center text-xs text-neutral-500 font-mono">
              No memory activity recorded in this period.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                margin={{ top: 10, right: 10, left: -24, bottom: 0 }}
              >
                <CartesianGrid
                  vertical={false}
                  stroke="#1c1c22"
                  strokeDasharray="4 4"
                />
                <XAxis
                  dataKey="label"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: "#737373", fontSize: 11 }}
                  dy={6}
                />
                <YAxis
                  allowDecimals={false}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: "#737373", fontSize: 11 }}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const item = payload[0]?.payload;
                      return (
                        <div className="rounded-lg border border-neutral-700 bg-black/95 p-2.5 font-mono text-xs shadow-xl backdrop-blur-md">
                          <div className="text-neutral-400">{item.date}</div>
                          <div className="mt-1 font-bold text-white">
                            {item.count} {item.count === 1 ? "vector" : "vectors"} ingested
                          </div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Bar
                  dataKey="count"
                  fill="#ffffff"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={28}
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Right 4/12: Radial Vector Quota & Scope Allocation */}
      <div className="flex flex-col justify-between rounded-2xl border border-neutral-800/80 bg-[#0d0d10] p-6 lg:col-span-4">
        {/* Header */}
        <div className="flex items-center gap-2">
          <Database className="size-4 text-emerald-400" />
          <span className="text-sm font-semibold text-white">
            Vector Quota &amp; Storage
          </span>
        </div>

        {/* Circular Radial Tick Gauge */}
        <div className="relative my-4 flex items-center justify-center">
          <svg className="size-48" viewBox="0 0 200 200">
            {Array.from({ length: totalTicks }).map((_, i) => {
              const angle = (i / totalTicks) * 360;
              const isFilled = i < filledTicks;
              return (
                <line
                  key={i}
                  x1="100"
                  y1="16"
                  x2="100"
                  y2="30"
                  stroke={isFilled ? "#00f0b5" : "#26262b"}
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  transform={`rotate(${angle} 100 100)`}
                />
              );
            })}
          </svg>

          {/* Center Info */}
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            <div className="flex size-7 items-center justify-center rounded-full border border-neutral-700 bg-neutral-900 text-emerald-400">
              <Layers className="size-3.5" />
            </div>
            <span className="mt-1 font-mono text-[10px] tracking-wider text-neutral-400 uppercase">
              Stored Vectors
            </span>
            <span className="font-mono text-2xl font-bold tracking-tight text-white">
              {totalMemories}
            </span>
            <span className="font-mono text-[10px] text-neutral-500">
              of {quotaLimit} free limit
            </span>
          </div>
        </div>

        {/* Real Metrics Breakdown */}
        <div className="space-y-3 pt-2 text-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="h-3 w-1 rounded-full bg-emerald-400" />
              <span className="text-neutral-300">Stored Facts</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-mono font-medium text-white">{totalMemories}</span>
              <span className="font-mono text-[11px] text-emerald-400">
                {Math.round((totalMemories / quotaLimit) * 100)}%
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="h-3 w-1 rounded-full bg-white" />
              <span className="text-neutral-300">Active API Keys</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-mono font-medium text-white">{activeKeys}</span>
              <span className="font-mono text-[11px] text-neutral-400">Authorized</span>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="h-3 w-1 rounded-full bg-neutral-700" />
              <span className="text-neutral-300">Revoked Keys</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-mono font-medium text-neutral-400">{revokedKeys}</span>
              <span className="font-mono text-[11px] text-neutral-500">Deactivated</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
