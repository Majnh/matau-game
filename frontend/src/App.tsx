import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { PremiumAccessProvider } from "./solo-vault/store/usePremiumAccess";
import { ENV } from "./config/env";
import type { GameManifest, GameVisualTheme, RoomProfile } from "./contracts";
const DynamicStage3D=lazy(()=>import("./components/balatro-ui/DynamicStage3D").then(m=>({default:m.DynamicStage3D})));
import { SettingsModal } from "./components/balatro-ui/SettingsModal";
import { TopHeaderBar } from "./components/balatro-ui/TopHeaderBar";
import { LobbyScreen } from "./components/lobby/LobbyScreen";
import { OnboardingTour } from "./components/onboarding/OnboardingTour";
import { DebugQuadView } from "./components/room-shell/DebugQuadView";
import { RoomShell } from "./components/room-shell/RoomShell";
import { useUiPrefs } from "./i18n/use-i18n";
import { AVATAR_CATALOG, MATAU_LOBBY_THEME } from "./themes/master-theme";
import { mergeGameCatalog } from "./themes/showcase-catalog";
import { generateRoomCode, getOrCreateGuestToken, csprngUint32 } from "./utils/crypto-id";

const PROFILE_KEY = "matau_player_profile_v1";

function loadSavedProfile(): RoomProfile {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<RoomProfile>;
      if (parsed.displayName && parsed.avatarId) {
        return { displayName: parsed.displayName, avatarId: parsed.avatarId };
      }
    }
  } catch {
    // Ignore storage read failure
  }
  const profile = {displayName:"user"+(1000+csprngUint32()%9000),avatarId:AVATAR_CATALOG[5]!.id};
  try { localStorage.setItem(PROFILE_KEY,JSON.stringify(profile)); } catch { /* private browsing */ }
  return profile;
}

interface ActiveRoomRoute {
  roomCode: string;
  initialSlug: string;
  unit?: number;
  practice?: boolean;
  spectator?: boolean;
  forceSandbox?: boolean;
}

export function App() {
  const lowMotion = useUiPrefs((s) => s.lowMotion);
  const [liveManifests, setLiveManifests] = useState<GameManifest[]>([]);
  const [backendOnline, setBackendOnline] = useState(false);
  const [profile, setProfile] = useState<RoomProfile>(loadSavedProfile);
  const [debugQuad, setDebugQuad] = useState(() =>
    typeof window !== "undefined" && new URLSearchParams(window.location.search).get("debug") === "1"
  );
  const [activeRoom, setActiveRoom] = useState<ActiveRoomRoute | null>(() => {
    if (typeof window === "undefined") return null;
    const params = new URLSearchParams(window.location.search);
    const code = params.get("room")?.toUpperCase().replace(/[^A-Z0-9]/g, "");
    if (code && code.length >= 4) return { roomCode: code, initialSlug: "lat-mat" };
    if (params.get("debug") === "1") {
      return { roomCode: generateRoomCode(6), initialSlug: "lat-mat", forceSandbox: false };
    }
    return null;
  });
  const [roomTheme, setRoomTheme] = useState<GameVisualTheme | null>(null);
  const [waiting, setWaiting] = useState(true);

  const { catalog, liveSlugs } = useMemo(
    () => mergeGameCatalog(liveManifests),
    [liveManifests]
  );

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      fetch(`${ENV.API_URL}/api/health`, { signal: controller.signal }).then((r) => r.ok),
      fetch(`${ENV.API_URL}/api/games`, { signal: controller.signal }).then((r) =>
        r.ok ? (r.json() as Promise<GameManifest[]>) : []
      ),
    ])
      .then(([ok, games]) => {
        setBackendOnline(ok);
        if (Array.isArray(games)) setLiveManifests(games);
      })
      .catch(() => setBackendOnline(false));
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    if (activeRoom) url.searchParams.set("room", activeRoom.roomCode);
    else url.searchParams.delete("room");
    if (debugQuad) url.searchParams.set("debug", "1");
    else url.searchParams.delete("debug");
    window.history.replaceState(null, "", url.toString());
  }, [activeRoom, debugQuad]);

  const updateProfile = (next: RoomProfile) => {
    setProfile(next);
    try {
      localStorage.setItem(PROFILE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage write failure
    }
  };

  const toggleDebugQuad = () => {
    const next = !debugQuad;
    setDebugQuad(next);
    if (next && !activeRoom) {
      setActiveRoom({ roomCode: generateRoomCode(6), initialSlug: "lat-mat", forceSandbox: !backendOnline });
    }
  };

  const stageTheme = activeRoom && roomTheme ? roomTheme : MATAU_LOBBY_THEME;
  const showShell = !activeRoom || (!debugQuad && waiting);

  const page = (
    <div className={showShell ? "aurora-shell" : "relative min-h-screen flex flex-col text-[#F5F2E8]"}
      data-low-motion={showShell ? lowMotion : undefined}>
      {activeRoom && !lowMotion && <Suspense fallback={null}><DynamicStage3D theme={stageTheme}/></Suspense>}

      <TopHeaderBar
        lobby={showShell}
        debugQuad={debugQuad}
        onToggleDebugQuad={toggleDebugQuad}
        onGoHome={() => {
          setActiveRoom(null);
          setRoomTheme(null);
        }}
      />

      <main className="flex-1">
        {!activeRoom ? (
          <LobbyScreen
            catalog={catalog}
            liveSlugs={liveSlugs}
            backendOnline={backendOnline}
            profile={profile}
            onChangeProfile={updateProfile}
            onEnterRoom={(route) => setActiveRoom(route)}
          />
        ) : debugQuad ? (
          <DebugQuadView
            roomCode={activeRoom.roomCode}
            initialSlug={activeRoom.initialSlug}
            forceSandbox={activeRoom.forceSandbox}
            catalog={catalog}
            liveSlugs={liveSlugs}
            onThemeChange={setRoomTheme}
            onExitAll={() => {
              setDebugQuad(false);
              setActiveRoom(null);
              setRoomTheme(null);
            }}
          />
        ) : (
          <RoomShell
            roomCode={activeRoom.roomCode}
            guestToken={getOrCreateGuestToken("primary")}
            onWaitingChange={setWaiting}
            initialUnit={activeRoom.unit} practice={activeRoom.practice}
            initialSlug={activeRoom.initialSlug}
            profile={profile}
            spectator={activeRoom.spectator}
            forceSandbox={activeRoom.forceSandbox}
            catalog={catalog}
            liveSlugs={liveSlugs}
            onChangeProfile={updateProfile}
            onThemeChange={setRoomTheme}
            onExitRoom={() => {
              setActiveRoom(null);
              setRoomTheme(null);
            }}
          />
        )}
      </main>

      <OnboardingTour />
      <SettingsModal />
    </div>
  );
  return ENV.SOLO_ENABLED ? <PremiumAccessProvider>{page}</PremiumAccessProvider> : page;
}
