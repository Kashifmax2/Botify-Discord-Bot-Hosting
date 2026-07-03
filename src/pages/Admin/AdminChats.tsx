import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../../context/AppContext';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { MessageCircle, Send, ShieldCheck, CheckCheck, ShoppingCart, ArrowLeft, Play, Pause, FileText, Image as ImageIcon, Paperclip, Mic, Square, X, Trash2 } from 'lucide-react';

export const AdminChats: React.FC = () => {
  const { chats, messages, sendMessage, currentUser, closeChat } = useApp();
  const { chatId } = useParams<{ chatId: string }>();
  const navigate = useNavigate();
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordTime, setRecordTime] = useState(0);
  const [pendingAttachment, setPendingAttachment] = useState<{ type: 'image' | 'file' | 'voice'; url: string; name: string } | null>(null);
  const [closingChatId, setClosingChatId] = useState<string | null>(null);
  const [confirmCloseId, setConfirmCloseId] = useState<string | null>(null);

  const handleCloseChat = async (id: string) => {
    setClosingChatId(id);
    try {
      await closeChat(id);
      setConfirmCloseId(null);
      // Navigate away if we just closed the currently open chat
      if (id === selectedChatId) {
        navigate('/admin/chats');
      }
    } catch (err: any) {
      setError(err.message || 'Failed to close chat');
    } finally {
      setClosingChatId(null);
    }
  };

  const chatEndRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordIntervalRef = useRef<number | null>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const selectedChatId = chatId || (chats.length > 0 ? chats[0].id : '');
  const currentChat = chats.find(c => c.id === selectedChatId);
  const currentMessages = messages
    .filter(m => m.chatId === selectedChatId)
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

  const togglePlayVoice = (msgId: string, url: string) => {
    if (playingId === msgId) {
      audioRef.current?.pause();
      setPlayingId(null);
    } else {
      audioRef.current?.pause();
      const audio = new Audio(url);
      audio.onended = () => setPlayingId(null);
      audio.play();
      audioRef.current = audio;
      setPlayingId(msgId);
    }
  };

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, selectedChatId]);

  useEffect(() => {
    if (!chatId && chats.length > 0) {
      navigate(`/admin/chats/${chats[0].id}`, { replace: true });
    }
  }, [chatId, chats, navigate]);

  // Convert file to base64
  const fileToBase64 = (file: File | Blob): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  const handleImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 800 * 1024) {
      setError('Image too large. Max 800KB allowed.');
      return;
    }
    try {
      const base64 = await fileToBase64(file);
      setPendingAttachment({ type: 'image', url: base64, name: file.name });
    } catch {
      setError('Failed to read image.');
    }
    e.target.value = '';
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 800 * 1024) {
      setError('File too large. Max 800KB allowed.');
      return;
    }
    try {
      const base64 = await fileToBase64(file);
      setPendingAttachment({ type: 'file', url: base64, name: file.name });
    } catch {
      setError('Failed to read file.');
    }
    e.target.value = '';
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };
      recorder.onstop = async () => {
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        if (blob.size > 800 * 1024) {
          setError('Voice note too long. Max ~30 sec.');
          stream.getTracks().forEach(t => t.stop());
          return;
        }
        const base64 = await fileToBase64(blob);
        setPendingAttachment({ type: 'voice', url: base64, name: `voice-${Date.now()}.webm` });
        stream.getTracks().forEach(t => t.stop());
      };
      recorder.start();
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
      setRecordTime(0);
      recordIntervalRef.current = window.setInterval(() => {
        setRecordTime(prev => prev + 1);
      }, 1000);
    } catch (err) {
      console.error('Mic error:', err);
      setError('Mic access denied. Please allow microphone permission.');
    }
  };

  const stopRecording = () => {
    mediaRecorderRef.current?.stop();
    setIsRecording(false);
    if (recordIntervalRef.current) {
      clearInterval(recordIntervalRef.current);
      recordIntervalRef.current = null;
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!text.trim() && !pendingAttachment) || !selectedChatId || sending) return;

    setSending(true);
    setError('');

    const msgText = text.trim();
    const attach = pendingAttachment;

    // Clear input UI
    setText('');
    setPendingAttachment(null);

    try {
      if (attach) {
        await sendMessage(selectedChatId, {
          messageType: attach.type,
          text: msgText || '',
          fileUrl: attach.url,
          fileName: attach.name,
        });
      } else {
        await sendMessage(selectedChatId, {
          messageType: 'text',
          text: msgText,
        });
      }
    } catch (err: any) {
      console.error('Admin send error:', err);
      setError(`Failed to send: ${err?.message || 'Unknown error'}`);
      setText(msgText);
      setPendingAttachment(attach);
    } finally {
      setSending(false);
    }
  };

  const formattedTime = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-[#0f172a] flex items-center justify-center">
        <p className="text-gray-400">Please login...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0f172a] text-white pt-20 px-6 pb-12 flex font-sans">
      {/* Sidebar navigation */}
      <div className="w-64 bg-[#111827] border border-white/10 rounded-3xl p-5 hidden md:flex flex-col gap-2 shrink-0 mr-6 h-[calc(100vh-10rem)]">
        <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest pl-3 mb-3">Settings Panel</h3>
        <Link to="/admin" className="flex items-center gap-3 p-3 text-gray-400 hover:bg-white/5 font-medium text-sm rounded-xl transition-all">
          Statistics
        </Link>
        <Link to="/admin/orders" className="flex items-center gap-3 p-3 text-gray-400 hover:bg-white/5 font-medium text-sm rounded-xl transition-all">
          <ShoppingCart className="w-4 h-4" /> Client Orders
        </Link>
        <Link to="/admin/chats" className="flex items-center gap-3 p-3 bg-purple-500/10 text-purple-400 font-bold text-sm rounded-xl border border-purple-500/20">
          <MessageCircle className="w-4 h-4" /> Client Chats
        </Link>
        <Link to="/admin/categories" className="flex items-center gap-3 p-3 text-gray-400 hover:bg-white/5 font-medium text-sm rounded-xl transition-all">
          Categories
        </Link>
      </div>

      {/* Main Inbox */}
      <div className="flex-1 bg-[#111827] border border-white/10 rounded-3xl flex overflow-hidden h-[calc(100vh-10rem)] backdrop-blur-sm">
        {/* Conversations list */}
        <div className="w-full md:w-1/3 border-r border-white/10 flex flex-col">
          <div className="p-4 border-b border-white/10 bg-[#0f172a] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MessageCircle className="w-4 h-4 text-purple-400" />
              <h2 className="text-sm font-bold text-white">Active Dialogs ({chats.length})</h2>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-white/10">
            {chats.length === 0 ? (
              <div className="p-6 text-center text-xs text-gray-500">
                <MessageCircle className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p>No active conversations</p>
              </div>
            ) : (
              chats.map((c) => (
                <div
                  key={c.id}
                  className={`w-full flex items-center group transition-all ${
                    selectedChatId === c.id ? 'bg-purple-500/10 border-l-2 border-purple-500' : 'hover:bg-white/5'
                  }`}
                >
                  <button
                    onClick={() => navigate(`/admin/chats/${c.id}`)}
                    className="flex-1 p-4 flex flex-col text-left min-w-0"
                  >
                    <div className="flex justify-between items-center w-full mb-1">
                      <span className="text-xs font-bold text-white uppercase tracking-tight truncate max-w-[120px]">{c.username}</span>
                      <span className="text-[9px] text-gray-400 font-mono font-bold truncate max-w-[80px]">{c.category}</span>
                    </div>
                    <p className="text-xs text-gray-400 truncate max-w-full font-light italic">
                      {c.lastMessage}
                    </p>
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setConfirmCloseId(c.id);
                    }}
                    title="Close & delete this chat"
                    className="p-2 mr-2 rounded-lg text-gray-500 hover:text-red-400 hover:bg-red-500/10 opacity-0 group-hover:opacity-100 transition-all"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Conversation window */}
        <div className="flex-1 flex flex-col h-full bg-[#0f172a] relative">
          {currentChat ? (
            <>
              {/* Header */}
              <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between bg-[#111827]">
                <div className="flex items-center gap-2">
                  <button onClick={() => navigate('/admin/chats')} className="md:hidden p-2 hover:bg-white/5 rounded-lg">
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <ShieldCheck className="w-5 h-5 text-purple-400" />
                  <div>
                    <h3 className="text-sm font-bold text-white">{currentChat.username}</h3>
                    <p className="text-xs text-gray-400">{currentChat.category}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-[11px] text-green-400 flex items-center gap-1 font-bold">
                    <span className="w-2 h-2 rounded-full bg-green-500" /> Online
                  </span>
                  <button
                    onClick={() => setConfirmCloseId(currentChat.id)}
                    title="Close & delete this chat"
                    className="p-2 rounded-lg bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-400 hover:text-red-300 transition-all"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Messages */}
              <div className="flex-1 p-6 overflow-y-auto space-y-4">
                {currentMessages.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center">
                    <div className="w-16 h-16 bg-purple-500/10 rounded-full flex items-center justify-center mb-4">
                      <MessageCircle className="w-8 h-8 text-purple-400" />
                    </div>
                    <h3 className="text-lg font-bold text-white mb-2">No Messages Yet</h3>
                    <p className="text-sm text-gray-400 max-w-md">
                      Start the conversation with {currentChat.username}
                    </p>
                  </div>
                ) : (
                  currentMessages.map((msg) => {
                    const isMe = msg.senderRole === 'admin';
                    return (
                      <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-[75%] rounded-2xl p-3.5 shadow-sm ${
                          isMe ? 'bg-purple-600 text-gray-100 rounded-br-none border border-purple-500/30' : 'bg-[#111827] text-gray-200 rounded-bl-none border border-white/10'
                        }`}>
                          <div className="flex items-center gap-2 mb-1.5">
                            <span className="text-[10px] font-black uppercase opacity-90">{msg.senderName}</span>
                            <span className="text-[9px] opacity-70">{formattedTime(msg.createdAt)}</span>
                          </div>

                          {msg.messageType === 'image' && msg.fileUrl && (
                            <img src={msg.fileUrl} alt={msg.fileName} className="rounded-lg max-w-full max-h-60 mb-2 cursor-pointer" onClick={() => window.open(msg.fileUrl, '_blank')} />
                          )}

                          {msg.messageType === 'file' && msg.fileUrl && (
                            <a href={msg.fileUrl} download={msg.fileName} className="flex items-center gap-2 bg-black/20 rounded-lg p-2 mb-2 hover:bg-black/30 transition">
                              <FileText className="w-5 h-5" />
                              <span className="text-xs truncate">{msg.fileName}</span>
                            </a>
                          )}

                          {msg.messageType === 'voice' && msg.fileUrl && (
                            <button
                              onClick={() => togglePlayVoice(msg.id, msg.fileUrl!)}
                              className="flex items-center gap-2 bg-black/20 rounded-lg p-2 mb-2 hover:bg-black/30 transition w-full"
                            >
                              {playingId === msg.id ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
                              <div className="flex-1 h-1 bg-white/20 rounded-full overflow-hidden">
                                <div className={`h-full bg-white/60 ${playingId === msg.id ? 'animate-pulse w-full' : 'w-0'}`} />
                              </div>
                              <span className="text-[10px]">Voice Note</span>
                            </button>
                          )}

                          {msg.text && <p className="text-sm leading-relaxed whitespace-pre-line">{msg.text}</p>}
                          {isMe && (
                            <div className="flex justify-end mt-1 text-[9px]">
                              <CheckCheck className="w-3.5 h-3.5 opacity-70" />
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={chatEndRef} />
              </div>

              {/* Error banner */}
              {error && (
                <div className="bg-red-500/10 border-t border-red-500/30 text-red-300 text-xs px-6 py-2 flex justify-between items-center">
                  <span>{error}</span>
                  <button onClick={() => setError('')} className="text-red-400 font-bold">×</button>
                </div>
              )}

              {/* Recording indicator */}
              {isRecording && (
                <div className="bg-red-500/10 border-t border-red-500/30 text-red-300 text-xs px-6 py-2 flex justify-between items-center">
                  <span className="flex items-center gap-2">
                    <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                    Recording... {recordTime}s
                  </span>
                  <button type="button" onClick={stopRecording} className="text-white bg-red-500 px-3 py-1 rounded-lg font-bold flex items-center gap-1">
                    <Square className="w-3 h-3" /> Stop
                  </button>
                </div>
              )}

              {/* Pending attachment preview */}
              {pendingAttachment && (
                <div className="bg-purple-500/10 border-t border-purple-500/30 text-purple-200 text-xs px-6 py-2 flex justify-between items-center">
                  <span className="flex items-center gap-2 truncate">
                    {pendingAttachment.type === 'image' && <ImageIcon className="w-4 h-4" />}
                    {pendingAttachment.type === 'file' && <FileText className="w-4 h-4" />}
                    {pendingAttachment.type === 'voice' && <Mic className="w-4 h-4" />}
                    <span className="truncate">{pendingAttachment.name}</span>
                  </span>
                  <button onClick={() => setPendingAttachment(null)} className="text-red-400 ml-2">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* Input bar */}
              <form onSubmit={handleSend} className="p-4 border-t border-white/10 bg-[#111827] flex items-center gap-2">
                <input ref={imageInputRef} type="file" accept="image/*" onChange={handleImageSelect} className="hidden" />
                <input ref={fileInputRef} type="file" onChange={handleFileSelect} className="hidden" />

                <button
                  type="button"
                  onClick={() => imageInputRef.current?.click()}
                  disabled={sending || isRecording}
                  className="p-3 rounded-xl text-gray-400 hover:text-purple-400 hover:bg-white/5 transition disabled:opacity-30"
                  title="Attach image"
                >
                  <ImageIcon className="w-5 h-5" />
                </button>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={sending || isRecording}
                  className="p-3 rounded-xl text-gray-400 hover:text-purple-400 hover:bg-white/5 transition disabled:opacity-30"
                  title="Attach file"
                >
                  <Paperclip className="w-5 h-5" />
                </button>

                <button
                  type="button"
                  onClick={isRecording ? stopRecording : startRecording}
                  disabled={sending}
                  className={`p-3 rounded-xl transition disabled:opacity-30 ${
                    isRecording ? 'bg-red-500 text-white' : 'text-gray-400 hover:text-purple-400 hover:bg-white/5'
                  }`}
                  title={isRecording ? 'Stop recording' : 'Record voice'}
                >
                  {isRecording ? <Square className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                </button>

                <input
                  type="text"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Type your response..."
                  disabled={sending || isRecording}
                  className="flex-1 bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-purple-500/50 disabled:opacity-50"
                />

                <button
                  type="submit"
                  disabled={(!text.trim() && !pendingAttachment) || sending || isRecording}
                  className="p-3 rounded-xl bg-purple-600 hover:bg-purple-700 disabled:bg-slate-800 disabled:text-gray-600 text-white transition-all"
                >
                  {sending ? (
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <Send className="w-5 h-5" />
                  )}
                </button>
              </form>
            </>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center">
              <div className="w-16 h-16 bg-purple-500/10 rounded-full flex items-center justify-center mb-4">
                <MessageCircle className="w-8 h-8 text-purple-400" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2">Select a Conversation</h3>
              <p className="text-sm text-gray-400">
                {chats.length === 0 ? 'No active chats available' : 'Choose a chat from the list'}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Close Chat Confirmation Modal */}
      {confirmCloseId && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#111827] border border-red-500/30 rounded-2xl p-6 max-w-md w-full">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-3 bg-red-500/10 rounded-xl border border-red-500/20">
                <Trash2 className="w-6 h-6 text-red-400" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white">Close & delete chat?</h3>
                <p className="text-xs text-gray-400">This action cannot be undone</p>
              </div>
            </div>
            <p className="text-sm text-gray-300 mb-6 leading-relaxed">
              The entire conversation, all messages, and the order will be{' '}
              <b className="text-red-400">permanently deleted</b>. Use this when the user's work is complete.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setConfirmCloseId(null)}
                disabled={!!closingChatId}
                className="flex-1 py-2.5 rounded-xl bg-slate-700 hover:bg-slate-600 text-white text-sm font-bold transition-all disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={() => handleCloseChat(confirmCloseId)}
                disabled={!!closingChatId}
                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-sm font-bold transition-all disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {closingChatId ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Closing...
                  </>
                ) : (
                  <>Yes, close & delete</>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
