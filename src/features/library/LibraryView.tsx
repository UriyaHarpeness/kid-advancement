import { useMemo, useState } from 'react';
import type { ContentItem, GameState } from '../../domain/types';
import { formatPetText, getStoryGroups } from '../../content';
import type { Adventure } from '../../content/adventures';
import { pagesToEnding } from '../../domain/adventureTrail';
import { inGender } from '../../content/personalize';
import { Art, type ArtName } from '../../ui/Art';
import { ScreenHead, Sheet } from '../../ui/widgets';
import { HelpText, WordSheet } from '../reading/WordHelp';

interface LibraryViewProps {
  state: GameState;
  items: ContentItem[];
  adventures: Adventure[];
  onPlayStory: (storyId?: string) => void;
}

interface BookEntry {
  id: string;
  title: string;
  subtitle?: string;
  cover: ArtName;
  pages: string[];
}

export function LibraryView({ state, items, adventures, onPlayStory }: LibraryViewProps) {
  const [tab, setTab] = useState<'stories' | 'book'>('stories');
  const [open, setOpen] = useState<BookEntry | null>(null);
  const [page, setPage] = useState(0);
  const [openWord, setOpenWord] = useState<string | null>(null);
  const { hiddenQuestionIds } = state.settings;
  const stories = useMemo(() => getStoryGroups(items.filter((i) => !hiddenQuestionIds.includes(i.id))), [items, hiddenQuestionIds]);

  const { unlockedStoryIds } = state.inventory;
  const { done } = state.progress;
  // When a parent hides the only unread chapter, the rest of the story is already finished.
  const finished = useMemo(
    () => new Set(stories.filter((s) => unlockedStoryIds.includes(s.id) || s.parts.every((p) => done[p.id])).map((s) => s.id)),
    [stories, unlockedStoryIds, done],
  );

  const personalBook = useMemo<BookEntry[]>(() => {
    const doneStories: BookEntry[] = stories
      .filter((s) => finished.has(s.id))
      .map((s) => ({
        id: s.id,
        title: s.title,
        cover: s.cover,
        pages: s.parts.map((p) => p.text),
      }));

    const doneEndings: BookEntry[] = state.inventory.foundEndings.flatMap((key) => {
      const [advId, endingId] = key.split('/');
      const adv = adventures.find((a) => a.id === advId);
      const endPage = adv && endingId ? adv.pages[endingId] : undefined;
      if (!adv || !endingId || !endPage?.ending) return [];
      const pages = pagesToEnding(state, adv, endingId);
      if (pages.length === 0) return [];
      return [{ id: key, title: endPage.ending.title, subtitle: adv.title, cover: endPage.ending.art, pages }];
    });

    return [...doneStories, ...doneEndings];
  }, [stories, finished, adventures, state]);

  function openBook(entry: BookEntry) {
    setPage(0);
    setOpen(entry);
  }

  return (
    <div className="page">
      <ScreenHead title="הַסִּפּוּרִים שֶׁלִּי" />
      <div className="segmented">
        <button type="button" className={tab === 'stories' ? 'active' : ''} onClick={() => setTab('stories')}>סִפּוּרִים</button>
        <button type="button" className={tab === 'book' ? 'active' : ''} onClick={() => setTab('book')}>הַסֵּפֶר שֶׁלִּי</button>
      </div>

      {tab === 'stories' ? (
        <>
          <div className="tiles books">
            {stories.map((story) => {
              const unlocked = finished.has(story.id);
              return (
                <button
                  key={story.id}
                  type="button"
                  className={`tile book ${unlocked ? '' : 'book-closed'}`}
                  onClick={() => {
                    if (!unlocked) return onPlayStory(story.id);
                    openBook({ id: story.id, title: story.title, cover: story.cover, pages: story.parts.map((p) => p.text) });
                  }}
                >
                  <span className="tile-pic" aria-hidden="true"><Art name={story.cover} /></span>
                  <span className="tile-name">{story.title}</span>
                  <span className="book-dots" role="img" aria-label="פרקים שנקראו">
                    {story.parts.map((p) => <i key={p.id} className={state.progress.done[p.id] ? 'on' : ''} />)}
                  </span>
                </button>
              );
            })}
          </div>
          <button type="button" className="big-btn" onClick={() => onPlayStory()}>
            הַפֶּרֶק הַבָּא
          </button>
        </>
      ) : personalBook.length === 0 ? (
        <div className="panel">
          <p className="item-text">
            {inGender('כָּל סִפּוּר וְהַרְפַּתְקָה {שֶׁתְּסַיֵּם|שֶׁתְּסַיְּמִי} יִכָּנְסוּ לְכָאן לִקְרִיאָה בְּלִי שְׁאֵלוֹת.', state.settings.addressing)}
          </p>
        </div>
      ) : (
        <div className="tiles books">
          {personalBook.map((entry) => (
            <button key={entry.id} type="button" className="tile book" onClick={() => openBook(entry)}>
              <span className="tile-pic" aria-hidden="true"><Art name={entry.cover} /></span>
              <span className="tile-name">{entry.title}</span>
              {entry.subtitle && <span className="tile-note">{entry.subtitle}</span>}
            </button>
          ))}
        </div>
      )}

      {open && (
        <Sheet title={open.title} onClose={() => setOpen(null)}>
          <p className="book-page" style={{ fontSize: `${1.4 * state.settings.fontScale}rem`, lineHeight: state.settings.lineHeight }}>
            <HelpText text={formatPetText(open.pages[page]!, state.pet.name)} settings={state.settings} onOpen={setOpenWord} />
          </p>
          <div className="book-nav">
            <button type="button" className="soft-btn" disabled={page === 0} onClick={() => setPage(page - 1)}>
              הַקּוֹדֵם
            </button>
            <span className="book-dots">
              {open.pages.map((_, i) => <i key={i} className={i <= page ? 'on' : ''} />)}
            </span>
            <button
              type="button"
              className="soft-btn"
              onClick={() => (page + 1 < open.pages.length ? setPage(page + 1) : setOpen(null))}
            >
              {page + 1 < open.pages.length ? 'הַבָּא' : 'סוֹף'}
            </button>
          </div>
        </Sheet>
      )}

      {openWord && <WordSheet word={openWord} settings={state.settings} onClose={() => setOpenWord(null)} />}
    </div>
  );
}
