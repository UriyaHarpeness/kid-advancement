import { Fragment, useState } from 'react';
import type { GameState, PetAppearance } from '../../domain/types';
import { characterOf } from '../../characters';
import { Avatar } from '../../characters/Avatar';
import { Icon } from '../../ui/Icon';
import { ScreenHead } from '../../ui/widgets';

interface CustomizeViewProps {
  state: GameState;
  onUpdateAppearance: (appearance: PetAppearance) => void;
  onOpenName: () => void;
}

export function CustomizeView({ state, onUpdateAppearance, onOpenName }: CustomizeViewProps) {
  const { appearance } = state;
  const { colors, shapes, words } = characterOf(state);
  const [layerIndex, setLayerIndex] = useState(0);
  const layer = colors[layerIndex]!;
  const patch = (part: Partial<PetAppearance>) => onUpdateAppearance({ ...appearance, ...part });

  return (
    <div className="page">
      <ScreenHead title="הָעִצּוּב שֶׁלִּי" />
      <div className="design-stage">
        <Avatar state={state} mood="idle" />
        <button type="button" className="name-tag static" onClick={onOpenName} aria-label={`שינוי שם ${words.plain}`}>
          {state.pet.name}
          <Icon name="pencil" size={18} />
        </button>
      </div>

      <div className="panel">
        <div className="segmented">
          {colors.map((l, i) => (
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
          <label
            className={`any-color ${!layer.colors.includes(appearance[layer.key]) ? 'active' : ''}`}
            dir="ltr"
          >
            <input
              type="color"
              dir="ltr"
              value={appearance[layer.key]}
              onChange={(e) => patch({ [layer.key]: e.target.value })}
              aria-label="צבע אחר"
            />
          </label>
        </div>
      </div>

      <div className="panel">
        {shapes.map((shape) => (
          <Fragment key={shape.key}>
            <h2>{shape.title}</h2>
            <div className="chips">
              {shape.options.map(([id, label]) => (
                <button key={id} type="button" className={`chip ${appearance[shape.key] === id ? 'active' : ''}`} onClick={() => patch({ [shape.key]: id })}>
                  {label}
                </button>
              ))}
            </div>
          </Fragment>
        ))}
      </div>
    </div>
  );
}
