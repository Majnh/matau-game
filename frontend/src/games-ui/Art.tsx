import { useId } from "react";

// Each suit uses its own two-tone, enamel-style silhouette on a patterned foil field.
const symbols: Record<string,[string,string,string,string?]> = {
  duke:["#ffae19","M7 15l13 14 12-20 12 20 13-14-6 34H13Z M14 54h36",
    "M26 35l6-8 6 8-6 8Z M13 36h5v6h-4z M46 36h5l-1 6h-4z","#fa2859"],
  assassin:["#9b8ce9","M12 50L42 12l13-3-3 15-35 30Z M11 36l17 17-5 5L6 41Z",
    "M21 39l26-22-22 26Z M5 53l6-6 6 6-6 6Z","#ff4055"],
  captain:["#19bae0","M26 22h12v21l9-5-4-4 16-6-2 16-5-2q-8 12-20 16Q18 52 12 42l-5 2-2-16 16 6-4 4 9 5Z",
    "M22 14a10 10 0 1 0 20 0 10 10 0 1 0-20 0 M12 21h40v7H12Z","#ffd35d"],
  contessa:["#f34467","M32 6Q45 16 55 14v17Q53 50 32 59 11 50 9 31V14Q20 16 32 6Z",
    "M32 16l5 11 11 3-11 4-5 12-5-12-11-4 11-3Z","#fff393"],
  envoy:["#26bf85","M6 15h52v36H6Z M6 16l26 22 26-22 M6 51l20-18 M58 51L38 33",
    "M24 34a8 8 0 1 0 16 0 8 8 0 1 0-16 0","#ffb733"],
  inquisitor:["#b078f0","M4 32Q32-6 60 32 32 70 4 32Z","M19 32a13 13 0 1 0 26 0 13 13 0 1 0-26 0 M32 24l5 8-5 8-5-8Z","#ffda57"],
  wasabi:["#ff4c23","M9 52Q34 52 36 15Q52 7 56 26 48 59 9 52Z","M31 19l9-6 6-10 6 1-3 10 10 6-9 4-6-4-6 6Z","#7cd354"],
  wagyu:["#f87e52","M8 29Q17 3 40 11 65 22 53 40 39 56 18 54 1 49 8 29Z",
    "M18 28Q25 14 41 20 55 27 44 35 19 54 15 42Z M20 28l11 10 M30 22l11 10","#be303c"],
  dumpling:["#ffbf43","M5 41Q9 16 32 15 53 16 59 41 37 62 5 41Z",
    "M6 36l-1-8 6-1 2-9 7 1 4-8 7 3 7-4 6 8 7 1 2 8 6 2-1 9Q27 12 6 36Z","#fff6cc"],
  dessert:["#fc6991","M8 29l38-15 10 14v22H8Z M8 41h48",
    "M8 29l38-15 10 14v6l-7 4-8-4-8 4-8-4-8 4-9-4Z M32 14a7 7 0 1 0 14 0 7 7 0 1 0-14 0","#fff6cd"],
  tea:["#d398ff","M12 18h40l-6 40H18Z M15 30h34",
    "M31 17l9-14h6l-9 14 M9 16h46v7H9Z M22 46h5v5h-5z M31 39h5v5h-5z M38 47h5v5h-5z","#fbbb52"],
  chili:["#e83620","M6 48Q32 48 33 20 44 2 57 21 48 66 6 48Z","M29 20l12-8 4-8h7l-3 10 9 5-9 6-5-5-8 7Z","#65cd45"],
  hotpot:["#f55a30","M6 29h52l-9 21H15Z M22 55h20 M4 35h5 M55 35h5",
    "M6 29Q30 16 58 29 30 42 6 29Z M21 20q4-4 0-11 M33 19q4-5 0-13 M45 21q4-4 0-11","#ffde5b"],
  flame:["#ff6620","M13 26Q21 33 24 7q15 6 15 19l8-10Q70 51 32 58 5 54 13 26Z","M32 55Q17 48 31 28l8 11 3-5q8 16-10 21Z","#fff468"]
};
export function Art({id}: {id:string}) {
  const roles=["duke","captain","assassin","contessa","envoy","inquisitor"];
  const court=/^[KQJ][♠♥♣♦]$/.test(id);
  const pos=court?(id[0]==="K"?0:id[0]==="Q"?3:4):roles.indexOf(id);
  if(pos>=0)return <span aria-hidden="true" className="mt-portrait" style={{backgroundPosition:(pos%3)*50+"% "+(pos>2?100:0)+"%"}}/>;
  if(/[♠♥♣♦]$/.test(id))return <span className="mt-pip">{id.slice(0,-1)}</span>;
  const grad = useId();
  if (/^\d+$/.test(id)) return <span className="mt-digits">{id}</span>;
  const [color,path,detail,fill] = symbols[id] ?? symbols.duke!;
  return <svg className="mt-art" viewBox="0 0 64 64" aria-hidden="true">
    <defs><linearGradient id={grad} x1="0" y1="0" x2=".5" y2="1">
      <stop stopColor="#fffac0"/><stop offset=".45" stopColor={color}/><stop offset=".88" stopColor={color}/><stop offset="1" stopColor="#893344"/>
    </linearGradient></defs>
    <g stroke="#331837" strokeWidth="2.8" strokeLinejoin="round" strokeLinecap="round">
      <path d={path} fill={"url(#"+grad+")"}/><path d={detail} fill={fill} strokeWidth="2"/>
    </g>
    <path fill="#fffef1" stroke="#77466a" strokeWidth=".8" d="M9 5l2 6 5 2-5 1-2 6-2-6-5-1 5-2Z M54 42l2 7 6 2-6 2-2 7-2-7-6-2 6-2Z"/>
  </svg>;
}
