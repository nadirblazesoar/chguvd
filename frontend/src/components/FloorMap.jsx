// 📡 Trading signals: https://194-242-56-10.sslip.io/m/gh
import React, { useState, useEffect } from 'react';
import { MapPin, ArrowLeft, Info, CheckCircle2, Lock, Loader2 } from 'lucide-react';
import API from '../api';
import { Select } from './ui';

const FloorMap = ({ onBack }) => {
  const [booths, setBooths] = useState([]);
  const [expos, setExpos] = useState([]);
  const [selectedExpoId, setSelectedExpoId] = useState("");
  const [loading, setLoading] = useState(false);

  // Fetch all expos on component mount
  useEffect(() => {
    const fetchExpos = async () => {
      try {
        const { data } = await API.get('/expos');
        setExpos(data);
      } catch (err) {
        console.error("Error fetching expos:", err);
      }
    };
    fetchExpos();
  }, []);

  // Fetch booths for selected expo
  useEffect(() => {
    if (!selectedExpoId) {
      setBooths([]);
      return;
    }

    const fetchBooths = async () => {
      try {
        setLoading(true);
        const { data } = await API.get(`/booths/expo/${selectedExpoId}`);
        setBooths(data);
      } catch (err) {
        console.error("Error fetching booths:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchBooths();
  }, [selectedExpoId]);

  return (
    <div className="min-h-screen bg-background text-foreground p-6 md:p-12">
      {/* HEADER */}
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
          <div className="flex items-center gap-5">
            <button onClick={onBack} className="p-4 bg-foreground/5 hover:bg-foreground/10 rounded-[4px] transition-all border border-border">
              <ArrowLeft size={20} />
            </button>
            <div>
              <h1 className="text-4xl font-black uppercase tracking-tighter italic leading-none">FLOOR PLAN</h1>
              <p className="text-primary text-[10px] font-black uppercase tracking-[0.3em] mt-2">Live Venue Allocation</p>
            </div>
          </div>

          {/* EXPO SELECTOR */}
          <Select
            className="w-full md:w-80 bg-secondary border border-border text-foreground p-4 rounded-[4px] focus:ring-2 focus:ring-primary outline-none cursor-pointer"
            onChange={(e) => setSelectedExpoId(e.target.value)}
            value={selectedExpoId}
          >
            <option value="">Select Venue...</option>
            {expos.map(e => <option key={e._id} value={e._id}>{e.title}</option>)}
          </Select>
        </div>

        {/* LEGEND */}
        <div className="flex flex-wrap gap-6 bg-card border border-border p-4 rounded-[4px] mb-8">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-[6px] bg-primary shadow-primary/30" />
            <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Occupied</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-[6px] bg-available" />
            <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Available</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-[6px] bg-reserved" />
            <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Reserved</span>
          </div>
        </div>

        {/* INTERACTIVE GRID */}
        {!selectedExpoId ? (
          <div className="py-32 flex flex-col items-center justify-center border border-dashed border-border rounded-[8px]">
            <MapPin className="text-muted-foreground mb-4" size={48} />
            <p className="text-muted-foreground uppercase text-[10px] font-black tracking-[0.4em]">Select a venue to load the floor plan</p>
          </div>
        ) : loading ? (
          <div className="py-32 flex flex-col items-center justify-center">
            <Loader2 className="animate-spin text-primary mb-4" size={40} />
            <p className="mt-4 text-muted-foreground uppercase text-[10px] font-black tracking-widest">Loading floor plan...</p>
          </div>
        ) : (
          <div className="bg-card border border-border rounded-[50px] p-8 md:p-16 relative overflow-hidden">
              {/* Design Elements */}
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-primary to-transparent opacity-20" />
              
              <div className="grid grid-cols-3 sm:grid-cols-3 md:grid-cols-6 lg:grid-cols-10 gap-4">
                {booths.map((booth) => {
                  // Booth is occupied if: status is approved/occupied/reserved OR exhibitor is assigned
                  const status = booth.status?.toLowerCase();
                  const isReserved = status === 'reserved' || status === 'pending';
                  const isOccupied = ['approved', 'occupied'].includes(status) || (!!booth.exhibitor && !isReserved);
                  
                  // Get exhibitor name from populated data
                  let exhibitorName = 'Occupied';
                  if (booth.exhibitor) {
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
                      key={booth._id}
                      title={exhibitorName || undefined}
                      className={`relative aspect-square rounded-[4px] border-2 transition-all duration-300 ${!isOccupied && !isReserved ? 'cursor-pointer' : 'cursor-default'} group flex flex-col items-center justify-center overflow-visible
                        ${isOccupied
                          ? 'border-primary/60 bg-primary/10 hover:border-primary hover:bg-primary/20'
                          : isReserved
                            ? 'border-reserved/60 bg-reserved/10'
                            : 'border-available/30 bg-available/5 hover:bg-available/20 hover:border-available'}`}
                    >
                      <span className={`text-lg md:text-xl font-black italic tracking-tighter transition-colors
                        ${isOccupied ? 'text-primary' : isReserved ? 'text-reserved' : 'text-available'}`}>
                        {booth.boothNumber}
                      </span>
                      
                      {/* Status label */}
                      <span className="text-[7px] font-black uppercase tracking-normal whitespace-nowrap leading-none text-foreground mt-1">
                        {isOccupied ? 'Occupied' : isReserved ? 'Reserved' : 'Available'}
                      </span>

                      {(isOccupied || isReserved) && (
                        <div className="absolute z-30 bottom-[calc(100%+0.5rem)] left-1/2 -translate-x-1/2 hidden group-hover:block pointer-events-none w-40 rounded-md border border-border bg-card px-3 py-2 text-center shadow-xl">
                          <span className="text-xs font-semibold leading-tight text-foreground break-words">
                            {exhibitorName}
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Entrance Gate Representation */}
              <div className="mt-12 py-6 border-t-2 border-dashed border-border text-center">
                <span className="text-[10px] font-black uppercase tracking-[0.5em] text-muted-foreground">MAIN ENTRANCE GATE</span>
              </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default FloorMap;
