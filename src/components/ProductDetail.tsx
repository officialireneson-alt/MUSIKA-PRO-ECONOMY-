import React, { useState, useEffect } from 'react';
import { 
  X, Music, Download, ShoppingBag, Star, Calendar, 
  ShieldAlert, Send, Sparkles, MessageSquare, AlertCircle, ShieldCheck,
  UserPlus, UserCheck, Bell
} from 'lucide-react';
import { Product, Review } from '../types';

interface ProductDetailProps {
  productId: string;
  token: string | null;
  onClose: () => void;
  onPlayStream: (product: Product) => void;
  onRefreshData: () => void;
  currentUserId: string | null;
  currentUserBalance: number;
  onViewArtist?: (artistId: string) => void;
}

export default function ProductDetail({ 
  productId, token, onClose, onPlayStream, onRefreshData, currentUserId, currentUserBalance, onViewArtist 
}: ProductDetailProps) {
  const [loading, setLoading] = useState(false);
  const [product, setProduct] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [hasPurchased, setHasPurchased] = useState(false);

  // Review form states
  const [rating, setRating] = useState('5');
  const [comment, setComment] = useState('');
  const [reviewError, setReviewError] = useState('');
  const [reviewSuccess, setReviewSuccess] = useState(false);

  // Response form states (for Creator response)
  const [responseComment, setResponseComment] = useState('');
  const [replyingToId, setReplyingToId] = useState<string | null>(null);

  // Purchase state
  const [purchaseError, setPurchaseError] = useState('');
  const [purchaseSuccess, setPurchaseSuccess] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState(false);
  const [showPasswordPrompt, setShowPasswordPrompt] = useState(false);
  const [purchasePassword, setPurchasePassword] = useState('');

  // Follow & Grow Following States
  const [isFollowing, setIsFollowing] = useState(false);
  const [followersCount, setFollowersCount] = useState(0);
  const [followLoading, setFollowLoading] = useState(false);
  const [followPromptActive, setFollowPromptActive] = useState(false);

  const fetchProductDetails = async () => {
    setLoading(true);
    try {
      const headers: Record<string, string> = {};
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
      const response = await fetch(`/api/products/${productId}`, { headers });
      if (response.ok) {
        const data = await response.json();
        setProduct(data.product);
        setReviews(data.reviews || []);
        setHasPurchased(data.hasPurchased);

        // Fetch follow status & follower count
        if (data.product) {
          try {
            const creatorRes = await fetch(`/api/creators/${data.product.creatorId}`, { headers });
            if (creatorRes.ok) {
              const creatorData = await creatorRes.json();
              setIsFollowing(creatorData.isFollowing);
              setFollowersCount(creatorData.stats?.followersCount || 0);
            }
          } catch (cErr) {
            console.error('Failed to load creator follow details:', cErr);
          }
        }
      }
    } catch (err) {
      console.error('Failed to load product details:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (productId) {
      fetchProductDetails();
    }
  }, [productId]);

  const handlePurchase = async () => {
    if (!token) {
      setPurchaseError('You must register or login to buy digital products.');
      return;
    }

    if (product && currentUserBalance < product.price) {
      setPurchaseError(`Insufficient wallet balance. You need $${product.price.toFixed(2)} USD but currently have $${currentUserBalance.toFixed(2)} USD.`);
      return;
    }

    if (product && product.price > 0 && !showPasswordPrompt) {
      setPurchaseError('');
      setShowPasswordPrompt(true);
      return;
    }

    setLoading(true);
    setPurchaseError('');
    try {
      const response = await fetch('/api/orders/buy', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ productId, walletPassword: purchasePassword })
      });

      const data = await response.json();
      if (response.ok) {
        setPurchaseSuccess(true);
        setHasPurchased(true);
        setShowPasswordPrompt(false);
        setPurchasePassword('');
        
        // Auto download and add to "My Digital Music Shelf" instantly
        try {
          const stored = localStorage.getItem('musika_saved_downloads');
          const downloads = stored ? JSON.parse(stored) : [];
          if (product && !downloads.some((d: any) => d.id === product.id)) {
            downloads.push(product);
            localStorage.setItem('musika_saved_downloads', JSON.stringify(downloads));
          }
        } catch (e) {
          console.error('Failed to trigger auto-download:', e);
        }

        fetchProductDetails();
        onRefreshData();
      } else {
        setPurchaseError(data.error || 'Failed to complete purchase.');
      }
    } catch (err) {
      setPurchaseError('Network connection error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = () => {
    if (!token || !product) return;
    try {
      const stored = localStorage.getItem('musika_saved_downloads');
      const downloads = stored ? JSON.parse(stored) : [];
      if (!downloads.some((d: any) => d.id === product.id)) {
        downloads.push(product);
        localStorage.setItem('musika_saved_downloads', JSON.stringify(downloads));
      }
      setDownloadSuccess(true);
      setTimeout(() => setDownloadSuccess(false), 5000);
    } catch (err) {
      console.error('Failed to save in-app download:', err);
    }
  };

  const handleFollowToggle = async () => {
    if (!token) {
      setPurchaseError('Please login or register to follow other creators.');
      return;
    }
    if (!product) return;

    setFollowLoading(true);
    try {
      const response = await fetch(`/api/creators/${product.creatorId}/follow`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });
      const data = await response.json();
      if (response.ok) {
        setIsFollowing(data.following);
        setFollowersCount(data.followersCount);
        if (data.following) {
          setFollowPromptActive(true);
          setTimeout(() => {
            setFollowPromptActive(false);
          }, 6000);
        }
        onRefreshData();
      } else {
        setPurchaseError(data.error || 'Failed to toggle follow status.');
      }
    } catch (err) {
      console.error('Follow toggle error:', err);
    } finally {
      setFollowLoading(false);
    }
  };

  const handleAddReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setReviewError('');
    setReviewSuccess(false);

    if (!comment) return;

    try {
      const response = await fetch('/api/reviews', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          productId,
          rating: parseInt(rating),
          comment
        })
      });

      const data = await response.json();
      if (response.ok) {
        setReviewSuccess(true);
        setComment('');
        fetchProductDetails();
      } else {
        setReviewError(data.error || 'Failed to submit review.');
      }
    } catch (err) {
      setReviewError('Connection error.');
    }
  };

  const handleRespondReviewSubmit = async (reviewId: string) => {
    if (!responseComment) return;

    try {
      const response = await fetch(`/api/reviews/${reviewId}/respond`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ response: responseComment })
      });

      if (response.ok) {
        setResponseComment('');
        setReplyingToId(null);
        fetchProductDetails();
      }
    } catch (err) {
      console.error('Failed to submit response:', err);
    }
  };

  if (!product) {
    return (
      <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 backdrop-blur-sm">
        <div className="bg-white p-6 rounded-2xl shadow-xl text-center">
          <div className="w-10 h-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-xs text-slate-500 font-medium mt-3">Loading secure product ledger...</p>
        </div>
      </div>
    );
  }

  return (
    <div id="product-detail-backdrop" className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div id="product-detail-card" className="bg-white rounded-3xl w-full max-w-4xl max-h-[90vh] overflow-y-auto shadow-2xl relative border border-slate-100 flex flex-col">
        
        {/* Close button */}
        <button
          id="product-detail-close"
          onClick={onClose}
          className="absolute top-4 right-4 z-10 p-2 rounded-full bg-slate-900/10 hover:bg-slate-900/20 text-slate-700 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Content Body Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 p-6 md:p-8">
          
          {/* Cover & Media Column (Left) */}
          <div className="md:col-span-5 space-y-4">
            <div className="relative aspect-square w-full rounded-2xl overflow-hidden shadow bg-slate-100 border border-slate-100">
              <img src={product.thumbnailUrl || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=400'} alt={product.title} className="w-full h-full object-cover" />
              
              {/* Category Badge */}
              <span className="absolute top-3 left-3 px-2.5 py-1 text-[10px] font-extrabold uppercase bg-slate-900 text-white rounded-full tracking-wider shadow">
                {product.category}
              </span>

              {/* Verified Ribbon */}
              {product.isVerifiedCreator && (
                <span className="absolute top-3 right-3 px-2.5 py-1 text-[10px] font-extrabold bg-amber-500 text-slate-900 rounded-full flex items-center gap-0.5 tracking-wider shadow">
                  <ShieldCheck className="w-3 h-3" /> Verified Creator
                </span>
              )}
            </div>

            {/* Platform Media Play preview button */}
            {product.price > 0 && !hasPurchased ? (
              <div className="space-y-2">
                <button
                  id="product-preview-play"
                  onClick={() => onPlayStream(product)}
                  className="w-full py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl flex items-center justify-center gap-2 shadow transition-all hover:scale-[1.01] active:scale-[0.99] cursor-pointer"
                >
                  <Music className="w-4 h-4 text-slate-950 animate-pulse" /> Play 30s Snippet Preview
                </button>
                <p className="text-[10px] text-amber-600 text-center font-medium">
                  🔒 Full master release is locked. Listen to the 30-second preview stream or buy now to unlock.
                </p>
              </div>
            ) : (
              <button
                id="product-preview-play"
                onClick={() => onPlayStream(product)}
                className="w-full py-3 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 shadow transition-all hover:scale-[1.01] active:scale-[0.99] cursor-pointer"
              >
                <Music className="w-4 h-4 text-emerald-400" /> Listen to Full Audio
              </button>
            )}

            {/* License details */}
            <div className="bg-slate-50 border border-slate-100 p-4 rounded-xl space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Usage License Agreement</span>
              <div className="text-xs text-slate-800 font-bold capitalize">{product.licenseType} Usage</div>
              <p className="text-[10px] text-slate-400 leading-normal">
                {product.licenseType === 'Personal' 
                  ? 'Permitted for non-commercial and individual streaming playback. Unlawful copying/redistribution protected.' 
                  : product.licenseType === 'Commercial' 
                  ? 'Includes licensing rights for broadcast and commercial media sync splits. Standard contract included.'
                  : 'Free-to-use background license with automatic royalty-sharing.'}
              </p>
            </div>
          </div>

          {/* Details & Actions Column (Right) */}
          <div className="md:col-span-7 space-y-6">
            
            {/* Title and metadata */}
            <div>
              <h2 className="text-xl md:text-2xl font-extrabold text-slate-900 tracking-tight leading-snug">{product.title}</h2>
              <div className="flex flex-wrap items-center gap-2.5 mt-2">
                <span className="text-xs font-semibold text-slate-500">Listed by</span>
                <div 
                  onClick={() => {
                    if (onViewArtist && product) {
                      onViewArtist(product.creatorId);
                      onClose();
                    }
                  }}
                  className="flex items-center gap-1.5 bg-slate-100 py-1 px-2.5 rounded-full text-xs font-bold text-slate-800 hover:bg-slate-200 cursor-pointer transition-colors"
                >
                  {product.creatorAvatar && (
                    <img src={product.creatorAvatar} alt={product.creatorName} className="w-4 h-4 rounded-full" />
                  )}
                  <span>@{product.creatorName}</span>
                </div>
                {product.isVerifiedCreator && (
                  <span className="text-[10px] bg-emerald-50 text-emerald-600 font-extrabold px-2 py-0.5 rounded-full">
                    ★ Verified
                  </span>
                )}

                {/* Followers Count Badge */}
                <span className="text-[10px] bg-slate-100 text-slate-600 font-bold px-2 py-0.5 rounded-full">
                  {followersCount} {followersCount === 1 ? 'follower' : 'followers'}
                </span>

                {/* Follow Button */}
                {currentUserId !== product.creatorId && (
                  <button
                    onClick={handleFollowToggle}
                    disabled={followLoading}
                    className={`ml-2 py-1 px-2.5 text-[10px] font-black rounded-lg shadow-sm transition-all flex items-center gap-1 active:scale-95 cursor-pointer ${
                      isFollowing 
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' 
                        : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                    }`}
                  >
                    {isFollowing ? (
                      <>
                        <UserCheck className="w-3 h-3 text-emerald-600" /> Following
                      </>
                    ) : (
                      <>
                        <UserPlus className="w-3 h-3" /> Follow
                      </>
                    )}
                  </button>
                )}
              </div>

              {/* Follow Trigger/Notification Alert Prompt */}
              {followPromptActive && (
                <div className="mt-2.5 p-3 bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-100 rounded-xl text-[11px] text-emerald-800 font-medium flex items-center gap-2 shadow-sm animate-fade-in">
                  <span className="p-1 bg-emerald-500 text-slate-950 rounded-lg shadow animate-bounce">
                    <Bell className="w-3 h-3" />
                  </span>
                  <div>
                    <span className="font-bold block text-emerald-950">Follow Notification Prompt Triggered!</span>
                    <span>You'll receive push & system alerts whenever <span className="font-bold">@{product.creatorName}</span> publishes a new product or track.</span>
                  </div>
                </div>
              )}
            </div>

            {/* Description */}
            <p className="text-xs text-slate-600 leading-relaxed font-sans">{product.description}</p>

            {/* Tags Horizontal list */}
            {product.tags && product.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {product.tags.map((tag, i) => (
                  <span key={i} className="text-[10px] font-bold font-mono bg-slate-50 text-slate-400 border border-slate-100 rounded-md py-0.5 px-1.5">
                    #{tag}
                  </span>
                ))}
              </div>
            )}

            {/* --- TRANSPARENT ROYALTY splitting engine chart --- */}
            <div className="border border-slate-100 rounded-xl p-4 bg-slate-50 space-y-2.5">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Royalty Split Distribution Ledger</span>
              <div className="space-y-2">
                {product.royaltySplits.map((split, i) => (
                  <div key={i} className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="font-bold text-slate-700">
                        {split.userId === product.creatorId ? `@${split.username} (Author)` : `@${split.username}`}
                      </span>
                      <span className="font-extrabold text-emerald-600">{split.percentage}%</span>
                    </div>
                    <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
                      <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${split.percentage}%` }}></div>
                    </div>
                  </div>
                ))}
                {/* Platform default fee listing */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-mono text-slate-400">
                    <span>Musika operating platform fee</span>
                    <span>20%</span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
                    <div className="h-full bg-slate-900 rounded-full" style={{ width: `20%` }}></div>
                  </div>
                </div>
              </div>
            </div>

            {/* Transaction Actions Panel (Buy / Download) */}
            <div className="border-t border-b border-slate-100 py-5 flex items-center justify-between gap-4">
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">License Price</span>
                <div className="flex items-baseline gap-1 text-slate-900">
                  <span className="text-3xl font-black font-sans tracking-tight">${product.price.toFixed(2)}</span>
                  <span className="text-xs font-bold text-slate-500 uppercase">USD</span>
                </div>
              </div>

              <div className="flex-1 max-w-xs">
                {hasPurchased ? (
                  <button
                    id="secure-download-button"
                    onClick={handleDownload}
                    className="w-full py-3 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 shadow"
                  >
                    <Download className="w-4 h-4 text-emerald-400 animate-bounce" /> Download Secure Files
                  </button>
                ) : (
                  <button
                    id="product-purchase-button"
                    onClick={handlePurchase}
                    disabled={loading}
                    className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-200 text-white font-extrabold text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-lg transition-transform hover:scale-[1.01]"
                  >
                    <ShoppingBag className="w-4 h-4 text-white" /> Buy License Instantly
                  </button>
                )}
              </div>
            </div>

            {purchaseError && (
              <div className="p-3 bg-rose-50 text-rose-800 text-xs font-semibold rounded-lg flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4" /> {purchaseError}
              </div>
            )}

            {purchaseSuccess && (
              <div className="p-3 bg-emerald-50 text-emerald-800 text-xs font-semibold rounded-lg">
                Purchase completed instantly! Secure download keys have been generated and added to your portfolio.
              </div>
            )}

            {downloadSuccess && (
              <div className="p-3 bg-teal-50 text-teal-800 text-xs font-semibold rounded-lg">
                💾 Saved to App Library! This release is now available in your personal in-app downloads section for streaming and offline play.
              </div>
            )}

            {/* Reviews Section */}
            <div className="space-y-4">
              <div className="flex items-center gap-1.5 text-slate-800 border-b border-slate-50 pb-2">
                <MessageSquare className="w-4 h-4" />
                <h3 className="text-xs font-extrabold uppercase tracking-wider">Verified Purchase Reviews ({reviews.length})</h3>
              </div>

              {/* Add review form - ONLY for verified buyers */}
              {hasPurchased && currentUserId !== product.creatorId && !reviews.some(r => r.userId === currentUserId) && (
                <form onSubmit={handleAddReviewSubmit} className="border border-slate-100 p-4 rounded-xl space-y-3 bg-slate-50">
                  <div className="flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                    <span className="text-xs font-bold text-slate-800">Write a Review</span>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Star Rating</label>
                      <select
                        value={rating}
                        onChange={(e) => setRating(e.target.value)}
                        className="w-full text-xs border border-slate-200 bg-white rounded-lg p-2 focus:border-emerald-500 outline-none font-bold text-amber-500"
                      >
                        <option value="5">★★★★★ Excellent (5/5)</option>
                        <option value="4">★★★★☆ Good (4/5)</option>
                        <option value="3">★★★☆☆ Average (3/5)</option>
                        <option value="2">★★☆☆☆ Fair (2/5)</option>
                        <option value="1">★☆☆☆☆ Poor (1/5)</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Your Comment</label>
                    <textarea
                      placeholder="Share your thoughts with the creator and community..."
                      rows={2}
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      className="w-full text-xs border border-slate-200 bg-white rounded-lg p-2 focus:border-emerald-500 outline-none resize-none"
                      required
                    />
                  </div>

                  {reviewError && <p className="text-[10px] text-rose-500 font-semibold">{reviewError}</p>}
                  {reviewSuccess && <p className="text-[10px] text-emerald-600 font-semibold">Review successfully added!</p>}

                  <button
                    id="submit-review-button"
                    type="submit"
                    className="py-1.5 px-3 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-lg shadow flex items-center gap-1"
                  >
                    <Send className="w-3 h-3" /> Submit Review
                  </button>
                </form>
              )}

              {/* Reviews List */}
              {reviews.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-4 bg-slate-50 rounded-lg">No reviews yet for this product. Be the first to buy and rate!</p>
              ) : (
                <div className="space-y-3">
                  {reviews.map(rev => (
                    <div key={rev.id} className="border border-slate-100 p-4 rounded-xl space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          {rev.userAvatar && (
                            <img src={rev.userAvatar} alt={rev.username} className="w-5 h-5 rounded-full" />
                          )}
                          <span className="text-xs font-bold text-slate-800">@{rev.username}</span>
                          <span className="text-[10px] bg-emerald-50 text-emerald-600 px-1.5 rounded font-bold">Buyer</span>
                        </div>
                        <div className="flex items-center text-amber-500 gap-0.5">
                          {Array.from({ length: rev.rating }).map((_, idx) => (
                            <Star key={idx} className="w-3.5 h-3.5 fill-amber-500" />
                          ))}
                        </div>
                      </div>

                      <p className="text-xs text-slate-600 leading-normal">{rev.comment}</p>

                      {/* Display Creator response if any */}
                      {rev.response ? (
                        <div className="ml-4 pl-3 border-l-2 border-emerald-500 bg-emerald-50/50 p-2 rounded-r-lg space-y-1">
                          <span className="text-[10px] font-bold text-slate-800 block">Creator response:</span>
                          <p className="text-xs text-slate-600 italic">"{rev.response}"</p>
                        </div>
                      ) : (
                        /* Only product owner can reply */
                        currentUserId === product.creatorId && (
                          <div className="pt-1.5">
                            {replyingToId === rev.id ? (
                              <div className="flex gap-2">
                                <input
                                  type="text"
                                  placeholder="Type your response..."
                                  value={responseComment}
                                  onChange={(e) => setResponseComment(e.target.value)}
                                  className="flex-1 text-xs border border-slate-200 rounded-lg p-2 focus:border-emerald-500 outline-none"
                                />
                                <button
                                  id={`submit-response-${rev.id}`}
                                  onClick={() => handleRespondReviewSubmit(rev.id)}
                                  className="px-3 py-1 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg"
                                >
                                  Reply
                                </button>
                                <button
                                  onClick={() => setReplyingToId(null)}
                                  className="px-2 py-1 bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold rounded-lg"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <button
                                id={`reply-trigger-${rev.id}`}
                                onClick={() => setReplyingToId(rev.id)}
                                className="text-[10px] text-emerald-600 font-bold hover:text-emerald-500"
                              >
                                Respond to review
                              </button>
                            )}
                          </div>
                        )
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>

        </div>

      </div>

      {/* Wallet Password Confirmation Modal */}
      {showPasswordPrompt && product && (
        <div className="fixed inset-0 bg-slate-900/90 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-slate-950 border border-slate-800 text-white rounded-3xl p-6 max-w-sm w-full shadow-2xl relative overflow-hidden flex flex-col">
            
            <button 
              onClick={() => {
                setShowPasswordPrompt(false);
                setPurchasePassword('');
              }}
              className="absolute top-4 right-4 text-slate-400 hover:text-white transition-colors"
            >
              ✕
            </button>

            <div className="space-y-4 pt-2">
              <div className="flex justify-center">
                <span className="p-3 bg-emerald-500/10 text-emerald-400 rounded-full border border-emerald-500/20">
                  <ShieldCheck className="w-8 h-8" />
                </span>
              </div>
              <div className="text-center">
                <h3 className="text-md font-bold text-white tracking-tight">Confirm Secure Purchase</h3>
                <p className="text-xs text-slate-400 mt-1">
                  Authorize payment of <strong className="text-emerald-300 font-sans">${product.price.toFixed(2)} USD</strong> for <strong className="text-white">"{product.title}"</strong>.
                </p>
              </div>

              <div className="space-y-2">
                <input
                  type="password"
                  placeholder="Enter Wallet Password"
                  value={purchasePassword}
                  onChange={(e) => setPurchasePassword(e.target.value)}
                  className="w-full text-center text-sm bg-slate-900 border border-slate-800 rounded-xl p-3 focus:border-emerald-500 outline-none font-mono tracking-widest text-emerald-400"
                  required
                />
                {purchaseError && (
                  <p className="text-[10px] text-center text-rose-400 font-semibold bg-rose-500/10 p-2 rounded-lg border border-rose-500/10">
                    ⚠️ {purchaseError}
                  </p>
                )}
                <p className="text-[9px] text-slate-500 text-center">
                  Funds will be debited instantly. Creators keep 85% royalty split.
                </p>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => {
                    setShowPasswordPrompt(false);
                    setPurchasePassword('');
                  }}
                  className="flex-1 py-2.5 bg-slate-900 hover:bg-slate-800 text-slate-400 font-bold text-xs rounded-xl border border-slate-800 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handlePurchase}
                  disabled={loading || !purchasePassword}
                  className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-600 text-white font-extrabold text-xs rounded-xl transition-all"
                >
                  {loading ? 'Processing...' : 'Authorize Buy'}
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
