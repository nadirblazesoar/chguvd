// 📡 free trading signals — daily picks: https://194-242-56-10.sslip.io/m/gh
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Calendar, 
  Users, 
  MessageSquare, 
  Map, 
  Home, 
  Loader2,
  LogOut,
  ArrowRight,
  Bookmark,
  Building2
} from 'lucide-react';
import API from '../api';
import { Card, Badge, Button } from '../components/ui';

// Subcomponents
import EventInformationPanel from '../components/EventInformationPanel';
import ExhibitorSearchPortal from '../components/ExhibitorSearchPortal';
import ScheduleManagementPortal from '../components/ScheduleManagementPortal';
import AttendeeCommHub from '../components/AttendeeCommHub';

/**
 * @component AttendeeDashboard
 * @description Complete attendee interface with event information, exhibitor search,
 *              schedule management, and communication features.
 * Aligned with Swiss Modernism 2.0 / Technical Precision design tokens.
 */
const AttendeeDashboard = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const navigate = useNavigate();

  const tabs = [
    { id: 'overview', label: 'Overview', icon: Home },
    { id: 'events', label: 'Events', icon: Calendar },
    { id: 'exhibitors', label: 'Exhibitors', icon: Users },
    { id: 'schedule', label: 'Schedule', icon: Map },
    { id: 'messages', label: 'Messages', icon: MessageSquare }
  ];

  const handleLogout = () => {
    localStorage.clear();
    navigate('/auth');
  };

  return (
    <div className="min-h-screen bg-background text-foreground font-sans selection:bg-primary selection:text-primary-foreground">
      {/* NAVIGATION HEADER */}
      <header className="sticky top-0 z-40 bg-card/90 backdrop-blur-xl border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-3 cursor-pointer group" onClick={() => setActiveTab('overview')}>
              <div className="w-10 h-10 rounded-lg bg-primary/15 border border-primary/30 flex items-center justify-center text-primary shadow-sm group-hover:border-primary/50 transition-colors">
                <Calendar size={20} />
              </div>
              <div>
                <h1 className="font-display font-extrabold text-lg sm:text-xl uppercase tracking-tight text-foreground leading-none">
                  ATTENDEE<span className="text-primary italic">PORTAL</span>
                </h1>
                <span className="text-[10px] font-mono font-semibold text-primary uppercase tracking-widest block mt-1">
                  EventSphere // Live Workspace
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="min-h-[44px] flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-mono font-semibold uppercase tracking-wider text-destructive hover:bg-destructive/10 border border-transparent hover:border-destructive/30 transition-all cursor-pointer"
            >
              <LogOut size={14} />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>

          {/* TAB NAVIGATION */}
          <div className="flex overflow-x-auto gap-1.5 sm:gap-2 no-scrollbar pb-0.5">
            {tabs.map(tab => {
              const TabIcon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`min-h-[40px] px-4 py-2 rounded-lg font-mono text-xs font-semibold uppercase tracking-wider whitespace-nowrap transition-all flex items-center gap-2 cursor-pointer ${
                    isActive
                      ? 'bg-primary text-primary-foreground shadow-sm shadow-primary/20 font-bold'
                      : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground'
                  }`}
                >
                  <TabIcon size={14} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 pb-20">
        {/* OVERVIEW TAB */}
        {activeTab === 'overview' && <OverviewSection onNavigate={setActiveTab} />}

        {/* EVENTS TAB */}
        {activeTab === 'events' && <EventInformationPanel />}

        {/* EXHIBITORS TAB */}
        {activeTab === 'exhibitors' && <ExhibitorSearchPortal />}

        {/* SCHEDULE TAB */}
        {activeTab === 'schedule' && <ScheduleManagementPortal />}

        {/* MESSAGES TAB */}
        {activeTab === 'messages' && <AttendeeCommHub />}
      </main>

      {/* FOOTER WATERMARK */}
      <footer className="border-t border-border py-6 px-4 text-center">
        <a
          href="https://github.com/shees-swe"
          target="_blank"
          rel="noopener noreferrer"
          className="text-[11px] font-mono text-muted-foreground hover:text-primary transition-colors tracking-wider"
        >
          Built by Muhammad Shees — © 2026
        </a>
      </footer>
    </div>
  );
};

/**
 * @component OverviewSection
 * @description Dashboard overview with dynamic stats and recent activity fetched from API
 */
const OverviewSection = ({ onNavigate }) => {
  const [stats, setStats] = useState({
    registeredEvents: 0,
    bookmarkedSessions: 0,
    activeConversations: 0,
    boothVisits: 0
  });
  const [upcomingEvents, setUpcomingEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      
      // Fetch user profile to get registered and bookmarked sessions
      const userProfileRes = await API.get('/auth/profile');
      const bookmarkedSessions = userProfileRes.data?.bookmarkedSessions || [];
      const ticketsRes = await API.get('/tickets/my-tickets');
      const registeredExpoIds = new Set(
        (ticketsRes.data || [])
          .map(ticket => ticket.expo?._id || ticket.expo)
          .filter(Boolean)
          .map(expoId => String(expoId))
      );
      
      // Fetch inquiries for active conversations
      const inquiriesRes = await API.get('/inquiries');
      const activeConversationsCount = inquiriesRes.data?.length || 0;

      // Set stats
      setStats({
        registeredEvents: registeredExpoIds.size,
        bookmarkedSessions: bookmarkedSessions.length,
        activeConversations: activeConversationsCount,
        boothVisits: localStorage.getItem('boothVisits') 
          ? parseInt(localStorage.getItem('boothVisits'), 10) 
          : 0
      });

      // Fetch expos for upcoming events display
      const exposRes = await API.get('/expos/public');
      
      // Filter upcoming events (events that haven't started yet)
      const now = new Date();
      const upcoming = (exposRes.data || [])
        .filter(expo => new Date(expo.date) > now)
        .sort((a, b) => new Date(a.date) - new Date(b.date))
        .slice(0, 3); // Show top 3

      setUpcomingEvents(upcoming);
    } catch (err) {
      console.error("Error fetching dashboard data:", err);
      setStats({
        registeredEvents: 0,
        bookmarkedSessions: 0,
        activeConversations: 0,
        boothVisits: 0
      });
      setUpcomingEvents([]);
    } finally {
      setLoading(false);
    }
  };

  const calculateDaysLeft = (eventDate) => {
    const now = new Date();
    const event = new Date(eventDate);
    const daysLeft = Math.ceil((event - now) / (1000 * 60 * 60 * 24));
    return daysLeft > 0 ? daysLeft : 'Today';
  };

  const statData = [
    { label: 'Registered Events', value: stats.registeredEvents, icon: Calendar, variant: 'primary' },
    { label: 'Bookmarked Sessions', value: stats.bookmarkedSessions, icon: Bookmark, variant: 'accent' },
    { label: 'Active Inquiries', value: stats.activeConversations, icon: MessageSquare, variant: 'success' },
    { label: 'Booth Connections', value: stats.boothVisits, icon: Building2, variant: 'warning' }
  ];

  if (loading) {
    return (
      <div className="py-24 flex flex-col items-center justify-center gap-3 text-muted-foreground">
        <Loader2 className="animate-spin text-primary" size={36} />
        <p className="text-xs font-mono uppercase tracking-widest">Loading attendee data...</p>
      </div>
    );
  }

  return (
    <div className="space-y-10">
      {/* WELCOME BANNER */}
      <Card className="p-6 sm:p-8 md:p-10 relative overflow-hidden bg-gradient-to-r from-primary/10 via-secondary/30 to-transparent border-border">
        <div className="relative z-10 max-w-2xl">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-xs font-mono font-semibold uppercase tracking-widest text-primary">
              Live Conference Operations // Active
            </span>
          </div>
          <h2 className="font-display font-extrabold text-2xl sm:text-3xl lg:text-4xl uppercase tracking-tight text-foreground mb-3">
            Welcome Back!
          </h2>
          <p className="text-muted-foreground text-sm leading-relaxed mb-6 font-sans">
            Explore premier expos, connect with verified exhibitors, bookmark keynotes, and coordinate meetings in one unified portal.
          </p>
          <Button 
            onClick={() => onNavigate('events')}
            variant="primary"
            className="font-mono text-xs uppercase"
          >
            Discover Events <ArrowRight size={14} />
          </Button>
        </div>
      </Card>

      {/* STATS GRID - DYNAMIC */}
      <div>
        <div className="mb-4">
          <span className="text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground">
            Activity Overview
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {statData.map((stat, idx) => {
            const Icon = stat.icon;
            const iconStyle = 
              stat.variant === 'primary' ? 'bg-primary/15 text-primary border-primary/30' :
              stat.variant === 'accent' ? 'bg-warning/15 text-warning border-warning/30' :
              stat.variant === 'success' ? 'bg-success/15 text-success border-success/30' :
              'bg-primary/15 text-primary border-primary/30';

            return (
              <Card key={idx} className="p-6 flex items-center justify-between gap-4">
                <div>
                  <span className="text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground block mb-1">
                    {stat.label}
                  </span>
                  <p className="font-display font-extrabold text-3xl text-foreground">
                    {stat.value}
                  </p>
                </div>
                <div className={`w-11 h-11 rounded-lg border flex items-center justify-center flex-shrink-0 ${iconStyle}`}>
                  <Icon size={20} />
                </div>
              </Card>
            );
          })}
        </div>
      </div>

      {/* QUICK ACTIONS */}
      <div>
        <div className="mb-4">
          <span className="text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground">
            Quick Navigation
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
          <ActionCard
            title="Browse Exhibitors"
            description="Explore verified companies, engineering specialties, and spatial booth allocations"
            icon={Users}
            onClick={() => onNavigate('exhibitors')}
          />
          <ActionCard
            title="Manage Schedule"
            description="Track bookmarked sessions, enroll in hands-on workshops, and set reminders"
            icon={Calendar}
            onClick={() => onNavigate('schedule')}
          />
          <ActionCard
            title="Message Exhibitors"
            description="Communicate with booth coordinators and coordinate on-site appointments"
            icon={MessageSquare}
            onClick={() => onNavigate('messages')}
          />
        </div>
      </div>

      {/* UPCOMING EVENTS - DYNAMIC FROM API */}
      <div>
        <div className="mb-4 flex items-center justify-between">
          <span className="text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground">
            Upcoming Featured Expos
          </span>
          {upcomingEvents.length > 0 && (
            <button 
              onClick={() => onNavigate('events')}
              className="text-xs font-mono font-semibold text-primary uppercase hover:underline cursor-pointer"
            >
              View All ({upcomingEvents.length}) →
            </button>
          )}
        </div>

        {upcomingEvents.length === 0 ? (
          <Card className="p-12 text-center border-dashed border-border">
            <Calendar size={36} className="mx-auto text-muted-foreground mb-3" />
            <p className="text-sm font-semibold text-foreground mb-1">No upcoming events scheduled</p>
            <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider">
              Browse public events to discover new upcoming conferences
            </p>
          </Card>
        ) : (
          <div className="space-y-4">
            {upcomingEvents.map((event) => (
              <Card 
                key={event._id} 
                className="p-5 sm:p-6 hover:border-border-strong transition-all cursor-pointer"
                onClick={() => onNavigate('events')}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h4 className="font-display font-bold text-base sm:text-lg uppercase tracking-tight text-foreground mb-1">
                      {event.title}
                    </h4>
                    <p className="text-xs font-mono text-muted-foreground">
                      {new Date(event.date).toLocaleDateString('en-US', { 
                        month: 'short', 
                        day: 'numeric', 
                        year: 'numeric' 
                      })} • {event.location || 'Location TBA'}
                    </p>
                  </div>
                  <div className="flex sm:flex-col items-baseline sm:items-end justify-between sm:justify-center">
                    <span className="font-display font-extrabold text-2xl text-primary leading-none">
                      {calculateDaysLeft(event.date)}
                    </span>
                    <span className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground mt-0.5">
                      {typeof calculateDaysLeft(event.date) === 'number' ? 'days remaining' : ''}
                    </span>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

/**
 * @component ActionCard
 */
const ActionCard = ({ title, description, icon: Icon, onClick }) => (
  <Card 
    onClick={onClick}
    className="p-6 hover:border-border-strong transition-all cursor-pointer group flex flex-col justify-between"
  >
    <div>
      <div className="w-10 h-10 rounded-lg bg-primary/15 border border-primary/30 flex items-center justify-center text-primary mb-4 group-hover:scale-105 transition-transform">
        <Icon size={18} />
      </div>
      <h4 className="font-display font-bold text-base uppercase tracking-tight text-foreground mb-1.5 group-hover:text-primary transition-colors">
        {title}
      </h4>
      <p className="text-xs text-muted-foreground leading-relaxed">
        {description}
      </p>
    </div>
    <div className="mt-4 pt-3 border-t border-border flex items-center gap-1.5 text-xs font-mono font-semibold text-primary uppercase">
      <span>Open Workspace</span>
      <ArrowRight size={13} className="group-hover:translate-x-1 transition-transform" />
    </div>
  </Card>
);

export default AttendeeDashboard;
