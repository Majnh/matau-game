import { BUY_IN_AMOUNTS, vnd } from "../contracts/playing";
import type { BilingualText, GameManifest } from "../contracts";
import { recommendations, seconds, text } from "../contracts/game-config";

export function pointGame(
  slug: string,
  title: BilingualText,
  maxPlayers: number,
  colors: string[],
  rules: BilingualText[],
  option: string,
  label: BilingualText,
  recommended: (n: number) => { turnSeconds: number; unit?: number; buyIn?: number; [k: string]: number | boolean | undefined }
): GameManifest {
  const normRec = (n: number): Record<string, number | boolean> => {
    const raw = recommended(n);
    const clean: Record<string, number | boolean> = {
      buyIn: Number(raw.buyIn ?? 100),
      unit: 1,
      turnSeconds: raw.turnSeconds,
    };
    for (const [k, v] of Object.entries(raw)) {
      if (k !== "unit" && v !== undefined) clean[k] = v;
    }
    return clean;
  };

  return {
    slug,
    title,
    tagline: rules[0]!,
    quickRules: rules,
    pointTable: true,
    minPlayers: 3,
    maxPlayers,
    family: "press-your-luck",
    estimatedMinutes: [2, 10],
    difficulty: 2,
    theme: {
      id: slug,
      surfaceStyle: "arcane-felt",
      ambientParticle: "gold-dust",
      tablePrimaryHex: colors[0]!,
      tableSecondaryHex: colors[1]!,
      accentGlowHex: colors[2]!,
      cardBackAccentHex: colors[3]!,
    },
    settingsSchema: [
      {
        type: "select",
        key: "buyIn",
        label: text("Tiền vốn vào bàn", "Starting stack"),
        defaultValue: 100,
        description: text(
          "Mệnh giá 1 ăn 1 (không quy đổi). Có thể lấy thêm vào sổ bất cứ lúc nào.",
          "1:1 direct chip value. Top-ups are recorded in the table ledger."
        ),
        options: BUY_IN_AMOUNTS.map((value) => ({
          value,
          label: text(vnd(value), vnd(value)),
        })),
      },
      {
        type: "select",
        key: "unit",
        label: text("Mệnh giá điểm", "Base unit"),
        defaultValue: 1,
        description: text("Mặc định 1 điểm = 1 tiền cho dễ tính", "Default 1 point = 1 chip"),
        options: [1, 5, 10, 50, 100].map((value) => ({
          value,
          label: text(vnd(value), vnd(value)),
        })),
      },
      {
        type: "select",
        key: "turnSeconds",
        label: text("Thời gian lượt", "Turn timer"),
        defaultValue: 25,
        description: text("Giây mỗi thao tác", "Seconds per move"),
        options: [15, 25, 40].map(seconds),
      },
      { type: "boolean", key: option, label, description: label, defaultValue: true },
    ],
    recommendationsByPlayerCount: recommendations(normRec, (cfg, n) =>
      text(
        `${n} người · Vốn ${cfg.buyIn} · ${cfg.turnSeconds}s · ${cfg[option] ? "Bật " : "Tắt "}${label.vi}`,
        `${n} players · Stack ${cfg.buyIn} · ${cfg.turnSeconds}s · ${label.en}${cfg[option] ? " on" : " off"}`
      )
    ).filter((r) => r.playerCount <= maxPlayers),
  };
}
