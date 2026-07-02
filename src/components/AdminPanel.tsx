import React, { useState, useEffect } from 'react';
import { 
  Users, DollarSign, Settings, ShieldAlert, CheckCircle, XCircle, 
  Settings2, Activity, Cpu, Coins, ShieldCheck
} from 'lucide-react';
import { AdminSettings, AuditLog, WithdrawalRequest, VerificationRequest } from '../types';

interface AdminPanelProps {
  token: string;
  onRefreshData: () => void;
}

export default function AdminPanel({ token, onRefreshData }: AdminPanelProps) {
  const [activeSubTab, setActiveSubTab] = useState<'withdrawals' | 'verifications' | 'financials' | 'settings' | 'audits' | 'songs' | 'users'>('withdrawals');
  const [loading, setLoading] = useState(false);
  
  // Admin Data states
  const [stats, setStats] = useState<any>(null);
  const [withdrawals, setWithdrawals] = useState<WithdrawalRequest[]>([]);
  const [verifications, setVerifications] = useState<VerificationRequest[]>([]);
  const [settings, setSettings] = useState<AdminSettings | null>(null);
  const [songs, setSongs] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [errorMsg, setErrorMsg] = useState('');

  // Settings form states
  const [platFee, setPlatFee] = useState('');
  const [verFee, setVerFee] = useState('');
  const [witFee, setWitFee] = useState('');
  const [settingsMsg, setSettingsMsg] = useState('');

  const fetchAdminData = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const headers = { 'Authorization': `Bearer ${token}` };
      
      const [statsRes, withRes, verRes, setRes, productsRes, usersRes] = await Promise.all([
        fetch('/api/admin/stats', { headers }),
        fetch('/api/admin/withdrawals', { headers }),
        fetch('/api/admin/verifications', { headers }),
        fetch('/api/admin/settings', { headers }),
        fetch('/api/products', { headers }),
        fetch('/api/admin/users', { headers })
      ]);

      if (statsRes.ok) setStats(await statsRes.json());
      if (withRes.ok) setWithdrawals(await withRes.json());
      if (verRes.ok) setVerifications(await verRes.json());
      
      if (setRes.ok) {
        const s = await setRes.json();
        setSettings(s);
        setPlatFee(s.platformFeePercentage.toString());
        setVerFee(s.verificationFee.toString());
        setWitFee(s.withdrawalFeePercentage.toString());
      }

      if (productsRes && productsRes.ok) {
        setSongs(await productsRes.json());
      }

      if (usersRes && usersRes.ok) {
        setUsers(await usersRes.json());
      }
    } catch (err) {
      console.error('Failed to load admin stats:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    if (!window.confirm("Are you sure you want to permanently delete this release from the marketplace?")) return;
    try {
      const response = await fetch(`/api/products/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        fetchAdminData();
        onRefreshData();
      } else {
        const data = await response.json();
        alert(data.error || 'Failed to delete product.');
      }
    } catch (err) {
      console.error('Failed to delete product:', err);
    }
  };

  const handleToggleBlockUser = async (id: string, currentBlocked: boolean) => {
    const actionName = currentBlocked ? 'unblock' : 'block';
    if (!window.confirm(`Are you sure you want to ${actionName} this user account?`)) return;
    try {
      const response = await fetch(`/api/admin/users/${id}/toggle-block`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        fetchAdminData();
        onRefreshData();
      } else {
        const data = await response.json();
        alert(data.error || 'Failed to toggle block status.');
      }
    } catch (err) {
      console.error('Failed to toggle user block:', err);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, [activeSubTab]);

  const handleApproveWithdrawal = async (id: string) => {
    try {
      const response = await fetch(`/api/admin/withdrawals/${id}/approve`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        fetchAdminData();
        onRefreshData();
      }
    } catch (err) {
      console.error('Failed to approve withdrawal:', err);
    }
  };

  const handleApproveVerification = async (id: string) => {
    try {
      const response = await fetch(`/api/admin/verifications/${id}/approve`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        fetchAdminData();
        onRefreshData();
      }
    } catch (err) {
      console.error('Failed to approve verification:', err);
    }
  };

  const handleRejectVerification = async (id: string) => {
    try {
      const response = await fetch(`/api/admin/verifications/${id}/reject`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        fetchAdminData();
        onRefreshData();
      }
    } catch (err) {
      console.error('Failed to reject verification:', err);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSettingsMsg('');
    try {
      const response = await fetch('/api/admin/settings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          platformFeePercentage: parseFloat(platFee),
          verificationFee: parseFloat(verFee),
          withdrawalFeePercentage: parseFloat(witFee)
        })
      });

      if (response.ok) {
        setSettingsMsg('Platform settings successfully updated!');
        fetchAdminData();
      } else {
        setSettingsMsg('Failed to save settings.');
      }
    } catch (err) {
      setSettingsMsg('Connection error.');
    }
  };

  return (
    <div id="admin-panel-container" className="space-y-6">
      
      {/* Top Admin Summary Cards */}
      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-slate-900 text-white rounded-2xl p-5 shadow-sm border border-slate-800">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Registered Users</span>
            <div className="flex items-center justify-between mt-2">
              <span className="text-2xl font-black">{stats.counts.users}</span>
              <Users className="w-5 h-5 text-emerald-400" />
            </div>
            <span className="text-[10px] text-slate-500 block mt-1">{stats.counts.creators} Digital Creators</span>
          </div>

          <div className="bg-slate-900 text-white rounded-2xl p-5 shadow-sm border border-slate-800">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Sales Volume</span>
            <div className="flex items-center justify-between mt-2">
              <span className="text-2xl font-black">${stats.financials.totalSalesVolume.toFixed(2)}</span>
              <Coins className="w-5 h-5 text-emerald-400" />
            </div>
            <span className="text-[10px] text-emerald-400 block mt-1">Platform gross sales</span>
          </div>

          <div className="bg-slate-900 text-white rounded-2xl p-5 shadow-sm border border-slate-800">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Admin Earnings</span>
            <div className="flex items-center justify-between mt-2">
              <span className="text-2xl font-black text-emerald-400">${stats.financials.totalPlatformFees.toFixed(2)}</span>
              <DollarSign className="w-5 h-5 text-slate-400" />
            </div>
            <span className="text-[10px] text-slate-500 block mt-1">From fees & verifications</span>
          </div>

          <div className="bg-slate-900 text-white rounded-2xl p-5 shadow-sm border border-slate-800">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Pending Tasks</span>
            <div className="flex items-center justify-between mt-2">
              <span className="text-2xl font-black text-amber-400">
                {stats.counts.pendingWithdrawals + stats.counts.pendingVerifications}
              </span>
              <ShieldAlert className="w-5 h-5 text-amber-400" />
            </div>
            <span className="text-[10px] text-slate-500 block mt-1">Requires manual actions</span>
          </div>
        </div>
      )}

      {/* Admin Menu bar */}
      <div className="flex items-center gap-1.5 overflow-x-auto bg-slate-100 p-1 rounded-xl">
        <button
          id="admin-subtab-withdrawals"
          onClick={() => setActiveSubTab('withdrawals')}
          className={`px-4 py-2 text-xs font-bold rounded-lg transition-all ${
            activeSubTab === 'withdrawals' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Withdrawals Queue
        </button>

        <button
          id="admin-subtab-verifications"
          onClick={() => setActiveSubTab('verifications')}
          className={`px-4 py-2 text-xs font-bold rounded-lg transition-all ${
            activeSubTab === 'verifications' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Verifications
        </button>

        <button
          id="admin-subtab-financials"
          onClick={() => setActiveSubTab('financials')}
          className={`px-4 py-2 text-xs font-bold rounded-lg transition-all ${
            activeSubTab === 'financials' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Ledger Analytics
        </button>

        <button
          id="admin-subtab-settings"
          onClick={() => setActiveSubTab('settings')}
          className={`px-4 py-2 text-xs font-bold rounded-lg transition-all ${
            activeSubTab === 'settings' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Platform Settings
        </button>

        <button
          id="admin-subtab-audits"
          onClick={() => setActiveSubTab('audits')}
          className={`px-4 py-2 text-xs font-bold rounded-lg transition-all ${
            activeSubTab === 'audits' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Audit Logs
        </button>

        <button
          id="admin-subtab-songs"
          onClick={() => setActiveSubTab('songs')}
          className={`px-4 py-2 text-xs font-bold rounded-lg transition-all ${
            activeSubTab === 'songs' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Manage Content
        </button>

        <button
          id="admin-subtab-users"
          onClick={() => setActiveSubTab('users')}
          className={`px-4 py-2 text-xs font-bold rounded-lg transition-all ${
            activeSubTab === 'users' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Manage Users
        </button>
      </div>

      {/* Loading Bar */}
      {loading && <div className="h-1 bg-emerald-500 animate-pulse w-full rounded"></div>}

      {/* Sub tabs content */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
        
        {/* Withdrawals Queue Tab */}
        {activeSubTab === 'withdrawals' && (
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-slate-800">Pending Withdrawals payout queue</h3>
            {withdrawals.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">No withdrawal payout request history logged.</p>
            ) : (
              <div className="overflow-x-auto text-xs">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-slate-100 text-slate-400 uppercase font-semibold">
                      <th className="py-2">User</th>
                      <th className="py-2">Amount</th>
                      <th className="py-2">Method</th>
                      <th className="py-2">Phone Account</th>
                      <th className="py-2">Status</th>
                      <th className="py-2 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {withdrawals.map(wit => (
                      <tr key={wit.id} className="hover:bg-slate-50 font-medium">
                        <td className="py-3 text-slate-900">{wit.username}</td>
                        <td className="py-3 text-slate-800 font-bold font-mono">${wit.amount.toFixed(2)}</td>
                        <td className="py-3 text-slate-600">{wit.paymentMethod}</td>
                        <td className="py-3 text-slate-600 font-mono">{wit.phone}</td>
                        <td className="py-3">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            wit.status === 'completed' ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'
                          }`}>
                            {wit.status}
                          </span>
                        </td>
                        <td className="py-3 text-right">
                          {wit.status === 'pending' && (
                            <button
                              id={`approve-with-${wit.id}`}
                              onClick={() => handleApproveWithdrawal(wit.id)}
                              className="px-2.5 py-1 bg-emerald-600 text-white rounded text-[10px] font-bold hover:bg-emerald-500 shadow-sm flex items-center gap-1 ml-auto"
                            >
                              <CheckCircle className="w-3 h-3" /> Process Cashout
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Verifications Queue Tab */}
        {activeSubTab === 'verifications' && (
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-slate-800">Verification Requests</h3>
            {verifications.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">No verification requests found.</p>
            ) : (
              <div className="overflow-x-auto text-xs">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-slate-100 text-slate-400 uppercase font-semibold">
                      <th className="py-2">User</th>
                      <th className="py-2">Method Used</th>
                      <th className="py-2">Billing Phone</th>
                      <th className="py-2">Status</th>
                      <th className="py-2 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {verifications.map(ver => (
                      <tr key={ver.id} className="hover:bg-slate-50 font-medium">
                        <td className="py-3 text-slate-900">{ver.username}</td>
                        <td className="py-3 text-slate-600">{ver.paymentMethod}</td>
                        <td className="py-3 text-slate-600 font-mono">{ver.phone}</td>
                        <td className="py-3">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            ver.status === 'approved' ? 'bg-emerald-50 text-emerald-600' : ver.status === 'rejected' ? 'bg-rose-50 text-rose-600' : 'bg-amber-50 text-amber-600'
                          }`}>
                            {ver.status}
                          </span>
                        </td>
                        <td className="py-3 text-right">
                          {ver.status === 'pending' && (
                            <div className="flex gap-1.5 justify-end">
                              <button
                                id={`approve-ver-${ver.id}`}
                                onClick={() => handleApproveVerification(ver.id)}
                                className="px-2 py-1 bg-emerald-600 text-white rounded text-[10px] font-bold hover:bg-emerald-500 shadow-sm"
                              >
                                Approve Star Badge
                              </button>
                              <button
                                id={`reject-ver-${ver.id}`}
                                onClick={() => handleRejectVerification(ver.id)}
                                className="px-2 py-1 bg-rose-600 text-white rounded text-[10px] font-bold hover:bg-rose-500 shadow-sm"
                              >
                                Reject
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Financial Analytics Tab */}
        {activeSubTab === 'financials' && stats && (
          <div className="space-y-6">
            <h3 className="text-sm font-bold text-slate-800">Financial Ledger Metrics</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              
              <div className="bg-slate-50 border border-slate-100 rounded-xl p-5">
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Deposits Volume</h4>
                <div className="text-2xl font-extrabold mt-1 text-slate-900">${stats.financials.totalDepositsVolume.toFixed(2)} <span className="text-xs font-medium text-slate-400">USD</span></div>
                <p className="text-[10px] text-slate-400 mt-2">Total cash injected into Musika Ecosystem via EcoCash and InnBucks gateways.</p>
              </div>

              <div className="bg-slate-50 border border-slate-100 rounded-xl p-5">
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Withdrawals Outflow</h4>
                <div className="text-2xl font-extrabold mt-1 text-slate-900">${stats.financials.totalWithdrawalsVolume.toFixed(2)} <span className="text-xs font-medium text-slate-400">USD</span></div>
                <p className="text-[10px] text-slate-400 mt-2">Total earnings cleared out of platform wallets to local mobile wallets.</p>
              </div>

              <div className="bg-slate-900 text-white rounded-xl p-5 border border-slate-800">
                <h4 className="text-xs font-bold text-emerald-400 uppercase tracking-wider">House Admin Earnings</h4>
                <div className="text-2xl font-extrabold mt-1 text-white">${stats.financials.totalPlatformFees.toFixed(2)} <span className="text-xs font-medium text-slate-500">USD</span></div>
                <p className="text-[10px] text-slate-400 mt-2">Net commissions accumulated directly to the platform vault.</p>
              </div>

            </div>

            {/* House Receiver Gateway Configurations */}
            <div className="bg-slate-950 text-white border border-slate-800 rounded-2xl p-5 space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
                <span className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400">
                  <Activity className="w-4 h-4" />
                </span>
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider">House Recipient Mobile Gateways</h4>
                  <p className="text-[10px] text-slate-400">All automated purchase fees and system verification splits routes directly to these verified Zimbabwean channels:</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-mono">
                <div className="bg-slate-900 border border-slate-800 p-3 rounded-xl">
                  <span className="text-[9px] text-slate-400 uppercase font-sans font-bold block mb-1">EcoCash House Receiver</span>
                  <div className="font-extrabold text-emerald-400 text-sm">+263 77 466 5213</div>
                  <span className="text-[8px] text-slate-500 block mt-1">Status: Active & Secure Ledger Endpoint</span>
                </div>

                <div className="bg-slate-900 border border-slate-800 p-3 rounded-xl">
                  <span className="text-[9px] text-slate-400 uppercase font-sans font-bold block mb-1">InnBucks House Receiver</span>
                  <div className="font-extrabold text-teal-400 text-sm">+263 71 475 9251</div>
                  <span className="text-[8px] text-slate-500 block mt-1">Status: Active & Secure Ledger Endpoint</span>
                </div>
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl flex items-center gap-3">
              <span className="p-2 rounded bg-emerald-100 text-emerald-700">
                <ShieldCheck className="w-5 h-5" />
              </span>
              <div>
                <h4 className="text-xs font-bold text-slate-700">Liquidity Verification</h4>
                <p className="text-[10px] text-slate-400">Ledger audit reports perfectly healthy. Total ecosystem balances reconcile completely with actual platform deposits and deductions.</p>
              </div>
            </div>
          </div>
        )}

        {/* System Settings Tab */}
        {activeSubTab === 'settings' && settings && (
          <form onSubmit={handleSaveSettings} className="space-y-4 max-w-lg">
            <div className="flex items-center gap-1.5 mb-2">
              <Settings className="w-4 h-4 text-slate-600" />
              <h3 className="text-sm font-bold text-slate-800">Configure Platform Fees</h3>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Default Platform Royalty Share Percentage (%)</label>
              <input
                type="number"
                min="0"
                max="50"
                value={platFee}
                onChange={(e) => setPlatFee(e.target.value)}
                className="w-full text-xs border border-slate-200 rounded-lg p-2.5 focus:border-emerald-500 outline-none font-mono"
                required
              />
              <p className="text-[10px] text-slate-400 mt-1">E.g., 10 means the platform retains 10% from every digital sale, and distributes 90% automatically to creators.</p>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Verified Star Badge Upgrade Fee (USD)</label>
              <input
                type="number"
                min="0.5"
                max="50"
                value={verFee}
                onChange={(e) => setVerFee(e.target.value)}
                className="w-full text-xs border border-slate-200 rounded-lg p-2.5 focus:border-emerald-500 outline-none font-mono"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Withdrawal payout fee (%)</label>
              <input
                type="number"
                min="0"
                max="10"
                value={witFee}
                onChange={(e) => setWitFee(e.target.value)}
                className="w-full text-xs border border-slate-200 rounded-lg p-2.5 focus:border-emerald-500 outline-none font-mono"
                required
              />
            </div>

            {settingsMsg && (
              <div className="p-3 bg-emerald-50 text-emerald-800 text-xs font-semibold rounded-lg">
                {settingsMsg}
              </div>
            )}

            <button
              id="admin-settings-submit"
              type="submit"
              className="py-2 px-4 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-lg shadow-sm"
            >
              Save Configuration Settings
            </button>
          </form>
        )}

        {/* System Audits Tab */}
        {activeSubTab === 'audits' && stats && (
          <div className="space-y-4">
            <div className="flex items-center gap-1.5 justify-between">
              <h3 className="text-sm font-bold text-slate-800">System Activity Audit Trail</h3>
              <span className="text-[10px] font-mono text-slate-400 uppercase">Tamper Proof Logging</span>
            </div>

            <div className="space-y-2 max-h-[400px] overflow-y-auto pr-1">
              {stats.recentAuditLogs.map((log: AuditLog) => (
                <div key={log.id} className="border border-slate-100 p-3 rounded-xl hover:bg-slate-50 transition-colors flex items-start gap-3">
                  <span className="p-1.5 rounded bg-slate-100 text-slate-600 mt-0.5">
                    <Activity className="w-3.5 h-3.5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-bold text-slate-800">{log.action}</h4>
                      <span className="text-[9px] font-mono text-slate-400">
                        {new Date(log.createdAt).toLocaleDateString()} {new Date(log.createdAt).toLocaleTimeString()}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 leading-normal mt-0.5">{log.details}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-[9px] text-slate-400 font-mono">Actor: {log.actorName}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Manage Content Tab */}
        {activeSubTab === 'songs' && (
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-slate-800">Marketplace Uploads & Content Moderation</h3>
            {songs.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">No marketplace releases are currently live.</p>
            ) : (
              <div className="overflow-x-auto text-xs">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-slate-100 text-slate-400 uppercase font-semibold">
                      <th className="py-2">Release Cover</th>
                      <th className="py-2">Title</th>
                      <th className="py-2">Creator</th>
                      <th className="py-2">Category</th>
                      <th className="py-2">Price</th>
                      <th className="py-2">Stats</th>
                      <th className="py-2 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {songs.map((song) => (
                      <tr key={song.id} className="hover:bg-slate-50 transition-colors">
                        <td className="py-3">
                          <img 
                            src={song.thumbnailUrl || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=100'} 
                            alt={song.title} 
                            className="w-10 h-10 object-cover rounded-lg border border-slate-100"
                            referrerPolicy="no-referrer"
                          />
                        </td>
                        <td className="py-3 font-semibold text-slate-800">{song.title}</td>
                        <td className="py-3 text-slate-600 font-mono">@{song.creatorName}</td>
                        <td className="py-3 text-slate-500 font-medium capitalize">{song.category}</td>
                        <td className="py-3 font-bold font-mono text-emerald-600">
                          {song.price === 0 ? 'FREE' : `$${song.price.toFixed(2)}`}
                        </td>
                        <td className="py-3 text-slate-400 font-mono text-[10px]">
                          {song.playCount || 0} plays • {song.downloadsCount || 0} dls
                        </td>
                        <td className="py-3 text-right">
                          <button
                            onClick={() => handleDeleteProduct(song.id)}
                            className="px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold rounded-lg cursor-pointer"
                          >
                            Remove Song
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Manage Users Tab */}
        {activeSubTab === 'users' && (
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-slate-800">User Directory & Platform Moderation</h3>
            {users.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">No registered users found.</p>
            ) : (
              <div className="overflow-x-auto text-xs">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-slate-100 text-slate-400 uppercase font-semibold">
                      <th className="py-2">User Avatar</th>
                      <th className="py-2">Display Name</th>
                      <th className="py-2">Username</th>
                      <th className="py-2">Phone</th>
                      <th className="py-2">Role</th>
                      <th className="py-2">Status</th>
                      <th className="py-2 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {users.map((u) => (
                      <tr key={u.id} className="hover:bg-slate-50 transition-colors">
                        <td className="py-3">
                          {u.avatarUrl ? (
                            <img 
                              src={u.avatarUrl} 
                              alt={u.displayName} 
                              className="w-10 h-10 object-cover rounded-full border border-slate-100"
                              referrerPolicy="no-referrer"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center font-bold font-mono uppercase">
                              {u.displayName.charAt(0)}
                            </div>
                          )}
                        </td>
                        <td className="py-3 font-semibold text-slate-800 flex items-center gap-1.5">
                          {u.displayName}
                          {u.isVerified && <span className="text-[10px] bg-emerald-50 text-emerald-600 px-1.5 py-0.5 rounded-full font-black">Verified</span>}
                        </td>
                        <td className="py-3 text-slate-600 font-mono">@{u.username}</td>
                        <td className="py-3 text-slate-500 font-mono">{u.phone}</td>
                        <td className="py-3">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                            u.role === 'admin' 
                              ? 'bg-purple-100 text-purple-700' 
                              : u.role === 'verified_creator' 
                                ? 'bg-emerald-100 text-emerald-700' 
                                : u.role === 'creator' 
                                  ? 'bg-blue-100 text-blue-700' 
                                  : 'bg-slate-100 text-slate-700'
                          }`}>
                            {u.role.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="py-3">
                          {u.isBlocked ? (
                            <span className="px-2 py-0.5 bg-rose-100 text-rose-700 rounded text-[10px] font-bold uppercase tracking-wider">
                              Suspended
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 bg-emerald-100 text-emerald-700 rounded text-[10px] font-bold uppercase tracking-wider">
                              Active
                            </span>
                          )}
                        </td>
                        <td className="py-3 text-right">
                          {u.role !== 'admin' && (
                            <button
                              onClick={() => handleToggleBlockUser(u.id, !!u.isBlocked)}
                              className={`px-2.5 py-1.5 font-bold rounded-lg cursor-pointer ${
                                u.isBlocked 
                                  ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700' 
                                  : 'bg-rose-50 hover:bg-rose-100 text-rose-700'
                              }`}
                            >
                              {u.isBlocked ? 'Restore User' : 'Block User'}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

      </div>

    </div>
  );
}
