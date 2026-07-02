import React, { useState } from 'react';
import { 
  Music, Wallet, Shield, Video, Coins, LogOut, Sparkles,
  Bell, CheckCircle, Smartphone, UserCheck, HelpCircle, UserCircle,
  Share2, Copy, Check
} from 'lucide-react';
import { User, SystemNotification } from '../types';

interface NavbarProps {
  user: User | null;
  balance: number;
  notifications: SystemNotification[];
  currentTab: 'marketplace' | 'wallet' | 'studio' | 'admin' | 'profile';
  onChangeTab: (tab: 'marketplace' | 'wallet' | 'studio' | 'admin' | 'profile') => void;
  onLogout: () => void;
  onOpenAuth: () => void;
  token: string | null;
  onOpenAppStoreGuide: () => void;
}

export default function Navbar({ 
  user, balance, notifications, currentTab, onChangeTab, onLogout, onOpenAuth, token, onOpenAppStoreGuide
}: NavbarProps) {
  const [showNotifications, setShowNotifications] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [copySuccess, setCopySuccess] = useState(false);
  const unreadCount = notifications.filter(n => !n.isRead).length;

  const handleMarkRead = async (id: string) => {
    try {
      await fetch(`/api/notifications/${id}/read`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <nav id="navbar" className="bg-slate-900 text-white shadow-md sticky top-0 z-40 px-4 py-3 border-b border-slate-800">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between gap-4">
          
          {/* Brand logo */}
          <div 
            onClick={() => onChangeTab('marketplace')} 
            className="flex items-center gap-2 cursor-pointer group"
          >
            <span className="p-2 bg-gradient-to-tr from-emerald-500 to-teal-400 text-slate-950 font-black rounded-xl shadow-lg group-hover:scale-105 transition-transform">
              <Music className="w-5 h-5" />
            </span>
            <div>
              <span className="text-sm font-black tracking-tight font-sans text-white block">Musika Economy</span>
              <span className="text-[9px] text-emerald-400 font-mono tracking-wider block">Zimbabwe Digital PWA</span>
            </div>
          </div>

          {/* Dynamic navigation links (Desktop) */}
          {user && (
            <div className="hidden md:flex items-center gap-1 bg-slate-800/40 p-1 rounded-xl border border-slate-800/60">
              <button
                id="nav-marketplace"
                onClick={() => onChangeTab('marketplace')}
                className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-all ${
                  currentTab === 'marketplace' ? 'bg-emerald-600 text-white shadow' : 'text-slate-400 hover:text-white'
                }`}
              >
                Marketplace
              </button>

              <button
                id="nav-wallet"
                onClick={() => onChangeTab('wallet')}
                className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 ${
                  currentTab === 'wallet' ? 'bg-emerald-600 text-white shadow' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Wallet className="w-3.5 h-3.5" /> Wallet (${balance.toFixed(2)})
              </button>

              {(user.role === 'creator' || user.role === 'verified_creator' || user.role === 'admin') && (
                <button
                  id="nav-studio"
                  onClick={() => onChangeTab('studio')}
                  className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 ${
                    currentTab === 'studio' ? 'bg-emerald-600 text-white shadow' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" /> Creator Studio
                </button>
              )}

              {user.role === 'admin' && (
                <button
                  id="nav-admin"
                  onClick={() => onChangeTab('admin')}
                  className={`px-4 py-1.5 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 ${
                    currentTab === 'admin' ? 'bg-amber-500 text-slate-950 shadow' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Shield className="w-3.5 h-3.5" /> Admin Panel
                </button>
              )}
            </div>
          )}

          {/* Right user profile states */}
          <div className="flex items-center gap-3">
            
            {/* Install & App Store Guide Trigger */}
            <button
              id="navbar-install-guide"
              onClick={onOpenAppStoreGuide}
              className="p-1.5 px-3 bg-slate-800 hover:bg-slate-700/80 transition-all rounded-lg border border-slate-700 text-slate-400 hover:text-white flex items-center gap-1.5 text-xs font-bold cursor-pointer"
              title="Install Mobile App & App Store Guide"
            >
              <Smartphone className="w-3.5 h-3.5 text-emerald-400" />
              <span className="hidden sm:inline">App Store</span>
            </button>

            {/* Share App Link Trigger */}
            <button
              id="navbar-share-trigger"
              onClick={() => {
                setShowShareModal(true);
                setCopySuccess(false);
              }}
              className="p-1.5 px-2.5 bg-slate-800 hover:bg-slate-700/80 transition-all rounded-lg border border-slate-700 text-slate-400 hover:text-white flex items-center gap-1.5 text-xs font-bold cursor-pointer"
              title="Share App Links"
            >
              <Share2 className="w-3.5 h-3.5 text-teal-400" />
              <span className="hidden sm:inline">Share</span>
            </button>

          {user ? (
            <div className="flex items-center gap-3">
              
              {/* Wallet quick indicator (Mobile/Compact) */}
              <div 
                onClick={() => onChangeTab('wallet')}
                className="cursor-pointer bg-slate-800 hover:bg-slate-700/80 transition-colors py-1.5 px-3 rounded-lg border border-slate-700 flex items-center gap-1.5 text-xs font-mono font-bold"
              >
                <Coins className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-emerald-400">${balance.toFixed(2)}</span>
              </div>

              {/* Notification bubble */}
              <div className="relative">
                <button
                  id="navbar-notification-trigger"
                  onClick={() => setShowNotifications(!showNotifications)}
                  className="p-2 rounded-lg hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-white transition-colors relative"
                >
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[9px] font-bold flex items-center justify-center animate-pulse">
                      {unreadCount}
                    </span>
                  )}
                </button>

                {/* Notification Dropdown list */}
                {showNotifications && (
                  <div className="absolute right-0 mt-2 w-80 bg-white border border-slate-100 rounded-2xl shadow-xl z-50 text-slate-800 py-3 px-4 space-y-2 max-h-96 overflow-y-auto">
                    <div className="flex items-center justify-between border-b border-slate-50 pb-2">
                      <span className="text-xs font-extrabold uppercase text-slate-400">System Notifications</span>
                      <span className="text-[10px] bg-slate-100 text-slate-600 px-1.5 rounded font-bold">{unreadCount} unread</span>
                    </div>

                    {notifications.length === 0 ? (
                      <p className="text-xs text-slate-400 text-center py-6 font-medium">No system notifications found.</p>
                    ) : (
                      <div className="space-y-2 divide-y divide-slate-50">
                        {notifications.map(n => (
                          <div 
                            key={n.id} 
                            onClick={() => {
                              handleMarkRead(n.id);
                              n.isRead = true;
                              setShowNotifications(false);
                            }}
                            className={`pt-2 cursor-pointer hover:bg-slate-50 p-1.5 rounded-lg transition-colors ${!n.isRead ? 'bg-emerald-50/50' : ''}`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-slate-800 flex items-center gap-1">
                                <CheckCircle className="w-3 h-3 text-emerald-600" /> {n.title}
                              </span>
                              <span className="text-[9px] text-slate-400 font-mono">
                                {new Date(n.createdAt).toLocaleDateString()}
                              </span>
                            </div>
                            <p className="text-[10px] text-slate-500 mt-0.5 leading-normal">{n.message}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* User Avatar & name (Clickable to open profile settings) */}
              <button 
                id="navbar-profile-trigger"
                onClick={() => onChangeTab('profile')}
                className={`hidden sm:flex items-center gap-2 p-1.5 px-3 rounded-xl border text-left transition-all cursor-pointer ${
                  currentTab === 'profile' 
                    ? 'bg-emerald-600/20 border-emerald-500/50' 
                    : 'bg-slate-800/60 hover:bg-slate-800 border-slate-800/80 hover:border-slate-700/80'
                }`}
              >
                <div className="text-right">
                  <span className="text-xs font-black text-white block">@{user.username}</span>
                  <span className="text-[9px] text-emerald-400 font-bold block uppercase tracking-wider">{user.role.replace('_', ' ')}</span>
                </div>
                <img 
                  src={user.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100'} 
                  alt={user.displayName} 
                  className="w-7 h-7 rounded-lg border border-slate-700 object-cover"
                />
              </button>

              {/* Logout */}
              <button
                id="navbar-logout"
                onClick={onLogout}
                className="p-2 hover:bg-rose-500/10 text-slate-400 hover:text-rose-400 rounded-lg transition-colors"
                title="Logout Account"
              >
                <LogOut className="w-4 h-4" />
              </button>

            </div>
          ) : (
            <button
              id="navbar-auth-trigger"
              onClick={onOpenAuth}
              className="py-1.5 px-4 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg shadow-md transition-all active:scale-95"
            >
              Sign In / Register
            </button>
          )}
        </div>

      </div>

      {/* Dynamic Mobile Navigation Row */}
        {user && (
          <div className="md:hidden flex items-center gap-1.5 bg-slate-800/40 p-1 rounded-xl border border-slate-800/60 overflow-x-auto mt-2.5 scrollbar-none">
            <button
              id="mobile-nav-marketplace"
              onClick={() => onChangeTab('marketplace')}
              className={`flex-1 py-1.5 text-[11px] font-bold rounded-lg text-center whitespace-nowrap transition-all ${
                currentTab === 'marketplace' ? 'bg-emerald-600 text-white shadow-sm font-black' : 'text-slate-400 hover:text-white'
              }`}
            >
              Marketplace
            </button>

            <button
              id="mobile-nav-wallet"
              onClick={() => onChangeTab('wallet')}
              className={`flex-1 py-1.5 text-[11px] font-bold rounded-lg text-center whitespace-nowrap transition-all flex items-center justify-center gap-1 ${
                currentTab === 'wallet' ? 'bg-emerald-600 text-white shadow-sm font-black' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Wallet className="w-3 h-3" /> Wallet (${balance.toFixed(1)})
            </button>

            {(user.role === 'creator' || user.role === 'verified_creator' || user.role === 'admin') && (
              <button
                id="mobile-nav-studio"
                onClick={() => onChangeTab('studio')}
                className={`flex-1 py-1.5 text-[11px] font-bold rounded-lg text-center whitespace-nowrap transition-all flex items-center justify-center gap-1 ${
                  currentTab === 'studio' ? 'bg-emerald-600 text-white shadow-sm font-black' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Sparkles className="w-3 h-3" /> Studio
              </button>
            )}

            {user.role === 'admin' && (
              <button
                id="mobile-nav-admin"
                onClick={() => onChangeTab('admin')}
                className={`flex-1 py-1.5 text-[11px] font-bold rounded-lg text-center whitespace-nowrap transition-all flex items-center justify-center gap-1 ${
                  currentTab === 'admin' ? 'bg-amber-500 text-slate-950 shadow-sm font-black' : 'text-slate-400 hover:text-white'
                }`}
              >
                <Shield className="w-3 h-3" /> Admin
              </button>
            )}

            <button
              id="mobile-nav-profile"
              onClick={() => onChangeTab('profile')}
              className={`flex-1 py-1.5 text-[11px] font-bold rounded-lg text-center whitespace-nowrap transition-all flex items-center justify-center gap-1 ${
                currentTab === 'profile' ? 'bg-emerald-600 text-white shadow-sm font-black' : 'text-slate-400 hover:text-white'
              }`}
            >
              <UserCircle className="w-3 h-3" /> Profile
            </button>
          </div>
        )}

        {/* Share App Link Modal Overlay */}
        {showShareModal && (
          <div className="fixed inset-0 bg-slate-900/90 backdrop-blur-md z-50 flex items-center justify-center p-4">
            <div className="bg-slate-950 border border-slate-800 text-white rounded-3xl p-6 max-w-sm w-full shadow-2xl relative overflow-hidden flex flex-col">
              
              <button 
                onClick={() => setShowShareModal(false)}
                className="absolute top-4 right-4 text-slate-400 hover:text-white transition-colors"
              >
                ✕
              </button>

              <div className="space-y-4 pt-2 text-center">
                <div className="flex justify-center">
                  <span className="p-3 bg-teal-500/10 text-teal-400 rounded-full border border-teal-500/20">
                    <Share2 className="w-8 h-8" />
                  </span>
                </div>
                <div>
                  <h3 className="text-md font-bold text-white tracking-tight">Share Musika Economy</h3>
                  <p className="text-xs text-slate-400 mt-1 leading-normal">
                    Help grow the ultimate Zimbabwean digital music, beats, and license ledger. Invite creators and buyers alike!
                  </p>
                </div>

                <div className="space-y-3 text-left">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      readOnly
                      value={window.location.origin}
                      className="flex-1 bg-slate-900 border border-slate-800 text-slate-300 font-mono text-[10px] rounded-xl p-2.5 outline-none select-all"
                    />
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(window.location.origin);
                        setCopySuccess(true);
                        setTimeout(() => setCopySuccess(false), 2000);
                      }}
                      className="p-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl transition-colors flex items-center justify-center cursor-pointer"
                      title="Copy URL"
                    >
                      {copySuccess ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    </button>
                  </div>
                  {copySuccess && (
                    <p className="text-[10px] text-emerald-400 font-semibold text-center">
                      ✓ Link copied to clipboard!
                    </p>
                  )}

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <a
                      href={`https://wa.me/?text=Check%20out%20Musika%20Economy%2C%20the%20premium%20Zimbabwean%20digital%20music%20and%20license%20platform%21%20Stream%20free%20riddims%2C%20payout%20via%20EcoCash%20and%20InnBucks%3A%20${encodeURIComponent(window.location.origin)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="py-2 px-3 bg-[#25D366]/10 border border-[#25D366]/20 text-[#25D366] hover:bg-[#25D366]/20 rounded-xl text-center text-xs font-bold transition-all flex items-center justify-center gap-1.5"
                    >
                      WhatsApp
                    </a>
                    <a
                      href={`https://twitter.com/intent/tweet?text=Check%20out%20Musika%20Economy%2C%20the%20premium%20Zimbabwean%20digital%20music%20and%20license%20platform%21%20Secure%20wallets%20and%20payouts%3A%20${encodeURIComponent(window.location.origin)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="py-2 px-3 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-white rounded-xl text-center text-xs font-bold transition-all flex items-center justify-center gap-1.5"
                    >
                      Twitter / X
                    </a>
                  </div>
                </div>

                <button
                  onClick={() => setShowShareModal(false)}
                  className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-950 font-bold text-xs rounded-xl transition-colors uppercase tracking-wider"
                >
                  Close
                </button>
              </div>

            </div>
          </div>
        )}

      </div>
    </nav>
  );
}
