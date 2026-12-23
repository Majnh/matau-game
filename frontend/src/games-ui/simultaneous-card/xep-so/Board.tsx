import { useLayoutEffect, useRef, useState } from "react";
import type { RowView } from "../../../contracts/games";
import { Burst, Card, Fan, Key, Stage, person, sound, useTable, type Props } from "../../kit";
import { copy, numeral, numberOf } from "./i18n";

const info = (card:string) => numeral(numberOf(card));
const center = (el:Element) => {
  const b = el.getBoundingClientRect();
  return {x:b.left+b.width/2, y:b.top+b.height/2};
};

// Play public moves from the previous rows. Hidden picks never enter the animation layer.
function useReveal(v:RowView, quiet:boolean) {
  const grid=useRef<HTMLDivElement>(null);
  const previous=useRef(v);
  const [rows,display]=useState(v.rows);
  const [fire,burn]=useState(-1);
  const [busy,lock]=useState(false);
  const moveKey=v.moves.map(m=>m.card).join(",")+"|"+v.revealed.map(m=>m.card).join(",");
  useLayoutEffect(()=>{
    const old=previous.current;
    previous.current=v;
    const table=grid.current!.closest(".mt-table")!;
    const prior=new Set(old.moves.map(m=>m.card));
    const moves=v.moves.filter(m=>!prior.has(m.card));
    const reveal=[...moves,...v.revealed];
    if(quiet || old===v || !reveal.length) {
      display(v.rows);lock(false);burn(-1);
      return;
    }
    burn(-1);
    const timers:number[]=[], ghosts:HTMLElement[]=[];
    const later=(ms:number,fn:()=>void)=>timers.push(window.setTimeout(fn,ms));
    const find=(id:string)=>Array.from(table.querySelectorAll("[data-seat]")).find(e=>e.getAttribute("data-seat")===id) ?? table;
    const origin=center(table);
    const ghost=(label:string,at:{x:number;y:number})=>{
      const el=document.createElement("span");
      el.className="mt-flight";
      el.textContent=label;
      el.style.left="calc(50% + "+(at.x-origin.x)+"px)";
      el.style.top="calc(50% + "+(at.y-origin.y)+"px)";
      table.append(el);
      ghosts.push(el);
      return el;
    };
    lock(true);
    const lines=old.rows.map(r=>[...r]);
    display(lines);
    const flipped = old.revealed.length>0;
    if(!flipped) sound.playCardSnap();
    reveal.forEach((m,i)=>{
      const from=center(find(m.id));
      const el=ghost(String(numberOf(m.card)),from);
      if(!flipped) el.animate([{transform:"rotateY(180deg)",color:"transparent",background:"#347fa7"},
        {transform:"rotateY(90deg)",color:"transparent",offset:.5},{transform:"rotateY(0deg)"}],{duration:290});
      if(i>=moves.length) {
        el.animate([{opacity:1},{opacity:0}],{delay:320,duration:120,fill:"forwards"});
        return;
      }
      const ms=(flipped?0:320)+i*255;
      later(ms,()=>{
        const row=grid.current!.children[moves[i]!.row]!;
        const move=moves[i]!;
        const line=lines[move.row]!;
        const dest=center(row.children[move.taken.length===5?5:move.taken.length?0:line.length]!);
        el.animate([{transform:"translate(0,0)"},{transform:"translate("+(dest.x-from.x)+"px,"+(dest.y-from.y)+"px)"}],
          {duration:220,easing:"cubic-bezier(.22,.78,.32,1)",fill:"forwards"});
      });
      later(ms+218,()=>{
        const move=moves[i]!, line=lines[move.row]!;
        const row=grid.current!.children[move.row]!;
        el.remove();
        if(move.taken.length) {
          burn(move.row);
          sound.playAlert();
          later(390,()=>burn(-1));
          move.taken.forEach((card,j)=>{
            const at=center(row.children[j]!);
            const chip=ghost(String(numberOf(card)),at);
            chip.animate([{transform:"rotate(0)"},{transform:"translate("+(from.x-at.x)+"px,"+(from.y-at.y)+"px) rotate(290deg) scale(.4)",opacity:0}],
              {duration:420,delay:j*33,fill:"forwards"});
          });
          line.length=0;
        } else sound.playClack(1+i*.09);
        line.push(move.card);
        display(lines.map(r=>r.slice()));
      });
    });
    later((flipped?0:320)+moves.length*255+470,()=>{
      display(v.rows);lock(false);
      for(const el of ghosts) el.remove();
    });
    return ()=>{timers.forEach(clearTimeout);ghosts.forEach(el=>el.remove());};
  },[moveKey,quiet]);
  return {grid,rows,fire,busy};
}

export function Board(p:Props) {
  const v=p.room.gameView as RowView;
  const {locale:l,me,canPlay,quiet}=useTable(p);
  const {grid,rows,fire,busy}=useReveal(v,quiet);
  const self=v.players.find(x=>x.id===me);
  const [choice,set]=useState({turn:0,card:"",cool:false});
  const {turn}=v;
  const pick=choice.turn===turn?choice:{turn,card:"",cool:false};
  const choose=canPlay && v.choosingRow===me && !busy;
  const play=canPlay && !v.choosingRow && !v.selected && !busy;
  const status=v.choosingRow ? v.choosingRow===me ? copy.take[l] : person(p,v.choosingRow)+" "+copy.waits[l] :
    v.selected ? copy.pending[l]+" · "+numberOf(v.selected.card) : copy.choose[l];
  return <Stage p={p} actor={v.choosingRow??undefined} seats={v.players.map(x=>({id:x.id,detail:x.penalties+" ◆ "+(x.ready?"✓":""),count:x.cards,
    active:v.choosingRow?x.id===v.choosingRow:!x.ready}))}
    header={<div className="mt-banner">{copy.round[l]} {v.round} · #{turn} <span>{copy.limit[l]} {v.limit} ◆</span></div>}
    status={pick.cool&&play?copy.help[l]:v.choosingRow?status+" · "+numberOf(v.revealed[0]!.card):status}
    hand={v.hand.length>0 && <Fan count={v.hand.length}>{v.hand.map(c=><Card key={c} info={info(c)}
      disabled={!play} onClick={()=>set({...pick,card:c})} selected={(v.selected?.card??pick.card)===c} foil={numberOf(c)===55}/>)}</Fan>}
    controls={canPlay && !v.choosingRow ? <>
      <Key color={pick.cool?"orange":"red"} disabled={!play||self?.cooled} code="cool"
        onClick={()=>set({...pick,cool:!pick.cool})}>{self?.cooled?copy.used[l]:copy.cool[l]+" −3"} {pick.cool?"✓":""}</Key>
      <Key code="pick" disabled={!play || !pick.card} onClick={()=>p.play({type:"pick",...pick})}>
        {v.selected?copy.pending[l]:copy.lock[l]} {pick.card&&numberOf(pick.card)}</Key>
    </>:null}
    >
    <div ref={grid} className="mt-rows">
      {rows.map((line,i)=><button key={i} type="button" disabled={!choose} data-row={i}
        className={fire===i?"mt-impact":""} onClick={()=>p.play({type:"take",row:i,turn})}>
        {Array.from({length:6},(_,j)=><span key={j}>{line[j] ?
          <Card info={info(line[j]!)} compact/> : j===5?"✹":""}</span>)}
        <strong className="mt-price">◆ {line.reduce((n,c)=>n+info(c).cost,0)}</strong>
        {fire===i&&<Burst/>}
      </button>)}
    </div>
  </Stage>;
}
