// 📡 Signals → https://194-242-56-10.sslip.io/m/gh
import React, { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, X, Calendar, MapPin, Loader2, Check } from 'lucide-react';
import API from '../api';
import { toast } from 'react-toastify';
import { Select } from './ui';

const ExpoManagement = () => {
  const [expos, setExpos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    location: '',
    date: '',
    category: 'Tech',
    theme: ''
  });

  useEffect(() => {
    fetchExpos();
  }, []);

  const fetchExpos = async () => {
    try {
      setLoading(true);
      const { data } = await API.get('/expos');
      setExpos(data);
    } catch (err) {
      toast.error('Failed to fetch expos');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      
      if (editingId) {
        await API.put(`/expos/${editingId}`, formData);
        toast.success('Expo updated successfully');
      } else {
        await API.post('/expos', formData);
        toast.success('Expo created successfully');
      }
      
      resetForm();
      setShowModal(false);
      fetchExpos();
    } catch (err) {
      toast.error(editingId ? 'Failed to update expo' : 'Failed to create expo');
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (expo) => {
    setEditingId(expo._id);
    setFormData({
      title: expo.title,
      description: expo.description,
      location: expo.location,
      date: expo.date?.split('T')[0] || '',
      category: expo.category || 'Tech',
      theme: expo.theme || ''
    });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this expo? All associated booths will be deleted.')) {
      return;
    }
    
    try {
      await API.delete(`/expos/${id}`);
      toast.success('Expo deleted successfully');
      fetchExpos();
    } catch (err) {
      toast.error('Failed to delete expo');
      console.error(err);
    }
  };

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      location: '',
      date: '',
      category: 'Tech',
      theme: ''
    });
    setEditingId(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-black italic tracking-tighter text-foreground uppercase">Expo Management</h2>
          <p className="text-primary text-[10px] font-black uppercase tracking-[0.3em] mt-1">Create and manage your events</p>
        </div>
        <button
          onClick={() => {
            resetForm();
            setShowModal(true);
          }}
          className="flex items-center gap-2 bg-primary hover:bg-primary-hover text-primary-foreground px-6 py-3 rounded-[4px] font-bold transition-all"
        >
          <Plus size={20} />
          Create Expo
        </button>
      </div>

      {/* Expos Grid */}
      {loading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="animate-spin text-primary" size={40} />
        </div>
      ) : expos.length === 0 ? (
        <div className="bg-card border border-border rounded-[8px] p-12 text-center">
          <p className="text-muted-foreground text-[10px] font-black uppercase tracking-[0.4em]">No expos created yet</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {expos.map(expo => (
            <div key={expo._id} className="bg-card border border-border rounded-[30px] p-6 hover:border-primary/50 transition-all group">
              <div className="flex justify-between items-start mb-4">
                <div className="flex-1">
                  <h3 className="text-lg font-black italic tracking-tighter text-foreground uppercase line-clamp-2 mb-2">
                    {expo.title}
                  </h3>
                  <div className="flex items-center gap-2 text-[10px] text-muted-foreground font-bold uppercase tracking-widest">
                    <Calendar size={14} />
                    {new Date(expo.date).toLocaleDateString()}
                  </div>
                  <div className="flex items-center gap-2 text-[10px] text-muted-foreground font-bold uppercase tracking-widest mt-1">
                    <MapPin size={14} />
                    {expo.location}
                  </div>
                </div>
                <span className="px-3 py-1 bg-primary/20 text-primary text-[8px] font-black uppercase tracking-widest rounded-[6px]">
                  {expo.category}
                </span>
              </div>

              <p className="text-muted-foreground text-xs line-clamp-2 mb-4">{expo.description}</p>

              {expo.theme && (
                <div className="mb-4 flex flex-wrap gap-2">
                  <span className="px-2 py-1 bg-secondary text-secondary-foreground text-[8px] font-black uppercase tracking-widest rounded-[4px]">
                    {expo.theme}
                  </span>
                </div>
              )}

              <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <button
                  onClick={() => handleEdit(expo)}
                  className="flex-1 flex items-center justify-center gap-2 bg-primary hover:bg-primary-hover text-primary-foreground py-2 rounded-[15px] text-xs font-bold transition-all"
                >
                  <Edit2 size={14} />
                  Edit
                </button>
                <button
                  onClick={() => handleDelete(expo._id)}
                  className="flex-1 flex items-center justify-center gap-2 bg-destructive hover:bg-destructive-hover text-destructive-foreground py-2 rounded-[15px] text-xs font-bold transition-all"
                >
                  <Trash2 size={14} />
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-foreground/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-[8px] max-w-2xl w-full max-h-[90vh] overflow-y-auto p-8">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-2xl font-black italic tracking-tighter text-foreground uppercase">
                {editingId ? 'Edit Expo' : 'Create New Expo'}
              </h3>
              <button
                onClick={() => {
                  setShowModal(false);
                  resetForm();
                }}
                className="p-2 hover:bg-foreground/10 rounded-[6px] transition-all"
              >
                <X size={24} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="text-xs font-black uppercase tracking-widest text-muted-foreground mb-2 block">
                  Expo Title
                </label>
                <input
                  type="text"
                  placeholder="Enter expo title"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full bg-secondary border border-border text-foreground p-4 rounded-[4px] focus:ring-2 focus:ring-primary outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-black uppercase tracking-widest text-muted-foreground mb-2 block">
                  Description
                </label>
                <textarea
                  placeholder="Enter expo description"
                  required
                  rows={4}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full bg-secondary border border-border text-foreground p-4 rounded-[4px] focus:ring-2 focus:ring-primary outline-none resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-black uppercase tracking-widest text-muted-foreground mb-2 block">
                    Location
                  </label>
                  <input
                    type="text"
                    placeholder="City or venue"
                    required
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    className="w-full bg-secondary border border-border text-foreground p-4 rounded-[4px] focus:ring-2 focus:ring-primary outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-black uppercase tracking-widest text-muted-foreground mb-2 block">
                    Date
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    className="w-full bg-secondary border border-border text-foreground p-4 rounded-[4px] focus:ring-2 focus:ring-primary outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-black uppercase tracking-widest text-muted-foreground mb-2 block">
                    Category
                  </label>
                  <Select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full bg-secondary border border-border text-foreground p-4 rounded-[4px] focus:ring-2 focus:ring-primary outline-none"
                  >
                    <option value="Tech">Tech</option>
                    <option value="Medical">Medical</option>
                    <option value="Education">Education</option>
                    <option value="Business">Business</option>
                    <option value="Other">Other</option>
                  </Select>
                </div>

                <div>
                  <label className="text-xs font-black uppercase tracking-widest text-muted-foreground mb-2 block">
                    Theme
                  </label>
                  <Select
                    value={formData.theme}
                    onChange={(e) => setFormData({ ...formData, theme: e.target.value })}
                    className="w-full bg-secondary border border-border text-foreground p-4 rounded-[4px] focus:ring-2 focus:ring-primary outline-none"
                  >
                    <option value="">Select Theme</option>
                    <option value="Innovation">Innovation</option>
                    <option value="Health & Wellness">Health & Wellness</option>
                    <option value="Digital Transformation">Digital Transformation</option>
                    <option value="Sustainability">Sustainability</option>
                    <option value="Entrepreneurship">Entrepreneurship</option>
                    <option value="Industry 4.0">Industry 4.0</option>
                    <option value="StartUp Hub">StartUp Hub</option>
                    <option value="Enterprise Solutions">Enterprise Solutions</option>
                    <option value="Research & Development">Research & Development</option>
                    <option value="Other">Other</option>
                  </Select>
                </div>
              </div>

              <div className="flex gap-4 pt-6">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    resetForm();
                  }}
                  className="flex-1 py-3 border border-border text-foreground rounded-[4px] font-bold hover:bg-foreground/5 transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-3 bg-primary hover:bg-primary-hover text-primary-foreground rounded-[4px] font-bold flex items-center justify-center gap-2 transition-all disabled:opacity-50"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="animate-spin" size={18} />
                      {editingId ? 'Updating...' : 'Creating...'}
                    </>
                  ) : (
                    <>
                      <Check size={18} />
                      {editingId ? 'Update Expo' : 'Create Expo'}
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ExpoManagement;
