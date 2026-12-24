import { useState } from 'react';
import type { GameState } from '../../domain/types';
import { SHOP_CATALOG, type ShopCategory, type ShopItem } from '../../content/shopCatalog';

interface ShopViewProps {
  state: GameState;
  onBuyOrEquip: (item: ShopItem) => void;
  onBack: () => void;
}

const CATEGORIES: { id: ShopCategory; label: string }[] = [
  { id: 'food', label: 'מָזוֹן' },
  { id: 'hat', label: 'כּוֹבָעִים' },
  { id: 'face', label: 'מִשְׁקָפַיִם' },
  { id: 'body', label: 'בְּגָדִים' },
  { id: 'hand', label: 'יָד' },
  { id: 'background', label: 'רְקָעִים' },
  { id: 'toy', label: 'צַעֲצוּעִים' },
];

export function ShopView({ state, onBuyOrEquip, onBack }: ShopViewProps) {
  const [cat, setCat] = useState<ShopCategory>('food');
  const items = SHOP_CATALOG.filter((i) => i.category === cat);

  function isEquipped(item: ShopItem): boolean {
    if (item.category === 'hat') return state.equipped.hat === item.id;
    if (item.category === 'face') return state.equipped.face === item.id;
    if (item.category === 'body') return state.equipped.body === item.id;
    if (item.category === 'hand') return state.equipped.hand === item.id;
    if (item.category === 'background') return state.equipped.background === item.id;
    if (item.category === 'toy') return state.equipped.roomToys.includes(item.id);
    return false;
  }

  return (
    <section className="card">
      <div className="stage-header">
        <h2>הַחֲנוּת • 💰 {state.wallet.balance} מַטְבְּעוֹת</h2>
        <button type="button" className="btn-secondary" onClick={onBack}>
          חֲזָרָה
        </button>
      </div>

      <div className="chip-row">
        {CATEGORIES.map((c) => (
          <button
            key={c.id}
            type="button"
            className={`btn-chip ${cat === c.id ? 'active' : ''}`}
            onClick={() => setCat(c.id)}
          >
            {c.label}
          </button>
        ))}
      </div>

      <div className="shop-grid">
        {items.map((item) => {
          const owned =
            item.category !== 'food' &&
            state.inventory.ownedItems.includes(item.id);
          const equipped = isEquipped(item);
          const canAfford = state.wallet.balance >= item.price;

          return (
            <div key={item.id} className="shop-item-card">
              <div className="shop-emoji">{item.emoji}</div>
              <strong>{item.name}</strong>
              {item.category === 'food' ? (
                <button
                  type="button"
                  className="btn-primary"
                  disabled={!canAfford}
                  onClick={() => onBuyOrEquip(item)}
                >
                  הַאֲכֵל ({item.price})
                </button>
              ) : owned ? (
                <button
                  type="button"
                  className={equipped ? 'btn-secondary' : 'btn-primary'}
                  onClick={() => onBuyOrEquip(item)}
                >
                  {equipped ? 'מוֹרִיד' : 'לְבַשׁ / שִׂים'}
                </button>
              ) : (
                <button
                  type="button"
                  className="btn-primary"
                  disabled={!canAfford}
                  onClick={() => onBuyOrEquip(item)}
                >
                  קְנֵה ({item.price})
                </button>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
