import type {Score} from "../../contracts/solo";
export type BigNum=[mantissa:number,exponent:number];
// Keep small values unscaled to avoid rounding integer boundaries on every retrigger.
export function big(n:Score):BigNum{
  if(n==="naneinf")return [1,309];
  const [m,e]=String(n).split("e");
  return [Number(m),Number(e??0)];
}
export function times([a,b]:BigNum,[c,d]:BigNum):BigNum{
  const v=a*c;
  return v===0?[0,0]:v>1e13?[v/1e13,b+d+13]:[v,b+d];
}
export function plus([a,b]:BigNum,[c,d]:BigNum):BigNum{
  if(!a)return [c,d];
  if(!c)return [a,b];
  return b>d?[a+c*10**(d-b),b]:[c+a*10**(b-d),d];
}
export function value([m,e]:BigNum,floor=false):Score{
  if(!m)return 0;
  if(!Number.isFinite(m))return "naneinf";
  const power=Math.floor(Math.log10(Math.abs(m)));
  if(power+e>308||power+e===308&&m>10**power)return "naneinf";
  if(power+e>=11)return String(m/10**power)+"e"+(power+e);
  const n=m*10**e;
  return floor?Math.floor(n):n;
}
export const numeric=(s:Score)=>s==="naneinf"?Infinity:Number(s);
export function formatScore(s:Score){
  const n=numeric(s);
  return n>1e308?"naneinf":n<1e11?Math.floor(n).toLocaleString("en-US"):n.toExponential(2).replace("e+","e");
}
