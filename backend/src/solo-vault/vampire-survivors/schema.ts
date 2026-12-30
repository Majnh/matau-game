import { z } from "zod";
import type { VsPowerUpKey, VsSaveCommand } from "../../contracts/vampire-survivors";
import { powerUps } from "./catalog-powerups";

const id = z
  .string()
  .regex(/^[a-zA-Z][a-zA-Z0-9_-]{0,63}$/)
  .refine((k) => !Object.hasOwn(Object.prototype, k));
const count = z.number().int().min(0).max(2147483647);
const value = z.number().finite().nonnegative();
const flag = z.boolean();
const volume = count.max(100);
const prefs = z
  .object({
    bgmVolume: volume,
    sfxVolume: volume,
    damageNumbers: flag,
    screenShake: flag,
    showJoystick: flag,
    language: z.enum(["vi", "en"]),
  })
  .strict()
  .partial();
export const summary = z
  .object({
    stageKey: id,
    charKey: id,
    mode: z.enum(["solo", "coop"]),
    victory: flag,
    survivedSeconds: value,
    levelReached: count.min(1),
    goldEarned: count,
    kills: count,
    healed: value,
    weapons: z.array(
      z
        .object({
          key: id,
          level: count.min(1),
          totalDamage: value,
          dps: value,
          heldSeconds: value,
        })
        .strict(),
    ),
    enemyKills: z.record(id, count),
    killedBy: id.optional(),
    discoveredItems: z.array(id),
    openedCoffins: z.array(id),
    evolved: flag.optional(),
    curse: value.optional(),
    defeatedRedDeath: flag.optional(),
    modifiers: z
      .object({ hyper: flag, hurry: flag, arcanas: flag, inverse: flag, endless: flag, limitBreak: flag })
      .strict(),
  })
  .strict()
  .refine((s) => Object.values(s.enemyKills).reduce((a, b) => a + b, 0) === s.kills);
const command: z.ZodType<VsSaveCommand> = z.discriminatedUnion("type", [
  z
    .object({ type: z.literal("buyPowerUp"), key: z.enum(Object.keys(powerUps) as [VsPowerUpKey, ...VsPowerUpKey[]]) })
    .strict(),
  z.object({ type: z.literal("refundPowerUps") }).strict(),
  z.object({ type: z.literal("buyCharacter"), charKey: id }).strict(),
  z.object({ type: z.literal("toggleSeal"), itemKey: id }).strict(),
  z.object({ type: z.literal("updatePrefs"), prefs }).strict(),
  z.object({ type: z.literal("submitRun"), summary }).strict(),
  z.object({ type: z.literal("masterUnlock"), enabled: flag }).strict(),
]);
export const action = z.object({ revision: z.number().int().nonnegative().safe(), command }).strict();
