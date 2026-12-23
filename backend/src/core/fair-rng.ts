import { createHash, createHmac } from "node:crypto";

export const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");
export const secret256 = () => Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString("hex");

export class MatchIsolation {
  static create() {
    const seed = secret256();
    return { matchId: secret256(), seed, publicSeedHash: sha256(seed) };
  }
  static reveal(match: ReturnType<typeof MatchIsolation.create>) {
    if (sha256(match.seed) !== match.publicSeedHash) throw Error("Invalid commitment");
    return match.seed;
  }
}

// Each shuffle uses a unique stream name within its match. Replaying the same
// seed, stream and ordered cards after settlement reproduces the deal.
export function shuffle<T>(cards: readonly T[], seed = secret256(), stream = "deal"): T[] {
  const result = [...cards];
  let counter = 0;
  let block = Buffer.alloc(0);
  let offset = 0;
  function word() {
    if (offset === block.length) {
      block = createHmac("sha256", seed).update(JSON.stringify([stream, counter++])).digest();
      offset = 0;
    }
    const n = block.readUInt32BE(offset);
    offset += 4;
    return n;
  }
  for (let size = result.length; size > 1; size--) {
    const limit = 2 ** 32 - (2 ** 32 % size);
    let n = word();
    while (n >= limit) n = word();
    const j = n % size;
    [result[size - 1], result[j]] = [result[j]!, result[size - 1]!];
  }
  return result;
}

type DeckState<T> = {
  seed: string; id: string; sequence: number;
  pile: T[]; held: T[]; discards: T[];
};

export class FiniteDeck<TCard> {
  private pile: TCard[];
  private held: TCard[] = [];
  private discards: TCard[] = [];
  private sequence = 0;

  constructor(cards: readonly TCard[], private readonly seed = secret256(), private readonly id = "deck") {
    this.pile = [...cards];
    this.shuffle();
  }
  // Keep this snapshot on the server. Structured clone does not preserve class prototypes.
  snapshot(): DeckState<TCard> {
    return { seed: this.seed, id: this.id, sequence: this.sequence,
      pile: [...this.pile], held: [...this.held], discards: [...this.discards] };
  }
  static restore<T>(state: DeckState<T>) {
    const deck = new FiniteDeck<T>([], state.seed, state.id);
    deck.sequence = state.sequence;
    deck.pile = [...state.pile];
    deck.held = [...state.held];
    deck.discards = [...state.discards];
    return deck;
  }
  get remaining() { return this.pile.length; }
  get discarded() { return this.discards.length; }
  shuffle() { this.pile = shuffle(this.pile, this.seed, this.id + "/" + this.sequence++); }
  draw(): TCard {
    if (!this.remaining) throw Error("Empty deck");
    const card = this.pile.pop()!;
    this.held.push(card);
    return card;
  }
  private release(card: TCard) {
    const index = this.held.findIndex(value => Object.is(value, card));
    if (index < 0) throw Error("Card not in hand");
    this.held.splice(index, 1);
    return card;
  }
  returnCard(card: TCard) { this.pile.push(this.release(card)); }
  discard(card: TCard) { this.discards.push(this.release(card)); }
  reshuffleDiscards() {
    this.pile.push(...this.discards);
    this.discards = [];
    this.shuffle();
  }
}