import { useEffect, useState } from 'react';
import type { GameState } from '../../domain/types';
import { inGender } from '../../content/personalize';
import { BOUGHT_TEXT, PANTRY_LIMIT, SHOP_CATALOG, type ShopCategory, type ShopItem } from '../../content/shopCatalog';
import { Avatar } from '../../characters/Avatar';
import { Art } from '../../ui/Art';
import { Confetti } from '../../ui/Confetti';
import { Bar, Coin, ScreenHead, Sheet } from '../../ui/widgets';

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
  const [confirmItem, setConfirmItem] = useState<ShopItem | null>(null);
  const [bought, setBought] = useState<ShopItem | null>(null);
  const { balance } = state.wallet;

  useEffect(() => {
    if (!bought) return;
    const timer = window.setTimeout(() => setBought(null), 3500);
    return () => window.clearTimeout(timer);
  }, [bought]);

  return (
    <div className="page">
      <ScreenHead title="חֲנוּת">
        <Coin amount={balance} />
      </ScreenHead>
      <div className="shop-preview">
        <Avatar state={state} mood={bought ? 'happy' : 'idle'} />
        {bought && <Confetti />}
        <div role="status">
          {bought && (
            <span className="bought"><Art name={bought.art} />{inGender(BOUGHT_TEXT[bought.category], state.settings.addressing)}</span>
          )}
        </div>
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
          const pantryCount = state.inventory.pantry[item.id] ?? 0;
          const pantryFull = item.category === 'food' && pantryCount >= PANTRY_LIMIT;
          const canBuy = !pantryFull && (owned || balance >= item.price);
          const fixed = inUse && item.category === 'background';
          return (
            <button
              key={item.id}
              type="button"
              className={`tile ${inUse ? 'in-use' : ''}`}
              disabled={!canBuy || fixed}
              onClick={() => (owned ? onBuyOrEquip(item) : setConfirmItem(item))}
            >
              <span className="tile-pic" aria-hidden="true"><Art name={item.art} /></span>
              <span className="tile-name">{item.name}</span>
              {owned ? (
                <span className="tile-state">{inUse ? 'בְּשִׁמּוּשׁ' : 'שֶׁלִּי'}</span>
              ) : (
                <>
                  {pantryFull ? <span className="tile-state">מָלֵא</span> : <Coin amount={item.price} />}
                  {pantryCount > 0 && (
                    <span className="food-count" role="img" aria-label={`במזווה: ${pantryCount}`}>
                      {Array.from({ length: Math.min(PANTRY_LIMIT, pantryCount) }, (_, i) => <i key={i} />)}
                      {pantryCount > PANTRY_LIMIT && <b>{pantryCount}</b>}
                    </span>
                  )}
                  {!canBuy && !pantryFull && <Bar value={balance / item.price} label="כמה מטבעות כבר נאספו" />}
                </>
              )}
            </button>
          );
        })}
      </div>

      {confirmItem && (
        <Sheet title="לִקְנוֹת?" onClose={() => setConfirmItem(null)}>
          <div className="buy-confirm">
            <span className="buy-pic" aria-hidden="true"><Art name={confirmItem.art} /></span>
            <strong>{confirmItem.name}</strong>
            <div className="buy-summary">
              <span>מְחִיר: <Coin amount={confirmItem.price} /></span>
              <span>
                {inGender('יִשָּׁאֲרוּ {לְךָ|לָךְ}', state.settings.addressing)}:{' '}
                <Coin amount={balance - confirmItem.price} />
              </span>
            </div>
            <div className="buy-actions">
              <button
                type="button"
                className="big-btn"
                onClick={() => {
                  onBuyOrEquip(confirmItem);
                  // A new object each time, so buying the same food again celebrates again.
                  setBought({ ...confirmItem });
                  setConfirmItem(null);
                }}
              >
                קְנִיָּה
              </button>
              <button type="button" className="soft-btn" onClick={() => setConfirmItem(null)}>
                בִּטּוּל
              </button>
            </div>
          </div>
        </Sheet>
      )}
    </div>
  );
}
