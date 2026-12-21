import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Edit2, Trash2, X, Clock, MapPin, User, Loader2, Check, BookOpen, Users } from 'lucide-react';
import API from '../api';
import { toast } from 'react-toastify';
import { Card, Badge, Button, Input, Select } from './ui';

/**
 * @component WorkshopManagementPanel
 * @description Admin panel for coordinating interactive workshops, capacity, and instructors.
 * Redesigned with EventSphere Warm Editorial Dark design system.
 */
const WorkshopManagementPanel = ({ expoId }) => {
  const [workshops, setWorkshops] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    instructor: '',
    location: '',
    startTime: '',
    endTime: '',
    capacity: 30,
    maxAttendees: 30,
    category: 'Technical',
    level: 'Beginner'
  });

  const fetchWorkshops = useCallback(async () => {
    try {
      setLoading(true);
      const { data } = await API.get(`/workshops/expo/${expoId}`);
      setWorkshops(data || []);
    } catch (err) {
      toast.error('Failed to fetch workshops');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [expoId]);

  useEffect(() => {
    if (expoId) {
      fetchWorkshops();
    }
  }, [expoId, fetchWorkshops]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);

      if (editingId) {
        await API.put(`/workshops/${editingId}`, {
          ...formData,
          expoId
        });
        toast.success('Workshop updated successfully');
      } else {
        await API.post('/workshops', {
          ...formData,
          expoId
        });
        toast.success('Workshop created successfully');
      }

      resetForm();
      setShowModal(false);
      fetchWorkshops();
    } catch (err) {
      toast.error(editingId ? 'Failed to update workshop' : 'Failed to create workshop');
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (workshop) => {
    setEditingId(workshop._id);
    setFormData({
      title: workshop.title,
      description: workshop.description,
      instructor: workshop.instructor,
      location: workshop.location,
      startTime: workshop.startTime?.split('T')[0] + 'T' + workshop.startTime?.split('T')[1]?.slice(0, 5) || '',
      endTime: workshop.endTime?.split('T')[0] + 'T' + workshop.endTime?.split('T')[1]?.slice(0, 5) || '',
      capacity: workshop.capacity || workshop.maxAttendees || 30,
      maxAttendees: workshop.maxAttendees || workshop.capacity || 30,
      category: workshop.category || 'Technical',
      level: workshop.level || 'Beginner'
    });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this workshop?')) return;

    try {
      await API.delete(`/workshops/${id}`);
      toast.success('Workshop deleted successfully');
      fetchWorkshops();
    } catch (err) {
      toast.error('Failed to delete workshop');
      console.error(err);
    }
  };

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      instructor: '',
      location: '',
      startTime: '',
      endTime: '',
      capacity: 30,
      maxAttendees: 30,
      category: 'Technical',
      level: 'Beginner'
    });
    setEditingId(null);
  };

  if (!expoId) {
    return (
      <div className="border border-dashed border-border rounded-xl p-12 text-center bg-card/30">
        <p className="text-xs font-mono uppercase tracking-widest text-muted-foreground">Select an expo to manage workshops</p>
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
              Interactive Learning // Masterclasses
            </span>
          </div>
          <h3 className="font-display font-extrabold text-2xl sm:text-3xl uppercase tracking-tight text-foreground">
            Workshop Manager
          </h3>
          <p className="text-muted-foreground text-xs mt-0.5">
            Organize hands-on masterclasses, manage instructor allocations, and monitor attendee seating capacity.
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
          <span>Add Workshop</span>
        </Button>
      </div>

      {/* Workshops List */}
      {loading ? (
        <div className="py-20 flex flex-col justify-center items-center gap-3">
          <Loader2 className="animate-spin text-primary" size={32} />
          <p className="text-xs font-mono uppercase tracking-widest text-muted-foreground">Loading Workshops...</p>
        </div>
      ) : workshops.length === 0 ? (
        <div className="border border-dashed border-border rounded-xl p-16 text-center bg-card/30 flex flex-col items-center">
          <div className="w-12 h-12 rounded-lg bg-secondary/80 border border-border flex items-center justify-center text-muted-foreground mb-4">
            <BookOpen size={24} />
          </div>
          <h4 className="font-display font-bold text-base uppercase tracking-tight text-foreground mb-1">
            No Workshops Created
          </h4>
          <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider">
            Click "Add Workshop" above to initialize learning modules for this expo.
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {workshops.map(workshop => (
            <Card key={workshop._id} className="p-5 sm:p-6 transition-all duration-200 hover:border-border-strong group flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <h4 className="font-display font-bold text-base sm:text-lg uppercase tracking-tight text-foreground">
                    {workshop.title}
                  </h4>
                  <Badge variant="primary">
                    {workshop.category}
                  </Badge>
                  <Badge variant="outline">
                    {workshop.level}
                  </Badge>
                  <Badge variant="success">
                    {workshop.registeredAttendees?.length || 0}/{workshop.maxAttendees} Enrolled
                  </Badge>
                </div>

                <p className="text-xs text-muted-foreground leading-relaxed mb-3 line-clamp-2">
                  {workshop.description}
                </p>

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

              <div className="flex items-center gap-2 self-end sm:self-center flex-shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-border w-full sm:w-auto justify-end">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => handleEdit(workshop)}
                  className="font-mono text-xs"
                >
                  <Edit2 size={13} />
                  <span>Edit</span>
                </Button>
                <Button
                  type="button"
                  variant="danger"
                  size="sm"
                  onClick={() => handleDelete(workshop._id)}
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
                  Workshop Specification
                </span>
                <h3 className="font-display font-bold text-xl uppercase tracking-tight text-foreground">
                  {editingId ? 'Edit Workshop' : 'Create New Workshop'}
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
                  Workshop Title
                </label>
                <Input
                  type="text"
                  placeholder="e.g., Deep Learning Architecture Workshop"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                />
              </div>

              <div>
                <label className="text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 block">
                  Description
                </label>
                <textarea
                  placeholder="Summarize prerequisites, curriculum and laboratory takeaways..."
                  required
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full bg-secondary/50 border border-border rounded-lg p-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary h-24"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 block">
                    Instructor Name
                  </label>
                  <Input
                    type="text"
                    placeholder="e.g., Sarah Chen, PhD"
                    required
                    value={formData.instructor}
                    onChange={(e) => setFormData({ ...formData, instructor: e.target.value })}
                  />
                </div>

                <div>
                  <label className="text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 block">
                    Location / Lab
                  </label>
                  <Input
                    type="text"
                    placeholder="e.g., Lab Room 4B"
                    required
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  />
                </div>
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

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 block">
                    Max Capacity
                  </label>
                  <Input
                    type="number"
                    placeholder="30"
                    required
                    min="1"
                    value={formData.maxAttendees}
                    onChange={(e) => setFormData({ ...formData, maxAttendees: parseInt(e.target.value) || 0, capacity: parseInt(e.target.value) || 0 })}
                  />
                </div>

                <div>
                  <label className="text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 block">
                    Skill Level
                  </label>
                  <Select
                    value={formData.level}
                    onChange={(e) => setFormData({ ...formData, level: e.target.value })}
                    className="w-full bg-secondary/50 border border-border rounded-lg px-3.5 py-2.5 text-sm text-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary cursor-pointer"
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </Select>
                </div>

                <div>
                  <label className="text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 block">
                    Domain Category
                  </label>
                  <Select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full bg-secondary/50 border border-border rounded-lg px-3.5 py-2.5 text-sm text-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary cursor-pointer"
                  >
                    <option value="Technical">Technical</option>
                    <option value="Business">Business</option>
                    <option value="Creative">Creative</option>
                    <option value="Professional Development">Professional Development</option>
                    <option value="Networking">Networking</option>
                    <option value="Other">Other</option>
                  </Select>
                </div>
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
                      <span>{editingId ? 'Update Workshop' : 'Save Workshop'}</span>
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

export default WorkshopManagementPanel;
