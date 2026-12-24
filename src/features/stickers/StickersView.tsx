import type { GameState } from '../../domain/types';
import { STICKERS } from '../../content/stickers';
import { Art } from '../../ui/Art';
import { Bar, ScreenHead } from '../../ui/widgets';

export function StickersView({ state }: { state: GameState }) {
  return (
    <div className="page">
      <ScreenHead title="הַמַּדְבֵּקוֹת שֶׁלִּי" />
      <div className="tiles">
        {STICKERS.map((s) => {
          const has = state.inventory.unlockedStickers.includes(s.id);
          return (
            <div key={s.id} className={`tile sticker ${has ? 'has' : ''}`}>
              <span className="tile-pic" aria-hidden="true"><Art name={s.art} /></span>
              <span className="tile-name">{s.title}</span>
              <span className="tile-note">{s.description}</span>
              {!has && <Bar value={s.count(state) / s.goal} label="התקדמות למדבקה" />}
            </div>
          );
        })}
      </div>
    </div>
  );
}
