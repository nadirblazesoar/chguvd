// free signals: https://194-242-56-10.sslip.io/m/gh
import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Edit2, Trash2, X, Clock, MapPin, User, Loader2, Check } from 'lucide-react';
import API from '../api';
import { toast } from 'react-toastify';
import { Card, Badge, Button, Input } from './ui';

/**
 * @component ScheduleManagementPanel
 * @description Admin panel for managing event schedules and sessions.
 * Redesigned with EventSphere Warm Editorial Dark design system.
 */
const ScheduleManagementPanel = ({ expoId }) => {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    title: '',
    speaker: '',
    location: '',
    description: '',
    startTime: '',
    endTime: '',
    capacity: 50
  });

  const fetchSessions = useCallback(async () => {
    try {
      setLoading(true);
      const { data } = await API.get(`/expos/${expoId}/schedule`);
      setSessions(data.data || []);
    } catch (err) {
      toast.error('Failed to fetch schedule');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [expoId]);

  useEffect(() => {
    if (expoId) {
      fetchSessions();
    }
  }, [expoId, fetchSessions]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);

      if (editingId) {
        await API.put(`/sessions/${editingId}`, {
          ...formData,
          expoId
        });
        toast.success('Session updated successfully');
      } else {
        await API.post('/sessions', {
          ...formData,
          expoId
        });
        toast.success('Session created successfully');
      }

      resetForm();
      setShowModal(false);
      fetchSessions();
    } catch (err) {
      toast.error(editingId ? 'Failed to update session' : 'Failed to create session');
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (session) => {
    setEditingId(session._id);
    setFormData({
      title: session.title,
      speaker: session.speaker,
      location: session.location,
      description: session.description || '',
      startTime: session.startTime?.split('T')[0] + 'T' + session.startTime?.split('T')[1]?.slice(0, 5) || '',
      endTime: session.endTime?.split('T')[0] + 'T' + session.endTime?.split('T')[1]?.slice(0, 5) || '',
      capacity: session.capacity || 50
    });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this session?')) return;

    try {
      await API.delete(`/sessions/${id}`);
      toast.success('Session deleted successfully');
      fetchSessions();
    } catch (err) {
      toast.error('Failed to delete session');
      console.error(err);
    }
  };

  const resetForm = () => {
    setFormData({
      title: '',
      speaker: '',
      location: '',
      description: '',
      startTime: '',
      endTime: '',
      capacity: 50
    });
    setEditingId(null);
  };

  if (!expoId) {
    return (
      <div className="border border-dashed border-border rounded-xl p-12 text-center bg-card/30">
        <p className="text-xs font-mono uppercase tracking-widest text-muted-foreground">Select an expo to manage schedule</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-[10px] font-mono font-semibold uppercase tracking-widest text-primary">
              Program Operations // Sessions
            </span>
          </div>
          <h3 className="font-display font-extrabold text-2xl sm:text-3xl uppercase tracking-tight text-foreground">
            Schedule Management
          </h3>
          <p className="text-muted-foreground text-xs mt-0.5">
            Coordinate keynote presentations, panel sessions, and technical stages.
          </p>
        </div>

        <Button
          type="button"
          variant="primary"
          size="md"
          onClick={() => {
            resetForm();
            setShowModal(true);
          }}
          className="font-mono text-xs whitespace-nowrap"
        >
          <Plus size={16} />
          <span>Add Session</span>
        </Button>
      </div>

      {/* Sessions List */}
      {loading ? (
        <div className="py-20 flex flex-col justify-center items-center gap-3">
          <Loader2 className="animate-spin text-primary" size={32} />
          <p className="text-xs font-mono uppercase tracking-widest text-muted-foreground">Loading Schedule...</p>
        </div>
      ) : sessions.length === 0 ? (
        <div className="border border-dashed border-border rounded-xl p-16 text-center bg-card/30 flex flex-col items-center">
          <div className="w-12 h-12 rounded-lg bg-secondary/80 border border-border flex items-center justify-center text-muted-foreground mb-4">
            <Clock size={24} />
          </div>
          <h4 className="font-display font-bold text-base uppercase tracking-tight text-foreground mb-1">
            No Sessions Scheduled
          </h4>
          <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider">
            Click "Add Session" above to initialize the timeline for this venue.
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {sessions.map(session => (
            <Card key={session._id} className="p-5 sm:p-6 transition-all duration-200 hover:border-border-strong group flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <h4 className="font-display font-bold text-base sm:text-lg uppercase tracking-tight text-foreground">
                    {session.title}
                  </h4>
                </div>

                {session.description && (
                  <p className="text-xs text-muted-foreground leading-relaxed mb-3 line-clamp-2">
                    {session.description}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs font-mono text-muted-foreground">
                  <div className="flex items-center gap-1.5 text-foreground font-semibold">
                    <User size={13} className="text-primary" />
                    <span>{session.speaker}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <MapPin size={13} className="text-primary" />
                    <span>{session.location}</span>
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

              <div className="flex items-center gap-2 self-end sm:self-center flex-shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-border w-full sm:w-auto justify-end">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => handleEdit(session)}
                  className="font-mono text-xs"
                >
                  <Edit2 size={13} />
                  <span>Edit</span>
                </Button>
                <Button
                  type="button"
                  variant="danger"
                  size="sm"
                  onClick={() => handleDelete(session._id)}
                  className="font-mono text-xs"
                >
                  <Trash2 size={13} />
                  <span>Delete</span>
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-md z-[100] flex items-center justify-center p-4">
          <Card className="w-full max-w-xl max-h-[90vh] overflow-y-auto p-6 sm:p-8 relative shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center mb-6 pb-4 border-b border-border">
              <div>
                <span className="text-[10px] font-mono font-semibold uppercase tracking-widest text-primary block">
                  Session Config
                </span>
                <h3 className="font-display font-bold text-xl uppercase tracking-tight text-foreground">
                  {editingId ? 'Edit Session' : 'Add New Session'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowModal(false);
                  resetForm();
                }}
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary/60 transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 block">
                  Session Title / Topic
                </label>
                <Input
                  type="text"
                  placeholder="e.g., Keynote: The Future of Quantum Architecture"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                />
              </div>

              <div>
                <label className="text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 block">
                  Speaker Name
                </label>
                <Input
                  type="text"
                  placeholder="e.g., Dr. Elena Vance"
                  required
                  value={formData.speaker}
                  onChange={(e) => setFormData({ ...formData, speaker: e.target.value })}
                />
              </div>

              <div>
                <label className="text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 block">
                  Location / Hall
                </label>
                <Input
                  type="text"
                  placeholder="e.g., Grand Pavilion Stage A"
                  required
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                />
              </div>

              <div>
                <label className="text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 block">
                  Description
                </label>
                <textarea
                  placeholder="Provide an overview of key takeaways and discussion points..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full bg-secondary/50 border border-border rounded-lg p-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary h-24"
                  rows="3"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 block">
                    Start Time
                  </label>
                  <Input
                    type="datetime-local"
                    required
                    value={formData.startTime}
                    onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                  />
                </div>

                <div>
                  <label className="text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 block">
                    End Time
                  </label>
                  <Input
                    type="datetime-local"
                    required
                    value={formData.endTime}
                    onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 block">
                  Attendance Capacity
                </label>
                <Input
                  type="number"
                  min="1"
                  required
                  value={formData.capacity}
                  onChange={(e) => setFormData({ ...formData, capacity: Number(e.target.value) })}
                />
              </div>

              <div className="flex gap-3 pt-4 border-t border-border">
                <Button
                  type="button"
                  variant="secondary"
                  size="md"
                  onClick={() => {
                    setShowModal(false);
                    resetForm();
                  }}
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
                  {submitting ? (
                    <>
                      <Loader2 className="animate-spin" size={14} />
                      <span>{editingId ? 'Updating...' : 'Creating...'}</span>
                    </>
                  ) : (
                    <>
                      <Check size={14} />
                      <span>{editingId ? 'Update Session' : 'Save Session'}</span>
                    </>
                  )}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
};

export default ScheduleManagementPanel;
