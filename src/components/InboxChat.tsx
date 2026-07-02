import React, { useState, useEffect, useRef } from 'react';
import { 
  MessageSquare, Send, RefreshCw, CheckCircle, Clock, XCircle, 
  UserCheck, ChevronRight, ArrowLeft, ShieldCheck
} from 'lucide-react';

interface InboxChatProps {
  token: string;
  currentUser: any;
}

export default function InboxChat({ token, currentUser }: InboxChatProps) {
  const [threads, setThreads] = useState<any[]>([]);
  const [activeThread, setActiveThread] = useState<any | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [newMessageText, setNewMessageText] = useState('');
  const [loading, setLoading] = useState(false);
  const [msgLoading, setMsgLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const fetchThreads = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const response = await fetch('/api/chat/threads', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setThreads(data);
      } else {
        setErrorMsg('Failed to load chats.');
      }
    } catch (err) {
      setErrorMsg('Connection error.');
    } finally {
      setLoading(false);
    }
  };

  const fetchMessages = async (threadId: string) => {
    setMsgLoading(true);
    try {
      const response = await fetch(`/api/chat/threads/${threadId}/messages`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setMessages(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setMsgLoading(false);
    }
  };

  useEffect(() => {
    fetchThreads();
  }, []);

  useEffect(() => {
    if (activeThread) {
      fetchMessages(activeThread.id);
      // Auto scroll to bottom
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 300);
    }
  }, [activeThread]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeThread || !newMessageText.trim()) return;

    try {
      const response = await fetch(`/api/chat/threads/${activeThread.id}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ text: newMessageText })
      });

      const data = await response.json();
      if (response.ok) {
        setMessages([...messages, data]);
        setNewMessageText('');
        fetchThreads(); // Refresh thread list for last message text
        setTimeout(() => {
          messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        }, 100);
      } else {
        setErrorMsg(data.error || 'Failed to send message.');
      }
    } catch (err) {
      setErrorMsg('Network error.');
    }
  };

  const handleAcceptThread = async (threadId: string) => {
    try {
      const response = await fetch(`/api/chat/threads/${threadId}/accept`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        setSuccessMsg('Chat request accepted!');
        fetchThreads();
        if (activeThread && activeThread.id === threadId) {
          const data = await response.json();
          setActiveThread(data.thread);
        }
        setTimeout(() => setSuccessMsg(''), 3000);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeclineThread = async (threadId: string) => {
    if (!window.confirm('Decline this chat request?')) return;
    try {
      const response = await fetch(`/api/chat/threads/${threadId}/decline`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        setSuccessMsg('Chat request declined.');
        fetchThreads();
        if (activeThread && activeThread.id === threadId) {
          setActiveThread(null);
        }
        setTimeout(() => setSuccessMsg(''), 3000);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const getRecipientInfo = (thread: any) => {
    if (thread.participant1Id === currentUser.id) {
      return {
        id: thread.participant2Id,
        name: thread.participant2Name,
        avatar: thread.participant2AvatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'
      };
    } else {
      return {
        id: thread.participant1Id,
        name: thread.participant1Name,
        avatar: thread.participant1AvatarUrl || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150'
      };
    }
  };

  return (
    <div className="bg-white border border-slate-100 rounded-2xl shadow-sm overflow-hidden h-[500px] flex">
      {/* Threads column */}
      <div className={`w-full md:w-1/3 border-r border-slate-100 flex flex-col h-full ${activeThread ? 'hidden md:flex' : 'flex'}`}>
        <div className="p-4 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-slate-800">
            <MessageSquare className="w-4 h-4 text-emerald-600" />
            <h3 className="text-xs font-bold uppercase tracking-wider">Inbox Conversations</h3>
          </div>
          <button 
            onClick={fetchThreads}
            disabled={loading}
            className="p-1 rounded hover:bg-slate-200 text-slate-500 transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-50">
          {threads.length === 0 ? (
            <div className="p-8 text-center">
              <MessageSquare className="w-8 h-8 mx-auto text-slate-300 mb-2" />
              <p className="text-xs text-slate-400">No active chat threads yet.</p>
              <p className="text-[10px] text-slate-400 mt-1">Visit creator profiles to initiate instant messaging.</p>
            </div>
          ) : (
            threads.map(thread => {
              const recipient = getRecipientInfo(thread);
              const isPending = thread.status === 'pending';
              const isInitiator = thread.initiatedBy === currentUser.id;
              const hasAccepted = thread.acceptedBy?.includes(currentUser.id);

              return (
                <div 
                  key={thread.id}
                  onClick={() => setActiveThread(thread)}
                  className={`p-3 cursor-pointer hover:bg-slate-50/80 transition-all flex items-center gap-3 relative ${
                    activeThread?.id === thread.id ? 'bg-emerald-50/30 border-l-2 border-emerald-500' : ''
                  }`}
                >
                  <img src={recipient.avatar} alt={recipient.name} className="w-10 h-10 rounded-xl object-cover" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-800 truncate">{recipient.name}</span>
                      <span className="text-[9px] text-slate-400 font-mono">
                        {thread.lastMessageAt ? new Date(thread.lastMessageAt).toLocaleDateString() : ''}
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-500 truncate mt-0.5">{thread.lastMessageText}</p>
                    
                    {/* Handshake/Status indicator badges */}
                    <div className="flex items-center gap-1.5 mt-1">
                      {thread.status === 'accepted' ? (
                        <span className="text-[8px] bg-emerald-50 text-emerald-700 font-bold px-1.5 py-0.5 rounded-full flex items-center gap-0.5">
                          <CheckCircle className="w-2.5 h-2.5" /> Handshake Secure
                        </span>
                      ) : thread.status === 'declined' ? (
                        <span className="text-[8px] bg-rose-50 text-rose-700 font-bold px-1.5 py-0.5 rounded-full flex items-center gap-0.5">
                          <XCircle className="w-2.5 h-2.5" /> Declined
                        </span>
                      ) : (
                        <span className="text-[8px] bg-amber-50 text-amber-700 font-bold px-1.5 py-0.5 rounded-full flex items-center gap-0.5">
                          <Clock className="w-2.5 h-2.5 animate-pulse" /> Awaiting Accept
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Active Chat column */}
      <div className={`flex-1 flex flex-col h-full bg-slate-50/50 ${!activeThread ? 'hidden md:flex items-center justify-center p-8' : 'flex'}`}>
        {!activeThread ? (
          <div className="text-center max-w-sm">
            <span className="p-4 bg-emerald-50 text-emerald-600 rounded-full inline-block mb-3">
              <MessageSquare className="w-8 h-8" />
            </span>
            <h3 className="text-sm font-bold text-slate-800">Zimbabwe Sound Connections</h3>
            <p className="text-xs text-slate-400 mt-1">
              Connect directly and securely with license buyers, digital creators, and music artists. Select a thread from the list to begin chatting.
            </p>
          </div>
        ) : (
          <>
            {/* Chat Header */}
            <div className="p-3 border-b border-slate-100 bg-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <button 
                  onClick={() => setActiveThread(null)}
                  className="p-1 rounded hover:bg-slate-100 text-slate-500 md:hidden"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <img 
                  src={getRecipientInfo(activeThread).avatar} 
                  alt={getRecipientInfo(activeThread).name} 
                  className="w-8 h-8 rounded-lg object-cover" 
                />
                <div>
                  <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1">
                    {getRecipientInfo(activeThread).name}
                  </h4>
                  <span className="text-[9px] text-slate-400 uppercase font-mono tracking-wider">
                    Thread ID: {activeThread.id}
                  </span>
                </div>
              </div>

              {/* Action Buttons for Handshake Acceptance */}
              <div className="flex items-center gap-1.5">
                {activeThread.status === 'pending' && (
                  !activeThread.acceptedBy?.includes(currentUser.id) ? (
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleAcceptThread(activeThread.id)}
                        className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold rounded flex items-center gap-1 transition-colors"
                      >
                        <UserCheck className="w-3.5 h-3.5" /> Accept Connection
                      </button>
                      <button
                        onClick={() => handleDeclineThread(activeThread.id)}
                        className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-bold rounded transition-colors"
                      >
                        Decline
                      </button>
                    </div>
                  ) : (
                    <span className="text-[10px] text-amber-600 bg-amber-50 border border-amber-100 px-2 py-0.5 rounded-full font-bold flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 animate-spin" /> Awaiting recipient accept
                    </span>
                  )
                )}
              </div>
            </div>

            {/* Success/Error Banners */}
            {successMsg && (
              <p className="p-2 bg-emerald-50 text-emerald-800 text-[10px] font-bold text-center border-b border-emerald-100 animate-fade-in">
                ✓ {successMsg}
              </p>
            )}

            {/* Chat Messages Scrolling Pane */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {activeThread.status !== 'accepted' && (
                <div className="bg-amber-50 border border-amber-100 p-4 rounded-xl text-center space-y-2">
                  <Clock className="w-6 h-6 mx-auto text-amber-600 animate-bounce" />
                  <h5 className="text-xs font-bold text-amber-900">Double-Sided Connection Mandate</h5>
                  <p className="text-[10px] text-amber-800 max-w-xs mx-auto leading-normal">
                    This conversation is pending double acceptance. Both client and seller must explicitly accept this connection request before delivery of messages is permitted.
                  </p>
                </div>
              )}

              {activeThread.status === 'accepted' && messages.map(msg => {
                const isMe = msg.senderId === currentUser.id;
                return (
                  <div 
                    key={msg.id}
                    className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}
                  >
                    <div className={`max-w-xs p-3 rounded-2xl text-xs relative ${
                      isMe 
                        ? 'bg-slate-900 text-white rounded-tr-none' 
                        : 'bg-white text-slate-800 border border-slate-100 rounded-tl-none shadow-sm'
                    }`}>
                      <span className="block text-[8px] font-bold opacity-60 mb-0.5">{msg.senderName}</span>
                      <p className="leading-relaxed">{msg.text}</p>
                      <span className="block text-[8px] font-mono text-right mt-1 opacity-50">
                        {new Date(msg.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                      </span>
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            {/* Send Message Form (Only active if accepted) */}
            <div className="p-3 bg-white border-t border-slate-100">
              <form onSubmit={handleSendMessage} className="flex gap-2">
                <input
                  type="text"
                  disabled={activeThread.status !== 'accepted'}
                  placeholder={activeThread.status === 'accepted' ? 'Type your message...' : 'Connection must be accepted to chat'}
                  value={newMessageText}
                  onChange={(e) => setNewMessageText(e.target.value)}
                  className="flex-1 text-xs border border-slate-200 rounded-xl p-2.5 px-4 focus:border-emerald-500 outline-none disabled:bg-slate-50 disabled:cursor-not-allowed"
                />
                <button
                  type="submit"
                  disabled={activeThread.status !== 'accepted' || !newMessageText.trim()}
                  className="p-2.5 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-100 text-white disabled:text-slate-400 rounded-xl transition-all flex items-center justify-center cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
