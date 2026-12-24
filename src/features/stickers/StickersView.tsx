import type { GameState } from '../../domain/types';
import { STICKERS } from '../../content/shopCatalog';

interface StickersViewProps {
  state: GameState;
  onBack: () => void;
}

export function StickersView({ state, onBack }: StickersViewProps) {
  return (
    <section className="card">
      <div className="stage-header">
        <h2>אַלְבּוֹם הַמַּדְבֵּקוֹת</h2>
        <button type="button" className="btn-secondary" onClick={onBack}>
          חֲזָרָה
        </button>
      </div>

      <div className="shop-grid">
        {STICKERS.map((sticker) => {
          const unlocked = state.inventory.unlockedStickers.includes(sticker.id);
          return (
            <div
              key={sticker.id}
              className={`shop-item-card ${unlocked ? '' : 'locked-card'}`}
            >
              <div className="shop-emoji">{unlocked ? sticker.emoji : '🔒'}</div>
              <strong>{sticker.title}</strong>
              <p className="muted-text">{sticker.description}</p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
