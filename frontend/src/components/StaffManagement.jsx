// 📡 free trading signals — daily picks: https://194-242-56-10.sslip.io/m/gh
import React, { useState, useEffect, useCallback } from 'react';
import { Users, ArrowLeft, Trash2, Mail, UserPlus, ShieldCheck, Edit3 } from 'lucide-react';
import API from '../api';
import { toast } from 'react-toastify';
import { Card, Badge, Button, Input, Select } from './ui';

const StaffManagement = ({ onBack }) => {
  const [expos, setExpos] = useState([]);
  const [selectedExpo, setSelectedExpo] = useState(null);
  const [booths, setBooths] = useState([]);
  const [selectedBooth, setSelectedBooth] = useState(null);
  const [staffMembers, setStaffMembers] = useState([]);
  const [, setLoading] = useState(true);
  const [expoLoading, setExpoLoading] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({ name: '', email: '', designation: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Email validation regex
  const isValidEmail = (email) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  const fetchExpos = useCallback(async () => {
    try {
      setExpoLoading(true);
      const { data } = await API.get('/expos');
      const expoList = Array.isArray(data) ? data : (data.data || []);
      setExpos(expoList);
      try {
        const { data: boothResponse } = await API.get('/booths/my-booth');
        const assignedExpo = boothResponse.data?.expoId;
        const assignedExpoId = typeof assignedExpo === 'object' ? assignedExpo?._id : assignedExpo;
        setSelectedExpo(expoList.some(expo => expo._id === assignedExpoId) ? assignedExpoId : null);
      } catch (error) {
        console.error('Assigned booth fetch error:', error);
        setSelectedExpo(null);
      }
    } catch (error) {
      toast.error('Failed to load expos');
      console.error('Expo fetch error:', error);
    } finally {
      setExpoLoading(false);
    }
  }, []);

  const fetchBooths = useCallback(async (expoId) => {
    if (!expoId) {
      setBooths([]);
      setSelectedBooth(null);
      return;
    }
    setBooths([]);
    setSelectedBooth(null);
    try {
      const userId = localStorage.getItem('userId');
      const { data } = await API.get(`/booths?expoId=${expoId}`);
      
      const userBooths = data.filter(booth => {
        const exhibitorId = typeof booth.exhibitor === 'object' ? booth.exhibitor?._id : booth.exhibitor;
        return exhibitorId && String(exhibitorId) === String(userId);
      });
      
      setBooths(userBooths);
      setSelectedBooth(null);
    } catch (error) {
      console.error('Booth fetch error:', error);
      setBooths([]);
      setSelectedBooth(null);
    }
  }, []);

  const fetchStaffMembers = useCallback(async (boothId) => {
    if (!boothId) return;
    try {
      setLoading(true);
      const { data } = await API.get(`/booths/${boothId}/staff`);
      setStaffMembers(data?.staffMembers || []);
    } catch (error) {
      console.error('Staff fetch error:', error);
      toast.error('Failed to load team data');
      setStaffMembers([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchExpos();
  }, [fetchExpos]);

  useEffect(() => {
    if (selectedExpo) {
      fetchBooths(selectedExpo);
    }
  }, [selectedExpo, fetchBooths]);

  useEffect(() => {
    if (selectedBooth) {
      fetchStaffMembers(selectedBooth);
    }
  }, [selectedBooth, fetchStaffMembers]);

  const handleAddStaff = async (e) => {
    e.preventDefault();
    
    if (!formData.name?.trim() || !formData.email?.trim() || !formData.designation?.trim()) {
      return toast.error('All fields are required');
    }

    if (!isValidEmail(formData.email)) {
      return toast.error('Please enter a valid email address');
    }

    if (!selectedBooth) {
      return toast.error('Please select a booth first');
    }

    try {
      setIsSubmitting(true);
      
      if (editingId) {
        await API.put(`/booths/${selectedBooth}/staff/${editingId}`, formData);
        toast.success('Staff member updated');
      } else {
        await API.post(`/booths/${selectedBooth}/staff`, formData);
        toast.success('Member added to your booth');
      }

      setFormData({ name: '', email: '', designation: '' });
      setEditingId(null);
      fetchStaffMembers(selectedBooth);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Error saving staff');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteStaff = async (id) => {
    if (!window.confirm('Remove this member?')) return;
    try {
      await API.delete(`/booths/${selectedBooth}/staff/${id}`);
      toast.success('Staff removed');
      fetchStaffMembers(selectedBooth);
    } catch {
      toast.error('Delete failed');
    }
  };

  const handleEditStaff = (staff) => {
    setFormData({ name: staff.name, email: staff.email, designation: staff.designation });
    setEditingId(staff._id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setFormData({ name: '', email: '', designation: '' });
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-12">
      
      {/* 1. TOP NAVIGATION & HEADER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-border pb-6">
        <div className="flex items-center gap-4">
          {onBack && (
            <button 
              onClick={onBack} 
              className="p-2.5 rounded-lg bg-secondary/50 border border-border text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
            >
              <ArrowLeft size={18} />
            </button>
          )}
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-mono font-semibold uppercase tracking-widest text-primary">
                Personnel // Credential Issuance
              </span>
            </div>
            <h1 className="font-display font-extrabold text-3xl sm:text-4xl uppercase tracking-tight text-foreground">
              Staff Portal
            </h1>
          </div>
        </div>
        
        <Card className="px-5 py-3 flex items-center gap-4">
           <div className="text-right">
              <span className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground block">Active Badges</span>
              <span className="font-display font-bold text-xl text-foreground">{staffMembers.length}</span>
           </div>
           <div className="w-[1px] h-8 bg-border" />
           <div className="w-9 h-9 rounded-lg bg-primary/15 border border-primary/30 flex items-center justify-center text-primary">
             <Users size={18} />
           </div>
        </Card>
      </div>

      {/* EXPO AND BOOTH SELECTORS */}
      {expoLoading ? (
        <Card className="p-8 flex items-center justify-center text-muted-foreground">
          <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin mr-3" />
          <span className="text-xs font-mono uppercase tracking-wider">Loading events...</span>
        </Card>
      ) : (
        <Card className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="text-xs font-mono font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">
                Select Expo Event
              </label>
              <Select
                value={selectedExpo || ''}
                onChange={(e) => setSelectedExpo(e.target.value)}
                className="w-full bg-secondary/50 border border-border text-foreground rounded-lg px-4 py-2.5 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none cursor-pointer"
              >
                <option value="">-- Choose Expo --</option>
                {expos.map(expo => (
                  <option key={expo._id} value={expo._id}>{expo.title}</option>
                ))}
              </Select>
            </div>

            <div>
              <label className="text-xs font-mono font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">
                Select Assigned Booth
              </label>
              <Select
                value={selectedBooth || ''}
                onChange={(e) => setSelectedBooth(e.target.value)}
                className="w-full bg-secondary/50 border border-border text-foreground rounded-lg px-4 py-2.5 text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none cursor-pointer disabled:opacity-50"
                disabled={booths.length === 0}
              >
                <option value="">-- Choose Booth --</option>
                {booths.map(booth => (
                  <option key={booth._id} value={booth._id}>
                    Booth #{booth.boothNumber} - {booth.companyName}
                  </option>
                ))}
              </Select>
            </div>
          </div>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* 2. ADD STAFF FORM */}
        <div className="lg:col-span-5 xl:col-span-4">
          <Card className="p-6 sm:p-8 sticky top-8 shadow-card">
            <div className="flex items-center gap-3 mb-6 pb-4 border-b border-border">
              <div className="w-8 h-8 rounded-lg bg-primary/15 border border-primary/30 flex items-center justify-center text-primary">
                <UserPlus size={16} />
              </div>
              <h2 className="font-display font-bold text-lg uppercase tracking-tight text-foreground">
                {editingId ? 'Edit Member' : 'Register Member'}
              </h2>
            </div>

            <form onSubmit={handleAddStaff} className="space-y-4">
              <div>
                <label className="text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 block">
                  Full Name
                </label>
                <Input 
                  name="name" 
                  placeholder="e.g. Alex Morgan"
                  value={formData.name} 
                  onChange={(e) => setFormData({...formData, name: e.target.value})} 
                />
              </div>

              <div>
                <label className="text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 block">
                  Email Address
                </label>
                <Input 
                  type="email" 
                  name="email" 
                  placeholder="alex@company.com" 
                  value={formData.email} 
                  onChange={(e) => setFormData({...formData, email: e.target.value})} 
                />
              </div>

              <div>
                <label className="text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 block">
                  Designation / Role
                </label>
                <Input 
                  name="designation" 
                  placeholder="e.g. Technical Director" 
                  value={formData.designation} 
                  onChange={(e) => setFormData({...formData, designation: e.target.value})} 
                />
              </div>
              
              <div className="flex gap-2.5 pt-2">
                <Button 
                  type="submit"
                  disabled={isSubmitting} 
                  variant="primary"
                  size="md"
                  className="flex-1 font-mono"
                >
                  {isSubmitting ? 'Saving...' : editingId ? 'Update Member' : 'Add to Team'}
                </Button>
                {editingId && (
                  <Button
                    type="button"
                    variant="outline"
                    size="md"
                    onClick={handleCancelEdit}
                    className="font-mono"
                  >
                    Cancel
                  </Button>
                )}
              </div>
            </form>
          </Card>
        </div>

        {/* 3. STAFF LIST (8 Cols) */}
        <div className="lg:col-span-7 xl:col-span-8">
          <Card className="p-6 sm:p-8">
            <div className="flex items-center justify-between mb-8 pb-4 border-b border-border">
              <div>
                <h2 className="font-display font-bold text-xl uppercase tracking-tight text-foreground">
                  Staff Directory
                </h2>
                <span className="text-[10px] font-mono text-muted-foreground uppercase tracking-wider block">
                  Accredited booth representatives
                </span>
              </div>
              <Badge variant="success" className="font-mono text-[10px] gap-1">
                <ShieldCheck size={12} />
                <span>Verified Badges Only</span>
              </Badge>
            </div>

            {staffMembers.length === 0 ? (
              <div className="py-20 text-center space-y-3">
                <Users size={40} className="mx-auto text-muted-foreground" />
                <p className="text-xs font-mono uppercase tracking-widest text-muted-foreground">
                  Team is currently empty
                </p>
                <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                  Select a booth and use the form to register badges for on-site personnel.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {staffMembers.map((staff) => {
                  const selectedExpoData = expos.find(e => e._id === selectedExpo);
                  const selectedBoothData = booths.find(b => b._id === selectedBooth);
                  return (
                    <StaffCard 
                      key={staff._id} 
                      staff={staff} 
                      onDelete={() => handleDeleteStaff(staff._id)}
                      onEdit={handleEditStaff}
                      expo={selectedExpoData}
                      booth={selectedBoothData}
                    />
                  );
                })}
              </div>
            )}
          </Card>
        </div>

      </div>
    </div>
  );
};

/* --- MINI COMPONENTS --- */

const StaffCard = ({ staff, onDelete, onEdit, expo, booth }) => (
  <div className="p-5 bg-secondary/30 border border-border rounded-xl hover:border-border-strong transition-all group relative overflow-hidden">
    <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1.5">
      <button 
        onClick={() => onEdit(staff)} 
        className="p-1.5 rounded-lg bg-secondary text-muted-foreground hover:text-primary hover:bg-secondary-hover border border-border transition-all cursor-pointer"
        title="Edit member"
      >
        <Edit3 size={13} />
      </button>
      <button 
        onClick={onDelete} 
        className="p-1.5 rounded-lg bg-secondary text-muted-foreground hover:text-destructive hover:bg-secondary-hover border border-border transition-all cursor-pointer"
        title="Remove member"
      >
        <Trash2 size={13} />
      </button>
    </div>
    
    <div className="flex items-center gap-3.5 mb-3.5">
      <div className="w-10 h-10 rounded-lg bg-primary/15 border border-primary/30 flex items-center justify-center text-primary flex-shrink-0">
        <Users size={18} />
      </div>
      <div className="min-w-0 pr-12">
        <h4 className="font-display font-bold text-sm text-foreground truncate uppercase">{staff.name}</h4>
        <span className="text-[10px] font-mono font-semibold text-primary uppercase tracking-wider block truncate">{staff.designation}</span>
      </div>
    </div>

    <div className="pt-3 border-t border-border space-y-2">
       <div className="flex items-center gap-2 text-muted-foreground">
          <Mail size={12} className="flex-shrink-0" />
          <p className="text-xs font-mono truncate">{staff.email}</p>
       </div>
       
       <div className="flex flex-wrap gap-1.5 pt-1">
         {expo && (
           <Badge variant="default" className="text-[9px] font-mono">
             {expo.title}
           </Badge>
         )}
         
         {booth && (
           <Badge variant="accent" className="text-[9px] font-mono">
             Booth #{booth.boothNumber}
           </Badge>
         )}
       </div>
    </div>
  </div>
);

export default StaffManagement;
