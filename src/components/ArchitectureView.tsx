import React from 'react';
import { motion } from 'motion/react';
import { ArrowDownUp, Cpu, HardDrive, Layers, Monitor, Sigma } from 'lucide-react';
import { ARCHITECTURE_LAYERS, type ArchitectureLayer, type Lang, type SimTelemetry } from '../types/sim';
import { cn } from '../lib/utils';

interface ArchitectureViewProps {
  lang: Lang;
  telemetry: SimTelemetry;
  selectedLayerId: string;
  onSelectLayer: (id: string) => void;
}

const LAYER_ICONS: Record<string, React.ReactNode> = {
  visualization: <Monitor className="w-4 h-4" />,
  simulation: <Sigma className="w-4 h-4" />,
  runtime: <Layers className="w-4 h-4" />,
  kernel: <HardDrive className="w-4 h-4" />,
  hardware: <Cpu className="w-4 h-4" />,
};

function formatMetric(layer: ArchitectureLayer, telemetry: SimTelemetry): string {
  switch (layer.metricKey) {
    case 'fps':
      return `${telemetry.fps} FPS`;
    case 'frameMs':
      return `${telemetry.frameMs.toFixed(2)} ms`;
    case 'pairChecks':
      return `${telemetry.pairChecks.toLocaleString()} ops`;
    case 'activeLinks':
      return `${telemetry.activeLinks.toLocaleString()} edges`;
    case 'kineticEnergy':
      return `${telemetry.kineticEnergy.toLocaleString()} J*`;
  }
}

export const ArchitectureView: React.FC<ArchitectureViewProps> = ({
  lang,
  telemetry,
  selectedLayerId,
  onSelectLayer,
}) => {
  const selected =
    ARCHITECTURE_LAYERS.find((l) => l.id === selectedLayerId) ?? ARCHITECTURE_LAYERS[0];

  const isTh = lang === 'th';

  return (
    <div className="relative z-10 w-full h-full overflow-y-auto bg-[#05070a]/88 backdrop-blur-[2px] p-5 md:p-7">
      <div className="max-w-4xl mx-auto flex flex-col gap-6">
        {/* Header */}
        <div className="border-b border-[#1a222e] pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <div className="text-[10px] font-mono uppercase tracking-[0.25em] text-[#00f2ff]">
              {isTh ? 'สถาปัตยกรรมระบบจริง 5 ชั้น' : '5-Layer Real Computing Stack'}
            </div>
            <h2 className="text-lg md:text-xl font-semibold text-[#e2e8f0] mt-1">
              {isTh
                ? 'การผสานงานจากฮาร์ดแวร์สู่การแสดงผลแบบเรียลไทม์'
                : 'Hardware-to-UI Integrated Execution Pipeline'}
            </h2>
          </div>
          <div className="text-[10px] font-mono text-[#64748b]">
            {isTh ? 'คลิกแต่ละชั้นเพื่อตรวจรายละเอียด' : 'Select any layer to inspect'}
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-[1fr_1.15fr] gap-5">
          {/* Interactive Stack */}
          <div className="flex flex-col gap-0">
            {ARCHITECTURE_LAYERS.map((layer, idx) => {
              const active = layer.id === selected.id;
              return (
                <React.Fragment key={layer.id}>
                  <button
                    type="button"
                    onClick={() => onSelectLayer(layer.id)}
                    className={cn(
                      'w-full text-left border px-4 py-3.5 transition-colors flex items-center justify-between gap-3 cursor-pointer',
                      active
                        ? 'border-[#00f2ff] bg-[#00f2ff]/10'
                        : 'border-[#1a222e] bg-[#05070a]/90 hover:border-[#00f2ff]/50'
                    )}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={cn(
                          'font-mono text-[11px] font-bold px-2 py-0.5 border shrink-0',
                          active
                            ? 'border-[#00f2ff] bg-[#00f2ff] text-[#05070a]'
                            : 'border-[#1a222e] text-[#64748b]'
                        )}
                      >
                        {layer.index}
                      </span>
                      <div className="text-[#00f2ff]/80 shrink-0">{LAYER_ICONS[layer.id]}</div>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#e2e8f0] truncate">
                          {isTh ? layer.titleTh : layer.titleEn}
                        </div>
                        <div className="text-[10px] text-[#64748b] truncate">
                          {isTh ? layer.roleTh : layer.roleEn}
                        </div>
                      </div>
                    </div>
                    <div className="font-mono text-[11px] text-[#00f2ff] shrink-0 text-right">
                      {formatMetric(layer, telemetry)}
                    </div>
                  </button>

                  {idx < ARCHITECTURE_LAYERS.length - 1 && (
                    <div className="flex items-center justify-center py-1 text-[#1a222e]">
                      <ArrowDownUp className="w-3.5 h-3.5 text-[#00f2ff]/40" />
                    </div>
                  )}
                </React.Fragment>
              );
            })}
          </div>

          {/* Layer Detail Inspector */}
          <motion.div
            key={selected.id}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className="border border-[#1a222e] bg-[#05070a]/95 p-5 flex flex-col gap-5"
          >
            <div className="flex items-start justify-between gap-3 border-b border-[#1a222e] pb-4">
              <div>
                <div className="font-mono text-[10px] uppercase tracking-widest text-[#00f2ff]">
                  {selected.index} // {isTh ? 'กำลังตรวจสอบ' : 'ACTIVE_INSPECTION'}
                </div>
                <h3 className="text-base font-semibold text-[#e2e8f0] mt-1">
                  {isTh ? selected.titleTh : selected.titleEn}
                </h3>
              </div>
              <div className="text-right shrink-0">
                <div className="text-[9px] uppercase tracking-wider text-[#64748b]">
                  {isTh ? selected.metricLabelTh : selected.metricLabelEn}
                </div>
                <div className="font-mono text-base text-[#00f2ff]">
                  {formatMetric(selected, telemetry)}
                </div>
              </div>
            </div>

            <p className="text-xs leading-relaxed text-[#e2e8f0]/85">
              {isTh ? selected.summaryTh : selected.summaryEn}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="border border-[#1a222e] p-3">
                <div className="text-[9px] font-mono uppercase tracking-widest text-[#64748b] mb-2">
                  {isTh ? 'ข้อมูลนำเข้า (Inputs)' : 'Inputs'}
                </div>
                <ul className="space-y-1.5 text-[11px] text-[#e2e8f0]/80">
                  {(isTh ? selected.inputsTh : selected.inputsEn).map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <span className="text-[#00f2ff] font-mono">›</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="border border-[#1a222e] p-3">
                <div className="text-[9px] font-mono uppercase tracking-widest text-[#64748b] mb-2">
                  {isTh ? 'ผลลัพธ์ (Outputs)' : 'Outputs'}
                </div>
                <ul className="space-y-1.5 text-[11px] text-[#e2e8f0]/80">
                  {(isTh ? selected.outputsTh : selected.outputsEn).map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <span className="text-[#00f2ff] font-mono">›</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="border border-[#1a222e] bg-[#1a222e]/15 p-3">
              <div className="text-[9px] font-mono uppercase tracking-widest text-[#00f2ff]/90 mb-2">
                {isTh ? 'ข้อจำกัดจริงทางฟิสิกส์และวิศวกรรม' : 'Real Physical & Engineering Constraints'}
              </div>
              <ul className="space-y-1.5 text-[11px] text-[#e2e8f0]/80">
                {(isTh ? selected.realConstraintsTh : selected.realConstraintsEn).map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <span className="text-[#64748b] font-mono">•</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="text-[10px] font-mono text-[#64748b]">
              * {isTh
                ? 'ค่า J* เป็นหน่วยพลังงานจลน์จำลองภายในพิกัด 2D (0.5 · m · v² / 100) จากการคำนวณจริงในเบราว์เซอร์'
                : 'J* denotes scaled 2D simulation kinetic energy (0.5 · m · v² / 100) computed live in browser.'}
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
};
