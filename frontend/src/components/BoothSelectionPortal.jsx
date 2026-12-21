// 📡 Trading signals: https://194-242-56-10.sslip.io/m/gh
import React, { useState, useEffect, useCallback } from 'react';
import { MapPin, Check, X, Loader2, AlertCircle, Building2 } from 'lucide-react';
import API from '../api';
import { toast } from 'react-toastify';
import { Card, Badge, Button } from './ui';

/**
 * @component BoothSelectionPortal
 * @description Browse and request available booths for an expo venue.
 * Redesigned with EventSphere Warm Editorial Dark design system.
 */
const BoothSelectionPortal = ({ expoId }) => {
  const [booths, setBooths] = useState([]);
  const [loading, setLoading] = useState(false);
  const [myBooth, setMyBooth] = useState(null);
  const [reserving, setReserving] = useState(false);

  const fetchBooths = useCallback(async () => {
    try {
      setLoading(true);
      const { data } = await API.get(`/booths/expo/${expoId}`);
      setBooths(data || []);
    } catch (err) {
      console.error(err);
      toast.error('Failed to fetch booths');
    } finally {
      setLoading(false);
    }
  }, [expoId]);

  const fetchMyBooth = useCallback(async () => {
    try {
      const { data } = await API.get('/booths/my-booth');
      if (data.success && data.data) {
        setMyBooth(data.data);
      }
    } catch (err) {
      console.error(err);
    }
  }, []);

  useEffect(() => {
    if (expoId) {
      fetchBooths();
      fetchMyBooth();
    }
  }, [expoId, fetchBooths, fetchMyBooth]);

  const handleReserveBooth = async (boothId) => {
    if (!window.confirm('Reserve this booth? You can request changes later if needed.')) {
      return;
    }

    try {
      setReserving(true);
      await API.post(`/booths/${boothId}/request`);
      toast.success('Booth reserved successfully. Waiting for admin approval.');
      fetchBooths();
      fetchMyBooth();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to reserve booth');
      console.error(err);
    } finally {
      setReserving(false);
    }
  };

  const getBoothStatus = (booth) => {
    if (myBooth && booth._id === myBooth._id) {
      return { label: 'My Booth', variant: 'primary', available: false };
    }
    if (booth.status === 'available') {
      return { label: 'Available', variant: 'success', available: true };
    }
    if (booth.status === 'reserved') {
      return { label: 'Reserved', variant: 'warning', available: false };
    }
    return { label: 'Occupied', variant: 'outline', available: false };
  };

  if (!expoId) {
    return (
      <div className="border border-dashed border-border rounded-xl p-12 text-center bg-card/30">
        <p className="text-xs font-mono uppercase tracking-widest text-muted-foreground">Select an expo to view available booths</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="py-24 flex flex-col items-center justify-center gap-3 text-muted-foreground">
        <Loader2 className="animate-spin text-primary" size={36} />
        <p className="text-xs font-mono uppercase tracking-widest">Querying booth allocations...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-border pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-xs font-mono font-semibold uppercase tracking-widest text-primary">
              Spatial Intelligence // Booth Booking
            </span>
          </div>
          <h3 className="font-display font-extrabold text-2xl sm:text-3xl uppercase tracking-tight text-foreground">
            Booth Selection
          </h3>
        </div>
        <Badge variant="outline" className="font-mono text-xs self-start sm:self-auto">
          {booths.filter(b => b.status === 'available').length} Booths Available
        </Badge>
      </div>

      {/* Current Booth */}
      {myBooth && (
        <Card className="p-6 bg-primary/10 border-primary/30">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-lg bg-primary/20 border border-primary/40 flex items-center justify-center text-primary">
              <Check size={22} />
            </div>
            <div>
              <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-muted-foreground block mb-0.5">
                Current Reservation
              </span>
              <h4 className="font-display font-bold text-xl uppercase tracking-tight text-foreground">
                Booth #{myBooth.boothNumber}
              </h4>
              <Badge variant="success" className="font-mono text-[10px] mt-1 uppercase">
                Status: {myBooth.status}
              </Badge>
            </div>
          </div>
        </Card>
      )}

      {/* Available Booths Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
        {booths.map(booth => {
          const status = getBoothStatus(booth);
          const isMyBooth = myBooth && booth._id === myBooth._id;

          return (
            <Card
              key={booth._id}
              className={`p-4 border transition-all flex flex-col items-center justify-between group text-center ${
                isMyBooth
                  ? 'border-primary ring-2 ring-primary/40 bg-primary/10'
                  : status.available
                  ? 'hover:border-success/60 hover:bg-success/5'
                  : 'opacity-70 bg-secondary/30'
              }`}
            >
              <div className="mb-2">
                <span className={`font-mono font-bold text-2xl block ${
                  isMyBooth ? 'text-primary' : status.available ? 'text-success' : 'text-muted-foreground'
                }`}>
                  #{booth.boothNumber}
                </span>
              </div>

              <div className="mb-3">
                <Badge variant={status.variant} className="font-mono text-[9px] uppercase">
                  {status.label}
                </Badge>
              </div>

              {status.available && !isMyBooth && (
                <Button
                  onClick={() => handleReserveBooth(booth._id)}
                  disabled={reserving}
                  variant="primary"
                  size="sm"
                  className="w-full font-mono text-[10px] uppercase"
                >
                  {reserving ? '...' : 'Reserve'}
                </Button>
              )}

              {isMyBooth && (
                <Badge variant="primary" className="font-mono text-[10px] uppercase">
                  Assigned
                </Badge>
              )}
            </Card>
          );
        })}
      </div>

      {/* Legend */}
      <Card className="p-4 bg-secondary/30">
        <div className="flex flex-wrap gap-4 text-xs font-mono">
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full bg-success" />
            <span className="text-muted-foreground">Available</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full bg-reserved" />
            <span className="text-muted-foreground">Reserved</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full bg-primary" />
            <span className="text-muted-foreground">Occupied</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full bg-primary ring-2 ring-primary/40" />
            <span className="text-muted-foreground">Your Booth</span>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default BoothSelectionPortal;
