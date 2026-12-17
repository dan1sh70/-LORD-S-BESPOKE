import Wallet, { WALLET_BUCKETS } from '../models/Wallet.js';

export const getOrCreateWallet = async (userId, session = null) => {
  let query = Wallet.findOne({ userId });
  if (session) query = query.session(session);
  let wallet = await query;
  if (!wallet) {
    wallet = new Wallet({ userId });
    await wallet.save(session ? { session } : {});
  }
  return wallet;
};

const runAtomicMutation = async (
  { userId, type, bucket, amount, reason, category = 'General', orderId = null, relatedUserId = null },
  session = null
) => {
  const wallet = await getOrCreateWallet(userId, session);
  const query = { userId };
  if (type === 'DEBIT') {
    query[bucket] = { $gte: amount };
  }

  const incPayload = { [bucket]: type === 'CREDIT' ? amount : -amount };
  if (type === 'CREDIT' && category !== 'Wallet Transfer') {
    incPayload.totalLifetimeIncome = amount;
  }

  const options = session ? { returnDocument: 'after', session } : { returnDocument: 'after' };
  const updatedWallet = await Wallet.findOneAndUpdate(
    query,
    {
      $inc: incPayload,
      $push: {
        transactions: {
          type,
          category,
          bucket,
          amount,
          balanceAfter: Math.max(0, (wallet[bucket] || 0) + (type === 'CREDIT' ? amount : -amount)),
          reason,
          orderId,
          relatedUserId,
          timestamp: new Date()
        }
      }
    },
    options
  );

  if (!updatedWallet) {
    if (type === 'DEBIT') throw new Error(`Insufficient funds in ${bucket}`);
    throw new Error('Wallet not found');
  }

  // Ensure recorded balanceAfter matches exact atomic field value
  const lastTx = updatedWallet.transactions[updatedWallet.transactions.length - 1];
  if (lastTx && lastTx.balanceAfter !== updatedWallet[bucket]) {
    lastTx.balanceAfter = updatedWallet[bucket];
    await updatedWallet.save(session ? { session } : {});
  }

  return updatedWallet;
};

export const processTransaction = async (params) => {
  const numericAmount = Number(params.amount);
  if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
    throw new Error('Amount must be positive');
  }
  if (!WALLET_BUCKETS.includes(params.bucket)) {
    throw new Error(`Invalid wallet bucket: ${params.bucket}`);
  }

  const normalizedParams = { ...params, amount: numericAmount };

  // Use MongoDB transactions when running on a replica set; fall back cleanly on standalone MongoDB
  let session = null;
  try {
    session = await Wallet.startSession();
    session.startTransaction();
    const result = await runAtomicMutation(normalizedParams, session);
    await session.commitTransaction();
    session.endSession();
    return result;
  } catch (error) {
    if (session) {
      try {
        await session.abortTransaction();
      } catch {
        // ignore abort errors when standalone
      }
      session.endSession();
    }

    const msg = error?.message || '';
    if (
      msg.includes('Transaction numbers are only allowed on a replica set') ||
      msg.includes('replica set') ||
      error?.code === 20
    ) {
      return runAtomicMutation(normalizedParams, null);
    }
    throw error;
  }
};
