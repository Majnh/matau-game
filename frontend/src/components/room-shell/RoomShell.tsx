import { TableBook } from "./TableBook";
import { GameStage, tableFor } from "../../games-ui";
import { useQuiet } from "../../games-ui/kit";
import { useEffect, useLayoutEffect, useState } from "react";
import { Hourglass, X } from "lucide-react";
import type { GameManifest, GameVisualTheme, RoomProfile } from "../../contracts";
import { useI18n } from "../../i18n/use-i18n";
import { RejoinApprovalBox } from "../anti-grief-ui/RejoinApprovalBox";
import { RoomGuardBar } from "../anti-grief-ui/RoomGuardBar";
import { HostSettingsPanel } from "./HostSettingsPanel";
import { LiveGameSwitcherBar } from "./LiveGameSwitcherBar";
import { QuickRulesModal } from "./QuickRulesModal";
import { RemoteGuideBanner } from "./RemoteGuideBanner";
import { RoomLeftHud } from "./RoomLeftHud";
import { SeatProfileModal } from "./SeatProfileModal";
import { SettlementModal } from "./SettlementModal";
import { TableArena25D } from "./TableArena25D";
import { useRoomSession } from "./use-room-session";
import "./waiting-aurora.css";

interface RoomShellProps {
  roomCode: string;
  guestToken: string;
  initialSlug: string;
  profile: RoomProfile;
  spectator?: boolean;
  forceSandbox?: boolean;
  compact?: boolean;
  initialUnit?: number;
  practice?: boolean;
  catalog: readonly GameManifest[];
  liveSlugs: ReadonlySet<string>;
  onChangeProfile?: (next: RoomProfile) => void;
  onThemeChange?: (theme: GameVisualTheme) => void;
  onWaitingChange?: (waiting: boolean) => void;
  onExitRoom: () => void;
}

export function RoomShell({
  roomCode, guestToken, initialSlug, profile, spectator = false, forceSandbox = false,
  compact = false, initialUnit, practice, catalog, liveSlugs, onChangeProfile, onThemeChange, onWaitingChange, onExitRoom,
}: RoomShellProps) {
  const { t, locale } = useI18n();
  const [toolsOpen, setToolsOpen] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [settlementHidden, setSettlementHidden] = useState(false);

  const { mode, playerId, isPendingApproval, roomState, sendCommand, addBot, simulateRejoin, simulateSettlement } =
    useRoomSession({
      roomCode, guestToken, initialSlug, initialUnit, practice, profile, spectator, forceSandbox,
      catalog, liveSlugs, onRemoved: onExitRoom,
    });

  const raw = roomState.manifest ?? catalog[0]!;
  const ui = tableFor(raw.slug);
  const catItem = catalog.find((c) => c.slug === raw.slug);
  const manifest: GameManifest = {
    ...raw,
    title: catItem?.title ?? raw.title,
    tagline: catItem?.tagline ?? raw.tagline,
    quickRules: catItem?.quickRules ?? raw.quickRules,
    theme: ui ? ui.theme : raw.theme,
  };

  const quiet = useQuiet();
  const [ready, setReady] = useState(false);
  const closeRules = () => setRulesOpen(false);

  useEffect(() => {
    setReady(false);
    if (!roomState.settlement || !roomState.book?.closedAt) return;
    const timer = window.setTimeout(() => setReady(true), quiet ? 0 : 850);
    return () => clearTimeout(timer);
  }, [roomState.settlement?.matchId, quiet, roomState.book?.closedAt]);

  const mySeat = roomState.seats.find((s) => s.playerId === playerId);
  const isHost = Boolean(mySeat?.isHost);
  const [ledgerOpen, showLedger] = useState(false);
  useEffect(() => { showLedger(roomState.phase === "WAITING" && !!roomState.book?.closedAt); }, [roomState.book?.closedAt]);
  const isWaiting = roomState.phase === "WAITING";
  useLayoutEffect(() => { onWaitingChange?.(isWaiting); }, [isWaiting, onWaitingChange]);
  const isSpectatorSelf = (!mySeat || mySeat.status === "BOT") && !isPendingApproval;

  useEffect(() => { onThemeChange?.(manifest.theme); }, [manifest.theme, onThemeChange]);
  useEffect(() => { if (roomState.settlement) setSettlementHidden(false); }, [roomState.settlement?.matchId, roomState.book?.closedAt]);

  const handleLeave = () => { sendCommand({ type: "leave" }); onExitRoom(); };

  const playing = !compact && !!ui && !!roomState.gameView && !isWaiting;
  useEffect(() => {
    if (!playing || !toolsOpen) return;
    const close = (e: KeyboardEvent) => { if (e.key === "Escape") setToolsOpen(false); };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [toolsOpen, playing]);
  useEffect(() => setToolsOpen(false), [roomState.phase]);

  if (isPendingApproval) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center p-6">
        <div className="aurora-rejoin w-full p-6 text-center space-y-4">
          <Hourglass className="mx-auto h-10 w-10 text-[#F6DC94] animate-spin" aria-hidden="true" />
          <h2 className="text-lg font-extrabold text-[#F4F8FC]">{t("waitingApprovalTitle")}</h2>
          <p className="text-xs leading-relaxed text-[#B8C7D9]">{t("waitingApprovalBody")}</p>
          <button type="button" className="wr-btn mx-auto" onClick={handleLeave}>{t("leaveRoom")}</button>
        </div>
      </div>
    );
  }

  const switcherCatalog =
    mode === "live-ws" && liveSlugs.size ? catalog.filter((g) => liveSlugs.has(g.slug)) : catalog;

  const canStartHost =
    isWaiting &&
    roomState.seats.length >= manifest.minPlayers &&
    roomState.seats.length <= manifest.maxPlayers &&
    roomState.seats.every((s) => s.isHost || s.status === "BOT" || (s.status === "CONNECTED" && s.isReady)) &&
    !roomState.seats.some((s) => s.status === "DISCONNECTED_GRACE");

  const book = <TableBook room={roomState} me={playerId} host={isHost} send={sendCommand} />;
  const guard = (
    <RoomGuardBar
      isHost={isHost} isWaiting={isWaiting} isLocked={roomState.isLocked}
      spectatorCount={roomState.spectatorCount} isSpectatorSelf={isSpectatorSelf}
      seatCount={roomState.seats.length} isSandboxMode={mode === "sandbox"}
      onToggleLock={(locked) => sendCommand({ type: "lock", locked })}
      onSimulateRejoin={simulateRejoin} onSimulateSettlement={simulateSettlement}
    />
  );

  return (
    <div data-playing={playing || undefined} data-lobby={isWaiting || undefined} className={compact ? "mt-room mt-quad grid grid-cols-1 gap-3 p-2.5" : "mt-room mx-auto grid w-full max-w-7xl grid-cols-1 gap-5 px-3 pb-8 pt-2 lg:grid-cols-[290px_1fr]"}>
      {isHost ? (
        <RejoinApprovalBox
          requests={roomState.pendingRejoinRequests}
          canApproveSeat={!isWaiting || roomState.seats.length < manifest.maxPlayers}
          onReview={(requestId, decision) => sendCommand({ type: "review", requestId, decision })}
        />
      ) : null}

      {playing && (
        <button className="mt-room-button" aria-expanded={toolsOpen} onClick={() => setToolsOpen(!toolsOpen)}>
          {toolsOpen ? (locale === "vi" ? "✕ Đóng" : "✕ Close") : (locale === "vi" ? "☰ Phòng" : "☰ Room")}
        </button>
      )}
      {playing && toolsOpen && <div className="mt-room-shade" onClick={() => setToolsOpen(false)} />}
      <div className={playing ? "mt-hud" : "contents"} data-open={toolsOpen}>
        {playing && guard}
        {playing && book}
        <RoomLeftHud
          room={roomState} manifest={manifest} myPlayerId={playerId} isHost={isHost}
          onOpenRules={() => { setToolsOpen(false); setRulesOpen(true); }}
          onOpenSettings={() => { setToolsOpen(false); setSettingsOpen(true); }}
          onOpenMyProfile={() => setProfileModalOpen(true)}
          onAddBot={addBot}
          onKick={(pid) => sendCommand({ type: "kick", playerId: pid })}
          onBan={(pid) => sendCommand({ type: "ban", playerId: pid })}
          onLeave={handleLeave}
        />
      </div>

      <div data-mode={mode} className="mt-play-area min-w-0 space-y-2.5">
        {isWaiting && !compact ? (
          <RemoteGuideBanner
            controls={guard}
            roomCode={roomState.roomCode}
            seatCount={roomState.seats.length}
            minPlayers={Math.max(3, manifest.minPlayers)}
            onOpenRules={() => setRulesOpen(true)}
            onLeave={handleLeave}
          />
        ) : !playing && guard}

        {isWaiting && switcherCatalog.length > 1 ? (
          <LiveGameSwitcherBar
            catalog={switcherCatalog} selectedSlug={manifest.slug} isHost={isHost}
            onSelectGame={(slug) => sendCommand({ type: "select", slug })}
          />
        ) : null}

        {isWaiting && book}
        {ui && (isWaiting || Boolean(roomState.gameView)) ? (
          <GameStage send={sendCommand}
            room={roomState} manifest={manifest} myPlayerId={playerId} isHost={isHost}
            onOpenMyProfile={() => setProfileModalOpen(true)} onOpenRules={() => setRulesOpen(true)}
            onAddBot={addBot} onReport={() => { setSettlementHidden(false); setReady(true); }}
            onApplyRecommended={() => sendCommand({ type: "recommend" })}
            onStartMatch={() => sendCommand({ type: "start" })}
            play={(action) => roomState.matchId && sendCommand({ type: "action", matchId: roomState.matchId, action })}
          />
        ) : (
          <TableArena25D
            room={roomState} manifest={manifest} myPlayerId={playerId} isHost={isHost}
            onOpenMyProfile={() => setProfileModalOpen(true)}
            onApplyRecommended={() => sendCommand({ type: "recommend" })}
            onOpenRules={() => setRulesOpen(true)} onAddBot={addBot}
            onStartMatch={() => sendCommand({ type: "start" })}
            onFinishDemoMatch={mode === "sandbox" ? simulateSettlement : undefined}
          />
        )}
      </div>

      <SeatProfileModal
        open={profileModalOpen}
        current={{ displayName: mySeat?.displayName ?? profile.displayName, avatarId: mySeat?.avatarId ?? profile.avatarId }}
        onSave={(next) => { onChangeProfile?.(next); sendCommand({ type: "rename", ...next }); }}
        onClose={() => setProfileModalOpen(false)}
      />

      <HostSettingsPanel
        unitLocked={!!roomState.book && roomState.book.closedAt === undefined}
        key={"settings-" + manifest.slug} open={settingsOpen} manifest={manifest}
        playerCount={roomState.seats.length} isHost={isHost && isWaiting}
        canStart={canStartHost}
        activeSettings={roomState.activeGameSettings} recommendation={roomState.recommendation ?? null}
        onPatchSetting={(patch) => sendCommand({ type: "settings", patch })}
        onApplyRecommended={() => sendCommand({ type: "recommend" })}
        onStartMatch={isWaiting ? () => sendCommand({ type: "start" }) : undefined}
        onClose={() => setSettingsOpen(false)}
      />

      <QuickRulesModal key={"rules-" + manifest.slug} open={rulesOpen} manifest={manifest} onClose={closeRules} />

      {isWaiting && ledgerOpen && (
        <div className="fixed inset-0 z-[120] grid place-items-center bg-[#050917]/70 p-3 backdrop-blur-md">
          <section role="dialog" aria-modal="true" className="wr-glass-panel max-h-[88dvh] w-full max-w-lg overflow-auto p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <strong className="text-sm font-extrabold text-[#F4F8FC]">
                {locale === "vi" ? "📒 Sổ Ghi Điểm Đã Chốt" : "📒 Closed Table Ledger"}
              </strong>
              <button autoFocus type="button" className="wr-btn min-h-0 px-3 py-1.5" onClick={() => showLedger(false)}>
                <X size={14} aria-hidden="true" /> {locale === "vi" ? "Đóng" : "Close"}
              </button>
            </div>
            {book}
          </section>
        </div>
      )}
      <SettlementModal
        book={manifest.pointTable ? book : undefined}
        report={settlementHidden || !ready ? null : roomState.settlement}
        isHost={isHost}
        onNewMatch={() => { sendCommand({ type: "start" }); setSettlementHidden(true); }}
        onSwitchGame={() => { sendCommand({ type: "waiting" }); setSettlementHidden(true); }}
        onClose={() => setSettlementHidden(true)}
      />
    </div>
  );
}
