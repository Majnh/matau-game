export const FIXED_DT = 1 / 60;
export interface ClockState {
  modal: string;
  ticks: number;
  runTime: number;
  modifiers: { hurry: boolean };
}
type Phase<S, I> = (state: S, inputs: I, dt: number) => void;
export type Systems<S, I> = Record<
  "ui" | "waves" | "move" | "status" | "fire" | "projectiles" | "steer" | "collide" | "progress",
  Phase<S, I>
>;

export function createStep<S extends ClockState, I>(systems: Systems<S, I>) {
  return function step(state: S, inputs: I, dt = FIXED_DT) {
    if (dt !== FIXED_DT) throw new RangeError("Fixed timestep required");
    if (state.modal !== "NONE") {
      systems.ui(state, inputs, dt);
      return;
    }
    state.ticks += state.modifiers.hurry ? 2 : 1;
    state.runTime = state.ticks / 60;
    systems.waves(state, inputs, dt);
    if (state.modal !== "NONE") return;
    systems.move(state, inputs, dt);
    systems.status(state, inputs, dt);
    systems.fire(state, inputs, dt);
    systems.projectiles(state, inputs, dt);
    if (state.modal !== "NONE") return;
    systems.steer(state, inputs, dt);
    systems.collide(state, inputs, dt);
    if (state.modal !== "NONE") return;
    systems.progress(state, inputs, dt);
  };
}
