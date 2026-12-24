import type { ParentSettings } from '../../domain/types';
import { findBareWord } from '../../content/bareWords';
import { SYLLABLES } from '../../content/syllables';
import { speakWord, useHebrewVoice } from '../../audio/speech';
import { Icon } from '../../ui/Icon';
import { Sheet } from '../../ui/widgets';

interface HelpTextProps {
  text: string;
  settings: ParentSettings;
  onOpen: (word: string) => void;
  /** Ids of words that are shown without nikud. */
  bare?: string[];
  /** A tap on such a word brings its nikud back. */
  onReveal?: (id: string) => void;
}

/** Text whose words can be tapped for syllables or for listening. */
export function HelpText({ text, settings, onOpen, bare = [], onReveal }: HelpTextProps) {
  const canSpeak = useHebrewVoice() !== null && settings.wordAudioEnabled;
  return text.split(/([\u0591-\u05EA]+)/).map((word, i) => {
    const found = bare.length > 0 ? findBareWord(word) : null;
    if (found && bare.includes(found.id)) {
      const reveal = () => onReveal?.(found.id);
      return (
        <span key={i} role="button" tabIndex={0} className="bare-word" onClick={reveal} onKeyDown={(e) => e.key === 'Enter' && reveal()}>
          {found.bare}
        </span>
      );
    }
    const hasSyllables = settings.decodingHelperEnabled && SYLLABLES.has(word);
    if (!/[\u05D0-\u05EA]/.test(word) || (!hasSyllables && !canSpeak)) return word;
    // A span, so that the comma after a word never drops to the next line.
    return (
      <span
        key={i}
        role="button"
        tabIndex={hasSyllables ? 0 : -1}
        className={hasSyllables ? 'help-word' : 'tap-word'}
        onClick={() => onOpen(word)}
        onKeyDown={(e) => e.key === 'Enter' && onOpen(word)}
      >
        {word}
      </span>
    );
  });
}

export function WordSheet({ word, settings, onClose }: { word: string; settings: ParentSettings; onClose: () => void }) {
  const voice = useHebrewVoice();
  return (
    <Sheet title="נִקְרָא לְאַט" onClose={onClose}>
      <div className="syllables">
        {(SYLLABLES.get(word) ?? [word]).map((part, i) => <span key={i}>{part}</span>)}
      </div>
      {settings.wordAudioEnabled && voice && (
        <button type="button" className="big-btn speak-btn" onClick={() => speakWord(word, voice)}>
          <Icon name="sound" /> לִשְׁמֹעַ
        </button>
      )}
    </Sheet>
  );
}
