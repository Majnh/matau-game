import { useLayoutEffect, useRef, useState } from "react";
import type { FeastView } from "../../../contracts/games";
import { Card, Fan, Key, Stage, sound, useTable, type Props } from "../../kit";
import { copy, dish } from "./i18n";

function usePass(v:FeastView, quiet:boolean) {
  const prev=useRef(v);
  const hub=useRef<HTMLDivElement>(null);
  useLayoutEffect(()=>{
    const old=prev.current;
    prev.current=v;
    if (old.turn===v.turn) return;
    const table=hub.current!.closest(".mt-table")!;
    const seats=[...table.querySelectorAll<HTMLElement>("[data-seat]")];
    const plates=v.players;
    const gains=plates.map((p,i)=>p.score-old.players[i]!.score);
    if (gains.some(g=>g>=5)) sound.playAlert(true);
    else sound.playCardSnap();
    if(quiet) return;
    const fx:HTMLElement[]=[];
    seats.forEach((seat,i)=>{
      const next=seats[(i+1)%seats.length]!;
      const gain=gains[i]!;
      if (gain) {
        const points=document.createElement("b");
        points.className="mt-points"+(gain>=5?" combo":"");
        points.textContent=(gain>0?"+":"")+gain+" ★";
        points.style.left=seat.offsetLeft+"px";
        points.style.top=(seat.offsetTop + (seat.offsetTop<90?40:-44))+"px";
        table.append(points);
        fx.push(points);
        if(gain>=5) seat.animate([{filter:"brightness(2)"},{filter:"hue-rotate(360deg)"}],{duration:670});
      }
      if (old.course!==v.course || !plates[i]?.remaining) return;
      const packet=document.createElement("i");
      packet.className="mt-packet";
      const x=seat.offsetLeft, y=seat.offsetTop, dx=next.offsetLeft-x, dy=next.offsetTop-y;
      packet.style.left=x+"px"; packet.style.top=y+"px";
      table.append(packet);
      fx.push(packet);
      packet.animate([
        {transform:"scale(.4) rotate(-20deg)",opacity:0},
        {transform:"translate("+ (dx*.5+dy*.12)+"px,"+(dy*.5-dx*.12)+"px) scale(1.08) rotate(12deg)",opacity:1},
        {transform:"translate("+dx+"px,"+dy+"px) scale(.5) rotate(32deg)",opacity:0}
      ],{duration:720,delay:90,fill:"both",easing:"ease-in-out"});
    });
    const clear=()=>fx.forEach(x=>x.remove());
    const timer=setTimeout(clear,1450);
    return ()=>{clearTimeout(timer);clear();};
  },[v.turn,quiet]);
  return hub;
}

export function Board(p:Props) {
  const v=p.room.gameView as FeastView;
  const {locale:l,me,canPlay,quiet}=useTable(p);
  const hub=usePass(v,quiet);
  const [pick,select]=useState("");
  const self=v.players.find(x=>x.id===me);
  const chosen=v.hand.find(c=>c.id===(v.selected??pick));
  const lock=!canPlay || !!v.selected;
  const plate=self?.plate ?? [];
  const last=plate.at(-1);
  return <Stage p={p} seats={v.players.map(x=>({id:x.id,detail:x.score+"★ "+x.tea+"🧋"+(x.ready?" ✓":""),count:x.remaining,active:!x.ready}))}
    header={<div className="mt-banner">{copy.course[l]} {v.course}/3 · #{v.turn}
      <span>{copy.sauce[l]} ×{self?.sauces??0} · {self?.tea??0} 🧋</span></div>}
    status={v.selected?copy.wait[l]:chosen?dish(chosen.dish,l).hint:copy.choose[l]}
    hand={v.hand.length>0&&<Fan count={v.hand.length}>{v.hand.map(c=><Card key={c.id}
      info={dish(c.dish,l)} disabled={lock} foil={c.dish==="wagyu"&&!!self?.sauces}
      onClick={()=>select(c.id)} selected={chosen?.id===c.id}/>)}</Fan>}
    controls={canPlay&&<Key code="pick" disabled={lock||!chosen}
      onClick={()=>p.play({type:"pick",turn:v.turn,card:chosen!.id})}>{v.selected?copy.wait[l]:copy.pick[l]} ↻</Key>}>
    <div ref={hub} className="mt-serving">
      <i className="mt-lantern"/><i className="mt-lantern"/>
      <div className="mt-platter" key={v.turn}>
        {plate.length ? plate.map((d,i)=><Card key={i} compact info={dish(d,l)} foil={i===plate.length-1}/>) :
          <span>{self?"✦":v.players.map(x=>x.plate.at(-1)).map((d,i)=>d&&<Card key={i} compact info={dish(d,l)}/>)}</span>}
      </div>
      <b>{last ? dish(last,l).label+" · "+self!.score+" ★" : p.manifest.title[l]}</b>
    </div>
  </Stage>;
}
