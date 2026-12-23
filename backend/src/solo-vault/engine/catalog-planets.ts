// handChips, balatro-sim.js (MIT, see LICENSE). Index is hand priority.
export const planets=["Eris","Ceres","Planet X","Neptune","Mars","Earth","Jupiter","Saturn","Venus","Uranus","Mercury","Pluto"];
export const hands=["Flush Five","Flush House","Five of a Kind","Straight Flush","Four of a Kind","Full House","Flush","Straight","Three of a Kind","Two Pair","Pair","High Card"];
export const handChips=[
  [160,16,50,3],[140,14,40,4],[120,12,35,3],[100,8,40,4],[60,7,30,3],[40,4,25,2],
  [35,4,15,2],[30,4,30,3],[30,3,20,2],[20,2,20,1],[10,2,15,1],[5,1,10,1]
] as const;
export function levelStats(index:number,level=1){
  const [c,m,dc,dm]=handChips[index]!;
  return {level,chips:c+dc*(level-1),mult:m+dm*(level-1)};
}
export const handLevels=()=>hands.map((name,i)=>({name,...levelStats(i),playedCount:0,playedThisRound:0,secretUnlocked:i>=3}));
