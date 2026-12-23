import { shuffle } from "./fair-rng";
import type { RoomPlayerSeat, SettlementReport } from "../contracts";
import { BUY_IN_AMOUNTS, type Account, type TableBook } from "../contracts/playing";

export function defaultStack(unit: number, buyIn?: number): number {
  if (buyIn && BUY_IN_AMOUNTS.includes(buyIn as (typeof BUY_IN_AMOUNTS)[number]) && unit === 1) {
    return buyIn;
  }
  return 100 * unit;
}

/**
 * Allows a player to borrow/take additional chips:
 * - When `requestedAmount` is one of `50, 100, 200, 250, 500`, adds that exact amount anytime between matches
 *   (or while seated in waiting room) and logs it publicly to `book.log`!
 * - When `requestedAmount` is omitted (legacy 0-balance refill), tops up back to starting stack if `balance <= 0`.
 */
export function refill(book: TableBook, account: Account, requestedAmount?: number) {
  if (book.closedAt !== undefined) throw Error("Ledger closed");
  const baseStack = defaultStack(book.unit, book.buyIn);
  let amount: number;
  if (requestedAmount !== undefined) {
    if (!BUY_IN_AMOUNTS.includes(requestedAmount as (typeof BUY_IN_AMOUNTS)[number])) {
      throw Error("Invalid top-up amount");
    }
    amount = requestedAmount * book.unit;
  } else {
    if (account.balance > 0) throw Error("No refill due");
    amount = baseStack - account.balance;
  }
  account.borrowed += amount;
  account.balance += amount;
  book.log.push({ id: account.id, round: book.rounds + 1, amount, kind: "loan" });
}

export function syncTableAccounts(
  previous: TableBook | undefined,
  slug: string,
  unit: number,
  buyIn: number,
  seats: RoomPlayerSeat[],
  seed: string
): TableBook {
  const startCash = defaultStack(unit, buyIn);
  const book: TableBook =
    previous && previous.closedAt === undefined && previous.slug === slug && previous.unit === unit
      ? structuredClone(previous)
      : {
          slug,
          unit,
          buyIn,
          rounds: 0,
          accounts: [],
          log: [],
          dealerOffset: seats.length ? shuffle(seats.map((_, i) => i), seed, "dealer")[0]! : 0,
        };

  // Before round 1 starts and before any loans exist, updating buyIn updates untouched starting balances
  if (book.rounds === 0 && book.log.length === 0 && book.buyIn !== buyIn) {
    book.buyIn = buyIn;
    for (const acc of book.accounts) {
      acc.initial = startCash;
      acc.balance = startCash;
    }
  }

  for (const seat of seats) {
    let a = book.accounts.find((x) => x.id === seat.playerId);
    if (!a) {
      a = {
        id: seat.playerId,
        name: seat.displayName,
        initial: startCash,
        borrowed: 0,
        balance: startCash,
        net: 0,
        played: 0,
      };
      book.accounts.push(a);
    } else {
      a.name = seat.displayName;
    }
  }
  return book;
}

export function openTable(
  previous: TableBook | undefined,
  slug: string,
  unit: number,
  seats: RoomPlayerSeat[],
  seed: string,
  buyIn = 100
) {
  if (!Number.isSafeInteger(unit) || unit < 1) throw Error("Invalid denomination");
  if (previous && previous.closedAt === undefined && (previous.unit !== unit || previous.slug !== slug)) {
    throw Error("Finish the current book first");
  }
  const book = syncTableAccounts(previous, slug, unit, buyIn, seats, seed);
  const stacks: Record<string, number> = {};
  for (const seat of seats) {
    const a = book.accounts.find((x) => x.id === seat.playerId)!;
    if (a.balance <= 0 && seat.status === "BOT") refill(book, a);
    if (a.balance <= 0) throw Error("Refill required");
    stacks[a.id] = Math.floor(a.balance / unit);
  }
  return { book, stacks, dealerIndex: ((book.dealerOffset ?? 0) + book.rounds) % seats.length };
}

export function reconcile(book: TableBook) {
  if (
    book.accounts.some(
      (a) => a.balance - a.initial - a.borrowed !== a.net || !Number.isSafeInteger(a.balance)
    ) ||
    book.accounts.reduce((sum, a) => sum + a.net, 0) !== 0
  ) {
    throw Error("Unbalanced table");
  }
}

export function recordResult(book: TableBook, report: SettlementReport) {
  if (book.closedAt !== undefined || book.slug !== report.gameSlug) throw Error("Inactive table");
  book.rounds++;
  for (const entry of report.entries) {
    const a = book.accounts.find((x) => x.id === entry.playerId)!;
    const amount = entry.sessionScoreDelta;
    a.balance += amount;
    a.net += amount;
    a.played++;
    book.log.push({ round: book.rounds, id: a.id, kind: "result", amount });
  }
  reconcile(book);
}
