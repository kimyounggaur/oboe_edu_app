import type { FingeringId } from '../data/fingerings';

/** public/hands3d/stage.js 가 돌려주는 무대(앱이 쓰는 것만) */
export interface Move { readonly from: FingeringId; readonly to: FingeringId; readonly time: number; readonly settle: number }
export interface Stage {
  readonly state: { readonly at: FingeringId | null; readonly note: FingeringId | null; readonly next: FingeringId | null; readonly move: Move | null; readonly whole: boolean };
  setNote(id: FingeringId, options?: { instant?: boolean; from?: FingeringId | null }): void;
  setView(name: string, options?: { instant?: boolean }): void;
  setSpeed(speed: number): void;
  setChanged(keys: readonly string[], options?: { keep?: boolean }): void;
  setGhost(on: boolean): void;
  zoomBy(factor: number): void;
  setShift(x: number, y: number): void;
  learnRest(): Promise<void>;
  dispose(): void;
}
export interface StageHooks {
  onOrbit?: () => void;
  onProgress?: (x: number) => void;
  onMove?: (move: Move) => void;
  onHurry?: (move: Pick<Move, 'to' | 'settle'>) => void;
  onArrive?: (id: FingeringId) => void;
  still?: boolean;
}
export type CreateStage = (canvas: HTMLCanvasElement, hooks: StageHooks) => Promise<Stage>;
