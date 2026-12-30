export const cooldownMultiplier=(reduction:number)=>Math.max(0.10,1-reduction);
export function xpRequired(level:number){
  if(!Number.isSafeInteger(level)||level<1)throw new RangeError("Invalid level");
  if(level<=20)return 10*level-5+(level===20?600:0);
  if(level<=40)return 13*level-6+(level===40?2400:0);
  return 16*level-8;
}
export const evolutionEligible=(seconds:number)=>seconds>=600;
