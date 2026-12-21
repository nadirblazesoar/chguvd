// 📡 free trading signals — daily picks: https://194-242-56-10.sslip.io/m/gh
import React, { useState, useEffect } from 'react';
import { Search, MapPin, Users, ChevronRight, Loader2, Calendar, X, Ticket } from 'lucide-react';
import API from '../api';
import { toast } from 'react-toastify';
import { Card, Badge, Button, Input, Select } from './ui';

/**
 * @component EventInformationPanel
 * @description Displays available events for registration and browsing with search/filter capabilities.
 * Aligned with Swiss Modernism 2.0 / Technical Precision design tokens.
 */
const EventInformationPanel = () => {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedTheme, setSelectedTheme] = useState('');
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [registering, setRegistering] = useState(false);

  // Define available categories and themes
  const categories = ['Tech', 'Medical', 'Education', 'Business', 'Other'];
  const themes = [
    'Innovation', 
    'Health & Wellness', 
    'Digital Transformation', 
    'Sustainability', 
    'Entrepreneurship', 
    'Industry 4.0', 
    'StartUp Hub', 
    'Enterprise Solutions', 
    'Research & Development', 
    'Other'
  ];

  useEffect(() => {
    fetchEvents();
  }, []);

  const fetchEvents = async () => {
    try {
      setLoading(true);
      const response = await API.get('/expos/public');
      const allEvents = response.data || [];
      
      // Filter out expired events (events with dates in the past)
      const now = new Date();
      const upcomingEvents = allEvents.filter(event => {
        const eventDate = new Date(event.date);
        return eventDate >= now; // Only show future/ongoing events
      }).sort((a, b) => new Date(a.date) - new Date(b.date));
      
      setEvents(upcomingEvents);
      setLoadError(false);
    } catch (error) {
      console.error('Error fetching events:', error);
      toast.error('Failed to load events');
      setEvents([]);
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  };

  const filteredEvents = events.filter(event => {
    const matchesSearch = 
      (event.title || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (event.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (event.description || '').toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesCategory = !selectedCategory || event.category === selectedCategory;
    const matchesTheme = !selectedTheme || event.theme === selectedTheme;
    
    return matchesSearch && matchesCategory && matchesTheme;
  });

  const handleRegister = async (eventId) => {
    try {
      setRegistering(true);
      await API.post('/tickets/register', { expoId: eventId });
      toast.success('Successfully registered for this event!');
      setSelectedEvent(null);
      fetchEvents();
    } catch (error) {
      console.error('Registration error:', error);
      toast.error(error.response?.data?.message || 'Failed to register for this event');
    } finally {
      setRegistering(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-3 text-muted-foreground">
        <Loader2 className="w-9 h-9 text-primary animate-spin" />
        <p className="text-xs font-mono uppercase tracking-widest">Loading public events...</p>
      </div>
    );
  }

  return (
    <div className="w-full space-y-8 pb-12">
      {/* Header */}
      <div className="border-b border-border pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-xs font-mono font-semibold uppercase tracking-widest text-primary">
              Public Schedule // Conference Hub
            </span>
          </div>
          <h2 className="font-display font-extrabold text-3xl sm:text-4xl uppercase tracking-tight text-foreground">
            Explore Events
          </h2>
        </div>
        <Badge variant="outline" className="font-mono text-xs self-start sm:self-auto">
          {filteredEvents.length} Active Events
        </Badge>
      </div>

      {/* Search & Filter Section */}
      <Card className="p-5 sm:p-6 space-y-4">
        {/* Search Bar */}
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" size={17} />
          <Input
            type="text"
            placeholder="Search events by title, description, or focus area..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>

        {/* Category & Theme Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 block">
              Filter by Category
            </label>
            <Select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full bg-secondary/50 border border-border rounded-lg px-4 py-2.5 text-foreground font-semibold text-xs font-mono uppercase tracking-wider focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all cursor-pointer"
            >
              <option value="">All Categories</option>
              {categories.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </Select>
          </div>

          <div>
            <label className="text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 block">
              Filter by Theme
            </label>
            <Select
              value={selectedTheme}
              onChange={(e) => setSelectedTheme(e.target.value)}
              className="w-full bg-secondary/50 border border-border rounded-lg px-4 py-2.5 text-foreground font-semibold text-xs font-mono uppercase tracking-wider focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all cursor-pointer"
            >
              <option value="">All Themes</option>
              {themes.map(theme => (
                <option key={theme} value={theme}>{theme}</option>
              ))}
            </Select>
          </div>
        </div>
      </Card>

      {/* Events Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loadError ? (
          <div className="col-span-full">
            <Card className="p-12 text-center border-dashed border-border">
              <p className="text-sm font-semibold text-foreground mb-2">Events could not be loaded</p>
              <Button type="button" variant="outline" size="sm" onClick={fetchEvents}>Retry</Button>
            </Card>
          </div>
        ) : filteredEvents.length > 0 ? (
          filteredEvents.map((event) => (
            <Card
              key={event._id}
              className="hover:border-border-strong transition-all flex flex-col justify-between group overflow-hidden"
            >
              <div>
                {/* Event Header Banner */}
                <div className="p-5 bg-gradient-to-br from-primary/20 via-primary/5 to-transparent border-b border-border">
                  <h3 className="font-display font-bold text-lg uppercase tracking-tight text-foreground line-clamp-2 group-hover:text-primary transition-colors">
                    {event.title || event.name}
                  </h3>
                </div>

                {/* Event Details */}
                <div className="p-5 space-y-4">
                  <p className="text-muted-foreground text-xs leading-relaxed line-clamp-2">
                    {event.description || 'Event details will be announced soon.'}
                  </p>

                  {/* Category and Theme Badges */}
                  <div className="flex flex-wrap gap-1.5">
                    {event.category && (
                      <Badge variant="primary" className="font-mono text-[9px] uppercase">
                        {event.category}
                      </Badge>
                    )}
                    {event.theme && (
                      <Badge variant="accent" className="font-mono text-[9px] uppercase">
                        {event.theme}
                      </Badge>
                    )}
                  </div>

                  <div className="space-y-2 pt-2 border-t border-border text-xs font-mono">
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Calendar className="w-3.5 h-3.5 text-primary flex-shrink-0" />
                      <span>{new Date(event.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                    </div>

                    <div className="flex items-center gap-2 text-muted-foreground">
                      <MapPin className="w-3.5 h-3.5 text-primary flex-shrink-0" />
                      <span className="truncate">{event.location || 'Location TBA'}</span>
                    </div>

                    {event.attendees && (
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Users className="w-3.5 h-3.5 text-primary flex-shrink-0" />
                        <span>{event.attendees.length} Attendees Registered</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="p-5 pt-0">
                <Button
                  onClick={() => setSelectedEvent(event)}
                  variant="outline"
                  size="sm"
                  className="w-full font-mono text-xs uppercase"
                >
                  <span>View Details & Register</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </Button>
              </div>
            </Card>
          ))
        ) : (
          <div className="col-span-full">
            <Card className="p-16 text-center border-dashed border-border">
              <Calendar size={36} className="mx-auto text-muted-foreground mb-3" />
              <p className="text-sm font-semibold text-foreground mb-1">No events match your criteria</p>
              <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider mb-4">
                Try modifying your query or filter selections
              </p>
              {(searchTerm || selectedCategory || selectedTheme) && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSearchTerm('');
                    setSelectedCategory('');
                    setSelectedTheme('');
                  }}
                  className="font-mono text-xs"
                >
                  Reset Filters
                </Button>
              )}
            </Card>
          </div>
        )}
      </div>

      {/* Event Detail Modal */}
      {selectedEvent && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-md flex items-center justify-center p-4 z-50">
          <Card className="max-w-2xl w-full max-h-[90vh] overflow-y-auto rounded-2xl shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="p-6 sm:p-8 bg-gradient-to-r from-primary/20 via-primary/5 to-transparent border-b border-border flex items-start justify-between gap-4">
              <div>
                <span className="text-xs font-mono font-semibold uppercase tracking-wider text-primary block mb-1">
                  Event Registration
                </span>
                <h2 className="font-display font-extrabold text-2xl uppercase tracking-tight text-foreground">
                  {selectedEvent.title || selectedEvent.name}
                </h2>
              </div>
              <button
                onClick={() => setSelectedEvent(null)}
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary/60 transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-6 sm:p-8 space-y-6">
              <div>
                <span className="text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground block mb-2">
                  Event Brief
                </span>
                <p className="text-sm text-foreground leading-relaxed font-sans">
                  {selectedEvent.description || 'Comprehensive industry expo with keynote addresses, live demonstration booths, and specialized roundtables.'}
                </p>
              </div>

              {/* Category and Theme Badges in Modal */}
              <div className="flex flex-wrap gap-2">
                {selectedEvent.category && (
                  <Badge variant="primary" className="font-mono text-xs uppercase">
                    Category: {selectedEvent.category}
                  </Badge>
                )}
                {selectedEvent.theme && (
                  <Badge variant="accent" className="font-mono text-xs uppercase">
                    Theme: {selectedEvent.theme}
                  </Badge>
                )}
              </div>

              <div className="space-y-3 p-4 bg-secondary/40 border border-border rounded-xl font-mono text-xs">
                <div className="flex items-center gap-3 text-muted-foreground">
                  <Calendar className="w-4 h-4 text-primary flex-shrink-0" />
                  <span className="text-foreground">
                    {new Date(selectedEvent.date).toLocaleString('en-US', {
                      dateStyle: 'full',
                      timeStyle: 'short'
                    })}
                  </span>
                </div>

                <div className="flex items-center gap-3 text-muted-foreground">
                  <MapPin className="w-4 h-4 text-primary flex-shrink-0" />
                  <span className="text-foreground">{selectedEvent.location || 'Location TBA'}</span>
                </div>

                {selectedEvent.attendees && (
                  <div className="flex items-center gap-3 text-muted-foreground">
                    <Users className="w-4 h-4 text-primary flex-shrink-0" />
                    <span className="text-foreground">{selectedEvent.attendees.length} Attendees Registered</span>
                  </div>
                )}
              </div>

              <div className="flex gap-3 pt-4 border-t border-border flex-col sm:flex-row">
                <Button
                  onClick={() => setSelectedEvent(null)}
                  variant="outline"
                  className="flex-1 font-mono"
                >
                  Close
                </Button>
                <Button
                  onClick={() => handleRegister(selectedEvent._id)}
                  disabled={registering}
                  variant="primary"
                  className="flex-1 font-mono"
                >
                  {registering ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Registering...</span>
                    </>
                  ) : (
                    <>
                      <Ticket className="w-4 h-4" />
                      <span>Register Now</span>
                    </>
                  )}
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};

export default EventInformationPanel;
