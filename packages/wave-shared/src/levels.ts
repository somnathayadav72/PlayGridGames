import { WORLD_H } from "./constants";
import type { LevelDef, Rect, Spike } from "./types";

const H = WORLD_H;
const FLOOR = 0.6;
const CEIL = H - 0.6;

function floorCeil(length: number): Rect[] {
  const w = length + 40;
  return [
    { x: -20, y: 0, w, h: FLOOR },
    { x: -20, y: CEIL, w, h: FLOOR + 2 },
  ];
}

function block(x: number, y: number, w: number, h: number): Rect {
  return { x, y, w, h };
}

function spikeUp(x: number, y: number, halfW = 0.32, h = 0.65): Spike {
  return { x, y, halfW, h, dir: "up" };
}

function spikeDown(x: number, y: number, halfW = 0.32, h = 0.65): Spike {
  return { x, y, halfW, h, dir: "down" };
}

/** Alternating low/high pillars. */
function zigzag(
  fromX: number,
  count: number,
  gap: number,
  lowH: number,
  highH: number,
  spikeH = 0.65,
): { solids: Rect[]; spikes: Spike[] } {
  const solids: Rect[] = [];
  const spikes: Spike[] = [];
  for (let i = 0; i < count; i++) {
    const x = fromX + i * gap;
    if (i % 2 === 0) {
      solids.push(block(x, FLOOR, 1.7, lowH));
      spikes.push(spikeUp(x + 0.85, FLOOR + lowH, 0.32, spikeH));
    } else {
      solids.push(block(x, CEIL - highH, 1.7, highH));
      spikes.push(spikeDown(x + 0.85, CEIL - highH, 0.32, spikeH));
    }
  }
  return { solids, spikes };
}

function append(
  solids: Rect[],
  spikes: Spike[],
  chunk: { solids: Rect[]; spikes: Spike[] },
) {
  solids.push(...chunk.solids);
  spikes.push(...chunk.spikes);
}

function makeLevel(
  id: string,
  name: string,
  length: number,
  zones: { x: number; w: number; tint: string }[],
  build: (solids: Rect[], spikes: Spike[]) => void,
): LevelDef {
  const solids = floorCeil(length);
  const spikes: Spike[] = [];
  build(solids, spikes);
  return { id, name, length, zones, solids, spikes };
}

// ─── 1 Pulse — learn hold / release ─────────────────────────────────────────
const pulse = makeLevel(
  "pulse",
  "Pulse",
  220,
  [
    { x: 0, w: 90, tint: "#5FD9C6" },
    { x: 90, w: 130, tint: "#8E7DE3" },
  ],
  (solids, spikes) => {
    solids.push(block(22, FLOOR, 4, 1.0));
    solids.push(block(34, FLOOR, 3.5, 1.4));
    solids.push(block(46, CEIL - 1.5, 4, 1.5));
    solids.push(block(58, FLOOR, 3.5, 1.6));
    spikes.push(spikeUp(26, FLOOR + 1.0));
    spikes.push(spikeUp(38, FLOOR + 1.4));
    spikes.push(spikeDown(50, CEIL - 1.5));
    spikes.push(spikeUp(62, FLOOR + 1.6));

    solids.push(block(74, FLOOR, 5, 1.3));
    solids.push(block(86, CEIL - 1.6, 5, 1.6));
    solids.push(block(98, FLOOR, 4, 1.8));
    solids.push(block(110, CEIL - 1.7, 4, 1.7));
    spikes.push(spikeUp(78, FLOOR + 1.3));
    spikes.push(spikeDown(90, CEIL - 1.6));
    spikes.push(spikeUp(102, FLOOR + 1.8));
    spikes.push(spikeDown(114, CEIL - 1.7));

    append(solids, spikes, zigzag(126, 8, 5.2, 2.4, 2.3));

    solids.push(block(172, FLOOR, 6, 1.1));
    solids.push(block(172, CEIL - 1.1, 6, 1.1));
    spikes.push(spikeUp(176, FLOOR + 1.1));
    spikes.push(spikeDown(178, CEIL - 1.1));

    solids.push(block(188, FLOOR, 2.6, 2.6));
    solids.push(block(196, CEIL - 2.5, 2.6, 2.5));
    solids.push(block(204, FLOOR, 8, 1.15));
    spikes.push(spikeUp(191, FLOOR + 2.6));
    spikes.push(spikeDown(199, CEIL - 2.5));
    spikes.push(spikeUp(210, FLOOR + 1.15));
  },
);

// ─── 2 Zigzag ───────────────────────────────────────────────────────────────
const zigzagLv = makeLevel(
  "zigzag",
  "Zigzag",
  260,
  [
    { x: 0, w: 120, tint: "#F2A65A" },
    { x: 120, w: 140, tint: "#E85D75" },
  ],
  (solids, spikes) => {
    solids.push(block(18, FLOOR, 3, 2.0));
    solids.push(block(28, CEIL - 2.2, 3, 2.2));
    solids.push(block(38, FLOOR, 2.4, 2.8));
    solids.push(block(48, CEIL - 2.9, 2.4, 2.9));
    solids.push(block(58, FLOOR, 2.4, 3.2));
    solids.push(block(68, CEIL - 3.2, 2.4, 3.2));
    spikes.push(spikeUp(22, FLOOR + 2.0));
    spikes.push(spikeDown(32, CEIL - 2.2));
    spikes.push(spikeUp(42, FLOOR + 2.8));
    spikes.push(spikeDown(52, CEIL - 2.9));
    spikes.push(spikeUp(62, FLOOR + 3.2));
    spikes.push(spikeDown(72, CEIL - 3.2));

    solids.push(block(82, FLOOR, 14, 0.95));
    solids.push(block(82, CEIL - 0.95, 14, 0.95));
    for (let i = 0; i < 5; i++) {
      spikes.push(spikeUp(86 + i * 2.4, FLOOR + 0.95));
      spikes.push(spikeDown(87.2 + i * 2.4, CEIL - 0.95));
    }

    append(solids, spikes, zigzag(100, 10, 4.8, 3.6, 3.4));

    for (let i = 0; i < 6; i++) {
      const x = 152 + i * 4.5;
      if (i % 2 === 0) {
        solids.push(block(x, FLOOR, 1.6, 4.2 + (i % 3) * 0.25));
        spikes.push(spikeUp(x + 0.8, FLOOR + 4.2 + (i % 3) * 0.25));
      } else {
        solids.push(block(x, CEIL - (4.0 + (i % 3) * 0.25), 1.6, 4.0 + (i % 3) * 0.25));
        spikes.push(spikeDown(x + 0.8, CEIL - (4.0 + (i % 3) * 0.25)));
      }
    }

    solids.push(block(185, FLOOR, 50, 1.7));
    solids.push(block(185, CEIL - 1.9, 50, 1.9));
    solids.push(block(210, FLOOR + 1.7, 3.5, 1.3));
    solids.push(block(230, CEIL - 1.9 - 1.4, 3.5, 1.4));
    spikes.push(spikeUp(200, FLOOR + 1.7));
    spikes.push(spikeDown(220, CEIL - 1.9));
    spikes.push(spikeUp(240, FLOOR + 1.7));
    spikes.push(spikeDown(250, CEIL - 1.9));
  },
);

// ─── 3 Storm ────────────────────────────────────────────────────────────────
const storm = makeLevel(
  "storm",
  "Storm",
  280,
  [
    { x: 0, w: 90, tint: "#8E7DE3" },
    { x: 90, w: 100, tint: "#4EC6F0" },
    { x: 190, w: 90, tint: "#E85D75" },
  ],
  (solids, spikes) => {
    append(solids, spikes, zigzag(16, 6, 5.5, 2.8, 2.7));

    const islands = [
      [55, 4.0, 6],
      [68, 7.0, 5],
      [82, 3.6, 5.5],
      [96, 6.6, 5],
      [110, 4.2, 6],
      [125, 7.2, 4.5],
    ] as const;
    for (const [x, y, w] of islands) {
      solids.push(block(x, y, w, 0.85));
      spikes.push(spikeUp(x + 1.2, y + 0.85));
      spikes.push(spikeUp(x + w - 1.2, y + 0.85));
      spikes.push(spikeDown(x + w * 0.5, y));
    }

    append(solids, spikes, zigzag(140, 8, 4.6, 4.2, 4.0));

    for (let i = 0; i < 8; i++) {
      const x = 182 + i * 4.2;
      if (i % 2 === 0) {
        solids.push(block(x, FLOOR, 1.8, 4.6));
        spikes.push(spikeUp(x + 0.9, FLOOR + 4.6));
      } else {
        solids.push(block(x, CEIL - 4.4, 1.8, 4.4));
        spikes.push(spikeDown(x + 0.9, CEIL - 4.4));
      }
    }

    solids.push(block(220, FLOOR, 4, 2.4));
    solids.push(block(230, CEIL - 2.8, 4, 2.8));
    solids.push(block(240, FLOOR, 4, 3.0));
    solids.push(block(250, CEIL - 3.0, 5, 3.0));
    solids.push(block(260, FLOOR, 12, 1.3));
    spikes.push(spikeUp(224, FLOOR + 2.4));
    spikes.push(spikeDown(234, CEIL - 2.8));
    spikes.push(spikeUp(244, FLOOR + 3.0));
    spikes.push(spikeDown(254, CEIL - 3.0));
    spikes.push(spikeUp(268, FLOOR + 1.3));
    spikes.push(spikeUp(272, FLOOR + 1.3));
  },
);

// ─── 4 Neon ─────────────────────────────────────────────────────────────────
const neon = makeLevel(
  "neon",
  "Neon",
  300,
  [
    { x: 0, w: 150, tint: "#5FD9C6" },
    { x: 150, w: 150, tint: "#FFE9A8" },
  ],
  (solids, spikes) => {
    for (let i = 0; i < 16; i++) {
      const x = 14 + i * 4.4;
      if (i % 2 === 0) {
        const h = 3.4 + (i % 4) * 0.35;
        solids.push(block(x, FLOOR, 1.5, h));
        spikes.push(spikeUp(x + 0.75, FLOOR + h, 0.28, 0.55));
      } else {
        const h = 3.2 + (i % 4) * 0.35;
        solids.push(block(x, CEIL - h, 1.5, h));
        spikes.push(spikeDown(x + 0.75, CEIL - h, 0.28, 0.55));
      }
    }

    for (let i = 0; i < 8; i++) {
      const x = 90 + i * 4.0;
      if (i % 2 === 0) {
        solids.push(block(x, FLOOR, 1.35, 4.8 + (i % 3) * 0.2));
        spikes.push(spikeUp(x + 0.67, FLOOR + 4.8 + (i % 3) * 0.2));
      } else {
        solids.push(block(x, CEIL - (4.6 + (i % 3) * 0.2), 1.35, 4.6 + (i % 3) * 0.2));
        spikes.push(spikeDown(x + 0.67, CEIL - (4.6 + (i % 3) * 0.2)));
      }
    }

    solids.push(block(128, CEIL - 5.8, 16, 5.8));
    solids.push(block(128, FLOOR, 16, 1.6));
    spikes.push(spikeDown(134, CEIL - 5.8));
    spikes.push(spikeDown(140, CEIL - 5.8));
    spikes.push(spikeUp(136, FLOOR + 1.6));
    spikes.push(spikeUp(142, FLOOR + 1.6));

    append(solids, spikes, zigzag(152, 12, 4.5, 4.0, 3.9));

    for (let i = 0; i < 8; i++) {
      const x = 212 + i * 4.3;
      if (i % 2 === 0) {
        solids.push(block(x, FLOOR, 1.6, 4.5));
        spikes.push(spikeUp(x + 0.8, FLOOR + 4.5));
      } else {
        solids.push(block(x, CEIL - 4.4, 1.6, 4.4));
        spikes.push(spikeDown(x + 0.8, CEIL - 4.4));
      }
    }

    solids.push(block(255, FLOOR, 30, 1.2));
    solids.push(block(265, CEIL - 2.0, 3, 2.0));
    spikes.push(spikeUp(262, FLOOR + 1.2));
    spikes.push(spikeDown(268, CEIL - 2.0));
    spikes.push(spikeUp(280, FLOOR + 1.2));
    spikes.push(spikeUp(290, FLOOR + 1.2));
  },
);

// ─── 5 Ember — warm tight corridors ─────────────────────────────────────────
const ember = makeLevel(
  "ember",
  "Ember",
  310,
  [
    { x: 0, w: 155, tint: "#F2A65A" },
    { x: 155, w: 155, tint: "#E85D75" },
  ],
  (solids, spikes) => {
    append(solids, spikes, zigzag(14, 10, 4.6, 3.0, 2.9));
    // Spike forest floor
    for (let i = 0; i < 12; i++) {
      spikes.push(spikeUp(62 + i * 2.1, FLOOR, 0.3, 0.7));
    }
    solids.push(block(90, CEIL - 2.2, 20, 2.2));
    for (let i = 0; i < 6; i++) spikes.push(spikeDown(94 + i * 2.8, CEIL - 2.2));

    append(solids, spikes, zigzag(115, 12, 4.2, 3.8, 3.7, 0.7));

    // Double stack mid
    solids.push(block(170, FLOOR, 2, 3.5));
    solids.push(block(170, CEIL - 3.2, 2, 3.2));
    solids.push(block(178, FLOOR, 2, 4.0));
    solids.push(block(178, CEIL - 3.6, 2, 3.6));
    solids.push(block(186, FLOOR, 2, 4.4));
    solids.push(block(186, CEIL - 4.0, 2, 4.0));
    spikes.push(spikeUp(171, FLOOR + 3.5));
    spikes.push(spikeDown(171, CEIL - 3.2));
    spikes.push(spikeUp(179, FLOOR + 4.0));
    spikes.push(spikeDown(179, CEIL - 3.6));

    append(solids, spikes, zigzag(200, 10, 4.4, 4.2, 4.0));
    solids.push(block(250, FLOOR, 40, 1.4));
    solids.push(block(250, CEIL - 1.5, 40, 1.5));
    for (let i = 0; i < 8; i++) {
      spikes.push(spikeUp(255 + i * 4, FLOOR + 1.4));
      spikes.push(spikeDown(257 + i * 4, CEIL - 1.5));
    }
  },
);

// ─── 6 Glacier — ice blue, floating shelves ──────────────────────────────────
const glacier = makeLevel(
  "glacier",
  "Glacier",
  320,
  [
    { x: 0, w: 160, tint: "#4EC6F0" },
    { x: 160, w: 160, tint: "#5FD9C6" },
  ],
  (solids, spikes) => {
    solids.push(block(16, FLOOR, 4, 2.2));
    solids.push(block(26, CEIL - 2.4, 4, 2.4));
    spikes.push(spikeUp(20, FLOOR + 2.2));
    spikes.push(spikeDown(30, CEIL - 2.4));

    // Shelves
    for (let i = 0; i < 10; i++) {
      const x = 38 + i * 8.5;
      const y = 2.5 + (i % 3) * 2.4;
      solids.push(block(x, y, 5.5, 0.75));
      spikes.push(spikeUp(x + 1, y + 0.75, 0.28, 0.55));
      spikes.push(spikeUp(x + 4, y + 0.75, 0.28, 0.55));
      if (i % 2 === 0) spikes.push(spikeDown(x + 2.7, y, 0.28, 0.55));
    }

    append(solids, spikes, zigzag(130, 10, 4.5, 3.5, 3.4));

    // Ice tunnel
    solids.push(block(180, FLOOR, 60, 2.0));
    solids.push(block(180, CEIL - 2.2, 60, 2.2));
    for (let i = 0; i < 10; i++) {
      const x = 186 + i * 5;
      if (i % 2 === 0) {
        solids.push(block(x, FLOOR + 2.0, 2.2, 1.4));
        spikes.push(spikeUp(x + 1.1, FLOOR + 3.4));
      } else {
        solids.push(block(x, CEIL - 2.2 - 1.5, 2.2, 1.5));
        spikes.push(spikeDown(x + 1.1, CEIL - 2.2 - 1.5));
      }
    }

    append(solids, spikes, zigzag(250, 8, 4.3, 4.0, 3.9));
    solids.push(block(290, FLOOR, 20, 1.2));
    spikes.push(spikeUp(300, FLOOR + 1.2));
    spikes.push(spikeUp(308, FLOOR + 1.2));
  },
);

// ─── 7 Void — purple dark, denser ───────────────────────────────────────────
const voidLv = makeLevel(
  "void",
  "Void",
  330,
  [
    { x: 0, w: 165, tint: "#8E7DE3" },
    { x: 165, w: 165, tint: "#3B1F3D" },
  ],
  (solids, spikes) => {
    append(solids, spikes, zigzag(12, 14, 4.0, 3.6, 3.5, 0.7));

    // Gap teeth
    for (let i = 0; i < 8; i++) {
      const x = 72 + i * 5.5;
      solids.push(block(x, FLOOR, 1.4, 4.8));
      solids.push(block(x + 2.4, CEIL - 4.6, 1.4, 4.6));
      spikes.push(spikeUp(x + 0.7, FLOOR + 4.8));
      spikes.push(spikeDown(x + 3.1, CEIL - 4.6));
    }

    // Floating death boxes
    for (let i = 0; i < 6; i++) {
      const x = 120 + i * 7;
      solids.push(block(x, 3.5 + (i % 2) * 2.5, 3, 1.2));
      spikes.push(spikeUp(x + 1.5, 3.5 + (i % 2) * 2.5 + 1.2));
      spikes.push(spikeDown(x + 1.5, 3.5 + (i % 2) * 2.5));
    }

    append(solids, spikes, zigzag(170, 12, 4.1, 4.4, 4.2));

    solids.push(block(225, FLOOR, 8, 1.0));
    solids.push(block(225, CEIL - 1.0, 8, 1.0));
    for (let i = 0; i < 6; i++) {
      spikes.push(spikeUp(227 + i * 1.2, FLOOR + 1.0, 0.28, 0.75));
      spikes.push(spikeDown(227.5 + i * 1.2, CEIL - 1.0, 0.28, 0.75));
    }

    append(solids, spikes, zigzag(245, 10, 4.0, 4.6, 4.5));
    solids.push(block(290, FLOOR, 28, 1.5));
    solids.push(block(295, CEIL - 2.5, 4, 2.5));
    spikes.push(spikeUp(300, FLOOR + 1.5));
    spikes.push(spikeDown(300, CEIL - 2.5));
    spikes.push(spikeUp(315, FLOOR + 1.5));
  },
);

// ─── 8 Pulse Rush — faster pattern density ──────────────────────────────────
const pulseRush = makeLevel(
  "pulse-rush",
  "Pulse Rush",
  340,
  [
    { x: 0, w: 170, tint: "#5FD9C6" },
    { x: 170, w: 170, tint: "#F2A65A" },
  ],
  (solids, spikes) => {
    // Rapid early zig
    append(solids, spikes, zigzag(12, 16, 3.8, 3.2, 3.1, 0.6));

    // Wave of low spikes
    for (let i = 0; i < 20; i++) {
      spikes.push(spikeUp(76 + i * 1.8, FLOOR, 0.26, 0.6));
    }
    solids.push(block(76, CEIL - 3.5, 40, 3.5));
    for (let i = 0; i < 8; i++) spikes.push(spikeDown(80 + i * 4.5, CEIL - 3.5));

    append(solids, spikes, zigzag(125, 14, 3.9, 4.0, 3.9));

    // Alternating tunnels
    for (let seg = 0; seg < 4; seg++) {
      const base = 185 + seg * 22;
      solids.push(block(base, FLOOR, 18, 1.6 + seg * 0.15));
      solids.push(block(base, CEIL - (1.7 + seg * 0.15), 18, 1.7 + seg * 0.15));
      for (let i = 0; i < 4; i++) {
        if (i % 2 === 0) spikes.push(spikeUp(base + 3 + i * 3.5, FLOOR + 1.6 + seg * 0.15));
        else spikes.push(spikeDown(base + 3 + i * 3.5, CEIL - (1.7 + seg * 0.15)));
      }
    }

    append(solids, spikes, zigzag(280, 8, 3.8, 4.3, 4.2));
    solids.push(block(315, FLOOR, 18, 1.2));
    spikes.push(spikeUp(322, FLOOR + 1.2));
    spikes.push(spikeUp(330, FLOOR + 1.2));
  },
);

// ─── 9 Crimson — hard late-game ─────────────────────────────────────────────
const crimson = makeLevel(
  "crimson",
  "Crimson",
  350,
  [
    { x: 0, w: 175, tint: "#E85D75" },
    { x: 175, w: 175, tint: "#8E7DE3" },
  ],
  (solids, spikes) => {
    append(solids, spikes, zigzag(12, 12, 3.7, 3.8, 3.7, 0.72));

    // Needle corridor
    solids.push(block(60, FLOOR, 50, 2.4));
    solids.push(block(60, CEIL - 2.6, 50, 2.6));
    for (let i = 0; i < 16; i++) {
      const x = 64 + i * 2.8;
      if (i % 2 === 0) {
        solids.push(block(x, FLOOR + 2.4, 1.2, 1.1));
        spikes.push(spikeUp(x + 0.6, FLOOR + 3.5, 0.26, 0.55));
      } else {
        solids.push(block(x, CEIL - 2.6 - 1.15, 1.2, 1.15));
        spikes.push(spikeDown(x + 0.6, CEIL - 2.6 - 1.15, 0.26, 0.55));
      }
    }

    // Chaos pillars
    for (let i = 0; i < 14; i++) {
      const x = 118 + i * 4.0;
      const h = 4.0 + (i % 5) * 0.35;
      if (i % 2 === 0) {
        solids.push(block(x, FLOOR, 1.35, h));
        spikes.push(spikeUp(x + 0.67, FLOOR + h, 0.28, 0.7));
      } else {
        solids.push(block(x, CEIL - h, 1.35, h));
        spikes.push(spikeDown(x + 0.67, CEIL - h, 0.28, 0.7));
      }
    }

    // Triple squeeze
    for (let i = 0; i < 6; i++) {
      const x = 180 + i * 5.5;
      solids.push(block(x, FLOOR, 1.5, 5.0));
      solids.push(block(x + 2.2, CEIL - 4.8, 1.5, 4.8));
      spikes.push(spikeUp(x + 0.75, FLOOR + 5.0));
      spikes.push(spikeDown(x + 2.95, CEIL - 4.8));
    }

    append(solids, spikes, zigzag(220, 12, 3.9, 4.5, 4.4, 0.7));

    solids.push(block(275, FLOOR, 50, 1.8));
    solids.push(block(275, CEIL - 2.0, 50, 2.0));
    for (let i = 0; i < 12; i++) {
      spikes.push(spikeUp(280 + i * 3.5, FLOOR + 1.8, 0.3, 0.7));
      spikes.push(spikeDown(281.5 + i * 3.5, CEIL - 2.0, 0.3, 0.7));
    }
  },
);

// ─── 10 Apex — finale marathon ──────────────────────────────────────────────
const apex = makeLevel(
  "apex",
  "Apex",
  380,
  [
    { x: 0, w: 120, tint: "#5FD9C6" },
    { x: 120, w: 130, tint: "#FFE9A8" },
    { x: 250, w: 130, tint: "#E85D75" },
  ],
  (solids, spikes) => {
    // Soft open then ramp
    solids.push(block(18, FLOOR, 5, 1.2));
    solids.push(block(30, FLOOR, 4, 1.8));
    solids.push(block(42, CEIL - 2.0, 4, 2.0));
    spikes.push(spikeUp(22, FLOOR + 1.2));
    spikes.push(spikeUp(34, FLOOR + 1.8));
    spikes.push(spikeDown(46, CEIL - 2.0));

    append(solids, spikes, zigzag(55, 10, 4.2, 3.4, 3.3));

    // Island chain
    for (let i = 0; i < 8; i++) {
      const x = 100 + i * 7.5;
      const y = 3.2 + (i % 4) * 1.6;
      solids.push(block(x, y, 4.5, 0.8));
      spikes.push(spikeUp(x + 1.2, y + 0.8));
      spikes.push(spikeUp(x + 3.2, y + 0.8));
      spikes.push(spikeDown(x + 2.2, y));
    }

    append(solids, spikes, zigzag(165, 12, 3.9, 4.2, 4.1, 0.7));

    // Gauntlet teeth
    for (let i = 0; i < 10; i++) {
      const x = 215 + i * 4.5;
      solids.push(block(x, FLOOR, 1.4, 4.6 + (i % 3) * 0.25));
      solids.push(block(x + 2.0, CEIL - (4.4 + (i % 3) * 0.25), 1.4, 4.4 + (i % 3) * 0.25));
      spikes.push(spikeUp(x + 0.7, FLOOR + 4.6 + (i % 3) * 0.25));
      spikes.push(spikeDown(x + 2.7, CEIL - (4.4 + (i % 3) * 0.25)));
    }

    // Final tunnel of death
    solids.push(block(270, FLOOR, 70, 1.9));
    solids.push(block(270, CEIL - 2.1, 70, 2.1));
    for (let i = 0; i < 14; i++) {
      const x = 275 + i * 4.2;
      if (i % 2 === 0) {
        solids.push(block(x, FLOOR + 1.9, 1.8, 1.5));
        spikes.push(spikeUp(x + 0.9, FLOOR + 3.4));
      } else {
        solids.push(block(x, CEIL - 2.1 - 1.6, 1.8, 1.6));
        spikes.push(spikeDown(x + 0.9, CEIL - 2.1 - 1.6));
      }
    }

    // Apex finish
    solids.push(block(345, FLOOR, 2, 4.5));
    solids.push(block(352, CEIL - 4.5, 2, 4.5));
    solids.push(block(360, FLOOR, 12, 1.3));
    spikes.push(spikeUp(348, FLOOR + 4.5));
    spikes.push(spikeDown(355, CEIL - 4.5));
    spikes.push(spikeUp(366, FLOOR + 1.3));
    spikes.push(spikeUp(372, FLOOR + 1.3));
  },
);

export const LEVELS: LevelDef[] = [
  pulse,
  zigzagLv,
  storm,
  neon,
  ember,
  glacier,
  voidLv,
  pulseRush,
  crimson,
  apex,
];

export function getLevel(index: number): LevelDef {
  const i = ((index % LEVELS.length) + LEVELS.length) % LEVELS.length;
  return LEVELS[i]!;
}

export function levelCount(): number {
  return LEVELS.length;
}
