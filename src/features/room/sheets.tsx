import { useRef, useState } from 'react';
import type { GameState } from '../../domain/types';
import { computeLevel, GROWTH_STAGES } from '../../domain/progression';
import { RabbitSvg } from '../../pet/RabbitSvg';
import { Art } from '../../ui/Art';
import { NikudBar } from '../../ui/NikudBar';
import { Bar, Sheet } from '../../ui/widgets';
import { SHOP_CATALOG, type ShopItem } from '../../content/shopCatalog';
import { rabbitScale } from './RoomView';

const NAMES = ['קְפִיצִי', 'שֶׁלֶג', 'פִּסְטוּק', 'בָּרָק', 'שׁוֹקוֹ', 'כּוֹכָב', 'פּוּפִי', 'בֶּלָּה'];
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
  return (
    <Sheet title="אֵיךְ קוֹרְאִים לָאַרְנָב?" onClose={onClose}>
      <form
        className="name-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (clean) onSave(clean);
        }}
      >
        <div className="name-rabbit">
          <RabbitSvg appearance={state.appearance} equipped={state.equipped} level={state.pet.level} mood="idle" />
        </div>
        <input
          ref={inputRef}
          className="name-input"
          value={name}
          maxLength={32}
          onChange={(e) => setName(e.target.value)}
          placeholder="שֵׁם הָאַרְנָב"
          aria-label="שם הארנב"
        />
        <NikudBar inputRef={inputRef} value={name} onChange={setName} />
        <div className="chips">
          {NAMES.map((n) => (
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

function localDay(date: Date): string {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

export function GrowthSheet({ state, onClose }: { state: GameState; onClose: () => void }) {
  const current = computeLevel(state.pet.xp);
  const week = Array.from({ length: 7 }, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() - (6 - i));
    const key = localDay(date);
    return {
      label: DAYS[date.getDay()]!,
      count: state.attempts.filter((a) => localDay(new Date(a.ts)) === key).length,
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

      <h3>כָּכָה הָאַרְנָב גָּדֵל</h3>
      <ol className="growth-path">
        {GROWTH_STAGES.map((stage, i) => {
          const reached = stage.level <= current.level;
          const next = GROWTH_STAGES[i + 1];
          return (
            <li key={stage.level} className={`${reached ? 'reached' : ''} ${stage.level === current.level ? 'current' : ''}`}>
              <div className="growth-pic" style={{ transform: `scale(${rabbitScale(stage.level)})` }}>
                <RabbitSvg appearance={state.appearance} equipped={state.equipped} level={stage.level} mood="idle" />
              </div>
              <div className="growth-text">
                <strong>{stage.title}</strong>
                {stage.level === current.level && next && (
                  <Bar value={(state.pet.xp - stage.minXp) / (next.minXp - stage.minXp)} label="התקדמות לשלב הבא" />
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
      <div className="tiles food-tiles">
        {foods.map((item) => (
          <button key={item.id} type="button" className="tile" onClick={() => onFeed(item)}>
            <span className="tile-pic"><Art name={item.art} /></span>
            <span className="tile-name">{item.name}</span>
            <span className="food-count" role="img" aria-label={`נשארו ${state.inventory.pantry[item.id]}`}>
              {Array.from({ length: Math.min(6, state.inventory.pantry[item.id]!) }, (_, i) => <i key={i} />)}
            </span>
          </button>
        ))}
      </div>
      <button type="button" className={foods.length ? 'soft-btn' : 'big-btn'} onClick={onShop}>
        לַחֲנוּת
      </button>
    </Sheet>
  );
}
