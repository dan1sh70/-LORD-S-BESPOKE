import React from 'react';
import { format } from 'date-fns';
import { CheckCircle2 } from 'lucide-react';

const OrderTimeline = ({ statusHistory = [] }) => {
  return (
    <div className="flow-root">
      <ul className="-mb-6">
        {statusHistory.map((item, idx) => {
          const isLast = idx === statusHistory.length - 1;
          return (
            <li key={idx}>
              <div className="relative pb-6">
                {!isLast && (
                  <span className="absolute top-4 left-3.5 -ml-px h-full w-0.5 bg-slate-200" aria-hidden="true" />
                )}
                <div className="relative flex space-x-3">
                  <div>
                    <span className="h-7 w-7 rounded-full flex items-center justify-center bg-amber-50 border border-amber-200 text-amber-600">
                      <CheckCircle2 className="h-4 w-4" />
                    </span>
                  </div>
                  <div className="flex min-w-0 flex-1 justify-between space-x-4 pt-0.5">
                    <div>
                      <p className="text-sm text-slate-900 font-semibold">
                        {item.stage ? `${item.stage} · ` : ''}{String(item.status || '').replace(/_/g, ' ')}
                      </p>
                      {item.note && <p className="text-xs text-slate-500 mt-0.5">{item.note}</p>}
                    </div>
                    <div className="whitespace-nowrap text-right text-xs text-slate-400">
                      {item.timestamp && <time>{format(new Date(item.timestamp), 'MMM d, HH:mm')}</time>}
                      <p className="text-[10px] uppercase tracking-wider text-amber-700 font-semibold">{item.role}</p>
                    </div>
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
};

export default OrderTimeline;
