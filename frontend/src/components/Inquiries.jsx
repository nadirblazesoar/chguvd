import React, { useState, useEffect } from 'react';
import { MessageCircle, ArrowLeft, CheckCircle, Clock, Mail, User, Send, Loader2, X } from 'lucide-react';
import API from '../api';
import { toast } from 'react-toastify';
import { Card, Badge, Button } from './ui';

const Inquiries = ({ onBack }) => {
  const [inquiries, setInquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [, setRefreshInterval] = useState(null);
  const [replyingTo, setReplyingTo] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [sendingReply, setSendingReply] = useState(false);

  useEffect(() => {
    fetchInquiries();
    // Poll for new messages every 5 seconds (only sync, don't show loading)
    const interval = setInterval(() => fetchInquiries(true), 5000);
    setRefreshInterval(interval);
    return () => clearInterval(interval);
  }, []);

  const fetchInquiries = async (isBackground = false) => {
    try {
      if (!isBackground) setLoading(true);
      const response = await API.get('/inquiries');
      const inquiriesList = Array.isArray(response.data) ? response.data : [];
      setInquiries(inquiriesList);
    } catch (error) {
      console.error('Error fetching inquiries:', error);
      setInquiries([]);
    } finally {
      if (!isBackground) setLoading(false);
    }
  };

  const handleStatusUpdate = async (inquiryId, newStatus) => {
    try {
      await API.put(`/inquiries/${inquiryId}`, { status: newStatus });
      setInquiries(inquiries.map(inq => 
        inq._id === inquiryId ? { ...inq, status: newStatus } : inq
      ));
      toast.success(`Marked as ${newStatus}`);
    } catch {
      toast.error('Update failed');
    }
  };

  const handleReply = async (inquiryId) => {
    if (!replyText.trim()) {
      toast.error('Reply cannot be empty');
      return;
    }

    try {
      setSendingReply(true);
      await API.post('/inquiries', {
        inquiryId,
        message: replyText,
        type: 'exhibitor-reply'
      });
      
      setReplyingTo(null);
      setReplyText('');
      toast.success('Reply sent!');
      await fetchInquiries();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to send reply');
    } finally {
      setSendingReply(false);
    }
  };

  const filteredInquiries = filter === 'all' 
    ? inquiries 
    : inquiries.filter(inq => inq.status === filter);

  // Calculate stats safely
  const totalVolume = Array.isArray(inquiries) ? inquiries.length : 0;
  const needsAction = Array.isArray(inquiries) ? inquiries.filter(i => i.status === 'open').length : 0;
  const completed = Array.isArray(inquiries) ? inquiries.filter(i => i.status === 'resolved').length : 0;

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-12">
      
      {/* HEADER WITH CONTEXT */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-border pb-6">
        <div className="flex items-center gap-4">
          {onBack && (
            <button 
              onClick={onBack} 
              className="p-2.5 rounded-lg bg-secondary/50 border border-border text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              aria-label="Back"
            >
              <ArrowLeft size={18} />
            </button>
          )}
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="text-xs font-mono font-semibold uppercase tracking-widest text-primary">
                Communications // Attendee Desk
              </span>
            </div>
            <h1 className="font-display font-extrabold text-3xl sm:text-4xl uppercase tracking-tight text-foreground">
              Inquiry Hub
            </h1>
          </div>
        </div>

        {/* STATUS QUICK TABS */}
        <div className="flex bg-secondary/50 p-1 rounded-lg border border-border">
          {['all', 'open', 'resolved'].map((t) => (
            <button
              key={t}
              onClick={() => setFilter(t)}
              className={`px-4 py-1.5 rounded-md text-xs font-mono font-semibold uppercase tracking-wider transition-all cursor-pointer ${
                filter === t ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* STATS OVERVIEW */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <MiniStat label="Total Volume" value={totalVolume} icon={MessageCircle} variant="primary" />
        <MiniStat label="Needs Action" value={needsAction} icon={Clock} variant="warning" />
        <MiniStat label="Completed" value={completed} icon={CheckCircle} variant="success" />
      </div>

      {/* INBOX LIST */}
      <Card className="overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-border bg-secondary/30 flex items-center justify-between">
          <span className="text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground">
            Messages ({filteredInquiries.length})
          </span>
          <Badge variant="outline" className="font-mono text-[10px] capitalize">
            Filter: {filter}
          </Badge>
        </div>

        {loading ? (
          <div className="py-24 flex flex-col items-center justify-center gap-3 text-muted-foreground">
            <Loader2 size={36} className="animate-spin text-primary" />
            <p className="text-xs font-mono uppercase tracking-widest">Syncing Messages...</p>
          </div>
        ) : filteredInquiries.length === 0 ? (
          <div className="py-24 text-center">
            <MessageCircle size={40} className="mx-auto text-muted-foreground mb-3" />
            <p className="text-sm font-semibold text-foreground mb-1">No messages found</p>
            <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider">
              No inquiries logged in the {filter} section
            </p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {filteredInquiries.map((inq) => (
              <InquiryRow 
                key={inq._id} 
                inq={inq} 
                onUpdate={handleStatusUpdate}
                onReply={() => setReplyingTo(inq._id)}
              />
            ))}
          </div>
        )}
      </Card>

      {/* REPLY MODAL */}
      {replyingTo && (
        <ReplyModal
          replyText={replyText}
          setReplyText={setReplyText}
          onSend={() => handleReply(replyingTo)}
          onClose={() => {
            setReplyingTo(null);
            setReplyText('');
          }}
          sending={sendingReply}
        />
      )}
    </div>
  );
};

/* --- SUB COMPONENTS --- */

const MiniStat = ({ label, value, icon: Icon, variant }) => {
  const iconColor = 
    variant === 'success' ? 'text-success bg-success/10 border-success/20' :
    variant === 'warning' ? 'text-warning bg-warning/10 border-warning/20' :
    'text-primary bg-primary/10 border-primary/20';

  return (
    <Card className="p-6 flex items-center justify-between gap-4">
      <div>
        <span className="text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground block mb-1">
          {label}
        </span>
        <p className="font-display font-extrabold text-3xl text-foreground">
          {value}
        </p>
      </div>
      {Icon && (
        <div className={`p-3.5 rounded-lg border flex items-center justify-center ${iconColor}`}>
          <Icon size={22} />
        </div>
      )}
    </Card>
  );
};

const InquiryRow = ({ inq, onUpdate, onReply }) => {
  const isResolved = inq.status === 'resolved';

  return (
    <div className={`p-5 sm:p-6 flex flex-col lg:flex-row gap-6 transition-all hover:bg-secondary/20 ${isResolved ? 'opacity-70' : ''}`}>
      {/* SENDER INFO */}
      <div className="w-full lg:w-64 shrink-0">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 rounded-lg bg-primary/15 border border-primary/30 flex items-center justify-center text-primary flex-shrink-0">
            <User size={18} />
          </div>
          <div className="min-w-0">
            <h4 className="font-display font-bold text-sm uppercase text-foreground truncate">{inq.senderName}</h4>
            <div className="flex items-center gap-1.5 text-muted-foreground mt-0.5">
              <Mail size={11} className="flex-shrink-0" />
              <p className="text-xs font-mono truncate">{inq.senderEmail}</p>
            </div>
          </div>
        </div>
        {inq.boothId?.boothNumber != null && (
          <Badge variant="accent" className="font-mono text-[10px] mt-1">
            Booth #{inq.boothId.boothNumber}
          </Badge>
        )}
      </div>

      {/* MESSAGE BODY */}
      <div className="flex-1 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-mono text-muted-foreground">
            {new Date(inq.createdAt).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })} • {new Date(inq.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </span>
          <Badge 
            variant={isResolved ? 'success' : 'warning'} 
            className="font-mono text-[10px] capitalize gap-1"
          >
            {isResolved ? <CheckCircle size={11} /> : <Clock size={11} />}
            <span>{inq.status}</span>
          </Badge>
        </div>
        <p className="text-sm text-foreground leading-relaxed font-sans pt-1">
          "{inq.message}"
        </p>
      </div>

      {/* ACTIONS */}
      <div className="flex lg:flex-col justify-end gap-2 shrink-0 self-start sm:self-center lg:self-start">
        {!isResolved ? (
          <>
            <Button 
              size="sm"
              variant="primary"
              onClick={onReply}
              className="font-mono text-xs gap-1.5 whitespace-nowrap"
            >
              <MessageCircle size={13} />
              Reply
            </Button>
            <Button 
              size="sm"
              variant="outline"
              onClick={() => onUpdate(inq._id, 'resolved')}
              className="font-mono text-xs text-success hover:text-success border-success/30 hover:bg-success/10 whitespace-nowrap"
            >
              <CheckCircle size={13} />
              Resolve
            </Button>
          </>
        ) : (
          <Button 
            size="sm"
            variant="outline"
            onClick={() => onUpdate(inq._id, 'open')}
            className="font-mono text-xs whitespace-nowrap"
          >
            Re-open
          </Button>
        )}
      </div>
    </div>
  );
};

const ReplyModal = ({ replyText, setReplyText, onSend, onClose, sending }) => {
  return (
    <div className="fixed inset-0 bg-background/80 backdrop-blur-md flex items-center justify-center z-50 p-4">
      <Card className="rounded-2xl p-6 sm:p-8 max-w-lg w-full shadow-2xl animate-in zoom-in-95 duration-200">
        {/* HEADER */}
        <div className="flex items-center justify-between pb-4 mb-4 border-b border-border">
          <h3 className="font-display font-bold text-xl uppercase tracking-tight text-foreground">
            Send Reply
          </h3>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary/60 transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        {/* MESSAGE INPUT */}
        <div className="space-y-4">
          <div>
            <label className="text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground block mb-1.5">
              Your Response
            </label>
            <textarea
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder="Type your response to the attendee..."
              className="w-full bg-secondary/50 border border-border rounded-lg p-3.5 outline-none focus:border-primary focus:ring-1 focus:ring-primary text-sm text-foreground placeholder:text-muted-foreground resize-none h-32 leading-relaxed"
            />
          </div>

          {/* ACTIONS */}
          <div className="flex gap-3 pt-2">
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
              onClick={onSend}
              disabled={sending || !replyText.trim()}
              className="flex-1 font-mono"
            >
              {sending ? (
                <>
                  <Loader2 size={15} className="animate-spin" />
                  Sending...
                </>
              ) : (
                <>
                  <Send size={15} />
                  Send Reply
                </>
              )}
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default Inquiries;
