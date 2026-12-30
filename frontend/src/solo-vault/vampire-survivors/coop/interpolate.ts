type Point={x:number;y:number};
export const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;

export class Track<T extends Point> {
  readonly items:T[]=[];
  private byId=new Map<number,{item:T;fromX:number;fromY:number;x:number;y:number;kind:number;seen:number}>();
  private frame=0;

  constructor(private width:number,private create:()=>T,private apply:(t:T,data:number[],i:number)=>void) {}
  get(id:number){return this.byId.get(id)?.item}

  update(data:number[],delta=false) {
    this.frame++;
    for(const v of this.byId.values()){
      v.fromX=v.item.x;v.fromY=v.item.y;
    }
    for(let i=0;i<data.length;i+=this.width){
      const id=data[i]!,kind=data[i+1]!,x=data[i+2]!,y=data[i+3]!;
      if(kind<0){this.byId.delete(id);continue}
      let v=this.byId.get(id);
      if(!v || v.kind!==kind || Math.abs(v.x-x)+Math.abs(v.y-y)>250){
        const item=this.create();
        item.x=x;item.y=y;
        v={item,kind,fromX:x,fromY:y,x,y,seen:this.frame};
        this.byId.set(id,v);
      }
      v.x=x;v.y=y;v.seen=this.frame;
      this.apply(v.item,data,i);
    }
    this.items.length=0;
    for(const [id,v] of this.byId){
      if(!delta && v.seen!==this.frame)this.byId.delete(id);
      else this.items.push(v.item);
    }
  }
  interpolate(t:number) {
    for(const v of this.byId.values()){
      v.item.x=lerp(v.fromX,v.x,t);
      v.item.y=lerp(v.fromY,v.y,t);
    }
  }
}
