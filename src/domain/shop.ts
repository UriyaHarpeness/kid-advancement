import { PANTRY_LIMIT, SHOP_CATALOG, type ShopItem } from '../content/shopCatalog';
import type { EquippedItems, GameState, WalletTransaction } from './types';
import { recordTransaction, refundId } from './wallet';

/** Ids must differ even within one millisecond, because a repeated id is ignored by the wallet. */
const uniqueId = (kind: string) => `${kind}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

const isOwned = (state: GameState, item: ShopItem) => item.category !== 'food' && state.inventory.ownedItems.includes(item.id);

/** Whether a tap on this item would spend coins, and is allowed to. */
export function canBuy(state: GameState, item: ShopItem): boolean {
  if (isOwned(state, item) || state.wallet.balance < item.price) return false;
  return item.category !== 'food' || (state.inventory.pantry[item.id] ?? 0) < PANTRY_LIMIT;
}

function pay(state: GameState, item: ShopItem): GameState['wallet'] {
  return recordTransaction(state.wallet, {
    id: uniqueId(`tx_buy_${item.id}`),
    ts: new Date().toISOString(),
    amount: -item.price,
    reason: `קנייה: ${item.id}`,
    itemId: item.id,
  });
}

/** Buys the item, or puts an owned one on and off. */
export function applyShopItem(prev: GameState, item: ShopItem): GameState {
  const owned = isOwned(prev, item);
  if (!owned && !canBuy(prev, item)) return prev;
  const wallet = owned ? prev.wallet : pay(prev, item);

  if (item.category === 'food') {
    const { pantry } = prev.inventory;
    return { ...prev, wallet, inventory: { ...prev.inventory, pantry: { ...pantry, [item.id]: (pantry[item.id] ?? 0) + 1 } } };
  }

  const equipped = { ...prev.equipped };
  if (item.category === 'toy') {
    equipped.roomToys = equipped.roomToys.includes(item.id)
      ? equipped.roomToys.filter((t) => t !== item.id)
      : [...equipped.roomToys, item.id];
  } else if (item.category === 'background') {
    equipped.background = item.id;
  } else {
    equipped[item.category] = equipped[item.category] === item.id ? null : item.id;
  }
  const ownedItems = owned ? prev.inventory.ownedItems : [...prev.inventory.ownedItems, item.id];
  return { ...prev, wallet, equipped, inventory: { ...prev.inventory, ownedItems } };
}

export interface Purchase {
  tx: WalletTransaction;
  item: ShopItem;
  status: 'refundable' | 'eaten' | 'refunded';
}

/** Purchases from before `itemId` was saved name the item at the end of their reason. */
const itemIdOf = (tx: WalletTransaction) => tx.itemId ?? tx.reason.split(': ')[1];

/** Everything that was bought, newest first. Food can be returned only while it is still in the bowl. */
export function listPurchases(state: GameState): Purchase[] {
  const ids = new Set(state.wallet.ledger.map((tx) => tx.id));
  const left = new Map(Object.entries(state.inventory.pantry));
  for (const id of state.inventory.ownedItems) left.set(id, 1);
  return [...state.wallet.ledger].reverse().flatMap((tx): Purchase[] => {
    const item = tx.amount < 0 ? SHOP_CATALOG.find((i) => i.id === itemIdOf(tx)) : undefined;
    if (!item) return [];
    if (ids.has(refundId(tx.id))) return [{ tx, item, status: 'refunded' }];
    const count = left.get(item.id) ?? 0;
    if (count <= 0) return [{ tx, item, status: 'eaten' }];
    left.set(item.id, count - 1);
    return [{ tx, item, status: 'refundable' }];
  });
}

function takeOff(equipped: EquippedItems, item: ShopItem): EquippedItems {
  if (item.category === 'food') return equipped;
  if (item.category === 'toy') return { ...equipped, roomToys: equipped.roomToys.filter((t) => t !== item.id) };
  if (equipped[item.category] !== item.id) return equipped;
  return { ...equipped, [item.category]: item.category === 'background' ? 'sunny_garden' : null };
}

/** Takes the item back and returns exactly what was paid. Stickers that were earned stay. */
export function refundPurchase(prev: GameState, txId: string): GameState {
  const purchase = listPurchases(prev).find((p) => p.tx.id === txId && p.status === 'refundable');
  if (!purchase) return prev;
  const { tx, item } = purchase;
  const { pantry, ownedItems } = prev.inventory;
  return {
    ...prev,
    equipped: takeOff(prev.equipped, item),
    parkedCharacters: Object.fromEntries(
      Object.entries(prev.parkedCharacters).map(([id, c]) => [id, { ...c, equipped: takeOff(c.equipped, item) }]),
    ),
    inventory: {
      ...prev.inventory,
      ownedItems: item.category === 'food' ? ownedItems : ownedItems.filter((id) => id !== item.id),
      pantry: item.category === 'food' ? { ...pantry, [item.id]: pantry[item.id]! - 1 } : pantry,
    },
    wallet: recordTransaction(prev.wallet, {
      id: refundId(tx.id), ts: new Date().toISOString(), amount: -tx.amount, reason: `ביטול קנייה: ${item.id}`,
    }),
  };
}

export const MAX_BONUS = 1000;

/** Coins from a parent. The child finds them as a gift in the room. */
export function giveBonus(prev: GameState, amount: number): { state: GameState; txId: string } {
  const txId = uniqueId('tx_bonus');
  return {
    txId,
    state: {
      ...prev,
      wallet: recordTransaction(prev.wallet, { id: txId, ts: new Date().toISOString(), amount, reason: 'בונוס מההורים' }),
      inventory: { ...prev.inventory, giftCoins: prev.inventory.giftCoins + amount },
    },
  };
}

/** Bonuses the child has not opened yet, newest first. Only these can still be taken back. */
export function waitingBonuses(state: GameState): WalletTransaction[] {
  let left = state.inventory.giftCoins;
  const waiting: WalletTransaction[] = [];
  for (const tx of [...state.wallet.ledger].reverse()) {
    if (!tx.id.startsWith('tx_bonus_')) continue;
    left -= tx.amount;
    if (left < 0) break;
    waiting.push(tx);
  }
  return waiting;
}

/** Takes back a bonus that is still waiting. */
export function undoBonus(prev: GameState, txId: string): GameState {
  const tx = waitingBonuses(prev).find((t) => t.id === txId);
  if (!tx || prev.wallet.balance < tx.amount) return prev;
  return {
    ...prev,
    wallet: { ledger: prev.wallet.ledger.filter((t) => t.id !== txId), balance: prev.wallet.balance - tx.amount },
    inventory: { ...prev.inventory, giftCoins: Math.max(0, prev.inventory.giftCoins - tx.amount) },
  };
}
