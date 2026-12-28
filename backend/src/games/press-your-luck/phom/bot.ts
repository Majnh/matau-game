import {mayTake,type State} from "./rules";
import {options,meld} from "./cards";
import {pairs,targets} from "./analysis";
import {rank} from "../../french";

export function bot(s:State){
  const p=s.players[s.actor]!,turn=s.turn;
  if(!s.discard)return {type:mayTake(s)?"take":"draw",turn};
  const table=targets(s,s.actor);
  const next=s.players[(s.actor+1)%s.players.length]!;
  const known=[...s.spent,...p.hand,...s.players.flatMap(q=>q.taken)];
  function cost(plan:ReturnType<typeof options>[number]){
    if(!plan.score)return -100;
    const loose=plan.loose.filter(c=>!plan.groups.length||!table.some(t=>meld([...t.group,c])));
    const danger=next.taken.some(c=>pairs([c,plan.c]).length)?8:0;
    const safe=known.filter(c=>rank(c)===rank(plan.c)).length>=3?3:0;
    return loose.reduce((n,c)=>n+rank(c),0)+(p.drops>=3?danger-safe:-3*pairs(loose).length);
  }
  const plans=options(p.hand,p.taken).map(plan=>({card:plan.c,cost:cost(plan)}));
  plans.sort((a,b)=>a.cost-b.cost);
  return {type:"discard",cards:[plans[0]!.card],turn};
}
