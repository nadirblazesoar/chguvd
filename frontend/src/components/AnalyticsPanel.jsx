import React, { useState, useEffect, useCallback } from 'react';
import { BarChart3, TrendingUp, Users, Building2, Calendar, Activity, Loader2, Clock, MapPin, User, BookOpen } from 'lucide-react';
import API from '../api';
import { toast } from 'react-toastify';
import { Card, Badge, Button } from './ui';

/**
 * @component AnalyticsPanel
 * @description Real-time analytics, foot-traffic monitoring and telemetry for expos.
 * Redesigned with EventSphere Warm Editorial Dark design system.
 */
const AnalyticsPanel = ({ expoId }) => {
  const [analytics, setAnalytics] = useState(null);
  const [boothTraffic, setBoothTraffic] = useState([]);
  const [sessionPopularity, setSessionPopularity] = useState([]);
  const [workshopPopularity, setWorkshopPopularity] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');

  const fetchAnalytics = useCallback(async () => {
    try {
      setLoading(true);
      const [analyticsRes, trafficRes, sessionRes, workshopRes, boothsRes] = await Promise.all([
        API.get(`/analytics/expo/${expoId}`),
        API.get(`/analytics/booth-traffic/${expoId}`).catch(() => ({ data: { data: [] } })),
        API.get(`/analytics/session-analytics/${expoId}`).catch(() => ({ data: { data: [] } })),
        API.get(`/analytics/workshop-analytics/${expoId}`).catch(() => ({ data: { data: [] } })),
        API.get(`/booths/expo/${expoId}`).catch(() => ({ data: [] }))
      ]);

      // Calculate accurate metrics from booth data
      const boothsData = boothsRes.data || [];
      const occupiedCount = boothsData.filter(b => b.status === 'occupied' || b.status === 'approved' || !!b.exhibitor).length;
      const totalBooths = boothsData.length;
      const freeBooths = totalBooths - occupiedCount;
      const uniqueExhibitors = new Set(boothsData.filter(b => b.exhibitor).map(b => b.exhibitor._id || b.exhibitor)).size;

      setAnalytics({
        ...analyticsRes.data.data,
        boothAnalytics: {
          occupied: occupiedCount,
          total: totalBooths,
          available: freeBooths,
          conversionRate: totalBooths > 0 ? `${((occupiedCount / totalBooths) * 100).toFixed(1)}%` : '0%'
        },
        exhibitorAnalytics: {
          ...analyticsRes.data.data?.exhibitorAnalytics,
          total: uniqueExhibitors
        },
        sessionAnalytics: analyticsRes.data.data?.sessionAnalytics || { totalSessions: 0 },
        workshopAnalytics: analyticsRes.data.data?.workshopAnalytics || { totalWorkshops: 0 }
      });
      setBoothTraffic(trafficRes.data.data || []);
      setSessionPopularity(sessionRes.data.data || []);
      setWorkshopPopularity(workshopRes.data.data || []);
    } catch (err) {
      console.error(err);
      toast.error('Failed to fetch analytics');
    } finally {
      setLoading(false);
    }
  }, [expoId]);

  useEffect(() => {
    if (expoId) {
      fetchAnalytics();
    }
  }, [expoId, fetchAnalytics]);

  if (!expoId) {
    return (
      <div className="border border-dashed border-border rounded-xl p-12 text-center bg-card/30">
        <p className="text-xs font-mono uppercase tracking-widest text-muted-foreground">Select an expo to view analytics</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="py-24 flex flex-col justify-center items-center gap-3">
        <Loader2 className="animate-spin text-primary" size={32} />
        <p className="text-xs font-mono uppercase tracking-widest text-muted-foreground">Aggregating Venue Telemetry...</p>
      </div>
    );
  }

  const tabs = [
    { id: 'overview', label: 'Executive Overview' },
    { id: 'booths', label: 'Booth Foot-Traffic' },
    { id: 'sessions', label: 'Session Velocity' },
    { id: 'workshops', label: 'Workshop Demand' }
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-[10px] font-mono font-semibold uppercase tracking-widest text-primary">
              Telemetry & Insights // Real-time
            </span>
          </div>
          <h3 className="font-display font-extrabold text-2xl sm:text-3xl uppercase tracking-tight text-foreground">
            Analytics & Reports
          </h3>
          <p className="text-muted-foreground text-xs mt-0.5">
            Real-time venue performance metrics, registration velocity, and attendance tracking.
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 p-1.5 bg-secondary/50 rounded-xl border border-border overflow-x-auto">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 rounded-lg font-mono text-xs font-semibold uppercase tracking-wider whitespace-nowrap flex-shrink-0 transition-all cursor-pointer ${
              activeTab === tab.id
                ? 'bg-primary text-primary-foreground shadow-sm shadow-primary/20'
                : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Overview Tab */}
      {activeTab === 'overview' && analytics && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5 gap-4 sm:gap-6">
          {/* Booth Metrics */}
          <Card className="p-5 sm:p-6 flex flex-col justify-between hover:border-primary/40 transition-all duration-200 group">
            <div className="flex items-center justify-between mb-4">
              <div className="w-10 h-10 rounded-lg bg-primary/15 border border-primary/30 flex items-center justify-center text-primary">
                <Building2 size={18} />
              </div>
              <Badge variant="success">Active</Badge>
            </div>
            <div>
              <p className="text-muted-foreground text-[10px] font-mono font-semibold uppercase tracking-wider mb-1">
                Occupied Booths
              </p>
              <p className="font-display font-extrabold text-2xl sm:text-3xl text-foreground tracking-tight whitespace-nowrap">
                {analytics.boothAnalytics.occupied} / {analytics.boothAnalytics.total}
              </p>
            </div>
            <p className="text-[11px] font-mono text-primary font-semibold mt-3 pt-3 border-t border-border flex flex-wrap items-center gap-x-1.5 gap-y-1">
              <span>{analytics.boothAnalytics.conversionRate}</span>
              <span className="text-muted-foreground font-normal">conversion rate</span>
            </p>
          </Card>

          {/* Available Booths */}
          <Card className="p-5 sm:p-6 flex flex-col justify-between hover:border-primary/40 transition-all duration-200 group">
            <div className="flex items-center justify-between mb-4">
              <div className="w-10 h-10 rounded-lg bg-success/15 border border-success/30 flex items-center justify-center text-success">
                <Activity size={18} />
              </div>
              <Badge variant="primary">Available</Badge>
            </div>
            <div>
              <p className="text-muted-foreground text-[10px] font-mono font-semibold uppercase tracking-wider mb-1">
                Free Booths
              </p>
              <p className="font-display font-extrabold text-2xl sm:text-3xl text-foreground tracking-tight">
                {analytics.boothAnalytics.available}
              </p>
            </div>
            <p className="text-[11px] font-mono text-success font-semibold mt-3 pt-3 border-t border-border">
              Ready for allocation
            </p>
          </Card>

          {/* Total Exhibitors */}
          <Card className="p-5 sm:p-6 flex flex-col justify-between hover:border-primary/40 transition-all duration-200 group">
            <div className="flex items-center justify-between mb-4">
              <div className="w-10 h-10 rounded-lg bg-primary/15 border border-primary/30 flex items-center justify-center text-primary">
                <Users size={18} />
              </div>
              <Badge variant="outline">Verified</Badge>
            </div>
            <div>
              <p className="text-muted-foreground text-[10px] font-mono font-semibold uppercase tracking-wider mb-1">
                Exhibitors
              </p>
              <p className="font-display font-extrabold text-2xl sm:text-3xl text-foreground tracking-tight">
                {analytics.exhibitorAnalytics.total}
              </p>
            </div>
            <p className="text-[11px] font-mono text-primary font-semibold mt-3 pt-3 border-t border-border">
              Registered entities
            </p>
          </Card>

          {/* Sessions Count */}
          <Card className="p-5 sm:p-6 flex flex-col justify-between hover:border-primary/40 transition-all duration-200 group">
            <div className="flex items-center justify-between mb-4">
              <div className="w-10 h-10 rounded-lg bg-warning/15 border border-warning/30 flex items-center justify-center text-warning">
                <Calendar size={18} />
              </div>
              <Badge variant="accent">Stages</Badge>
            </div>
            <div>
              <p className="text-muted-foreground text-[10px] font-mono font-semibold uppercase tracking-wider mb-1">
                Sessions
              </p>
              <p className="font-display font-extrabold text-2xl sm:text-3xl text-foreground tracking-tight">
                {analytics.sessionAnalytics.totalSessions || sessionPopularity.length}
              </p>
            </div>
            <p className="text-[11px] font-mono text-warning font-semibold mt-3 pt-3 border-t border-border">
              Scheduled events
            </p>
          </Card>

          {/* Workshops Count */}
          <Card className="p-5 sm:p-6 flex flex-col justify-between hover:border-primary/40 transition-all duration-200 group">
            <div className="flex items-center justify-between mb-4">
              <div className="w-10 h-10 rounded-lg bg-primary/15 border border-primary/30 flex items-center justify-center text-primary">
                <BookOpen size={18} />
              </div>
              <Badge variant="success">Learning</Badge>
            </div>
            <div>
              <p className="text-muted-foreground text-[10px] font-mono font-semibold uppercase tracking-wider mb-1">
                Workshops
              </p>
              <p className="font-display font-extrabold text-2xl sm:text-3xl text-foreground tracking-tight">
                {analytics.workshopAnalytics?.totalWorkshops || workshopPopularity.length}
              </p>
            </div>
            <p className="text-[11px] font-mono text-primary font-semibold mt-3 pt-3 border-t border-border">
              Interactive modules
            </p>
          </Card>
        </div>
      )}

      {/* Booth Traffic Tab */}
      {activeTab === 'booths' && (
        <div className="space-y-3.5">
          {boothTraffic.length === 0 ? (
            <div className="border border-dashed border-border rounded-xl p-16 text-center bg-card/30 flex flex-col items-center">
              <Building2 className="text-muted-foreground mb-3" size={32} />
              <h4 className="font-display font-bold text-base uppercase tracking-tight text-foreground mb-1">
                No Booth Activity Recorded
              </h4>
              <p className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
                Exhibitors have not yet claimed booths for this venue.
              </p>
            </div>
          ) : (
            boothTraffic.map((booth, idx) => (
              <Card key={booth._id} className="p-5 sm:p-6 transition-all duration-200 hover:border-border-strong">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-4 flex-1 min-w-0">
                    <div className="w-10 h-10 rounded-lg bg-primary/15 border border-primary/30 flex items-center justify-center font-mono font-bold text-primary text-sm flex-shrink-0">
                      #{idx + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-display font-bold text-foreground uppercase tracking-tight text-base truncate">
                          {booth.companyName || 'Independent Exhibitor'}
                        </span>
                        <Badge variant="primary" className="font-mono text-[10px]">
                          Booth #{booth.boothNumber}
                        </Badge>
                      </div>
                      <p className="text-xs font-mono text-muted-foreground truncate">
                        {booth.exhibitorName} • {booth.email}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5 flex-shrink-0 self-end sm:self-center">
                    <Badge variant={booth.occupancyStatus === 'Active' ? 'success' : 'outline'}>
                      {booth.occupancyStatus || 'Occupied'}
                    </Badge>
                    {booth.staffCount > 0 && (
                      <Badge variant="primary">
                        {booth.staffCount} staff
                      </Badge>
                    )}
                  </div>
                </div>
              </Card>
            ))
          )}
        </div>
      )}

      {/* Sessions Tab */}
      {activeTab === 'sessions' && (
        <div className="space-y-3.5">
          {sessionPopularity.length === 0 ? (
            <div className="border border-dashed border-border rounded-xl p-16 text-center bg-card/30 flex flex-col items-center">
              <Calendar className="text-muted-foreground mb-3" size={32} />
              <h4 className="font-display font-bold text-base uppercase tracking-tight text-foreground mb-1">
                No Session Metrics Available
              </h4>
              <p className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
                No active keynote or stage sessions are assigned to this timeline.
              </p>
            </div>
          ) : (
            sessionPopularity.map(session => (
              <Card key={session.sessionId || session._id} className="p-5 sm:p-6 transition-all duration-200 hover:border-border-strong">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                  <div className="flex-1 min-w-0">
                    <h4 className="font-display font-bold text-foreground uppercase tracking-tight text-base mb-2">
                      {session.title}
                    </h4>
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs font-mono text-muted-foreground">
                      <div className="flex items-center gap-1.5 text-foreground font-semibold">
                        <User size={13} className="text-primary" />
                        <span>{session.speaker || 'TBA'}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <MapPin size={13} className="text-primary" />
                        <span>{session.location || 'TBA'}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Clock size={13} className="text-primary" />
                        <span>
                          {new Date(session.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          {' — '}
                          {new Date(session.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    </div>
                  </div>
                  <Badge variant="primary" className="self-end sm:self-center">
                    Active Session
                  </Badge>
                </div>
              </Card>
            ))
          )}
        </div>
      )}

      {/* Workshops Tab */}
      {activeTab === 'workshops' && (
        <div className="space-y-3.5">
          {workshopPopularity.length === 0 ? (
            <div className="border border-dashed border-border rounded-xl p-16 text-center bg-card/30 flex flex-col items-center">
              <BookOpen className="text-muted-foreground mb-3" size={32} />
              <h4 className="font-display font-bold text-base uppercase tracking-tight text-foreground mb-1">
                No Workshop Metrics Available
              </h4>
              <p className="text-xs font-mono uppercase tracking-wider text-muted-foreground">
                No active workshops are currently registered for this event.
              </p>
            </div>
          ) : (
            workshopPopularity.map(workshop => (
              <Card key={workshop._id} className="p-5 sm:p-6 transition-all duration-200 hover:border-border-strong">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <h4 className="font-display font-bold text-foreground uppercase tracking-tight text-base">
                        {workshop.title}
                      </h4>
                      <Badge variant="primary">
                        {workshop.category || 'Technical'}
                      </Badge>
                      <Badge variant="outline">
                        {workshop.level || 'Beginner'}
                      </Badge>
                      <Badge variant="success">
                        {workshop.attendeeCount || 0}/{workshop.capacity || workshop.maxAttendees || 30} Enrolled
                      </Badge>
                    </div>

                    {workshop.description && (
                      <p className="text-xs text-muted-foreground leading-relaxed mb-3 line-clamp-2">
                        {workshop.description}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs font-mono text-muted-foreground">
                      <div className="flex items-center gap-1.5 text-foreground font-semibold">
                        <User size={13} className="text-primary" />
                        <span>{workshop.instructor}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <MapPin size={13} className="text-primary" />
                        <span>{workshop.location}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Clock size={13} className="text-primary" />
                        <span>
                          {new Date(workshop.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          {' — '}
                          {new Date(workshop.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </Card>
            ))
          )}
        </div>
      )}
    </div>
  );
};

export default AnalyticsPanel;
