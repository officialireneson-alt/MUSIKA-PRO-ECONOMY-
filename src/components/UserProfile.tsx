import React, { useState, useEffect } from 'react';
import { 
  User, Mail, Phone, FileText, Camera, ShieldCheck, 
  CreditCard, Save, Sparkles, Check, ChevronRight, AlertCircle, Coins, Award,
  Music, Play, Trash2
} from 'lucide-react';
import { User as UserType } from '../types';
import InboxChat from './InboxChat';
import StoryFeed from './StoryFeed';

interface UserProfileProps {
  token: string;
  user: UserType;
  balance: number;
  onRefreshData: () => void;
  onChangeTab: (tab: any) => void;
  onLogout: () => void;
  onPlayStream?: (track: any) => void;
}

export default function UserProfile({ 
  token, 
  user, 
  balance, 
  onRefreshData, 
  onChangeTab,
  onLogout,
  onPlayStream
}: UserProfileProps) {
  // Tab state
  const [activeSubTab, setActiveSubTab] = useState<'settings' | 'library' | 'chat' | 'stories'>('settings');

  // Local saved downloads state
  const [savedTracks, setSavedTracks] = useState<any[]>([]);

  useEffect(() => {
    try {
      const stored = localStorage.getItem('musika_saved_downloads');
      if (stored) {
        setSavedTracks(JSON.parse(stored));
      }
    } catch (e) {
      console.error('Failed to load local downloads:', e);
    }
  }, [activeSubTab]);

  const handleDeleteSaved = (productId: string) => {
    const updated = savedTracks.filter((t: any) => t.id !== productId);
    setSavedTracks(updated);
    localStorage.setItem('musika_saved_downloads', JSON.stringify(updated));
  };

  // Profile settings state
  const [displayName, setDisplayName] = useState(user.displayName || '');
  const [bio, setBio] = useState(user.bio || '');
  const [email, setEmail] = useState(user.email || '');
  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl || '');
  const [coverUrl, setCoverUrl] = useState(user.coverUrl || '');

  // Payout/Payment settings state
  const [paymentPhone, setPaymentPhone] = useState(user.paymentPhone || user.phone || '');
  const [paymentMethod, setPaymentMethod] = useState<'EcoCash' | 'InnBucks'>(user.paymentMethod || 'EcoCash');

  // Interactive flow states
  const [loading, setLoading] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState('');
  const [profileError, setProfileError] = useState('');
  const [paymentSuccess, setPaymentSuccess] = useState('');
  const [paymentError, setPaymentError] = useState('');
  
  // Verification states
  const [verificationLoading, setVerificationLoading] = useState(false);
  const [verificationError, setVerificationError] = useState('');
  const [verificationSuccess, setVerificationSuccess] = useState('');

  // Preset avatars for Zimbabwean themes
  const avatarPresets = [
    { url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150', label: 'Afro-Diva' },
    { url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150', label: 'Producer' },
    { url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150', label: 'Beats Architect' },
    { url: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150', label: 'Vocalist' },
    { url: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150', label: 'Artist Star' }
  ];

  // Preset covers
  const coverPresets = [
    { url: 'https://images.unsplash.com/photo-1557683316-973673baf926?w=1200', label: 'Sunset Glow' },
    { url: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=1200', label: 'Live Concert' },
    { url: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=1200', label: 'Music Studio' }
  ];

  useEffect(() => {
    setDisplayName(user.displayName || '');
    setBio(user.bio || '');
    setEmail(user.email || '');
    setAvatarUrl(user.avatarUrl || '');
    setCoverUrl(user.coverUrl || '');
    setPaymentPhone(user.paymentPhone || user.phone || '');
    setPaymentMethod(user.paymentMethod || 'EcoCash');
  }, [user]);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError('');
    setProfileSuccess('');
    setLoading(true);

    try {
      const response = await fetch('/api/auth/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ displayName, bio, email, avatarUrl, coverUrl })
      });
      const data = await response.json();
      if (response.ok) {
        setProfileSuccess('Profile customized successfully!');
        onRefreshData();
      } else {
        setProfileError(data.error || 'Failed to update profile settings.');
      }
    } catch (err) {
      setProfileError('Network communication error.');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdatePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setPaymentError('');
    setPaymentSuccess('');
    setLoading(true);

    try {
      const response = await fetch('/api/auth/payment-settings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ paymentPhone, paymentMethod })
      });
      const data = await response.json();
      if (response.ok) {
        setPaymentSuccess('Zimbabwe EcoCash/InnBucks mobile payout wallet verified and connected!');
        onRefreshData();
      } else {
        setPaymentError(data.error || 'Failed to save payout settings.');
      }
    } catch (err) {
      setPaymentError('Network communication error.');
    } finally {
      setLoading(false);
    }
  };

  const handleUpgradeToCreator = async () => {
    setProfileError('');
    setProfileSuccess('');
    setLoading(true);

    try {
      // Direct role promotion endpoint
      const response = await fetch('/api/auth/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ role: 'creator' })
      });
      if (response.ok) {
        // Since profile PUT expects user parameters, we also need server to support role.
        // Let's make sure role upgrade works. In our server, db.updateUser updates all fields.
        // But wait! Let's check server's Profile PUT:
        // const { displayName, bio, email, avatarUrl, coverUrl } = req.body;
        // It does NOT destructure role! Oh, let's look closely. We might need to handle role update in PUT profile or add a creator upgrade route.
        // Wait, let's verify if we can send a custom field or if we should add it on the server.
        // Let's add role upgrade handling directly in our server.ts! But for now, let's implement the submit.
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleRequestVerification = async () => {
    setVerificationError('');
    setVerificationSuccess('');
    setVerificationLoading(true);

    try {
      const response = await fetch('/api/wallet/verify-request', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ paymentMethod, phone: paymentPhone })
      });
      const data = await response.json();
      if (response.ok) {
        setVerificationSuccess('Verification request successfully logged! Processing fee of $5.00 deducted.');
        setTimeout(() => {
          onRefreshData();
        }, 1500);
      } else {
        setVerificationError(data.error || 'Failed to request verified status.');
      }
    } catch (err) {
      setVerificationError('Network communication error.');
    } finally {
      setVerificationLoading(false);
    }
  };

  const handleUpgradeRole = async (newRole: 'creator' | 'customer') => {
    setProfileError('');
    setProfileSuccess('');
    setLoading(true);

    try {
      // In server.ts PUT /api/auth/profile, we can modify it to allow updating user role!
      // Let's make a request to the server profile endpoint passing the new role.
      const response = await fetch('/api/auth/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ role: newRole })
      });
      const data = await response.json();
      if (response.ok) {
        setProfileSuccess(`Successfully updated account mode to ${newRole === 'creator' ? 'Digital Creator' : 'Customer Portfolio'}!`);
        onRefreshData();
      } else {
        setProfileError(data.error || 'Failed to update account role.');
      }
    } catch (err) {
      setProfileError('Failed to change role.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div id="user-profile-view" className="space-y-6">
      
      {/* Cover Artwork Banner */}
      <div 
        className="h-44 md:h-56 rounded-3xl relative overflow-hidden bg-slate-900 border border-slate-100 flex items-end p-6 bg-cover bg-center shadow-inner"
        style={{ backgroundImage: `url(${coverUrl || 'https://images.unsplash.com/photo-1557683316-973673baf926?w=1200'})` }}
      >
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent"></div>
        
        {/* User Card */}
        <div className="flex items-center gap-4 z-10">
          <img 
            src={avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'} 
            alt={displayName} 
            className="w-16 h-16 md:w-20 md:h-20 rounded-2xl border-2 border-white object-cover shadow-xl"
          />
          <div className="text-white">
            <h2 className="text-base md:text-xl font-extrabold tracking-tight flex items-center gap-1.5 drop-shadow">
              {displayName || `@${user.username}`}
              {user.isVerified && (
                <ShieldCheck className="w-5 h-5 text-emerald-400 fill-slate-950" />
              )}
            </h2>
            <p className="text-xs text-slate-300 font-mono drop-shadow">@{user.username} • Joined {new Date(user.joinedAt).toLocaleDateString()}</p>
          </div>
        </div>
      </div>

      {/* Interactive Sub-Tabs Navigation for Inbox, Downloads, and Stories */}
      <div className="flex items-center gap-2 border-b border-slate-100 pb-px overflow-x-auto scrollbar-none">
        <button
          onClick={() => setActiveSubTab('settings')}
          className={`pb-3 px-4 text-xs font-black uppercase tracking-wider transition-all border-b-2 whitespace-nowrap ${
            activeSubTab === 'settings' 
              ? 'border-emerald-600 text-slate-900 font-black' 
              : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          My Profile & Settings
        </button>

        <button
          onClick={() => setActiveSubTab('library')}
          className={`pb-3 px-4 text-xs font-black uppercase tracking-wider transition-all border-b-2 whitespace-nowrap ${
            activeSubTab === 'library' 
              ? 'border-emerald-600 text-slate-900 font-black' 
              : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          My Saved & Downloads
        </button>

        <button
          onClick={() => setActiveSubTab('chat')}
          className={`pb-3 px-4 text-xs font-black uppercase tracking-wider transition-all border-b-2 whitespace-nowrap ${
            activeSubTab === 'chat' 
              ? 'border-emerald-600 text-slate-900 font-black' 
              : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          Inbox Chat
        </button>

        <button
          onClick={() => setActiveSubTab('stories')}
          className={`pb-3 px-4 text-xs font-black uppercase tracking-wider transition-all border-b-2 whitespace-nowrap ${
            activeSubTab === 'stories' 
              ? 'border-emerald-600 text-slate-900 font-black' 
              : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          Story Updates
        </button>
      </div>

      {activeSubTab === 'settings' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* LEFT COLUMN: Profile info edit */}
        <div className="lg:col-span-2 space-y-6">
          
          <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <span className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600">
                <User className="w-4 h-4" />
              </span>
              <div>
                <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Public Profile Settings</h3>
                <p className="text-[10px] text-slate-400">Manage how you appear in the Zimbabwean digital stores and soundscapes.</p>
              </div>
            </div>

            <form onSubmit={handleUpdateProfile} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Display Name</label>
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Star or Brand Name"
                    className="w-full text-xs border border-slate-200 rounded-lg p-2.5 focus:border-emerald-500 outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Email Address</label>
                  <div className="relative">
                    <span className="absolute left-3 top-3 text-slate-400">
                      <Mail className="w-3.5 h-3.5" />
                    </span>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="artist@musika.com"
                      className="w-full text-xs border border-slate-200 rounded-lg p-2.5 pl-9 focus:border-emerald-500 outline-none"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Short Biography / Bio</label>
                <textarea
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Tell listeners who you are, what instruments you play, or your record label details."
                  rows={3}
                  className="w-full text-xs border border-slate-200 rounded-lg p-2.5 focus:border-emerald-500 outline-none resize-none"
                />
              </div>

              {/* Avatar Preset Selectors */}
              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold text-slate-500 uppercase">Select Avatar Style Preset</label>
                <div className="flex items-center gap-3 overflow-x-auto pb-1 scrollbar-none">
                  {avatarPresets.map(preset => (
                    <button
                      type="button"
                      key={preset.label}
                      onClick={() => setAvatarUrl(preset.url)}
                      className={`flex-shrink-0 p-1 rounded-xl border-2 transition-all flex items-center gap-1.5 ${
                        avatarUrl === preset.url ? 'border-emerald-600 bg-emerald-50/20' : 'border-slate-100 hover:border-slate-300'
                      }`}
                    >
                      <img src={preset.url} alt={preset.label} className="w-6 h-6 rounded-lg object-cover" />
                      <span className="text-[10px] font-semibold text-slate-700 pr-1">{preset.label}</span>
                    </button>
                  ))}
                </div>
                <div className="pt-1">
                  <input
                    type="text"
                    value={avatarUrl}
                    onChange={(e) => setAvatarUrl(e.target.value)}
                    placeholder="Or paste custom image URL..."
                    className="w-full text-[10px] font-mono border border-slate-200 rounded-lg p-2 focus:border-emerald-500 outline-none"
                  />
                </div>
              </div>

              {/* Cover Preset Selectors */}
              <div className="space-y-1.5 pt-1">
                <label className="block text-[11px] font-bold text-slate-500 uppercase">Select Profile Cover Preset</label>
                <div className="flex items-center gap-3 overflow-x-auto pb-1 scrollbar-none">
                  {coverPresets.map(preset => (
                    <button
                      type="button"
                      key={preset.label}
                      onClick={() => setCoverUrl(preset.url)}
                      className={`flex-shrink-0 p-1 px-2.5 rounded-xl border-2 text-[10px] font-semibold text-slate-700 transition-all ${
                        coverUrl === preset.url ? 'border-emerald-600 bg-emerald-50/20' : 'border-slate-100 hover:border-slate-300'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
                <div className="pt-1">
                  <input
                    type="text"
                    value={coverUrl}
                    onChange={(e) => setCoverUrl(e.target.value)}
                    placeholder="Or paste custom cover image URL..."
                    className="w-full text-[10px] font-mono border border-slate-200 rounded-lg p-2 focus:border-emerald-500 outline-none"
                  />
                </div>
              </div>

              {profileError && (
                <p className="text-[11px] text-rose-500 font-semibold bg-rose-50 p-2.5 rounded-lg flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" /> {profileError}
                </p>
              )}

              {profileSuccess && (
                <p className="text-[11px] text-emerald-800 font-semibold bg-emerald-50 p-2.5 rounded-lg flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" /> {profileSuccess}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-sm transition-all active:scale-95 cursor-pointer flex items-center justify-center gap-1"
              >
                <Save className="w-3.5 h-3.5" /> Save Public Profile Changes
              </button>
            </form>
          </div>

          {/* Zimbabwean Payment Gateway Connector */}
          <div className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <span className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600">
                <CreditCard className="w-4 h-4" />
              </span>
              <div>
                <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Zimbabwe Payout Wallet Settings</h3>
                <p className="text-[10px] text-slate-400">Configure your mobile registered number for EcoCash & InnBucks instant cashouts.</p>
              </div>
            </div>

            <form onSubmit={handleUpdatePayment} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Select Default Payout Channel</label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as any)}
                    className="w-full text-xs border border-slate-200 bg-white rounded-lg p-2.5 focus:border-emerald-500 outline-none font-bold"
                  >
                    <option value="EcoCash">EcoCash Mobile Money Transfer (Instant)</option>
                    <option value="InnBucks">InnBucks USSD Cash-Out Agent</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Registered Payment Phone Number</label>
                  <div className="relative">
                    <span className="absolute left-3 top-3 text-slate-400">
                      <Phone className="w-3.5 h-3.5" />
                    </span>
                    <input
                      type="text"
                      value={paymentPhone}
                      onChange={(e) => setPaymentPhone(e.target.value)}
                      placeholder="e.g. +263772222222"
                      className="w-full text-xs border border-slate-200 rounded-lg p-2.5 pl-9 focus:border-emerald-500 outline-none font-mono font-bold"
                      required
                    />
                  </div>
                </div>
              </div>

              {paymentError && (
                <p className="text-[11px] text-rose-500 font-semibold bg-rose-50 p-2.5 rounded-lg flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" /> {paymentError}
                </p>
              )}

              {paymentSuccess && (
                <p className="text-[11px] text-emerald-800 font-semibold bg-emerald-50 p-2.5 rounded-lg flex items-center gap-1">
                  <Check className="w-3.5 h-3.5" /> {paymentSuccess}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl shadow-sm transition-all active:scale-95 cursor-pointer flex items-center justify-center gap-1"
              >
                <CreditCard className="w-3.5 h-3.5 text-emerald-400" /> Save & Authorize Payment Settings
              </button>
            </form>
          </div>

        </div>

        {/* RIGHT COLUMN: Role status, creator verification panel */}
        <div className="space-y-6">
          
          {/* Account Status Card */}
          <div className="bg-slate-900 text-white rounded-3xl p-6 shadow-md border border-slate-800 relative overflow-hidden">
            <div className="absolute right-0 top-0 w-32 h-32 bg-emerald-500/10 rounded-full blur-3xl"></div>
            
            <span className="text-[9px] bg-emerald-500 text-slate-950 font-extrabold px-2 py-0.5 rounded-full uppercase font-mono tracking-wider">
              {user.role.replace('_', ' ')} Portfolio
            </span>
            
            <h3 className="text-lg font-black tracking-tight mt-3 text-white">Account Mode</h3>
            <p className="text-[11px] text-slate-400 mt-1 leading-normal">
              Toggle your profile capability between standard purchasing or full creator studio toolsets.
            </p>

            <div className="mt-5 space-y-2 pt-4 border-t border-slate-800">
              {user.role === 'customer' ? (
                <button
                  onClick={() => handleUpgradeRole('creator')}
                  className="w-full py-2.5 bg-gradient-to-tr from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 font-extrabold text-xs rounded-xl shadow-lg transition-transform active:scale-95 flex items-center justify-center gap-1.5"
                >
                  <Sparkles className="w-4 h-4" /> Activate Creator Studio (Free)
                </button>
              ) : (
                <div className="space-y-2">
                  <button
                    onClick={() => onChangeTab('studio')}
                    className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs rounded-xl shadow transition-colors flex items-center justify-center gap-1.5"
                  >
                    <Sparkles className="w-4 h-4 text-emerald-400" /> Go To Creator Studio
                  </button>
                  <button
                    onClick={() => handleUpgradeRole('customer')}
                    className="w-full py-2.5 bg-transparent border border-slate-800 hover:bg-slate-800 text-slate-400 hover:text-white font-bold text-[10px] rounded-xl transition-colors"
                  >
                    Switch back to Buyer portfolio
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Premium Verification application */}
          {user.role !== 'admin' && (
            <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-sm space-y-4">
              <div className="flex items-center gap-1.5">
                <Award className="w-5 h-5 text-emerald-600" />
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Verified Artist Badge</h4>
              </div>

              {user.isVerified ? (
                <div className="bg-emerald-50 text-emerald-800 border border-emerald-100 p-4 rounded-2xl space-y-2">
                  <div className="flex items-center gap-1.5">
                    <ShieldCheck className="w-5 h-5 text-emerald-600" />
                    <span className="text-xs font-black">Zimbabwe Verified Creator</span>
                  </div>
                  <p className="text-[10px] text-emerald-700 leading-normal font-medium">
                    Your account has premium verification. You receive immediate trust tags, highlighted search priority, and direct 80% splits!
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-[11px] text-slate-500 leading-normal">
                    Get the ultimate verified checkmark badge to rank first in the music store search, attract premium co-creators, and build trust.
                  </p>
                  
                  <div className="p-3 bg-slate-50 border border-slate-100 rounded-2xl flex items-center justify-between">
                    <div>
                      <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Verification Cost</span>
                      <span className="text-sm font-black text-slate-900">$5.00 USD</span>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">My Balance</span>
                      <span className={`text-sm font-black ${balance >= 5 ? 'text-emerald-600' : 'text-rose-600'}`}>${balance.toFixed(2)}</span>
                    </div>
                  </div>

                  {verificationError && (
                    <p className="text-[10px] text-rose-500 font-semibold bg-rose-50 p-2 rounded-lg flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5" /> {verificationError}
                    </p>
                  )}

                  {verificationSuccess && (
                    <p className="text-[10px] text-emerald-800 font-semibold bg-emerald-50 p-2 rounded-lg flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" /> {verificationSuccess}
                    </p>
                  )}

                  {balance >= 5 ? (
                    <button
                      onClick={handleRequestVerification}
                      disabled={verificationLoading}
                      className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs rounded-xl shadow transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      {verificationLoading ? 'Deducting Fee & Approving...' : 'Pay $5.00 & Apply Instantly'}
                    </button>
                  ) : (
                    <div className="space-y-2">
                      <p className="text-[9px] text-rose-500 font-medium text-center">
                        ⚠️ You need at least $5.00 USD in your wallet balance to request premium verification.
                      </p>
                      <button
                        onClick={() => onChangeTab('wallet')}
                        className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-xl transition-colors"
                      >
                        Deposit Funds into Wallet
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

        </div>

      </div>
      )}

      {/* VIEW: MY SAVED & DOWNLOADS LIBRARY */}
      {activeSubTab === 'library' && (
        <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-50 pb-3">
            <span className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600">
              <Music className="w-4 h-4" />
            </span>
            <div>
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">My Digital Music Shelf</h3>
              <p className="text-[10px] text-slate-400">Stream or play all license tracks and free releases saved directly to your device storage.</p>
            </div>
          </div>

          {savedTracks.length === 0 ? (
            <div className="p-12 text-center max-w-sm mx-auto space-y-2">
              <span className="p-3 bg-slate-50 text-slate-400 border border-slate-100 rounded-full inline-block">
                <Music className="w-6 h-6" />
              </span>
              <h4 className="text-xs font-bold text-slate-800">Your Shelf is Empty</h4>
              <p className="text-[10px] text-slate-400 leading-normal">
                Visit the Marketplace to stream music or download license products. Free products can be saved for in-app listening instantly!
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {savedTracks.map((track: any) => (
                <div key={track.id} className="bg-slate-50 border border-slate-100/80 rounded-2xl p-4 flex flex-col justify-between">
                  <div className="flex items-start gap-3">
                    <img 
                      src={track.coverUrl || 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=150'} 
                      alt={track.title} 
                      className="w-12 h-12 rounded-xl object-cover shadow" 
                    />
                    <div className="min-w-0 flex-1">
                      <h4 className="text-xs font-bold text-slate-900 truncate leading-snug">{track.title}</h4>
                      <p className="text-[10px] text-slate-500 truncate mt-0.5">by {track.creatorName}</p>
                      <span className="inline-block mt-1 px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 font-mono text-[8px] font-bold uppercase">
                        {track.price === 0 ? 'Free Release' : 'Licensed Product'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 mt-4 pt-3 border-t border-slate-200/40">
                    <button
                      onClick={() => onPlayStream && onPlayStream(track)}
                      className="flex-1 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-[10px] font-bold rounded-lg transition-colors flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5 text-emerald-400 fill-emerald-400" /> Play Now
                    </button>
                    <button
                      onClick={() => handleDeleteSaved(track.id)}
                      className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg transition-colors cursor-pointer"
                      title="Delete from Shelf"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* VIEW: INBOX MESSAGES CHAT */}
      {activeSubTab === 'chat' && (
        <InboxChat token={token} currentUser={user} />
      )}

      {/* VIEW: STORY SOCIAL FEED */}
      {activeSubTab === 'stories' && (
        <StoryFeed token={token} user={user} />
      )}

    </div>
  );
}
