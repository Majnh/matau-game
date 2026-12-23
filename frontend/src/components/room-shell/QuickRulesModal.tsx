import {useEffect} from "react";
import {X} from "lucide-react";
import {useI18n} from "../../i18n/use-i18n";
import {tableFor} from "../../games-ui";
import type {GameManifest} from "../../contracts";
export function Rules({manifest:g}:{manifest:GameManifest}){
  const {pick,locale}=useI18n();
  const Example=tableFor(g.slug)?.Example;
  return <>
    <ul className="arc-rules">{g.quickRules?.map((r,i)=><li key={i}>{pick(r)}</li>)}</ul>
    {Example && <Example locale={locale}/>}
    {g.cardGuide && <div className="arc-guide">{Object.values(g.cardGuide).map(c=>
      <p key={c.name.en}><b>{pick(c.name)}</b> · {pick(c.effect)}</p>)}</div>}
  </>;
}
export function QuickRulesModal({open,manifest,onClose}:{open:boolean;manifest:GameManifest;onClose:()=>void}){
  const {pick,t}=useI18n();
  useEffect(()=>{
    if(!open)return;
    const key=(e:KeyboardEvent)=>{if(e.key==="Escape")onClose();};
    document.addEventListener("keydown",key);return ()=>document.removeEventListener("keydown",key);
  },[open,onClose]);
  if(!open)return null;
  return <div className="arc-shade" onClick={onClose}>
    <section role="dialog" aria-modal="true" className="arc-modal" onClick={e=>e.stopPropagation()}>
      <button className="arc-close" aria-label={t("close")} onClick={onClose}><X/></button>
      <h2>{pick(manifest.title)}</h2>
      <Rules manifest={manifest}/>
    </section>
  </div>;
}
