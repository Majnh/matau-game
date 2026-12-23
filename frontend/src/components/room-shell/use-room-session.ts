import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import ReconnectingWebSocket from "partysocket/ws";
import { ENV } from "../../config/env";
import type { GameManifest, RoomCommand, RoomEvent, RoomProfile, RoomPublicState } from "../../contracts";

import { acquireTurnstileJoinToken, TURNSTILE_JOIN_TIMEOUT_MS } from "../anti-grief-ui/turnstile-client";
import { LocalSandboxBus } from "./sandbox-engine";
import { computeSettingsForManifest } from "./sandbox-settlement";

interface UseRoomSessionOptions {
  roomCode: string;
  guestToken: string;
  initialSlug: string;
  initialUnit?: number;
  practice?: boolean;
  profile: RoomProfile;
  spectator?: boolean;
  forceSandbox?: boolean;
  catalog: readonly GameManifest[];
  liveSlugs: ReadonlySet<string>;
  onRemoved?: () => void;
}

export function useRoomSession({
  roomCode,
  guestToken,
  initialSlug, initialUnit, practice,
  profile,
  spectator = false,
  forceSandbox = false,
  catalog,
  liveSlugs,
  onRemoved,
}: UseRoomSessionOptions) {
  const [mode, setMode] = useState<"connecting" | "live-ws" | "sandbox">(
    forceSandbox ? "sandbox" : "connecting"
  );
  const [wsState, setWsState] = useState<RoomPublicState | null>(null);
  const [wsPlayerId, setWsPlayerId] = useState<string>("");
  const [wsPending, setWsPending] = useState(false);

  // Local theme/manifest preview overlay when backend has 0 registered plugins yet
  const [previewSlug, setPreviewSlug] = useState(initialSlug);
  const [previewOverrides, setPreviewOverrides] = useState<Record<string, boolean | number | string>>({});

  const wsRef = useRef<ReconnectingWebSocket | null>(null);
  const [, bumpSandbox] = useState(0);

  const sandboxBus = useMemo(
    () => new LocalSandboxBus(roomCode, catalog, initialSlug),
    [roomCode, catalog, initialSlug]
  );

  const opened=useRef(false);
  const latestProfile = useRef(profile);
  latestProfile.current = profile;
  useEffect(() => {
    if(!opened.current && mode === "live-ws" && wsState && !wsState.selectedGameSlug &&
      wsState.seats.some(s => s.isHost && s.playerId === wsPlayerId) && liveSlugs.size) {
      const slug = liveSlugs.has(initialSlug) ? initialSlug : [...liveSlugs][0]!;
      opened.current=true;
      const send=(cmd:RoomCommand)=>wsRef.current?.send(JSON.stringify(cmd));
      send({type:"select",slug});
      if(initialUnit){
        const isBuyIn = [50, 100, 200, 250, 500].includes(initialUnit);
        send({type:"settings",patch: isBuyIn ? { buyIn: initialUnit, unit: 1 } : { unit: initialUnit }});
      }
      if(practice){
        for(let i=wsState.seats.length;i<3;i++)send({type:"addBot"});
        send({type:"start"});
      }
    }
  },[mode,wsState,wsPlayerId,liveSlugs,initialSlug,initialUnit,practice]);

  // Subscribe to local/multi-tab BroadcastChannel sandbox updates
  useEffect(() => {
    const unsub = sandboxBus.subscribe(() => bumpSandbox((n) => n + 1));
    return () => {
      unsub();
      sandboxBus.destroy();
    };
  }, [sandboxBus]);

  // Connect to live backend Durable Object (`ws://localhost:8787/rooms/:code`) or gracefully switch to Sandbox
  useEffect(() => {
    if (forceSandbox) {
      setMode("sandbox");
      sandboxBus.dispatch(guestToken, {
        type: "join",
        guestToken,
        displayName: latestProfile.current.displayName || "Gamer",
        avatarId: latestProfile.current.avatarId,
        spectator,
      });
      return;
    }

    const verification = new AbortController();
    const connectionTimeout = 6000;
    let fallbackTimer: ReturnType<typeof setTimeout> | null = setTimeout(() => {
      setMode((cur) => {
        if (cur === "connecting") {
          sandboxBus.dispatch(guestToken, {
            type: "join",
            guestToken,
            displayName: latestProfile.current.displayName || "Gamer",
            avatarId: latestProfile.current.avatarId,
            spectator,
          });
          return "sandbox";
        }
        return cur;
      });
    }, TURNSTILE_JOIN_TIMEOUT_MS + connectionTimeout);

    const socket = new ReconnectingWebSocket(
      `${ENV.WS_URL}/rooms/${roomCode}`,
      async () => {
        const token = await acquireTurnstileJoinToken(verification.signal);
        if (!token) throw new Error("Turnstile verification did not complete");
        return ["matau", `ts.${token}`];
      },
      { maxRetries: 4, connectionTimeout }
    );
    wsRef.current = socket;

    socket.addEventListener("open", () => {
      if (fallbackTimer) {
        clearTimeout(fallbackTimer);
        fallbackTimer = null;
      }
      setMode("live-ws");
      const joinCmd: RoomCommand = {
        type: "join",
        guestToken,
        displayName: latestProfile.current.displayName || "Gamer",
        avatarId: latestProfile.current.avatarId,
        spectator,
      };
      socket.send(JSON.stringify(joinCmd));
    });

    socket.addEventListener("message", (ev) => {
      try {
        const packet = JSON.parse(String(ev.data)) as RoomEvent;
        if (packet.type === "state") {
          setWsPending(false);
          setWsPlayerId(packet.playerId);
          setWsState(packet.state);
          if (packet.state.selectedGameSlug) {
            setPreviewSlug(packet.state.selectedGameSlug);
          }
        } else if (packet.type === "pending") {
          setWsPending(true);
        } else if (packet.type === "removed") {
          socket.close();
          onRemoved?.();
        }
      } catch {
        // Ignore malformed frame
      }
    });

    return () => {
      if (fallbackTimer) clearTimeout(fallbackTimer);
      socket.close();
      verification.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomCode, guestToken, forceSandbox]);

  const sendCommand = useCallback(
    (cmd: RoomCommand) => {
      if (cmd.type === "select") {

        setPreviewSlug(cmd.slug);
        setPreviewOverrides({});
      }
      if (mode === "live-ws" && wsRef.current?.readyState === WebSocket.OPEN) {
        if (cmd.type === "select" && !liveSlugs.has(cmd.slug)) {
          return;
        }
        if (cmd.type === "settings" && !liveSlugs.has(previewSlug)) {
          setPreviewOverrides((prev) => ({ ...prev, ...cmd.patch }));
          return;
        }
        if (cmd.type === "recommend" && !liveSlugs.has(previewSlug)) {
          setPreviewOverrides({});
          return;
        }
        wsRef.current.send(JSON.stringify(cmd));
        return;
      }
      sandboxBus.dispatch(guestToken, cmd);
    },
    [mode, liveSlugs, previewSlug, sandboxBus, guestToken]
  );

  const addBot = useCallback(() => {
    if (mode === "live-ws") {
      sendCommand({ type:"addBot" });
      return;
    }
    sandboxBus.addBot();
  }, [mode, sendCommand, sandboxBus]);

  const sandboxSnap = sandboxBus.getSnapshot(guestToken);
  const rawState = mode === "live-ws" && wsState ? wsState : sandboxSnap.state;
  const playerId = mode === "live-ws" ? wsPlayerId : sandboxSnap.playerId;
  const isPendingApproval = mode === "live-ws" ? wsPending : sandboxSnap.isPending;

  // Hydrate manifest/theme seamlessly if live backend room currently has slug === ""
  const resolvedManifest =
    rawState.manifest ??
    catalog.find((g) => g.slug === (rawState.selectedGameSlug || previewSlug)) ??
    catalog[0]!;
  const fallbackCalc = computeSettingsForManifest(
    resolvedManifest,
    rawState.seats.length,
    previewOverrides
  );

  const roomState: RoomPublicState = {
    ...rawState,
    selectedGameSlug: rawState.selectedGameSlug || resolvedManifest.slug,
    manifest: resolvedManifest,
    activeGameSettings:
      rawState.manifest ? rawState.activeGameSettings : fallbackCalc.settings,
    recommendation:
      rawState.manifest ? rawState.recommendation : fallbackCalc.recommendation,
  };

  return {
    mode,
    playerId,
    isPendingApproval,
    roomState,
    sendCommand,
    addBot,
    simulateRejoin: () => sandboxBus.simulateRejoinRequest(),
    simulateSettlement: () => sandboxBus.finishWithDemoSettlement(),
  };
}
