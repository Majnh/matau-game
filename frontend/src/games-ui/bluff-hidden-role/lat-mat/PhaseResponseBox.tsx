import type { LocaleCode } from "../../../contracts";
import type { RoyalAction, RoyalView } from "../../../contracts/games";
import { Key } from "../../kit";

interface PhaseResponseBoxProps {
  view: RoyalView;
  locale: LocaleCode;
  selectedCardId?: string;
  onChallengeNow: () => void;
  onPlay: (action: RoyalAction) => void;
}

export function PhaseResponseBox({view,locale,selectedCardId,onChallengeNow,onPlay}:PhaseResponseBoxProps) {
  const vi = locale==="vi";
  const {phase,turn}=view;
  if (phase==="respond") return <>
    <Key color="red" code="challenge" onClick={onChallengeNow}>{vi?"Bắt bài!":"Challenge!"}</Key>
    <Key code="pass" onClick={()=>onPlay({type:"respond",turn,challenge:false})}>{vi?"Cho qua":"Pass"}</Key>
  </>;
  if (phase==="lose" || phase==="exchange") {
    const valid=view.hand.find(c=>c.id===selectedCardId);
    return <Key code={phase} color={phase==="lose"?"red":"cyan"} disabled={!valid}
      onClick={()=>valid && onPlay({type:phase,turn,card:valid.id})}>
      {phase==="lose" ? (vi?"Xác nhận lật bỏ":"Reveal this card") : (vi?"Xác nhận đổi lá":"Swap this card")}
    </Key>;
  }
  return <>
    <Key code="keep" onClick={()=>onPlay({type:"inspect",turn,replace:false})}>{vi?"Giữ nguyên":"Keep card"}</Key>
    <Key color="red" code="inspect" onClick={()=>onPlay({type:"inspect",turn,replace:true})}>{vi?"Ép đổi lá":"Force swap"}</Key>
  </>;
}
