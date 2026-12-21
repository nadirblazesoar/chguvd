import React, { useState, useEffect, useCallback } from 'react';
import { User, Mail, Phone, Building2, Loader2, MapPin } from 'lucide-react';
import API from '../api';
import { toast } from 'react-toastify';
import { Card, Badge } from './ui';

/**
 * @component ExhibitorManagement
 * @description Admin component displaying the list of active exhibitors assigned to an expo.
 * Redesigned with EventSphere Warm Editorial Dark design system.
 */
const ExhibitorManagement = ({ expoId }) => {
  const [exhibitors, setExhibitors] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchExhibitors = useCallback(async () => {
    try {
      setLoading(true);
      const { data } = await API.get(`/expos/${expoId}/exhibitors`);
      setExhibitors(data.data || []);
    } catch (err) {
      console.error(err);
      toast.error('Failed to fetch exhibitors');
    } finally {
      setLoading(false);
    }
  }, [expoId]);

  useEffect(() => {
    if (expoId) {
      fetchExhibitors();
    }
  }, [expoId, fetchExhibitors]);

  if (!expoId) {
    return (
      <div className="border border-dashed border-border rounded-xl p-12 text-center bg-card/30">
        <p className="text-xs font-mono uppercase tracking-widest text-muted-foreground">Select an expo to view exhibitors</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="py-24 flex flex-col justify-center items-center gap-3">
        <Loader2 className="animate-spin text-primary" size={32} />
        <p className="text-xs font-mono uppercase tracking-widest text-muted-foreground">Querying Exhibitor Roster...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 mb-1.5">
          <span className="text-[10px] font-mono font-semibold uppercase tracking-widest text-primary">
            Roster & Allocations // Directory
          </span>
        </div>
        <h3 className="font-display font-extrabold text-2xl sm:text-3xl uppercase tracking-tight text-foreground">
          Exhibitor Directory
        </h3>
        <p className="text-muted-foreground text-xs mt-0.5">
          Corporate entities, booth allocations, and primary contact delegates.
        </p>
      </div>

      {/* Exhibitors List */}
      {exhibitors.length === 0 ? (
        <div className="border border-dashed border-border rounded-xl p-16 text-center bg-card/30 flex flex-col items-center">
          <div className="w-12 h-12 rounded-lg bg-secondary/80 border border-border flex items-center justify-center text-muted-foreground mb-4">
            <Building2 size={24} />
          </div>
          <h4 className="font-display font-bold text-base uppercase tracking-tight text-foreground mb-1">
            No Exhibitors Assigned
          </h4>
          <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider">
            Approved exhibitors will appear here once booth requests are confirmed.
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {exhibitors.map(booth => (
            <Card key={booth._id} className="p-5 sm:p-6 transition-all duration-200 hover:border-border-strong">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-4 pb-4 border-b border-border">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-lg bg-primary/15 border border-primary/30 flex items-center justify-center text-primary flex-shrink-0">
                    <Building2 size={22} />
                  </div>
                  <div>
                    <h4 className="font-display font-bold text-base sm:text-lg uppercase tracking-tight text-foreground">
                      {booth.exhibitor?.companyDetails?.companyName || booth.companyName || 'Independent Exhibitor'}
                    </h4>
                    <div className="flex items-center gap-2 mt-1">
                      <Badge variant="primary" className="font-mono text-[10px]">
                        Booth #{booth.boothNumber}
                      </Badge>
                      <Badge variant={booth.status === 'approved' ? 'success' : 'outline'}>
                        {booth.status}
                      </Badge>
                    </div>
                  </div>
                </div>
              </div>

              {/* Exhibitor Details Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1 text-xs font-mono">
                <div>
                  <p className="text-muted-foreground uppercase tracking-wider text-[10px] mb-1">
                    Contact Delegate
                  </p>
                  <p className="text-foreground font-semibold flex items-center gap-1.5">
                    <User size={13} className="text-primary" />
                    <span>{booth.exhibitor?.name || 'N/A'}</span>
                  </p>
                </div>

                <div>
                  <p className="text-muted-foreground uppercase tracking-wider text-[10px] mb-1">
                    Direct Email
                  </p>
                  <p className="text-foreground font-semibold flex items-start gap-1.5 min-w-0">
                    <Mail size={13} className="text-primary flex-shrink-0" />
                    <span className="min-w-0 break-all">{booth.exhibitor?.email || 'N/A'}</span>
                  </p>
                </div>

                <div>
                  <p className="text-muted-foreground uppercase tracking-wider text-[10px] mb-1">
                    Telephone Contact
                  </p>
                  <p className="text-foreground font-semibold flex items-center gap-1.5">
                    <Phone size={13} className="text-primary" />
                    <span>{booth.exhibitor?.phone || booth.exhibitor?.companyDetails?.phone || 'Not Specified'}</span>
                  </p>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default ExhibitorManagement;
