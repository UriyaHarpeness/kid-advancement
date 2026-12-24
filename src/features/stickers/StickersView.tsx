import { useState } from 'react';
import type { GameState } from '../../domain/types';
import { BARE_WORDS } from '../../content/bareWords';
import { STICKERS } from '../../content/stickers';
import { isKnown, knownWords, KNOWN_READS } from '../../domain/wordProgress';
import { Art } from '../../ui/Art';
import { Bar, ScreenHead } from '../../ui/widgets';

/** Words the child reads without nikud. A tap shows the nikud for a moment of checking. */
function WordCollection({ state }: { state: GameState }) {
  const { words } = state.progress;
  const [open, setOpen] = useState<string | null>(null);
  const known = knownWords(words).filter((id) => BARE_WORDS.has(id));
  const started = Object.keys(words).filter((id) => BARE_WORDS.has(id) && !isKnown(words[id]) && words[id]!.bareReads > 0);
  return (
    <>
      <div className="panel words-head">
        <Art name="sunglasses" />
        <span>
          {known.length === 0 ? 'כָּאן יִהְיוּ הַמִּלִּים שֶׁקָּרָאנוּ בְּלִי נִקּוּד.' : <><strong>{known.length}</strong> מִלִּים בְּלִי נִקּוּד</>}
          <Bar value={known.length / BARE_WORDS.size} label="מילים שנאספו" />
        </span>
      </div>
      <div className="word-cards">
        {known.map((id) => (
          <button key={id} type="button" className="word-card" onClick={() => setOpen(open === id ? null : id)}>
            {open === id ? BARE_WORDS.get(id) : id}
          </button>
        ))}
        {started.map((id) => (
          <span key={id} className="word-card started">
            {BARE_WORDS.get(id)}
            <Bar value={words[id]!.bareReads / KNOWN_READS} label="בדרך לאוסף" />
          </span>
        ))}
      </div>
    </>
  );
}

export function StickersView({ state }: { state: GameState }) {
  const [tab, setTab] = useState<'stickers' | 'words'>('stickers');
  return (
    <div className="page">
      <ScreenHead title="הָאֹסֶף שֶׁלִּי" />
      <div className="segmented">
        <button type="button" className={tab === 'stickers' ? 'active' : ''} onClick={() => setTab('stickers')}>מַדְבֵּקוֹת</button>
        <button type="button" className={tab === 'words' ? 'active' : ''} onClick={() => setTab('words')}>מִלִּים</button>
      </div>
      {tab === 'words' ? <WordCollection state={state} /> : (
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
      )}
    </div>
  );
}
