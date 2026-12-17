import React, { useState } from 'react';
import { format } from 'date-fns';
import { X, History, TrendingUp } from 'lucide-react';
import { WALLET_CARD_DEFS } from '../walletConstants';

const WalletCard = ({ wallet }) => {
  const [historyCard, setHistoryCard] = useState(null);

  if (!wallet) {
    return <div className="p-6 text-center text-slate-500 text-sm">Loading Wallet Metrics...</div>;
  }

  const filteredTransactions = historyCard
    ? (wallet.transactions || [])
        .filter((tx) => {
          if (!historyCard.categories) return true;
          return tx.bucket === historyCard.key || historyCard.categories.includes(tx.category);
        })
        .slice()
        .reverse()
    : [];

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        {WALLET_CARD_DEFS.map((card) => {
          const val = Number(wallet[card.key] || 0);
          const isLifetime = card.key === 'totalLifetimeIncome';
          return (
            <div
              key={card.key}
              className={`card p-4 border-t-2 ${card.accent} flex flex-col justify-between gap-3 hover:border-amber-400 transition-colors`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">{card.title}</span>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200 font-semibold">
                    {card.tag}
                  </span>
                </div>
                <p className="text-2xl font-extrabold text-slate-900 mt-2">₹{val.toLocaleString()}</p>
              </div>
              <button
                type="button"
                onClick={() => setHistoryCard(card)}
                className="flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-amber-700 hover:text-amber-800 uppercase cursor-pointer"
              >
                {isLifetime ? <TrendingUp className="w-3.5 h-3.5" /> : <History className="w-3.5 h-3.5" />}
                {isLifetime ? 'View Detailed Analytics' : 'View History'}
              </button>
            </div>
          );
        })}
      </div>

      {/* Wallet History Modal */}
      {historyCard && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="card max-w-2xl w-full max-h-[85vh] flex flex-col overflow-hidden border-slate-200 shadow-2xl">
            <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">{historyCard.title} History</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Current Balance: ₹{Number(wallet[historyCard.key] || 0).toLocaleString()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setHistoryCard(null)}
                className="text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto space-y-2 bg-white">
              {filteredTransactions.length === 0 ? (
                <p className="text-center text-slate-400 py-8 text-sm">No transactions recorded for this wallet yet.</p>
              ) : (
                filteredTransactions.map((tx, i) => (
                  <div key={i} className="flex items-center justify-between p-3 rounded-lg bg-slate-50 border border-slate-200 text-sm">
                    <div>
                      <p className="font-medium text-slate-900">{tx.reason}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {tx.category} · {tx.timestamp ? format(new Date(tx.timestamp), 'MMM d, yyyy HH:mm') : ''}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className={`font-bold ${tx.type === 'CREDIT' ? 'text-emerald-600' : 'text-red-600'}`}>
                        {tx.type === 'CREDIT' ? '+' : '-'}₹{Number(tx.amount || 0).toLocaleString()}
                      </p>
                      <p className="text-[11px] text-slate-500">Bal: ₹{Number(tx.balanceAfter || 0).toLocaleString()}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default WalletCard;
