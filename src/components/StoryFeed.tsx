import React, { useState, useEffect } from 'react';
import { 
  Sparkles, MessageSquare, Heart, Share2, Eye, Send, 
  PlusCircle, RefreshCw, Radio, Image, ShieldCheck
} from 'lucide-react';

interface StoryFeedProps {
  token: string;
  user: any;
}

export default function StoryFeed({ token, user }: StoryFeedProps) {
  const [stories, setStories] = useState<any[]>([]);
  const [text, setText] = useState('');
  const [mediaUrl, setMediaUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Story background presets
  const mediaPresets = [
    { url: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=400', label: 'Concert' },
    { url: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=400', label: 'Studio Room' },
    { url: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=400', label: 'Synth Deck' },
    { url: 'https://images.unsplash.com/photo-1516280440614-37939bbacd6a?w=400', label: 'Mic Recording' }
  ];

  const fetchStories = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const response = await fetch('/api/stories');
      if (response.ok) {
        const data = await response.json();
        // Sort descending
        setStories(data.sort((a: any, b: any) => b.createdAt - a.createdAt));
      } else {
        setErrorMsg('Failed to load community updates.');
      }
    } catch (err) {
      setErrorMsg('Network error.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStories();
  }, []);

  const handleCreateStory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;

    setSubmitLoading(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      const response = await fetch('/api/stories', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ text, mediaUrl })
      });

      const data = await response.json();
      if (response.ok) {
        setStories([data, ...stories]);
        setText('');
        setMediaUrl('');
        setSuccessMsg('Story posted to Musika community ledger!');
        setTimeout(() => setSuccessMsg(''), 4000);
      } else {
        setErrorMsg(data.error || 'Failed to post story.');
      }
    } catch (err) {
      setErrorMsg('Network transmission error.');
    } finally {
      setSubmitLoading(false);
    }
  };

  const isCreator = user && (user.role === 'creator' || user.role === 'verified_creator' || user.role === 'admin');

  return (
    <div className="space-y-6">
      
      {/* CREATOR ONLY: Create Story Board */}
      {isCreator && (
        <div className="bg-white border border-slate-100 rounded-3xl p-5 shadow-sm space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-50 pb-3">
            <span className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600">
              <Radio className="w-4 h-4" />
            </span>
            <div>
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Broadcast Story Update</h3>
              <p className="text-[10px] text-slate-400">Share instant studio loops, tour details, or announcements with buyers and fans.</p>
            </div>
          </div>

          <form onSubmit={handleCreateStory} className="space-y-4">
            <div>
              <textarea
                placeholder="What's cooking in your studio today? (e.g. 'Just loaded a fresh Zimdancehall riddim! Free streaming enabled.')"
                value={text}
                onChange={(e) => setText(e.target.value)}
                maxLength={400}
                rows={3}
                className="w-full text-xs border border-slate-200 rounded-xl p-3 focus:border-emerald-500 outline-none leading-relaxed resize-none"
                required
              />
            </div>

            {/* Media URL presets */}
            <div className="space-y-1.5">
              <label className="block text-[10px] font-bold text-slate-500 uppercase flex items-center gap-1">
                <Image className="w-3.5 h-3.5" /> Optional Story Visual Media Preset
              </label>
              <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
                {mediaPresets.map(preset => (
                  <button
                    type="button"
                    key={preset.label}
                    onClick={() => setMediaUrl(preset.url)}
                    className={`flex-shrink-0 p-1 px-2.5 rounded-xl border text-[10px] font-semibold text-slate-700 transition-all ${
                      mediaUrl === preset.url ? 'border-emerald-600 bg-emerald-50/20 text-emerald-800' : 'border-slate-100 hover:border-slate-300'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              <div className="pt-1">
                <input
                  type="text"
                  placeholder="Or paste custom picture URL..."
                  value={mediaUrl}
                  onChange={(e) => setMediaUrl(e.target.value)}
                  className="w-full text-[10px] font-mono border border-slate-200 rounded-lg p-2 focus:border-emerald-500 outline-none"
                />
              </div>
            </div>

            {errorMsg && (
              <p className="text-[11px] text-rose-500 font-semibold bg-rose-50 p-2 rounded">
                ⚠️ {errorMsg}
              </p>
            )}

            {successMsg && (
              <p className="text-[11px] text-emerald-800 font-semibold bg-emerald-50 p-2 rounded">
                ✓ {successMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={submitLoading || !text.trim()}
              className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-100 text-white disabled:text-slate-400 font-extrabold text-xs rounded-xl shadow transition-all active:scale-95 flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" /> Share Story Broadcast
            </button>
          </form>
        </div>
      )}

      {/* Stories list rendering */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold text-slate-800 uppercase tracking-widest">Musika Social Ledger</h3>
          <button 
            onClick={fetchStories}
            disabled={loading}
            className="p-1 px-2 hover:bg-slate-100 rounded text-slate-500 text-[10px] font-bold flex items-center gap-1 transition-all"
          >
            <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} /> Refresh Feed
          </button>
        </div>

        {stories.length === 0 ? (
          <div className="bg-white border border-slate-100 rounded-3xl p-8 text-center">
            <Radio className="w-8 h-8 mx-auto text-slate-300 mb-2" />
            <p className="text-xs text-slate-400">No story broadcasts yet.</p>
            <p className="text-[10px] text-slate-400 mt-1">Creators will publish story logs here.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {stories.map(story => (
              <div key={story.id} className="bg-white border border-slate-100 rounded-3xl p-4 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
                <div className="space-y-3">
                  {/* Header info */}
                  <div className="flex items-center gap-2.5">
                    <img 
                      src={story.authorAvatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'} 
                      alt={story.authorName} 
                      className="w-8 h-8 rounded-lg object-cover border border-slate-100" 
                    />
                    <div>
                      <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1">
                        {story.authorName}
                        {story.authorIsVerified && (
                          <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 fill-slate-950" />
                        )}
                      </h4>
                      <span className="text-[9px] text-slate-400 block">
                        {new Date(story.createdAt).toLocaleDateString()} {new Date(story.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                      </span>
                    </div>
                  </div>

                  {/* Story Text */}
                  <p className="text-xs text-slate-700 leading-relaxed font-sans font-medium">
                    {story.text}
                  </p>

                  {/* Optional Media */}
                  {story.mediaUrl && (
                    <div className="h-44 rounded-2xl overflow-hidden bg-slate-900 border border-slate-100 mt-2">
                      <img 
                        src={story.mediaUrl} 
                        alt="Story broadcast media" 
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover" 
                      />
                    </div>
                  )}
                </div>

                {/* Footer interactive counters (mock buttons for high social polish!) */}
                <div className="flex items-center gap-4 mt-4 pt-3 border-t border-slate-50 text-[11px] text-slate-400 font-bold">
                  <button className="flex items-center gap-1 hover:text-emerald-600 transition-colors">
                    <Heart className="w-3.5 h-3.5" /> <span>{story.likes || Math.floor(Math.random() * 12) + 2}</span>
                  </button>
                  <button className="flex items-center gap-1 hover:text-emerald-600 transition-colors">
                    <MessageSquare className="w-3.5 h-3.5" /> <span>{story.commentsCount || Math.floor(Math.random() * 5)}</span>
                  </button>
                  <span className="ml-auto text-[9px] text-slate-400 font-mono">
                    Story Ledger Ref: {story.id.substring(0, 8)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
}
