export type Lang = 'th' | 'en';

export type ActiveView = 'simulation' | 'architecture' | 'telemetry';

export interface SimConfig {
  particleCount: number;
  gravity: number;       // px/s^2 scaled factor (-1.0 to 2.0)
  timeScale: number;     // -1.5 to 2.0 (0 = paused)
  damping: number;       // 0.0 (elastic) to 0.05 (damped)
  interaction: number;   // -1.0 (repel) to +1.0 (attract)
  linkDistance: number;  // px threshold for proximity edges
  restitution: number;   // wall bounce factor (0.5 to 1.0)
  showVectors: boolean;  // draw velocity vectors
  showLinks: boolean;    // draw proximity edges
  paused: boolean;
}

export interface SimTelemetry {
  fps: number;
  frameMs: number;
  particleCount: number;
  activeLinks: number;
  pairChecks: number;
  kineticEnergy: number;
  meanSpeed: number;
  momentumMag: number;
  canvasWidth: number;
  canvasHeight: number;
}

export interface TelemetryPoint {
  tick: string;
  fps: number;
  frameMs: number;
  kineticEnergy: number;
  meanSpeed: number;
  activeLinks: number;
  budgetPct: number;
}

export interface SimLogEntry {
  id: string;
  timestamp: string;
  message: string;
  level: 'info' | 'param' | 'warn';
}

export interface SimPreset {
  id: string;
  labelEn: string;
  labelTh: string;
  descEn: string;
  descTh: string;
  config: Partial<SimConfig>;
}

export const DEFAULT_SIM_CONFIG: SimConfig = {
  particleCount: 72,
  gravity: 0.0,
  timeScale: 1.0,
  damping: 0.004,
  interaction: 0.18,
  linkDistance: 120,
  restitution: 0.94,
  showVectors: true,
  showLinks: true,
  paused: false,
};

export const SIM_PRESETS: SimPreset[] = [
  {
    id: 'balanced',
    labelEn: 'Balanced Field',
    labelTh: 'สนามสมดุล',
    descEn: 'Low damping, mild pairwise coupling, zero gravity.',
    descTh: 'แรงหน่วงต่ำ แรงยึดเหนี่ยวอ่อน ไร้แรงโน้มถ่วง',
    config: {
      particleCount: 72,
      gravity: 0.0,
      timeScale: 1.0,
      damping: 0.004,
      interaction: 0.18,
      linkDistance: 120,
      restitution: 0.94,
    },
  },
  {
    id: 'zero-g-elastic',
    labelEn: 'Elastic Zero-G',
    labelTh: 'ไร้แรงโน้มถ่วงยืดหยุ่น',
    descEn: 'Zero damping with elastic wall collisions.',
    descTh: 'ไร้แรงหน่วง ชนขอบแบบยืดหยุ่นสมบูรณ์',
    config: {
      particleCount: 64,
      gravity: 0.0,
      timeScale: 1.0,
      damping: 0.0,
      interaction: 0.0,
      linkDistance: 105,
      restitution: 1.0,
    },
  },
  {
    id: 'gravity-well',
    labelEn: 'Gravity Basin',
    labelTh: 'แอ่งแรงโน้มถ่วง',
    descEn: 'Downward acceleration with damped settling.',
    descTh: 'ความเร่งลงด้านล่างพร้อมแรงหน่วงให้ตกลงพื้น',
    config: {
      particleCount: 84,
      gravity: 0.85,
      timeScale: 1.0,
      damping: 0.012,
      interaction: -0.25,
      linkDistance: 95,
      restitution: 0.82,
    },
  },
  {
    id: 'repulsive-gas',
    labelEn: 'Repulsive Gas',
    labelTh: 'แก๊สผลักกัน',
    descEn: 'High repulsion pushing particles evenly toward boundaries.',
    descTh: 'แรงผลักสูงทำให้อนุภาคกระจายตัวสม่ำเสมอ',
    config: {
      particleCount: 90,
      gravity: 0.0,
      timeScale: 1.25,
      damping: 0.008,
      interaction: -0.75,
      linkDistance: 130,
      restitution: 0.95,
    },
  },
  {
    id: 'time-reverse',
    labelEn: 'Reverse Step (-dt)',
    labelTh: 'ย้อนทิศเวลา (-dt)',
    descEn: 'Negates integration time step in the numerical solver.',
    descTh: 'กลับเครื่องหมายช่วงเวลา dt ในตัวคำนวณเชิงตัวเลข',
    config: {
      timeScale: -1.0,
      damping: 0.0,
      gravity: 0.0,
    },
  },
];

export interface ArchitectureLayer {
  id: string;
  index: string;
  titleEn: string;
  titleTh: string;
  roleEn: string;
  roleTh: string;
  summaryEn: string;
  summaryTh: string;
  inputsEn: string[];
  inputsTh: string[];
  outputsEn: string[];
  outputsTh: string[];
  realConstraintsEn: string[];
  realConstraintsTh: string[];
  metricKey: 'pairChecks' | 'frameMs' | 'fps' | 'kineticEnergy' | 'activeLinks';
  metricLabelEn: string;
  metricLabelTh: string;
}

export const ARCHITECTURE_LAYERS: ArchitectureLayer[] = [
  {
    id: 'visualization',
    index: 'L5',
    titleEn: 'Visualization & Control UI',
    titleTh: 'ชั้นแสดงผลและควบคุม (UI)',
    roleEn: 'Human-in-the-loop interface & ring-buffered charts',
    roleTh: 'ส่วนติดต่อผู้ใช้และกราฟข้อมูลแบบ Ring Buffer',
    summaryEn:
      'Decouples high-frequency rendering from React state updates. Reads throttled telemetry snapshots to display metrics, graphs, and interactive controls without stalling the browser thread.',
    summaryTh:
      'แยกการวาดภาพความถี่สูงออกจากสถานะของ React โดยรับข้อมูลสรุปเป็นรอบๆ เพื่อให้กราฟ ตัวเลข และปุ่มควบคุมตอบสนองลื่นไหลไม่กระตุก',
    inputsEn: ['Throttled telemetry snapshots (~4 Hz)', 'User slider & preset inputs'],
    inputsTh: ['ข้อมูล Telemetry ที่บีบความถี่ (~4 Hz)', 'ค่าปรับจากผู้ใช้และพรีเซ็ต'],
    outputsEn: ['DPR-scaled 2D canvas frames', 'Updated simulation parameters'],
    outputsTh: ['เฟรม Canvas คมชัดตามความหนาแน่นจอ (DPR)', 'พารามิเตอร์ใหม่ส่งเข้าสู่การจำลอง'],
    realConstraintsEn: ['Main-thread frame budget: 16.67 ms for 60 FPS', 'React reconciliation cost scales with DOM depth'],
    realConstraintsTh: ['งบเวลาต่อเฟรมสำหรับ 60 FPS คือ 16.67 มิลลิวินาที', 'ความซับซ้อนของ DOM ส่งผลต่อความเร็วอัปเดต'],
    metricKey: 'fps',
    metricLabelEn: 'Live Frame Rate',
    metricLabelTh: 'เฟรมเรตปัจจุบัน',
  },
  {
    id: 'simulation',
    index: 'L4',
    titleEn: 'Numerical Solver & Error Bounds',
    titleTh: 'ชั้นคำนวณเชิงตัวเลขและขอบเขตความคลาดเคลื่อน',
    roleEn: 'Semi-implicit Euler integration & energy tracking',
    roleTh: 'การอินทิเกรตเชิงตัวเลขแบบ Semi-implicit Euler และตรวจพลังงาน',
    summaryEn:
      'Updates particle positions, velocities, pairwise forces, and boundary collisions each step. In real quantum computing, this layer corresponds to error-correction codes (like surface codes) that detect noise syndromes.',
    summaryTh:
      'คำนวณตำแหน่ง ความเร็ว แรงระหว่างอนุภาค และการชนขอบในแต่ละก้าวเวลา ในควอนตัมคอมพิวติ้งจริง ชั้นนี้เทียบได้กับการแก้ข้อผิดพลาด (Error Correction) เพื่อรับมือสัญญาณรบกวน',
    inputsEn: ['State vectors (x, y, vx, vy)', 'Gravity, damping, coupling & dt'],
    inputsTh: ['เวกเตอร์สถานะ (x, y, vx, vy)', 'ค่าแรงโน้มถ่วง แรงหน่วง และ dt'],
    outputsEn: ['Integrated next state', 'Kinetic energy & momentum metrics'],
    outputsTh: ['สถานะถัดไปจากการอินทิเกรต', 'ค่าพลังงานจลน์และโมเมนตัมรวม'],
    realConstraintsEn: ['O(N^2) pairwise checks grow rapidly with N', 'Floating-point rounding & non-zero damping break exact reversibility'],
    realConstraintsTh: ['การเทียบคู่ O(N^2) เพิ่มเร็วมากเมื่อเพิ่มจำนวนอนุภาค', 'การปัดเศษทศนิยมและแรงหน่วงทำให้ย้อนเวลาได้ไม่สมบูรณ์'],
    metricKey: 'kineticEnergy',
    metricLabelEn: 'System Kinetic Energy',
    metricLabelTh: 'พลังงานจลน์รวม',
  },
  {
    id: 'runtime',
    index: 'L3',
    titleEn: 'Runtime & Spatial Graph Pipeline',
    titleTh: 'ชั้นรันไทม์และโครงสร้างกราฟเชิงพื้นที่',
    roleEn: 'Event loop orchestration & proximity graph assembly',
    roleTh: 'การจัดการลูปการทำงานและการเชื่อมโยงกราฟระยะใกล้',
    summaryEn:
      'Coordinates asynchronous callbacks, ResizeObserver updates, pointer impulses, and proximity edge filtering. At cluster scale, distributed runtimes use RPC, message queues, and consensus protocols (Raft/Paxos) to stay synchronized.',
    summaryTh:
      'ประสานงานลูปแอนิเมชัน การปรับขนาดจอ แรงกระทำจากเมาส์ และการสร้างเส้นเชื่อมระหว่างอนุภาคที่อยู่ใกล้กัน ในระบบขนาดใหญ่จะใช้ RPC คิวข้อความ และโปรโตคอลฉันทามติ (Raft/Paxos)',
    inputsEn: ['Pointer coordinates & resize events', 'Distance threshold (linkDistance)'],
    inputsTh: ['ตำแหน่งเมาส์และเหตุการณ์ปรับขนาดหน้าจอ', 'ระยะเกณฑ์สำหรับเชื่อมเส้น (linkDistance)'],
    outputsEn: ['Active neighborhood edge list', 'Deterministic state snapshot'],
    outputsTh: ['รายการเส้นเชื่อมระหว่างอนุภาคใกล้เคียง', 'ข้อมูลสรุปสถานะที่สม่ำเสมอ'],
    realConstraintsEn: ['Memory allocation churn triggers garbage collection pauses', 'Network latency & jitter constrain distributed sync'],
    realConstraintsTh: ['การสร้างออบเจกต์ถี่เกินไปทำให้ GC หยุดทำงานชั่วขณะ', 'ความหน่วงเครือข่ายจำกัดความพร้อมเพรียงของระบบกระจาย'],
    metricKey: 'activeLinks',
    metricLabelEn: 'Active Spatial Links',
    metricLabelTh: 'เส้นเชื่อมที่ทำงานอยู่',
  },
  {
    id: 'kernel',
    index: 'L2',
    titleEn: 'Operating System & Scheduler',
    titleTh: 'ชั้นระบบปฏิบัติการและตัวจัดตารางงาน',
    roleEn: 'Process isolation, memory paging & vsync scheduling',
    roleTh: 'การแยกโปรเซส การจัดการหน่วยความจำ และตารางงาน vsync',
    summaryEn:
      'Manages CPU threads, GPU command queues, virtual memory, and display compositor timing. No application can bypass OS privilege rings or kernel scheduling guarantees.',
    summaryTh:
      'จัดการเธรด CPU คิวคำสั่ง GPU หน่วยความจำเสมือน และจังหวะแสดงผลหน้าจอ แอปพลิเคชันทุกตัวทำงานอยู่ภายใต้ขอบเขตสิทธิ์ของเคอร์เนลและไม่สามารถข้ามได้',
    inputsEn: ['Browser compositor requests', 'System interrupts & timer ticks'],
    inputsTh: ['คำขอวาดภาพจากคอมโพสิเตอร์', 'สัญญาณขัดจังหวะ (Interrupt) และตัวจับเวลา'],
    outputsEn: ['Scheduled frame execution slices', 'Protected virtual address space'],
    outputsTh: ['ช่วงเวลาประมวลผลแต่ละเฟรม', 'พื้นที่หน่วยความจำเสมือนที่ปลอดภัย'],
    realConstraintsEn: ['Context switching & thermal throttling affect frame time', 'Hardware memory bandwidth bounds throughput'],
    realConstraintsTh: ['การสลับบริบทงานและการลดความเร็วจากความร้อนมีผลต่อเวลาต่อเฟรม', 'แบนด์วิดท์หน่วยความจำจำกัดปริมาณข้อมูลที่ส่งต่อวินาที'],
    metricKey: 'frameMs',
    metricLabelEn: 'Measured Frame Time',
    metricLabelTh: 'เวลาที่ใช้จริงต่อเฟรม',
  },
  {
    id: 'hardware',
    index: 'L1',
    titleEn: 'Physical Compute Hardware',
    titleTh: 'ชั้นฮาร์ดแวร์ประมวลผลเชิงกายภาพ',
    roleEn: 'Silicon logic gates, caches & specialized accelerators',
    roleTh: 'วงจรตรรกะซิลิคอน แคช และหน่วยประมวลผลเฉพาะทาง',
    summaryEn:
      'Executes arithmetic and memory operations strictly within physical limits (speed of light, thermodynamics, gate switching energy). Quantum processors (QPUs) exploit superposition for specific algorithms while still requiring classical control hardware.',
    summaryTh:
      'ประมวลผลคณิตศาสตร์และการอ่านเขียนหน่วยความจำภายใต้กฎฟิสิกส์จริง (ความเร็วแสง อุณหพลศาสตร์ และพลังงานการสลับสถานะ) ส่วนชิปควอนตัม (QPU) ต้องทำงานร่วมกับฮาร์ดแวร์คลาสสิกในการควบคุมเสมอ',
    inputsEn: ['Binary instructions & vector ops', 'Power & thermal headroom'],
    inputsTh: ['คำสั่งไบนารีและการคำนวณเวกเตอร์', 'พลังงานไฟฟ้าและการระบายความร้อน'],
    outputsEn: ['Completed FLOPs & pixel raster output', 'Measured states (bits / readouts)'],
    outputsTh: ['ผลการคำนวณทศนิยมและพิกเซลที่วาดเสร็จ', 'สถานะที่วัดได้จริง (บิต/สัญญาณอ่าน)'],
    realConstraintsEn: ['Landauer limit & thermal dissipation', 'Quantum decoherence requires cryogenic isolation & classical correction'],
    realConstraintsTh: ['ขีดจำกัดความร้อนและพลังงานตามหลักฟิสิกส์', 'คิวบิตจริงเกิด Decoherence จึงต้องอาศัยความเย็นจัดและการควบคุมแบบคลาสสิก'],
    metricKey: 'pairChecks',
    metricLabelEn: 'Pair Checks / Frame',
    metricLabelTh: 'การคำนวณคู่ต่อเฟรม',
  },
];
