import React, { useState, useEffect } from 'react';
import { 
  Search, ShieldAlert, Sparkles, Smartphone, Award,
  Lock, UserPlus, Info, Compass, HelpCircle, ArrowRight, Coins, Music
} from 'lucide-react';

import { User, Product, Category, SystemNotification, WalletTransaction } from './types';
import Navbar from './components/Navbar';
import ProductCard from './components/ProductCard';
import ProductDetail from './components/ProductDetail';
import WalletPortal from './components/WalletPortal';
import CreatorStudio from './components/CreatorStudio';
import AdminPanel from './components/AdminPanel';
import AudioPlayer from './components/AudioPlayer';
import AppStoreGuide from './components/AppStoreGuide';
import UserProfile from './components/UserProfile';
import ArtistProfile from './components/ArtistProfile';

export default function App() {
  // Session states
  const [token, setToken] = useState<string | null>(localStorage.getItem('musika_token'));
  const [user, setUser] = useState<User | null>(null);
  const [balance, setBalance] = useState<number>(0);
  const [notifications, setNotifications] = useState<SystemNotification[]>([]);
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  
  // Data lists states
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  
  // Filtering & Search states
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  // Tab state
  const [currentTab, setCurrentTab] = useState<'marketplace' | 'wallet' | 'studio' | 'admin' | 'profile'>('marketplace');

  // Modal / Detail states
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [selectedArtistId, setSelectedArtistId] = useState<string | null>(null);
  const [currentTrack, setCurrentTrack] = useState<Product | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  // PWA Install Prompt & App Store states
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showAppStoreGuide, setShowAppStoreGuide] = useState(false);

  useEffect(() => {
    const handleBeforeInstall = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
  }, []);

  // Auth Overlay states
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authTab, setAuthTab] = useState<'login' | 'register' | 'admin'>('login');
  
  // Auth Form states
  const [loginPhone, setLoginPhone] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regDisplayName, setRegDisplayName] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regRole, setRegRole] = useState<'customer' | 'creator'>('customer');
  const [authError, setAuthError] = useState('');

  // Fetch products and categories
  const fetchMarketplaceData = async () => {
    try {
      let url = '/api/products';
      const params = [];
      if (searchQuery) params.push(`q=${encodeURIComponent(searchQuery)}`);
      if (selectedCategory) params.push(`category=${encodeURIComponent(selectedCategory)}`);
      if (params.length > 0) {
        url += `?${params.join('&')}`;
      }

      const [prodRes, catsRes] = await Promise.all([
        fetch(url),
        fetch('/api/categories')
      ]);

      if (prodRes.ok) setProducts(await prodRes.json());
      if (catsRes.ok) setCategories(await catsRes.json());
    } catch (err) {
      console.error('Failed to load marketplace feeds:', err);
    }
  };

  // Fetch current user details (balance, notifications)
  const fetchMe = async () => {
    if (!token) return;
    try {
      const response = await fetch('/api/auth/me', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (response.ok) {
        const data = await response.json();
        setUser(data.user);
        setBalance(data.walletBalance);
        setNotifications(data.notifications || []);
        setTransactions(data.transactions || []);
      } else {
        // Stale token
        handleLogout();
      }
    } catch (err) {
      console.error('Me endpoint error:', err);
    }
  };

  useEffect(() => {
    fetchMarketplaceData();
  }, [searchQuery, selectedCategory]);

  useEffect(() => {
    if (token) {
      fetchMe();
    }
  }, [token]);

  // Handle share link direct queries (e.g., ?product=p-12345)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const prodParam = params.get('product') || params.get('p');
    if (prodParam) {
      setSelectedProductId(prodParam);
      setCurrentTab('marketplace');
    }
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('musika_token');
    setToken(null);
    setUser(null);
    setBalance(0);
    setNotifications([]);
    setTransactions([]);
    setCurrentTab('marketplace');
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: loginPhone, password: loginPassword })
      });
      const data = await response.json();
      if (response.ok) {
        localStorage.setItem('musika_token', data.token);
        setToken(data.token);
        setShowAuthModal(false);
        // Clear inputs
        setLoginPhone('');
        setLoginPassword('');
      } else {
        setAuthError(data.error || 'Authentication failed.');
      }
    } catch (err) {
      setAuthError('Connection error.');
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: regPhone,
          username: regUsername,
          displayName: regDisplayName,
          password: regPassword,
          role: regRole
        })
      });
      const data = await response.json();
      if (response.ok) {
        localStorage.setItem('musika_token', data.token);
        setToken(data.token);
        setShowAuthModal(false);
        // Clear inputs
        setRegPhone('');
        setRegUsername('');
        setRegDisplayName('');
        setRegPassword('');
      } else {
        setAuthError(data.error || 'Registration failed.');
      }
    } catch (err) {
      setAuthError('Connection error.');
    }
  };

  // Switch to preset demo account helper
  const handleQuickLogin = (phone: string, pass: string) => {
    setLoginPhone(phone);
    setLoginPassword(pass);
    setAuthTab('login');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between font-sans text-slate-900 pb-24">
      
      {/* Navbar Integration */}
      <Navbar
        user={user}
        balance={balance}
        notifications={notifications}
        currentTab={currentTab}
        onChangeTab={setCurrentTab}
        onLogout={handleLogout}
        onOpenAuth={() => {
          setAuthError('');
          setAuthTab('login');
          setShowAuthModal(true);
        }}
        token={token}
        onOpenAppStoreGuide={() => setShowAppStoreGuide(true)}
      />

      {/* Main Content Areas */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6">
        
        {/* VIEW 1: MARKETPLACE HOME */}
        {currentTab === 'marketplace' && (
          <div className="space-y-6">
            
            {/* Header Banner */}
            <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-teal-950 text-white rounded-3xl p-6 md:p-8 flex flex-col md:flex-row items-center justify-between gap-6 shadow-md relative overflow-hidden">
              <div className="space-y-3 z-10 max-w-xl">
                <span className="px-2.5 py-1 text-[10px] font-black uppercase bg-emerald-500 text-slate-950 rounded-full tracking-widest shadow">
                  Zimbabwe Creator Hub
                </span>
                <h1 className="text-2xl md:text-3xl font-black tracking-tight leading-tight">
                  Support Zim Art. Receive Automatic Royalties.
                </h1>
                <p className="text-xs text-slate-300 leading-relaxed font-medium">
                  Upload and trade high-quality tracks, beats, PDFs, cookbooks, and templates. Built-in instant wallet ledger with server-side splits guarantees fast, secured payouts.
                </p>
                
                {/* Visual quick demo pointer */}
                {!user && (
                  <button 
                    onClick={() => {
                      setAuthError('');
                      setAuthTab('login');
                      setShowAuthModal(true);
                    }}
                    className="mt-2 py-2 px-4 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs rounded-xl flex items-center gap-1 shadow-md transition-transform active:scale-95"
                  >
                    Enter Platform Demo <ArrowRight className="w-4 h-4" />
                  </button>
                )}
              </div>
              <div className="relative flex-shrink-0 flex items-center justify-center">
                <Compass className="w-32 h-32 text-emerald-400/20 absolute animate-spin" style={{ animationDuration: '40s' }} />
                <Award className="w-20 h-20 text-emerald-400 z-10 filter drop-shadow" />
              </div>
            </div>

            {/* Search & Categories Bar */}
            <div className="flex flex-col md:flex-row items-center justify-between gap-4">
              
              {/* Search Bar */}
              <div className="relative w-full md:w-80">
                <span className="absolute left-3 top-2.5 text-slate-400">
                  <Search className="w-4 h-4" />
                </span>
                <input
                  type="text"
                  placeholder="Search titles, creators, tags..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full text-xs border border-slate-200 bg-white rounded-xl p-2.5 pl-9 shadow-sm focus:border-emerald-500 outline-none"
                />
              </div>

              {/* Horizontal Category pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto p-1 bg-slate-100 rounded-xl max-w-full">
                <button
                  id="category-pill-all"
                  onClick={() => setSelectedCategory(null)}
                  className={`px-3.5 py-1.5 text-xs font-bold rounded-lg whitespace-nowrap transition-all ${
                    selectedCategory === null ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  All Categories
                </button>
                {categories.map(cat => (
                  <button
                    id={`category-pill-${cat.id}`}
                    key={cat.id}
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`px-3.5 py-1.5 text-xs font-bold rounded-lg whitespace-nowrap transition-all ${
                      selectedCategory === cat.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>

            </div>

            {/* Product Grid Feed */}
            {products.length === 0 ? (
              <div className="text-center py-16 bg-white rounded-2xl border border-slate-100 shadow-sm">
                <Info className="w-10 h-10 text-slate-300 mx-auto" />
                <p className="text-sm text-slate-500 font-medium mt-3">No matching marketplace listings found.</p>
                <p className="text-xs text-slate-400 mt-1">Try resetting search or filters, or log in as creator to publish a new one.</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
                {products.map(p => (
                  <ProductCard
                    key={p.id}
                    product={p}
                    isPlaying={currentTrack?.id === p.id && isPlaying}
                    onSelect={(p) => setSelectedProductId(p.id)}
                    onPlayPreview={(p) => {
                      setCurrentTrack(p);
                      setIsPlaying(true);
                    }}
                    onViewArtist={setSelectedArtistId}
                  />
                ))}
              </div>
            )}

          </div>
        )}

        {/* VIEW 2: MY WALLET */}
        {currentTab === 'wallet' && token && (
          <div className="space-y-6">
            <div className="flex items-center gap-1.5">
              <span className="p-2 rounded bg-emerald-50 text-emerald-600">
                <Coins className="w-5 h-5" />
              </span>
              <div>
                <h2 className="text-md font-bold text-slate-800">My Musika Wallet Dashboard</h2>
                <p className="text-[10px] text-slate-400">Trace your verified ledger transactions and cashout balances.</p>
              </div>
            </div>
            
            <WalletPortal
              balance={balance}
              transactions={transactions}
              userRole={user?.role || 'customer'}
              isVerified={user?.isVerified || false}
              onRefreshData={fetchMe}
              token={token}
              user={user}
            />
          </div>
        )}

        {/* VIEW 3: CREATOR STUDIO */}
        {currentTab === 'studio' && token && user && (
          <div className="space-y-6">
            <div className="flex items-center gap-1.5">
              <span className="p-2 rounded bg-emerald-50 text-emerald-600">
                <Sparkles className="w-5 h-5" />
              </span>
              <div>
                <h2 className="text-md font-bold text-slate-800">Digital Creator Studio</h2>
                <p className="text-[10px] text-slate-400">Publish digital assets and monitor automated royalty distributions.</p>
              </div>
            </div>

            <CreatorStudio
              token={token}
              userId={user.id}
              username={user.username}
              onRefreshData={() => {
                fetchMe();
                fetchMarketplaceData();
              }}
              onViewProduct={(productId) => {
                setCurrentTab('marketplace');
                setSelectedProductId(productId);
              }}
            />
          </div>
        )}

        {/* VIEW 4: ADMIN CONTROL PANEL */}
        {currentTab === 'admin' && token && user?.role === 'admin' && (
          <div className="space-y-6">
            <div className="flex items-center gap-1.5">
              <span className="p-2 rounded bg-amber-500 text-slate-950">
                <Award className="w-5 h-5" />
              </span>
              <div>
                <h2 className="text-md font-bold text-slate-800">Platform Operations Panel</h2>
                <p className="text-[10px] text-slate-400">Manage fees, verification requests, system settings, and audit logs.</p>
              </div>
            </div>

            <AdminPanel
              token={token}
              onRefreshData={fetchMe}
            />
          </div>
        )}

        {/* VIEW 5: USER PROFILE & SETTINGS */}
        {currentTab === 'profile' && token && user && (
          <UserProfile
            token={token}
            user={user}
            balance={balance}
            onRefreshData={fetchMe}
            onChangeTab={setCurrentTab}
            onLogout={handleLogout}
            onPlayStream={(track) => {
              setCurrentTrack(track);
              setIsPlaying(true);
            }}
          />
        )}

      </main>

      {/* Floating Bottom Media Player */}
      <AudioPlayer
        currentTrack={currentTrack}
        isPlaying={isPlaying}
        onTogglePlay={setIsPlaying}
        token={token}
        user={user}
        onBuyClick={(track) => setSelectedProductId(track.id)}
      />

      {/* PRODUCT SPECIFIC DETAIL VIEW OVERLAY */}
      {selectedProductId && (
        <ProductDetail
          productId={selectedProductId}
          token={token}
          onClose={() => setSelectedProductId(null)}
          onPlayStream={(p) => {
            setCurrentTrack(p);
            setIsPlaying(true);
          }}
          onRefreshData={() => {
            fetchMe();
            fetchMarketplaceData();
          }}
          currentUserId={user?.id || null}
          currentUserBalance={balance}
          onViewArtist={setSelectedArtistId}
        />
      )}

      {/* ARTIST SPECIFIC PROFILE OVERLAY */}
      {selectedArtistId && (
        <ArtistProfile
          artistId={selectedArtistId}
          token={token || ''}
          currentUserId={user?.id}
          onClose={() => setSelectedArtistId(null)}
          onSelectProduct={(id) => {
            setSelectedProductId(id);
            setSelectedArtistId(null);
          }}
          currentTrackId={currentTrack?.id}
          isPlaying={isPlaying}
          onPlayPreview={(p) => {
            setCurrentTrack(p);
            setIsPlaying(true);
          }}
        />
      )}

      {/* AUTHENTICATION OVERLAY MODAL */}
      {showAuthModal && (
        <div id="auth-modal-backdrop" className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div id="auth-modal-card" className={`rounded-3xl w-full max-w-md shadow-2xl overflow-hidden border transition-all duration-300 ${
            authTab === 'admin' ? 'bg-slate-950 border-slate-800' : 'bg-white border-slate-100'
          }`}>
            
            {/* Header branding */}
            <div className={`p-6 text-center space-y-2 relative transition-colors ${
              authTab === 'admin' ? 'bg-slate-900 text-amber-500' : 'bg-slate-900 text-white'
            }`}>
              <button
                id="auth-close"
                onClick={() => setShowAuthModal(false)}
                className="absolute top-4 right-4 text-slate-400 hover:text-white transition-colors text-xs font-bold"
              >
                ✕ Close
              </button>

              <span className={`p-2.5 rounded-xl inline-block shadow-lg ${
                authTab === 'admin' ? 'bg-amber-500 text-slate-950' : 'bg-emerald-500 text-slate-950'
              }`}>
                <Music className="w-6 h-6" />
              </span>
              <h3 className="text-md font-black">
                {authTab === 'admin' ? 'Musika Platform Security Gateway' : 'Welcome to Musika Economy'}
              </h3>
              <p className="text-[10px] text-slate-400">
                {authTab === 'admin' 
                  ? 'Authorized Administrative Personnel and Security Officers Only.' 
                  : 'Secure Mobile Music & Beats Authentication Portal for Zimbabwe.'}
              </p>
            </div>

            {/* Quick Demo Switcher Help Block - HIDE completely for Admin tab */}
            {authTab !== 'admin' && (
              <div className="bg-slate-50 border-b border-slate-100 p-4 space-y-2 text-xs">
                <div className="flex items-center gap-1 text-slate-700 font-bold">
                  <Info className="w-4 h-4 text-emerald-600" />
                  <span>One-Click Demo PWA Accounts</span>
                </div>
                <p className="text-[10px] text-slate-500 leading-relaxed">
                  Version 1.0 contains fully functional pre-seeded database ledgers. Click an account below to test features instantly:
                </p>
                
                <div className="flex flex-col gap-1.5 mt-2">
                  <button
                    id="demo-login-customer"
                    type="button"
                    onClick={() => handleQuickLogin('+263775555555', 'mufaro123')}
                    className="w-full text-left py-1.5 px-2.5 bg-white border border-slate-200 hover:border-emerald-500 rounded-lg text-[10px] font-semibold flex justify-between items-center"
                  >
                    <span>Customer (Mufaro) — Buy, rate, stream</span>
                    <strong className="text-emerald-600 font-mono">$150.00</strong>
                  </button>
                  
                  <button
                    id="demo-login-creator"
                    type="button"
                    onClick={() => handleQuickLogin('+263772222222', 'tamy123')}
                    className="w-full text-left py-1.5 px-2.5 bg-white border border-slate-200 hover:border-emerald-500 rounded-lg text-[10px] font-semibold flex justify-between items-center"
                  >
                    <span>Superstar (Tamy Moyo) — Upload & Splits</span>
                    <strong className="text-slate-500">Star Badge</strong>
                  </button>
                </div>
              </div>
            )}

            {/* Tabs Selector - HIDE completely for Admin tab */}
            {authTab !== 'admin' ? (
              <div className="flex border-b border-slate-100 text-xs font-bold text-slate-500">
                <button
                  id="auth-tab-login"
                  onClick={() => setAuthTab('login')}
                  className={`flex-1 py-3 text-center transition-all ${
                    authTab === 'login' ? 'border-b-2 border-emerald-600 text-slate-900 bg-slate-50/50' : 'hover:text-slate-900'
                  }`}
                >
                  Sign In
                </button>
                <button
                  id="auth-tab-register"
                  onClick={() => setAuthTab('register')}
                  className={`flex-1 py-3 text-center transition-all ${
                    authTab === 'register' ? 'border-b-2 border-emerald-600 text-slate-900 bg-slate-50/50' : 'hover:text-slate-900'
                  }`}
                >
                  Register Account
                </button>
              </div>
            ) : (
              <div className="bg-slate-900/50 py-2.5 px-6 border-b border-slate-800 flex items-center justify-between text-[10px] font-extrabold tracking-widest text-amber-500 font-mono uppercase">
                <span>🛡️ Control Center Node</span>
                <span className="animate-pulse text-emerald-400">● Secure connection</span>
              </div>
            )}

            {/* Auth forms */}
            <div className="p-6">
              
              {/* Admin login Form */}
              {authTab === 'admin' && (
                <form onSubmit={handleLoginSubmit} className="space-y-4">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1 font-mono">Platform Admin Phone</label>
                    <div className="relative">
                      <span className="absolute left-3 top-2.5 text-slate-500">
                        <Smartphone className="w-4 h-4" />
                      </span>
                      <input
                        type="text"
                        placeholder="Enter authorized phone"
                        value={loginPhone}
                        onChange={(e) => setLoginPhone(e.target.value)}
                        className="w-full text-xs bg-slate-900 border border-slate-800 text-white rounded-lg p-2.5 pl-9 focus:border-amber-500 outline-none font-mono"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1 font-mono">Operations Key Passphrase</label>
                    <div className="relative">
                      <span className="absolute left-3 top-2.5 text-slate-500">
                        <Lock className="w-4 h-4" />
                      </span>
                      <input
                        type="password"
                        placeholder="••••••••"
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        className="w-full text-xs bg-slate-900 border border-slate-800 text-white rounded-lg p-2.5 pl-9 focus:border-amber-500 outline-none"
                        required
                      />
                    </div>
                  </div>

                  {authError && (
                    <div className="p-3 bg-rose-950/40 text-rose-300 border border-rose-900/40 text-xs font-semibold rounded-lg flex items-center gap-1.5">
                      <ShieldAlert className="w-4 h-4" /> {authError}
                    </div>
                  )}

                  <button
                    id="admin-login-submit"
                    type="submit"
                    className="w-full py-2.5 bg-amber-600 hover:bg-amber-500 text-slate-950 font-black text-xs uppercase tracking-wider rounded-lg shadow-lg transition-colors cursor-pointer"
                  >
                    Establish Secure Session Token
                  </button>
                </form>
              )}

              {/* Login Form */}
              {authTab === 'login' && (
                <form onSubmit={handleLoginSubmit} className="space-y-4">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Mobile Phone Number</label>
                    <div className="relative">
                      <span className="absolute left-3 top-2.5 text-slate-400">
                        <Smartphone className="w-4 h-4" />
                      </span>
                      <input
                        type="text"
                        placeholder="+263775555555"
                        value={loginPhone}
                        onChange={(e) => setLoginPhone(e.target.value)}
                        className="w-full text-xs border border-slate-200 rounded-lg p-2.5 pl-9 focus:border-emerald-500 outline-none font-mono"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Password</label>
                    <div className="relative">
                      <span className="absolute left-3 top-2.5 text-slate-400">
                        <Lock className="w-4 h-4" />
                      </span>
                      <input
                        type="password"
                        placeholder="••••••••"
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        className="w-full text-xs border border-slate-200 rounded-lg p-2.5 pl-9 focus:border-emerald-500 outline-none"
                        required
                      />
                    </div>
                  </div>

                  {authError && (
                    <div className="p-3 bg-rose-50 text-rose-800 text-xs font-semibold rounded-lg flex items-center gap-1.5">
                      <ShieldAlert className="w-4 h-4" /> {authError}
                    </div>
                  )}

                  <button
                    id="auth-login-submit"
                    type="submit"
                    className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm rounded-lg shadow transition-colors"
                  >
                    Authenticate Secure Account
                  </button>
                </form>
              )}

              {/* Register Form */}
              {authTab === 'register' && (
                <form onSubmit={handleRegisterSubmit} className="space-y-4">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Mobile Phone Number</label>
                    <div className="relative">
                      <span className="absolute left-3 top-2.5 text-slate-400">
                        <Smartphone className="w-4 h-4" />
                      </span>
                      <input
                        type="text"
                        placeholder="+263770000000"
                        value={regPhone}
                        onChange={(e) => setRegPhone(e.target.value)}
                        className="w-full text-xs border border-slate-200 rounded-lg p-2.5 pl-9 focus:border-emerald-500 outline-none font-mono"
                        required
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Username</label>
                      <input
                        type="text"
                        placeholder="zim_artist"
                        value={regUsername}
                        onChange={(e) => setRegUsername(e.target.value)}
                        className="w-full text-xs border border-slate-200 rounded-lg p-2.5 focus:border-emerald-500 outline-none font-mono"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Display Name</label>
                      <input
                        type="text"
                        placeholder="Star Name"
                        value={regDisplayName}
                        onChange={(e) => setRegDisplayName(e.target.value)}
                        className="w-full text-xs border border-slate-200 rounded-lg p-2.5 focus:border-emerald-500 outline-none"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Password</label>
                    <div className="relative">
                      <span className="absolute left-3 top-2.5 text-slate-400">
                        <Lock className="w-4 h-4" />
                      </span>
                      <input
                        type="password"
                        placeholder="Create strong password"
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        className="w-full text-xs border border-slate-200 rounded-lg p-2.5 pl-9 focus:border-emerald-500 outline-none"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Initial Profile Type</label>
                    <select
                      value={regRole}
                      onChange={(e) => setRegRole(e.target.value as any)}
                      className="w-full text-xs border border-slate-200 bg-white rounded-lg p-2.5 focus:border-emerald-500 outline-none font-bold"
                    >
                      <option value="customer">Customer Portfolio (Buy & Stream digital content)</option>
                      <option value="creator">Creator Studio (Publish music, beats & configure splits)</option>
                    </select>
                  </div>

                  {authError && (
                    <div className="p-3 bg-rose-50 text-rose-800 text-xs font-semibold rounded-lg flex items-center gap-1.5">
                      <ShieldAlert className="w-4 h-4" /> {authError}
                    </div>
                  )}

                  <button
                    id="auth-register-submit"
                    type="submit"
                    className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm rounded-lg shadow transition-colors"
                  >
                    <UserPlus className="w-4 h-4 text-emerald-400 inline mr-1" /> Create Secure Wallet Portfolio
                  </button>
                </form>
              )}

            </div>

            {/* Admin Gateway Access Footer Link */}
            <div className={`p-4 border-t text-center flex items-center justify-center transition-colors ${
              authTab === 'admin' ? 'bg-slate-900/40 border-slate-850' : 'bg-slate-50 border-slate-100'
            }`}>
              {authTab !== 'admin' ? (
                <button
                  id="open-admin-gateway"
                  type="button"
                  onClick={() => {
                    setAuthError('');
                    setAuthTab('admin');
                  }}
                  className="text-[10px] text-slate-500 hover:text-emerald-600 font-extrabold tracking-wider uppercase flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  🛡️ Access Private Operations Gateway
                </button>
              ) : (
                <button
                  id="close-admin-gateway"
                  type="button"
                  onClick={() => {
                    setAuthError('');
                    setAuthTab('login');
                  }}
                  className="text-[10px] text-slate-400 hover:text-amber-500 font-extrabold tracking-wider uppercase flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  ← Return to Public Account Portal
                </button>
              )}
            </div>

          </div>
        </div>
      )}

      {showAppStoreGuide && (
        <AppStoreGuide
          onClose={() => setShowAppStoreGuide(false)}
          deferredPrompt={deferredPrompt}
          onInstallSuccess={() => {
            setDeferredPrompt(null);
            setShowAppStoreGuide(false);
          }}
        />
      )}

    </div>
  );
}
