import type { Reaction, TableBook } from "../contracts/playing";
import { openTable, reconcile, recordResult, refill, syncTableAccounts } from "./table-book";
import type { RoomCommand, RoomEvent, RoomPhase, RoomPublicState, SettlementReport } from "../contracts";
import { Roster } from "./anti-grief";
import { MatchIsolation } from "./fair-rng";
import { gameRegistry, settingsFor, type Registry } from "./game-registry";
import { settle } from "./settlement";

type Match = ReturnType<typeof MatchIsolation.create> & { state: unknown; deadlines: Record<string, number> };
type Settings = RoomPublicState["activeGameSettings"];

export class Room extends Roster {
  #registry: Registry;
  phase: RoomPhase = "WAITING";
  slug = "";
  books: Record<string, TableBook> = {};
  get book() { return this.books[this.slug]; }
  overrides: Settings = {};
  match?: Match;
  reaction?: Reaction;
  cooldown: Record<string, number> = {};
  finalView: unknown = null;
  report: SettlementReport | null = null;

  constructor(readonly code: string, registry = gameRegistry) { super(); this.#registry = registry; }
  get game() {
    const plugin = this.#registry.get(this.slug);
    if (!plugin) throw Error("Unknown game");
    return plugin;
  }
  get config() {
    const active = this.book && this.book.closedAt === undefined && (this.book.rounds > 0 || this.book.log.length > 0);
    const settings = active ? { ...this.overrides, unit: this.book!.unit } : this.overrides;
    return settingsFor(this.game.manifest, this.seats.length, settings, true);
  }
  get waiting() { return this.phase === "WAITING"; }
  get deadline() {
    const times = Object.values(this.match?.deadlines ?? {});
    return times.length ? Math.min(...times) : null;
  }
  get alarmAt() {
    const times = this.members.flatMap((m) => (m.until === undefined ? [] : [m.until]));
    if (this.deadline !== null) times.push(this.deadline);
    return times.length ? Math.min(...times) : null;
  }

  private ensureOpenBook() {
    if (!this.slug || !this.game.manifest.pointTable) return undefined;
    const cfg = this.config.settings;
    const next = syncTableAccounts(this.book, this.slug, Number(cfg.unit ?? 1), Number(cfg.buyIn ?? 100), this.seats, this.code + "/" + this.slug);
    this.books[this.slug] = next;
    return next;
  }

  private resetAfterMatch() {
    this.phase = "WAITING"; this.report = null; this.finalView = null;
    for (const s of this.seats) {
      const owner = this.members.find((x) => x.id === s.playerId);
      if (!owner) continue;
      owner.score = s.sessionScore; s.consecutiveTimeouts = 0;
      if (s.status === "AFK_BOT_CONTROLLED") s.status = owner.connection ? "CONNECTED" : "DISCONNECTED_GRACE";
    }
    this.seats = this.seats.filter((s) => s.status !== "BOT" || this.isAi(s.playerId));
    this.host();
  }

  handle(connection: string, input: RoomCommand, now: number, identity?: { tokenHash: string; ipHash: string }) {
    if (input.type === "join") {
      if (!identity) throw Error("Unauthenticated");
      if (!this.match && this.seats.every((s) => s.status === "BOT") && !input.spectator) {
        this.phase = "WAITING"; this.seats = []; this.report = null; this.finalView = null;
        this.members = this.members.filter((m) => m.connection); this.overrides = {}; this.slug = ""; this.books = {};
      }
      this.join(connection, identity.tokenHash, identity.ipHash, input, this.waiting, now, this.slug ? this.game.manifest.maxPlayers : 8);
      if (this.waiting && this.slug && this.game.manifest.pointTable && this.book && this.book.closedAt === undefined) this.ensureOpenBook();
      return;
    }
    const m = this.member(connection);
    if (!m) throw Error("Unauthenticated");
    if (input.type === "leave") { this.remove(m.id, this.waiting); return this.advance(now); }
    const seat = this.seat(m.id);
    if (m.pending || !seat || seat.status === "BOT") throw Error("No seat");
    if (input.type === "rename" && this.waiting) {
      seat.displayName = m.displayName = input.displayName; seat.avatarId = m.avatarId = input.avatarId;
      if (this.book && this.book.closedAt === undefined) this.ensureOpenBook();
      return;
    }
    if (input.type === "react") {
      if (input.to === m.id || !this.seat(input.to) || (this.cooldown[m.id] ?? 0) > now) return;
      this.cooldown[m.id] = now + 2000; this.reaction = { from: m.id, to: input.to, icon: input.icon, at: now };
      return;
    }
    if (input.type === "ready" && !this.match) {
      const nextReady = input.ready ?? !seat.isReady;
      if (nextReady && this.slug && this.game.manifest.pointTable && this.book && this.book.closedAt === undefined) {
        const acc = this.book.accounts.find((a) => a.id === m.id);
        if (acc && acc.balance <= 0) throw Error("Refill required");
      }
      seat.isReady = seat.isHost ? true : nextReady;
      return;
    }
    if (input.type === "action") {
      const match = this.match;
      if (!match || input.matchId !== match.matchId || seat.status !== "CONNECTED" || (match.deadlines[m.id] ?? 0) <= now) throw Error("Out of turn");
      match.state = this.game.applyAction(match.state, m.id, input.action);
      seat.consecutiveTimeouts = 0; delete match.deadlines[m.id];
      return this.advance(now);
    }
    if (input.type === "refill" && !this.match && this.slug && this.game.manifest.pointTable) {
      const book = input.amount !== undefined ? this.ensureOpenBook() : this.book;
      if (!book) throw Error("No active ledger");
      const account = book.accounts.find((a) => a.id === m.id);
      if (!account) throw Error("Not seated");
      return refill(book, account, input.amount);
    }
    if (!seat.isHost) throw Error("Host only");
    switch (input.type) {
      case "closeBook":
        if (this.match || !this.book || this.book.closedAt !== undefined || (!this.book.rounds && !this.book.log.length)) throw Error("No open table");
        reconcile(this.book); this.book.closedAt = now; return;
      case "lock": this.locked = input.locked; return;
      case "kick": case "ban":
        if (input.playerId === m.id) throw Error("Self kick");
        this.remove(input.playerId, this.waiting, input.type === "ban"); return this.advance(now);
      case "review":
        if (input.decision === "seat" && this.waiting && this.slug && this.seats.length >= this.game.manifest.maxPlayers) throw Error("No open seats");
        return this.review(input, this.waiting);
      case "waiting":
        if (!this.report) throw Error("Match not finished");
        this.resetAfterMatch(); for (const s of this.seats) s.isReady = true; return;
      case "start": {
        if (this.phase === "SETTLEMENT") {
          if (this.seats.some((s) => !s.isHost && s.status === "CONNECTED" && !s.isReady)) throw Error("Players not ready");
          this.resetAfterMatch();
        } else if (!this.waiting) throw Error("Lobby only");
        const { minPlayers, maxPlayers } = this.game.manifest;
        if (this.seats.length < Math.max(3, minPlayers) || this.seats.length > Math.min(8, maxPlayers) ||
            this.seats.some((s) => (s.status !== "CONNECTED" && !this.isAi(s.playerId)) || (!s.isHost && s.status === "CONNECTED" && !s.isReady)))
          throw Error("Invalid roster");
        const fresh = MatchIsolation.create();
        const players = this.seats.map(({ playerId, displayName, seatIndex }) => ({ playerId, displayName, seatIndex }));
        const settings = this.config.settings;
        const table = this.game.manifest.pointTable
          ? openTable(this.book, this.slug, Number(settings.unit ?? 1), this.seats, fresh.seed, Number(settings.buyIn ?? 100))
          : undefined;
        const state = this.game.setupMatch({ players, settings, stacks: table?.stacks, dealerIndex: table?.dealerIndex, matchId: fresh.matchId, seed: fresh.seed });
        if (table) this.books[this.slug] = table.book;
        delete this.reaction; this.match = { ...fresh, state, deadlines: {} }; this.phase = "IN_MATCH";
        return this.advance(now);
      }
    }
    if (!this.waiting) throw Error("Lobby only");
    switch (input.type) {
      case "addBot":
        if (this.slug && this.seats.length >= this.game.manifest.maxPlayers) throw Error("Full");
        return this.addBot();
      case "select":
        if (!this.#registry.has(input.slug)) throw Error("Unknown game");
        this.slug = input.slug; this.overrides = {}; return;
      case "settings": {
        const lockedBook = this.book && this.book.closedAt === undefined && (this.book.rounds > 0 || this.book.log.length > 0);
        if (input.patch.unit !== undefined && lockedBook && input.patch.unit !== this.book!.unit) throw Error("Denomination locked");
        const current = this.config.settings;
        const patch = { ...Object.fromEntries(Object.keys(this.overrides).map((k) => [k, current[k]!])), ...input.patch };
        settingsFor(this.game.manifest, this.seats.length, patch);
        this.overrides = patch;
        if (this.book && this.book.closedAt === undefined && !lockedBook) this.ensureOpenBook();
        return;
      }
      case "recommend":
        this.overrides = this.slug && this.game.manifest.pointTable ? { unit: this.config.settings.unit!, buyIn: this.config.settings.buyIn ?? 100 } : {};
        return;
      default: throw Error("Invalid command");
    }
  }

  tick(now: number) {
    for (const m of this.members) if (m.until !== undefined && m.until <= now) this.remove(m.id, this.waiting);
    this.advance(now);
  }

  private advance(now: number) {
    const match = this.match;
    if (!match) return;
    const game = this.game;
    const seconds = this.config.settings.turnSeconds;
    const duration = typeof seconds === "number" && seconds > 0 ? seconds * 1000 : 30000;
    for (let steps = 0; ; steps++) {
      if (game.checkInvariant?.(match.state)) throw Error("Broken game invariant");
      if (game.isMatchOver(match.state)) {
        this.finalView = this.safeView(match, null);
        this.report = settle(game.settleMatch(match.state), this.seats, match, this.slug, now);
        if (this.book) recordResult(this.book, this.report);
        this.phase = "SETTLEMENT";
        for (const s of this.seats) s.isReady = s.isHost || s.status !== "CONNECTED";
        delete this.match; return;
      }
      const actors = game.getPendingActorIds(match.state);
      if (!actors.length || actors.some((id) => !this.seat(id))) throw Error("Invalid actors");
      match.deadlines = Object.fromEntries(actors.map((id) => [id, match.deadlines[id] ?? now + (this.isAi(id) ? 2800 : duration)]));
      const id = actors.find((id) => {
        const status = this.seat(id)!.status;
        return (status === "BOT" && !this.isAi(id)) || status === "AFK_BOT_CONTROLLED" || match.deadlines[id]! <= now;
      });
      if (!id) return;
      if (steps >= 32) { match.deadlines[id] = now + 1; return; }
      const seat = this.seat(id)!;
      if (seat.status !== "BOT" && seat.status !== "AFK_BOT_CONTROLLED" && ++seat.consecutiveTimeouts >= 2) seat.status = "AFK_BOT_CONTROLLED";
      match.state = game.applyAction(match.state, id, game.getBotAction(match.state, id));
      delete match.deadlines[id];
    }
  }

  private safeView(match: Match, viewer: string | null) {
    const view = viewer ? this.game.getPlayerView(match.state, viewer) : this.game.getSpectatorView(match.state);
    const json = JSON.stringify(view);
    const secrets = this.game.getForbiddenTokensForViewer?.(match.state, viewer);
    if (!json || (!viewer && !secrets) || [match.seed, ...(secrets ?? [])].some((token) => token && json.includes(token))) return null;
    return view;
  }

  event(connection: string): RoomEvent {
    const m = this.member(connection);
    if (!m) return { type: "removed" };
    if (m.pending) return { type: "pending" };
    const seat = this.seat(m.id);
    const viewer = seat && seat.status !== "BOT" ? m.id : null;
    const gameView = this.match ? this.safeView(this.match, viewer) : this.finalView;
    return {
      type: "state", playerId: m.id, state: {
        roomCode: this.code, reaction: this.reaction, book: this.book, isLocked: this.locked, isPublicListed: false, phase: this.phase,
        selectedGameSlug: this.slug, manifest: this.slug ? this.game.manifest : null,
        activeGameSettings: this.slug ? this.config.settings : {}, recommendation: this.slug ? this.config.recommendation : null,
        seats: this.seats, spectatorCount: this.members.filter((x) => x.connection && !x.pending && (!this.seat(x.id) || this.seat(x.id)?.status === "BOT")).length,
        pendingRejoinRequests: seat?.isHost ? this.members.flatMap((x) => x.pending ?? []) : [],
        matchId: this.match?.matchId ?? this.report?.matchId ?? null, publicSeedHash: this.match?.publicSeedHash ?? this.report?.publicSeedHash ?? null,
        turnDeadlineEpochMs: this.match?.deadlines[m.id] ?? this.deadline, gameView, settlement: this.report,
      },
    };
  }
}
