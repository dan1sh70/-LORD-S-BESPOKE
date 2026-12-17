import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from './AuthContext';
import apiClient from '../../shared/apiClient';
import { Crown, Loader2, Shield, Sparkles, UserPlus, LogIn } from 'lucide-react';

const GROUP_TABS = [
  { id: 'ADMIN', label: 'ADMIN' },
  { id: 'SHOWROOM', label: 'SHOWROOM' },
  { id: 'MASTER', label: 'MASTER' },
  { id: 'TAILOR', label: 'TAILOR & OPS' }
];

const FALLBACK_ACCOUNTS = [
  { userCode: 'u1', name: 'Super Admin', designation: 'Super Admin', quickLoginGroup: 'ADMIN' },
  { userCode: 'u_sys_h', name: 'System Handle', designation: 'System Handle', quickLoginGroup: 'ADMIN' },
  { userCode: 'u_sys_m', name: 'System Maintenance', designation: 'System Maintenance', quickLoginGroup: 'ADMIN' },
  { userCode: 'u_sr_big', name: 'Big Showroom', designation: 'Big Showroom', quickLoginGroup: 'SHOWROOM' },
  { userCode: 'u_sr_norm', name: 'Normal Showroom', designation: 'Normal Showroom', quickLoginGroup: 'SHOWROOM' },
  { userCode: 'u_sr_mid', name: 'Medium Showroom', designation: 'Medium Showroom', quickLoginGroup: 'SHOWROOM' },
  { userCode: 'u_sr_agent', name: 'Booking Agent', designation: 'Booking Agent', quickLoginGroup: 'SHOWROOM' },
  { userCode: 'u_mgr_a', name: 'Manager A', designation: 'Manager A', quickLoginGroup: 'MASTER' },
  { userCode: 'u_mgr_b', name: 'Manager B', designation: 'Manager B', quickLoginGroup: 'MASTER' },
  { userCode: 'u_mgr_c', name: 'Manager C', designation: 'Manager C', quickLoginGroup: 'MASTER' },
  { userCode: 'u_mgr_d', name: 'Manager D', designation: 'Manager D', quickLoginGroup: 'MASTER' },
  { userCode: 'u_tm_meas', name: 'Measurement Master', designation: 'Measurement Master', quickLoginGroup: 'TAILOR' },
  { userCode: 'u_tm_cut', name: 'Cutting Master', designation: 'Cutting Master', quickLoginGroup: 'TAILOR' },
  { userCode: 'u_tm_coat_cut', name: 'Coat Cutting', designation: 'Coat Cutting Master', quickLoginGroup: 'TAILOR' },
  { userCode: 'u_tm_shirt', name: 'Shirt Maker', designation: 'Shirt Maker', quickLoginGroup: 'TAILOR' },
  { userCode: 'u_tm_pant', name: 'Pant Maker', designation: 'Pant Maker', quickLoginGroup: 'TAILOR' },
  { userCode: 'u_tm_coat', name: 'Coat Maker', designation: 'Coat Maker', quickLoginGroup: 'TAILOR' },
  { userCode: 'u_tm_kaj', name: 'Kaj Batan', designation: 'Kaj Batan Finisher', quickLoginGroup: 'TAILOR' },
  { userCode: 'u_tm_help', name: 'Workshop Helper', designation: 'Helper', quickLoginGroup: 'TAILOR' },
  { userCode: 'u_tm_press', name: 'Press Master', designation: 'Press & Ironing', quickLoginGroup: 'TAILOR' },
  { userCode: 'u_tm_del', name: 'Delivery Boy', designation: 'Logistics Delivery', quickLoginGroup: 'TAILOR' }
];

const Login = () => {
  const [mode, setMode] = useState('login');
  const [activeTab, setActiveTab] = useState('ADMIN');
  const [quickAccounts, setQuickAccounts] = useState(FALLBACK_ACCOUNTS);

  const [mobile, setMobile] = useState('9999999999');
  const [password, setPassword] = useState('password123');

  const [signupForm, setSignupForm] = useState({
    name: '',
    mobile: '',
    password: '',
    sponsorIdentifier: 'u1',
    role: 'TAILOR'
  });

  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const navigate = useNavigate();
  const { login, quickLogin, signup } = useAuth();

  useEffect(() => {
    apiClient.get('/auth/quick-accounts')
      .then((res) => {
        if (Array.isArray(res.data) && res.data.length > 0) {
          setQuickAccounts(res.data);
        }
      })
      .catch(() => {});
  }, []);

  const handleQuickLogin = async (userCode) => {
    setError('');
    setIsLoading(true);
    const result = await quickLogin(userCode);
    setIsLoading(false);
    if (result.success) {
      navigate('/portal/dashboard', { replace: true });
    } else {
      setError(result.message);
    }
  };

  const handleManualLogin = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    const result = await login(mobile, password);
    setIsLoading(false);
    if (result.success) {
      navigate('/portal/dashboard', { replace: true });
    } else {
      setError(result.message);
    }
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    const result = await signup(signupForm);
    setIsLoading(false);
    if (result.success) {
      navigate('/portal/dashboard', { replace: true });
    } else {
      setError(result.message);
    }
  };

  const visibleQuickAccounts = quickAccounts.filter((acc) => acc.quickLoginGroup === activeTab);

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(217,119,6,0.08),_transparent_55%)] pointer-events-none" />

      <div className="card max-w-2xl w-full p-6 sm:p-8 space-y-6 relative z-10 border-slate-200 shadow-lg">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 mb-1 shadow-xs">
            <Crown className="w-7 h-7" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            LORD&apos;S BESPOKE TAILORS
          </h1>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-xs font-semibold tracking-widest uppercase">
            <Sparkles className="w-3.5 h-3.5" />
            Core Engine V6.5 · System Login
          </div>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
            {error}
          </div>
        )}

        {mode === 'login' ? (
          <>
            {/* Quick Login Role Tabs */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5 text-amber-600" />
                  One-Click Demo Logins (21 Personas)
                </span>
                <span className="text-[11px] text-slate-400">Default pass: password123</span>
              </div>

              <div className="grid grid-cols-4 gap-1.5 p-1 bg-slate-100 rounded-lg border border-slate-200">
                {GROUP_TABS.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`py-2 px-2 rounded-md text-xs font-bold tracking-wider transition-all cursor-pointer ${
                      activeTab === tab.id
                        ? 'bg-amber-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {visibleQuickAccounts.map((acc) => (
                  <button
                    key={acc.userCode}
                    type="button"
                    disabled={isLoading}
                    onClick={() => handleQuickLogin(acc.userCode)}
                    className="text-left p-2.5 rounded-lg bg-slate-50 border border-slate-200 hover:border-amber-500 hover:bg-amber-50/50 transition-all cursor-pointer group"
                  >
                    <p className="text-xs font-bold text-amber-700 group-hover:text-amber-800 truncate uppercase">
                      {acc.name}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate mt-0.5">
                      {acc.designation || acc.role} · {acc.userCode}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            <div className="relative flex py-1 items-center">
              <div className="flex-grow border-t border-slate-200" />
              <span className="flex-shrink mx-4 text-[11px] font-bold tracking-widest text-slate-400 uppercase">
                Or Manual Login
              </span>
              <div className="flex-grow border-t border-slate-200" />
            </div>

            {/* Manual Login Form */}
            <form onSubmit={handleManualLogin} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="label-text">Mobile Number / User ID</label>
                  <input
                    type="text"
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    placeholder="e.g. 9999999999 or u1"
                    className="input-field"
                    required
                  />
                </div>
                <div>
                  <label className="label-text">Password</label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="input-field"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full btn-primary flex justify-center items-center gap-2 py-3 uppercase tracking-wider text-sm"
              >
                {isLoading ? <Loader2 className="animate-spin h-5 w-5" /> : <LogIn className="h-4 w-4" />}
                Login Securely
              </button>
            </form>

            <p className="text-center text-sm text-slate-500">
              Don&apos;t have an account?{' '}
              <button
                type="button"
                onClick={() => { setError(''); setMode('signup'); }}
                className="text-amber-700 hover:text-amber-800 font-semibold cursor-pointer"
              >
                Sign Up
              </button>
            </p>
          </>
        ) : (
          /* Sign Up Mode */
          <form onSubmit={handleSignup} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="label-text">Full Name</label>
                <input
                  type="text"
                  value={signupForm.name}
                  onChange={(e) => setSignupForm({ ...signupForm, name: e.target.value })}
                  placeholder="Enter full name"
                  className="input-field"
                  required
                />
              </div>
              <div>
                <label className="label-text">Mobile Number</label>
                <input
                  type="text"
                  value={signupForm.mobile}
                  onChange={(e) => setSignupForm({ ...signupForm, mobile: e.target.value })}
                  placeholder="10-digit mobile"
                  className="input-field"
                  required
                />
              </div>
              <div>
                <label className="label-text">Create Password</label>
                <input
                  type="password"
                  value={signupForm.password}
                  onChange={(e) => setSignupForm({ ...signupForm, password: e.target.value })}
                  placeholder="Min 4 characters"
                  className="input-field"
                  required
                />
              </div>
              <div>
                <label className="label-text">Sponsor ID or Mobile No.</label>
                <input
                  type="text"
                  value={signupForm.sponsorIdentifier}
                  onChange={(e) => setSignupForm({ ...signupForm, sponsorIdentifier: e.target.value })}
                  placeholder="e.g. u1 or 9999999999"
                  className="input-field"
                  required
                />
              </div>
            </div>

            <div>
              <label className="label-text">Select Partner Role</label>
              <div className="grid grid-cols-2 gap-3">
                {['SHOWROOM', 'TAILOR'].map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setSignupForm({ ...signupForm, role: r })}
                    className={`py-2.5 rounded-lg border text-xs font-bold tracking-wider uppercase transition-all cursor-pointer ${
                      signupForm.role === r
                        ? 'bg-amber-600 text-white border-amber-600'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full btn-primary flex justify-center items-center gap-2 py-3 uppercase tracking-wider text-sm"
            >
              {isLoading ? <Loader2 className="animate-spin h-5 w-5" /> : <UserPlus className="h-4 w-4" />}
              Create Account
            </button>

            <p className="text-center text-sm text-slate-500">
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => { setError(''); setMode('login'); }}
                className="text-amber-700 hover:text-amber-800 font-semibold cursor-pointer"
              >
                Login
              </button>
            </p>
          </form>
        )}
      </div>
    </div>
  );
};

export default Login;
