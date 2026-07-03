import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import {
  Send, Paperclip, Mic, Square, CheckCheck, Bot,
  Info, ShieldCheck, Play, Pause, Image as ImageIcon, FileText, X
} from 'lucide-react';
import { FeedbackModal } from '../components/FeedbackModal';

export const ChatPage: React.FC = () => {
  const { orderId } = useParams<{ orderId: string }>();
  const { messages, sendMessage, currentUser, orders, closeChat, submitFeedback } = useApp();
  const navigate = useNavigate();
  const [closing, setClosing] = useState(false);
  const [showCloseConfirm, setShowCloseConfirm] = useState(false);

  // Feedback fields collected before closing
  const [closeReason, setCloseReason] = useState('');
  const [closeSuggestion, setCloseSuggestion] = useState('');
  const [closeHelpful, setCloseHelpful] = useState('');
  const [closeExpensive, setCloseExpensive] = useState('');
  const [closeError, setCloseError] = useState('');

  const handleCloseChat = async () => {
    if (!orderId) return;

    // Require feedback before closing
    if (!closeReason.trim()) {
      setCloseError('Please tell us the reason for closing this chat.');
      return;
    }
    if (!closeHelpful) {
      setCloseError('Please tell us if our service was helpful.');
      return;
    }

    setCloseError('');
    setClosing(true);
    try {
      // 1) Save feedback first
      await submitFeedback({
        orderId,
        reason: closeReason.trim(),
        suggestion: closeSuggestion.trim(),
        helpful: closeHelpful,
        expensive: closeExpensive || 'Not specified'
      });
      // 2) Then close & cleanup
      await closeChat(orderId);
      navigate('/categories');
    } catch (err: any) {
      setCloseError(err.message || 'Failed to close chat');
      setClosing(false);
    }
  };

  const resetCloseModal = () => {
    setShowCloseConfirm(false);
    setCloseReason('');
    setCloseSuggestion('');
    setCloseHelpful('');
    setCloseExpensive('');
    setCloseError('');
  };

  const order = orders.find(o => o.id === orderId);

  const [text, setText] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [recordDuration, setRecordDuration] = useState(0);
  const [isFeedbackOpen, setIsFeedbackOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [playingId, setPlayingId] = useState<string | null>(null);

  const chatEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (!currentUser) {
      navigate('/login');
      return;
    }
    if (!order && orders.length > 0) {
      navigate('/categories');
    }
  }, [currentUser, order, orders.length, navigate]);

  const chatId = orderId || '';
  const currentMessages = messages
    .filter(m => m.chatId === chatId)
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [currentMessages.length]);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | undefined;
    if (isRecording) {
      interval = setInterval(() => setRecordDuration(prev => prev + 1), 1000);
    } else {
      setRecordDuration(0);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isRecording]);

  if (!order || !currentUser) {
    return (
      <div className="min-h-screen bg-[#0f172a] flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-400">Loading chat...</p>
        </div>
      </div>
    );
  }

  const handleSendText = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || sending) return;
    const messageText = text.trim();
    setText('');
    setSending(true);
    setError('');
    try {
      await sendMessage(chatId, {
        messageType: 'text',
        text: messageText,
      });
    } catch (err) {
      console.error('Send error:', err);
      setError('Failed to send. Please try again.');
      setText(messageText);
    } finally {
      setSending(false);
    }
  };

  const triggerFileUpload = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const file = files[0];

    // 5MB limit for safety with Firestore (no Storage)
    if (file.size > 5 * 1024 * 1024) {
      setError('File too large. Max 5MB allowed.');
      return;
    }

    setSending(true);
    setError('');
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      const isImage = file.type.startsWith('image/');
      await sendMessage(chatId, {
        messageType: isImage ? 'image' : 'file',
        fileName: file.name,
        fileUrl: dataUrl,
        text: isImage ? `📷 ${file.name}` : `📎 ${file.name}`,
      });
    } catch (err) {
      console.error('File upload error:', err);
      setError('Failed to upload file.');
    } finally {
      setSending(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const startRecording = async () => {
    setError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        stream.getTracks().forEach(t => t.stop());

        if (audioBlob.size > 5 * 1024 * 1024) {
          setError('Voice note too long. Max 5MB.');
          return;
        }

        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = reject;
          reader.readAsDataURL(audioBlob);
        });

        setSending(true);
        try {
          await sendMessage(chatId, {
            messageType: 'voice',
            fileUrl: dataUrl,
            text: `🎤 Voice note (${recordDuration}s)`,
          });
        } catch (err) {
          console.error('Voice send error:', err);
          setError('Failed to send voice note.');
        } finally {
          setSending(false);
        }
      };

      recorder.start();
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
    } catch (err) {
      console.error('Mic access denied:', err);
      setError('Microphone access denied. Please allow mic permissions.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const togglePlayVoice = (msgId: string, url: string) => {
    if (playingId === msgId) {
      audioRef.current?.pause();
      setPlayingId(null);
    } else {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      const audio = new Audio(url);
      audio.onended = () => setPlayingId(null);
      audio.play();
      audioRef.current = audio;
      setPlayingId(msgId);
    }
  };

  const formattedTime = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="min-h-screen bg-[#0f172a] text-white flex flex-col md:flex-row pt-16">
      {/* Sidebar Info Panel */}
      <div className="w-full md:w-80 bg-[#111827] border-b md:border-b-0 md:border-r border-white/10 p-6 flex flex-col justify-between shrink-0">
        <div>
          <div className="flex items-center gap-3 mb-6">
            <div className="p-3 bg-purple-500/10 rounded-2xl border border-purple-500/20 text-purple-400">
              <Bot className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-md font-extrabold text-white">{order.category}</h2>
              <span className="text-xs text-gray-400 capitalize">{order.serviceType}</span>
            </div>
          </div>

          <div className="space-y-4 border-t border-white/10 pt-5">
            <div className="flex justify-between text-xs">
              <span className="text-gray-400 font-medium">Reference:</span>
              <span className="text-purple-400 font-mono">{order.id.slice(0, 10)}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-gray-400 font-medium">Budget:</span>
              <span className="text-green-400 font-bold">₨ {order.budget}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-gray-400 font-medium">Deadline:</span>
              <span className="text-gray-200">{order.deadline}</span>
            </div>
            <div className="flex justify-between text-xs items-center pt-2">
              <span className="text-gray-400 font-medium">Status:</span>
              <span className={`px-2 py-1 rounded-md text-[10px] font-bold ${
                order.status === 'Pending' ? 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20' :
                order.status === 'Accepted' ? 'bg-blue-500/10 text-blue-400 border border-blue-500/20' :
                order.status === 'Completed' ? 'bg-green-500/10 text-green-400 border border-green-500/20' :
                'bg-red-500/10 text-red-400 border border-red-500/20'
              }`}>
                {order.status}
              </span>
            </div>
          </div>

          <div className="mt-8 border-t border-white/10 pt-6">
            <h4 className="text-xs font-bold uppercase text-gray-400 tracking-wider mb-4 flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5 text-purple-400" /> Order Progress
            </h4>
            <div className="space-y-4">
              {[
                { label: 'Order Submitted', done: true },
                { label: 'Admin Review', done: order.status !== 'Pending' },
                { label: 'In Progress', done: order.status === 'Accepted' || order.status === 'Completed' },
                { label: 'Completed', done: order.status === 'Completed' }
              ].map((step, idx) => (
                <div key={idx} className="flex items-center gap-3">
                  <div className={`w-3.5 h-3.5 rounded-full border ${step.done ? 'bg-purple-600 border-purple-400' : 'bg-slate-800 border-slate-700'}`} />
                  <span className={`text-xs ${step.done ? 'text-gray-200 font-semibold' : 'text-gray-500'}`}>
                    {step.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {order.status === 'Completed' && (
          <button
            onClick={() => setIsFeedbackOpen(true)}
            className="w-full py-3 bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs rounded-xl transition-all shadow-lg shadow-purple-500/20 mt-4"
          >
            Submit Feedback
          </button>
        )}
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col h-[calc(100vh-4rem)] overflow-hidden">
        {/* Chat Header */}
        <div className="px-6 py-4 border-b border-white/10 bg-[#111827] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <ShieldCheck className="w-6 h-6 text-purple-400" />
            <div>
              <h3 className="text-base font-bold text-white">{order.username}</h3>
              <p className="text-xs text-gray-400">Order #{order.id.slice(0, 8)}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-green-400 flex items-center gap-1.5 font-bold">
              <span className="w-2.5 h-2.5 rounded-full bg-green-500 animate-pulse" /> Active
            </span>

            {/* Order status badge — visible only when work has started */}
            {order.status !== 'Pending' && (
              <span
                className={`text-[10px] uppercase tracking-wider font-bold px-2.5 py-1 rounded-md border ${
                  order.status === 'Accepted'
                    ? 'bg-blue-500/10 text-blue-300 border-blue-500/30'
                    : order.status === 'Completed'
                    ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                    : 'bg-red-500/10 text-red-300 border-red-500/30'
                }`}
                title="Order status"
              >
                {order.status === 'Accepted' ? 'In Progress' : order.status}
              </span>
            )}

            {/* Close button:
                - User can close ONLY if the order is still 'Pending'
                - Admin can always close */}
            {(currentUser.role === 'admin' || order.status === 'Pending') ? (
              <button
                onClick={() => setShowCloseConfirm(true)}
                title="Close & delete this chat"
                className="p-2 rounded-lg bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-400 hover:text-red-300 transition-all"
              >
                <X className="w-4 h-4" />
              </button>
            ) : (
              <span
                title="Order is In Progress — please contact the admin to close this chat"
                className="p-2 rounded-lg bg-slate-700/40 border border-white/5 text-gray-500 cursor-not-allowed"
              >
                <X className="w-4 h-4" />
              </span>
            )}
          </div>
        </div>

        {/* Close Chat with Feedback Modal */}
        {showCloseConfirm && (
          <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-[#111827] border border-red-500/30 rounded-2xl p-6 max-w-lg w-full my-8 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-3 bg-red-500/10 rounded-xl border border-red-500/20">
                  <X className="w-6 h-6 text-red-400" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white">Close this chat</h3>
                  <p className="text-xs text-gray-400">Please share quick feedback before closing</p>
                </div>
              </div>

              <div className="bg-yellow-500/10 border border-yellow-500/30 text-yellow-200 text-xs px-3 py-2 rounded-lg mb-4">
                ⚠ The chat, all messages, and the order will be permanently deleted.
              </div>

              {/* Reason */}
              <div className="mb-3">
                <label className="block text-xs font-bold text-gray-300 mb-1.5 uppercase tracking-wider">
                  Reason for closing <span className="text-red-400">*</span>
                </label>
                <textarea
                  value={closeReason}
                  onChange={(e) => setCloseReason(e.target.value)}
                  rows={2}
                  placeholder="e.g., Work completed, Changed my mind, etc."
                  className="w-full px-3 py-2 bg-slate-800/60 border border-slate-700 rounded-lg text-sm text-white placeholder-gray-500 focus:border-red-500/50 focus:outline-none resize-none"
                  disabled={closing}
                />
              </div>

              {/* Helpful */}
              <div className="mb-3">
                <label className="block text-xs font-bold text-gray-300 mb-1.5 uppercase tracking-wider">
                  Was our service helpful? <span className="text-red-400">*</span>
                </label>
                <div className="flex gap-2">
                  {['Yes', 'Somewhat', 'No'].map(opt => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setCloseHelpful(opt)}
                      disabled={closing}
                      className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all border ${
                        closeHelpful === opt
                          ? 'bg-purple-600 border-purple-400 text-white'
                          : 'bg-slate-800/60 border-slate-700 text-gray-300 hover:border-purple-500/50'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              {/* Pricing */}
              <div className="mb-3">
                <label className="block text-xs font-bold text-gray-300 mb-1.5 uppercase tracking-wider">
                  How was the pricing?
                </label>
                <div className="flex gap-2">
                  {['Fair', 'Expensive', 'Cheap'].map(opt => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setCloseExpensive(opt)}
                      disabled={closing}
                      className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all border ${
                        closeExpensive === opt
                          ? 'bg-purple-600 border-purple-400 text-white'
                          : 'bg-slate-800/60 border-slate-700 text-gray-300 hover:border-purple-500/50'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>

              {/* Suggestion */}
              <div className="mb-4">
                <label className="block text-xs font-bold text-gray-300 mb-1.5 uppercase tracking-wider">
                  Any suggestions? <span className="text-gray-500 normal-case font-normal">(optional)</span>
                </label>
                <textarea
                  value={closeSuggestion}
                  onChange={(e) => setCloseSuggestion(e.target.value)}
                  rows={2}
                  placeholder="How can we improve?"
                  className="w-full px-3 py-2 bg-slate-800/60 border border-slate-700 rounded-lg text-sm text-white placeholder-gray-500 focus:border-purple-500/50 focus:outline-none resize-none"
                  disabled={closing}
                />
              </div>

              {closeError && (
                <div className="bg-red-500/10 border border-red-500/30 text-red-300 text-xs px-3 py-2 rounded-lg mb-3">
                  {closeError}
                </div>
              )}

              <div className="flex gap-3">
                <button
                  onClick={resetCloseModal}
                  disabled={closing}
                  className="flex-1 py-2.5 rounded-xl bg-slate-700 hover:bg-slate-600 text-white text-sm font-bold transition-all disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCloseChat}
                  disabled={closing}
                  className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-sm font-bold transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {closing ? (
                    <>
                      <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Closing...
                    </>
                  ) : (
                    <>Submit & Close</>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Error banner */}
        {error && (
          <div className="bg-red-500/10 border-b border-red-500/30 text-red-300 text-xs px-6 py-2 flex justify-between items-center">
            <span>{error}</span>
            <button onClick={() => setError('')} className="text-red-400 font-bold">×</button>
          </div>
        )}

        {/* Messages */}
        <div className="flex-1 p-6 overflow-y-auto space-y-3 bg-gradient-to-b from-[#0f172a] to-[#111827]">
          {currentMessages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center">
              <div className="w-16 h-16 bg-purple-500/10 rounded-full flex items-center justify-center mb-4">
                <Bot className="w-8 h-8 text-purple-400" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2">Start the Conversation</h3>
              <p className="text-sm text-gray-400 max-w-md">
                Send your first message to begin. Our team will respond soon.
              </p>
            </div>
          ) : (
            currentMessages.map((msg) => {
              const isMe = msg.senderId === currentUser.uid;
              return (
                <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[75%] rounded-2xl p-3 shadow-sm ${
                    isMe
                      ? 'bg-purple-600 text-gray-100 rounded-br-none'
                      : 'bg-[#1e293b] text-gray-200 rounded-bl-none border border-white/10'
                  }`}>
                    <div className="flex items-center gap-2 mb-1.5">
                      <span className="text-[10px] font-black uppercase opacity-90">
                        {msg.senderName}
                      </span>
                      <span className="text-[9px] opacity-60">
                        {formattedTime(msg.createdAt)}
                      </span>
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
                        <span className="text-[10px]">Voice</span>
                      </button>
                    )}

                    <p className="text-sm leading-relaxed whitespace-pre-line">{msg.text}</p>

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

        {/* Recording indicator */}
        {isRecording && (
          <div className="bg-red-500/10 border-t border-red-500/30 px-6 py-2 flex items-center justify-between">
            <span className="text-red-400 text-xs flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
              Recording... {recordDuration}s
            </span>
            <button onClick={stopRecording} className="text-red-400 text-xs font-bold">Stop</button>
          </div>
        )}

        {/* Input */}
        <form onSubmit={handleSendText} className="p-4 border-t border-white/10 bg-[#111827] flex items-center gap-2">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            className="hidden"
            accept="image/*,application/pdf,.doc,.docx,.txt,.zip"
          />
          <button
            type="button"
            onClick={triggerFileUpload}
            disabled={sending || isRecording}
            className="p-3 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-gray-400 transition-all"
            title="Attach file"
          >
            <Paperclip className="w-5 h-5" />
          </button>
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={isRecording ? 'Recording voice...' : 'Type your message...'}
            disabled={isRecording}
            className="flex-1 bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-purple-500/50 disabled:opacity-50"
          />
          <button
            type="button"
            onClick={isRecording ? stopRecording : startRecording}
            disabled={sending}
            className={`p-3 rounded-xl transition-all ${
              isRecording 
                ? 'bg-red-500 text-white animate-pulse' 
                : 'bg-slate-800 hover:bg-slate-700 text-gray-400'
            }`}
            title={isRecording ? 'Stop recording' : 'Record voice'}
          >
            {isRecording ? <Square className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
          </button>
          <button
            type="submit"
            disabled={!text.trim() || sending || isRecording}
            className="p-3 rounded-xl bg-purple-600 hover:bg-purple-700 disabled:bg-slate-800 disabled:text-gray-600 text-white transition-all"
          >
            {sending ? (
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <Send className="w-5 h-5" />
            )}
          </button>
        </form>
      </div>

      <FeedbackModal 
        isOpen={isFeedbackOpen}
        onClose={() => setIsFeedbackOpen(false)}
        orderId={order.id}
      />
      {/* Suppress unused */}
      <div className="hidden"><ImageIcon /></div>
    </div>
  );
};
