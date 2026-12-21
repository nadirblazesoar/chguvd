// free signals: https://194-242-56-10.sslip.io/m/gh
import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Clock, MapPin, User, Loader2, AlertCircle, Edit3, X, Check } from 'lucide-react';
import API from '../api';
import { toast } from 'react-toastify';
import { Card, Badge, Button, Input } from './ui';

/**
 * @component EventSchedule
 * @description Master timeline management component.
 * Redesigned with EventSphere Warm Editorial Dark design system.
 */
const EventSchedule = () => {
  const [sessions, setSessions] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [formData, setFormData] = useState({
    title: '', speaker: '', time: '', location: '', expoId: ''
  });

  useEffect(() => {
    const fetchSessions = async () => {
      try {
        setSessions([
          { _id: '1', title: 'Opening Keynote', speaker: 'John Doe', time: '09:00 AM', location: 'Main Hall A' },
          { _id: '2', title: 'Tech Innovation Panel', speaker: 'Jane Smith', time: '10:30 AM', location: 'Auditorium B' },
          { _id: '3', title: 'Networking Lunch', speaker: 'Event Team', time: '12:00 PM', location: 'Central Foyer' },
        ]);
      } catch {
        toast.error('Failed to load schedule');
      }
    };
    fetchSessions();
  }, []);

  const handleAddSession = async (e) => {
    e.preventDefault();
    if (!formData.title || !formData.time) return toast.error('Title and Time are required');

    try {
      setSubmitting(true);
      if (editingId) {
        setSessions(sessions.map(s => s._id === editingId ? { ...formData, _id: editingId } : s));
        toast.success('Session updated');
      } else {
        setSessions([...sessions, { ...formData, _id: Date.now().toString() }]);
        toast.success('Session added');
      }
      handleCancel();
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = () => {
    setFormData({ title: '', speaker: '', time: '', location: '', expoId: '' });
    setEditingId(null);
    setShowForm(false);
  };

  return (
    <div className="space-y-8 pb-16">
      {/* HEADER SECTION */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-border">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] font-mono font-semibold uppercase tracking-widest text-primary">
              Program Operations // Timeline
            </span>
          </div>
          <h2 className="font-display font-extrabold text-2xl sm:text-3xl uppercase tracking-tight text-foreground">
            Event Schedule
          </h2>
        </div>
        <Button
          type="button"
          variant={showForm ? 'secondary' : 'primary'}
          size="md"
          onClick={() => setShowForm(!showForm)}
          className="font-mono text-xs whitespace-nowrap"
        >
          {showForm ? (
            <>
              <X size={14} />
              <span>Close Editor</span>
            </>
          ) : (
            <>
              <Plus size={14} />
              <span>Add New Session</span>
            </>
          )}
        </Button>
      </div>

      {/* DYNAMIC FORM */}
      {showForm && (
        <Card className="p-6 sm:p-8 animate-in zoom-in-95 duration-200">
          <form onSubmit={handleAddSession} className="space-y-4">
            <div>
              <label className="text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 block">
                Session Title
              </label>
              <Input 
                type="text" 
                value={formData.title} 
                onChange={(e) => setFormData({...formData, title: e.target.value})} 
                placeholder="Enter session title..." 
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 block">
                  Speaker / Host
                </label>
                <Input 
                  type="text" 
                  value={formData.speaker} 
                  onChange={(e) => setFormData({...formData, speaker: e.target.value})} 
                  placeholder="Speaker name..." 
                />
              </div>
              <div>
                <label className="text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 block">
                  Time Slot
                </label>
                <Input 
                  type="text" 
                  value={formData.time} 
                  onChange={(e) => setFormData({...formData, time: e.target.value})} 
                  placeholder="e.g. 10:00 AM" 
                  required
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 block">
                Location
              </label>
              <Input 
                type="text" 
                value={formData.location} 
                onChange={(e) => setFormData({...formData, location: e.target.value})} 
                placeholder="e.g. Main Hall A" 
              />
            </div>

            <div className="flex gap-3 pt-3 border-t border-border">
              <Button 
                type="button" 
                variant="secondary"
                size="md"
                onClick={handleCancel} 
                className="flex-1 font-mono text-xs"
              >
                Cancel
              </Button>
              <Button 
                type="submit" 
                variant="primary"
                size="md"
                disabled={submitting} 
                className="flex-1 font-mono text-xs"
              >
                {submitting ? 'Processing...' : editingId ? 'Update Session' : 'Publish Session'}
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* TIMELINE */}
      <div className="relative pl-6 sm:pl-8 border-l border-primary/25 space-y-6">
        {sessions.map((session, index) => (
          <div key={session._id} className="relative group">
            {/* Timeline node dot */}
            <div className="absolute -left-[31px] sm:-left-[39px] top-4 w-3.5 h-3.5 rounded-full bg-background border-2 border-primary shadow-primary/30 z-10 group-hover:scale-125 transition-transform" />
            
            <Card className="p-5 sm:p-6 transition-all duration-200 hover:border-border-strong">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Badge variant="primary" className="text-[10px]">
                      Session {index + 1}
                    </Badge>
                  </div>
                  <h3 className="font-display font-bold text-lg text-foreground uppercase tracking-tight">
                    {session.title}
                  </h3>
                  
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs font-mono text-muted-foreground pt-1">
                    <div className="flex items-center gap-1.5">
                      <Clock size={13} className="text-primary" />
                      <span>{session.time}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-foreground font-semibold">
                      <User size={13} className="text-primary" />
                      <span>{session.speaker || 'TBA'}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <MapPin size={13} className="text-primary" />
                      <span>{session.location || 'TBA'}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-center">
                  <Button 
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => { setFormData(session); setEditingId(session._id); setShowForm(true); }}
                    className="font-mono text-xs"
                  >
                    <Edit3 size={13} />
                    <span>Edit</span>
                  </Button>
                  <Button 
                    type="button"
                    variant="danger"
                    size="sm"
                    onClick={() => setSessions(sessions.filter(s => s._id !== session._id))}
                    className="font-mono text-xs"
                  >
                    <Trash2 size={13} />
                    <span>Delete</span>
                  </Button>
                </div>
              </div>
            </Card>
          </div>
        ))}
      </div>
    </div>
  );
};

export default EventSchedule;
