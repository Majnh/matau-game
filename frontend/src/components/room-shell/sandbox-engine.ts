import type { GameManifest, RoomCommand, RoomPublicState } from "../../contracts";
import { AVATAR_CATALOG } from "../../themes/master-theme";
import { csprngUint32, generateHexSeed } from "../../utils/crypto-id";
import { computeSettingsForManifest, createDemoSettlement } from "./sandbox-settlement";

interface SandboxPeer {
  playerId: string;
  guestToken: string;
  displayName: string;
  avatarId: string;
  previousSeat?: number;
  sessionScore: number;
  banned?: boolean;
  connected: boolean;
}

interface SandboxRoomStore {
  state: RoomPublicState;
  overrides: Record<string, boolean | number | string>;
  peers: Record<string, SandboxPeer>;
}

const memoryRooms = new Map<string, SandboxRoomStore>();
const BOT_NAMES = ["Bot Cáo Bạc", "Bot Át Bích", "Bot Phán Quan", "Bot Thợ Mỏ", "Bot Rồng Tím", "Bot Xúc Xắc"];

export class LocalSandboxBus {
  private channel: BroadcastChannel | null = null;
  private listeners = new Set<() => void>();

  constructor(readonly roomCode: string, private catalog: readonly GameManifest[], initialSlug: string) {
    if (!memoryRooms.has(roomCode)) {
      const manifest = catalog.find((g) => g.slug === initialSlug) ?? catalog[0]!;
      const { settings, recommendation } = computeSettingsForManifest(manifest, 3);
      memoryRooms.set(roomCode, {
        overrides: {},
        peers: {},
        state: {
          roomCode,
          isLocked: false,
          isPublicListed: false,
          phase: "WAITING",
          selectedGameSlug: manifest.slug,
          manifest,
          recommendation,
          activeGameSettings: settings,
          seats: [],
          spectatorCount: 0,
          pendingRejoinRequests: [],
          turnDeadlineEpochMs: null,
          matchId: null,
          publicSeedHash: null,
          gameView: null,
          settlement: null,
        },
      });
    }
    if (typeof BroadcastChannel !== "undefined") {
      this.channel = new BroadcastChannel(`matau_sandbox_${roomCode}`);
      this.channel.onmessage = (ev: MessageEvent<{ store?: SandboxRoomStore }>) => {
        if (ev.data?.store) {
          memoryRooms.set(this.roomCode, ev.data.store);
          this.notify();
        }
      };
    }
  }

  subscribe(fn: () => void) {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }

  private notify(broadcast = false) {
    const store = memoryRooms.get(this.roomCode);
    if (broadcast && store && this.channel) this.channel.postMessage({ store });
    this.listeners.forEach((fn) => fn());
  }

  getSnapshot(guestToken: string): { playerId: string; isPending: boolean; state: RoomPublicState } {
    const store = memoryRooms.get(this.roomCode)!;
    const peer = store.peers[guestToken];
    const playerId = peer?.playerId ?? `p_${guestToken.slice(0, 12)}`;
    const isPending = store.state.pendingRejoinRequests.some((r) => r.previousPlayerId === playerId);
    return { playerId, isPending, state: structuredClone(store.state) };
  }

  dispatch(guestToken: string, cmd: RoomCommand) {
    const store = memoryRooms.get(this.roomCode)!;
    const st = store.state;
    const manifest = this.catalog.find((g) => g.slug === st.selectedGameSlug) ?? this.catalog[0]!;
    let peer = store.peers[guestToken];

    if (cmd.type === "join") {
      if (peer?.banned || (st.isLocked && !peer)) return;
      if (!peer) {
        peer = {
          playerId: `p_${guestToken.slice(-10)}`,
          guestToken,
          displayName: cmd.displayName,
          avatarId: cmd.avatarId,
          sessionScore: 0,
          connected: true,
        };
        store.peers[guestToken] = peer;
      } else {
        peer.displayName = cmd.displayName;
        peer.avatarId = cmd.avatarId;
        peer.connected = true;
      }
      const existingSeat = st.seats.find((s) => s.playerId === peer!.playerId);
      if (!existingSeat && peer.previousSeat !== undefined && st.seats.length > 0) {
        if (!st.pendingRejoinRequests.some((r) => r.previousPlayerId === peer!.playerId)) {
          st.pendingRejoinRequests.push({
            requestId: `req_${generateHexSeed(4)}`,
            previousPlayerId: peer.playerId,
            requestedName: peer.displayName,
            previousSeatIndex: peer.previousSeat,
            requestedAt: Date.now(),
          });
        }
      } else if (!existingSeat && !cmd.spectator && st.seats.length < 8 && st.phase === "WAITING") {
        const seatIdx = Array.from({ length: 8 }, (_, i) => i).find((i) => !st.seats.some((s) => s.seatIndex === i)) ?? 0;
        peer.previousSeat = seatIdx;
        st.seats.push({
          seatIndex: seatIdx,
          playerId: peer.playerId,
          displayName: peer.displayName,
          avatarId: peer.avatarId,
          isHost: st.seats.length === 0,
          isReady: true,
          status: "CONNECTED",
          sessionScore: peer.sessionScore,
          consecutiveTimeouts: 0,
        });
        st.seats.sort((a, b) => a.seatIndex - b.seatIndex);
      }
    } else if (peer) {
      this.applyAuthenticatedCommand(store, peer, manifest, cmd);
    }

    const activeManifest = this.catalog.find((g) => g.slug === st.selectedGameSlug) ?? manifest;
    st.manifest = activeManifest;
    const calc = computeSettingsForManifest(activeManifest, st.seats.length, store.overrides);
    st.activeGameSettings = calc.settings;
    st.recommendation = calc.recommendation;
    st.spectatorCount = Object.values(store.peers).filter(
      (p) => p.connected && !st.seats.some((s) => s.playerId === p.playerId) &&
        !st.pendingRejoinRequests.some((r) => r.previousPlayerId === p.playerId)
    ).length;
    this.notify(true);
  }

  private applyAuthenticatedCommand(store: SandboxRoomStore, peer: SandboxPeer, manifest: GameManifest, cmd: RoomCommand) {
    const st = store.state;
    const mySeat = st.seats.find((s) => s.playerId === peer.playerId);
    if (cmd.type === "leave") {
      peer.connected = false;
      if (mySeat) {
        st.seats = st.seats.filter((s) => s.playerId !== peer.playerId);
        if (mySeat.isHost && st.seats[0]) st.seats[0].isHost = true;
      }
    } else if (cmd.type === "rename" && mySeat && st.phase === "WAITING") {
      mySeat.displayName = peer.displayName = cmd.displayName;
      mySeat.avatarId = peer.avatarId = cmd.avatarId;
    } else if (mySeat?.isHost) {
      if (cmd.type === "lock") st.isLocked = cmd.locked;
      if (cmd.type === "select" && st.phase === "WAITING") {
        const nextM = this.catalog.find((g) => g.slug === cmd.slug) ?? manifest;
        st.selectedGameSlug = nextM.slug;
        st.manifest = nextM;
        store.overrides = {};
      }
      if (cmd.type === "settings" && st.phase === "WAITING") store.overrides = { ...store.overrides, ...cmd.patch };
      if (cmd.type === "recommend") store.overrides = {};
      if (cmd.type === "kick" || cmd.type === "ban") {
        st.seats = st.seats.filter((s) => s.playerId !== cmd.playerId);
        const tp = Object.values(store.peers).find((p) => p.playerId === cmd.playerId);
        if (tp && cmd.type === "ban") tp.banned = true;
      }
      if (cmd.type === "review") {
        const req = st.pendingRejoinRequests.find((r) => r.requestId === cmd.requestId);
        st.pendingRejoinRequests = st.pendingRejoinRequests.filter((r) => r.requestId !== cmd.requestId);
        if (req && cmd.decision === "seat" && st.seats.length < 8) {
          const idx = !st.seats.some((s) => s.seatIndex === req.previousSeatIndex)
            ? req.previousSeatIndex
            : (Array.from({ length: 8 }, (_, i) => i).find((i) => !st.seats.some((s) => s.seatIndex === i)) ?? 0);
          const rp = Object.values(store.peers).find((p) => p.playerId === req.previousPlayerId);
          st.seats.push({
            seatIndex: idx, playerId: req.previousPlayerId, displayName: req.requestedName,
            avatarId: rp?.avatarId ?? "ember-fox", isHost: false, isReady: true, status: "CONNECTED",
            sessionScore: rp?.sessionScore ?? 0, consecutiveTimeouts: 0,
          });
          st.seats.sort((a, b) => a.seatIndex - b.seatIndex);
        }
      }
      if (cmd.type === "start" && st.seats.length >= manifest.minPlayers) {
        st.phase = "IN_MATCH";
        st.matchId = `m_${generateHexSeed(6)}`;
        st.publicSeedHash = generateHexSeed(32);
        st.turnDeadlineEpochMs = Date.now() + 25000;
      }
      if (cmd.type === "waiting") {
        st.phase = "WAITING";
        st.settlement = null;
        st.turnDeadlineEpochMs = null;
      }
    }
  }

  addBot() {
    const store = memoryRooms.get(this.roomCode)!;
    const st = store.state;
    if (st.seats.length >= 8 || st.phase !== "WAITING") return;
    const seatIdx = Array.from({ length: 8 }, (_, i) => i).find((i) => !st.seats.some((s) => s.seatIndex === i)) ?? 0;
    const av = AVATAR_CATALOG[(seatIdx + 3) % AVATAR_CATALOG.length]!;
    st.seats.push({
      seatIndex: seatIdx, playerId: `bot_${generateHexSeed(4)}`,
      displayName: BOT_NAMES[csprngUint32() % BOT_NAMES.length] ?? "Bot MaTau",
      avatarId: av.id, isHost: false, isReady: true, status: "BOT", sessionScore: 0, consecutiveTimeouts: 0,
    });
    st.seats.sort((a, b) => a.seatIndex - b.seatIndex);
    const activeManifest = this.catalog.find((g) => g.slug === st.selectedGameSlug) ?? this.catalog[0]!;
    const calc = computeSettingsForManifest(activeManifest, st.seats.length, store.overrides);
    st.activeGameSettings = calc.settings;
    st.recommendation = calc.recommendation;
    this.notify(true);
  }

  simulateRejoinRequest() {
    const store = memoryRooms.get(this.roomCode)!;
    store.state.pendingRejoinRequests.push({
      requestId: `req_${generateHexSeed(4)}`, previousPlayerId: `demo_${generateHexSeed(4)}`,
      requestedName: "Minh Cáo Lửa", previousSeatIndex: Math.min(7, store.state.seats.length), requestedAt: Date.now(),
    });
    this.notify(true);
  }

  finishWithDemoSettlement() {
    const store = memoryRooms.get(this.roomCode)!;
    const manifest = this.catalog.find((g) => g.slug === store.state.selectedGameSlug) ?? this.catalog[0]!;
    store.state.settlement = createDemoSettlement(store.state, manifest);
    store.state.phase = "SETTLEMENT";
    this.notify(true);
  }

  destroy() { this.channel?.close(); }
}
