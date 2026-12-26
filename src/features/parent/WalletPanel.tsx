import { useState } from 'react';
import type { GameState } from '../../domain/types';
import { listPurchases, MAX_BONUS, waitingBonuses, type Purchase } from '../../domain/shop';
import { getWalletSummary } from '../../domain/wallet';
import { stripNikud } from '../../content/bareWords';
import { Art } from '../../ui/Art';
import { Coin } from '../../ui/widgets';

const BONUSES = [10, 20, 50];
const PAGE_SIZE = 20;

interface WalletPanelProps {
  state: GameState;
  onBonus: (amount: number) => void;
  onUndoBonus: (txId: string) => void;
  onRefund: (purchase: Purchase) => void;
}

export function WalletPanel({ state, onBonus, onUndoBonus, onRefund }: WalletPanelProps) {
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [sum, setSum] = useState('');
  const amount = Number(sum);
  const canGive = amount >= 1 && amount <= MAX_BONUS;
  const waiting = waitingBonuses(state);
  const summary = getWalletSummary(state.wallet);
  const purchases = listPurchases(state);

  return (
    <>
      <section className="panel">
        <div className="set-split">
          <h2>יתרה</h2>
          <Coin amount={summary.balance} />
        </div>
        <p className="muted-text">
          נצברו {summary.totalEarned}, הוצאו {summary.totalSpent}.{!summary.isConsistent && ' יש אי־התאמה בחישוב.'}
        </p>
      </section>

      <section className="panel">
        <h2>בונוס מטבעות</h2>
        <p className="muted-text">למשל על קריאת ספר בבית. הבונוס מחכה כמתנה במסך הבית.</p>
        <div className="row-actions">
          {BONUSES.map((n) => (
            <button key={n} type="button" className="soft-btn" aria-label={`בונוס של ${n} מטבעות`} onClick={() => onBonus(n)}>
              +<Coin amount={n} />
            </button>
          ))}
        </div>
        <form
          className="bonus-form"
          onSubmit={(e) => {
            e.preventDefault();
            if (!canGive) return;
            onBonus(amount);
            setSum('');
          }}
        >
          <input
            className="set-input"
            inputMode="numeric"
            autoComplete="off"
            maxLength={4}
            placeholder="סכום אחר"
            aria-label="סכום אחר"
            value={sum}
            onChange={(e) => setSum(e.target.value.replace(/\D/g, ''))}
          />
          <button type="submit" className="soft-btn" disabled={!canGive}>הוספה</button>
        </form>
        {sum !== '' && !canGive && <p className="error-text" role="alert">אפשר להוסיף בין 1 ל־{MAX_BONUS} מטבעות.</p>}
        {waiting.map((tx) => (
          <div key={tx.id} className="purchase">
            <Art name="gift" />
            <span>
              {tx.amount === 1 ? 'מטבע אחד' : `${tx.amount} מטבעות`}
              <small className="muted-text">עוד לא נפתח</small>
            </span>
            <button type="button" className="chip" aria-label={`ביטול בונוס של ${tx.amount}`} onClick={() => onUndoBonus(tx.id)}>ביטול</button>
          </div>
        ))}
      </section>

      <section className="panel">
        <h2>קניות</h2>
        <p className="muted-text">
          {purchases.length === 0 ? 'עוד לא נקנה דבר.' : 'ביטול מחזיר את המטבעות ומסיר את הפריט. אוכל אפשר לבטל רק אם עוד לא נאכל.'}
        </p>
        {purchases.slice(0, limit).map((p) => (
          <div key={p.tx.id} className="purchase">
            <Art name={p.item.art} />
            <span>
              {stripNikud(p.item.name)}
              <small className="muted-text">{new Date(p.tx.ts).toLocaleDateString('he-IL')}, {-p.tx.amount} מטבעות</small>
            </span>
            {p.status === 'refundable' ? (
              <button type="button" className="chip" aria-label={`ביטול הקנייה של ${stripNikud(p.item.name)}`} onClick={() => onRefund(p)}>ביטול</button>
            ) : (
              <span className="muted-text">{p.status === 'eaten' ? 'נאכל' : 'בוטל'}</span>
            )}
          </div>
        ))}
        {purchases.length > limit && (
          <button type="button" className="soft-btn" onClick={() => setLimit((n) => n + PAGE_SIZE)}>הצגת עוד קניות</button>
        )}
      </section>
    </>
  );
}
