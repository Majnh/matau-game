// Mulberry32 is for replayable simulation only.
function stream(seed:number,tape?:number[]){
  let n=seed|0;
  const draw=()=>{
    n=(n+0x6d2b79f5)|0;
    let x=Math.imul(n^(n>>>15),1|n);
    x^=x+Math.imul(x^(x>>>7),61|x);
    const result=((x^(x>>>14))>>>0)/4294967296;
    tape?.push(result);
    return result;
  };
  return Object.assign(draw,{state:()=>n});
}
export function createRng(seed:number,tape?:number[],cosmeticSeed=seed^0x9e3779b9){
  const gameplayRng=stream(seed,tape),cosmeticRng=stream(cosmeticSeed);
  return {gameplayRng,cosmeticRng,rngState:():[number,number]=>[gameplayRng.state(),cosmeticRng.state()]};
}
