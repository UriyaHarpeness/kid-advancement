import { expect, it } from 'vitest';
import { SHOP_CATALOG } from '../content/shopCatalog';
import { createDefaultGameState } from './defaults';
import { applyShopItem, giveBonus, listPurchases, refundPurchase, undoBonus, waitingBonuses } from './shop';
import { getWalletSummary } from './wallet';

const withCoins = (amount: number) => {
  const state = createDefaultGameState();
  state.wallet = { balance: amount, ledger: [{ id: 't', ts: '2026-01-01T10:00:00Z', amount, reason: 'test' }] };
  return state;
};
const pick = (category: string) => SHOP_CATALOG.find((i) => i.category === category && i.price > 0)!;

it.each(['hat', 'toy', 'background'])('refunds a %s once, and charges again for buying it again', (category) => {
  const item = pick(category);
  const start = withCoins(1000);
  let state = applyShopItem(start, item);
  state = { ...state, parkedCharacters: { other: { ...state, equipped: state.equipped } as never } };
  const { id } = listPurchases(state)[0]!.tx;
  state = refundPurchase(state, id);
  expect(state.wallet.balance).toBe(1000);
  expect(state.equipped).toEqual(start.equipped);
  expect(state.parkedCharacters.other!.equipped).toEqual(start.equipped);
  expect(getWalletSummary(state.wallet)).toMatchObject({ totalEarned: 1000, totalSpent: 0 });
  expect(refundPurchase(state, id)).toBe(state);
  state = applyShopItem(state, item);
  expect(state.wallet.balance).toBe(1000 - item.price);
  expect(listPurchases(state).map((p) => p.status)).toEqual(['refundable', 'refunded']);
});

it('never gives an item that was not paid for', () => {
  const state = withCoins(0);
  for (const item of SHOP_CATALOG.filter((i) => i.price > 0 && !state.inventory.ownedItems.includes(i.id))) {
    expect(applyShopItem(state, item)).toBe(state);
  }
});

it('refunds only food that is still in the bowl', () => {
  const food = SHOP_CATALOG.find((i) => i.category === 'food' && i.id !== 'food_carrot')!;
  let state = applyShopItem(applyShopItem(withCoins(1000), food), food);
  state = { ...state, inventory: { ...state.inventory, pantry: { ...state.inventory.pantry, [food.id]: 1 } } };
  expect(listPurchases(state).map((p) => p.status)).toEqual(['refundable', 'eaten']);
});

it('refunds a purchase from before item ids were saved', () => {
  const hat = pick('hat');
  const state = withCoins(1000);
  state.inventory.ownedItems.push(hat.id);
  state.wallet.ledger.push({ id: `tx_buy_${hat.id}`, ts: '2026-01-02T10:00:00Z', amount: -7, reason: `קנייה: ${hat.id}` });
  state.wallet.balance = 993;
  expect(refundPurchase(state, `tx_buy_${hat.id}`).wallet.balance).toBe(1000);
});

it('undoes a bonus, but never below zero', () => {
  const { state, txId } = giveBonus(withCoins(5), 20);
  expect(undoBonus(state, txId)).toMatchObject({ wallet: { balance: 5 }, inventory: { giftCoins: 0 } });
  const spent = { ...state, wallet: { ...state.wallet, balance: 10 } };
  expect(undoBonus(spent, txId)).toBe(spent);
});

it('takes back only bonuses the child has not opened', () => {
  const first = giveBonus(withCoins(0), 5);
  const opened = { ...first.state, inventory: { ...first.state.inventory, giftCoins: 0 } };
  const second = giveBonus(opened, 37);
  expect(waitingBonuses(second.state).map((t) => t.id)).toEqual([second.txId]);
  expect(undoBonus(second.state, first.txId)).toBe(second.state);
  expect(undoBonus(second.state, second.txId).wallet.balance).toBe(5);
});
