import type { LocaleCode } from "../../../contracts";
import type { RoyalAction, RoyalRole, RoyalView } from "../../../contracts/games";
import { Key, sound } from "../../kit";
import { royal } from "./i18n";

interface Props {
  view: RoyalView;
  locale: LocaleCode;
  coins: number;
  role?: RoyalRole;
  target?: string;
  coup: boolean;
  onSelectRole: (role: RoyalRole) => void;
  onSelectUnmaskMode: () => void;
  onPlay: (action: RoyalAction) => void;
}

export function ActionConsole({view,locale,coins,role,target,coup,onSelectRole,onSelectUnmaskMode,onPlay}:Props) {
  const vi=locale==="vi";
  const {turn,price,forced}=view;
  const needsTarget = coup || (role && royal(role,locale).needsTarget);
  const confirm = () => {
    if (coup && target) onPlay({type:"unmask",turn,target});
    else if (role) onPlay({type:"claim",turn,role,target:needsTarget?target:undefined});
  };

  return <div className="mt-console">
    {!forced && <div className="mt-roles">
      {view.roles.map(id=>{
        const r=royal(id,locale);
        const real=view.hand.some(c=>c.role===id);
        return <button key={id} type="button" data-role={id} aria-pressed={role===id} title={r.hint}
          disabled={id==="assassin" && coins<3} onClick={()=>{sound.playCardLift();onSelectRole(id);}}>
          <b>{r.label}</b>
          <small className={real?"real":""}>{r.tag} ◉ · {real ? (vi?"Thật":"Real") : (vi?"Nói dối":"Bluff")}</small>
        </button>;
      })}
    </div>}
    <div className="mt-moves">
      {!forced && <>
        <Key color="orange" code="income" onClick={()=>onPlay({type:"income",turn})}>
          {vi?"Thu +1":"Take +1"} ◉
        </Key>
        <Key color={coup?"red":"slate"} code="coup" disabled={coins<price} onClick={onSelectUnmaskMode}>
          {vi?"Đảo chính":"Coup"} −{price}
        </Key>
      </>}
      <Key code={coup?"unmask":"claim"} color={coup?"red":"cyan"}
        disabled={coup?(!target || coins<price):(!role || (needsTarget && !target))}
        onClick={confirm}>
        {coup ? (vi?"Xác nhận":"Confirm") : (vi?"Xưng vai":"Claim")}
      </Key>
    </div>
  </div>;
}
