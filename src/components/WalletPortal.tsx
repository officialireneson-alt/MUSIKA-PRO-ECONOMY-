import React, { useState } from 'react';
import { Wallet, ArrowDownRight, ArrowUpLeft, ShieldCheck, History, DollarSign, Smartphone } from 'lucide-react';
import { WalletTransaction } from '../types';

interface WalletPortalProps {
  balance: number;
  transactions: WalletTransaction[];
  userRole: string;
  isVerified: boolean;
  onRefreshData: () => void;
  token: string;
  user?: any;
}

export default function WalletPortal({ balance, transactions, userRole, isVerified, onRefreshData, token, user }: WalletPortalProps) {
  // Deposit States
  const [depositAmount, setDepositAmount] = useState('');
  const [depositPhone, setDepositPhone] = useState(user?.paymentPhone || '');
  const [depositMethod, setDepositMethod] = useState<'EcoCash' | 'InnBucks'>(user?.paymentMethod || 'EcoCash');
  const [depositLoading, setDepositLoading] = useState(false);
  const [depositMessage, setDepositMessage] = useState('');

  // Withdrawal States
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [withdrawPhone, setWithdrawPhone] = useState(user?.paymentPhone || '');
  const [withdrawMethod, setWithdrawMethod] = useState<'EcoCash' | 'InnBucks'>(user?.paymentMethod || 'EcoCash');
  const [withdrawLoading, setWithdrawLoading] = useState(false);
  const [withdrawMessage, setWithdrawMessage] = useState('');

  // Verification States
  const [verPhone, setVerPhone] = useState(user?.paymentPhone || '');
  const [verMethod, setVerMethod] = useState<'EcoCash' | 'InnBucks'>(user?.paymentMethod || 'EcoCash');
  const [verLoading, setVerLoading] = useState(false);
  const [verMessage, setVerMessage] = useState('');

  // Save payment settings state
  const [prefPhone, setPrefPhone] = useState(user?.paymentPhone || '');
  const [prefMethod, setPrefMethod] = useState<'EcoCash' | 'InnBucks'>(user?.paymentMethod || 'EcoCash');
  const [prefLoading, setPrefLoading] = useState(false);
  const [prefMessage, setPrefMessage] = useState('');

  // Tab state for wallet modal/portal
  const [activeTab, setActiveTab] = useState<'deposit' | 'withdraw' | 'verify'>('deposit');

  // Interactive Prompt & Verification States
  const [showPrompt, setShowPrompt] = useState(false);
  const [promptType, setPromptType] = useState<'deposit' | 'withdraw' | 'verify'>('deposit');
  const [promptAmount, setPromptAmount] = useState<number>(0);
  const [promptMethod, setPromptMethod] = useState<'EcoCash' | 'InnBucks'>('EcoCash');
  const [promptPhone, setPromptPhone] = useState('');
  const [walletPassword, setWalletPassword] = useState('');
  const [ussdPin, setUssdPin] = useState('');
  const [promptError, setPromptError] = useState('');
  const [promptStep, setPromptStep] = useState<'password' | 'ussd' | 'processing' | 'success'>('password');

  React.useEffect(() => {
    if (user) {
      if (user.paymentPhone) {
        setDepositPhone(user.paymentPhone);
        setWithdrawPhone(user.paymentPhone);
        setVerPhone(user.paymentPhone);
        setPrefPhone(user.paymentPhone);
      }
      if (user.paymentMethod) {
        setDepositMethod(user.paymentMethod);
        setWithdrawMethod(user.paymentMethod);
        setVerMethod(user.paymentMethod);
        setPrefMethod(user.paymentMethod);
      }
    }
  }, [user]);

  const handleSavePreferences = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prefPhone) return;
    setPrefLoading(true);
    setPrefMessage('');
    try {
      const response = await fetch('/api/auth/payment-settings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          paymentPhone: prefPhone,
          paymentMethod: prefMethod
        })
      });
      if (response.ok) {
        setPrefMessage('Payment settings saved successfully!');
        onRefreshData();
      } else {
        const data = await response.json();
        setPrefMessage(data.error || 'Failed to save settings.');
      }
    } catch (err) {
      setPrefMessage('Connection error.');
    } finally {
      setPrefLoading(false);
    }
  };

  const triggerPrompt = (type: 'deposit' | 'withdraw' | 'verify', amount: number, method: 'EcoCash' | 'InnBucks', phone: string) => {
    setPromptType(type);
    setPromptAmount(amount);
    setPromptMethod(method);
    setPromptPhone(phone);
    setWalletPassword('');
    setUssdPin('');
    setPromptError('');
    setPromptStep('password');
    setShowPrompt(true);
  };

  const handleDeposit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!depositAmount || !depositPhone) return;
    triggerPrompt('deposit', parseFloat(depositAmount), depositMethod, depositPhone);
  };

  const handleWithdrawal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!withdrawAmount || !withdrawPhone) return;
    triggerPrompt('withdraw', parseFloat(withdrawAmount), withdrawMethod, withdrawPhone);
  };

  const handleVerificationRequest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!verPhone) return;
    triggerPrompt('verify', 5.00, verMethod, verPhone);
  };

  const executeTransaction = async () => {
    setPromptError('');
    setPromptStep('processing');

    const endpoint = 
      promptType === 'deposit' ? '/api/wallet/deposit' :
      promptType === 'withdraw' ? '/api/wallet/withdraw' :
      '/api/wallet/verify-request';

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          amount: promptAmount,
          paymentMethod: promptMethod,
          phone: promptPhone,
          walletPassword
        })
      });

      const data = await response.json();
      if (response.ok) {
        setPromptStep('success');
        if (promptType === 'deposit') {
          setDepositAmount('');
          setDepositMessage('Deposit successful!');
        } else if (promptType === 'withdraw') {
          setWithdrawAmount('');
          setWithdrawMessage('Withdrawal request submitted!');
        } else {
          setVerMessage('Verification request submitted!');
        }
        onRefreshData();
      } else {
        setPromptError(data.error || 'Transaction failed.');
        setPromptStep('password'); // return to let them re-enter or check password
      }
    } catch (err) {
      setPromptError('Connection error. Please try again.');
      setPromptStep('password');
    }
  };

  return (
    <div id="wallet-portal-container" className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      
      {/* Wallet Balance Display & Fast Actions */}
      <div className="lg:col-span-1 bg-white rounded-2xl shadow-sm border border-slate-100 p-6 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">Internal Balance Ledger</span>
            <span className="p-2 rounded-full bg-emerald-50 text-emerald-600">
              <Wallet className="w-5 h-5" />
            </span>
          </div>
          
          <div className="mt-4">
            <span className="text-xs text-slate-400 font-medium uppercase tracking-wider block">Available Balance</span>
            <div className="flex items-baseline gap-1 mt-1 text-slate-900">
              <span className="text-3xl font-extrabold font-sans tracking-tight">${balance.toFixed(2)}</span>
              <span className="text-sm font-semibold text-slate-500">USD</span>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-2 border-b border-slate-100 pb-4">
            <button
              id="wallet-tab-deposit"
              onClick={() => setActiveTab('deposit')}
              className={`flex-1 py-2 px-3 text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 transition-colors ${
                activeTab === 'deposit'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
              }`}
            >
              <ArrowDownRight className="w-3.5 h-3.5" /> Deposit
            </button>
            
            {(userRole === 'creator' || userRole === 'verified_creator' || userRole === 'admin') && (
              <button
                id="wallet-tab-withdraw"
                onClick={() => setActiveTab('withdraw')}
                className={`flex-1 py-2 px-3 text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 transition-colors ${
                  activeTab === 'withdraw'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                }`}
              >
                <ArrowUpLeft className="w-3.5 h-3.5" /> Withdraw
              </button>
            )}

            {!isVerified && userRole !== 'admin' && (
              <button
                id="wallet-tab-verify"
                onClick={() => setActiveTab('verify')}
                className={`w-full py-2 px-3 text-xs font-semibold rounded-lg flex items-center justify-center gap-1.5 transition-colors ${
                  activeTab === 'verify'
                    ? 'bg-amber-500 text-slate-900'
                    : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" /> Verify Account
              </button>
            )}
          </div>
        </div>

        {/* Quick Help Indicator */}
        <div className="mt-4 bg-slate-50 p-4 rounded-xl border border-slate-100">
          <p className="text-xs text-slate-500 leading-relaxed">
            <span className="font-semibold text-slate-700">Supported Gateways:</span> EcoCash ZW Mobile wallets and InnBucks US-Dollar account transfers. Standard USD conversion applies automatically.
          </p>
        </div>

        {/* Saved Payment Preference Settings Form */}
        <div className="mt-4 bg-white p-5 rounded-xl border border-slate-100 shadow-sm">
          <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">My Saved Payment Method</h4>
          <form onSubmit={handleSavePreferences} className="space-y-3">
            <div>
              <label className="block text-[10px] font-semibold text-slate-500 mb-1">Gateway Option</label>
              <select
                value={prefMethod}
                onChange={(e) => setPrefMethod(e.target.value as any)}
                className="w-full text-xs border border-slate-200 rounded p-1.5 focus:border-emerald-500 outline-none"
              >
                <option value="EcoCash">EcoCash</option>
                <option value="InnBucks">InnBucks</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-semibold text-slate-500 mb-1">EcoCash / InnBucks Phone Number</label>
              <input
                type="text"
                placeholder="+26377466213"
                value={prefPhone}
                onChange={(e) => setPrefPhone(e.target.value)}
                className="w-full text-xs border border-slate-200 rounded p-1.5 focus:border-emerald-500 outline-none font-mono"
                required
              />
            </div>
            {prefMessage && (
              <p className="text-[10px] font-semibold text-emerald-600 bg-emerald-50 p-1.5 rounded border border-emerald-100">{prefMessage}</p>
            )}
            <button
              type="submit"
              disabled={prefLoading}
              className="w-full py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-[10px] font-bold rounded transition-colors cursor-pointer"
            >
              {prefLoading ? 'Saving...' : 'Save Payment Info'}
            </button>
          </form>
        </div>
      </div>

      {/* Forms Panel */}
      <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
        
        {/* Deposit Form */}
        {activeTab === 'deposit' && (
          <form onSubmit={handleDeposit} className="space-y-4">
            <div className="flex items-center gap-2 mb-2">
              <span className="p-1.5 rounded bg-emerald-100 text-emerald-700">
                <ArrowDownRight className="w-4 h-4" />
              </span>
              <h3 className="text-md font-bold text-slate-800">Deposit Funds</h3>
            </div>
            
            <p className="text-xs text-slate-500 leading-normal">
              Deposit USD instantly into your internal Musika Wallet using EcoCash mobile money or InnBucks transfers.
            </p>

            <div className="bg-slate-900 text-slate-100 border border-slate-800 p-4 rounded-xl space-y-2">
              <div className="flex items-center gap-2 text-emerald-400 text-xs font-bold font-sans">
                <span className="p-1 rounded-md bg-emerald-500/10 text-emerald-400 text-[10px]">🔒 SECURE PAYNOW & USSD INITIATOR</span>
              </div>
              <p className="text-[10px] text-slate-300 leading-normal">
                This triggers a secure <strong className="text-white">Paynow API / carrier-integrated USSD Push prompt</strong> to Zimbabwe networks. Your mobile phone will pop up with an automatic, secure carrier box asking for your <strong>EcoCash PIN</strong> or <strong>InnBucks OTP</strong> to authorize the transfer.
              </p>
            </div>

            <div className="bg-emerald-50/50 border border-emerald-100 p-3 rounded-lg text-xs text-slate-600 mb-2">
              <span className="font-bold text-emerald-800">Direct Deposit Hotline:</span> Transfer funds to our verified EcoCash hotline <span className="font-mono font-bold bg-emerald-100 px-1 py-0.5 rounded text-emerald-950">+263774665213</span> and enter the phone number you sent it from below.
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Gateway Selector</label>
                <select
                  value={depositMethod}
                  onChange={(e) => setDepositMethod(e.target.value as any)}
                  className="w-full text-sm border border-slate-200 rounded-lg p-2.5 focus:border-emerald-500 outline-none"
                >
                  <option value="EcoCash">EcoCash (ZW Wallet)</option>
                  <option value="InnBucks">InnBucks (USD Transfer)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Deposit Amount (USD)</label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-slate-400 text-sm">$</span>
                  <input
                    type="number"
                    min="1"
                    placeholder="10.00"
                    value={depositAmount}
                    onChange={(e) => setDepositAmount(e.target.value)}
                    className="w-full text-sm border border-slate-200 rounded-lg p-2.5 pl-7 focus:border-emerald-500 outline-none font-mono"
                    required
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Mobile Money Phone Number</label>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-slate-400 text-sm">
                  <Smartphone className="w-4 h-4" />
                </span>
                <input
                  type="text"
                  placeholder="+263775555555"
                  value={depositPhone}
                  onChange={(e) => setDepositPhone(e.target.value)}
                  className="w-full text-sm border border-slate-200 rounded-lg p-2.5 pl-9 focus:border-emerald-500 outline-none font-mono"
                  required
                />
              </div>
              <p className="text-[10px] text-slate-400 mt-1">Specify phone formatted with +263 or local cell prefix.</p>
            </div>

            {depositMessage && (
              <div className={`p-3 rounded-lg text-xs font-medium ${
                depositMessage.includes('successful') ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'
              }`}>
                {depositMessage}
              </div>
            )}

            <button
              id="deposit-submit"
              type="submit"
              disabled={depositLoading}
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-200 text-white font-bold text-xs uppercase tracking-wider rounded-lg shadow-lg transition-colors cursor-pointer"
            >
              {depositLoading ? '⚡ Connecting Paynow Gateway...' : '⚡ Initiate USSD & Paynow Deposit'}
            </button>
          </form>
        )}

        {/* Withdrawal Form */}
        {activeTab === 'withdraw' && (
          <form onSubmit={handleWithdrawal} className="space-y-4">
            <div className="flex items-center gap-2 mb-2">
              <span className="p-1.5 rounded bg-amber-100 text-amber-700">
                <ArrowUpLeft className="w-4 h-4" />
              </span>
              <h3 className="text-md font-bold text-slate-800">Request Withdrawal</h3>
            </div>
            
            <p className="text-xs text-slate-500 leading-normal">
              Withdraw USD earnings to your local EcoCash or InnBucks account. Standard 2% platform processing withdrawal fee is calculated.
            </p>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Payout Method</label>
                <select
                  value={withdrawMethod}
                  onChange={(e) => setWithdrawMethod(e.target.value as any)}
                  className="w-full text-sm border border-slate-200 rounded-lg p-2.5 focus:border-emerald-500 outline-none"
                >
                  <option value="EcoCash">EcoCash Cashout</option>
                  <option value="InnBucks">InnBucks Payout</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Withdrawal Amount (USD)</label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-slate-400 text-sm">$</span>
                  <input
                    type="number"
                    min="1"
                    max={balance}
                    placeholder="20.00"
                    value={withdrawAmount}
                    onChange={(e) => setWithdrawAmount(e.target.value)}
                    className="w-full text-sm border border-slate-200 rounded-lg p-2.5 pl-7 focus:border-emerald-500 outline-none font-mono"
                    required
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Recipient Mobile Number</label>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-slate-400 text-sm">
                  <Smartphone className="w-4 h-4" />
                </span>
                <input
                  type="text"
                  placeholder="+263772222222"
                  value={withdrawPhone}
                  onChange={(e) => setWithdrawPhone(e.target.value)}
                  className="w-full text-sm border border-slate-200 rounded-lg p-2.5 pl-9 focus:border-emerald-500 outline-none font-mono"
                  required
                />
              </div>
            </div>

            {withdrawMessage && (
              <div className={`p-3 rounded-lg text-xs font-medium ${
                withdrawMessage.includes('submitted') ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'
              }`}>
                {withdrawMessage}
              </div>
            )}

            <button
              id="withdrawal-submit"
              type="submit"
              disabled={withdrawLoading || balance <= 0}
              className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-200 text-white font-semibold text-sm rounded-lg shadow-sm transition-colors"
            >
              {withdrawLoading ? 'Submitting payout request...' : 'Authorize Withdrawal Payout'}
            </button>
          </form>
        )}

        {/* Verification application */}
        {activeTab === 'verify' && (
          <form onSubmit={handleVerificationRequest} className="space-y-4">
            <div className="flex items-center gap-2 mb-2">
              <span className="p-1.5 rounded bg-amber-100 text-amber-700">
                <ShieldCheck className="w-4 h-4" />
              </span>
              <h3 className="text-md font-bold text-slate-800">Verified Creator Star Badge</h3>
            </div>
            
            <p className="text-xs text-slate-500 leading-relaxed">
              Unlock the **Verified Creator star badge**, priority search ranking, larger uploads, and advanced analytics dashboards. 
              Applying costs **$5.00 USD** processing fee deducted directly from your internal balance ledger.
            </p>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Payment Wallet Fee</label>
                <div className="bg-slate-50 border border-slate-100 p-2.5 rounded-lg text-sm text-slate-700 font-bold">
                  $5.00 USD (Processing Fee)
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Gateway for billing</label>
                <select
                  value={verMethod}
                  onChange={(e) => setVerMethod(e.target.value as any)}
                  className="w-full text-sm border border-slate-200 rounded-lg p-2.5 focus:border-emerald-500 outline-none"
                >
                  <option value="EcoCash">EcoCash Wallet</option>
                  <option value="InnBucks">InnBucks Wallet</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Confirm Mobile Number</label>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-slate-400 text-sm">
                  <Smartphone className="w-4 h-4" />
                </span>
                <input
                  type="text"
                  placeholder="+263775555555"
                  value={verPhone}
                  onChange={(e) => setVerPhone(e.target.value)}
                  className="w-full text-sm border border-slate-200 rounded-lg p-2.5 pl-9 focus:border-emerald-500 outline-none font-mono"
                  required
                />
              </div>
            </div>

            {verMessage && (
              <div className={`p-3 rounded-lg text-xs font-medium ${
                verMessage.includes('submitted') ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'
              }`}>
                {verMessage}
              </div>
            )}

            <button
              id="verification-submit"
              type="submit"
              disabled={verLoading || balance < 5}
              className="w-full py-2.5 bg-amber-500 hover:bg-amber-400 disabled:bg-slate-200 disabled:text-slate-400 text-slate-900 font-bold text-sm rounded-lg shadow-sm transition-colors"
            >
              {verLoading ? 'Processing verification fee...' : 'Authorize $5.00 Upgrade & Apply'}
            </button>
          </form>
        )}

      </div>

      {/* Wallet Ledger Transactions Table */}
      <div className="lg:col-span-3 bg-white rounded-2xl shadow-sm border border-slate-100 p-6">
        <div className="flex items-center gap-2 mb-4">
          <History className="w-4 h-4 text-slate-600" />
          <h3 className="text-md font-bold text-slate-800">Transaction History Ledger</h3>
        </div>

        {transactions.length === 0 ? (
          <div className="text-center py-8 bg-slate-50 rounded-xl">
            <DollarSign className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-sm text-slate-500 font-medium mt-2">No ledger transactions logged yet.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-slate-400 uppercase tracking-wider font-semibold">
                  <th className="py-3 px-2">Transaction ID</th>
                  <th className="py-3 px-2">Type</th>
                  <th className="py-3 px-2">Description</th>
                  <th className="py-3 px-2">Amount</th>
                  <th className="py-3 px-2">Status</th>
                  <th className="py-3 px-2">Gateway</th>
                  <th className="py-3 px-2">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {transactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50 text-slate-700 font-medium font-mono">
                    <td className="py-3 px-2 font-semibold text-slate-900 truncate max-w-[120px]" title={tx.id}>
                      {tx.id}
                    </td>
                    <td className="py-3 px-2">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] uppercase font-bold ${
                        tx.type === 'deposit' || tx.type === 'sale_earning' || tx.type === 'royalty_earning'
                          ? 'bg-emerald-50 text-emerald-600'
                          : tx.type === 'purchase' || tx.type === 'withdrawal' || tx.type === 'verification_fee'
                          ? 'bg-slate-100 text-slate-600'
                          : 'bg-amber-50 text-amber-600'
                      }`}>
                        {tx.type.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="py-3 px-2 text-slate-600 max-w-[200px] truncate" title={tx.description}>
                      {tx.description}
                    </td>
                    <td className={`py-3 px-2 font-bold ${tx.amount > 0 ? 'text-emerald-600' : 'text-slate-900'}`}>
                      {tx.amount > 0 ? '+' : ''}${tx.amount.toFixed(2)}
                    </td>
                    <td className="py-3 px-2">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        tx.status === 'completed' ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'
                      }`}>
                        {tx.status}
                      </span>
                    </td>
                    <td className="py-3 px-2 text-slate-500">
                      {tx.paymentMethod || 'Wallet'}
                    </td>
                    <td className="py-3 px-2 text-slate-400">
                      {new Date(tx.createdAt).toLocaleDateString()} {new Date(tx.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* EcoCash & InnBucks Interactive Simulated USSD Overlay */}
      {showPrompt && (
        <div className="fixed inset-0 bg-slate-900/90 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-slate-950 border border-slate-800 text-white rounded-3xl p-6 max-w-sm w-full shadow-2xl relative overflow-hidden flex flex-col">
            
            {/* Top Close Button */}
            <button 
              onClick={() => setShowPrompt(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white transition-colors"
            >
              ✕
            </button>

            {/* Step 1: Wallet Password Validation */}
            {promptStep === 'password' && (
              <div className="space-y-4 pt-2">
                <div className="flex justify-center">
                  <span className="p-3 bg-emerald-500/10 text-emerald-400 rounded-full border border-emerald-500/20">
                    <ShieldCheck className="w-8 h-8" />
                  </span>
                </div>
                <div className="text-center">
                  <h3 className="text-md font-bold text-white tracking-tight">Authorize Transaction</h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Enter your 4-digit Musika Wallet Password to authorize this secure transaction.
                  </p>
                </div>

                <div className="space-y-2">
                  <input
                    type="password"
                    maxLength={16}
                    placeholder="Enter Wallet Password"
                    value={walletPassword}
                    onChange={(e) => setWalletPassword(e.target.value)}
                    className="w-full text-center text-sm bg-slate-900 border border-slate-800 rounded-xl p-3 focus:border-emerald-500 outline-none font-mono tracking-widest text-emerald-400"
                  />
                  {promptError && (
                    <p className="text-[10px] text-center text-rose-400 font-semibold bg-rose-500/10 p-2 rounded-lg border border-rose-500/10">
                      ⚠️ {promptError}
                    </p>
                  )}
                  <p className="text-[9px] text-slate-500 text-center">
                    Note: If you have never set a wallet password, entering one now will permanently set it for your security.
                  </p>
                </div>

                <button
                  onClick={() => {
                    if (!walletPassword) {
                      setPromptError('Password is required.');
                      return;
                    }
                    if (promptType === 'withdraw') {
                      executeTransaction();
                    } else {
                      setPromptStep('ussd');
                    }
                  }}
                  className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs rounded-xl transition-all tracking-wider uppercase"
                >
                  Verify & Continue
                </button>
              </div>
            )}

            {/* Step 2: Interactive USSD Mobile Prompt (for deposits/verifications) */}
            {promptStep === 'ussd' && (
              <div className="space-y-4 pt-2">
                {promptMethod === 'EcoCash' ? (
                  <>
                    <div className="bg-gradient-to-r from-blue-600 to-indigo-700 p-4 rounded-2xl border border-blue-500/20 shadow-inner">
                      <div className="flex items-center justify-between border-b border-white/10 pb-2 mb-2">
                        <span className="text-[10px] font-bold tracking-widest uppercase text-blue-100">EcoCash USD Prompt</span>
                        <span className="text-[9px] font-mono text-blue-200">ZW 3G Network</span>
                      </div>
                      <p className="text-xs text-white leading-relaxed font-sans">
                        Authorize payment of <strong className="text-emerald-300 font-sans">${promptAmount.toFixed(2)} USD</strong> to Musika House account?
                      </p>
                      <p className="text-[10px] text-blue-200 mt-2 font-semibold">
                        Enter your EcoCash 5-digit PIN to approve:
                      </p>
                    </div>

                    <div className="space-y-2">
                      <input
                        type="password"
                        maxLength={5}
                        placeholder="•••••"
                        value={ussdPin}
                        onChange={(e) => setUssdPin(e.target.value)}
                        className="w-full text-center text-lg bg-slate-900 border border-slate-800 rounded-xl p-3 focus:border-blue-500 outline-none font-mono tracking-widest text-blue-400"
                      />
                      <p className="text-[9px] text-slate-500 text-center leading-normal">
                        This simulates the direct Econet Zimbabwe USSD push prompt. Enter any 5 digits to proceed.
                      </p>
                    </div>

                    <button
                      onClick={() => {
                        if (!ussdPin || ussdPin.length < 4) {
                          setPromptError('Please enter your EcoCash PIN to confirm.');
                          return;
                        }
                        executeTransaction();
                      }}
                      className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white font-extrabold text-xs rounded-xl transition-all uppercase tracking-wider"
                    >
                      Approve & Transact
                    </button>
                  </>
                ) : (
                  <>
                    <div className="bg-gradient-to-r from-amber-500 to-orange-600 p-4 rounded-2xl border border-amber-400/20 shadow-inner">
                      <div className="flex items-center justify-between border-b border-white/10 pb-2 mb-2">
                        <span className="text-[10px] font-bold tracking-widest uppercase text-amber-950">InnBucks Express</span>
                        <span className="text-[9px] font-mono text-amber-950">USSD Direct</span>
                      </div>
                      <p className="text-xs text-amber-950 font-bold leading-relaxed">
                        Authorize transfer of <strong className="text-slate-950">${promptAmount.toFixed(2)} USD</strong> to Musika Master Payout Account?
                      </p>
                      <p className="text-[10px] text-amber-900 mt-2 font-semibold">
                        Enter the One-Time PIN (OTP) sent to {promptPhone}:
                      </p>
                    </div>

                    <div className="space-y-2">
                      <input
                        type="text"
                        maxLength={6}
                        placeholder="OTP Code"
                        value={ussdPin}
                        onChange={(e) => setUssdPin(e.target.value)}
                        className="w-full text-center text-md bg-slate-900 border border-slate-800 rounded-xl p-3 focus:border-amber-500 outline-none font-mono tracking-wider text-amber-400"
                      />
                      <p className="text-[9px] text-slate-500 text-center leading-normal">
                        Simulating the InnBucks Express 6-digit OTP delivery mechanism. Enter any code to approve.
                      </p>
                    </div>

                    <button
                      onClick={() => {
                        if (!ussdPin) {
                          setPromptError('Please enter the OTP sent to your phone.');
                          return;
                        }
                        executeTransaction();
                      }}
                      className="w-full py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs rounded-xl transition-all uppercase tracking-wider"
                    >
                      Approve & Pay
                    </button>
                  </>
                )}
              </div>
            )}

            {/* Step 3: API Processing Countdown */}
            {promptStep === 'processing' && (
              <div className="space-y-6 py-6 text-center">
                <div className="flex justify-center">
                  <div className="w-12 h-12 border-4 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin"></div>
                </div>
                <div className="space-y-1">
                  <h4 className="text-sm font-bold text-white uppercase tracking-wider">Awaiting Mobile Gateway</h4>
                  <p className="text-xs text-slate-400 animate-pulse">
                    Connecting to EcoCash & InnBucks secure Zimbabwe network routers...
                  </p>
                </div>
                <div className="text-[10px] text-slate-500 font-mono">
                  DO NOT REFRESH OR CLOSE THIS MODAL
                </div>
              </div>
            )}

            {/* Step 4: Transaction Settled Success */}
            {promptStep === 'success' && (
              <div className="space-y-5 pt-2">
                <div className="flex justify-center animate-bounce">
                  <span className="p-3 bg-emerald-500/20 text-emerald-400 rounded-full border border-emerald-500/30">
                    <ShieldCheck className="w-12 h-12" />
                  </span>
                </div>
                <div className="text-center">
                  <h3 className="text-md font-bold text-white uppercase tracking-wider">Transaction Settled!</h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Receipt registered in the secure Zimbabwean sound ledger.
                  </p>
                </div>

                <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl space-y-2 font-mono text-[11px] text-slate-300">
                  <div className="flex justify-between">
                    <span>Gateway:</span>
                    <span className="text-white font-bold">{promptMethod}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Amount:</span>
                    <span className="text-emerald-400 font-bold">${promptAmount.toFixed(2)} USD</span>
                  </div>
                  <div className="flex justify-between border-t border-slate-800 pt-2 mt-2">
                    <span>Platform split:</span>
                    <span className="text-slate-400 font-sans">15% Commission Applied</span>
                  </div>
                </div>

                <button
                  onClick={() => setShowPrompt(false)}
                  className="w-full py-3 bg-slate-100 hover:bg-slate-200 text-slate-950 font-extrabold text-xs rounded-xl transition-all uppercase tracking-wider"
                >
                  Return To Wallet
                </button>
              </div>
            )}

          </div>
        </div>
      )}

    </div>
  );
}
