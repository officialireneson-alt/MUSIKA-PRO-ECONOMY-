import React, { useState, useEffect } from 'react';
import { 
  Plus, Disc, Trash2, Globe, FileText, AlertCircle, Sparkles, 
  BarChart3, Eye, Download, Coins, Users, ShieldCheck, HelpCircle,
  Copy, Check, Share2, ExternalLink
} from 'lucide-react';
import { Category, Product, RoyaltySplit } from '../types';

interface CreatorStudioProps {
  token: string;
  userId: string;
  username: string;
  onRefreshData: () => void;
  onViewProduct?: (productId: string) => void;
}

export default function CreatorStudio({ token, userId, username, onRefreshData, onViewProduct }: CreatorStudioProps) {
  const [activeTab, setActiveTab] = useState<'listings' | 'upload' | 'analytics'>('listings');
  const [loading, setLoading] = useState(false);
  
  // Listings and stats state
  const [listings, setListings] = useState<Product[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [categories, setCategories] = useState<Category[]>([]);

  // Product Upload States
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('music');
  const [price, setPrice] = useState('');
  const [licenseType, setLicenseType] = useState('Personal');
  const [visibility, setVisibility] = useState('published');
  const [ageRestriction, setAgeRestriction] = useState(false);
  const [tags, setTags] = useState('');
  const [streamOption, setStreamOption] = useState<'public' | 'buy_to_listen'>('public');
  
  // Files
  const [previewFile, setPreviewFile] = useState<File | null>(null);
  const [mainFile, setMainFile] = useState<File | null>(null);
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);

  // Royalty Splits State
  const [splits, setSplits] = useState<RoyaltySplit[]>([]);
  const [coCreatorUsername, setCoCreatorUsername] = useState('');
  const [coCreatorPercentage, setCoCreatorPercentage] = useState('');
  const [splitsError, setSplitsError] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const [autofillActive, setAutofillActive] = useState(false);

  // Upload progress tracking
  const [uploadProgress, setUploadProgress] = useState<{
    percent: number;
    loaded: number;
    total: number;
    speed: string;
    timeRemaining: string;
  } | null>(null);

  // Successful Upload Share Modal State
  const [showShareModal, setShowShareModal] = useState(false);
  const [newlyUploadedProduct, setNewlyUploadedProduct] = useState<{ id: string; title: string; price: number; category: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const fetchCreatorDetails = async () => {
    setLoading(true);
    try {
      const headers = { 'Authorization': `Bearer ${token}` };
      const [creatorRes, catsRes] = await Promise.all([
        fetch(`/api/creators/${userId}`, { headers }),
        fetch('/api/categories')
      ]);

      if (creatorRes.ok) {
        const data = await creatorRes.json();
        setListings(data.products || []);
        setStats(data.stats);
      }
      if (catsRes.ok) {
        setCategories(await catsRes.json());
      }
    } catch (err) {
      console.error('Failed to load creator data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCreatorDetails();
  }, [activeTab]);

  // Royalty Splits handling
  const handleAddSplit = async () => {
    setSplitsError('');
    if (!coCreatorUsername || !coCreatorPercentage) return;

    const percentage = parseInt(coCreatorPercentage);
    if (isNaN(percentage) || percentage <= 0 || percentage > 80) {
      setSplitsError('Co-creator split must be between 1% and 80%.');
      return;
    }

    // Check total splits first
    const currentTotal = splits.reduce((sum, s) => sum + s.percentage, 0);
    if (currentTotal + percentage > 80) {
      setSplitsError('Total split to all co-creators cannot exceed 80% (leaving 20% platform share).');
      return;
    }

    // Verify co-creator exists
    setLoading(true);
    try {
      // Find user by username
      const usersRes = await fetch('/api/creators');
      if (usersRes.ok) {
        const creators = await usersRes.json();
        const matched = creators.find((c: any) => c.username.toLowerCase() === coCreatorUsername.toLowerCase());
        
        if (!matched) {
          setSplitsError(`Creator "${coCreatorUsername}" not found. Verify username.`);
          setLoading(false);
          return;
        }

        if (matched.id === userId) {
          setSplitsError('You cannot add yourself as a co-creator (your share is calculated automatically).');
          setLoading(false);
          return;
        }

        if (splits.some(s => s.userId === matched.id)) {
          setSplitsError('This co-creator has already been added.');
          setLoading(false);
          return;
        }

        setSplits(prev => [...prev, {
          userId: matched.id,
          username: matched.username,
          percentage
        }]);

        setCoCreatorUsername('');
        setCoCreatorPercentage('');
      }
    } catch (err) {
      setSplitsError('Failed to verify creator username.');
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveSplit = (idx: number) => {
    setSplits(prev => prev.filter((_, i) => i !== idx));
  };

  // Main creator share remaining
  const currentCoCreatorTotal = splits.reduce((sum, s) => sum + s.percentage, 0);
  const primaryCreatorPercentage = 80 - currentCoCreatorTotal;

  // Handle Product Submission (Multipart with XMLHttpRequest for real-time progress tracking)
  const handleUploadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setUploadError('');
    setUploadSuccess(false);

    if (!title || !description || price === undefined || price === '') {
      setUploadError('Please fill in title, description and price.');
      return;
    }

    const formData = new FormData();
    formData.append('title', title);
    formData.append('description', description);
    formData.append('category', category);
    formData.append('price', price);
    formData.append('licenseType', licenseType);
    formData.append('visibility', visibility);
    formData.append('ageRestriction', ageRestriction.toString());
    formData.append('tags', tags);
    formData.append('streamOption', streamOption);

    // Build splits payload (Owner share + co-creators)
    const finalSplits = [
      { userId, username, percentage: primaryCreatorPercentage },
      ...splits
    ];
    formData.append('splits', JSON.stringify(finalSplits));

    if (previewFile) formData.append('previewFile', previewFile);
    if (mainFile) formData.append('mainFile', mainFile);
    if (thumbnailFile) formData.append('thumbnail', thumbnailFile);

    setLoading(true);
    
    // Set initial progress
    setUploadProgress({
      percent: 0,
      loaded: 0,
      total: 0,
      speed: 'Calculating...',
      timeRemaining: 'Calculating...'
    });

    const startTime = Date.now();
    const xhr = new XMLHttpRequest();

    // Track upload progress
    xhr.upload.addEventListener('progress', (event) => {
      if (event.lengthComputable && event.total > 0) {
        const percent = Math.round((event.loaded / event.total) * 100);
        
        // Calculate speed & remaining time
        const durationSec = (Date.now() - startTime) / 1000; // in seconds
        const speedBytes = durationSec > 0 ? event.loaded / durationSec : 0;
        
        let speedStr = '';
        if (speedBytes > 1024 * 1024) {
          speedStr = `${(speedBytes / (1024 * 1024)).toFixed(1)} MB/s`;
        } else if (speedBytes > 1024) {
          speedStr = `${(speedBytes / 1024).toFixed(0)} KB/s`;
        } else {
          speedStr = `${speedBytes.toFixed(0)} B/s`;
        }

        const remainingBytes = event.total - event.loaded;
        const remainingTimeSec = speedBytes > 0 ? remainingBytes / speedBytes : 0;
        
        let timeRemainingStr = '';
        if (percent === 100) {
          timeRemainingStr = 'Processing & Securing...';
        } else if (remainingTimeSec > 60) {
          timeRemainingStr = `${Math.floor(remainingTimeSec / 60)}m ${Math.round(remainingTimeSec % 60)}s`;
        } else {
          timeRemainingStr = `${Math.round(remainingTimeSec)}s`;
        }

        setUploadProgress({
          percent,
          loaded: event.loaded,
          total: event.total,
          speed: speedStr,
          timeRemaining: timeRemainingStr
        });
      }
    });

    // Handle response
    xhr.addEventListener('load', () => {
      setLoading(false);
      setUploadProgress(null);
      
      let responseData: any;
      try {
        responseData = JSON.parse(xhr.responseText);
      } catch (e) {
        responseData = { error: 'Invalid response format from server.' };
      }

      if (xhr.status >= 200 && xhr.status < 300) {
        setUploadSuccess(true);
        setNewlyUploadedProduct({
          id: responseData.id,
          title: responseData.title,
          price: responseData.price,
          category: responseData.category
        });
        setShowShareModal(true);

        // Clear Form fields on success
        setTitle('');
        setDescription('');
        setPrice('');
        setTags('');
        setPreviewFile(null);
        setMainFile(null);
        setThumbnailFile(null);
        setSplits([]);
        setStreamOption('public');
        setAutofillActive(false);

        // Refresh lists in background
        onRefreshData();
        fetchCreatorDetails();
      } else {
        // Detailed errors from server
        if (xhr.status === 413) {
          setUploadError('Payload too large! The web proxy or container maximum limit was exceeded. Please keep files under 150MB.');
        } else {
          setUploadError(responseData.error || `Server returned error (${xhr.status}). Failed to publish digital product.`);
        }
      }
    });

    // Handle connection error
    xhr.addEventListener('error', () => {
      setLoading(false);
      setUploadProgress(null);
      setUploadError('Network connection error. Connection lost, file too large, or server rejected request.');
    });

    // Handle abort
    xhr.addEventListener('abort', () => {
      setLoading(false);
      setUploadProgress(null);
      setUploadError('Upload aborted by user.');
    });

    xhr.open('POST', '/api/products');
    xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    xhr.send(formData);
  };

  const handleDeleteListing = async (productId: string) => {
    if (!window.confirm('Are you sure you want to delete this listing from Musika? This action is irreversible.')) return;

    try {
      const response = await fetch(`/api/products/${productId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        fetchCreatorDetails();
        onRefreshData();
      }
    } catch (err) {
      console.error('Failed to delete listing:', err);
    }
  };

  return (
    <div id="creator-studio-container" className="space-y-6">
      
      {/* Analytics widgets */}
      {stats && activeTab === 'analytics' && (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="bg-slate-50 border border-slate-100 rounded-2xl p-5 shadow-sm">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Gross Earnings</span>
            <div className="flex items-center justify-between mt-2">
              <span className="text-2xl font-extrabold text-slate-900">${stats.totalRevenue.toFixed(2)}</span>
              <Coins className="w-5 h-5 text-emerald-500" />
            </div>
            <span className="text-[9px] text-slate-400 block mt-1">Ecosystem payouts</span>
          </div>

          <div className="bg-slate-50 border border-slate-100 rounded-2xl p-5 shadow-sm">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Total Sales</span>
            <div className="flex items-center justify-between mt-2">
              <span className="text-2xl font-extrabold text-slate-900">{stats.totalSalesCount}</span>
              <Coins className="w-5 h-5 text-emerald-500" />
            </div>
            <span className="text-[9px] text-slate-400 block mt-1">Licensed products</span>
          </div>

          <div className="bg-slate-50 border border-slate-100 rounded-2xl p-5 shadow-sm">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Audios Played</span>
            <div className="flex items-center justify-between mt-2">
              <span className="text-2xl font-extrabold text-slate-900">{stats.totalStreamsCount}</span>
              <Disc className="w-5 h-5 text-emerald-500" />
            </div>
            <span className="text-[9px] text-slate-400 block mt-1">Free preview hits</span>
          </div>

          <div className="bg-slate-50 border border-slate-100 rounded-2xl p-5 shadow-sm">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Secure Downloads</span>
            <div className="flex items-center justify-between mt-2">
              <span className="text-2xl font-extrabold text-slate-900">{stats.totalDownloadsCount}</span>
              <Download className="w-5 h-5 text-emerald-500" />
            </div>
            <span className="text-[9px] text-slate-400 block mt-1">High-quality assets</span>
          </div>

          <div className="bg-slate-50 border border-slate-100 rounded-2xl p-5 shadow-sm">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Followers</span>
            <div className="flex items-center justify-between mt-2">
              <span className="text-2xl font-extrabold text-slate-900">{stats.followersCount}</span>
              <Users className="w-5 h-5 text-emerald-500" />
            </div>
            <span className="text-[9px] text-slate-400 block mt-1">Active listeners</span>
          </div>
        </div>
      )}

      {/* Creator Tabs bar */}
      <div className="flex items-center justify-between border-b border-slate-100 pb-2">
        <div className="flex items-center gap-4 text-xs font-bold text-slate-500">
          <button
            id="studio-tab-listings"
            onClick={() => setActiveTab('listings')}
            className={`pb-2 border-b-2 transition-all ${
              activeTab === 'listings' ? 'border-emerald-600 text-slate-900' : 'border-transparent hover:text-slate-900'
            }`}
          >
            My Digital Listings ({listings.length})
          </button>
          
          <button
            id="studio-tab-upload"
            onClick={() => setActiveTab('upload')}
            className={`pb-2 border-b-2 transition-all flex items-center gap-1.5 ${
              activeTab === 'upload' ? 'border-emerald-600 text-slate-900' : 'border-transparent hover:text-slate-900'
            }`}
          >
            <Plus className="w-4 h-4" /> Upload New Product
          </button>

          <button
            id="studio-tab-analytics"
            onClick={() => setActiveTab('analytics')}
            className={`pb-2 border-b-2 transition-all flex items-center gap-1.5 ${
              activeTab === 'analytics' ? 'border-emerald-600 text-slate-900' : 'border-transparent hover:text-slate-900'
            }`}
          >
            <BarChart3 className="w-4 h-4" /> Performance Stats
          </button>
        </div>
      </div>

      {loading && <div className="h-1 bg-emerald-500 animate-pulse w-full rounded"></div>}

      {/* Main Studio Views */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
        
        {/* Listings view */}
        {activeTab === 'listings' && (
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-slate-800">My Listings Portfolio</h3>
            {listings.length === 0 ? (
              <div className="text-center py-12 bg-slate-50 rounded-xl">
                <Disc className="w-10 h-10 text-slate-300 mx-auto animate-spin" style={{ animationDuration: '6s' }} />
                <p className="text-sm text-slate-500 font-medium mt-3">You haven't uploaded any products yet.</p>
                <button
                  onClick={() => setActiveTab('upload')}
                  className="mt-3 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs rounded-lg shadow"
                >
                  Upload your first single / beat
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {listings.map(p => (
                  <div key={p.id} className="border border-slate-100 p-4 rounded-xl flex gap-3 hover:shadow-sm transition-shadow">
                    <img src={p.thumbnailUrl || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=150'} alt={p.title} className="w-16 h-16 object-cover rounded-lg border border-slate-100" />
                    <div className="min-w-0 flex-1 flex flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between">
                          <h4 className="text-xs font-bold text-slate-800 truncate" title={p.title}>{p.title}</h4>
                          <span className="text-xs font-extrabold text-emerald-600 font-mono">${p.price.toFixed(2)}</span>
                        </div>
                        <p className="text-[10px] text-slate-400 capitalize mt-0.5">{p.category} • {p.licenseType} license</p>
                      </div>

                      <div className="flex items-center justify-between text-[10px] text-slate-400 mt-2 pt-2 border-t border-slate-50">
                        <div className="flex items-center gap-3 font-mono">
                          <span className="flex items-center gap-1"><Eye className="w-3 h-3" /> {p.playCount} plays</span>
                          <span className="flex items-center gap-1"><Download className="w-3 h-3" /> {p.downloadsCount} dls</span>
                        </div>
                        
                        <button
                          id={`delete-listing-${p.id}`}
                          onClick={() => handleDeleteListing(p.id)}
                          className="text-rose-500 hover:text-rose-600 font-bold flex items-center gap-0.5"
                        >
                          <Trash2 className="w-3 h-3" /> Delete
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Upload Form view */}
        {activeTab === 'upload' && (
          <form onSubmit={handleUploadSubmit} className="space-y-6">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <span className="p-1.5 rounded bg-emerald-50 text-emerald-600">
                <Plus className="w-4 h-4" />
              </span>
              <div>
                <h3 className="text-sm font-bold text-slate-800">Publish Digital Product</h3>
                <p className="text-[10px] text-slate-400">Sell MP3s, Beats, PDFs, Software, or presets with custom royalty distribution splits.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Product Info left column */}
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Product Title</label>
                  <input
                    type="text"
                    placeholder="e.g. Kuteera (Zim Afro-Pop Single)"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full text-xs border border-slate-200 rounded-lg p-2.5 focus:border-emerald-500 outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Description</label>
                  <textarea
                    placeholder="Provide a rich description detailing what buyers get, file quality, and context."
                    rows={4}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full text-xs border border-slate-200 rounded-lg p-2.5 focus:border-emerald-500 outline-none resize-none"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Category</label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full text-xs border border-slate-200 rounded-lg p-2.5 focus:border-emerald-500 outline-none"
                    >
                      {categories.map(cat => (
                        <option key={cat.id} value={cat.id}>{cat.name}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Set Price (USD)</label>
                    <div className="relative">
                      <span className="absolute left-3 top-2.5 text-slate-400 text-xs">$</span>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        placeholder="1.50"
                        value={price}
                        onChange={(e) => setPrice(e.target.value)}
                        className="w-full text-xs border border-slate-200 rounded-lg p-2.5 pl-7 focus:border-emerald-500 outline-none font-mono font-bold"
                        required
                      />
                    </div>
                    <p className="text-[10px] text-slate-400 mt-1">
                      Enter <span className="font-bold text-emerald-600 font-mono">0</span> to make this release 100% free for everyone to stream and download.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">License Type</label>
                    <select
                      value={licenseType}
                      onChange={(e) => setLicenseType(e.target.value)}
                      className="w-full text-xs border border-slate-200 rounded-lg p-2.5 focus:border-emerald-500 outline-none"
                    >
                      <option value="Personal">Personal Use</option>
                      <option value="Commercial">Commercial License</option>
                      <option value="Royalty-Free">Royalty-Free</option>
                      <option value="Exclusive">Exclusive Buyout</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Publish Visibility</label>
                    <select
                      value={visibility}
                      onChange={(e) => setVisibility(e.target.value)}
                      className="w-full text-xs border border-slate-200 rounded-lg p-2.5 focus:border-emerald-500 outline-none"
                    >
                      <option value="published">Publish Instantly</option>
                      <option value="draft">Save Draft</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Streaming & Listening Access</label>
                  <select
                    value={streamOption}
                    onChange={(e) => setStreamOption(e.target.value as 'public' | 'buy_to_listen')}
                    className="w-full text-xs border border-slate-200 rounded-lg p-2.5 focus:border-emerald-500 outline-none font-bold text-emerald-700 bg-emerald-50/30"
                  >
                    <option value="public">🔓 Public Stream (Free preview for everyone)</option>
                    <option value="buy_to_listen">🔒 Buy to Listen (Requires purchase to listen or view)</option>
                  </select>
                  <p className="text-[9px] text-slate-400 mt-1">
                    Choose whether users can listen to your preview loop for free, or if they must buy the song first to unlock all streaming.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Search Tags (comma separated)</label>
                  <input
                    type="text"
                    placeholder="AfroPop, Zimbabwe, Beats, 2026"
                    value={tags}
                    onChange={(e) => setTags(e.target.value)}
                    className="w-full text-xs border border-slate-200 rounded-lg p-2.5 focus:border-emerald-500 outline-none"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="ageRestrict"
                    checked={ageRestriction}
                    onChange={(e) => setAgeRestriction(e.target.checked)}
                    className="w-4 h-4 text-emerald-600 focus:ring-emerald-500 border-slate-300 rounded"
                  />
                  <label htmlFor="ageRestrict" className="text-xs font-medium text-slate-600">This content requires age restriction check (18+)</label>
                </div>
              </div>

              {/* Files Upload & Splits right column */}
              <div className="space-y-4">
                
                {/* File Upload inputs */}
                <div className="border border-slate-100 p-4 rounded-xl bg-slate-50 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-slate-700">Digital Assets Attachments</h4>
                    <button
                      type="button"
                      onClick={() => {
                        setPreviewFile(null);
                        setMainFile(null);
                        setThumbnailFile(null);
                        setAutofillActive(true);
                      }}
                      className="text-[10px] font-black bg-emerald-100 hover:bg-emerald-200 text-emerald-800 px-2.5 py-1 rounded-lg transition-all cursor-pointer flex items-center gap-1"
                    >
                      ✨ Use Sound Template
                    </button>
                  </div>
                  
                  {autofillActive && (
                    <div className="bg-emerald-50 border border-emerald-100/60 p-3 rounded-xl text-[10px] text-emerald-800 leading-relaxed font-semibold">
                      🚀 <strong>High-Fidelity Zimbabwean Sound Template Active!</strong> You do not need to choose any local files. The server will automatically attach rich AfroPop guitar mbira loops and premium cover art matching your chosen category. Instant publishing, zero wait time!
                    </div>
                  )}

                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase">Cover Artwork / Thumbnail</label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        setThumbnailFile(e.target.files?.[0] || null);
                        setAutofillActive(false);
                      }}
                      className="mt-1 block w-full text-xs text-slate-500 file:mr-4 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-[10px] file:font-semibold file:bg-slate-200 file:text-slate-700 hover:file:bg-slate-300"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase">Streaming Audio/Video Preview File</label>
                    <input
                      type="file"
                      accept="audio/*,video/*"
                      onChange={(e) => {
                        setPreviewFile(e.target.files?.[0] || null);
                        setAutofillActive(false);
                      }}
                      className="mt-1 block w-full text-xs text-slate-500 file:mr-4 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-[10px] file:font-semibold file:bg-slate-200 file:text-slate-700 hover:file:bg-slate-300"
                    />
                    <p className="text-[9px] text-slate-400 mt-0.5">MP3 or Wav preview snippet. Stored in unsecured preview storage for easy browser play.</p>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase">Main Protected Content File (Secure Download)</label>
                    <input
                      type="file"
                      onChange={(e) => {
                        setMainFile(e.target.files?.[0] || null);
                        setAutofillActive(false);
                      }}
                      className="mt-1 block w-full text-xs text-slate-500 file:mr-4 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-[10px] file:font-semibold file:bg-slate-900 file:text-white hover:file:bg-slate-800"
                    />
                    <p className="text-[9px] text-slate-400 mt-0.5">Full product WAV, PDF, ZIP, presets, or course. Securely protected from raw public access.</p>
                  </div>
                </div>

                {/* --- ROYALTY SPLITS ENGINE VISUALIZER --- */}
                <div className="border border-slate-100 p-4 rounded-xl space-y-3">
                  <div className="flex items-center gap-1">
                    <Sparkles className="w-4 h-4 text-emerald-600" />
                    <h4 className="text-xs font-bold text-slate-700">Royalty Splitting Engine</h4>
                  </div>
                  <p className="text-[10px] text-slate-400">Distribute automatic sales income to producers, writers, or bandmates. Platform retains a 20% operating fee.</p>

                  {/* Horizontal visualizer bar */}
                  <div className="h-6 w-full bg-slate-100 rounded-lg overflow-hidden flex text-[10px] font-bold font-mono">
                    <div
                      className="bg-emerald-600 text-white flex items-center justify-center transition-all truncate"
                      style={{ width: `${primaryCreatorPercentage}%` }}
                      title={`Your Share: ${primaryCreatorPercentage}%`}
                    >
                      {primaryCreatorPercentage > 15 ? `You (${primaryCreatorPercentage}%)` : `${primaryCreatorPercentage}%`}
                    </div>
                    {splits.map((split, idx) => (
                      <div
                        key={split.userId}
                        className={`text-slate-900 flex items-center justify-center transition-all truncate ${
                          idx % 2 === 0 ? 'bg-amber-400' : 'bg-amber-300'
                        }`}
                        style={{ width: `${split.percentage}%` }}
                        title={`${split.username}: ${split.percentage}%`}
                      >
                        {split.percentage > 15 ? `@${split.username} (${split.percentage}%)` : `${split.percentage}%`}
                      </div>
                    ))}
                    <div
                      className="bg-slate-900 text-slate-400 flex items-center justify-center w-[20%]"
                      title="Musika Platform Operating Fee: 20%"
                    >
                      Fee (20%)
                    </div>
                  </div>

                  {/* Add Splits inputs */}
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Co-creator username"
                      value={coCreatorUsername}
                      onChange={(e) => setCoCreatorUsername(e.target.value)}
                      className="flex-1 text-xs border border-slate-200 rounded-lg p-2 focus:border-emerald-500 outline-none font-mono"
                    />
                    <input
                      type="number"
                      placeholder="Split %"
                      value={coCreatorPercentage}
                      onChange={(e) => setCoCreatorPercentage(e.target.value)}
                      className="w-20 text-xs border border-slate-200 rounded-lg p-2 focus:border-emerald-500 outline-none font-mono"
                    />
                    <button
                      type="button"
                      onClick={handleAddSplit}
                      className="px-3 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-lg"
                    >
                      Add Split
                    </button>
                  </div>

                  {splitsError && <p className="text-[10px] text-rose-500 font-semibold">{splitsError}</p>}

                  {/* Splits List */}
                  {splits.length > 0 && (
                    <div className="space-y-1.5 pt-2 border-t border-slate-50 max-h-[120px] overflow-y-auto">
                      {splits.map((s, idx) => (
                        <div key={s.userId} className="flex items-center justify-between text-xs font-mono py-1 px-2 bg-slate-50 rounded-lg border border-slate-100">
                          <span className="text-slate-700">@{s.username} receives <strong className="text-slate-950">{s.percentage}%</strong> share</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveSplit(idx)}
                            className="text-rose-500 hover:text-rose-600 text-[10px] font-bold"
                          >
                            Remove
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

              </div>

            </div>

            {uploadProgress && (
              <div className="border border-emerald-100 p-4 rounded-xl bg-emerald-50/60 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-emerald-800 flex items-center gap-1.5 animate-pulse">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping"></span>
                    Uploading Assets ({uploadProgress.percent}%)
                  </span>
                  <span className="font-mono text-[10px] text-emerald-600 font-bold">
                    {uploadProgress.speed} • {uploadProgress.timeRemaining}
                  </span>
                </div>
                
                {/* Progress bar background */}
                <div className="h-3 w-full bg-slate-200 rounded-full overflow-hidden border border-slate-300/40">
                  <div 
                    className="h-full bg-emerald-500 rounded-full transition-all duration-300 ease-out"
                    style={{ width: `${uploadProgress.percent}%` }}
                  ></div>
                </div>

                <div className="flex justify-between items-center text-[10px] text-slate-500 font-semibold">
                  <span>{(uploadProgress.loaded / (1024 * 1024)).toFixed(1)} MB / {(uploadProgress.total / (1024 * 1024)).toFixed(1)} MB</span>
                  {uploadProgress.percent === 100 ? (
                    <span className="text-emerald-700 font-extrabold animate-pulse">✨ Finalizing & encrypting digital assets...</span>
                  ) : (
                    <span>Keep tab open. Uploading security keys...</span>
                  )}
                </div>
              </div>
            )}

            {uploadError && (
              <div className="p-3 rounded-lg bg-rose-50 text-rose-800 text-xs font-semibold flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4" /> {uploadError}
              </div>
            )}

            <button
              id="upload-product-submit"
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-200 text-white font-semibold text-sm rounded-lg shadow-sm transition-all"
            >
              {loading ? 'Uploading Digital Assets & splits...' : 'Compile Splits & Publish Listing'}
            </button>
          </form>
        )}

        {/* Analytics view */}
        {activeTab === 'analytics' && (
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-slate-800">Portfolio Performance Analytics</h3>
            <p className="text-xs text-slate-500">Track visual representations of your sales volume and royalty splits metrics.</p>
            {listings.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">Upload tracks to view active streaming analytics graphs.</p>
            ) : (
              <div className="border border-slate-100 p-6 rounded-xl space-y-4">
                <h4 className="text-xs font-bold text-slate-600">Product sales relative performance</h4>
                <div className="space-y-3">
                  {listings.map(p => {
                    const ratio = listings.reduce((max, cur) => Math.max(max, cur.downloadsCount || 1), 1);
                    const barWidth = Math.max(5, ((p.downloadsCount || 0) / ratio) * 100);
                    return (
                      <div key={p.id} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-700 truncate max-w-[200px]">{p.title}</span>
                          <span className="font-bold text-slate-500 font-mono">{p.downloadsCount} Sales</span>
                        </div>
                        <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                          <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${barWidth}%` }}></div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

      </div>

      {/* SUCCESS SHARE & MULTI-APP NAVIGATION MODAL */}
      {showShareModal && newlyUploadedProduct && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden border border-slate-100 p-6 space-y-6 animate-in fade-in zoom-in duration-200">
            
            {/* Header / Celebration */}
            <div className="text-center space-y-2.5">
              <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
                <Sparkles className="w-8 h-8 animate-pulse" />
              </div>
              <div>
                <span className="text-[10px] font-extrabold bg-emerald-100 text-emerald-800 px-3 py-1 rounded-full uppercase tracking-wider">
                  Listing Published successfully!
                </span>
                <h3 className="text-lg font-black text-slate-900 mt-2 truncate">
                  {newlyUploadedProduct.title}
                </h3>
                <p className="text-xs text-slate-500 font-medium">
                  Your digital product is compiled, secured, and ready for global purchases!
                </p>
              </div>
            </div>

            {/* Product Quick Stats Card */}
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 flex items-center justify-between">
              <div>
                <span className="text-[9px] text-slate-400 font-bold uppercase">Price</span>
                <p className="text-sm font-black text-emerald-600 font-mono">${newlyUploadedProduct.price.toFixed(2)} USD</p>
              </div>
              <div className="text-right">
                <span className="text-[9px] text-slate-400 font-bold uppercase">Category</span>
                <p className="text-xs font-bold text-slate-800 uppercase">{newlyUploadedProduct.category}</p>
              </div>
            </div>

            {/* Direct Copyable Link area */}
            <div className="space-y-1.5">
              <label className="block text-[10px] font-bold text-slate-500 uppercase">Shareable Web Link</label>
              <div className="flex gap-2 bg-slate-100 p-1.5 rounded-xl border border-slate-200">
                <input
                  type="text"
                  readOnly
                  value={`${window.location.origin}/?product=${newlyUploadedProduct.id}`}
                  className="flex-1 bg-transparent border-0 text-xs font-mono text-slate-600 outline-none pl-2 select-all"
                />
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(`${window.location.origin}/?product=${newlyUploadedProduct.id}`);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 2000);
                  }}
                  className={`flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-lg transition-all ${
                    copied 
                      ? 'bg-emerald-600 text-white shadow-sm' 
                      : 'bg-white text-slate-800 border border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" /> Copy
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Share to social apps */}
            <div className="space-y-2">
              <span className="block text-[10px] font-bold text-slate-500 uppercase">Share directly to external apps</span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {/* WhatsApp */}
                <a
                  href={`https://api.whatsapp.com/send?text=${encodeURIComponent(
                    `Check out my new release "${newlyUploadedProduct.title}" on Musika! 🎶 Purchase and listen directly using mobile money:\n${window.location.origin}/?product=${newlyUploadedProduct.id}`
                  )}`}
                  target="_blank"
                  referrerPolicy="no-referrer"
                  className="flex flex-col items-center justify-center p-2.5 bg-[#25D366]/10 hover:bg-[#25D366]/20 text-[#25D366] rounded-xl font-bold text-xs transition-all border border-[#25D366]/20"
                >
                  <Share2 className="w-4 h-4 mb-1" />
                  WhatsApp
                </a>

                {/* Twitter / X */}
                <a
                  href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(
                    `Just published my new release "${newlyUploadedProduct.title}" on @MusikaEconomy! 🇿🇼 Secure digital downloads with instant mobile money splits.`
                  )}&url=${encodeURIComponent(`${window.location.origin}/?product=${newlyUploadedProduct.id}`)}`}
                  target="_blank"
                  referrerPolicy="no-referrer"
                  className="flex flex-col items-center justify-center p-2.5 bg-slate-900/10 hover:bg-slate-900/20 text-slate-900 rounded-xl font-bold text-xs transition-all border border-slate-900/20"
                >
                  <Share2 className="w-4 h-4 mb-1" />
                  Twitter / X
                </a>

                {/* Facebook */}
                <a
                  href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
                    `${window.location.origin}/?product=${newlyUploadedProduct.id}`
                  )}`}
                  target="_blank"
                  referrerPolicy="no-referrer"
                  className="flex flex-col items-center justify-center p-2.5 bg-[#1877F2]/10 hover:bg-[#1877F2]/20 text-[#1877F2] rounded-xl font-bold text-xs transition-all border border-[#1877F2]/20"
                >
                  <Share2 className="w-4 h-4 mb-1" />
                  Facebook
                </a>

                {/* Telegram */}
                <a
                  href={`https://t.me/share/url?url=${encodeURIComponent(
                    `${window.location.origin}/?product=${newlyUploadedProduct.id}`
                  )}&text=${encodeURIComponent(`Check out my new release "${newlyUploadedProduct.title}" on Musika! 🇿🇼`)}`}
                  target="_blank"
                  referrerPolicy="no-referrer"
                  className="flex flex-col items-center justify-center p-2.5 bg-[#0088cc]/10 hover:bg-[#0088cc]/20 text-[#0088cc] rounded-xl font-bold text-xs transition-all border border-[#0088cc]/20"
                >
                  <Share2 className="w-4 h-4 mb-1" />
                  Telegram
                </a>
              </div>
            </div>

            {/* CTAs / Action Paths */}
            <div className="flex flex-col sm:flex-row gap-2.5 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setShowShareModal(false);
                  if (onViewProduct) {
                    onViewProduct(newlyUploadedProduct.id);
                  }
                }}
                className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs rounded-xl shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <Eye className="w-4 h-4" /> View Customer Page (Live Purchase)
              </button>
              
              <button
                type="button"
                onClick={() => {
                  setShowShareModal(false);
                  setActiveTab('listings');
                }}
                className="py-3 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-all cursor-pointer"
              >
                Go to My Listings
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
