import { Fragment, useState } from 'react';
import type { GameState, PetAppearance } from '../../domain/types';
import { CHARACTERS, characterOf } from '../../characters';
import type { CharacterDef } from '../../characters/types';
import { Avatar } from '../../characters/Avatar';
import { Icon } from '../../ui/Icon';
import { ColorSliders } from './ColorSliders';
import { ScreenHead } from '../../ui/widgets';

const COMPANION_LABELS: Record<string, string> = { rabbit: 'אַרְנָב', puppy: 'כְּלַבְלַב' };

interface CustomizeViewProps {
  state: GameState;
  onUpdateAppearance: (appearance: PetAppearance) => void;
  onSwitchCharacter: (next: CharacterDef) => void;
  onOpenName: () => void;
}

export function CustomizeView({ state, onUpdateAppearance, onSwitchCharacter, onOpenName }: CustomizeViewProps) {
  const { appearance } = state;
  const { colors, shapes, words } = characterOf(state);
  const [layerIndex, setLayerIndex] = useState(0);
  const layer = colors[layerIndex]!;
  const [mixing, setMixing] = useState(false);
  /** The colour under the finger, saved only once it is lifted. */
  const [preview, setPreview] = useState<Partial<PetAppearance>>({});
  const isCustom = !layer.colors.includes(appearance[layer.key]);
  const patch = (part: Partial<PetAppearance>) => onUpdateAppearance({ ...appearance, ...part });

  return (
    <div className="page">
      <ScreenHead title="הָעִצּוּב שֶׁלִּי" />
      {CHARACTERS.length > 1 && (
        <div className="segmented" role="group" aria-label="בחירת חבר">
          {CHARACTERS.map((c) => (
            <button
              key={c.id}
              type="button"
              className={state.activeCharacter === c.id ? 'active' : ''}
              onClick={() => onSwitchCharacter(c)}
            >
              {COMPANION_LABELS[c.id] ?? c.defaultName}
            </button>
          ))}
        </div>
      )}
      <div className="design-stage">
        <Avatar state={{ ...state, appearance: { ...appearance, ...preview } }} mood="idle" />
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
              onClick={() => {
                setMixing(false);
                patch({ [layer.key]: c });
              }}
              aria-label={`צבע ${c}`}
            />
          ))}
          <button
            type="button"
            className={`any-color ${isCustom ? 'active' : ''}`}
            onClick={() => setMixing((open) => !open)}
            aria-expanded={mixing}
            aria-label="צבע אחר"
          />
        </div>
        {mixing && (
          <ColorSliders
            key={layer.key}
            color={appearance[layer.key]}
            onPreview={(c) => setPreview({ [layer.key]: c })}
            onPick={(c) => {
              setPreview({});
              patch({ [layer.key]: c });
            }}
          />
        )}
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
