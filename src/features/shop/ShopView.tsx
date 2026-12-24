import { useState } from 'react';
import type { GameState } from '../../domain/types';
import { SHOP_CATALOG, type ShopCategory, type ShopItem } from '../../content/shopCatalog';
import { RabbitSvg } from '../../pet/RabbitSvg';
import { Art } from '../../ui/Art';
import { Bar, Coin, ScreenHead } from '../../ui/widgets';

interface ShopViewProps {
  state: GameState;
  onBuyOrEquip: (item: ShopItem) => void;
}

const CATEGORIES: { id: ShopCategory; label: string }[] = [
  { id: 'food', label: 'אֹכֶל' },
  { id: 'hat', label: 'כּוֹבָעִים' },
  { id: 'face', label: 'מִשְׁקָפַיִם' },
  { id: 'body', label: 'בְּגָדִים' },
  { id: 'hand', label: 'לַיָּד' },
  { id: 'toy', label: 'צַעֲצוּעִים' },
  { id: 'background', label: 'מְקוֹמוֹת' },
];

function isInUse(state: GameState, item: ShopItem): boolean {
  if (item.category === 'food') return false;
  if (item.category === 'toy') return state.equipped.roomToys.includes(item.id);
  return state.equipped[item.category] === item.id;
}

export function ShopView({ state, onBuyOrEquip }: ShopViewProps) {
  const [category, setCategory] = useState<ShopCategory>('food');
  const { balance } = state.wallet;

  return (
    <div className="page">
      <ScreenHead title="חֲנוּת">
        <Coin amount={balance} />
      </ScreenHead>
      <div className="shop-preview">
        <RabbitSvg appearance={state.appearance} equipped={state.equipped} level={state.pet.level} mood="idle" />
      </div>
      <div className="chips chips-scroll">
        {CATEGORIES.map((c) => (
          <button key={c.id} type="button" className={`chip ${category === c.id ? 'active' : ''}`} onClick={() => setCategory(c.id)}>
            {c.label}
          </button>
        ))}
      </div>
      <div className="tiles">
        {SHOP_CATALOG.filter((i) => i.category === category).map((item) => {
          const owned = item.category !== 'food' && state.inventory.ownedItems.includes(item.id);
          const inUse = isInUse(state, item);
          const canBuy = owned || balance >= item.price;
          const fixed = inUse && item.category === 'background';
          return (
            <button
              key={item.id}
              type="button"
              className={`tile ${inUse ? 'in-use' : ''}`}
              disabled={!canBuy || fixed}
              onClick={() => onBuyOrEquip(item)}
            >
              <span className="tile-pic" aria-hidden="true"><Art name={item.art} /></span>
              <span className="tile-name">{item.name}</span>
              {owned ? (
                <span className="tile-state">{inUse ? 'בְּשִׁמּוּשׁ' : 'שֶׁלִּי'}</span>
              ) : (
                <>
                  <Coin amount={item.price} />
                  {(state.inventory.pantry[item.id] ?? 0) > 0 && (
                    <span className="food-count" role="img" aria-label={`במזווה: ${state.inventory.pantry[item.id]}`}>
                      {Array.from({ length: Math.min(6, state.inventory.pantry[item.id]!) }, (_, i) => <i key={i} />)}
                    </span>
                  )}
                  {!canBuy && <Bar value={balance / item.price} label="כמה מטבעות כבר נאספו" />}
                </>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
