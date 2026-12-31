import { useRef, useState } from 'react';
import type { GameState } from '../../domain/types';
import { dayOf } from '../../domain/day';
import { computeLevel, GROWTH_STAGES, growthStep, isHungry } from '../../domain/progression';
import { inGender } from '../../content/personalize';
import { characterOf } from '../../characters';
import { Avatar } from '../../characters/Avatar';
import { Art } from '../../ui/Art';
import { NikudBar } from '../../ui/NikudBar';
import { Bar, Sheet } from '../../ui/widgets';
import { PANTRY_LIMIT, SHOP_CATALOG, type ShopItem } from '../../content/shopCatalog';
import { rabbitScale } from './RoomView';

const DAYS = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'];

interface NameSheetProps {
  state: GameState;
  onSave: (name: string) => void;
  onClose?: () => void;
}

export function NameSheet({ state, onSave, onClose }: NameSheetProps) {
  const [name, setName] = useState(state.pet.nameChosen ? state.pet.name : '');
  const inputRef = useRef<HTMLInputElement>(null);
  const clean = name.trim();
  const { words, suggestedNames } = characterOf(state);
  return (
    <Sheet title={words.askName} onClose={onClose}>
      <form
        className="name-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (clean) onSave(clean);
        }}
      >
        <div className="name-rabbit">
          <Avatar state={state} mood="idle" />
        </div>
        <input
          ref={inputRef}
          className="name-input"
          value={name}
          maxLength={32}
          onChange={(e) => setName(e.target.value)}
          placeholder={words.namePlaceholder}
          aria-label={`שם ${words.plain}`}
        />
        <NikudBar inputRef={inputRef} value={name} onChange={setName} />
        <div className="chips">
          {suggestedNames.map((n) => (
            <button key={n} type="button" className={`chip ${n === name ? 'active' : ''}`} onClick={() => setName(n)}>
              {n}
            </button>
          ))}
        </div>
        <button type="submit" className="big-btn" disabled={!clean}>
          זֶה הַשֵּׁם!
        </button>
      </form>
    </Sheet>
  );
}

export function GrowthSheet({ state, onClose }: { state: GameState; onClose: () => void }) {
  const current = computeLevel(state.pet.xp);
  const { stars, share } = growthStep(state.pet.xp);
  const { words, stageTitles } = characterOf(state);
  const week = Array.from({ length: 7 }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() - (6 - i));
    const key = dayOf(date);
    return {
      label: DAYS[date.getDay()]!,
      count: state.attempts.filter((a) => dayOf(new Date(a.ts)) === key).length,
    };
  });

  return (
    <Sheet title="הַמַּסָּע שֶׁלִּי" onClose={onClose}>
      <h3>הַגִּנָּה שֶׁל הַשָּׁבוּעַ</h3>
      <div className="garden">
        {week.map((day, i) => (
          <div key={i} className="garden-day" aria-label={`${day.count} קריאות`}>
            <div className="garden-col">
              {Array.from({ length: Math.min(6, day.count) }, (_, k) => <Art key={k} name="carrot" />)}
            </div>
            <span className="garden-soil" />
            <span>{day.label}</span>
          </div>
        ))}
      </div>

      <h3>{words.howItGrows}</h3>
      <ol className="growth-path">
        {GROWTH_STAGES.map((stage, i) => {
          const reached = stage.level <= current.level;
          const next = GROWTH_STAGES[i + 1];
          return (
            <li key={stage.level} className={`${reached ? 'reached' : ''} ${stage.level === current.level ? 'current' : ''}`}>
              <div className="growth-pic" style={{ transform: `scale(${rabbitScale(stage.level)})` }}>
                <Avatar state={state} level={stage.level} mood="idle" />
              </div>
              <div className="growth-text">
                <strong>{stageTitles[i]}</strong>
                {stage.level === current.level && <Bar value={share} label={next ? 'התקדמות לשלב הבא' : 'התקדמות לכוכב הבא'} />}
                {stage.level === current.level && !next && (
                  <span className="growth-stars"><Art name="star" /> {stars} כּוֹכְבֵי גְּדִילָה</span>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </Sheet>
  );
}

interface FoodSheetProps {
  state: GameState;
  onFeed: (item: ShopItem) => void;
  onShop: () => void;
  onClose: () => void;
}

export function FoodSheet({ state, onFeed, onShop, onClose }: FoodSheetProps) {
  const foods = SHOP_CATALOG.filter((i) => (state.inventory.pantry[i.id] ?? 0) > 0);
  return (
    <Sheet title="מַה נֹאכַל?" onClose={onClose}>
      {foods.length === 0 && <p>הַקְּעָרָה רֵיקָה. בַּחֲנוּת יֵשׁ אֹכֶל טָעִים!</p>}
      {isHungry(state.pet) && (
        <p className="item-text">{inGender('בִּטְנִי מְקַרְקֶרֶת! {בּוֹא|בּוֹאִי} נֹאכַל מַשֶּׁהוּ טָעִים.', state.settings.addressing)}</p>
      )}
      <div className="tiles food-tiles">
        {foods.map((item) => {
          const count = state.inventory.pantry[item.id] ?? 0;
          return (
            <button key={item.id} type="button" className="tile" onClick={() => onFeed(item)}>
              <span className="tile-pic"><Art name={item.art} /></span>
              <span className="tile-name">{item.name}</span>
              <span className="food-count" role="img" aria-label={`נשארו ${count}`}>
                {Array.from({ length: Math.min(PANTRY_LIMIT, count) }, (_, i) => <i key={i} />)}
                {count > PANTRY_LIMIT && <b>{count}</b>}
              </span>
            </button>
          );
        })}
      </div>
      <button type="button" className={foods.length ? 'soft-btn' : 'big-btn'} onClick={onShop}>
        לַחֲנוּת
      </button>
    </Sheet>
  );
}
