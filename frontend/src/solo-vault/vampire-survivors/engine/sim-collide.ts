import { VS_STAGE_MAP, cartTracks } from "../data/catalog-stages";
import { down, nearest } from "./party";
import { openPicker } from "./picker";
import { grantAmulet } from "./drops";
import { earn, heal, arcanaDue } from "./upgrades";
import { blast, kill } from "./combat";
import { touches } from "./projectile-motion";
export { stepProjectiles } from "./projectile-motion";
import { applyLevelUpOption, recomputeStats, rollTreasureChest } from "./sim-progression";
import type { VsSimState } from "./sim-types";
import { condenseRedGems, dropTorchLoot, spawnDamagePopup, spawnPickup } from "./sim-waves";
import { xpRequired } from "./stats";

export function stepCollisions(s: VsSimState): void {
  if (s.stageKey === "dairy_plant") {
    for (const y of cartTracks) {
      const x = ((s.runTime * 320) % 2400) - 1200;
      for (const player of s.players) {
        if (player.status==="COFFIN") continue;
        s.player=player;
        if (Math.abs(player.y-y)<25 && Math.abs(player.x-x)<32 && player.invulnTimer<=0) {
          player.x+=40;
          player.invulnTimer=0.25;
        }
      }
      if (s.ticks % 6 === 0) blast(s, x, y, 28, 80);
    }
  }
  if (s.modal !== "NONE") return;
  const pPool = s.pools.projectiles;
  const ePool = s.pools.enemies;

  for (let i = pPool.size - 1; i >= 0; i--) {
    const p = pPool.items[pPool.ids[i]!]!;
    s.player=s.players[p.owner]!;
    if (p.age < 0 || (p.damageUntil !== undefined && p.age >= p.damageUntil)) continue;
    for (let t = 0; t < s.lightSources.length; t++) {
      const l = s.lightSources[t]!;
      if (l.active && touches(p, l.x, l.y, 16)) {
        l.active = false;
        dropTorchLoot(s, l.x, l.y);
      }
    }
    const rx = p.beam ? s.viewW / 2 + 48 : p.radius + 48,
      ry = p.beam ? s.viewH / 2 + 48 : p.radius + 48;
    const n = s.grid.queryRect(p.x - rx, p.y - ry, p.x + rx, p.y + ry, s.queryBuf);
    for (let j = 0; j < n && p.pierce > 0; j++) {
      const eId = s.queryBuf[j]!;
      const e = ePool.items[eId]!;
      if (!e.active || !touches(p, e.x, e.y, e.radius)) continue;
      const clock = p.kind === "clock_lancet" || p.kind === "infinite_corridor";
      if (
        clock ||
        (s.arcanas.includes(14) && /magic_wand|holy_wand|runetracer|no_future/.test(p.kind) && s.gameplayRng() < 0.15)
      ) {
        if (!e.frozen && s.arcanas.includes(12)) blast(s, e.x, e.y, 65, 25);
        e.frozen = 2.5;
        if (clock || !e.active) continue;
      }
      if (e.hitCd > 0) continue;
      if (p.kind === "mannajja") e.slow = 3;
      if (p.kind === "bone") {
        p.vx *= -1;
        p.vy *= -1;
      }
      const crit = p.critChance > 0 && s.gameplayRng() < p.critChance;
      const dmg = Math.max(1, Math.round(p.damage * (crit ? p.critMult : 1)));
      e.hp -= dmg;
      e.flashTimer = 0.1;
      e.hitCd = 0.16;
      const kb = e.isBoss || e.isRedDeath ? 18 : 115;
      const ang = Math.atan2(e.y - s.player.y, e.x - s.player.x);
      e.knockX = Math.cos(ang) * kb;
      e.knockY = Math.sin(ang) * kb;
      const wSlot = s.weapons.find((w) => w.key === p.weaponKey);
      if (wSlot) wSlot.totalDamage += dmg;
      if (p.healOnHit > 0) heal(s, p.healOnHit);
      spawnDamagePopup(s, e.x, e.y, dmg, crit ? "crit" : "normal");
      s.events.onHit?.(crit);
      p.pierce--;
      if (e.hp <= 0) kill(s, e, true, p.kind === "vicious_hunger");
      if (s.modal !== "NONE") return;
    }
  }

  for(const player of s.players) {
    if(player.status==="COFFIN") continue;
    s.player=player;
    touchPlayer(s);
    if(s.modal!=="NONE") break;
  }
}

function touchPlayer(s:VsSimState) {
  const ePool=s.pools.enemies;
  if (s.player.invulnTimer <= 0) {
    const n = s.grid.queryRect(s.player.x - 42, s.player.y - 42, s.player.x + 42, s.player.y + 42, s.queryBuf);
    for (let j = 0; j < n; j++) {
      const e = ePool.items[s.queryBuf[j]!]!;
      if (!e.active) continue;
      if (Math.hypot(e.x - s.player.x, e.y - s.player.y) > e.radius + 9.5) continue;
      if (e.frozen || (s.freezeTimer > 0 && !e.isRedDeath)) continue;
      const shroud = s.weapons.some((w) => w.key === "crimson_shroud");
      if (s.shield > 0) {
        s.shield--;
        s.player.invulnTimer = 0.6;
        if (shroud) blast(s, s.camX, s.camY, 130, Math.max(50, e.maxHp * 0.01));
        return;
      }
      const raw = Math.min(shroud ? 10 : Infinity, Math.max(1, Math.round(e.damage - s.stats.armor)));
      if (s.arcanas.includes(9) || s.arcanas.includes(19))
        blast(s, s.camX, s.camY, 90, 30 + s.stats.armor * 10, undefined, s.arcanas.includes(9));
      if (s.modal !== "NONE") return;
      s.player.hp -= raw;
      s.player.invulnTimer = 0.25;
      s.events.onHurt?.();
      s.events.onTrauma?.(0.35);
      if (s.player.hp <= 0) {
        if (s.revivalsUsed < s.stats.revival) {
          s.revivalsUsed++;
          recomputeStats(s);
          s.player.hp = Math.round(s.player.maxHp * 0.5);
          s.player.invulnTimer = 2.0;
          s.revivalWaveTimer = 0.6;
          s.revivalWaveX = s.player.x;
          s.revivalWaveY = s.player.y;
          s.events.onRevival?.();
          s.events.onTrauma?.(0.75);
        } else {
          s.player.hp = 0;
          s.killedBy = e.kind;
          if (s.players.length>1) { down(s); return; }
          s.modal = s.runTime >= VS_STAGE_MAP[s.stageKey]!.timeLimitSec ? "VICTORY" : "GAME_OVER";
        }
      }
      break;
    }
  }
}

export function stepProgress(s: VsSimState, dt: number): void {
  if (arcanaDue(s)) {
    s.activePickerSlot=0;s.pickerTicks=0;
    s.modal = "ARCANA";
    return;
  }
  const pkPool = s.pools.pickups;


  for (let i = pkPool.size - 1; i >= 0; i--) {
    const id = pkPool.ids[i]!;
    const pk = pkPool.items[id]!;
    if (pk.kind === "coffin") continue;
    s.player=nearest(s,pk.x,pk.y);
    const magnetR=64*s.stats.magnet;
    const dx = s.player.x - pk.x;
    const dy = s.player.y - pk.y;
    const dist = Math.hypot(dx, dy);
    const isGem = pk.kind === "gem_blue" || pk.kind === "gem_green" || pk.kind === "gem_red";
    if (!pk.magnetized && (isGem || pk.kind === "coin_gold") && dist < magnetR) {
      pk.magnetized = true;
      pk.hopTimer = 0.1;
    }
    if (pk.magnetized) {
      if (pk.hopTimer > 0) {
        pk.hopTimer -= dt;
        pk.x -= (dx / (dist || 1)) * 120 * dt;
        pk.y -= (dy / (dist || 1)) * 120 * dt;
      } else {
        pk.x += (dx / (dist || 1)) * 460 * dt;
        pk.y += (dy / (dist || 1)) * 460 * dt;
      }
    }
    if (dist < 22) {
      if(pk.kind==="floor_item" && s.passives.length>=s.maxSlots &&
        !s.passives.some(item=>item.key===pk.itemKey))continue;
      if (pk.kind !== "floor_item" && !s.discoveredItems.includes(pk.kind)) s.discoveredItems.push(pk.kind);
      pk.active = false;
      pkPool.release(id);
      if (isGem) {
        if (s.arcanas.includes(0)) blast(s, s.camX, s.camY, 160, 15 + pk.xpValue * 5);
        else s.xp += pk.xpValue * s.stats.growth;
        s.events.onGem?.();
      } else if (pk.kind === "coin_gold") {
        earn(s, Math.max(1, pk.goldValue), true);
        s.events.onCoin?.();
      } else if (pk.kind === "pickup_chicken") {
        heal(s, 30);
        spawnDamagePopup(s, s.player.x, s.player.y, 30, "heal");
      } else if (pk.kind === "pickup_vacuum") {
        for (let k = 0; k < pkPool.size; k++) {
          const g = pkPool.items[pkPool.ids[k]!]!;
          if (g.kind.startsWith("gem_")) g.magnetized = true;
        }
        s.events.onGem?.();
      } else if (pk.kind === "pickup_clock") {
        s.freezeTimer = 10;
        if (s.arcanas.includes(12)) blast(s, s.camX, s.camY, s.viewW, 35);
        s.events.onOrologion?.();
      } else if (pk.kind === "pickup_rosary") {
        s.rosaryFlashTimer = 0.35;
        s.events.onRosary?.();
        s.events.onTrauma?.(0.6);
        const ePool = s.pools.enemies;
        for (let k = ePool.size - 1; k >= 0; k--) {
          const eId = ePool.ids[k]!;
          const e = ePool.items[eId]!;
          if (
            !e.isBoss &&
            !e.isRedDeath &&
            Math.abs(e.x - s.camX) < s.viewW * 0.55 &&
            Math.abs(e.y - s.camY) < s.viewH * 0.55
          ) {
            e.active = false;
            ePool.release(eId);
            s.kills++;
            s.enemyKills[e.kind] = (s.enemyKills[e.kind] ?? 0) + 1;
          }
        }
      } else if (pk.kind === "floor_item" && pk.itemKey) {
        applyLevelUpOption(s, { kind: "passive", key: pk.itemKey, nextLevel: 1, isNew: true });
        const mIdx = s.markers.findIndex((m) => m.kind === "floor_item" && m.label === pk.itemKey);
        if (mIdx >= 0) s.markers.splice(mIdx, 1);
        s.events.onLevelUp?.();
      } else if (pk.kind==="pickup_amulet") grantAmulet(s);
      else if (pk.kind === "chest") {
        if (s.modal !== "NONE") return;
        rollTreasureChest(s);
        return;
      }
    }
  }
  if (s.modal !== "NONE") return;
  condenseRedGems(s);
  while (s.xp >= s.nextXp) {
    s.xp -= s.nextXp;
    s.level++;
    s.nextXp = xpRequired(s.level);
    s.pendingLevelUps++;
    s.xpFullFlash = 0.4;
    for(const player of s.players){s.player=player;recomputeStats(s)}
  }
  if(s.pendingLevelUps>0 && s.modal==="NONE") openPicker(s);
}
