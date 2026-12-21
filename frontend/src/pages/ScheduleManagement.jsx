// 📡 free trading signals — daily picks: https://194-242-56-10.sslip.io/m/gh
import React, { useState, useEffect, useCallback } from 'react';
import API from '../api';
import { toast } from 'react-toastify';
import { 
  Calendar, 
  Clock, 
  User, 
  Plus, 
  Bookmark, 
  CheckCircle2, 
  Loader2,
  MapPin
} from 'lucide-react';
import { Card, Badge, Button } from './ui';

/**
 * @component ScheduleManagement
 * @description Event timeline and session bookmarking portal.
 * Redesigned with EventSphere Warm Editorial Dark design system.
 */
const ScheduleManagement = ({ role }) => {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchSchedule = useCallback(async () => {
    try {
      setLoading(true);
      const { data } = await API.get('/sessions');
      setSessions(data || []);
    } catch {
      console.error("Schedule Sync Error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSchedule();
  }, [fetchSchedule]);

  const handleBookmark = async (sessionId) => {
    try {
      await API.post(`/sessions/bookmark/${sessionId}`);
      toast.success("Protocol Success: Session Bookmarked.");
      fetchSchedule();
    } catch {
      toast.error("System Alert: Failed to bookmark session.");
    }
  };

  return (
    <div className="w-full space-y-8 pb-16">
      {/* HEADER SECTION */}
      <header className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 border-b border-border pb-6">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-xs font-mono font-semibold uppercase tracking-widest text-primary">
              Timeline // Agenda Stream
            </span>
          </div>
          <h1 className="font-display font-extrabold text-3xl sm:text-4xl uppercase tracking-tight text-foreground">
            Event Timeline
          </h1>
        </div>

        {role === 'admin' && (
          <Badge variant="outline" className="font-mono text-xs">
            Admin View // Read Only
          </Badge>
        )}
      </header>

      {/* SESSION LISTING */}
      {loading ? (
        <div className="py-24 flex flex-col items-center justify-center gap-3 text-muted-foreground">
          <Loader2 className="animate-spin text-primary" size={36} />
          <p className="text-xs font-mono uppercase tracking-widest">Loading timeline...</p>
        </div>
      ) : sessions.length === 0 ? (
        <Card className="p-16 text-center border-dashed border-border">
          <Calendar size={36} className="mx-auto text-muted-foreground mb-3" />
          <p className="text-sm font-semibold text-foreground mb-1">No sessions scheduled</p>
          <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider">
            Check back for newly scheduled keynote events
          </p>
        </Card>
      ) : (
        <div className="space-y-4">
          {sessions.map((session) => (
            <SessionRow 
              key={session._id} 
              session={session} 
              role={role} 
              onBookmark={() => handleBookmark(session._id)} 
            />
          ))}
        </div>
      )}
    </div>
  );
};

const SessionRow = ({ session, role, onBookmark }) => (
  <Card className="p-5 sm:p-6 hover:border-border-strong transition-all flex flex-col md:flex-row items-start md:items-center justify-between gap-6 group">
    <div className="flex items-start gap-5 min-w-0">
      {/* Time Block */}
      <div className="p-3 rounded-lg bg-secondary/60 border border-border min-w-[90px] text-center flex-shrink-0">
        <Clock size={16} className="text-primary mx-auto mb-1.5" />
        <span className="text-xs font-mono font-bold uppercase tracking-tight text-foreground block">
          {session.startTime}
        </span>
      </div>

      {/* Session Details */}
      <div className="min-w-0">
        <h3 className="font-display font-bold text-base sm:text-lg uppercase tracking-tight text-foreground group-hover:text-primary transition-colors truncate">
          {session.title}
        </h3>
        <div className="flex flex-wrap gap-4 mt-2 text-xs font-mono text-muted-foreground">
          {session.speaker && (
            <div className="flex items-center gap-1.5 text-foreground font-semibold">
              <User size={13} className="text-primary" />
              <span>{session.speaker}</span>
            </div>
          )}
          {session.location && (
            <div className="flex items-center gap-1.5">
              <MapPin size={13} className="text-primary" />
              <span>{session.location}</span>
            </div>
          )}
        </div>
      </div>
    </div>

    {/* Actions */}
    <div className="flex items-center gap-3 w-full md:w-auto justify-end flex-shrink-0">
      {role === 'attendee' && (
        <Button 
          type="button"
          onClick={onBookmark}
          variant={session.isBookmarked ? 'primary' : 'outline'}
          size="sm"
          className="font-mono text-xs uppercase gap-1.5"
        >
          {session.isBookmarked ? <CheckCircle2 size={13}/> : <Bookmark size={13}/>}
          <span>{session.isBookmarked ? 'Bookmarked' : 'Add to Schedule'}</span>
        </Button>
      )}
    </div>
  </Card>
);

export default ScheduleManagement;
