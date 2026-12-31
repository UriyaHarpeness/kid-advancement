import type { DailyMission } from '../../domain/types';
import { DAILY_COINS, dailyDone } from '../../domain/daily';
import { Art } from '../../ui/Art';
import { Confetti } from '../../ui/Confetti';
import { Coin, Sheet } from '../../ui/widgets';

interface DailySheetProps {
  daily: DailyMission;
  /** It was opened right now. */
  won: boolean;
  toChild: (text: string) => string;
  onClose: () => void;
}

const LEFT = ['', 'עוֹד מְשִׂימָה אַחַת', 'עוֹד שְׁתֵּי מְשִׂימוֹת', 'עוֹד שָׁלוֹשׁ מְשִׂימוֹת'];

export function DailySheet({ daily, won, toChild, onClose }: DailySheetProps) {
  const done = dailyDone(daily);
  return (
    <Sheet title={won ? 'מַתָּנָה יוֹמִית!' : 'הַמַּתָּנָה הַיּוֹמִית'} onClose={onClose}>
      <div className="buy-confirm">
        {won && <Confetti />}
        <span className="buy-pic" aria-hidden="true"><Art name={!won && daily.claimed ? 'done' : 'gift'} /></span>
        {won ? (
          <>
            <p className="sheet-note">{toChild('{פָּתַרְתָּ|פָּתַרְתְּ} שָׁלוֹשׁ מְשִׂימוֹת הַיּוֹם!')}</p>
            <span className="reward-coins">+<Coin amount={DAILY_COINS} /></span>
          </>
        ) : daily.claimed ? (
          <p className="sheet-note">{toChild('כְּבָר {פָּתַחְתָּ|פָּתַחְתְּ} אֶת הַמַּתָּנָה שֶׁל הַיּוֹם! מָחָר תְּחַכֶּה מַתָּנָה חֲדָשָׁה.')}</p>
        ) : (
          <>
            <div className="daily-steps daily-steps-big" aria-hidden="true">
              {Array.from({ length: daily.target }, (_, i) => (
                <span key={i} className={i < done ? 'on' : ''}><Art name="carrot" /></span>
              ))}
            </div>
            <p className="sheet-note">{LEFT[daily.target - done]} וְהַמַּתָּנָה תִּפָּתַח!</p>
          </>
        )}
        <button type="button" className="big-btn" onClick={onClose}>{won ? 'יֵשׁ! תּוֹדָה!' : 'הֵבַנְתִּי!'}</button>
      </div>
    </Sheet>
  );
}

/** Coins from the parents, waiting for the child. */
export function GiftSheet({ amount, onTake }: { amount: number; onTake: () => void }) {
  return (
    <Sheet title="מַתָּנָה מֵהַהוֹרִים!">
      <div className="buy-confirm">
        <Confetti />
        <span className="buy-pic" aria-hidden="true"><Art name="gift" /></span>
        <span className="reward-coins">+<Coin amount={amount} /></span>
        <button type="button" className="big-btn" onClick={onTake}>תּוֹדָה!</button>
      </div>
    </Sheet>
  );
}
