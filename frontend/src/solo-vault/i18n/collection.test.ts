import { expect,it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { JokerInstance } from "../../contracts/solo";
import { jokerText } from "./joker-text";
import { challengeText } from "./challenges";
import { describeJoker } from "./joker-descriptions";
import { BOSS_DESCRIPTIONS,DECK_INFO,PLANET_HAND_MAP,POKER_HAND_INFO,SPECTRAL_INFO,STAKE_INFO,
  TAG_DESCRIPTIONS,TAROT_INFO,VOUCHER_DESCRIPTIONS,type BiText } from "./solo-i18n";

it("supplies both languages for every collection group",()=>{
  const groups:[number,BiText[]][]=[
    [150,Object.values(jokerText)],[20,challengeText],[22,Object.values(TAROT_INFO).map(x=>x.desc)],
    [12,Object.values(PLANET_HAND_MAP).map(x=>POKER_HAND_INFO[x.hand]!.name)],
    [18,Object.values(SPECTRAL_INFO).map(x=>x.desc)],[32,Object.values(VOUCHER_DESCRIPTIONS)],
    [24,Object.values(TAG_DESCRIPTIONS)],[30,Object.values(BOSS_DESCRIPTIONS)],
    [15,Object.values(DECK_INFO).map(x=>x.desc)],[8,Object.values(STAKE_INFO).map(x=>x.desc)]
  ];
  for(const [size,rows] of groups){
    expect(rows).toHaveLength(size);
    for(const row of rows)for(const lang of ["vi","en"] as const)expect(row[lang].trim()).not.toBe("");
  }
});
it("renders the correct ability for shared sprite positions and live counters",()=>{
  const j={order:41,state:{chips:24,xMult:2.5,mult:4,counter:2}} as JokerInstance;
  expect(describeJoker(j,"en")).toContain("Aces");
  expect(describeJoker({...j,order:124},"vi")).toContain("Hiện tại +24 Chips");
  expect(describeJoker({...j,order:70},"en")).toContain("Currently X2.5 Mult");
  expect(describeJoker({...j,order:58},"en")).toContain("Currently +4 Mult");
  for(let order=1;order<=150;order++){
    for(const lang of ["vi","en"] as const){
      const text=describeJoker({...j,order},lang);
      expect(renderToStaticMarkup(createElement("span",null,text))).not.toMatch(/NaN|undefined/);
    }
  }
});
