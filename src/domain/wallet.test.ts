import { describe, expect, it } from 'vitest';
import { computeBalance, getWalletSummary, recordTransaction } from './wallet';
import type { WalletState } from './types';

describe('wallet', () => {
  it('computes balance from ledger and prevents duplicate transaction IDs', () => {
    let wallet: WalletState = { balance: 0, ledger: [] };
    wallet = recordTransaction(wallet, {
      id: 'tx_1',
      ts: '2026-12-24T10:00:00Z',
      amount: 15,
      reason: 'שאלה הושלמה',
    });
    // Duplicate ID should be ignored
    wallet = recordTransaction(wallet, {
      id: 'tx_1',
      ts: '2026-12-24T10:00:01Z',
      amount: 15,
      reason: 'שאלה הושלמה',
    });

    expect(wallet.balance).toBe(15);
    expect(wallet.ledger).toHaveLength(1);
    expect(computeBalance(wallet.ledger)).toBe(15);
  });

  it('prevents spending more than current balance and keeps summary consistent', () => {
    let wallet: WalletState = { balance: 0, ledger: [] };
    wallet = recordTransaction(wallet, {
      id: 'tx_earn',
      ts: '2026-12-24T10:00:00Z',
      amount: 20,
      reason: 'פרס',
    });
    wallet = recordTransaction(wallet, {
      id: 'tx_too_much',
      ts: '2026-12-24T10:01:00Z',
      amount: -50,
      reason: 'קנייה יקרה מדי',
    });
    wallet = recordTransaction(wallet, {
      id: 'tx_buy',
      ts: '2026-12-24T10:02:00Z',
      amount: -8,
      reason: 'גזר רגיל',
    });

    const summary = getWalletSummary(wallet);
    expect(summary).toEqual({
      totalEarned: 20,
      totalSpent: 8,
      balance: 12,
      isConsistent: true,
    });
  });
});
