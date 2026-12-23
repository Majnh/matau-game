import {useState} from "react";
import {useI18n} from "../../i18n/use-i18n";
import {Link2,BookOpen} from "lucide-react";
export function RemoteGuideBanner({roomCode,seatCount,onOpenRules}:{
  roomCode:string;seatCount:number;minPlayers:number;onOpenRules:()=>void
}){
  const {locale}=useI18n(),vi=locale==="vi";
  const [copied,set]=useState(false);
  const invite=async()=>{
    const url=new URL(location.href);
    url.searchParams.delete("debug");url.searchParams.set("room",roomCode);
    try{await navigator.clipboard.writeText(url.toString());set(true);setTimeout(()=>set(false),2000);}
    catch{window.prompt(vi?"Liên kết phòng":"Room link",url.toString());}
  };
  return <div className="arc-invite">
    <b>#{roomCode} · {seatCount} {vi?"người":"players"}</b>
    <button onClick={invite}><Link2 size={15}/>{copied?(vi?"Đã chép":"Copied"):(vi?"Mời bạn":"Invite")}</button>
    <button onClick={onOpenRules}><BookOpen size={15}/>{vi?"Luật chơi":"Rules"}</button>
  </div>;
}
