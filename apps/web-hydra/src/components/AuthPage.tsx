import React, { useState } from 'react';
import { Building2, KeyRound, Lock, Mail, ShieldCheck, UserPlus } from 'lucide-react';
import { useBrokerFlowStore, UserRole } from '../store/useBrokerFlowStore';

const ROLES: UserRole[] = [
  'Transaction Coordinator',
  'Compliance Broker',
  'Finance User',
  'Office Manager',
  'Managing Broker',
  'Agent',
  'Administrator',
];

const DEMO_ACCOUNTS: { label: string; email: string; role: UserRole }[] = [
  { label: 'TC (Elena)', email: 'tc@brokerflow.dev', role: 'Transaction Coordinator' },
  { label: 'Compliance (Marcus)', email: 'compliance@brokerflow.dev', role: 'Compliance Broker' },
  { label: 'Finance (Priya)', email: 'finance@brokerflow.dev', role: 'Finance User' },
  { label: 'Office Mgr (Daniel)', email: 'office@brokerflow.dev', role: 'Office Manager' },
  { label: 'Managing Broker', email: 'managing@brokerflow.dev', role: 'Managing Broker' },
  { label: 'Agent (Sophia)', email: 'agent@brokerflow.dev', role: 'Agent' },
  { label: 'Admin (Alex)', email: 'admin@brokerflow.dev', role: 'Administrator' },
];

export function AuthPage() {
  const { login, register, authLoading, authError, clearAuthError } = useBrokerFlowStore();
  const [mode, setMode] = useState<'login' | 'register'>('login');

  // Login form state
  const [email, setEmail] = useState('tc@brokerflow.dev');
  const [password, setPassword] = useState('BrokerFlow2026!');

  // Register form state
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [username, setUsername] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regRole, setRegRole] = useState<UserRole>('Agent');
  const [officeId, setOfficeId] = useState('33333333-3333-3333-3333-333333333301');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    await login(email, password);
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    await register({
      firstName,
      lastName,
      username: username || regEmail.split('@')[0],
      email: regEmail,
      password: regPassword,
      roleName: regRole,
      officeId,
    });
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
      <div className="max-w-5xl w-full grid grid-cols-1 lg:grid-cols-2 bg-white rounded-2xl overflow-hidden shadow-2xl border border-slate-800">
        {/* Left Branding Panel */}
        <div className="bg-gradient-to-br from-slate-900 via-teal-950 to-slate-900 text-white p-8 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2.5">
              <Building2 className="w-7 h-7 text-teal-400" />
              <span className="text-xl font-bold tracking-tight">BrokerFlow Nexus</span>
            </div>
            <p className="mt-4 text-sm text-slate-300 leading-relaxed">
              Enterprise Real Estate Brokerage Operations Platform with role-aligned workspaces,
              Apache Thrift contracts, and zero-Java polyglot microservices.
            </p>
          </div>

          <div className="my-8 space-y-3 text-xs text-slate-300">
            <div className="flex items-center gap-2.5 p-3 rounded-lg bg-white/5 border border-white/10">
              <ShieldCheck className="w-4 h-4 text-teal-400 shrink-0" />
              <span>RBAC-enforced dashboards tailored per brokerage role</span>
            </div>
            <div className="flex items-center gap-2.5 p-3 rounded-lg bg-white/5 border border-white/10">
              <KeyRound className="w-4 h-4 text-teal-400 shrink-0" />
              <span>JWT authentication backed by Identity Service (port 5001) & APIv3 Gateway</span>
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-teal-300 mb-2">
              Quick-Fill Demo Accounts (Password: BrokerFlow2026!)
            </p>
            <div className="flex flex-wrap gap-1.5">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => {
                    clearAuthError();
                    setMode('login');
                    setEmail(acc.email);
                    setPassword('BrokerFlow2026!');
                  }}
                  className="text-xs px-2.5 py-1 rounded-md bg-white/10 hover:bg-teal-600/40 border border-white/15 transition"
                >
                  {acc.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Auth Forms */}
        <div className="p-8 flex flex-col justify-center">
          <div className="flex border-b border-slate-200 mb-6">
            <button
              type="button"
              data-testid="auth-tab-login"
              onClick={() => { clearAuthError(); setMode('login'); }}
              className={`flex-1 pb-3 text-sm font-semibold border-b-2 transition ${
                mode === 'login' ? 'border-teal-700 text-teal-800' : 'border-transparent text-slate-500'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              data-testid="auth-tab-register"
              onClick={() => { clearAuthError(); setMode('register'); }}
              className={`flex-1 pb-3 text-sm font-semibold border-b-2 transition ${
                mode === 'register' ? 'border-teal-700 text-teal-800' : 'border-transparent text-slate-500'
              }`}
            >
              Create Account
            </button>
          </div>

          {authError && (
            <div data-testid="auth-error" className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium">
              {authError}
            </div>
          )}

          {mode === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Work Email</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="tc@brokerflow.dev"
                    className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={authLoading}
                data-testid="login-submit"
                className="w-full bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white font-semibold py-2.5 rounded-lg text-sm transition"
              >
                {authLoading ? 'Signing in...' : 'Sign In to Role Workspace'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">First Name</label>
                  <input
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="Jordan"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Last Name</label>
                  <input
                    required
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder="Lee"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Username</label>
                  <input
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="jordan.lee"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Role</label>
                  <select
                    data-testid="register-role"
                    value={regRole}
                    onChange={(e) => setRegRole(e.target.value as UserRole)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    {ROLES.map((r) => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
                <input
                  type="email"
                  required
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="jordan.lee@brokerage.com"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Password (min 8 chars)</label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Office</label>
                  <select
                    value={officeId}
                    onChange={(e) => setOfficeId(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="33333333-3333-3333-3333-333333333301">San Francisco Flagship</option>
                    <option value="33333333-3333-3333-3333-333333333302">Manhattan SoHo Brokerage</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                disabled={authLoading}
                data-testid="register-submit"
                className="w-full bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white font-semibold py-2.5 rounded-lg text-sm flex items-center justify-center gap-2 transition"
              >
                <UserPlus className="w-4 h-4" />
                {authLoading ? 'Creating Account...' : 'Register & Enter Dashboard'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
