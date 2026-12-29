import { useMemo, useRef, useState } from 'react';
import type { ActivityMode, GameState } from '../../domain/types';
import { dayOf } from '../../domain/day';
import { inGender } from '../../content/personalize';
import { computeLevel, getNextStage, isHungry, shuffleArray } from '../../domain/progression';
import { SHOP_CATALOG } from '../../content/shopCatalog';
import { characterOf } from '../../characters';
import { Avatar } from '../../characters/Avatar';
import type { CharacterMood } from '../../characters/types';
import { Art, type ArtName } from '../../ui/Art';
import { Confetti } from '../../ui/Confetti';
import { Bar, Coin } from '../../ui/widgets';
import { Icon } from '../../ui/Icon';
import { playSound, type SoundKind } from '../../audio/soundEngine';
import { Scene } from './Scene';

interface RoomViewProps {
  state: GameState;
  mood: CharacterMood;
  toast: string | null;
  /** Food that is flying to the rabbit right now. */
  feeding: ArtName | null;
  onReact: (mood: CharacterMood, message: string, sound?: SoundKind) => void;
  onOpenFood: () => void;
  onPlay: (mode: ActivityMode) => void;
  onAdventure: () => void;
  onOpenGrowth: () => void;
  onOpenName: () => void;
  onOpenParents: () => void;
  onToggleSound: () => void;
  onClaimDaily: () => void;
}

const MODES: { mode: ActivityMode; label: string; picture: ArtName }[] = [
  { mode: 'reading_mcq', label: 'קְרִיאָה וּשְׁאֵלָה', picture: 'search' },
  { mode: 'word_games', label: 'מִשְׂחֲקֵי מִלִּים', picture: 'puzzle' },
  { mode: 'read_and_do', label: '{קְרָא וַעֲשֵׂה|קִרְאִי וַעֲשִׂי}', picture: 'target' },
  { mode: 'story', label: 'סִפּוּר', picture: 'castle' },
];

const TOY_SOUNDS: Record<string, SoundKind> = {
  toy_ball: 'bounce',
  toy_pokeball: 'bounce',
  toy_bubbles: 'bubble',
  toy_drums: 'drum',
  toy_guitar: 'guitar',
  toy_rocket: 'whoosh',
};

/** The rabbit visibly grows from stage to stage. */
export function rabbitScale(level: number): number {
  return 0.72 + (level - 1) * 0.04;
}

export function RoomView(props: RoomViewProps) {
  const { state, mood, toast } = props;
  const character = characterOf(state);
  const [hearts, setHearts] = useState<{ id: number; x: number }[]>([]);
  const [celebrating, setCelebrating] = useState(false);
  const [playingToy, setPlayingToy] = useState<string | null>(null);
  const hungry = isHungry(state.pet);
  // Shuffled once per visit, so nothing repeats before everything was said.
  // Every other visit opens with something about this very moment. A hungry rabbit asks
  // for a meal first; feeding her reshuffles, so the request does not linger.
  const lines = useMemo(() => {
    const now = shuffleArray(character.momentLines(state, new Date().getHours()));
    const rest = shuffleArray([...now.slice(1), ...character.lines]);
    const everyday = now[0] && Math.random() < 0.5 ? [now[0], ...rest] : [...rest, ...now.slice(0, 1)];
    if (!hungry) return everyday;
    const ask = inGender('בִּטְנִי מְקַרְקֶרֶת! אֲנִי {רוֹצֶה|רוֹצָה} מַשֶּׁהוּ טָעִים מִן הַקְּעָרָה.', state.settings.petGender);
    return [ask, ...everyday];
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reshuffle only when hunger flips
  }, [hungry]);
  const [line, setLine] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const said = lines[line % lines.length]!;
  const isJoke = Array.isArray(said);
  const nextHeart = useRef(0);
  const foodCount = Object.values(state.inventory.pantry).reduce((sum, n) => sum + n, 0);
  const stage = computeLevel(state.pet.xp);
  const next = getNextStage(stage.level);
  const progress = next ? (state.pet.xp - stage.minXp) / (next.minXp - stage.minXp) : 1;
  const daily = state.progress.dailyMission;
  const isToday = daily.date === dayOf();
  const dailyDone = isToday ? Math.min(daily.completed, daily.target) : 0;
  const chestReady = isToday && dailyDone >= daily.target && !daily.claimed;

  function pick(lines: string[]) {
    const others = lines.filter((l) => l !== toast);
    const pool = others.length > 0 ? others : lines;
    return pool[Math.floor(Math.random() * pool.length)]!;
  }

  function pet() {
    const id = nextHeart.current++;
    // Hearts fan out from tap to tap instead of covering each other.
    setHearts((prev) => [...prev.slice(-7), { id, x: 50 + ((id * 37) % 60) - 30 }]);
    props.onReact('petted', pick(character.reactions.pet), 'giggle');
  }

  return (
    <div className="room">
      <div className="room-stage">
        <Scene id={state.equipped.background} />
        {celebrating && <Confetti />}

        <div className="hud">
          <button type="button" className="hud-level" onClick={props.onOpenGrowth} aria-label="מפת הגדילה">
            <span className="level-badge">{stage.level}</span>
            <span className="hud-level-body">
              <span className="hud-stage-title">{character.stageTitles[stage.level - 1]}</span>
              <Bar value={progress} label="התקדמות לשלב הבא" />
            </span>
            <span className="hud-next" aria-hidden="true"><Art name={next ? 'carrot' : 'crown'} /></span>
          </button>
          <div className="hud-side">
            <Coin amount={state.wallet.balance} />
            <button type="button" className="round-btn" onClick={props.onToggleSound} aria-label="צלילים">
              <Icon name={state.settings.soundEnabled ? 'sound' : 'mute'} size={20} />
            </button>
            <button type="button" className="round-btn" onClick={props.onOpenParents} aria-label="אזור הורים">
              <Icon name="gear" size={20} />
            </button>
          </div>
        </div>

        <button
          type="button"
          className={`daily ${chestReady ? 'daily-ready' : ''}`}
          onClick={() => {
            setCelebrating(true);
            props.onClaimDaily();
          }}
          disabled={!chestReady}
          aria-label={`משימה יומית: ${dailyDone} מתוך ${daily.target}`}
        >
          <span className="daily-chest"><Art name={isToday && daily.claimed ? 'done' : 'gift'} /></span>
          <span className="daily-steps">
            {Array.from({ length: daily.target }, (_, i) => (
              <span key={i} className={i < dailyDone ? 'on' : ''}><Art name="carrot" /></span>
            ))}
          </span>
        </button>

        {toast ? (
          <div className="toast" role="status">{toast}</div>
        ) : (
          <button
            key={line}
            type="button"
            className={`bubble ${isJoke && !revealed ? 'bubble-joke' : ''}`}
            style={{ fontSize: `${1.05 * state.settings.fontScale}rem` }}
            onClick={() => {
              if (isJoke && !revealed) {
                playSound('giggle', state.settings.soundEnabled);
                setRevealed(true);
                return;
              }
              setRevealed(false);
              setLine(line + 1);
            }}
          >
            {isJoke ? said[0] : said}
            {isJoke && revealed && <strong>{said[1]}</strong>}
          </button>
        )}

        <div className="room-rabbit" style={{ '--grow': rabbitScale(stage.level) } as React.CSSProperties}>
          <Avatar
            state={state}
            level={stage.level}
            mood={mood}
            onPet={pet}
            onNoseTap={() => props.onReact('sneeze', pick(character.reactions.nose))}
            onEarTap={() => props.onReact('happy', pick(character.reactions.ears))}
          />
          {hearts.map((h) => (
            <span key={h.id} className="float-heart" style={{ left: `${h.x}%` }} onAnimationEnd={() => setHearts((prev) => prev.filter((x) => x.id !== h.id))}>
              <Art name="heart" />
            </span>
          ))}
          {props.feeding && <span className="flying-food"><Art name={props.feeding} /></span>}
        </div>

        {state.equipped.roomToys.length > 0 && (
          <div className="toys">
            {state.equipped.roomToys.map((id) => {
              const toy = SHOP_CATALOG.find((i) => i.id === id);
              return toy ? (
                <button key={id} type="button" className={`toy ${playingToy === id ? `play-${id}` : ''}`}
                  aria-label={toy.name}
                  onClick={() => {
                    setPlayingToy(id);
                    props.onReact('happy', `${toy.name}!`, TOY_SOUNDS[id]);
                  }}
                  onAnimationEnd={() => setPlayingToy(null)}
                >
                  <Art name={toy.art} />
                </button>
              ) : null;
            })}
          </div>
        )}

        <button
          type="button"
          className={`food-btn ${hungry ? 'hungry' : ''}`}
          onClick={props.onOpenFood}
          aria-label={hungry ? `קערת אוכל: ${foodCount}, ${character.words.plain} ${inGender('{רעב|רעבה}', state.settings.petGender)}` : `קערת אוכל: ${foodCount}`}
        >
          <Art name="bowl" />
          {foodCount > 0 && <span>{foodCount}</span>}
        </button>

        <button type="button" className="name-tag" onClick={props.onOpenName} aria-label={`שינוי שם ${character.words.plain}`}>
          {state.pet.name}
          <Icon name="pencil" size={18} />
        </button>
      </div>

      <div className="play-panel">
        <button type="button" className="play-btn" onClick={() => props.onPlay('mixed')}>
          {inGender('{בּוֹא|בּוֹאִי} נִקְרָא!', state.settings.addressing)}
        </button>
        <div className="mode-row">
          {MODES.map((m) => (
            <button key={m.mode} type="button" className="mode-tile" onClick={() => props.onPlay(m.mode)}>
              <span aria-hidden="true"><Art name={m.picture} /></span>
              {inGender(m.label, state.settings.addressing)}
            </button>
          ))}
          <button type="button" className="mode-tile" onClick={props.onAdventure}>
            <span aria-hidden="true"><Art name="map" /></span>
            הַרְפַּתְקָה
          </button>
        </div>
      </div>
    </div>
  );
}
