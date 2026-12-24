import { useState } from 'react';
import type { EarStyle, FurPattern, GameState, PetAppearance } from '../../domain/types';
import { RabbitSvg } from '../../pet/RabbitSvg';
import { Icon } from '../../ui/Icon';
import { ScreenHead } from '../../ui/widgets';

interface CustomizeViewProps {
  state: GameState;
  onUpdateAppearance: (appearance: PetAppearance) => void;
  onOpenName: () => void;
}

type ColorKey = 'furColor' | 'secondaryColor' | 'innerEarColor' | 'eyeColor';

const LAYERS: { key: ColorKey; label: string; colors: string[] }[] = [
  { key: 'furColor', label: 'פַּרְוָה', colors: ['#f4f1ea', '#ffffff', '#2b2b30', '#c79b73', '#a6a6b8', '#f5cba7', '#d8b4f8', '#9fd8ff'] },
  { key: 'secondaryColor', label: 'בֶּטֶן', colors: ['#ffffff', '#fff1cf', '#ffd6e0', '#cfeaff', '#e3d4ff', '#8a6a52'] },
  { key: 'innerEarColor', label: 'אָזְנַיִם', colors: ['#f7b2c4', '#ff8fab', '#ffb37a', '#c9a0ff', '#8fd3c8'] },
  { key: 'eyeColor', label: 'עֵינַיִם', colors: ['#3d2c2e', '#2463b4', '#2f8a4e', '#8a4fd0', '#a3541c'] },
];

const EARS: [EarStyle, string][] = [
  ['upright', 'זְקוּפוֹת'],
  ['lop', 'שְׁמוּטוֹת'],
  ['half_lop', 'אַחַת לְמַטָּה'],
];

const PATTERNS: [FurPattern, string][] = [
  ['solid', 'חָלָק'],
  ['belly', 'בֶּטֶן בְּהִירָה'],
  ['spotted', 'נְקֻדּוֹת'],
  ['ear_tips', 'קְצוֹת אָזְנַיִם'],
  ['sparkles', 'נִצְנוּצִים'],
];

export function CustomizeView({ state, onUpdateAppearance, onOpenName }: CustomizeViewProps) {
  const { appearance } = state;
  const [layerIndex, setLayerIndex] = useState(0);
  const layer = LAYERS[layerIndex]!;
  const patch = (part: Partial<PetAppearance>) => onUpdateAppearance({ ...appearance, ...part });

  return (
    <div className="page">
      <ScreenHead title="הָעִצּוּב שֶׁלִּי" />
      <div className="design-stage">
        <RabbitSvg appearance={appearance} equipped={state.equipped} level={state.pet.level} mood="idle" />
        <button type="button" className="name-tag static" onClick={onOpenName} aria-label="שינוי שם הארנב">
          {state.pet.name}
          <Icon name="pencil" size={18} />
        </button>
      </div>

      <div className="panel">
        <div className="segmented">
          {LAYERS.map((l, i) => (
            <button key={l.key} type="button" className={i === layerIndex ? 'active' : ''} onClick={() => setLayerIndex(i)}>
              {l.label}
            </button>
          ))}
        </div>
        <div className="swatches">
          {layer.colors.map((c) => (
            <button
              key={c}
              type="button"
              className={appearance[layer.key] === c ? 'active' : ''}
              style={{ background: c }}
              onClick={() => patch({ [layer.key]: c })}
              aria-label={`צבע ${c}`}
            />
          ))}
          <label className="any-color">
            <input type="color" value={appearance[layer.key]} onChange={(e) => patch({ [layer.key]: e.target.value })} aria-label="צבע אחר" />
          </label>
        </div>
      </div>

      <div className="panel">
        <h2>אָזְנַיִם</h2>
        <div className="chips">
          {EARS.map(([id, label]) => (
            <button key={id} type="button" className={`chip ${appearance.earStyle === id ? 'active' : ''}`} onClick={() => patch({ earStyle: id })}>
              {label}
            </button>
          ))}
        </div>
        <h2>דֻּגְמָה</h2>
        <div className="chips">
          {PATTERNS.map(([id, label]) => (
            <button key={id} type="button" className={`chip ${appearance.furPattern === id ? 'active' : ''}`} onClick={() => patch({ furPattern: id })}>
              {label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
