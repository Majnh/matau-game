// v1.0.1f in docs/references/balatro-wiki-data/Blinds_and_Antes.md
const bases=[
  [300,800,2000,5000,11000,20000,35000,50000],
  [300,900,2600,8000,20000,36000,60000,100000],
  [300,1000,3200,9000,25000,60000,110000,200000]
];
export const stakes=["white","red","green","black","blue","purple","orange","gold"].map((key,i)=>({
  key,targets:bases[i>=5?2:i>=2?1:0]!,small:i?0:3,eternal:i>=3,discardPenalty:Number(i>=4),perishable:i>=6,rental:i>=7
}));
export function anteBase(stake:string,ante:number){
  const targets=stakes.find(x=>x.key===stake)!.targets;
  if(ante<1)return 100;
  if(ante<=8)return targets[ante-1]!;
  const c=ante-8,raw=targets[7]!*(1.6+(.75*c)**(1+.2*c))**c;
  if(!Number.isFinite(raw))return Infinity;
  const scale=10**(Math.floor(Math.log10(raw))-1);
  return Math.floor(raw/scale)*scale;
}
