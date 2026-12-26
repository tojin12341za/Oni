import React from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { Lang, SimConfig, SimTelemetry, TelemetryPoint } from '../types/sim';

interface TelemetryViewProps {
  lang: Lang;
  config: SimConfig;
  telemetry: SimTelemetry;
  history: TelemetryPoint[];
}

export const TelemetryView: React.FC<TelemetryViewProps> = ({
  lang,
  config,
  telemetry,
  history,
}) => {
  const isTh = lang === 'th';
  const budgetPct = Math.min(100, Number(((telemetry.frameMs / 16.67) * 100).toFixed(1)));
  const density =
    telemetry.particleCount > 0
      ? (telemetry.activeLinks / telemetry.particleCount).toFixed(2)
      : '0.00';

  return (
    <div className="relative z-10 w-full h-full overflow-y-auto bg-[#05070a]/88 backdrop-blur-[2px] p-5 md:p-7">
      <div className="max-w-4xl mx-auto flex flex-col gap-5">
        {/* Header */}
        <div className="border-b border-[#1a222e] pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <div className="text-[10px] font-mono uppercase tracking-[0.25em] text-[#00f2ff]">
              {isTh ? 'Telemetry แบบเรียลไทม์' : 'Live Performance Telemetry'}
            </div>
            <h2 className="text-lg md:text-xl font-semibold text-[#e2e8f0] mt-1">
              {isTh
                ? 'กราฟพลังงานจลน์ ความหนาแน่นลิงก์ และงบเวลาเฟรม'
                : 'Kinetic Energy, Graph Density & Frame Budget'}
            </h2>
          </div>
          <div className="text-[10px] font-mono text-[#64748b]">
            {isTh
              ? `เก็บตัวอย่างสด ${history.length} จุด (~4 Hz)`
              : `Rolling buffer: ${history.length} samples (~4 Hz)`}
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-[#1a222e] border border-[#1a222e]">
          <MiniMetric
            label={isTh ? 'งบเฟรม 60 FPS' : '60 FPS Budget Used'}
            value={`${budgetPct}%`}
            sub={`${telemetry.frameMs.toFixed(2)} / 16.67 ms`}
          />
          <MiniMetric
            label={isTh ? 'การเทียบคู่ / เฟรม' : 'Pair Checks (O(N²))'}
            value={telemetry.pairChecks.toLocaleString()}
            sub={`N = ${telemetry.particleCount}`}
          />
          <MiniMetric
            label={isTh ? 'ลิงก์เฉลี่ย / อนุภาค' : 'Avg Links / Node'}
            value={density}
            sub={`r ≤ ${config.linkDistance} px`}
          />
          <MiniMetric
            label={isTh ? 'ขนาดโมเมนตัมสุทธิ' : 'Net Momentum |P|'}
            value={telemetry.momentumMag.toLocaleString()}
            sub={`v̄ = ${telemetry.meanSpeed.toFixed(1)} px/s`}
          />
        </div>

        {/* Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Chart 1: Kinetic Energy & Mean Speed */}
          <div className="border border-[#1a222e] bg-[#05070a]/95 p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div className="text-[10px] font-mono uppercase tracking-widest text-[#e2e8f0]">
                {isTh ? 'พลังงานจลน์รวม (KE)' : 'Total Kinetic Energy (KE)'}
              </div>
              <div className="text-[10px] font-mono text-[#00f2ff]">
                {telemetry.kineticEnergy.toLocaleString()} J*
              </div>
            </div>
            <div className="w-full h-48">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={history} margin={{ top: 6, right: 6, left: -18, bottom: 0 }}>
                  <defs>
                    <linearGradient id="keGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#00f2ff" stopOpacity={0.32} />
                      <stop offset="95%" stopColor="#00f2ff" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#1a222e" strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="tick"
                    tick={{ fill: '#64748b', fontSize: 9 }}
                    axisLine={{ stroke: '#1a222e' }}
                    tickLine={false}
                    minTickGap={24}
                  />
                  <YAxis
                    tick={{ fill: '#64748b', fontSize: 9 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      background: '#05070a',
                      border: '1px solid #1a222e',
                      fontSize: '10px',
                      color: '#e2e8f0',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="kineticEnergy"
                    name={isTh ? 'พลังงานจลน์' : 'Kinetic Energy'}
                    stroke="#00f2ff"
                    strokeWidth={1.5}
                    fill="url(#keGrad)"
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart 2: Frame Time vs 16.67ms Budget */}
          <div className="border border-[#1a222e] bg-[#05070a]/95 p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div className="text-[10px] font-mono uppercase tracking-widest text-[#e2e8f0]">
                {isTh ? 'เวลาคำนวณต่อเฟรม (ms)' : 'Frame Compute Time (ms)'}
              </div>
              <div className="text-[10px] font-mono text-[#00f2ff]">
                {telemetry.frameMs.toFixed(2)} ms
              </div>
            </div>
            <div className="w-full h-48">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={history} margin={{ top: 6, right: 6, left: -18, bottom: 0 }}>
                  <CartesianGrid stroke="#1a222e" strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="tick"
                    tick={{ fill: '#64748b', fontSize: 9 }}
                    axisLine={{ stroke: '#1a222e' }}
                    tickLine={false}
                    minTickGap={24}
                  />
                  <YAxis
                    tick={{ fill: '#64748b', fontSize: 9 }}
                    axisLine={false}
                    tickLine={false}
                    domain={[0, (max: number) => Math.max(4, Math.ceil(max * 1.25))]}
                  />
                  <Tooltip
                    contentStyle={{
                      background: '#05070a',
                      border: '1px solid #1a222e',
                      fontSize: '10px',
                      color: '#e2e8f0',
                    }}
                  />
                  <ReferenceLine
                    y={16.67}
                    stroke="#f87171"
                    strokeDasharray="4 4"
                    label={{ value: '16.67ms', fill: '#f87171', fontSize: 9, position: 'insideTopRight' }}
                  />
                  <Line
                    type="monotone"
                    dataKey="frameMs"
                    name={isTh ? 'เวลาคำนวณ (ms)' : 'Compute ms'}
                    stroke="#38bdf8"
                    strokeWidth={1.5}
                    dot={false}
                    isAnimationActive={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart 3: Active Spatial Links */}
          <div className="border border-[#1a222e] bg-[#05070a]/95 p-4 flex flex-col gap-3 lg:col-span-2">
            <div className="flex items-center justify-between">
              <div className="text-[10px] font-mono uppercase tracking-widest text-[#e2e8f0]">
                {isTh ? 'จำนวนเส้นเชื่อมเชิงพื้นที่ (Active Links)' : 'Active Spatial Graph Links'}
              </div>
              <div className="text-[10px] font-mono text-[#00f2ff]">
                {telemetry.activeLinks.toLocaleString()} / {telemetry.pairChecks.toLocaleString()}
              </div>
            </div>
            <div className="w-full h-44">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={history} margin={{ top: 6, right: 6, left: -18, bottom: 0 }}>
                  <defs>
                    <linearGradient id="linkGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#818cf8" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#818cf8" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#1a222e" strokeDasharray="3 3" vertical={false} />
                  <XAxis
                    dataKey="tick"
                    tick={{ fill: '#64748b', fontSize: 9 }}
                    axisLine={{ stroke: '#1a222e' }}
                    tickLine={false}
                    minTickGap={28}
                  />
                  <YAxis
                    tick={{ fill: '#64748b', fontSize: 9 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      background: '#05070a',
                      border: '1px solid #1a222e',
                      fontSize: '10px',
                      color: '#e2e8f0',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="activeLinks"
                    name={isTh ? 'เส้นเชื่อม' : 'Active Links'}
                    stroke="#818cf8"
                    strokeWidth={1.5}
                    fill="url(#linkGrad)"
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

function MiniMetric({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="bg-[#05070a] p-3.5 flex flex-col gap-0.5">
      <div className="text-[9px] font-mono uppercase tracking-wider text-[#64748b]">{label}</div>
      <div className="font-mono text-base text-[#00f2ff]">{value}</div>
      <div className="text-[10px] font-mono text-[#64748b]">{sub}</div>
    </div>
  );
}
