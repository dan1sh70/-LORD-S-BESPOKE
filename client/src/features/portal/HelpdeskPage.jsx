import React, { useCallback, useEffect, useState } from 'react';
import apiClient from '../../shared/apiClient';
import { useAuth } from '../auth/AuthContext';
import { LifeBuoy, Send, Loader2 } from 'lucide-react';

const HelpdeskPage = () => {
  const { user } = useAuth();
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [replyText, setReplyText] = useState({});

  const loadTickets = useCallback(async () => {
    try {
      const res = await apiClient.get('/tickets');
      setTickets(res.data || []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTickets();
  }, [loadTickets]);

  const createTicket = async (e) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) return;
    await apiClient.post('/tickets', { subject, message });
    setSubject('');
    setMessage('');
    loadTickets();
  };

  const sendReply = async (id) => {
    const text = replyText[id];
    if (!text || !text.trim()) return;
    await apiClient.post(`/tickets/${id}/reply`, { message: text });
    setReplyText({ ...replyText, [id]: '' });
    loadTickets();
  };

  const updateStatus = async (id, status) => {
    await apiClient.patch(`/tickets/${id}/status`, { status });
    loadTickets();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-amber-600">
        <Loader2 className="w-7 h-7 animate-spin" />
      </div>
    );
  }

  const isAdmin = user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN';

  return (
    <div className="space-y-6 max-w-4xl">
      <h2 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2">
        <LifeBuoy className="w-6 h-6 text-amber-600" /> Support &amp; Helpdesk
      </h2>

      <form onSubmit={createTicket} className="card p-5 space-y-3 border-slate-200">
        <h3 className="text-sm font-bold uppercase text-amber-700">Raise Support Ticket</h3>
        <input
          type="text"
          required
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="Subject (e.g. Payout delay / Order discrepancy)"
          className="input-field"
        />
        <textarea
          required
          rows={2}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Describe your issue..."
          className="input-field"
        />
        <button type="submit" className="btn-primary text-xs">Submit Ticket</button>
      </form>

      <div className="space-y-4">
        {tickets.length === 0 ? (
          <div className="card p-8 text-center text-slate-400 text-sm">No tickets raised yet.</div>
        ) : (
          tickets.map((t) => (
            <div key={t._id} className="card p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h4 className="font-bold text-slate-900">{t.subject}</h4>
                  <p className="text-xs text-slate-500">
                    Raised by {t.raisedBy?.name || 'Member'} · {new Date(t.createdAt).toLocaleString()}
                  </p>
                </div>
                {isAdmin ? (
                  <select
                    value={t.status}
                    onChange={(e) => updateStatus(t._id, e.target.value)}
                    className="rounded-lg border border-slate-300 bg-white text-xs px-2.5 py-1 text-amber-700 font-bold uppercase"
                  >
                    {['new', 'pending', 'resolved', 'closed'].map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                ) : (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase bg-amber-50 border border-amber-200 text-amber-700">
                    {t.status}
                  </span>
                )}
              </div>

              <div className="space-y-2 max-h-48 overflow-y-auto">
                {(t.thread || []).map((m, idx) => (
                  <div key={idx} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                    <span className="font-bold text-amber-700">{m.author?.name || 'User'}: </span>
                    <span className="text-slate-700">{m.message}</span>
                  </div>
                ))}
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={replyText[t._id] || ''}
                  onChange={(e) => setReplyText({ ...replyText, [t._id]: e.target.value })}
                  placeholder="Write a reply..."
                  className="input-field"
                />
                <button type="button" onClick={() => sendReply(t._id)} className="btn-secondary text-xs shrink-0 flex items-center gap-1">
                  <Send className="w-3.5 h-3.5" /> Reply
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default HelpdeskPage;
