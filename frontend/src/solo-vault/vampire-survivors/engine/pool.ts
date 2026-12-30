export const capacities={enemies:1500,projectiles:800,pickups:1200,damageEvents:300} as const;

// Stable slot IDs, dense iteration. Callers initialize all fields when reusing a slot.
export class Pool<T>{
  readonly items:T[];
  readonly ids:Int32Array;
  private readonly positions:Int32Array;
  size=0;
  constructor(capacity:number,factory:(id:number)=>T){
    this.items=Array.from({length:capacity},(_,i)=>factory(i));
    this.ids=Int32Array.from(this.items,(_,i)=>i);
    this.positions=this.ids.slice();
  }
  acquire(){
    return this.size===this.ids.length?-1:this.ids[this.size++]!;
  }
  // Preserve both the dense iteration order and the free list for deterministic migration.
  save(){
    // Never send the untouched tail of a preallocated pool.
    let end=this.ids.length;
    while(end>this.size && this.ids[end-1]===end-1)end--;
    const ids=Array.from(this.ids.subarray(0,end));
    return {ids,active:ids.slice(0,this.size).map(id=>this.items[id]!)};
  }
  restore({ids,active}:{ids:number[];active:T[]}){
    if(ids.length>this.ids.length || new Set(ids).size!==ids.length || active.length>ids.length)
      throw Error("Invalid pool");
    for(let i=ids.length;i<this.ids.length;i++)this.ids[i]=this.positions[i]=i;
    for(let i=0;i<ids.length;i++){
      const id=ids[i]!;
      if(!Number.isInteger(id)||id<0||id>=ids.length)throw Error("Invalid slot");
      this.ids[i]=id;this.positions[id]=i;
      if(i<active.length)this.items[id]=active[i]!;
    }
    this.size=active.length;
  }
  release(id:number){
    const i=this.positions[id];
    if(i===undefined||i>=this.size)return false;
    const last=this.ids[--this.size]!;
    this.ids[i]=last;
    this.positions[last]=i;
    this.ids[this.size]=id;
    this.positions[id]=this.size;
    return true;
  }
}
export function createPools<E,P,I,D>(enemy:()=>E,projectile:()=>P,pickup:()=>I,damage:()=>D){
  return {enemies:new Pool(capacities.enemies,enemy),projectiles:new Pool(capacities.projectiles,projectile),
    pickups:new Pool(capacities.pickups,pickup),damageEvents:new Pool(capacities.damageEvents,damage)};
}
