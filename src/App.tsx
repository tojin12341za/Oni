import React, { useCallback, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Activity,
  Cpu,
  Layers,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { QuantumField } from './components/QuantumField';
import { ArchitectureView } from './components/ArchitectureView';
import { TelemetryView } from './components/TelemetryView';
import {
  DEFAULT_SIM_CONFIG,
  SIM_PRESETS,
  type ActiveView,
  type Lang,
  type SimConfig,
  type SimLogEntry,
  type SimPreset,
  type SimTelemetry,
  type TelemetryPoint,
} from './types/sim';
import { cn } from './lib/utils';

const INITIAL_TELEMETRY: SimTelemetry = {
  fps: 60,
  frameMs: 0.4,
  particleCount: DEFAULT_SIM_CONFIG.particleCount,
  activeLinks: 0,
  pairChecks: (DEFAULT_SIM_CONFIG.particleCount * (DEFAULT_SIM_CONFIG.particleCount - 1)) / 2,
  kineticEnergy: 0,
  meanSpeed: 0,
  momentumMag: 0,
  canvasWidth: 640,
  canvasHeight: 480,
};

function makeLog(message: string, level: SimLogEntry['level'] = 'info'): SimLogEntry {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toLocaleTimeString([], { hour12: false }),
    message,
    level,
  };
}

export default function App() {
  const [lang, setLang] = useState<Lang>('th');
  const [activeView, setActiveView] = useState<ActiveView>('simulation');
  const [config, setConfig] = useState<SimConfig>(DEFAULT_SIM_CONFIG);
  const [activePresetId, setActivePresetId] = useState<string>('balanced');
  const [selectedLayerId, setSelectedLayerId] = useState<string>('simulation');
  const [telemetry, setTelemetry] = useState<SimTelemetry>(INITIAL_TELEMETRY);
  const [history, setHistory] = useState<TelemetryPoint[]>([]);
  const [resetToken, setResetToken] = useState(0);
  const [impulseToken, setImpulseToken] = useState(0);
  const [logs, setLogs] = useState<SimLogEntry[]>(() => [
    makeLog('Simulation engine initialized (Semi-implicit Euler, DPR Canvas)', 'info'),
    makeLog('5-layer architecture telemetry bridge linked', 'info'),
  ]);

  const isTh = lang === 'th';

  const appendLog = useCallback((message: string, level: SimLogEntry['level'] = 'info') => {
    setLogs((prev) => [makeLog(message, level), ...prev].slice(0, 24));
  }, []);

  const handleTelemetry = useCallback((snapshot: SimTelemetry) => {
    setTelemetry(snapshot);
    const tick = new Date().toLocaleTimeString([], {
      hour12: false,
      minute: '2-digit',
      second: '2-digit',
    });
    const budgetPct = Math.min(100, Number(((snapshot.frameMs / 16.67) * 100).toFixed(1)));
    setHistory((prev) => {
      const next: TelemetryPoint = {
        tick,
        fps: snapshot.fps,
        frameMs: snapshot.frameMs,
        kineticEnergy: snapshot.kineticEnergy,
        meanSpeed: snapshot.meanSpeed,
        activeLinks: snapshot.activeLinks,
        budgetPct,
      };
      return [...prev.slice(-39), next];
    });
  }, []);

  const updateParam = <K extends keyof SimConfig>(
    key: K,
    value: SimConfig[K],
    logLabel?: string
  ) => {
    setConfig((prev) => ({ ...prev, [key]: value }));
    setActivePresetId('custom');
    if (logLabel) {
      appendLog(logLabel, 'param');
    }
  };

  const applyPreset = (preset: SimPreset) => {
    setConfig((prev) => ({ ...prev, ...preset.config, paused: false }));
    setActivePresetId(preset.id);
    appendLog(
      isTh
        ? `ใช้พรีเซ็ต: ${preset.labelTh}`
        : `Preset applied: ${preset.labelEn}`,
      'info'
    );
  };

  const togglePause = () => {
    setConfig((prev) => {
      const nextPaused = !prev.paused;
      appendLog(
        nextPaused
          ? isTh
            ? 'หยุดชั่วคราว (dt = 0)'
            : 'Simulation paused (dt = 0)'
          : isTh
            ? 'ทำงานต่อ'
            : 'Simulation resumed',
        'param'
      );
      return { ...prev, paused: nextPaused };
    });
  };

  const triggerImpulse = () => {
    setImpulseToken((t) => t + 1);
    appendLog(
      isTh ? 'ปล่อยแรงดลแนวรัศมีจากศูนย์กลาง' : 'Applied radial kinetic impulse',
      'warn'
    );
  };

  const triggerReset = () => {
    setResetToken((t) => t + 1);
    setHistory([]);
    appendLog(isTh ? 'สุ่มตำแหน่งอนุภาคใหม่ทั้งหมด' : 'Particle field re-initialized', 'info');
  };

  const frameBudgetPct = Math.min(100, (telemetry.frameMs / 16.67) * 100);
  const integratorMode = config.paused
    ? 'PAUSED'
    : config.timeScale < 0
      ? 'REVERSE_DT'
      : 'FORWARD_DT';

  return (
    <div className="min-h-screen lg:h-screen w-full bg-[#05070a] text-[#e2e8f0] font-sans selection:bg-[#00f2ff] selection:text-[#05070a] flex flex-col lg:overflow-hidden">
      {/* Main Geometric Grid */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[260px_1fr_270px] lg:grid-rows-[68px_1fr_92px] gap-px bg-[#1a222e]">
        {/* Header Bar */}
        <header className="lg:col-start-1 lg:col-end-4 bg-[#05070a] px-4 md:px-7 py-3 flex flex-wrap items-center justify-between gap-3 border-b border-[#00f2ff]/30">
          <div className="flex items-center gap-3">
            <div className="w-2.5 h-2.5 bg-[#00f2ff] rotate-45 shrink-0" />
            <div>
              <div className="text-[#00f2ff] font-black tracking-[0.28em] text-xs md:text-sm uppercase">
                Omni-Matrix X
              </div>
              <div className="text-[10px] font-mono text-[#64748b] uppercase tracking-wider">
                {isTh
                  ? 'ห้องทดลองฟิสิกส์อนุภาค & สถาปัตยกรรมระบบจริง'
                  : 'Physics Simulation & Systems Architecture Lab'}
              </div>
            </div>
          </div>

          {/* Center Navigation Tabs */}
          <nav className="flex items-center gap-1 bg-[#0b0f16] border border-[#1a222e] p-1">
            <TabButton
              active={activeView === 'simulation'}
              onClick={() => setActiveView('simulation')}
              icon={<Sparkles className="w-3.5 h-3.5" />}
              label={isTh ? 'จำลองฟิสิกส์' : 'Simulation'}
            />
            <TabButton
              active={activeView === 'architecture'}
              onClick={() => setActiveView('architecture')}
              icon={<Layers className="w-3.5 h-3.5" />}
              label={isTh ? 'สถาปัตยกรรม' : 'Architecture'}
            />
            <TabButton
              active={activeView === 'telemetry'}
              onClick={() => setActiveView('telemetry')}
              icon={<Activity className="w-3.5 h-3.5" />}
              label={isTh ? 'Telemetry' : 'Telemetry'}
            />
          </nav>

          {/* Right Status + Language Toggle */}
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2 font-mono text-[10px] text-[#64748b]">
              <span
                className={cn(
                  'w-1.5 h-1.5 rounded-full',
                  config.paused ? 'bg-amber-400' : 'bg-[#00f2ff]'
                )}
              />
              <span className={config.paused ? 'text-amber-400' : 'text-[#00f2ff]'}>
                {integratorMode}
              </span>
            </div>
            <div className="flex border border-[#1a222e] font-mono text-[10px]">
              <button
                type="button"
                onClick={() => setLang('th')}
                className={cn(
                  'px-2 py-1 transition-colors cursor-pointer',
                  lang === 'th'
                    ? 'bg-[#00f2ff] text-[#05070a] font-bold'
                    : 'text-[#64748b] hover:text-[#e2e8f0]'
                )}
              >
                TH
              </button>
              <button
                type="button"
                onClick={() => setLang('en')}
                className={cn(
                  'px-2 py-1 transition-colors cursor-pointer',
                  lang === 'en'
                    ? 'bg-[#00f2ff] text-[#05070a] font-bold'
                    : 'text-[#64748b] hover:text-[#e2e8f0]'
                )}
              >
                EN
              </button>
            </div>
          </div>
        </header>

        {/* Left Sidebar: Physics Controls & Presets */}
        <aside className="bg-[#05070a] p-4 flex flex-col gap-5 lg:overflow-y-auto">
          <div>
            <div className="text-[10px] font-mono text-[#64748b] uppercase tracking-widest mb-3">
              {isTh ? 'พารามิเตอร์ฟิสิกส์ (Live)' : 'Physics Parameters'}
            </div>

            <div className="space-y-3.5">
              <SliderControl
                label={isTh ? 'จำนวนอนุภาค (N)' : 'Particle Count (N)'}
                valueLabel={`${config.particleCount}`}
                min={20}
                max={140}
                step={2}
                value={config.particleCount}
                onChange={(v) => updateParam('particleCount', v)}
                onCommit={(v) => appendLog(`particleCount → ${v}`, 'param')}
              />
              <SliderControl
                label={isTh ? 'แรงโน้มถ่วง (g)' : 'Gravity (g)'}
                valueLabel={config.gravity.toFixed(2)}
                min={-1}
                max={2}
                step={0.05}
                value={config.gravity}
                onChange={(v) => updateParam('gravity', v)}
                onCommit={(v) => appendLog(`gravity → ${v.toFixed(2)}`, 'param')}
              />
              <SliderControl
                label={isTh ? 'ทิศ/อัตราเวลา (dt)' : 'Time Scale (dt)'}
                valueLabel={`${config.timeScale.toFixed(2)}x`}
                min={-1.5}
                max={2}
                step={0.05}
                value={config.timeScale}
                onChange={(v) => updateParam('timeScale', v)}
                onCommit={(v) => appendLog(`timeScale → ${v.toFixed(2)}x`, 'param')}
              />
              <SliderControl
                label={isTh ? 'แรงยึดเหนี่ยว/ผลัก' : 'Pair Force'}
                valueLabel={config.interaction.toFixed(2)}
                min={-1}
                max={1}
                step={0.05}
                value={config.interaction}
                onChange={(v) => updateParam('interaction', v)}
                onCommit={(v) => appendLog(`interaction → ${v.toFixed(2)}`, 'param')}
              />
              <SliderControl
                label={isTh ? 'แรงหน่วง (Damping)' : 'Damping'}
                valueLabel={config.damping.toFixed(3)}
                min={0}
                max={0.04}
                step={0.002}
                value={config.damping}
                onChange={(v) => updateParam('damping', v)}
                onCommit={(v) => appendLog(`damping → ${v.toFixed(3)}`, 'param')}
              />
              <SliderControl
                label={isTh ? 'ระยะเชื่อมลิงก์' : 'Link Radius'}
                valueLabel={`${config.linkDistance} px`}
                min={40}
                max={200}
                step={5}
                value={config.linkDistance}
                onChange={(v) => updateParam('linkDistance', v)}
                onCommit={(v) => appendLog(`linkDistance → ${v}px`, 'param')}
              />
            </div>

            {/* Display toggles */}
            <div className="mt-4 pt-3 border-t border-[#1a222e] flex gap-2">
              <ToggleChip
                active={config.showLinks}
                onClick={() => updateParam('showLinks', !config.showLinks, `showLinks → ${!config.showLinks}`)}
                label={isTh ? 'เส้นเชื่อม' : 'Edges'}
              />
              <ToggleChip
                active={config.showVectors}
                onClick={() =>
                  updateParam('showVectors', !config.showVectors, `showVectors → ${!config.showVectors}`)
                }
                label={isTh ? 'เวกเตอร์ความเร็ว' : 'Vectors'}
              />
            </div>
          </div>

          {/* Action Buttons */}
          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={togglePause}
              className="border border-[#00f2ff]/60 bg-[#00f2ff]/10 hover:bg-[#00f2ff] hover:text-[#05070a] text-[#00f2ff] text-[10px] font-mono uppercase py-2 flex items-center justify-center gap-1 transition-colors cursor-pointer"
            >
              {config.paused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
              <span>{config.paused ? (isTh ? 'เล่น' : 'Run') : isTh ? 'หยุด' : 'Pause'}</span>
            </button>
            <button
              type="button"
              onClick={triggerImpulse}
              className="border border-[#1a222e] hover:border-[#00f2ff] text-[#e2e8f0] text-[10px] font-mono uppercase py-2 flex items-center justify-center gap-1 transition-colors cursor-pointer"
            >
              <Sparkles className="w-3 h-3 text-[#00f2ff]" />
              <span>{isTh ? 'กระตุ้น' : 'Pulse'}</span>
            </button>
            <button
              type="button"
              onClick={triggerReset}
              className="border border-[#1a222e] hover:border-[#00f2ff] text-[#e2e8f0] text-[10px] font-mono uppercase py-2 flex items-center justify-center gap-1 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>{isTh ? 'รีเซ็ต' : 'Reset'}</span>
            </button>
          </div>

          {/* Presets */}
          <div className="mt-auto">
            <div className="text-[10px] font-mono text-[#64748b] uppercase tracking-widest mb-2.5">
              {isTh ? 'พรีเซ็ตการทดลอง' : 'Presets'}
            </div>
            <div className="flex flex-col gap-1.5">
              {SIM_PRESETS.map((preset) => {
                const active = activePresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyPreset(preset)}
                    className={cn(
                      'text-left border px-2.5 py-2 transition-colors cursor-pointer',
                      active
                        ? 'border-[#00f2ff] bg-[#00f2ff]/10'
                        : 'border-[#1a222e] hover:border-[#00f2ff]/40'
                    )}
                  >
                    <div className="text-[11px] font-medium text-[#e2e8f0]">
                      {isTh ? preset.labelTh : preset.labelEn}
                    </div>
                    <div className="text-[9px] text-[#64748b] mt-0.5 leading-snug">
                      {isTh ? preset.descTh : preset.descEn}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </aside>

        {/* Center Main Stage: Persistent live physics canvas + switched view overlays */}
        <main className="relative bg-[#05070a] min-h-[420px] lg:min-h-0 overflow-hidden">
          {/* Always-running live particle simulation engine */}
          <QuantumField
            config={config}
            interactive={activeView === 'simulation'}
            resetToken={resetToken}
            impulseToken={impulseToken}
            onTelemetry={handleTelemetry}
            className="absolute inset-0 z-0"
          />

          <AnimatePresence mode="wait">
            {activeView === 'simulation' && (
              <motion.div
                key="view-sim"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-between p-5"
              >
                {/* Top subtle status badge */}
                <div className="flex items-center gap-2 border border-[#1a222e] bg-[#05070a]/75 backdrop-blur-sm px-3 py-1.5 font-mono text-[10px] text-[#64748b]">
                  <span className="text-[#00f2ff]">●</span>
                  <span>
                    {isTh
                      ? 'เลื่อนเมาส์เพื่อดึงดูดอนุภาค • คลิกเพื่อผลัก'
                      : 'Move pointer to attract • Click to repel'}
                  </span>
                </div>

                {/* Central Geometric Readout Ring */}
                <div className="w-48 h-48 md:w-56 md:h-56 border border-[#1a222e]/90 rounded-full flex items-center justify-center relative">
                  <div className="w-[70%] h-[70%] border border-[#00f2ff]/45 animate-diamond flex items-center justify-center relative">
                    <div className="-rotate-45 text-center select-none">
                      <div className="text-[9px] font-mono text-[#64748b] uppercase tracking-widest mb-1">
                        {isTh ? 'พลังงานจลน์' : 'Kinetic Energy'}
                      </div>
                      <div className="text-3xl font-light font-mono tracking-tight text-[#e2e8f0]">
                        {telemetry.kineticEnergy.toLocaleString()}
                      </div>
                      <div className="mt-1.5 inline-block bg-[#00f2ff]/90 text-[#05070a] text-[9px] px-2 py-0.5 font-mono font-bold uppercase">
                        {telemetry.fps} FPS • {telemetry.frameMs.toFixed(1)}ms
                      </div>
                    </div>
                  </div>
                </div>

                {/* Bottom quick dimension readout */}
                <div className="font-mono text-[10px] text-[#64748b] bg-[#05070a]/75 border border-[#1a222e] px-3 py-1">
                  {telemetry.canvasWidth}×{telemetry.canvasHeight}px · N={telemetry.particleCount} · v̄=
                  {telemetry.meanSpeed.toFixed(1)} px/s
                </div>
              </motion.div>
            )}

            {activeView === 'architecture' && (
              <motion.div
                key="view-arch"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
                className="absolute inset-0 z-20"
              >
                <ArchitectureView
                  lang={lang}
                  telemetry={telemetry}
                  selectedLayerId={selectedLayerId}
                  onSelectLayer={(id) => {
                    setSelectedLayerId(id);
                    appendLog(`Inspecting layer → ${id}`, 'info');
                  }}
                />
              </motion.div>
            )}

            {activeView === 'telemetry' && (
              <motion.div
                key="view-telemetry"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
                className="absolute inset-0 z-20"
              >
                <TelemetryView
                  lang={lang}
                  config={config}
                  telemetry={telemetry}
                  history={history}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        {/* Right Sidebar: Pipeline Health & Event Log */}
        <aside className="bg-[#05070a] p-4 flex flex-col gap-5 lg:overflow-y-auto">
          <div>
            <div className="text-[10px] font-mono text-[#64748b] uppercase tracking-widest mb-3 flex items-center gap-2">
              <Cpu className="w-3.5 h-3.5 text-[#00f2ff]" />
              <span>{isTh ? 'สถานะการผสานระบบ' : 'Pipeline Integration'}</span>
            </div>

            <div className="space-y-2.5">
              <DataRow label="SOLVER" value="SEMI_EULER" />
              <DataRow label="RENDERER" value="CANVAS_DPR" />
              <DataRow label="COMPLEXITY" value="O(N²)" />
              <DataRow
                label="RESTITUTION"
                value={config.restitution.toFixed(2)}
              />
              <DataRow
                label="MOMENTUM |P|"
                value={telemetry.momentumMag.toLocaleString()}
              />
              <DataRow
                label="BUDGET (16.7ms)"
                value={`${frameBudgetPct.toFixed(1)}%`}
                accent={frameBudgetPct < 70}
              />
            </div>

            {/* Frame Budget Bar */}
            <div className="mt-3">
              <div className="w-full h-1.5 bg-[#1a222e] overflow-hidden">
                <div
                  className={cn(
                    'h-full transition-all duration-200',
                    frameBudgetPct > 85 ? 'bg-red-400' : 'bg-[#00f2ff]'
                  )}
                  style={{ width: `${Math.max(2, frameBudgetPct)}%` }}
                />
              </div>
              <div className="mt-1.5 flex justify-between text-[9px] font-mono text-[#64748b]">
                <span>0 ms</span>
                <span>{telemetry.frameMs.toFixed(2)} ms</span>
                <span>16.67 ms</span>
              </div>
            </div>
          </div>

          {/* Real Layer Bridge Links */}
          <div className="border-t border-[#1a222e] pt-4">
            <div className="text-[10px] font-mono text-[#64748b] uppercase tracking-widest mb-2.5">
              {isTh ? 'ทางลัดตรวจชั้นระบบ' : 'Layer Quick Jump'}
            </div>
            <div className="grid grid-cols-5 gap-1">
              {[
                { id: 'hardware', label: 'L1' },
                { id: 'kernel', label: 'L2' },
                { id: 'runtime', label: 'L3' },
                { id: 'simulation', label: 'L4' },
                { id: 'visualization', label: 'L5' },
              ].map((l) => (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => {
                    setSelectedLayerId(l.id);
                    setActiveView('architecture');
                  }}
                  className={cn(
                    'py-1.5 font-mono text-[10px] border transition-colors cursor-pointer',
                    activeView === 'architecture' && selectedLayerId === l.id
                      ? 'border-[#00f2ff] bg-[#00f2ff] text-[#05070a] font-bold'
                      : 'border-[#1a222e] text-[#64748b] hover:border-[#00f2ff]/60 hover:text-[#e2e8f0]'
                  )}
                >
                  {l.label}
                </button>
              ))}
            </div>
          </div>

          {/* Event Log */}
          <div className="mt-auto border border-[#1a222e] bg-[#0b0f16]/70 p-3 flex flex-col">
            <div className="flex items-center justify-between mb-2">
              <div className="text-[9px] font-mono text-[#64748b] uppercase tracking-widest flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 bg-[#00f2ff] rounded-full" />
                <span>{isTh ? 'บันทึกเหตุการณ์' : 'Event Log'}</span>
              </div>
              <button
                type="button"
                onClick={() => setLogs([makeLog('Log cleared', 'info')])}
                title={isTh ? 'ล้างบันทึก' : 'Clear log'}
                className="text-[#64748b] hover:text-[#e2e8f0] cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
            <div className="text-[10px] font-mono leading-snug space-y-1.5 h-36 overflow-y-auto pr-1">
              {logs.map((entry) => (
                <div
                  key={entry.id}
                  className={cn(
                    entry.level === 'param' && 'text-[#00f2ff]',
                    entry.level === 'warn' && 'text-amber-300',
                    entry.level === 'info' && 'text-[#64748b]'
                  )}
                >
                  <span className="opacity-50 mr-1.5">[{entry.timestamp}]</span>
                  <span>{entry.message}</span>
                </div>
              ))}
            </div>
          </div>
        </aside>

        {/* Footer Live KPI Strip */}
        <footer className="lg:col-start-1 lg:col-end-4 grid grid-cols-2 lg:grid-cols-4 gap-px bg-[#1a222e] border-t border-[#1a222e]">
          <StatBox
            label={isTh ? 'เฟรมเรตจริง (FPS)' : 'Measured Frame Rate'}
            value={`${telemetry.fps} FPS`}
          />
          <StatBox
            label={isTh ? 'เวลาคำนวณต่อเฟรม' : 'Compute Frame Time'}
            value={`${telemetry.frameMs.toFixed(2)} ms`}
          />
          <StatBox
            label={isTh ? 'พลังงานจลน์รวม (2D)' : 'Total Kinetic Energy'}
            value={`${telemetry.kineticEnergy.toLocaleString()} J*`}
          />
          <StatBox
            label={isTh ? 'ลิงก์เชิงพื้นที่ / คู่ทั้งหมด' : 'Spatial Links / Pairs'}
            value={`${telemetry.activeLinks.toLocaleString()} / ${telemetry.pairChecks.toLocaleString()}`}
          />
        </footer>
      </div>
    </div>
  );
}

// --- Shared Theme Sub-components ---

function TabButton({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'px-3 py-1.5 text-[10px] font-mono uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer',
        active
          ? 'bg-[#00f2ff] text-[#05070a] font-bold'
          : 'text-[#64748b] hover:text-[#e2e8f0]'
      )}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}

function SliderControl({
  label,
  valueLabel,
  min,
  max,
  step,
  value,
  onChange,
  onCommit,
}: {
  label: string;
  valueLabel: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (val: number) => void;
  onCommit: (val: number) => void;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex justify-between items-center text-[10px]">
        <span className="text-[#64748b]">{label}</span>
        <span className="font-mono text-[#e2e8f0]">{valueLabel}</span>
      </div>
      <input
        type="range"
        className="geo-slider"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        onMouseUp={(e) => onCommit(parseFloat((e.target as HTMLInputElement).value))}
        onTouchEnd={(e) => onCommit(parseFloat((e.target as HTMLInputElement).value))}
      />
    </div>
  );
}

function ToggleChip({
  active,
  onClick,
  label,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex-1 py-1.5 px-2 text-[10px] font-mono border transition-colors cursor-pointer',
        active
          ? 'border-[#00f2ff] bg-[#00f2ff]/15 text-[#00f2ff]'
          : 'border-[#1a222e] text-[#64748b] hover:text-[#e2e8f0]'
      )}
    >
      {label}
    </button>
  );
}

function DataRow({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <div className="flex justify-between items-center text-[11px] pb-1.5 border-b border-[#1a222e]">
      <span className="text-[#64748b] font-mono text-[10px]">{label}</span>
      <span className={cn('font-mono', accent ? 'text-[#00f2ff]' : 'text-[#e2e8f0]')}>
        {value}
      </span>
    </div>
  );
}

function StatBox({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-[#05070a] px-5 py-3.5 flex flex-col justify-center">
      <span className="text-[10px] font-mono text-[#64748b] uppercase tracking-widest mb-1">
        {label}
      </span>
      <span className="font-mono text-base md:text-lg text-[#00f2ff]">{value}</span>
    </div>
  );
}
