// 📡 Trading signals: https://194-242-56-10.sslip.io/m/gh
import React, { useState, useEffect, useCallback, useRef } from 'react';
import API from '../api';
import { toast } from 'react-toastify';
import { 
  Send, 
  MessageSquare, 
  CheckCheck,
  Loader2, 
  ShieldCheck,
  Star
} from 'lucide-react';
import { Card, Badge, Button, Input } from './ui';

/**
 * @component CommunicationHub
 * @description Communication and feedback interface with exhibitors.
 * Redesigned with EventSphere Warm Editorial Dark design system.
 */
const CommunicationHub = ({ currentUserRole }) => {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  const [feedback, setFeedback] = useState({ rating: 5, comment: "" });
  const [isSending, setIsSending] = useState(false);
  const scrollRef = useRef(null);

  const fetchMessages = useCallback(async () => {
    try {
      const { data } = await API.get('/messages');
      setMessages(data || []);
    } catch {
      console.error("Communication Sync Error");
    }
  }, []);

  useEffect(() => {
    fetchMessages();
    const interval = setInterval(fetchMessages, 5000);
    return () => clearInterval(interval);
  }, [fetchMessages]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim()) return;

    setIsSending(true);
    try {
      await API.post('/messages/send', { text: newMessage });
      setNewMessage("");
      fetchMessages();
    } catch {
      toast.error("Transmission Failure: Message not sent.");
    } finally {
      setIsSending(false);
    }
  };

  const submitFeedback = async () => {
    try {
      await API.post('/system/feedback', feedback);
      toast.success("Protocol Success: Feedback Logged.");
      setFeedback({ rating: 5, comment: "" });
    } catch {
      toast.error("Feedback Error: System could not record response.");
    }
  };

  return (
    <div className="w-full space-y-6 pb-12">
      {/* Header */}
      <div className="border-b border-border pb-6">
        <div className="flex items-center gap-2 mb-1.5">
          <span className="text-xs font-mono font-semibold uppercase tracking-widest text-primary">
            Transmission Channel // Live Dispatch
          </span>
        </div>
        <h1 className="font-display font-extrabold text-3xl sm:text-4xl uppercase tracking-tight text-foreground">
          Live Transmission Hub
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* CHAT INTERFACE */}
        <div className="lg:col-span-8">
          <Card className="h-[650px] flex flex-col overflow-hidden p-0">
            <header className="p-5 border-b border-border bg-card/60 flex justify-between items-center">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-primary/15 border border-primary/30 flex items-center justify-center text-primary">
                  <MessageSquare size={18} />
                </div>
                <div>
                  <h3 className="font-display font-bold text-base uppercase tracking-tight text-foreground">
                    Live Channel
                  </h3>
                  <p className="text-[10px] font-mono font-semibold text-success uppercase tracking-wider flex items-center gap-1 mt-0.5">
                    <ShieldCheck size={11} /> Encrypted Stream
                  </p>
                </div>
              </div>
              <Badge variant="primary" className="font-mono text-[10px]">
                {messages.length} Records
              </Badge>
            </header>

            {/* Message Stream */}
            <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-3">
              {messages.length === 0 ? (
                <div className="h-full flex items-center justify-center text-center text-muted-foreground">
                  <div>
                    <MessageSquare size={36} className="mx-auto mb-2 text-muted-foreground" />
                    <p className="text-xs font-mono uppercase tracking-wider">No active transmissions</p>
                    <p className="text-xs text-muted-foreground mt-1">Send a message to initiate protocol</p>
                  </div>
                </div>
              ) : (
                messages.map((msg, index) => {
                  const isUser = msg.sender === currentUserRole;
                  return (
                    <div key={index} className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-md px-4 py-3 rounded-xl ${
                        isUser
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-secondary/70 border border-border text-foreground'
                      }`}>
                        <p className="text-xs font-sans leading-relaxed">{msg.text}</p>
                        <div className={`text-[9px] font-mono mt-1.5 flex items-center justify-end gap-1 ${
                          isUser ? 'text-primary-foreground' : 'text-muted-foreground'
                        }`}>
                          <span>{msg.time}</span>
                          <CheckCheck size={10} />
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={scrollRef} />
            </div>

            {/* Input Area */}
            <form onSubmit={handleSendMessage} className="p-3 sm:p-4 border-t border-border bg-card/60">
              <div className="flex gap-2">
                <Input
                  type="text" 
                  placeholder="Type your message..." 
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  className="flex-1 text-xs"
                />
                <Button 
                  type="submit"
                  disabled={isSending || !newMessage.trim()}
                  variant="primary"
                  className="font-mono text-xs uppercase gap-1.5"
                >
                  {isSending ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
                  <span className="hidden sm:inline">Send</span>
                </Button>
              </div>
            </form>
          </Card>
        </div>

        {/* FEEDBACK SYSTEM */}
        <div className="lg:col-span-4">
          <Card className="p-6 sm:p-8 space-y-4">
            <div className="flex items-center gap-2 mb-2 pb-3 border-b border-border">
              <Star size={18} className="text-primary" />
              <h3 className="font-display font-bold text-lg uppercase tracking-tight text-foreground">
                System Feedback
              </h3>
            </div>

            <p className="text-xs text-muted-foreground leading-relaxed">
              Help us improve venue logistics and digital exhibition infrastructure.
            </p>

            <textarea 
              className="w-full bg-secondary/50 border border-border rounded-lg p-3 text-xs text-foreground placeholder:text-muted-foreground outline-none focus:border-primary focus:ring-1 focus:ring-primary h-36 resize-none leading-relaxed"
              placeholder="Report platform suggestions or operational issues..."
              value={feedback.comment}
              onChange={(e) => setFeedback({...feedback, comment: e.target.value})}
            />

            <Button 
              type="button"
              onClick={submitFeedback}
              variant="primary"
              size="md"
              className="w-full font-mono text-xs uppercase"
            >
              Submit Report
            </Button>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default CommunicationHub;
