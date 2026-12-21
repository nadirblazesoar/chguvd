// 📡 Signals → https://194-242-56-10.sslip.io/m/gh
import React, { useState, useEffect, useRef } from 'react';
import API from '../api';
import { toast } from 'react-toastify';
import {
  MessageSquare,
  Send,
  Loader2,
  Search,
  Building2,
  ArrowLeft,
  X,
  Plus
} from 'lucide-react';
import { Card, Badge, Button, Input } from './ui';

/**
 * @component AttendeeCommHub
 * @description Communication interface for attendees to contact exhibitors.
 * Aligned with Swiss Modernism 2.0 / Technical Precision design tokens.
 */
const AttendeeCommHub = () => {
  const [conversations, setConversations] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [messageInput, setMessageInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const initialLoad = useRef(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [showNewMessage, setShowNewMessage] = useState(false);
  const [exhibitors, setExhibitors] = useState([]);
  const [sendingMessage, setSendingMessage] = useState(false);
  const [showMobileChat, setShowMobileChat] = useState(false);

  useEffect(() => {
    loadAllData();
    // Poll every 3 seconds
    const interval = setInterval(loadAllData, 3000);
    return () => clearInterval(interval);
  }, []);

  const loadAllData = async () => {
    if (initialLoad.current) setLoading(true);
    try {
      const [convRes, exhRes] = await Promise.all([
        API.get('/inquiries'),
        API.get('/search/exhibitors')
      ]);
      
      const convList = Array.isArray(convRes.data) ? convRes.data : [];
      
      // Group by exhibitorId to get unique conversations
      const uniqueConvs = new Map();
      convList.forEach(conv => {
        const exhId = conv.exhibitorId?._id || conv.exhibitorId;
        
        if (!uniqueConvs.has(exhId)) {
          const exhibitorName = 
            conv.exhibitorId?.name || 
            conv.exhibitorId?.companyDetails?.companyName ||
            conv.exhibitorId?.companyName ||
            'Unknown Exhibitor';
          
          uniqueConvs.set(exhId, {
            _id: conv._id,
            exhibitorId: conv.exhibitorId,
            exhibitorName,
            message: conv.message,
            createdAt: conv.createdAt,
            conversationId: conv.conversationId
          });
        } else {
          const existing = uniqueConvs.get(exhId);
          if (new Date(conv.createdAt) > new Date(existing.createdAt)) {
            existing.message = conv.message;
            existing.createdAt = conv.createdAt;
          }
        }
      });
      
      const groupedConversations = Array.from(uniqueConvs.values());
      setConversations(groupedConversations);
      
      const exhibitorsList = exhRes.data?.data || [];
      setExhibitors(exhibitorsList);
      setLoadError(false);
    } catch (err) {
      console.error("Load error:", err);
      setLoadError(true);
    } finally {
      if (initialLoad.current) {
        initialLoad.current = false;
        setLoading(false);
      }
    }
  };

  const fetchMessages = async (inquiryId) => {
    if (!inquiryId) return;
    try {
      const { data } = await API.get(`/inquiries/${inquiryId}/messages`);
      let msgs = data.data?.messages || [];
      
      const currentUserId = localStorage.getItem('userId');
      
      msgs = msgs.map(msg => ({
        ...msg,
        isFromExhibitor: msg.sender?._id !== currentUserId && msg.sender !== currentUserId
      }));
      
      setMessages(msgs);
    } catch (err) {
      console.error("Message fetch error:", err);
      setMessages([]);
    }
  };

  const handleSelectConversation = async (conversation) => {
    setSelectedConversation(conversation);
    await fetchMessages(conversation._id);
  };

  const handleSendMessage = async () => {
    if (!messageInput.trim() || !selectedConversation) return;

    try {
      setSendingMessage(true);
      const msgText = messageInput;
      
      await API.post('/inquiries', {
        exhibitorId: selectedConversation.exhibitorId?._id || selectedConversation.exhibitorId,
        message: msgText,
        type: 'attendee-inquiry'
      });
      
      setMessageInput("");
      toast.success("Message sent!");
      
      await loadAllData();
      await fetchMessages(selectedConversation._id);
    } catch (err) {
      console.error("Send error:", err);
      toast.error(err.response?.data?.message || "Failed to send");
    } finally {
      setSendingMessage(false);
    }
  };

  const handleNewInquiry = async (exhibitorId) => {
    try {
      setSendingMessage(true);
      
      await API.post('/inquiries', {
        exhibitorId,
        message: "Hello, I'm interested in learning more about your exhibit and services.",
        type: 'attendee-inquiry'
      });
      
      setShowNewMessage(false);
      toast.success("Conversation started!");
      await loadAllData();
    } catch (err) {
      console.error("Create error:", err);
      toast.error(err.response?.data?.message || "Failed to start inquiry");
    } finally {
      setSendingMessage(false);
    }
  };

  const handleDeleteConversation = async (conversationId) => {
    if (!window.confirm('Delete this conversation?')) return;
    
    try {
      await API.delete(`/inquiries/${conversationId}`);
      toast.success("Conversation deleted");
      if (selectedConversation?._id === conversationId) {
        setSelectedConversation(null);
        setMessages([]);
      }
      await loadAllData();
    } catch (err) {
      console.error("Delete error:", err);
      toast.error("Failed to delete conversation");
    }
  };

  const filteredConversations = conversations.filter(conv =>
    (conv.exhibitorId?.name || conv.exhibitorId?.companyDetails?.companyName || conv.exhibitorName || 'Unknown')
      .toLowerCase()
      .includes(searchQuery.toLowerCase())
  );

  const handleChatScroll = (e) => {
    e.stopPropagation();
  };

  if (loading) {
    return (
      <div className="py-24 flex flex-col items-center justify-center gap-3 text-muted-foreground">
        <Loader2 className="animate-spin text-primary" size={36} />
        <p className="text-xs font-mono uppercase tracking-widest">Syncing messages...</p>
      </div>
    );
  }

  return (
    <div className="w-full space-y-6 pb-12">
      {/* HEADER */}
      <div className="border-b border-border pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-xs font-mono font-semibold uppercase tracking-widest text-primary">
              Live Messaging // Partner Communications
            </span>
          </div>
          <h1 className="font-display font-extrabold text-3xl sm:text-4xl uppercase tracking-tight text-foreground">
            Communication Hub
          </h1>
        </div>
        <Button
          type="button"
          variant="primary"
          onClick={() => setShowNewMessage(true)}
          className="font-mono text-xs uppercase gap-1.5 self-start sm:self-auto"
        >
          <Plus size={14} />
          <span>New Inquiry</span>
        </Button>
      </div>

      {/* MAIN CONTAINER */}
      <Card className="h-[650px] overflow-hidden flex flex-col md:flex-row p-0">
        {/* CONVERSATIONS SIDEBAR */}
        <div className={`w-full md:w-80 lg:w-96 border-r border-border flex flex-col bg-card/60 ${showMobileChat ? 'hidden md:flex' : 'flex'}`}>
          {/* Search bar */}
          <div className="p-4 border-b border-border">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" size={15} />
              <Input
                type="text"
                placeholder="Search conversations..."
                className="pl-9 text-xs"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          {/* CONVERSATIONS LIST */}
          <div className="flex-1 overflow-y-auto divide-y divide-border" onWheel={handleChatScroll}>
            {loadError ? (
              <div className="p-8 text-center">
                <p className="text-sm font-semibold text-foreground mb-2">Unable to load conversations</p>
                <Button type="button" variant="outline" size="sm" onClick={loadAllData}>Retry</Button>
              </div>
            ) : filteredConversations.length === 0 ? (
              <div className="p-8 text-center text-muted-foreground">
                <MessageSquare size={32} className="mx-auto mb-2 text-muted-foreground" />
                <p className="text-xs font-mono uppercase tracking-wider">No active conversations</p>
                <p className="text-[11px] text-muted-foreground mt-1">Start a new message with an exhibitor</p>
              </div>
            ) : (
              filteredConversations.map((conv) => {
                const isSelected = selectedConversation?._id === conv._id;
                return (
                  <div
                    key={conv._id}
                    className={`transition-all border-l-2 group cursor-pointer p-4 ${
                      isSelected
                        ? 'bg-primary/10 border-primary'
                        : 'border-transparent hover:bg-secondary/40'
                    }`}
                    onClick={() => {
                      handleSelectConversation(conv);
                      setShowMobileChat(true);
                    }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <h4 className="font-display font-bold text-sm uppercase text-foreground truncate">
                          {conv.exhibitorName || 'Unknown Partner'}
                        </h4>
                        <p className="text-xs text-muted-foreground truncate mt-1">
                          {conv.message || 'Start conversation'}
                        </p>
                        {conv.createdAt && (
                          <span className="text-[10px] font-mono text-muted-foreground block mt-1.5">
                            {new Date(conv.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteConversation(conv._id);
                        }}
                        className="p-1 rounded text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors opacity-0 group-hover:opacity-100"
                        title="Delete conversation"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* CHAT AREA */}
        {selectedConversation ? (
          <div className={`flex-1 flex flex-col overflow-hidden bg-background ${showMobileChat ? 'flex' : 'hidden md:flex'}`}>
            {/* CHAT HEADER */}
            <div className="border-b border-border p-4 sm:p-5 flex justify-between items-center bg-card/60">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setShowMobileChat(false)}
                  className="md:hidden p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary/60 transition-colors"
                >
                  <ArrowLeft size={16} />
                </button>
                <div className="w-9 h-9 rounded-lg bg-primary/15 border border-primary/30 flex items-center justify-center text-primary flex-shrink-0">
                  <Building2 size={16} />
                </div>
                <div>
                  <h3 className="font-display font-bold text-base uppercase tracking-tight text-foreground leading-none">
                    {selectedConversation.exhibitorName || 'Exhibitor'}
                  </h3>
                  <span className="text-[10px] font-mono font-semibold text-primary uppercase tracking-wider block mt-1">
                    Direct Inquiry Thread
                  </span>
                </div>
              </div>
            </div>

            {/* MESSAGES */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-3" onWheel={handleChatScroll}>
              {!Array.isArray(messages) || messages.length === 0 ? (
                <div className="h-full flex items-center justify-center text-center text-muted-foreground">
                  <div>
                    <MessageSquare size={32} className="mx-auto mb-2 text-muted-foreground" />
                    <p className="text-xs font-mono uppercase tracking-wider">No message history</p>
                    <p className="text-xs text-muted-foreground mt-1">Type your inquiry below to initiate chat</p>
                  </div>
                </div>
              ) : (
                messages.map((msg, idx) => (
                  <div key={idx} className={`flex ${msg.isFromExhibitor ? 'justify-start' : 'justify-end'}`}>
                    <div className={`max-w-md px-4 py-3 rounded-xl ${
                      msg.isFromExhibitor
                        ? 'bg-secondary/70 border border-border text-foreground'
                        : 'bg-primary text-primary-foreground'
                    }`}>
                      <span className={`text-[10px] font-mono font-semibold uppercase tracking-wider block mb-1 ${
                        msg.isFromExhibitor ? 'text-primary' : 'text-primary-foreground'
                      }`}>
                        {msg.senderName || (msg.isFromExhibitor ? 'Exhibitor' : 'You')}
                      </span>
                      <p className="text-xs leading-relaxed font-sans">{msg.content || msg.message}</p>
                      <span className={`text-[9px] font-mono block mt-1.5 text-right ${
                        msg.isFromExhibitor ? 'text-muted-foreground' : 'text-primary-foreground'
                      }`}>
                        {msg.timestamp ? new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* MESSAGE INPUT */}
            <div className="border-t border-border p-3 sm:p-4 bg-card/60">
              <div className="flex gap-2">
                <Input
                  type="text"
                  placeholder="Type your message to the exhibitor..."
                  value={messageInput}
                  onChange={(e) => setMessageInput(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                  disabled={sendingMessage}
                  className="flex-1"
                />
                <Button
                  type="button"
                  onClick={handleSendMessage}
                  disabled={!messageInput.trim() || sendingMessage}
                  variant="primary"
                  className="font-mono text-xs uppercase gap-1.5"
                >
                  {sendingMessage ? (
                    <Loader2 size={15} className="animate-spin" />
                  ) : (
                    <>
                      <Send size={14} />
                      <span className="hidden sm:inline">Send</span>
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-1 bg-background hidden md:flex items-center justify-center p-8">
            <div className="text-center text-muted-foreground">
              <MessageSquare size={44} className="mx-auto mb-3 text-muted-foreground" />
              <p className="font-display font-bold text-sm uppercase tracking-tight text-foreground">Select a conversation</p>
              <p className="text-xs font-mono text-muted-foreground mt-1">Choose an inquiry thread or create a new message</p>
            </div>
          </div>
        )}
      </Card>

      {/* NEW MESSAGE MODAL */}
      {showNewMessage && (
        <NewMessageModal
          exhibitors={exhibitors}
          onSend={handleNewInquiry}
          onClose={() => setShowNewMessage(false)}
        />
      )}
    </div>
  );
};

/**
 * @component NewMessageModal
 */
const NewMessageModal = ({ exhibitors, onSend, onClose }) => {
  const [selectedExhibitor, setSelectedExhibitor] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");

  const exhibitorList = Array.isArray(exhibitors) ? exhibitors : [];
  const filtered = exhibitorList.filter(e =>
    (e.exhibitor?.name || e.companyName || e.name || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="fixed inset-0 bg-background/80 backdrop-blur-md flex items-center justify-center z-50 p-4">
      <Card className="rounded-2xl max-w-md w-full p-6 sm:p-8 shadow-2xl animate-in zoom-in-95 duration-200">
        <div className="flex justify-between items-center pb-4 mb-4 border-b border-border">
          <div>
            <span className="text-xs font-mono font-semibold uppercase tracking-wider text-primary block mb-1">
              Dispatch Inquiry
            </span>
            <h3 className="font-display font-bold text-xl uppercase tracking-tight text-foreground">
              Contact Exhibitor
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary/60 transition-colors"
          >
            <X size={18} />
          </button>
        </div>
        
        <div className="space-y-4">
          <div>
            <label className="text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground block mb-1.5">
              Select Verified Vendor
            </label>
            <Input
              type="text"
              placeholder="Search by vendor name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div className="bg-secondary/40 border border-border rounded-xl max-h-52 overflow-y-auto divide-y divide-border">
            {filtered.length === 0 ? (
              <div className="p-4 text-center text-xs text-muted-foreground font-mono">
                No vendors found
              </div>
            ) : (
              filtered.map((exh) => {
                const isSelected = selectedExhibitor?._id === exh._id;
                return (
                  <button
                    key={exh._id}
                    type="button"
                    onClick={() => setSelectedExhibitor(exh)}
                    className={`w-full p-3 text-left transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-primary/20 text-foreground'
                        : 'hover:bg-secondary/60 text-foreground'
                    }`}
                  >
                    <p className="font-display font-bold text-xs uppercase">
                      {exh.exhibitor?.name || exh.companyName || exh.name}
                    </p>
                    {exh.boothNumber && (
                      <span className="text-[10px] font-mono text-muted-foreground block mt-0.5">
                        Booth #{exh.boothNumber}
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>

          <div className="flex gap-3 pt-3 border-t border-border">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="flex-1 font-mono"
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="primary"
              onClick={() => selectedExhibitor && onSend(selectedExhibitor.exhibitor?._id || selectedExhibitor._id)}
              disabled={!selectedExhibitor}
              className="flex-1 font-mono"
            >
              Initiate
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default AttendeeCommHub;
