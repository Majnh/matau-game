/**
 * [AUTO-SYNCED CONTRACT FILE — DO NOT EDIT DIRECTLY IN FRONTEND]
 * Source of truth: backend/src/contracts/
 * Run `npm run sync` from the repository root after modifying contracts.
 */

export type SoloRole="OWNER"|"ADMIN"|"PLAYER";
export type SoloUser={role:"PLAYER";id:string;username:string;email:string;status:"ACTIVE"|"BANNED"};
export type SoloStaff={id:string;username:string;role:"OWNER"|"ADMIN"};
export type AdminQueue={staff:SoloStaff[];viewerRole:"OWNER"|"ADMIN";users:SoloUser[];requests:{id:string;username:string;email:string;note:string;expires_at:number}[]};
export type SoloPrefs={gameSpeed:1|2|4;volume:number;musicVolume?:number;crtEnabled:boolean;highContrastCards:boolean};
export type SoloProfile={
  prefs?:SoloPrefs;unlockAll?:boolean;
  progress?:Record<string,number>;blindsSeen?:string[];language:"vi"|"en";tutorialSkipped:boolean;decks:number[];wins:number[][];challenges:number[];
  discovered:string[];discoveryPercent:number;highScore:number;
};
export type Edition="foil"|"holo"|"polychrome"|"negative";
export type Enhancement="bonus"|"mult"|"wild"|"glass"|"steel"|"stone"|"gold"|"lucky";
export type Suit=0|1|2|3;
export type Rank=2|3|4|5|6|7|8|9|10|11|12|13|14;
export type PlayingCard={
  id:number;rank:Rank;suit:Suit;enhancement?:Enhancement;edition?:Edition;
  seal?:"gold"|"red"|"blue"|"purple";extraChips:number;debuffed:boolean;faceDown:boolean;
};
export type JokerDefinition={
  key:string;order:number;name:string;pos:[number,number];soulPos?:[number,number];rarity:1|2|3|4;cost:number;
  blueprint_compat:boolean;eternal_compat:boolean;perishable_compat:boolean;no_pool_flag?:string;
  unlock_condition?:{type:string;extra?:number|string|{count:number;enhancement?:string;e_key?:string;suit?:string;tally?:string;polychrome?:boolean};
    hidden?:boolean;ante?:number;n_rounds?:number;chips?:number;tarot_count?:number;planet_count?:number};
  yes_pool_flag?:string;enhancement_gate?:string;unlocked:boolean;
};
export type JokerInstance=JokerDefinition & {
  id:number;extraSellValue:number;sellValue:number;edition?:Edition;eternal:boolean;
  perishableRoundsLeft?:number;rental:boolean;disabled:boolean;faceDown?:boolean;pinned?:boolean;
  state:{mult:number;xMult:number;chips:number;counter:number;targetSuit?:Suit;targetRank?:Rank;targetHand?:number};
};
export type ConsumableInstance={
  id:number;set:"tarot"|"planet"|"spectral";key:string;cost:number;sellValue:number;negative?:boolean;extraSellValue?:number;
};
export type Score=number|string;
export type ScoreStepEvent={
  phase:0|1|2|3|4|5;sourceType:"hand"|"card"|"held_card"|"joker"|"consumable"|"deck"|"boss";
  sourceId:string|number;copiedByJokerId?:number;badgeText:string;
  badgeKind:"chips"|"mult"|"xmult"|"money"|"retrigger"|"level"|"shatter"|"debuff"|"blocked"|"balance";
  chips:Score;mult:Score;
};
export type SoloPhase="BLIND_SELECT"|"PLAYING_ROUND"|"CASH_OUT"|"SHOP"|"PACK_OPEN"|"VICTORY"|"GAME_OVER";
export type BlindSlot="SMALL"|"BIG"|"BOSS";
export type HandLevel={name:string;level:number;chips:number;mult:number;playedCount:number;playedThisRound:number;secretUnlocked:boolean};
export type ShopCard=JokerInstance|ConsumableInstance|(PlayingCard & {cost:number});
export type Pack={id:number;packType:"arcana"|"celestial"|"standard"|"buffoon"|"spectral";size:"normal"|"jumbo"|"mega";cost:number};
export type ActivePack=Pack & {choicesLeft:number;options:(PlayingCard|ShopCard)[];showHandCardsForTarget:boolean};
export type SoloRunView={
  phase:SoloPhase;deckKey:string;stakeKey:string;challengeId?:number;seed:string;isSeeded:boolean;master:boolean;
  ante:number;round:number;blindSlot:BlindSlot;blindStatuses:Record<BlindSlot,"UPCOMING"|"CURRENT"|"SKIPPED"|"DEFEATED">;
  upcomingTags:[string,string];queuedTags:string[];bossKey:string;bossDisabled:boolean;blindTarget:Score;roundScore:Score;
  handsLeft:number;discardsLeft:number;money:number;handSize:number;jokerSlotLimit:number;consumableSlotLimit:number;
  handLevels:HandLevel[];hand:PlayingCard[];drawPileCount:number;fullDeck:PlayingCard[];remainingDeck:PlayingCard[];
  jokers:JokerInstance[];consumables:ConsumableInstance[];vouchers:string[];forcedCardId?:number;
  cashOutLines:{labelKey:string;count?:number;amount:number}[];shopCards:ShopCard[];
  shopVoucher:{key:string;cost:number}|null;shopPacks:Pack[];activePack:ActivePack|null;rerollCost:number;
  lastUsedConsumable?:{set:"tarot"|"planet";key:string}|null;
  runStats:{bestHandScore:Score;mostPlayedHand:string;cardsPlayed:number;cardsDiscarded:number;cardsPurchased:number;
    blindsSkipped?:number;unusedDiscards?:number;tarotsUsed?:number;planetsUsed?:string[];timesRerolled:number;newDiscoveries:number;defeatedBy?:string};
  lastScoreSteps:ScoreStepEvent[];
};
export type SoloCommand=
 | {type:"startRun";deckKey?:string;stakeKey?:string;challengeId?:number;seed?:string;master?:boolean;ante?:number;bossKey?:string}
 | {type:"profile";language?:"vi"|"en";tutorialSkipped?:boolean;unlockAll?:boolean;prefs?:SoloPrefs}
 | {type:"resumeRun"|"selectBlind"|"skipBlind"|"rerollBoss"|"cashOut"|"buyVoucher"|"skipPack"|"rerollShop"|"leaveShop"|"continueEndless"}
 | {type:"playHand"|"discardHand"|"reorderHand"|"reorderJokers";ids:number[]}
 | {type:"sortHand";by:"rank"|"suit"}
 | {type:"sellJoker"|"sellConsumable"|"openPack";id:number}
 | {type:"useConsumable"|"pickPackOption";id:number;targetCardIds?:number[]}
 | {type:"buyShopItem";id:number;buyAndUse?:boolean;targetCardIds?:number[]};
export type SoloRequest={revision:number;command:SoloCommand};
export type SoloSnapshot={revision:number;profile:SoloProfile;run:SoloRunView|null;unlockedJokers?:number[];hasAlternateSave?:boolean};
export type BlindDefinition={id:string;key:string;name:string;factor:number;finisher:boolean;color:string;minAnte:number;reward:number};
export type SoloCatalog={
  decks:{key:string;unlock:string}[];stakes:{key:string;targets:number[]}[];
  challenges:string[];blinds:BlindDefinition[];bosses:BlindDefinition[];jokers:JokerDefinition[];
  tarots:string[];planets:string[];spectrals:string[];vouchers:{key:string;requires?:string}[];tags:string[];
};

