import type {PlayingCard as Card,JokerInstance} from "../../contracts/solo";
export function evaluate(cards:Card[],jokers:JokerInstance[]=[]){
  const active=(order:number)=>jokers.some(j=>j.order===order&&!j.disabled);
  const need=active(18)?4:5,gap=active(69)?2:1,smeared=active(113);
  const sorted=cards.filter(c=>c.enhancement!=="stone").sort((a,b)=>b.rank-a.rank);
  const groups=sorted.filter((c,i)=>sorted[i-1]?.rank!==c.rank)
    .map(c=>sorted.filter(x=>x.rank===c.rank)).sort((a,b)=>b.length-a.length);
  const n=groups[0]?.length??0;
  // getTypeOfHand also reports two pair on four matching ranks.
  const flags={hasPair:n>=2,hasThreeOfAKind:n>=3,hasFourOfAKind:n>=4,hasTwoPair:n>=4||(groups[1]?.length??0)>=2};
  const flush=[0,1,2,3].map(s=>sorted.filter(c=>c.enhancement==="wild"||
    (smeared?c.suit%2===s:c.suit===s))).sort((a,b)=>b.length-a.length)[0]!;
  // Preserve the calculator's branch order when a rank belongs to several possible straights.
  const lines=sorted.slice(0,need===4?3:2).map(c=>[c]);
  if(sorted.length>=need){
    for(const c of sorted.slice(1)){
      for(const line of lines.slice()){
        const diff=line.at(-1)!.rank-c.rank;
        if(diff>0&&diff<=gap)lines.push([...line,c]);
      }
    }
    for(const ace of sorted.filter(c=>c.rank===14)){
      for(const line of lines.slice())if(line.at(-1)!.rank<=gap+1)lines.push([...line,ace]);
    }
  }
  const straight=lines.at(-1)??[];
  const hasFlush=flush.length>=need,hasStraight=straight.length>=need;
  const house=n===3&&groups[1]?.length===2;
  const index=n===5?hasFlush?0:2:house?hasFlush?1:5:hasFlush&&hasStraight?3:n===4?4:
    hasFlush?6:hasStraight?7:n===3?8:flags.hasTwoPair?9:n===2?10:11;
  const chosen=index===3?[...straight,...flush]:index===6?flush:index===7?straight:index===9?
    groups.slice(0,2).flat():index===5||index<=2?cards:groups[0]??[];
  const splash=active(52);
  const involvedCards=cards.filter(c=>splash||c.enhancement==="stone"||chosen.includes(c));
  return {index,...flags,hasFlush,hasStraight,involvedCards};
}
