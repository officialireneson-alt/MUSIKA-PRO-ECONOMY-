import React, { useState, useEffect } from 'react';
import { 
  X, ShieldCheck, Users, Music, Play, Pause, Download, Eye, 
  Award, Sparkles, MessageSquare, Star, ArrowLeft, Heart, Globe
} from 'lucide-react';
import { Product, User } from '../types';

interface ArtistProfileProps {
  artistId: string;
  token: string;
  currentUserId?: string;
  onClose: () => void;
  onSelectProduct: (productId: string) => void;
  currentTrackId?: string;
  isPlaying?: boolean;
  onPlayPreview?: (product: Product) => void;
}

export default function ArtistProfile({
  artistId,
  token,
  currentUserId,
  onClose,
  onSelectProduct,
  currentTrackId,
  isPlaying,
  onPlayPreview
}: ArtistProfileProps) {
  const [loading, setLoading] = useState(true);
  const [artist, setArtist] = useState<User | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [isFollowing, setIsFollowing] = useState(false);
  const [followersCount, setFollowersCount] = useState(0);
  const [followLoading, setFollowLoading] = useState(false);
  const [chatSuccessMessage, setChatSuccessMessage] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [shelfMode, setShelfMode] = useState<'grouped' | 'ungrouped'>('grouped');

  const fetchArtistDetails = async () => {
    setLoading(true);
    try {
      const headers: HeadersInit = {};
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
      const res = await fetch(`/api/creators/${artistId}`, { headers });
      if (res.ok) {
        const data = await res.json();
        setArtist(data.creator);
        setProducts(data.products || []);
        setStats(data.stats);
        setIsFollowing(data.isFollowing);
        setFollowersCount(data.stats?.followersCount || 0);
      }
    } catch (err) {
      console.error('Failed to load artist details:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (artistId) {
      fetchArtistDetails();
    }
  }, [artistId]);

  const handleFollowToggle = async () => {
    if (!token) {
      alert('Please register or log in to follow creators.');
      return;
    }
    setFollowLoading(true);
    try {
      const res = await fetch(`/api/creators/${artistId}/follow`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (res.ok) {
        const data = await res.json();
        setIsFollowing(data.isFollowing);
        setFollowersCount(prev => data.isFollowing ? prev + 1 : Math.max(0, prev - 1));
      }
    } catch (err) {
      console.error('Follow toggle failed:', err);
    } finally {
      setFollowLoading(false);
    }
  };

  const handleInitiateChat = async () => {
    if (!token) {
      alert('Please register or log in to chat with creators.');
      return;
    }
    setChatLoading(true);
    setChatSuccessMessage('');
    try {
      const res = await fetch('/api/chat/threads', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ recipientId: artistId })
      });
      const data = await res.json();
      if (res.ok) {
        setChatSuccessMessage(`Chat connection initiated! Visit your 'Profile > Inbox Chat' to complete the handshake and begin secure messaging.`);
        setTimeout(() => setChatSuccessMessage(''), 8000);
      } else {
        alert(data.error || 'Failed to initiate chat.');
      }
    } catch (err) {
      console.error(err);
      alert('Connection error.');
    } finally {
      setChatLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="fixed inset-0 z-40 bg-slate-950/40 backdrop-blur-sm flex items-center justify-center">
        <div className="bg-white p-6 rounded-2xl shadow-xl flex items-center gap-3">
          <div className="w-6 h-6 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
          <span className="text-sm font-bold text-slate-700">Tuning into Creator Profile...</span>
        </div>
      </div>
    );
  }

  if (!artist) {
    return (
      <div className="fixed inset-0 z-40 bg-slate-950/40 backdrop-blur-sm flex items-center justify-center p-4">
        <div className="bg-white p-6 rounded-2xl shadow-xl text-center max-w-sm w-full space-y-4">
          <p className="text-sm font-bold text-slate-800">Artist Profile Not Found</p>
          <button onClick={onClose} className="w-full py-2.5 bg-slate-900 text-white font-bold text-xs rounded-xl">
            Close Page
          </button>
        </div>
      </div>
    );
  }

  // Identify Top Release Highlight (most played song)
  const topRelease = products.length > 0 
    ? [...products].sort((a, b) => (b.playCount || 0) - (a.playCount || 0))[0]
    : null;

  return (
    <div className="fixed inset-0 z-40 bg-slate-950/80 backdrop-blur-sm flex justify-end">
      <div className="bg-slate-50 w-full max-w-2xl h-full flex flex-col shadow-2xl overflow-hidden border-l border-slate-100 animate-slide-in">
        
        {/* Top Sticky Header */}
        <div className="bg-white/90 backdrop-blur-md sticky top-0 z-10 px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <button 
            onClick={onClose}
            className="p-2 hover:bg-slate-100 rounded-full text-slate-600 transition-colors flex items-center gap-1 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="text-xs font-extrabold uppercase tracking-wide">Marketplace</span>
          </button>
          
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono text-slate-400 font-bold">Artist ID: {artist.id.slice(0, 8)}</span>
            <button 
              onClick={onClose}
              className="p-1.5 bg-slate-100 hover:bg-slate-200 rounded-full text-slate-600 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Container */}
        <div className="flex-1 overflow-y-auto">
          
          {/* Cover Header Banner */}
          <div className="relative h-44 bg-slate-900 overflow-hidden">
            {artist.coverUrl ? (
              <img 
                src={artist.coverUrl} 
                alt="Artist cover" 
                className="w-full h-full object-cover opacity-80" 
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-r from-emerald-800 via-teal-900 to-slate-950 opacity-90"></div>
            )}
            
            {/* Ambient vignette */}
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 to-transparent"></div>
          </div>

          {/* Artist Core Profile details overlay */}
          <div className="px-6 -mt-16 pb-6 relative z-10 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              
              {/* Avatar and Info */}
              <div className="flex items-end gap-3.5">
                <div className="w-24 h-24 rounded-2xl bg-white p-1 shadow-md border border-slate-100 overflow-hidden flex-shrink-0">
                  {artist.avatarUrl ? (
                    <img 
                      src={artist.avatarUrl} 
                      alt={artist.displayName} 
                      className="w-full h-full object-cover rounded-xl"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="w-full h-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-black text-2xl uppercase rounded-xl">
                      {artist.displayName.charAt(0)}
                    </div>
                  )}
                </div>
                
                <div className="space-y-1 pb-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <h2 className="text-lg font-black text-slate-950 tracking-tight leading-none">
                      {artist.displayName}
                    </h2>
                    {artist.isVerified || artist.role === 'verified_creator' ? (
                      <span className="p-0.5 rounded-full bg-emerald-500 text-white flex items-center justify-center" title="Verified Musika Creator">
                        <ShieldCheck className="w-3.5 h-3.5 fill-white text-emerald-500" />
                      </span>
                    ) : null}
                  </div>
                  <p className="text-xs text-slate-500 font-mono font-bold leading-none">@{artist.username}</p>
                </div>
              </div>

              {/* Action follow buttons */}
              {currentUserId !== artist.id && (
                <div className="flex flex-col sm:items-end gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleInitiateChat}
                      disabled={chatLoading}
                      className="px-4 py-2 text-xs font-black uppercase tracking-wider rounded-xl transition-all shadow-sm flex items-center gap-1.5 cursor-pointer bg-slate-900 hover:bg-slate-800 text-white"
                    >
                      <MessageSquare className="w-3.5 h-3.5 text-emerald-400" />
                      {chatLoading ? 'Connecting...' : 'Message Creator'}
                    </button>

                    <button
                      onClick={handleFollowToggle}
                      disabled={followLoading}
                      className={`px-4 py-2 text-xs font-black uppercase tracking-wider rounded-xl transition-all shadow-sm flex items-center gap-1.5 cursor-pointer ${
                        isFollowing 
                          ? 'bg-slate-200 hover:bg-slate-300 text-slate-800' 
                          : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                      }`}
                    >
                      <Heart className={`w-3.5 h-3.5 ${isFollowing ? 'fill-rose-500 text-rose-500' : 'text-white'}`} />
                      {isFollowing ? 'Following' : 'Follow Artist'}
                    </button>
                  </div>

                  {chatSuccessMessage && (
                    <p className="text-[10px] text-emerald-800 font-extrabold bg-emerald-50 border border-emerald-100 p-2 rounded-xl max-w-xs leading-normal">
                      ✓ {chatSuccessMessage}
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Biography */}
            {artist.bio ? (
              <p className="text-xs text-slate-600 font-medium leading-relaxed bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
                {artist.bio}
              </p>
            ) : (
              <p className="text-xs italic text-slate-400 leading-relaxed bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
                No custom bio has been set yet by @{artist.username}.
              </p>
            )}

            {/* Quick Zimbabwe-centric badges */}
            <div className="flex flex-wrap gap-2 pt-1">
              <span className="text-[9px] font-bold uppercase bg-amber-100 text-amber-800 px-2.5 py-1 rounded-md">
                🇿🇼 Zimbabwe Digital Economy
              </span>
              {artist.paymentMethod && (
                <span className="text-[9px] font-bold uppercase bg-emerald-50 text-emerald-800 border border-emerald-100 px-2.5 py-1 rounded-md flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                  Accepts {artist.paymentMethod} payouts
                </span>
              )}
            </div>

            {/* Stats Dashboard */}
            <div className="grid grid-cols-4 gap-3">
              <div className="bg-white p-3 rounded-xl border border-slate-100 text-center shadow-sm">
                <span className="text-[9px] text-slate-400 font-bold uppercase block">Followers</span>
                <span className="text-md font-black text-slate-900 font-mono block mt-0.5">{followersCount}</span>
              </div>
              <div className="bg-white p-3 rounded-xl border border-slate-100 text-center shadow-sm">
                <span className="text-[9px] text-slate-400 font-bold uppercase block">Releases</span>
                <span className="text-md font-black text-slate-900 font-mono block mt-0.5">{products.length}</span>
              </div>
              <div className="bg-white p-3 rounded-xl border border-slate-100 text-center shadow-sm">
                <span className="text-[9px] text-slate-400 font-bold uppercase block">Total Plays</span>
                <span className="text-md font-black text-emerald-600 font-mono block mt-0.5">
                  {products.reduce((acc, curr) => acc + (curr.playCount || 0), 0)}
                </span>
              </div>
              <div className="bg-white p-3 rounded-xl border border-slate-100 text-center shadow-sm">
                <span className="text-[9px] text-slate-400 font-bold uppercase block">Downloads</span>
                <span className="text-md font-black text-slate-900 font-mono block mt-0.5">
                  {products.reduce((acc, curr) => acc + (curr.downloadsCount || 0), 0)}
                </span>
              </div>
            </div>

            {/* CUSTOM HIGHLIGHTS SECTION */}
            {topRelease && (
              <div className="bg-gradient-to-r from-emerald-600 to-teal-800 p-4 rounded-2xl text-white shadow-md relative overflow-hidden">
                <div className="absolute right-2 bottom-2 opacity-10">
                  <Award className="w-32 h-32" />
                </div>
                
                <div className="relative z-10 space-y-2">
                  <div className="flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-amber-300 animate-spin" />
                    <span className="text-[9px] font-black uppercase tracking-wider bg-white/20 px-2 py-0.5 rounded">
                      Artist Highlight Release
                    </span>
                  </div>
                  
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h4 className="text-sm font-black truncate">{topRelease.title}</h4>
                      <p className="text-[10px] text-emerald-100 line-clamp-1">{topRelease.description}</p>
                    </div>
                    <span className="text-sm font-black font-mono px-2.5 py-1 bg-white/10 rounded-lg">
                      {topRelease.price === 0 ? 'FREE' : `$${topRelease.price.toFixed(2)}`}
                    </span>
                  </div>

                  {/* Highlights quick mini controls */}
                  <div className="flex items-center justify-between pt-2 border-t border-white/10 text-[10px] font-mono text-emerald-100">
                    <div className="flex gap-2">
                      <span>{topRelease.playCount || 0} plays</span>
                      <span>•</span>
                      <span>{topRelease.downloadsCount || 0} downloads</span>
                    </div>

                    <div className="flex gap-2">
                      {onPlayPreview && (
                        <button
                          onClick={() => onPlayPreview(topRelease)}
                          className="px-2.5 py-1 bg-white text-emerald-800 font-black rounded-lg hover:bg-emerald-50 transition-colors cursor-pointer flex items-center gap-1"
                        >
                          {currentTrackId === topRelease.id && isPlaying ? (
                            <><Pause className="w-3 h-3" /> Stop</>
                          ) : (
                            <><Play className="w-3 h-3 fill-emerald-800" /> Play</>
                          )}
                        </button>
                      )}
                      <button
                        onClick={() => onSelectProduct(topRelease.id)}
                        className="px-2.5 py-1 bg-white/10 text-white font-bold rounded-lg hover:bg-white/20 transition-colors cursor-pointer"
                      >
                        Details
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* PRODUCTS/RELEASES FEED HEADER */}
            <div className="space-y-3.5 pt-2">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                  <Music className="w-4 h-4 text-slate-700" />
                  All Releases ({products.length})
                </h3>
                
                {/* Shelf toggle button group */}
                <div className="bg-slate-200/60 p-1 rounded-xl flex items-center gap-1 text-[9px] font-bold">
                  <button
                    id="shelf-mode-grouped"
                    type="button"
                    onClick={() => setShelfMode('grouped')}
                    className={`px-2 py-1 rounded-lg transition-all cursor-pointer ${
                      shelfMode === 'grouped' 
                        ? 'bg-slate-900 text-white shadow-sm' 
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    📂 Grouped Shelves
                  </button>
                  <button
                    id="shelf-mode-ungrouped"
                    type="button"
                    onClick={() => setShelfMode('ungrouped')}
                    className={`px-2 py-1 rounded-lg transition-all cursor-pointer ${
                      shelfMode === 'ungrouped' 
                        ? 'bg-slate-900 text-white shadow-sm' 
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    🌐 Ungrouped Feed
                  </button>
                </div>
              </div>

              {products.length === 0 ? (
                <div className="text-center py-12 bg-white rounded-2xl border border-slate-100">
                  <p className="text-xs text-slate-400 font-medium">This creator hasn't published any releases yet.</p>
                </div>
              ) : shelfMode === 'grouped' ? (
                <div className="space-y-6">
                  {[
                    {
                      id: 'beats',
                      title: '🎹 Beats & Instrumentals',
                      desc: 'Instant commercial lease and wav licenses for artists and singers.',
                      items: products.filter(p => p.category?.toLowerCase() === 'beats' || p.category?.toLowerCase() === 'beat' || p.category?.toLowerCase() === 'instrumentals')
                    },
                    {
                      id: 'singles',
                      title: '🎤 Singles & Songs',
                      desc: 'Full length vocal releases, streams, and personal listening licenses.',
                      items: products.filter(p => p.category?.toLowerCase() === 'singles' || p.category?.toLowerCase() === 'songs' || p.category?.toLowerCase() === 'vocals' || p.category?.toLowerCase() === 'singles & songs')
                    },
                    {
                      id: 'albums',
                      title: '📀 Albums & EPs',
                      desc: 'Complete projects, collections, and extended play releases.',
                      items: products.filter(p => p.category?.toLowerCase() === 'albums' || p.category?.toLowerCase() === 'eps' || p.category?.toLowerCase() === 'album' || p.category?.toLowerCase() === 'ep')
                    },
                    {
                      id: 'other',
                      title: '📦 Other Digital Releases',
                      desc: 'Sound kits, loops, vocal presets, or unclassified items.',
                      items: products.filter(p => {
                        const cat = p.category?.toLowerCase() || '';
                        return !['beats', 'beat', 'instrumentals', 'singles', 'songs', 'vocals', 'singles & songs', 'albums', 'eps', 'album', 'ep'].includes(cat);
                      })
                    }
                  ].map(shelf => {
                    if (shelf.items.length === 0) return null;
                    return (
                      <div key={shelf.id} className="space-y-2 bg-slate-100/40 p-4 rounded-2xl border border-slate-200/50">
                        <div>
                          <h4 className="text-xs font-black text-slate-900 tracking-tight">{shelf.title} ({shelf.items.length})</h4>
                          <p className="text-[9px] text-slate-400 font-medium">{shelf.desc}</p>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-4 pt-1">
                          {shelf.items.map(p => (
                            <div 
                              key={p.id}
                              className="bg-white rounded-xl border border-slate-100 overflow-hidden shadow-sm flex flex-col justify-between hover:border-slate-200 transition-all group relative"
                            >
                              <div className="aspect-square bg-slate-950 relative overflow-hidden">
                                {p.thumbnailUrl ? (
                                  <img 
                                    src={p.thumbnailUrl} 
                                    alt={p.title} 
                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                                    referrerPolicy="no-referrer"
                                  />
                                ) : (
                                  <div className="w-full h-full bg-slate-900 flex items-center justify-center">
                                    <Music className="w-8 h-8 text-slate-700" />
                                  </div>
                                )}
                                
                                {onPlayPreview && (
                                  <button
                                    onClick={() => onPlayPreview(p)}
                                    className="absolute inset-0 bg-slate-950/40 backdrop-blur-[2px] opacity-0 group-hover:opacity-100 flex items-center justify-center transition-all cursor-pointer"
                                  >
                                    <span className="w-10 h-10 bg-white/90 text-slate-900 rounded-full flex items-center justify-center shadow-lg hover:scale-105 transition-transform">
                                      {currentTrackId === p.id && isPlaying ? (
                                        <Pause className="w-5 h-5 fill-slate-900" />
                                      ) : (
                                        <Play className="w-5 h-5 fill-slate-900 ml-0.5" />
                                      )}
                                    </span>
                                  </button>
                                )}

                                {p.price === 0 && (
                                  <span className="absolute top-2 right-2 px-1.5 py-0.5 text-[8px] font-black uppercase tracking-wider bg-emerald-600 text-white rounded">
                                    Free
                                  </span>
                                )}
                              </div>

                              <div className="p-3.5 space-y-2 flex-1 flex flex-col justify-between">
                                <div>
                                  <h4 
                                    onClick={() => onSelectProduct(p.id)}
                                    className="text-xs font-bold text-slate-800 line-clamp-1 hover:text-emerald-600 cursor-pointer transition-colors"
                                  >
                                    {p.title}
                                  </h4>
                                  <p className="text-[10px] text-slate-400 line-clamp-1">{p.description}</p>
                                </div>

                                <div className="flex items-center justify-between pt-2 border-t border-slate-50">
                                  <span className="text-xs font-black text-emerald-600 font-mono">
                                    {p.price === 0 ? 'FREE' : `$${p.price.toFixed(2)}`}
                                  </span>

                                  <button
                                    onClick={() => onSelectProduct(p.id)}
                                    className="text-[10px] font-black text-slate-600 hover:text-slate-900 uppercase tracking-wide cursor-pointer"
                                  >
                                    Get Release
                                  </button>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-4">
                  {products.map(p => (
                    <div 
                      key={p.id}
                      className="bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-sm flex flex-col justify-between hover:border-slate-200 transition-all group relative"
                    >
                      {/* Category Badge & Cover */}
                      <div className="aspect-square bg-slate-950 relative overflow-hidden">
                        {p.thumbnailUrl ? (
                          <img 
                            src={p.thumbnailUrl} 
                            alt={p.title} 
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <div className="w-full h-full bg-slate-900 flex items-center justify-center">
                            <Music className="w-10 h-10 text-slate-700" />
                          </div>
                        )}
                        
                        {/* Stream / Audio Play Toggle Indicator */}
                        {onPlayPreview && (
                          <button
                            onClick={() => onPlayPreview(p)}
                            className="absolute inset-0 bg-slate-950/40 backdrop-blur-[2px] opacity-0 group-hover:opacity-100 flex items-center justify-center transition-all cursor-pointer"
                          >
                            <span className="w-10 h-10 bg-white/90 text-slate-900 rounded-full flex items-center justify-center shadow-lg hover:scale-105 transition-transform">
                              {currentTrackId === p.id && isPlaying ? (
                                <Pause className="w-5 h-5 fill-slate-900" />
                              ) : (
                                <Play className="w-5 h-5 fill-slate-900 ml-0.5" />
                              )}
                            </span>
                          </button>
                        )}
                        
                        <span className="absolute top-2 left-2 px-1.5 py-0.5 text-[8px] font-black uppercase tracking-wider bg-slate-900/85 text-white rounded">
                          {p.category}
                        </span>

                        {p.price === 0 && (
                          <span className="absolute top-2 right-2 px-1.5 py-0.5 text-[8px] font-black uppercase tracking-wider bg-emerald-600 text-white rounded">
                            Free
                          </span>
                        )}
                      </div>

                      {/* Content */}
                      <div className="p-3.5 space-y-2 flex-1 flex flex-col justify-between">
                        <div>
                          <h4 
                            onClick={() => onSelectProduct(p.id)}
                            className="text-xs font-bold text-slate-800 line-clamp-1 hover:text-emerald-600 cursor-pointer transition-colors"
                          >
                            {p.title}
                          </h4>
                          <p className="text-[10px] text-slate-400 line-clamp-1">{p.description}</p>
                        </div>

                        <div className="flex items-center justify-between pt-2 border-t border-slate-50">
                          <span className="text-xs font-black text-emerald-600 font-mono">
                            {p.price === 0 ? 'FREE' : `$${p.price.toFixed(2)}`}
                          </span>

                          <button
                            onClick={() => onSelectProduct(p.id)}
                            className="text-[10px] font-black text-slate-600 hover:text-slate-900 uppercase tracking-wide cursor-pointer"
                          >
                            Get Release
                          </button>
                        </div>
                      </div>

                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>

        </div>

      </div>
    </div>
  );
}
