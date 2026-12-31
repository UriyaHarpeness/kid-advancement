import type { GameState } from '../../domain/types';
import type { Round } from '../../domain/round';
import { growthStep } from '../../domain/progression';
import { knownWords } from '../../domain/wordProgress';
import { STICKERS } from '../../content/stickers';
import { characterOf } from '../../characters';
import { Avatar } from '../../characters/Avatar';
import { Art } from '../../ui/Art';
import { Confetti } from '../../ui/Confetti';
import { Coin } from '../../ui/widgets';
import type { CollectionTab } from '../stickers/StickersView';

interface RoundDoneProps {
  state: GameState;
  round: Round;
  toChild: (text: string) => string;
  onCollection: (tab: CollectionTab) => void;
  onAgain: () => void;
  onHome: () => void;
}

export function RoundDone({ state, round, toChild, onCollection, onAgain, onHome }: RoundDoneProps) {
  const { soFar } = round;
  const { level, stars } = growthStep(state.pet.xp);
  const character = characterOf(state);
  const newWords = knownWords(state.progress.words).filter((id) => !soFar.wordsBefore.includes(id));
  const newStickers = STICKERS.filter((s) => state.inventory.unlockedStickers.includes(s.id) && !soFar.stickersBefore.includes(s.id));
  const newStar = soFar.levelUp && stars > 0;
  return (
    <div className="round-end">
      <div className="done-rays" aria-hidden="true" />
      <Confetti />
      <h1>{newStar ? 'כּוֹכָב גְּדִילָה חָדָשׁ!' : soFar.levelUp ? character.words.grew : toChild('{סִיַּמְתָּ|סִיַּמְתְּ} סֶבֶב!')}</h1>
      {soFar.levelUp && <p className="done-stage">{newStar ? <><Art name="star" /> {stars}</> : character.stageTitles[level - 1]}</p>}
      <div className="done-rabbit">
        <Avatar state={state} level={level} mood="happy" />
      </div>
      <div className="done-carrots" role="img" aria-label={`${round.target} משימות הושלמו`}>
        {Array.from({ length: round.target }, (_, i) => <Art key={i} name="carrot" />)}
      </div>
      <div className="done-loot">
        <span className="done-stars" role="img" aria-label={`${soFar.stars} כוכבים`}>
          {Array.from({ length: soFar.stars }, (_, i) => (
            <Art key={i} name="star" style={{ animationDelay: `${i * 0.12}s` }} />
          ))}
        </span>
        <span className="reward-coins">+<Coin amount={soFar.coins} /></span>
      </div>
      {newStickers.map((s) => (
        <button key={s.id} type="button" className="new-sticker" onClick={() => onCollection('stickers')}>
          <Art name={s.art} />
          <span>מַדְבֵּקָה חֲדָשָׁה!<strong>{toChild(s.title)}</strong></span>
        </button>
      ))}
      {newWords.length > 0 && (
        <button type="button" className="new-sticker" onClick={() => onCollection('words')}>
          <Art name="sunglasses" />
          <span>קוֹרְאִים בְּלִי נִקּוּד!<strong>{newWords.join(', ')}</strong></span>
        </button>
      )}
      <button type="button" className="big-btn" onClick={onAgain}>עוֹד סֶבֶב</button>
      <button type="button" className="soft-btn" onClick={onHome}>הַבַּיְתָה</button>
    </div>
  );
}
