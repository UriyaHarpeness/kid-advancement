import { useState } from 'react';
import type { ContentItem, GameState } from '../../domain/types';
import { formatPetText, getStoryGroups } from '../../content';
import { Art } from '../../ui/Art';
import { ScreenHead, Sheet } from '../../ui/widgets';

interface LibraryViewProps {
  state: GameState;
  items: ContentItem[];
  onPlayStory: (storyId?: string) => void;
}

export function LibraryView({ state, items, onPlayStory }: LibraryViewProps) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [page, setPage] = useState(0);
  const stories = getStoryGroups(items);
  const open = stories.find((s) => s.id === openId);
  const read = new Set(state.attempts.map((a) => a.questionId));

  return (
    <div className="page">
      <ScreenHead title="הַסִּפּוּרִים שֶׁלִּי" />
      <div className="tiles books">
        {stories.map((story) => {
          const unlocked = state.inventory.unlockedStoryIds.includes(story.id);
          return (
            <button
              key={story.id}
              type="button"
              className={`tile book ${unlocked ? '' : 'book-closed'}`}
              onClick={() => {
                if (!unlocked) return onPlayStory(story.id);
                setPage(0);
                setOpenId(story.id);
              }}
            >
              <span className="tile-pic" aria-hidden="true"><Art name={story.cover} /></span>
              <span className="tile-name">{story.title}</span>
              <span className="book-dots" role="img" aria-label="פרקים שנקראו">
                {story.parts.map((p) => <i key={p.id} className={read.has(p.id) ? 'on' : ''} />)}
              </span>
            </button>
          );
        })}
      </div>
      <button type="button" className="big-btn" onClick={() => onPlayStory()}>
        הַפֶּרֶק הַבָּא
      </button>

      {open && (
        <Sheet title={open.title} onClose={() => setOpenId(null)}>
          <p className="book-page" style={{ fontSize: `${1.4 * state.settings.fontScale}rem`, lineHeight: state.settings.lineHeight }}>
            {formatPetText(open.parts[page]!.text, state.pet.name)}
          </p>
          <div className="book-nav">
            <button type="button" className="soft-btn" disabled={page === 0} onClick={() => setPage(page - 1)}>
              הַקּוֹדֵם
            </button>
            <span className="book-dots">
              {open.parts.map((p, i) => <i key={p.id} className={i <= page ? 'on' : ''} />)}
            </span>
            <button
              type="button"
              className="soft-btn"
              onClick={() => (page + 1 < open.parts.length ? setPage(page + 1) : setOpenId(null))}
            >
              {page + 1 < open.parts.length ? 'הַבָּא' : 'סוֹף'}
            </button>
          </div>
        </Sheet>
      )}
    </div>
  );
}
