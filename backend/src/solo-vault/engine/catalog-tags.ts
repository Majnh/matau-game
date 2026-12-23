import type {Pack} from "../../contracts/solo";
export const freePacks:Partial<Record<string,Pack["packType"]>>={
  Charm:"arcana",Meteor:"celestial",Standard:"standard",Buffoon:"buffoon",Ethereal:"spectral"
};
export const tags=["Uncommon","Rare","Negative","Foil","Holographic","Polychrome","Investment","Voucher","Boss",
  "Standard","Charm","Meteor","Buffoon","Handy","Garbage","Ethereal","Coupon","Double","Juggle","D6","Top-up","Speed","Orbital","Economy"];
export const laterTags=new Set(["Negative","Standard","Meteor","Buffoon","Handy","Garbage","Ethereal","Top-up","Orbital"]);
