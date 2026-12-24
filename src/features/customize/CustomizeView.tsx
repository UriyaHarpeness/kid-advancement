import type { EarStyle, FurPattern, GameState, PetAppearance } from '../../domain/types';
import { RabbitSvg } from '../../pet/RabbitSvg';

interface CustomizeViewProps {
  state: GameState;
  onUpdateAppearance: (appearance: PetAppearance) => void;
  onUpdateName: (name: string) => void;
  onBack: () => void;
}

const PRESET_NAMES = ['קְפִיצִי', 'בֶּלָּה', 'שֶׁלֶג', 'גֶּזֶר', 'כּוֹכָב', 'חוּמִי'];
const PRESET_COLORS = ['#f4f1ea', '#ffffff', '#222222', '#c79b73', '#a6a6b8', '#f5cba7', '#d8b4f8'];

export function CustomizeView({
  state,
  onUpdateAppearance,
  onUpdateName,
  onBack,
}: CustomizeViewProps) {
  const { appearance } = state;

  function patch(partial: Partial<PetAppearance>) {
    onUpdateAppearance({ ...appearance, ...partial });
  }

  return (
    <section className="card">
      <div className="stage-header">
        <h2>עִצּוּב הָאַרְנָב (בְּחִנָּם!)</h2>
        <button type="button" className="btn-secondary" onClick={onBack}>
          חֲזָרָה
        </button>
      </div>

      <div className="customize-grid">
        <div className="rabbit-wrap-medium">
          <RabbitSvg
            appearance={appearance}
            equipped={state.equipped}
            level={state.pet.level}
            mood="idle"
          />
        </div>

        <div className="customize-controls">
          <div className="control-group">
            <label htmlFor="pet-name">שֵׁם הָאַרְנָב:</label>
            <input
              id="pet-name"
              type="text"
              value={state.pet.name}
              onChange={(e) => onUpdateName(e.target.value)}
              className="text-input"
            />
            <div className="chip-row">
              {PRESET_NAMES.map((n) => (
                <button
                  key={n}
                  type="button"
                  className="btn-chip"
                  onClick={() => onUpdateName(n)}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>

          <div className="control-group">
            <label>צֶבַע פַּרְוָה רָאשִׁי:</label>
            <div className="color-row">
              <input
                type="color"
                value={appearance.furColor}
                onChange={(e) => patch({ furColor: e.target.value })}
              />
              {PRESET_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  className="color-swatch"
                  style={{ backgroundColor: c }}
                  onClick={() => patch({ furColor: c })}
                  aria-label={c}
                />
              ))}
            </div>
          </div>

          <div className="control-group color-pickers-inline">
            <label>
              צֶבַע בֶּטֶן/דֻּגְמָה:
              <input
                type="color"
                value={appearance.secondaryColor}
                onChange={(e) => patch({ secondaryColor: e.target.value })}
              />
            </label>
            <label>
              פְּנִים אֹזְנַיִם וְאַף:
              <input
                type="color"
                value={appearance.innerEarColor}
                onChange={(e) => patch({ innerEarColor: e.target.value })}
              />
            </label>
            <label>
              צֶבַע עֵינַיִם:
              <input
                type="color"
                value={appearance.eyeColor}
                onChange={(e) => patch({ eyeColor: e.target.value })}
              />
            </label>
          </div>

          <div className="control-group">
            <label>צֻרַת אֹזְנַיִם:</label>
            <div className="chip-row">
              {(
                [
                  ['upright', 'זְקוּפוֹת'],
                  ['lop', 'שְׁמוּטוֹת'],
                  ['half_lop', 'חֲצִי שְׁמוּטָה'],
                ] as [EarStyle, string][]
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  className={`btn-chip ${appearance.earStyle === id ? 'active' : ''}`}
                  onClick={() => patch({ earStyle: id })}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="control-group">
            <label>דֻּגְמַת פַּרְוָה:</label>
            <div className="chip-row">
              {(
                [
                  ['solid', 'חֲלָקָה'],
                  ['belly', 'בֶּטֶן בְּהִירָה'],
                  ['spotted', 'מְנֻקֶּדֶת'],
                  ['ear_tips', 'קְצוֹת אֹזְנַיִם'],
                  ['sparkles', 'נִצְנוּץ'],
                ] as [FurPattern, string][]
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  className={`btn-chip ${appearance.furPattern === id ? 'active' : ''}`}
                  onClick={() => patch({ furPattern: id })}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
