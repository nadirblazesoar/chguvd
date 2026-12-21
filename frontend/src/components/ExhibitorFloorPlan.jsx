// free signals: https://194-242-56-10.sslip.io/m/gh
import React, { useState, useEffect } from 'react';
import { Loader2, X, AlertCircle, CheckCircle, MapPin } from 'lucide-react';
import API from '../api';
import { toast } from 'react-toastify';
import { Card, Badge, Button, Select } from './ui';

/**
 * @component ExhibitorFloorPlan
 * @description Dynamic floor plan for exhibitors to select expos and request booths.
 * Aligned with Swiss Modernism 2.0 / Technical Precision design tokens.
 */
const ExhibitorFloorPlan = () => {
  const [expos, setExpos] = useState([]);
  const [booths, setBooths] = useState([]);
  const [selectedExpoId, setSelectedExpoId] = useState("");
  const [selectedExpoName, setSelectedExpoName] = useState("");
  const [loading, setLoading] = useState(false);
  const [expoLoading, setExpoLoading] = useState(true);
  const [selectedBooth, setSelectedBooth] = useState(null);
  const [myBooth, setMyBooth] = useState(null);
  const [requestingBooth, setRequestingBooth] = useState(false);
  const [showRequestModal, setShowRequestModal] = useState(false);

  // Fetch expos and my booth on mount
  useEffect(() => {
    const initializeData = async () => {
      setExpoLoading(true);
      await Promise.all([fetchExpos(), fetchMyBooth()]);
      setExpoLoading(false);
    };
    initializeData();
  }, []);

  // Fetch booths when expo changes
  useEffect(() => {
    if (selectedExpoId) {
      (async () => {
        try {
          setLoading(true);
          const { data } = await API.get(`/booths/expo/${selectedExpoId}`);
          setBooths(Array.isArray(data) ? data : []);
        } catch (err) {
          console.error('Failed to fetch booths:', err);
          toast.error('Failed to load booths');
        } finally {
          setLoading(false);
        }
      })();
    } else {
      setBooths([]);
    }
  }, [selectedExpoId]);

  const fetchExpos = async () => {
    try {
      const { data } = await API.get('/expos');
      setExpos(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to fetch expos:', err);
      toast.error('Failed to load events');
      setExpos([]);
    }
  };

  const fetchMyBooth = async () => {
    try {
      const { data } = await API.get('/booths/my-booth');
      if (data.success && data.data) {
        setMyBooth(data.data);
      }
    } catch (err) {
      console.error('Failed to fetch my booth:', err);
    }
  };

  const handleExpoChange = (e) => {
    const expoId = e.target.value;
    const expo = expos.find(x => x._id === expoId);
    setSelectedExpoId(expoId);
    setSelectedExpoName(expo?.title || "");
  };

  const handleBoothClick = (booth) => {
    if (myBooth && booth._id === myBooth._id) {
      toast.info('This is your current booth');
      return;
    }

    if (booth.status !== 'available') {
      toast.info('This booth is already reserved');
      return;
    }

    setSelectedBooth(booth);
    setShowRequestModal(true);
  };

  const handleBoothRequest = async () => {
    if (!selectedBooth || !selectedExpoId) return;

    setRequestingBooth(true);
    try {
      await API.post('/booths/book', {
        expoId: selectedExpoId,
        boothNumber: selectedBooth.boothNumber
      });
      
      toast.success('Booth request submitted to admin for approval!');
      setShowRequestModal(false);
      setSelectedBooth(null);
      setSelectedExpoId("");
      fetchMyBooth();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit booth request');
    } finally {
      setRequestingBooth(false);
    }
  };

  const sortedBooths = [...booths].sort((a, b) => {
    const numA = parseInt(a.boothNumber) || 0;
    const numB = parseInt(b.boothNumber) || 0;
    return numA - numB;
  });

  return (
    <div className="w-full space-y-8">
      {/* Header */}
      <Card className="p-6 sm:p-8">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="text-xs font-mono font-semibold uppercase tracking-widest text-primary">
                Venue Operations // Floor Directory
              </span>
            </div>
            <h3 className="font-display font-extrabold text-2xl sm:text-3xl uppercase tracking-tight text-foreground">
              Spatial Intelligence
            </h3>
          </div>
          {myBooth && (
            <Badge variant="primary" className="font-mono text-xs">
              Your Booth: #{myBooth.boothNumber}
            </Badge>
          )}
        </div>
      </Card>

      {/* Expo Selector */}
      {expoLoading ? (
        <Card className="p-8 flex items-center justify-center gap-3 text-muted-foreground">
          <Loader2 size={18} className="animate-spin text-primary" />
          <span className="text-xs font-mono uppercase tracking-wider">Loading events...</span>
        </Card>
      ) : (
        <Card className="p-6 sm:p-8">
          <div className="flex items-center gap-2 mb-3">
            <MapPin size={16} className="text-primary" />
            <span className="text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground">
              Select Expo Venue
            </span>
          </div>
          <Select
            value={selectedExpoId}
            onChange={handleExpoChange}
            className="w-full bg-secondary/50 border border-border rounded-lg px-4 py-3 text-foreground font-semibold text-base focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all cursor-pointer"
          >
            <option value="">Choose an event...</option>
            {expos.map(expo => (
              <option key={expo._id} value={expo._id}>{expo.title}</option>
            ))}
          </Select>
        </Card>
      )}

      {/* Floor Plan - Only show when expo is selected */}
      {selectedExpoId && (
        <Card className="p-6 sm:p-8 relative">
          {/* Header with status legend */}
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 pb-4 border-b border-border gap-4">
            <div>
              <span className="text-xs font-mono font-semibold uppercase tracking-widest text-primary block mb-1">
                Active Exhibition
              </span>
              <h3 className="font-display font-bold text-xl sm:text-2xl uppercase tracking-tight text-foreground">
                {selectedExpoName}
              </h3>
            </div>

            <div className="flex flex-wrap gap-4 bg-secondary/40 px-5 py-2.5 rounded-lg border border-border">
              <LegendItem color="bg-success" label="Available" />
              <LegendItem color="bg-reserved" label="Reserved" />
              <LegendItem color="bg-primary" label="Occupied" />
              {myBooth && <LegendItem color="bg-primary ring-2 ring-primary/40" label="Your Booth" />}
            </div>
          </div>

          {/* Loading State */}
          {loading ? (
            <div className="flex flex-col items-center justify-center py-24 gap-3">
              <Loader2 className="animate-spin text-primary" size={36} />
              <p className="text-xs font-mono uppercase tracking-widest text-muted-foreground">Syncing Floor Plan...</p>
            </div>
          ) : (
            <>
              {/* Booth Grid */}
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-10 gap-3">
                {sortedBooths.map((booth) => (
                  <BoothBox 
                    key={booth._id} 
                    booth={booth} 
                    isMyBooth={Boolean(myBooth && booth._id === myBooth._id)}
                    onClick={() => handleBoothClick(booth)} 
                  />
                ))}
              </div>

              <div className="mt-10 flex justify-center opacity-40">
                <div className="px-8 py-2 border border-dashed border-border rounded-lg text-[10px] font-mono uppercase tracking-widest text-muted-foreground">
                  Main Entrance Gate
                </div>
              </div>
            </>
          )}
        </Card>
      )}

      {/* Booth Request Modal */}
      {showRequestModal && selectedBooth && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 backdrop-blur-md bg-background/80">
          <Card className="rounded-2xl p-6 sm:p-8 max-w-lg w-full shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center mb-6 pb-4 border-b border-border">
              <h2 className="font-display font-bold text-xl uppercase tracking-tight text-foreground">
                Request Booth
              </h2>
              <button 
                onClick={() => setShowRequestModal(false)} 
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary/60 transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            
            <div className="space-y-4 mb-6">
              <div className="bg-secondary/40 border border-border rounded-lg p-4">
                <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-muted-foreground block mb-1">
                  Selected Booth
                </span>
                <p className="text-2xl font-mono font-bold text-primary">#{selectedBooth.boothNumber}</p>
              </div>
              
              <div className="bg-primary/10 border border-primary/30 rounded-lg p-4 flex gap-3">
                <AlertCircle size={18} className="text-primary flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-mono font-semibold uppercase tracking-wider text-primary">
                    Administrator Review
                  </p>
                  <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                    Your booth booking request will be submitted to event administrators for verification and approval.
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <Button
                variant="primary"
                size="lg"
                onClick={handleBoothRequest}
                disabled={requestingBooth}
                className="w-full font-mono"
              >
                {requestingBooth ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    Submitting...
                  </>
                ) : (
                  <>
                    <CheckCircle size={16} />
                    Submit Request
                  </>
                )}
              </Button>
              <Button
                variant="outline"
                size="md"
                onClick={() => {
                  setShowRequestModal(false);
                  setSelectedBooth(null);
                }}
                className="w-full font-mono"
              >
                Cancel
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};

/* --- BOOTH BOX --- */
const BoothBox = ({ booth, isMyBooth, onClick }) => {
  const status = booth.status?.toLowerCase();
  const isPending = status === 'pending' || status === 'reserved';
  const isOccupied = status === 'approved' || status === 'occupied';
  const isAvailable = status === 'available';
  
  let exhibitorName = '';
  if (isOccupied && booth.exhibitor) {
    if (typeof booth.exhibitor === 'object' && booth.exhibitor.companyDetails?.companyName) {
      exhibitorName = booth.exhibitor.companyDetails.companyName;
    } else if (typeof booth.exhibitor === 'string') {
      exhibitorName = booth.companyName || 'Occupied';
    }
  }
  
  return (
    <div 
      onClick={isAvailable ? onClick : undefined}
      title={exhibitorName || undefined}
      className={`relative aspect-square rounded-lg border transition-all duration-200 ${isAvailable ? 'cursor-pointer' : 'cursor-default'} group flex flex-col items-center justify-center overflow-visible
        ${isMyBooth ? 'ring-2 ring-primary ring-offset-2 ring-offset-background' : ''}
        ${isOccupied
          ? 'border-primary/60 bg-primary/10 hover:border-primary hover:bg-primary/20'
          : isPending
          ? 'border-reserved/60 bg-reserved/10 hover:border-reserved hover:bg-reserved/20'
          : 'border-success/60 bg-success/10 hover:border-success hover:bg-success/20'}`}
    >
      {isMyBooth && (
        <span className="absolute top-1 right-1 px-1 py-0.5 rounded text-[8px] font-mono font-bold uppercase bg-primary text-primary-foreground tracking-wider leading-none">
          Mine
        </span>
      )}
      <span className={`text-xl sm:text-2xl font-mono font-bold tracking-tight transition-colors
        ${isOccupied ? 'text-primary' : isPending ? 'text-reserved' : 'text-success'}`}>
        {booth.boothNumber}
      </span>
      
      <span className="text-[7px] font-mono font-semibold uppercase tracking-normal whitespace-nowrap leading-none text-muted-foreground mt-1">
        {isOccupied ? 'Occupied' : isPending ? 'Reserved' : 'Available'}
      </span>

      {(isOccupied || isPending) && (
        <div className="absolute z-30 bottom-[calc(100%+0.5rem)] left-1/2 -translate-x-1/2 hidden group-hover:block pointer-events-none w-40 rounded-md border border-border bg-card px-3 py-2 text-center shadow-xl">
          <span className="text-foreground text-xs font-mono font-semibold leading-tight break-words">
            {isMyBooth ? 'Your Booth' : isOccupied ? exhibitorName : 'Pending Approval'}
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

export default ExhibitorFloorPlan;
