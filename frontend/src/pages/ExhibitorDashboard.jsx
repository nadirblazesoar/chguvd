// 📡 Trading signals: https://194-242-56-10.sslip.io/m/gh
import React, { useState, useEffect } from 'react';
import API from '../api';
import ExhibitorLayout from '../layout/ExhibitorLayout';
import ExhibitorFloorPlan from '../components/ExhibitorFloorPlan';
import Inventory from '../components/Inventory';
import Inquiries from '../components/Inquiries';
import StaffManagement from '../components/StaffManagement';
import DocumentManagement from '../components/DocumentManagement';
import ExhibitorDirectory from '../components/ExhibitorDirectory';
import ExhibitorProfile from '../components/ExhibitorProfile';
import { toast } from 'react-toastify';
import { CheckCircle, Clock, AlertTriangle, XCircle, Building2 } from 'lucide-react';
import { Card, Badge } from '../components/ui';

const ExhibitorDashboard = () => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [docStatus, setDocStatus] = useState('pending');
  const [, setDocsUploading] = useState(false);
  const [allBooths, setAllBooths] = useState([]);
  const [, setBoothsLoading] = useState(true);

  const fetchAllBooths = async () => {
    try {
      setBoothsLoading(true);
      const userId = localStorage.getItem('userId');
      const userIdTrimmed = String(userId).trim();
      
      // Fetch all expos for mapping
      const { data: expos } = await API.get('/expos');
      const expoMap = {};
      expos.forEach(expo => {
        expoMap[expo._id] = expo;
      });
      
      // Fetch all booths
      const { data: allBooths } = await API.get('/booths');
      
      // Filter ONLY booths where exhibitor is the CURRENT logged-in user
      const userBooths = allBooths.filter((booth) => {
        if (!booth.exhibitor) {
          return false;
        }
        
        // Extract exhibitor ID
        let exhibitorId;
        if (typeof booth.exhibitor === 'object' && booth.exhibitor._id) {
          exhibitorId = booth.exhibitor._id;
        } else if (typeof booth.exhibitor === 'string') {
          exhibitorId = booth.exhibitor;
        }
        
        const exhibitorIdTrimmed = String(exhibitorId).trim();
        return exhibitorIdTrimmed === userIdTrimmed;
      }).map(booth => ({
        ...booth,
        expoId: booth.expoId && typeof booth.expoId === 'object' 
          ? booth.expoId 
          : (expoMap[booth.expoId] || { _id: booth.expoId, title: 'Unknown Expo' })
      }));
      
      setAllBooths(userBooths);
    } catch (err) {
      console.error("Booth fetch error:", err);
      setAllBooths([]);
    } finally {
      setBoothsLoading(false);
    }
  };

  useEffect(() => {
    fetchAllBooths();
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      fetchAllBooths();
    }, 10000);
    return () => clearInterval(interval);
  }, []);

  const handleUploadDocsClick = () => {
    const docInput = document.getElementById('complianceDocUpload');
    docInput?.click();
  };

  return (
    <ExhibitorLayout activeTab={activeTab} setActiveTab={setActiveTab}>
      {activeTab === 'dashboard' && (
        <div className="space-y-8">
          <header className="border-b border-border pb-6 flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="text-xs font-mono font-semibold uppercase tracking-widest text-primary">
                  Exhibitor Operations // Live Workspace
                </span>
              </div>
              <h1 className="font-display font-extrabold text-3xl sm:text-4xl lg:text-5xl uppercase tracking-tight text-foreground">
                Partner Console
              </h1>
              <div className="flex items-center gap-2 mt-2">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-success opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-success"></span>
                </span>
                <p className="text-muted-foreground text-xs font-mono uppercase tracking-wider">
                  Event Operations: <span className="text-success font-semibold">Active // Syncing</span>
                </p>
              </div>
            </div>
          </header>

          {/* STATS OVERVIEW */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
            <Card className="p-5 sm:p-6 flex flex-col justify-between hover:border-primary/40 transition-all">
              <span className="text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground block mb-2">
                Confirmed Booths
              </span>
              <p className="font-display font-extrabold text-3xl text-foreground">
                {allBooths.filter(b => b.status === 'approved').length}
              </p>
              <div className="mt-3 pt-3 border-t border-border">
                <Badge variant="success" className="font-mono text-[10px]">
                  Allocated
                </Badge>
              </div>
            </Card>

            <Card className="p-5 sm:p-6 flex flex-col justify-between hover:border-primary/40 transition-all">
              <span className="text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground block mb-2">
                Pending Requests
              </span>
              <p className="font-display font-extrabold text-3xl text-foreground">
                {allBooths.filter(b => b.status === 'pending' || b.status === 'reserved').length}
              </p>
              <div className="mt-3 pt-3 border-t border-border">
                <Badge variant="warning" className="font-mono text-[10px]">
                  Under Review
                </Badge>
              </div>
            </Card>

            <Card className="p-5 sm:p-6 flex flex-col justify-between hover:border-primary/40 transition-all">
              <span className="text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground block mb-2">
                Total Bookings
              </span>
              <p className="font-display font-extrabold text-3xl text-foreground">
                {allBooths.length}
              </p>
              <div className="mt-3 pt-3 border-t border-border">
                <Badge variant="primary" className="font-mono text-[10px]">
                  All Venues
                </Badge>
              </div>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
              {/* All Booth Requests Section */}
              <Card className="p-6 sm:p-8 relative overflow-hidden">
                <div className="flex items-center justify-between mb-6 pb-4 border-b border-border">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-primary/15 border border-primary/30 flex items-center justify-center text-primary">
                      <Building2 size={16} />
                    </div>
                    <div>
                      <h3 className="font-display font-bold text-lg uppercase tracking-tight text-foreground">
                        Booth Requests
                      </h3>
                      <span className="text-[10px] font-mono text-muted-foreground uppercase tracking-wider block">
                        Venue bookings and validation status
                      </span>
                    </div>
                  </div>
                  <Badge variant="primary" className="font-mono text-xs">
                    {allBooths.length} Total
                  </Badge>
                </div>
                
                {allBooths.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-16 text-center border border-dashed border-border rounded-xl">
                    <Building2 size={40} className="text-muted-foreground mb-3" />
                    <p className="text-sm font-semibold text-foreground mb-1">No booth requests found</p>
                    <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider">
                      Submit a booth request from the Exhibition Floor
                    </p>
                  </div>
                ) : (() => {
                  // Group booths by expo
                  const booths = allBooths.map(booth => ({
                    ...booth,
                    expoTitle: booth.expoId && typeof booth.expoId === 'object' ? booth.expoId.title : 'Unknown Expo'
                  }));
                  
                  const groupedBooths = booths.reduce((acc, booth) => {
                    const expoTitle = booth.expoTitle;
                    if (!acc[expoTitle]) {
                      acc[expoTitle] = [];
                    }
                    acc[expoTitle].push(booth);
                    return acc;
                  }, {});
                  
                  return (
                    <div className="space-y-6">
                      {Object.keys(groupedBooths).sort().map((expoTitle) => (
                        <div key={expoTitle}>
                          <div className="mb-3 pb-2 border-b border-border">
                            <span className="text-xs font-mono font-semibold uppercase tracking-wider text-primary">
                              {expoTitle}
                            </span>
                          </div>
                          <div className="space-y-3">
                            {groupedBooths[expoTitle].map((booth) => (
                              <div key={booth._id} className="p-4 sm:p-5 bg-secondary/30 rounded-xl border border-border hover:border-border-strong transition-all">
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-2">
                                  <div>
                                    <span className="text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground block">
                                      Booth #{booth.boothNumber}
                                    </span>
                                    <p className="text-sm font-bold text-foreground mt-0.5">
                                      {booth.companyName || 'N/A'}
                                    </p>
                                  </div>
                                  <div>
                                    <Badge 
                                      variant={
                                        booth.status === 'approved' ? 'success' :
                                        booth.status === 'rejected' ? 'destructive' :
                                        booth.status === 'reserved' ? 'warning' :
                                        'warning'
                                      }
                                      className="font-mono text-[10px] capitalize gap-1.5"
                                    >
                                      {booth.status === 'approved' && <CheckCircle size={12} />}
                                      {booth.status === 'rejected' && <XCircle size={12} />}
                                      {booth.status === 'reserved' && <AlertTriangle size={12} />}
                                      {booth.status === 'pending' && <Clock size={12} />}
                                      <span>{booth.status}</span>
                                    </Badge>
                                  </div>
                                </div>
                                {booth.description && (
                                  <p className="text-xs text-muted-foreground line-clamp-2 break-words mt-1">
                                    {booth.description}
                                  </p>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  );
                })()}
              </Card>
            </div>

            {/* Sidebar Widgets */}
            <div className="space-y-6">
              <Card className="p-6 sm:p-8">
                <h3 className="font-display font-bold text-lg uppercase tracking-tight text-foreground mb-2">
                  Quick Actions
                </h3>
                <p className="text-xs text-muted-foreground leading-relaxed mb-4">
                  Manage your exhibition assets, register booth staff delegates, or browse the directory.
                </p>
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => setActiveTab('floorplan')}
                    className="w-full text-left p-3 rounded-lg bg-secondary/50 hover:bg-secondary text-[11px] leading-tight font-mono font-semibold uppercase tracking-wide text-foreground border border-border flex items-center justify-between gap-2 transition-colors cursor-pointer"
                  >
                    <span className="min-w-0">Reserve Another Booth</span>
                    <span className="text-primary flex-shrink-0">→</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('staff')}
                    className="w-full text-left p-3 rounded-lg bg-secondary/50 hover:bg-secondary text-[11px] leading-tight font-mono font-semibold uppercase tracking-wide text-foreground border border-border flex items-center justify-between gap-2 transition-colors cursor-pointer"
                  >
                    <span className="min-w-0">Register Staff</span>
                    <span className="text-primary flex-shrink-0">→</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('documents')}
                    className="w-full text-left p-3 rounded-lg bg-secondary/50 hover:bg-secondary text-[11px] leading-tight font-mono font-semibold uppercase tracking-wide text-foreground border border-border flex items-center justify-between gap-2 transition-colors cursor-pointer"
                  >
                    <span className="min-w-0">Compliance Vault</span>
                    <span className="text-primary flex-shrink-0">→</span>
                  </button>
                </div>
              </Card>

              <Card className="p-6 sm:p-8">
                <h3 className="font-display font-bold text-lg uppercase tracking-tight text-foreground mb-2">
                  Need Assistance?
                </h3>
                <p className="text-xs text-muted-foreground leading-relaxed mb-4">
                  Contact our exhibition coordination desk for booth setup, power specifications, or documentation clearance.
                </p>
                <Badge variant="outline" className="font-mono text-[10px]">
                  Coordination Desk // Online
                </Badge>
              </Card>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'floorplan' && (
        <div className="w-full">
          <ExhibitorFloorPlan />
        </div>
      )}
      {activeTab === 'inventory' && (
        <div className="w-full">
          <Inventory />
        </div>
      )}
      {activeTab === 'staff' && (
        <div className="w-full">
          <StaffManagement />
        </div>
      )}
      {activeTab === 'inquiries' && (
        <div className="w-full">
          <Inquiries />
        </div>
      )}
      {activeTab === 'directory' && (
        <div className="w-full">
          <ExhibitorDirectory />
        </div>
      )}
      {activeTab === 'documents' && (
        <div className="w-full">
          <DocumentManagement onUpload={handleUploadDocsClick} docStatus={docStatus} />
        </div>
      )}
      {activeTab === 'profile' && (
        <div className="w-full">
          <ExhibitorProfile />
        </div>
      )}
    </ExhibitorLayout>
  );
};

export default ExhibitorDashboard;
