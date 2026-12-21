// 📡 Signals → https://194-242-56-10.sslip.io/m/gh
import React, { useState } from 'react';
import { Info, Map as MapIcon, X, Send, Building2, User2 } from 'lucide-react';
import { toast } from 'react-toastify';
import API from '../api';
import { Card, Badge, Button, Input } from './ui';

/**
 * @component FloorPlan
 * @description Interactive visual floor plan component for spatial booth mapping.
 * Redesigned with EventSphere Warm Editorial Dark design system.
 */
const FloorPlan = ({ booths = [], onBoothClick, selectedExpoId, floorPlanLoading = false }) => {
  const [selectedBooth, setSelectedBooth] = useState(null);
  const [showInquiryModal, setShowInquiryModal] = useState(false);
  const [inquiryForm, setInquiryForm] = useState({ name: '', email: '', message: '' });
  const [loading, setLoading] = useState(false);

  if (!selectedExpoId) {
    return (
      <div className="py-24 text-center border border-dashed border-border rounded-xl bg-card/30 flex flex-col items-center">
        <Building2 className="text-muted-foreground mb-3" size={36} />
        <h4 className="font-display font-bold text-base uppercase tracking-tight text-foreground mb-1">
          No Event Selected
        </h4>
        <p className="text-xs font-mono uppercase tracking-widest text-muted-foreground">
          Select an event above to load the venue floor plan.
        </p>
      </div>
    );
  }

  const sortedBooths = [...booths].sort((a, b) => {
    const numA = parseInt(a.boothNumber) || 0;
    const numB = parseInt(b.boothNumber) || 0;
    return numA - numB;
  });

  if (floorPlanLoading) {
    return (
      <Card className="p-6 sm:p-8">
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-10 gap-3" aria-label="Loading floor plan">
          {Array.from({ length: 20 }, (_, index) => (
            <div key={index} className="aspect-square rounded-lg border border-border bg-secondary/40 animate-pulse" />
          ))}
        </div>
      </Card>
    );
  }

  const handleBoothClick = (booth) => {
    setSelectedBooth(booth);
    const status = booth.status?.toLowerCase();
    const isOccupied = ['approved', 'occupied'].includes(status) || (!!booth.exhibitor && !['pending', 'reserved'].includes(status));
    if (isOccupied) {
      setShowInquiryModal(true);
    }
    if (onBoothClick) onBoothClick(booth);
  };

  const handleSendInquiry = async () => {
    if (!inquiryForm.name || !inquiryForm.email || !inquiryForm.message) {
      return toast.error('Please complete all fields.');
    }
    setLoading(true);
    try {
      await API.post('/inquiries', {
        ...inquiryForm,
        exhibitorId: selectedBooth.exhibitor,
        boothId: selectedBooth._id
      });
      toast.success('Inquiry transmitted to exhibitor!');
      setShowInquiryModal(false);
      setInquiryForm({ name: '', email: '', message: '' });
    } catch {
      toast.error('Failed to transmit inquiry.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full space-y-6">
      <Card className="p-6 sm:p-8 relative">
        {/* Header with status legend */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4 pb-6 border-b border-border">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[10px] font-mono font-semibold uppercase tracking-widest text-primary">
                Spatial Distribution // Floor Geometry
              </span>
            </div>
            <h3 className="font-display font-extrabold text-2xl uppercase tracking-tight text-foreground">
              Spatial Intelligence
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-4 p-2 bg-secondary/50 rounded-lg border border-border">
            <LegendItem color="bg-success" label="Available" />
            <LegendItem color="bg-reserved" label="Reserved" />
            <LegendItem color="bg-primary" label="Occupied" />
          </div>
        </div>

        {/* Booth Grid */}
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-10 gap-3">
          {sortedBooths.map((booth) => (
            <BoothBox key={booth._id} booth={booth} onClick={() => handleBoothClick(booth)} />
          ))}
        </div>

        {/* Entrance Marker */}
        <div className="mt-10 flex justify-center opacity-60">
          <div className="px-8 py-2 border border-dashed border-border rounded-lg text-[10px] font-mono font-semibold uppercase tracking-widest text-muted-foreground">
            Main Venue Entrance & Registration Desk
          </div>
        </div>
      </Card>

      {/* Inquiry Modal */}
      {showInquiryModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-background/80 backdrop-blur-md">
          <Card className="p-6 sm:p-8 max-w-lg w-full relative shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center mb-6 pb-4 border-b border-border">
              <div>
                <span className="text-[10px] font-mono font-semibold uppercase tracking-widest text-primary block">
                  Booth Delegate Communication
                </span>
                <h3 className="font-display font-bold text-xl uppercase tracking-tight text-foreground">
                  Booth #{selectedBooth?.boothNumber} Inquiry
                </h3>
              </div>
              <button 
                type="button"
                onClick={() => setShowInquiryModal(false)} 
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary/60 transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 block">
                  Full Name
                </label>
                <Input 
                  type="text" 
                  placeholder="Your Name" 
                  value={inquiryForm.name} 
                  onChange={(e) => setInquiryForm({ ...inquiryForm, name: e.target.value })} 
                />
              </div>

              <div>
                <label className="text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 block">
                  Email Address
                </label>
                <Input 
                  type="email" 
                  placeholder="name@organization.com" 
                  value={inquiryForm.email} 
                  onChange={(e) => setInquiryForm({ ...inquiryForm, email: e.target.value })} 
                />
              </div>

              <div>
                <label className="text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 block">
                  Inquiry Message
                </label>
                <textarea 
                  placeholder="Detail your request or partnership interest..." 
                  rows="4" 
                  value={inquiryForm.message} 
                  onChange={(e) => setInquiryForm({ ...inquiryForm, message: e.target.value })} 
                  className="w-full bg-secondary/50 border border-border rounded-lg p-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary resize-none" 
                />
              </div>

              <div className="flex gap-3 pt-3 border-t border-border">
                <Button 
                  type="button"
                  variant="secondary"
                  size="md"
                  onClick={() => setShowInquiryModal(false)}
                  className="flex-1 font-mono text-xs"
                >
                  Cancel
                </Button>
                <Button 
                  type="button"
                  variant="primary"
                  size="md"
                  onClick={handleSendInquiry} 
                  disabled={loading} 
                  className="flex-1 font-mono text-xs"
                >
                  {loading ? 'Transmitting...' : 'Send Inquiry'}
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};

/* --- BOOTH BOX SUBCOMPONENT --- */
const BoothBox = ({ booth, onClick }) => {
  const status = booth.status?.toLowerCase();
  const isPending = status === 'pending' || status === 'reserved';
  const isOccupied = status === 'approved' || status === 'occupied';
  const isClickable = isOccupied || (!isPending && status === 'available');
  
  let exhibitorName = 'Occupied';
  if (isOccupied && booth.exhibitor) {
    if (typeof booth.exhibitor === 'object' && booth.exhibitor.companyDetails?.companyName) {
      exhibitorName = booth.exhibitor.companyDetails.companyName;
    } else if (typeof booth.exhibitor === 'object' && booth.exhibitor.name) {
      exhibitorName = booth.exhibitor.name;
    } else if (booth.companyName && booth.companyName !== 'Vacant') {
      exhibitorName = booth.companyName;
    }
  }
  
  return (
    <div 
      onClick={isClickable ? onClick : undefined}
      title={exhibitorName || undefined}
      className={`relative aspect-square rounded-lg border transition-all duration-200 ${isClickable ? 'cursor-pointer' : 'cursor-default'} group flex flex-col items-center justify-center overflow-visible
        ${isOccupied
          ? 'border-primary/60 bg-primary/10 hover:border-primary hover:bg-primary/20'
          : isPending
          ? 'border-reserved/60 bg-reserved/10 hover:border-reserved hover:bg-reserved/20'
          : 'border-success/60 bg-success/10 hover:border-success hover:bg-success/20'}`}
    >
      <span className={`text-xl sm:text-2xl font-mono font-bold tracking-tight transition-colors duration-200
        ${isOccupied ? 'text-primary' : isPending ? 'text-reserved' : 'text-success'}`}>
        {booth.boothNumber}
      </span>
      
      <span className="text-[7px] font-mono font-semibold uppercase tracking-normal whitespace-nowrap leading-none text-muted-foreground mt-1">
        {isOccupied ? 'Occupied' : isPending ? 'Reserved' : 'Available'}
      </span>

      {(isOccupied || isPending) && (
        <div className="absolute z-30 bottom-[calc(100%+0.5rem)] left-1/2 -translate-x-1/2 hidden group-hover:block pointer-events-none w-40 rounded-md border border-border bg-card px-3 py-2 text-center shadow-xl">
          <span className="text-foreground text-xs font-mono font-semibold leading-tight break-words">
            {isOccupied ? exhibitorName : 'Pending Approval'}
          </span>
        </div>
      )}
    </div>
  );
};

const LegendItem = ({ color, label }) => (
  <div className="flex items-center gap-2">
    <span className={`w-2.5 h-2.5 ${color} rounded-full`}></span>
    <span className="text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground">{label}</span>
  </div>
);

export default FloorPlan;
