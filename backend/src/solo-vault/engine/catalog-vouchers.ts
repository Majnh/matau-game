export const vouchers=[
  ["Overstock","Overstock Plus"],["Clearance Sale","Liquidation"],["Hone","Glow Up"],["Reroll Surplus","Reroll Glut"],
  ["Crystal Ball","Omen Globe"],["Telescope","Observatory"],["Grabber","Nacho Tong"],["Wasteful","Recyclomancy"],
  ["Tarot Merchant","Tarot Tycoon"],["Planet Merchant","Planet Tycoon"],["Seed Money","Money Tree"],["Blank","Antimatter"],
  ["Magic Trick","Illusion"],["Hieroglyph","Petroglyph"],["Director's Cut","Retcon"],["Paint Brush","Palette"]
].flatMap(([first,second])=>[{key:first!,requires:undefined},{key:second!,requires:first!}]);
