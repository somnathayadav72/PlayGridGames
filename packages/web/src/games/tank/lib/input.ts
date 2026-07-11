export type TankKeys = {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  fire: boolean;
};

/** Optional mobile stick overrides (null = use keys only). */
export type StickState = {
  throttle: number;
  turn: number;
} | null;

export function emptyTankKeys(): TankKeys {
  return { up: false, down: false, left: false, right: false, fire: false };
}

export function throttleFromKeys(k: TankKeys): number {
  let t = 0;
  if (k.up) t += 1;
  if (k.down) t -= 1;
  return t;
}

export function turnFromKeys(k: TankKeys): number {
  let t = 0;
  if (k.left) t -= 1;
  if (k.right) t += 1;
  return t;
}

/** Merge keyboard + mobile stick (stick wins when active). */
export function mergeDrive(
  keys: TankKeys,
  stick: StickState,
): { throttle: number; turn: number; fire: boolean } {
  if (stick) {
    return {
      throttle: stick.throttle,
      turn: stick.turn,
      fire: keys.fire,
    };
  }
  return {
    throttle: throttleFromKeys(keys),
    turn: turnFromKeys(keys),
    fire: keys.fire,
  };
}
