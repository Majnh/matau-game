import {TableBook} from "./TableBook";
import { GameStage, tableFor } from "../../games-ui";
import { useQuiet } from "../../games-ui/kit";
import { useEffect, useState } from "react";
import { Hourglass } from "lucide-react";
import type { GameManifest, GameVisualTheme, RoomProfile } from "../../contracts";
import { useI18n } from "../../i18n/use-i18n";
import { RejoinApprovalBox } from "../anti-grief-ui/RejoinApprovalBox";
import { RoomGuardBar } from "../anti-grief-ui/RoomGuardBar";
import { ArcadeButton } from "../balatro-ui/ArcadeButton";
import { RivetedPanel } from "../balatro-ui/RivetedPanel";
import { HostSettingsPanel } from "./HostSettingsPanel";
import { LiveGameSwitcherBar } from "./LiveGameSwitcherBar";
import { QuickRulesModal } from "./QuickRulesModal";
import { RemoteGuideBanner } from "./RemoteGuideBanner";
import { RoomLeftHud } from "./RoomLeftHud";
import { SeatProfileModal } from "./SeatProfileModal";
import { SettlementModal } from "./SettlementModal";
import { TableArena25D } from "./TableArena25D";
import { useRoomSession } from "./use-room-session";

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
  onExitRoom: () => void;
}


export function RoomShell({
  roomCode, guestToken, initialSlug, profile, spectator = false, forceSandbox = false,
  compact = false, initialUnit, practice, catalog, liveSlugs, onChangeProfile, onThemeChange, onExitRoom,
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

  const closeRules=()=>setRulesOpen(false);

  // Keep players on the table after each match so they see Showdown cards, borrow chips, click Ready & Host clicks 'Ván mới' right on the table! Only open SettlementModal when 'Chi tiết ván' is clicked or ledger closes.
  useEffect(() => {
    setReady(false);
    if (!roomState.settlement || !roomState.book?.closedAt) return;
    const timer = window.setTimeout(() => setReady(true), quiet ? 0 : 850);
    return () => clearTimeout(timer);
  }, [roomState.settlement?.matchId, quiet, roomState.book?.closedAt]);

  const mySeat = roomState.seats.find((s) => s.playerId === playerId);
  const isHost = Boolean(mySeat?.isHost);
  const [ledgerOpen,showLedger]=useState(false);
  useEffect(()=>{showLedger(roomState.phase==="WAITING" && !!roomState.book?.closedAt);},[roomState.book?.closedAt]);
  const isWaiting = roomState.phase === "WAITING";
  const isSpectatorSelf = (!mySeat || mySeat.status === "BOT") && !isPendingApproval;

  useEffect(() => { onThemeChange?.(manifest.theme); }, [manifest.theme, onThemeChange]);
  useEffect(() => { if (roomState.settlement) setSettlementHidden(false); }, [roomState.settlement?.matchId,roomState.book?.closedAt]);

  const handleLeave = () => { sendCommand({ type: "leave" }); onExitRoom(); };

  const playing = !compact && !!ui && !!roomState.gameView && !isWaiting;
  useEffect(() => {
    if (!playing || !toolsOpen) return;
    const close = (e:KeyboardEvent) => { if(e.key==="Escape") setToolsOpen(false); };
    window.addEventListener("keydown",close);
    return ()=>window.removeEventListener("keydown",close);
  }, [toolsOpen,playing]);
  useEffect(()=>setToolsOpen(false),[roomState.phase]);

  if (isPendingApproval) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center justify-center p-6">
        <RivetedPanel accentHex="#FFD600" className="w-full p-6 text-center space-y-4">
          <Hourglass className="mx-auto h-10 w-10 text-[#FFD600] animate-spin" aria-hidden="true" />
          <h2 className="font-display text-lg font-bold text-white">{t("waitingApprovalTitle")}</h2>
          <p className="text-xs text-[#F5F2E8]/80">{t("waitingApprovalBody")}</p>
          <ArcadeButton variant="slate" size="sm" onClick={handleLeave}>{t("leaveRoom")}</ArcadeButton>
        </RivetedPanel>
      </div>
    );
  }

  const switcherCatalog =
    mode === "live-ws" && liveSlugs.size ? catalog.filter((g) => liveSlugs.has(g.slug)) : catalog;

  const book=<TableBook room={roomState} me={playerId} host={isHost} send={sendCommand}/>;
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
    <div data-playing={playing || undefined} data-lobby={isWaiting || undefined} className={compact ? "mt-room mt-quad grid grid-cols-1 gap-3 p-2.5" : "mt-room mx-auto grid w-full max-w-7xl grid-cols-1 gap-5 px-3 pb-8 pt-2 lg:grid-cols-[275px_1fr]"}>
      {isHost ? (
        <RejoinApprovalBox
          requests={roomState.pendingRejoinRequests}
          canApproveSeat={!isWaiting || roomState.seats.length < manifest.maxPlayers}
          onReview={(requestId, decision) => sendCommand({ type: "review", requestId, decision })}
        />
      ) : null}

      {playing && <button className="mt-room-button" aria-expanded={toolsOpen} onClick={()=>setToolsOpen(!toolsOpen)}>
        {toolsOpen ? (locale==="vi"?"✕ Đóng":"✕ Close") : (locale==="vi"?"☰ Phòng":"☰ Room")}
      </button>}
      {playing && toolsOpen && <div className="mt-room-shade" onClick={()=>setToolsOpen(false)}/>}
      <div className={playing?"mt-hud":"contents"} data-open={toolsOpen}>
        {playing && guard}
        {playing && book}
        <RoomLeftHud
          room={roomState} manifest={manifest} myPlayerId={playerId} isHost={isHost}
          onOpenRules={() => { setToolsOpen(false); setRulesOpen(true); }} onOpenSettings={() => { setToolsOpen(false); setSettingsOpen(true); }}
          onOpenMyProfile={() => setProfileModalOpen(true)}
          onKick={(pid) => sendCommand({ type: "kick", playerId: pid })}
          onBan={(pid) => sendCommand({ type: "ban", playerId: pid })}
          onLeave={handleLeave}
        />
      </div>

      <div data-mode={mode} className="mt-play-area min-w-0 space-y-2.5">
        {!playing && guard}

        {isWaiting && !compact ? (
          <RemoteGuideBanner
            roomCode={roomState.roomCode}
            seatCount={roomState.seats.length}
            minPlayers={Math.max(3, manifest.minPlayers)}
            onOpenRules={() => setRulesOpen(true)}
          />
        ) : null}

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
        unitLocked={!!roomState.book && roomState.book.closedAt===undefined}
        key={"settings-" + manifest.slug} open={settingsOpen} manifest={manifest}
        playerCount={roomState.seats.length} isHost={isHost && isWaiting}
        activeSettings={roomState.activeGameSettings} recommendation={roomState.recommendation ?? null}
        onPatchSetting={(patch) => sendCommand({ type: "settings", patch })}
        onApplyRecommended={() => sendCommand({ type: "recommend" })}
        onClose={() => setSettingsOpen(false)}
      />

      <QuickRulesModal key={"rules-" + manifest.slug} open={rulesOpen} manifest={manifest} onClose={closeRules} />

      {isWaiting && ledgerOpen && <div className="fixed inset-0 z-[120] grid place-items-center bg-black/75 p-3">
        <section role="dialog" aria-modal="true" className="max-h-[88dvh] w-full max-w-lg overflow-auto rounded-xl bg-slate-950 p-3">
          <button autoFocus className="mb-2 rounded-lg bg-slate-700 px-4 py-2" onClick={()=>showLedger(false)}>✕ {locale==="vi"?"Đóng":"Close"}</button>
          {book}
        </section>
      </div>}
      <SettlementModal book={book}
        report={settlementHidden || !ready ? null : roomState.settlement}
        isHost={isHost}
        onNewMatch={() => { sendCommand({ type: "start" }); setSettlementHidden(true); }}
        onSwitchGame={() => { sendCommand({ type: "waiting" }); setSettlementHidden(true); }}
        onClose={() => setSettlementHidden(true)}
      />
    </div>
  );
}
