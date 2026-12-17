import React, { useEffect, useState } from 'react';
import apiClient from '../../shared/apiClient';
import { useAuth } from '../auth/AuthContext';
import { Copy, Check, Share2, Users, Loader2, ChevronDown, ChevronRight } from 'lucide-react';

const TreeNode = ({ node }) => {
  const [open, setOpen] = useState(true);
  const hasChildren = node.downline && node.downline.length > 0;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200">
        <div className="flex items-center gap-3">
          {hasChildren ? (
            <button type="button" onClick={() => setOpen((p) => !p)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
              {open ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
            </button>
          ) : (
            <span className="w-4" />
          )}
          <div className="w-8 h-8 rounded-full bg-amber-100 border border-amber-200 flex items-center justify-center text-amber-700 font-bold text-xs">
            {node.name?.charAt(0)}
          </div>
          <div>
            <p className="text-sm font-bold text-slate-900">
              {node.name}{' '}
              <span className="ml-1.5 text-[10px] px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-700">
                L{node.level} · {node.role}
              </span>
            </p>
            <p className="text-xs text-slate-500">{node.userCode || node.mobile}</p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-xs text-slate-500">Earnings</p>
          <p className="text-sm font-bold text-emerald-600">₹{Number(node.earnings || 0).toLocaleString()}</p>
        </div>
      </div>

      {hasChildren && open && (
        <div className="pl-6 border-l border-slate-200 space-y-2">
          {node.downline.map((child) => (
            <TreeNode key={child._id} node={child} />
          ))}
        </div>
      )}
    </div>
  );
};

const NetworkTreePage = () => {
  const { user } = useAuth();
  const [tree, setTree] = useState([]);
  const [summary, setSummary] = useState({ totalMembers: 0, totalNetworkEarnings: 0 });
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState('');

  useEffect(() => {
    apiClient.get('/referral/me/tree')
      .then((res) => {
        setTree(res.data || []);
        setSummary(res.summary || { totalMembers: 0, totalNetworkEarnings: 0 });
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const referralCode = user?.referralCode || user?.userCode || user?.mobile;
  const referralLink = `${window.location.origin}/login?ref=${encodeURIComponent(referralCode)}`;

  const copyValue = (key, value) => {
    navigator.clipboard?.writeText(value);
    setCopied(key);
    setTimeout(() => setCopied(''), 2000);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24 text-amber-600">
        <Loader2 className="w-7 h-7 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-extrabold text-slate-900">My Team &amp; Network</h2>

      {/* Invite & Earn Card */}
      <div className="card p-6 border-slate-200 space-y-4">
        <div className="flex items-center gap-2 text-amber-700">
          <Share2 className="w-5 h-5" />
          <h3 className="text-base font-bold uppercase tracking-wider">Invite &amp; Earn</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] uppercase text-slate-500 font-semibold">Referral Code</p>
              <p className="text-base font-extrabold text-amber-700">{referralCode}</p>
            </div>
            <button
              type="button"
              onClick={() => copyValue('code', referralCode)}
              className="btn-secondary text-xs flex items-center gap-1.5"
            >
              {copied === 'code' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              {copied === 'code' ? 'Copied' : 'Copy Code'}
            </button>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] uppercase text-slate-500 font-semibold">Referral Link</p>
              <p className="text-xs text-slate-700 truncate">{referralLink}</p>
            </div>
            <button
              type="button"
              onClick={() => copyValue('link', referralLink)}
              className="btn-primary text-xs flex items-center gap-1.5 shrink-0"
            >
              {copied === 'link' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copied === 'link' ? 'Copied' : 'Copy Link'}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <a
            href={`https://wa.me/?text=${encodeURIComponent(`Join Lord's Bespoke Tailors using sponsor code ${referralCode}: ${referralLink}`)}`}
            target="_blank"
            rel="noreferrer"
            className="btn-secondary text-xs text-emerald-700 border-emerald-200 bg-emerald-50 hover:bg-emerald-100"
          >
            Share on WhatsApp
          </a>
          <a
            href={`https://t.me/share/url?url=${encodeURIComponent(referralLink)}&text=${encodeURIComponent(`Join with sponsor code ${referralCode}`)}`}
            target="_blank"
            rel="noreferrer"
            className="btn-secondary text-xs text-sky-700 border-sky-200 bg-sky-50 hover:bg-sky-100"
          >
            Share on Telegram
          </a>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="card p-5 flex items-center gap-4">
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-600"><Users className="w-6 h-6" /></div>
          <div>
            <p className="text-xs uppercase font-bold text-slate-500">Total Downline Members</p>
            <p className="text-2xl font-extrabold text-slate-900">{summary.totalMembers || 0}</p>
          </div>
        </div>
        <div className="card p-5 flex items-center gap-4">
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-600 font-extrabold">₹</div>
          <div>
            <p className="text-xs uppercase font-bold text-slate-500">Total Network Earnings</p>
            <p className="text-2xl font-extrabold text-slate-900">₹{Number(summary.totalNetworkEarnings || 0).toLocaleString()}</p>
          </div>
        </div>
      </div>

      {/* Tree */}
      <div className="card p-5 space-y-3">
        <h3 className="text-sm font-bold uppercase tracking-wider text-amber-700">My Network Tree</h3>
        {tree.length === 0 ? (
          <p className="text-sm text-slate-400 py-8 text-center">No downline members yet. Share your referral link to grow your network.</p>
        ) : (
          <div className="space-y-3">
            {tree.map((node) => (
              <TreeNode key={node._id} node={node} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default NetworkTreePage;
