/**
 * PadelPal - Atomic Transaction Manager (Firestore)
 * Author: Ahmed Mahran
 * Purpose: Enforces ACID guarantees during multi-user wallet deductions and court booking reservations.
 */

import { getFirestore, doc, runTransaction } from 'firebase/firestore';

export interface SplitPaymentUser {
  userId: string;
  amount: number;
}

export interface BookingPayload {
  courtId: string;
  slotKey: string; // e.g., "2026-08-30_18:00"
  totalCost: number;
  players: SplitPaymentUser[];
}

export class TransactionManager {
  private db = getFirestore();

  /**
   * Executes atomic court reservation and wallet balance deduction.
   * Rollback occurs automatically if any user has insufficient balance or slot is taken.
   */
  async processSplitBooking(payload: BookingPayload): Promise<{ success: boolean; error?: string }> {
    const slotDocRef = doc(this.db, 'courts', payload.courtId, 'slots', payload.slotKey);

    try {
      await runTransaction(this.db, async (transaction) => {
        // 1. Read Slot Availability (Lock Check)
        const slotSnapshot = await transaction.get(slotDocRef);
        if (slotSnapshot.exists() && slotSnapshot.data()?.status === 'BOOKED') {
          throw new Error(`Slot ${payload.slotKey} is already reserved.`);
        }

        // 2. Read and Verify All Player Balances
        const playerSnapshots = await Promise.all(
          payload.players.map((p) => transaction.get(doc(this.db, 'users', p.userId, 'wallet', 'balance')))
        );

        for (let i = 0; i < payload.players.length; i++) {
          const player = payload.players[i];
          const snap = playerSnapshots[i];
          const currentBalance = snap.exists() ? snap.data()?.amount || 0 : 0;

          if (currentBalance < player.amount) {
            throw new Error(`Insufficient wallet balance for player ID: ${player.userId}`);
          }
        }

        // 3. Perform Deductions
        payload.players.forEach((player, i) => {
          const userWalletRef = doc(this.db, 'users', player.userId, 'wallet', 'balance');
          const currentBalance = playerSnapshots[i].data()?.amount || 0;
          transaction.update(userWalletRef, {
            amount: currentBalance - player.amount,
            updatedAt: new Date().toISOString(),
          });
        });

        // 4. Reserve Court Slot
        transaction.set(slotDocRef, {
          status: 'BOOKED',
          players: payload.players.map((p) => p.userId),
          totalCost: payload.totalCost,
          bookedAt: new Date().toISOString(),
        });
      });

      return { success: true };
    } catch (err: any) {
      console.error('[TransactionFailed]', err.message);
      return { success: false, error: err.message };
    }
  }
}
