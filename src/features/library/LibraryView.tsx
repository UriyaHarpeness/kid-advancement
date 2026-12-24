import { useState } from 'react';
import type { ContentItem, GameState } from '../../domain/types';
import { formatPetText, getStoryGroups } from '../../content';

interface LibraryViewProps {
  state: GameState;
  items: ContentItem[];
  onBack: () => void;
}

export function LibraryView({ state, items, onBack }: LibraryViewProps) {
  const stories = getStoryGroups(items);
  const [openStoryId, setOpenStoryId] = useState<string | null>(null);
  const openStory = stories.find((s) => s.id === openStoryId) ?? null;

  return (
    <section className="card">
      <div className="stage-header">
        <h2>סִפְרִיַּת הַסִּפּוּרִים</h2>
        <button type="button" className="btn-secondary" onClick={onBack}>
          חֲזָרָה
        </button>
      </div>

      {openStory ? (
        <div className="story-reader">
          <h3>{openStory.title}</h3>
          {openStory.parts.map((part) => (
            <p
              key={part.id}
              className="reading-text"
              style={{
                fontSize: `${1.25 * state.settings.fontScale}rem`,
                lineHeight: state.settings.lineHeight,
              }}
            >
              {formatPetText(part.text, state.pet.name)}
            </p>
          ))}
          <button
            type="button"
            className="btn-primary"
            onClick={() => setOpenStoryId(null)}
          >
            סִיַּמְתִּי לִקְרֹא!
          </button>
        </div>
      ) : (
        <div className="story-list">
          {stories.map((story) => {
            const unlocked = state.inventory.unlockedStoryIds.includes(story.id);
            return (
              <div key={story.id} className="story-card">
                <div>
                  <strong>{story.title}</strong>
                  <p className="muted-text">
                    {unlocked
                      ? 'פָּתוּחַ לִקְרִיאָה חָפְשִׁית'
                      : 'הַשְׁלֵם אֶת הַסִּפּוּר כְּדֵי לִפְתֹּחַ אוֹתוֹ'}
                  </p>
                </div>
                <button
                  type="button"
                  className="btn-primary"
                  disabled={!unlocked}
                  onClick={() => setOpenStoryId(story.id)}
                >
                  קְרָא
                </button>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
