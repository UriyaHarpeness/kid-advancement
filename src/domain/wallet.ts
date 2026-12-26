import type { WalletState, WalletTransaction } from './types';

/** One refund per purchase, because the wallet ignores a repeated id. */
export const refundId = (txId: string) => `tx_refund_${txId}`;
const isRefund = (tx: WalletTransaction) => tx.id.startsWith(refundId(''));

export function computeBalance(ledger: WalletTransaction[]): number {
  return ledger.reduce((sum, tx) => sum + tx.amount, 0);
}

export function recordTransaction(
  wallet: WalletState,
  tx: WalletTransaction,
): WalletState {
  // Idempotency: ignore duplicate transaction IDs
  if (wallet.ledger.some((existing) => existing.id === tx.id)) {
    return {
      ledger: wallet.ledger,
      balance: computeBalance(wallet.ledger),
    };
  }

  const nextLedger = [...wallet.ledger, tx];
  const nextBalance = computeBalance(nextLedger);

  // Never allow negative balance on spend
  if (nextBalance < 0) {
    return {
      ledger: wallet.ledger,
      balance: computeBalance(wallet.ledger),
    };
  }

  return {
    ledger: nextLedger,
    balance: nextBalance,
  };
}

export function getWalletSummary(wallet: WalletState): {
  totalEarned: number;
  totalSpent: number;
  balance: number;
  isConsistent: boolean;
} {
  let totalEarned = 0;
  let totalSpent = 0;
  for (const tx of wallet.ledger) {
    if (isRefund(tx)) {
      // Coins that came back were neither earned nor spent.
      totalSpent -= tx.amount;
    } else if (tx.amount >= 0) {
      totalEarned += tx.amount;
    } else {
      totalSpent += Math.abs(tx.amount);
    }
  }
  const computed = totalEarned - totalSpent;
  return {
    totalEarned,
    totalSpent,
    balance: computed,
    isConsistent: computed === wallet.balance,
  };
}
