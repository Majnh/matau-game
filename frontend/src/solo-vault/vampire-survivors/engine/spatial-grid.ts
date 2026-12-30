// Each insertion owns a link. Distinct cells sharing a hash bucket are disambiguated by coordinates.
export class SpatialGrid{
  private readonly heads:Int32Array;
  private readonly next:Int32Array;
  private readonly ids:Int32Array;
  private readonly xs:Float64Array;
  private readonly ys:Float64Array;
  private count=0;
  constructor(readonly cellSize=96,capacity=1500){
    if(!Number.isFinite(cellSize)||cellSize<=0||!Number.isSafeInteger(capacity)||capacity<1)throw new RangeError();
    this.heads=new Int32Array(capacity*2).fill(-1);
    this.next=new Int32Array(capacity);
    this.ids=new Int32Array(capacity);
    this.xs=new Float64Array(capacity);
    this.ys=new Float64Array(capacity);
  }
  clear(){
    this.heads.fill(-1);
    this.count=0;
  }
  private hash(x:number,y:number){
    return ((Math.imul(x,73856093)^Math.imul(y,19349663))>>>0)%this.heads.length;
  }
  insert(id:number,x:number,y:number){
    if(this.count===this.ids.length)throw new RangeError("Grid full");
    const i=this.count++,h=this.hash(Math.floor(x/this.cellSize),Math.floor(y/this.cellSize));
    this.ids[i]=id;
    this.xs[i]=x;
    this.ys[i]=y;
    this.next[i]=this.heads[h]!;
    this.heads[h]=i;
  }
  queryRect(minX:number,minY:number,maxX:number,maxY:number,out:number[]|Int32Array){
    const s=this.cellSize,x0=Math.floor(minX/s),x1=Math.floor(maxX/s),y0=Math.floor(minY/s),y1=Math.floor(maxY/s);
    let n=0;
    if(!Number.isSafeInteger(x0)||!Number.isSafeInteger(x1)||!Number.isSafeInteger(y0)||!Number.isSafeInteger(y1))
      throw new RangeError("Invalid bounds");
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
      for(let i=this.heads[this.hash(x,y)]!;i!==-1;i=this.next[i]!){
        const px=this.xs[i]!,py=this.ys[i]!;
        if(px<minX||px>maxX||py<minY||py>maxY||Math.floor(px/s)!==x||Math.floor(py/s)!==y)continue;
        if(n===out.length&&!Array.isArray(out))throw new RangeError("Query buffer full");
        out[n++]=this.ids[i]!;
      }
    }
    if(Array.isArray(out))out.length=n;
    return n;
  }
}
