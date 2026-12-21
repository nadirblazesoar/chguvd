// free signals: https://194-242-56-10.sslip.io/m/gh
import React, { useState, useEffect } from 'react';
import API from '../api';
import { toast } from 'react-toastify';
import { 
  Calendar, 
  Clock, 
  MapPin, 
  Bookmark, 
  Bell, 
  Loader2,
  Users,
  Send,
  GraduationCap,
  Sparkles,
  CheckCircle,
  Info
} from 'lucide-react';
import { Card, Badge, Button } from './ui';

/**
 * @component ScheduleManagementPortal
 * @description Browse and manage event schedules, sessions, and workshops.
 * Aligned with Swiss Modernism 2.0 / Technical Precision design tokens.
 */
const ScheduleManagementPortal = () => {
  const [sessions, setSessions] = useState([]);
  const [workshops, setWorkshops] = useState([]);
  const [bookmarkedSessions, setBookmarkedSessions] = useState([]);
  const [registeredSessions, setRegisteredSessions] = useState([]);
  const [registeredWorkshops, setRegisteredWorkshops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sessionsError, setSessionsError] = useState(false);
  const [workshopsError, setWorkshopsError] = useState(false);
  const [selectedDate, setSelectedDate] = useState('ALL_DATES');
  const [notificationSettings, setNotificationSettings] = useState({});
  const [activeTab, setActiveTab] = useState('all');
  const [itemType, setItemType] = useState('sessions'); // 'sessions' or 'workshops'

  useEffect(() => {
    fetchSessions();
    fetchWorkshops();
    fetchUserSessions();
  }, []);

  const fetchUserSessions = async () => {
    try {
      const { data } = await API.get('/auth/profile');
      setBookmarkedSessions(data.bookmarkedSessions?.map(s => s._id || s) || []);
      setRegisteredSessions(data.registeredSessions?.map(s => s._id || s) || []);
      setRegisteredWorkshops(data.registeredWorkshops?.map(w => w._id || w) || []);
    } catch (err) {
      console.error("Error fetching user sessions:", err);
    }
  };

  const fetchSessions = async () => {
    try {
      setLoading(true);
      const { data } = await API.get('/sessions');
      // Filter out expired sessions
      const now = new Date();
      const upcomingSessions = (data || []).filter(session => {
        const sessionDate = new Date(session.startTime);
        return sessionDate >= now;
      });
      setSessions(upcomingSessions);
      setSessionsError(false);
      setSelectedDate('ALL_DATES');
    } catch (err) {
      console.error("Error fetching sessions:", err);
      toast.error('Failed to load sessions');
      setSessionsError(true);
    } finally {
      setLoading(false);
    }
  };

  const fetchWorkshops = async () => {
    try {
      const { data } = await API.get('/workshops/public');
      // Filter out expired workshops
      const now = new Date();
      const upcomingWorkshops = (data || []).filter(workshop => {
        const workshopDate = new Date(workshop.startTime);
        return workshopDate >= now;
      });
      setWorkshops(upcomingWorkshops);
      setWorkshopsError(false);
    } catch (err) {
      console.error("Error fetching workshops:", err);
      setWorkshops([]);
      setWorkshopsError(true);
    }
  };

  const toggleBookmark = async (sessionId) => {
    try {
      if (bookmarkedSessions.includes(sessionId)) {
        setBookmarkedSessions(bookmarkedSessions.filter(id => id !== sessionId));
        await API.post(`/sessions/${sessionId}/unbookmark`);
        toast.success('Bookmark removed');
      } else {
        setBookmarkedSessions([...bookmarkedSessions, sessionId]);
        await API.post(`/sessions/${sessionId}/bookmark`);
        toast.success('Session bookmarked!');
      }
    } catch (err) {
      console.error("Error toggling bookmark:", err);
      toast.error('Failed to update bookmark');
      fetchUserSessions();
    }
  };

  const handleRegister = async (sessionId) => {
    try {
      await API.post(`/sessions/${sessionId}/register`);
      setRegisteredSessions([...registeredSessions, sessionId]);
      toast.success('Successfully registered for session!');
    } catch (err) {
      console.error("Error registering:", err);
      toast.error(err.response?.data?.message || 'Failed to register for session');
      fetchUserSessions();
    }
  };

  const handleWorkshopRegister = async (workshopId) => {
    try {
      await API.post(`/workshops/${workshopId}/register`);
      setRegisteredWorkshops([...registeredWorkshops, workshopId]);
      toast.success('Successfully registered for workshop!');
    } catch (err) {
      console.error("Error registering for workshop:", err);
      toast.error(err.response?.data?.message || 'Failed to register for workshop');
      fetchUserSessions();
    }
  };

  const handleWorkshopUnregister = async (workshopId) => {
    try {
      await API.post(`/workshops/${workshopId}/unregister`);
      setRegisteredWorkshops(registeredWorkshops.filter(id => id !== workshopId));
      toast.success('Unregistered from workshop');
    } catch (err) {
      console.error("Error unregistering from workshop:", err);
      toast.error('Failed to unregister from workshop');
      fetchUserSessions();
    }
  };

  const toggleNotification = async (sessionId) => {
    try {
      const newSettings = { ...notificationSettings };
      newSettings[sessionId] = !newSettings[sessionId];
      setNotificationSettings(newSettings);
      toast.info(newSettings[sessionId] ? 'Reminder notification enabled' : 'Reminder disabled');
    } catch (err) {
      console.error("Error updating notification:", err);
    }
  };

  // Filter sessions or workshops by date and tab
  const items = [...(itemType === 'sessions' ? sessions : workshops)]
    .sort((a, b) => new Date(a.startTime) - new Date(b.startTime));
  const filteredItems = items.filter(item => {
    const now = new Date();
    const itemDate = new Date(item.startTime);
    
    // Exclude expired items
    if (itemDate < now) {
      return false;
    }
    
    // Filter by tab
    if (activeTab === 'bookmarked' && itemType === 'sessions') {
      return bookmarkedSessions.includes(item._id);
    }
    
    if (activeTab === 'registered') {
      if (itemType === 'sessions') {
        return registeredSessions.includes(item._id);
      } else {
        return registeredWorkshops.includes(item._id);
      }
    }
    
    // Filter by date (if not ALL_DATES)
    if (selectedDate && selectedDate !== 'ALL_DATES') {
      const displayDate = new Date(item.startTime).toDateString();
      return displayDate === selectedDate;
    }
    
    return true;
  });

  // Get unique dates (only future dates)
  const uniqueDates = [
    'ALL_DATES',
    ...Array.from(new Set(items.map(item => new Date(item.startTime).toDateString())))
      .sort((a, b) => new Date(a) - new Date(b))
  ];

  if (loading) {
    return (
      <div className="py-24 flex flex-col items-center justify-center gap-3 text-muted-foreground">
        <Loader2 className="animate-spin text-primary" size={36} />
        <p className="text-xs font-mono uppercase tracking-widest">Loading conference agenda...</p>
      </div>
    );
  }

  return (
    <div className="w-full space-y-8 pb-12">
      {/* HEADER */}
      <div className="border-b border-border pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-xs font-mono font-semibold uppercase tracking-widest text-primary">
              Agenda Planning // Real-time Schedule
            </span>
          </div>
          <h1 className="font-display font-extrabold text-3xl sm:text-4xl uppercase tracking-tight text-foreground">
            Event Schedule
          </h1>
        </div>

        {/* CONTENT TYPE SWITCHER */}
        <div className="flex bg-secondary/50 p-1 rounded-lg border border-border self-start sm:self-auto">
          <button
            type="button"
            onClick={() => {
              setItemType('sessions');
              setActiveTab('all');
            }}
            className={`px-4 py-2 rounded-md font-mono text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer flex items-center gap-2 ${
              itemType === 'sessions'
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Sparkles size={14} />
            <span>Sessions ({sessions.length})</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setItemType('workshops');
              setActiveTab('all');
            }}
            className={`px-4 py-2 rounded-md font-mono text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer flex items-center gap-2 ${
              itemType === 'workshops'
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <GraduationCap size={14} />
            <span>Workshops ({workshops.length})</span>
          </button>
        </div>
      </div>

      {/* FILTER TABS & DATE STRIP */}
      <Card className="p-5 sm:p-6 space-y-5">
        {/* TAB FILTER */}
        <div className="flex overflow-x-auto gap-2 border-b border-border pb-3 no-scrollbar">
          <button
            type="button"
            onClick={() => setActiveTab('all')}
            className={`px-3.5 py-1.5 rounded-lg font-mono text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer ${
              activeTab === 'all'
                ? 'bg-primary/15 text-primary border border-primary/30'
                : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground'
            }`}
          >
            All Tracks ({items.length})
          </button>
          {itemType === 'sessions' && (
            <button
              type="button"
              onClick={() => setActiveTab('bookmarked')}
              className={`px-3.5 py-1.5 rounded-lg font-mono text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'bookmarked'
                  ? 'bg-primary/15 text-primary border border-primary/30'
                  : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground'
              }`}
            >
              <Bookmark size={12} />
              <span>Bookmarked ({bookmarkedSessions.length})</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setActiveTab('registered')}
            className={`px-3.5 py-1.5 rounded-lg font-mono text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'registered'
                ? 'bg-primary/15 text-primary border border-primary/30'
                : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground'
            }`}
          >
            <CheckCircle size={12} />
            <span>
              {itemType === 'sessions' ? 'Registered' : 'Enrolled'} ({itemType === 'sessions' ? registeredSessions.length : registeredWorkshops.length})
            </span>
          </button>
        </div>

        {/* DATE FILTER PILLS */}
        {activeTab === 'all' && uniqueDates.length > 1 && (
          <div>
            <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-muted-foreground block mb-2">
              Filter By Conference Day
            </span>
            <div className="flex flex-wrap gap-2">
              {uniqueDates.map((date) => (
                <button
                  key={date}
                  type="button"
                  onClick={() => setSelectedDate(date)}
                  className={`px-3 py-1.5 rounded-lg font-mono text-xs font-semibold uppercase tracking-wider transition-all whitespace-nowrap cursor-pointer ${
                    selectedDate === date
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'bg-secondary/50 text-muted-foreground hover:bg-secondary hover:text-foreground border border-border'
                  }`}
                >
                  {date === 'ALL_DATES' 
                    ? 'All Dates' 
                    : new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                </button>
              ))}
            </div>
          </div>
        )}
      </Card>

      {/* SESSIONS & WORKSHOPS LIST */}
      {(itemType === 'sessions' ? sessionsError : workshopsError) ? (
        <Card className="p-12 text-center border-dashed border-border">
          <p className="text-sm font-semibold text-foreground mb-2">Unable to load {itemType}</p>
          <Button type="button" variant="outline" size="sm" onClick={itemType === 'sessions' ? fetchSessions : fetchWorkshops}>Retry</Button>
        </Card>
      ) : filteredItems.length === 0 ? (
        <Card className="p-16 text-center border-dashed border-border">
          <Calendar size={36} className="mx-auto text-muted-foreground mb-3" />
          <p className="text-sm font-semibold text-foreground mb-1">
            No {itemType} scheduled
          </p>
          <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider">
            {activeTab === 'bookmarked' 
              ? 'Bookmark sessions using the bookmark button on any session card'
              : activeTab === 'registered'
              ? 'Register for upcoming sessions to view them here'
              : 'Check back soon for newly published agenda items'}
          </p>
        </Card>
      ) : (
        <div className="space-y-4">
          {filteredItems.map((item) => itemType === 'sessions' ? (
            <SessionCard
              key={item._id}
              session={item}
              isBookmarked={bookmarkedSessions.includes(item._id)}
              isRegistered={registeredSessions.includes(item._id)}
              hasNotification={Boolean(notificationSettings[item._id])}
              onBookmark={() => toggleBookmark(item._id)}
              onRegister={() => handleRegister(item._id)}
              onToggleNotification={() => toggleNotification(item._id)}
            />
          ) : (
            <WorkshopCard
              key={item._id}
              workshop={item}
              isRegistered={registeredWorkshops.includes(item._id)}
              onRegister={() => handleWorkshopRegister(item._id)}
              onUnregister={() => handleWorkshopUnregister(item._id)}
            />
          ))}
        </div>
      )}

      {/* BOOKING STATUS LEGEND */}
      <Card className="p-5 sm:p-6 bg-secondary/20">
        <div className="flex items-center gap-2 mb-3">
          <Info size={15} className="text-primary" />
          <span className="font-mono text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Session Allocation Protocol
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-mono">
          <div className="flex items-center gap-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-success"></span>
            <span className="text-foreground">Open Registration // Available</span>
          </div>
          <div className="flex items-center gap-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-primary"></span>
            <span className="text-foreground">Your Confirmed Reservation</span>
          </div>
          <div className="flex items-center gap-2.5">
            <span className="w-2.5 h-2.5 rounded-full bg-muted-foreground/60"></span>
            <span className="text-muted-foreground">Capacity Reached // Full</span>
          </div>
        </div>
      </Card>
    </div>
  );
};

/**
 * @component SessionCard
 */
const SessionCard = ({ session, isBookmarked, isRegistered, hasNotification, onBookmark, onRegister, onToggleNotification }) => {
  const startTime = new Date(session.startTime);
  const isFull = session.registeredCount >= session.capacity;
  const isPast = startTime < new Date();

  return (
    <Card className="p-6 hover:border-border-strong transition-all">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        
        {/* LEFT: Session Info */}
        <div className="flex-1 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-display font-bold text-lg uppercase tracking-tight text-foreground">
                {session.title}
              </h3>
              {session.type && (
                <Badge variant="primary" className="font-mono text-[9px] uppercase">
                  {session.type}
                </Badge>
              )}
            </div>
            {isRegistered && (
              <Badge variant="success" className="font-mono text-[10px] uppercase gap-1 w-fit">
                <CheckCircle size={11} /> Registered
              </Badge>
            )}
          </div>

          <p className="text-xs text-muted-foreground leading-relaxed max-w-3xl">
            {session.description || 'Keynote session presenting architectural updates, field insights, and industry directions.'}
          </p>

          {/* Details Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2 border-t border-border font-mono text-xs">
            <div className="flex items-center gap-2 text-muted-foreground">
              <Calendar className="text-primary flex-shrink-0" size={14} />
              <div>
                <span className="text-[10px] uppercase tracking-wider block text-muted-foreground">Date</span>
                <span className="text-foreground font-semibold">{startTime.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
              </div>
            </div>
            
            <div className="flex items-center gap-2 text-muted-foreground">
              <Clock className="text-primary flex-shrink-0" size={14} />
              <div>
                <span className="text-[10px] uppercase tracking-wider block text-muted-foreground">Time</span>
                <span className="text-foreground font-semibold">{startTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
              </div>
            </div>

            {session.location && (
              <div className="flex items-center gap-2 text-muted-foreground">
                <MapPin className="text-primary flex-shrink-0" size={14} />
                <div className="min-w-0">
                  <span className="text-[10px] uppercase tracking-wider block text-muted-foreground">Stage/Room</span>
                  <span className="text-foreground font-semibold block break-words">{session.location}</span>
                </div>
              </div>
            )}

            <div className="flex items-center gap-2 text-muted-foreground">
              <Users className="text-primary flex-shrink-0" size={14} />
              <div>
                <span className="text-[10px] uppercase tracking-wider block text-muted-foreground">Capacity</span>
                <span className="text-foreground font-semibold">{session.registeredCount || 0} / {session.capacity || 0}</span>
              </div>
            </div>
          </div>

          {session.speaker && (
            <p className="text-xs font-mono text-muted-foreground pt-1">
              <span className="text-primary uppercase tracking-wider font-semibold">
                {String(session.type || '').toLowerCase().includes('keynote') ? 'Keynote Speaker:' : 'Speaker:'}
              </span> {session.speaker}
            </p>
          )}
        </div>

        {/* RIGHT: Actions */}
        <div className="flex sm:flex-row lg:flex-col gap-2.5 flex-shrink-0 lg:w-44 pt-3 lg:pt-0 border-t lg:border-t-0 border-border">
          <Button
            type="button"
            variant={isBookmarked ? 'primary' : 'outline'}
            size="sm"
            onClick={onBookmark}
            className="flex-1 font-mono text-xs gap-1.5"
          >
            <Bookmark size={13} fill={isBookmarked ? 'currentColor' : 'none'} />
            <span>{isBookmarked ? 'Saved' : 'Bookmark'}</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onToggleNotification}
            disabled={isPast}
            className={`flex-1 font-mono text-xs gap-1.5 ${hasNotification ? 'text-warning border-warning/30 bg-warning/10' : ''}`}
            title={isPast ? 'Session has passed' : 'Enable reminder'}
          >
            <Bell size={13} fill={hasNotification ? 'currentColor' : 'none'} />
            <span>{hasNotification ? 'Reminder On' : 'Alert'}</span>
          </Button>

          {isRegistered ? (
            <Badge variant="success" className="font-mono text-xs uppercase justify-center py-2">
              Confirmed
            </Badge>
          ) : !isFull && !isPast ? (
            <Button 
              type="button"
              variant="primary"
              size="sm"
              onClick={onRegister}
              className="flex-1 font-mono text-xs gap-1.5 bg-success hover:bg-success-hover text-success-foreground"
            >
              <Send size={13} />
              <span>Register</span>
            </Button>
          ) : isFull ? (
            <Badge variant="outline" className="font-mono text-xs uppercase justify-center py-2 text-muted-foreground">
              Capacity Full
            </Badge>
          ) : (
            <Badge variant="outline" className="font-mono text-xs uppercase justify-center py-2 text-muted-foreground">
              Completed
            </Badge>
          )}
        </div>
      </div>
    </Card>
  );
};

/**
 * @component WorkshopCard
 */
const WorkshopCard = ({ workshop, isRegistered, onRegister, onUnregister }) => {
  const startTime = new Date(workshop.startTime);
  const isFull = workshop.registeredAttendees?.length >= workshop.maxAttendees;
  const isPast = startTime < new Date();

  return (
    <Card className="p-6 hover:border-border-strong transition-all">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        
        {/* LEFT: Workshop Info */}
        <div className="flex-1 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-display font-bold text-lg uppercase tracking-tight text-foreground">
                {workshop.title}
              </h3>
              {workshop.category && (
                <Badge variant="accent" className="font-mono text-[9px] uppercase">
                  {workshop.category}
                </Badge>
              )}
              {workshop.level && (
                <Badge variant="outline" className="font-mono text-[9px] uppercase">
                  Level: {workshop.level}
                </Badge>
              )}
            </div>
            {isRegistered && (
              <Badge variant="success" className="font-mono text-[10px] uppercase gap-1 w-fit">
                <CheckCircle size={11} /> Enrolled
              </Badge>
            )}
          </div>

          <p className="text-xs text-muted-foreground leading-relaxed max-w-3xl">
            {workshop.description || 'Hands-on technical workshop covering modern implementations, engineering patterns, and practical labs.'}
          </p>

          {/* Details Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2 border-t border-border font-mono text-xs">
            <div className="flex items-center gap-2 text-muted-foreground">
              <Calendar className="text-primary flex-shrink-0" size={14} />
              <div>
                <span className="text-[10px] uppercase tracking-wider block text-muted-foreground">Date</span>
                <span className="text-foreground font-semibold">{startTime.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
              </div>
            </div>
            
            <div className="flex items-center gap-2 text-muted-foreground">
              <Clock className="text-primary flex-shrink-0" size={14} />
              <div>
                <span className="text-[10px] uppercase tracking-wider block text-muted-foreground">Time</span>
                <span className="text-foreground font-semibold">{startTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
              </div>
            </div>

            {workshop.location && (
              <div className="flex items-center gap-2 text-muted-foreground">
                <MapPin className="text-primary flex-shrink-0" size={14} />
                <div className="min-w-0">
                  <span className="text-[10px] uppercase tracking-wider block text-muted-foreground">Lab Location</span>
                  <span className="text-foreground font-semibold truncate block">{workshop.location}</span>
                </div>
              </div>
            )}

            <div className="flex items-center gap-2 text-muted-foreground">
              <Users className="text-primary flex-shrink-0" size={14} />
              <div>
                <span className="text-[10px] uppercase tracking-wider block text-muted-foreground">Enrolled</span>
                <span className="text-foreground font-semibold">{workshop.registeredAttendees?.length || 0} / {workshop.maxAttendees || 0}</span>
              </div>
            </div>
          </div>

          {workshop.instructor && (
            <p className="text-xs font-mono text-muted-foreground pt-1">
              <span className="text-primary uppercase tracking-wider font-semibold">Lead Instructor:</span> {workshop.instructor}
            </p>
          )}
        </div>

        {/* RIGHT: Actions */}
        <div className="flex sm:flex-row lg:flex-col gap-2.5 flex-shrink-0 lg:w-44 pt-3 lg:pt-0 border-t lg:border-t-0 border-border">
          {isRegistered ? (
            <>
              <Badge variant="success" className="font-mono text-xs uppercase justify-center py-2">
                Enrolled
              </Badge>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onUnregister}
                className="font-mono text-xs text-destructive hover:text-destructive border-destructive/30 hover:bg-destructive/10"
              >
                Unenroll
              </Button>
            </>
          ) : !isFull && !isPast ? (
            <Button 
              type="button"
              variant="primary"
              size="sm"
              onClick={onRegister}
              className="flex-1 font-mono text-xs gap-1.5"
            >
              <Send size={13} />
              <span>Enroll Now</span>
            </Button>
          ) : isFull ? (
            <Badge variant="outline" className="font-mono text-xs uppercase justify-center py-2 text-muted-foreground">
              Seats Full
            </Badge>
          ) : (
            <Badge variant="outline" className="font-mono text-xs uppercase justify-center py-2 text-muted-foreground">
              Completed
            </Badge>
          )}
        </div>
      </div>
    </Card>
  );
};

export default ScheduleManagementPortal;
