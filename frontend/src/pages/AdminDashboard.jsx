// 📡 Trading signals: https://194-242-56-10.sslip.io/m/gh
import React, { useEffect, useState, useCallback } from "react";
import API from "../api";
import AdminLayout from "../layout/AdminLayout";
import FloorPlan from "../components/FloorPlan";
import AdminApprovals from "../components/AdminApprovals";
import EventSchedule from "../components/EventSchedule";
import ScheduleManagementPanel from "../components/ScheduleManagementPanel";
import WorkshopManagementPanel from "../components/WorkshopManagementPanel";
import AnalyticsPanel from "../components/AnalyticsPanel";
import ExhibitorManagement from "../components/ExhibitorManagement";
import { toast } from "react-toastify";
import {
  ArrowUpRight,
  Loader2,
  X,
  CheckCircle2,
  Building2,
  Plus,
  MapPin,
  TrendingUp,
  Check,
  XCircle,
  BarChart3,
  Users,
  Calendar,
} from "lucide-react";
import { Card, Badge, Button, Input, Select } from "../components/ui";

/**
 * @component AdminDashboard
 * @description Executive management dashboard for EventSphere administrators.
 * Styled with Swiss Modernism 2.0 / Technical Precision design tokens.
 */
const AdminDashboard = () => {
  const [exhibitors, setExhibitors] = useState([]);
  const [expos, setExpos] = useState([]);
  const [booths, setBooths] = useState([]); 
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("overview");
  const [pendingBooths, setPendingBooths] = useState([]);
  const [pendingBoothLoading, setPendingBoothLoading] = useState(true);
  const [pendingBoothError, setPendingBoothError] = useState(false);
  const [pendingExpoFilter, setPendingExpoFilter] = useState("");
  const [pendingBoothPage, setPendingBoothPage] = useState(1);
  const [approvingId, setApprovingId] = useState(null);
  const [rejectingId, setRejectingId] = useState(null);

  /** @section Modal States */
  const [availableBooths, setAvailableBooths] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [showExpoModal, setShowExpoModal] = useState(false);
  const [assigning, setAssigning] = useState(false);

  const [newExpo, setNewExpo] = useState({ title: "", description: "", location: "", date: "", category: "Tech", theme: "Innovation" });
  const [selectedExpoId, setSelectedExpoId] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [floorPlanBooths, setFloorPlanBooths] = useState([]);
  const [floorPlanLoading, setFloorPlanLoading] = useState(false);
  const [registrations, setRegistrations] = useState([]);
  const [registryLoading, setRegistryLoading] = useState(true);
  const [registryError, setRegistryError] = useState(false);
  const [selectedExhibitor] = useState(null);

  /**
   * @function fetchPendingBooths
   * @description Fetches all pending booth requests
   */
  const fetchPendingBooths = async () => {
    setPendingBoothLoading(true);
    try {
      const { data } = await API.get("/booths/admin/pending");
      setPendingBooths(data.data || []);
      setPendingBoothError(false);
    } catch (err) {
      console.error("Error fetching pending booths:", err);
      setPendingBooths([]);
      setPendingBoothError(true);
    } finally {
      setPendingBoothLoading(false);
    }
  };

  /**
   * @function fetchData
   */
  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [exhRes, expoRes, boothRes] = await Promise.all([
        API.get("/auth/users?role=exhibitor"),
        API.get("/expos"),
        API.get("/booths/admin/all")
      ]);

      setExhibitors(exhRes.data);
      setExpos(expoRes.data);
      setBooths(boothRes.data);
      setAvailableBooths(boothRes.data.filter((s) => s.status === "available"));
    } catch (err) {
      console.error("System Error:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    fetchPendingBooths();
  }, [fetchData]);

  // Fetch booths when expo is selected for floor plan
  useEffect(() => {
    if (selectedExpoId) {
      fetchFloorPlanBooths(selectedExpoId);
    } else {
      setFloorPlanBooths([]);
    }
  }, [selectedExpoId]);

  // Fetch registry logs (exhibitor/attendee login activity)
  useEffect(() => {
    setRegistryLoading(true);
    API.get('/auth/registry-logs?limit=10&page=1')
      .then(res => {
        setRegistrations(res.data.data || []);
        setRegistryError(false);
      })
      .catch(err => {
        console.error("Fetch error:", err);
        setRegistryError(true);
      })
      .finally(() => setRegistryLoading(false));
  }, []);

  const filteredPendingBooths = pendingExpoFilter
    ? pendingBooths.filter(booth => booth.expoId?._id === pendingExpoFilter)
    : pendingBooths;
  const pendingBoothPages = Math.max(1, Math.ceil(filteredPendingBooths.length / 10));
  const visiblePendingBooths = filteredPendingBooths.slice((pendingBoothPage - 1) * 10, pendingBoothPage * 10);

  const fetchFloorPlanBooths = async (expoId) => {
    setFloorPlanLoading(true);
    setFloorPlanBooths([]);
    try {
      const res = await API.get(`/booths/expo/${expoId}`);
      setFloorPlanBooths(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("Error fetching booths for floor plan:", err);
      toast.error("Unable to load the floor plan.");
    } finally {
      setFloorPlanLoading(false);
    }
  };

  // Logic for Create/Edit with State Reset
  const handleCreateExpo = async (e) => {
    e.preventDefault();
    try {
      if (editingId) {
        await API.put(`/expos/${editingId}`, newExpo);
      } else {
        await API.post("/expos", newExpo);
      }
      
      // CLEANUP AFTER SUCCESS
      setNewExpo({ title: "", description: "", location: "", date: "", category: "Tech", theme: "Innovation" });
      setEditingId(null);
      setShowExpoModal(false);
      fetchData(); 
    } catch (err) {
      toast.error(err.response?.data?.message || "Action failed.");
    }
  };

  const handleAssign = async (boothId) => {
    if (!selectedExhibitor) {
      toast.error("Please select an exhibitor first.");
      return;
    }
    try {
      setAssigning(true);
      await API.put("/booths/assign-booth", {
        userId: selectedExhibitor._id,
        boothId: boothId,
      });
      setShowModal(false);
      fetchData();
      
      // Refresh floor plan if an expo is selected
      if (selectedExpoId) {
        fetchFloorPlanBooths(selectedExpoId);
      }
      
      toast.success("Booth assigned successfully!");
    } catch {
      toast.error("Assignment failed.");
    } finally {
      setAssigning(false);
    }
  };

  /**
   * @function handleApproveBooth
   * @description Approves a pending booth request and refreshes floor plan instantly
   */
  const handleApproveBooth = async (boothId) => {
    try {
      setApprovingId(boothId);
      await API.put(`/booths/${boothId}/approve`);
      toast.success("Booth request has been approved successfully.");
      
      fetchPendingBooths();
      
      if (selectedExpoId) {
        fetchFloorPlanBooths(selectedExpoId);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "An error occurred while approving the booth.");
    } finally {
      setApprovingId(null);
    }
  };

  /**
   * @function handleRejectBooth
   * @description Rejects a pending booth request and refreshes floor plan
   */
  const handleRejectBooth = async (boothId) => {
    if (!window.confirm("Are you sure you want to reject this booth request? The exhibitor will be notified.")) {
      return;
    }
    try {
      setRejectingId(boothId);
      await API.put(`/booths/${boothId}/reject`);
      toast.warn("Booth request has been rejected.");
      
      fetchPendingBooths();
      
      if (selectedExpoId) {
        fetchFloorPlanBooths(selectedExpoId);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "An error occurred while rejecting the booth.");
    } finally {
      setRejectingId(null);
    }
  };

  const handleDeleteExpo = async (id) => {
    if (window.confirm("Are you sure you want to delete this Expo? This will remove all 50 booths!")) {
      try {
        await API.delete(`/expos/${id}`);
        toast.success("Expo deleted successfully!");
        fetchData(); 
      } catch (err) {
        console.error("Delete error:", err);
        alert("❌ Error deleting expo: " + (err.response?.data?.message || err.message));
        setTimeout(() => fetchData(), 1000);
      }
    }
  };

  return (
    <AdminLayout activeTab={activeTab} setActiveTab={setActiveTab}>
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-end mb-8 gap-4 sm:gap-6 border-b border-border pb-6">
        <div className="w-full sm:w-auto">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-xs font-mono font-semibold uppercase tracking-widest text-primary">
              Admin Terminal // System Controller
            </span>
          </div>
          <h1 className="font-display font-extrabold text-3xl sm:text-4xl lg:text-5xl uppercase tracking-tight text-foreground">
            {activeTab === "overview" && "Command Center"}
            {activeTab === "expos" && "Expo Engine"}
            {activeTab === "exhibitors" && "Exhibitor Hub"}
            {activeTab === "booths" && "Booth Desk"}
            {activeTab === "approvals" && "Document Vault"}
            {activeTab === "schedule" && "Event Timeline"}
            {activeTab === "workshops" && "Workshop Control"}
            {activeTab === "analytics" && "Analytics Hub"}
            {activeTab === "floorplans" && "Spatial Map"}
          </h1>
          <div className="flex items-center gap-2 mt-2">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-success opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-success"></span>
            </span>
            <p className="text-muted-foreground text-xs font-mono uppercase tracking-wider">
              System Core: <span className="text-success font-semibold">Online // Operational</span>
            </p>
          </div>
        </div>

        {activeTab === "expos" && (
          <Button 
            variant="primary"
            size="md"
            onClick={() => {
              setNewExpo({ title: "", description: "", location: "", date: "", category: "Tech", theme: "Innovation" });
              setEditingId(null);
              setShowExpoModal(true);
            }}
            className="font-mono whitespace-nowrap"
          >
            <Plus size={16} /> 
            <span>Initialize New Expo</span>
          </Button>
        )}
      </header>

      {/* --- TAB 1: EXECUTIVE OVERVIEW --- */}
      {activeTab === "overview" && (
        <div className="space-y-8 sm:space-y-10">
          {/* Stats Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4 sm:gap-6">
            <StatCard 
              label="Active Exhibitors"
              value={exhibitors.filter(e => e.status === 'active').length}
              trend="Current"
              icon={TrendingUp}
            />
            <StatCard 
              label="Total Exhibitors" 
              value={loading ? "..." : exhibitors.length} 
              trend="Verified" 
              icon={Users}
            />
            <StatCard 
              label="Active Expos" 
              value={expos.length} 
              trend="Created" 
              icon={Calendar}
            />
            <StatCard 
              label="Occupancy" 
              value={expos.length === 0 ? "0/0" : (selectedExpoId ? `${floorPlanBooths.filter(b => b.exhibitor).length}/${floorPlanBooths.length}` : `${booths.filter(b => b.exhibitor).length}/${booths.length}`)} 
              trend={expos.length === 0 ? "No Expos" : "Real-time"} 
              icon={BarChart3}
            />
          </div>
          
          {/* Latest Registrations Table */}
          <Card className="overflow-hidden">
            <div className="p-5 sm:p-6 border-b border-border flex flex-col sm:flex-row justify-between items-start sm:items-center bg-card/60 gap-3">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-primary/15 border border-primary/30 flex items-center justify-center text-primary">
                  <TrendingUp size={16} />
                </div>
                <div>
                  <h3 className="font-display font-bold text-lg text-foreground uppercase tracking-tight">
                    Registry Logs
                  </h3>
                  <span className="text-[10px] font-mono text-muted-foreground uppercase tracking-wider block">
                    Recent authentication & access events
                  </span>
                </div>
              </div>
              <Badge variant="outline" className="font-mono text-[10px]">
                Last 10 Entries
              </Badge>
            </div>
            
            {registryLoading ? (
              <div className="py-20 flex flex-col justify-center items-center gap-3">
                <Loader2 className="animate-spin text-primary" size={28} />
                <p className="text-xs font-mono uppercase tracking-widest text-muted-foreground">Syncing Registry...</p>
              </div>
            ) : registryError ? (
              <div className="py-16 text-center text-xs font-mono uppercase tracking-wider text-destructive">
                Registry logs could not be loaded.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-secondary/40 border-b border-border">
                    <tr className="text-left font-mono text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                      <th className="px-6 py-3.5">User Identity</th>
                      <th className="px-6 py-3.5 whitespace-nowrap">Access Level</th>
                      <th className="px-6 py-3.5 hidden sm:table-cell">Verification</th>
                      <th className="px-6 py-3.5 hidden md:table-cell">Timestamp</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {registrations.length === 0 ? (
                      <tr><td colSpan="4" className="px-6 py-10 text-center text-xs font-mono uppercase tracking-wider text-muted-foreground">No authentication events recorded yet.</td></tr>
                    ) : registrations.map(log => (
                      <tr key={log._id} className="hover:bg-secondary/30 transition-colors">
                        <td className="px-6 py-4">
                          <div className="flex flex-col">
                            <span className="font-semibold text-sm text-foreground uppercase tracking-tight">
                              {log.userName}
                            </span>
                            <span className="text-xs text-muted-foreground font-mono">
                              {log.email}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <Badge variant="primary" className="font-mono text-[10px]">
                            {log.role}
                          </Badge>
                        </td>
                        <td className="px-6 py-4 hidden sm:table-cell">
                          <div className="flex items-center gap-2">
                            <span className={`h-2 w-2 rounded-full ${
                              log.verification === 'verified' 
                                ? 'bg-success shadow-success/30'
                                : 'bg-warning shadow-warning/30'
                            }`} />
                            <span className="text-xs font-mono font-medium text-foreground capitalize">
                              {log.verification}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-muted-foreground font-mono text-xs hidden md:table-cell">
                          {new Date(log.timestamp).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* --- TAB 2: EXPO DIRECTORIES --- */}
      {activeTab === "expos" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...expos].sort((a, b) => new Date(a.date) - new Date(b.date)).map((expo) => (
            <Card key={expo._id} className="p-6 flex flex-col hover:border-border-strong transition-all">
              <h4 className="font-display font-bold text-xl uppercase tracking-tight text-foreground mb-3 break-words">
                {expo.title}
              </h4>
              <div className="flex flex-wrap items-center gap-2 mb-4">
                <Badge variant="outline" className="text-muted-foreground font-mono flex items-center gap-1.5">
                  <Calendar size={11} /> {expo.date ? new Date(expo.date).toLocaleDateString() : 'Date TBA'}
                </Badge>
                <Badge variant="outline" className="text-muted-foreground font-mono flex items-center gap-1.5">
                  <MapPin size={11} /> {expo.location}
                </Badge>
                <Badge variant="primary" className="font-mono">
                  {booths.filter((s) => s.expoId === expo._id).length} Booths
                </Badge>
              </div>
              <p className="text-muted-foreground text-xs leading-relaxed line-clamp-2 flex-1 mb-4">
                {expo.description}
              </p>
              
              {/* Category and Theme Badges */}
              <div className="flex flex-wrap gap-2 mb-6">
                {expo.category && (
                  <Badge variant="accent">
                    {expo.category}
                  </Badge>
                )}
                {expo.theme && (
                  <Badge variant="default">
                    {expo.theme}
                  </Badge>
                )}
              </div>
              
              <div className="flex gap-2.5 mt-auto pt-4 border-t border-border">
                <Button 
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setEditingId(expo._id);
                    setNewExpo({ 
                      title: expo.title, 
                      description: expo.description, 
                      location: expo.location, 
                      date: expo.date?.split('T')[0] || '', 
                      category: expo.category || 'Tech', 
                      theme: expo.theme || 'Innovation' 
                    });
                    setShowExpoModal(true);
                  }}
                  className="flex-1 font-mono"
                >
                  Edit
                </Button>
                <Button 
                  variant="danger"
                  size="sm"
                  onClick={() => handleDeleteExpo(expo._id)}
                  className="flex-1 font-mono"
                >
                  Delete
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* --- TAB 3: EXHIBITOR PORTAL --- */}
      {activeTab === "exhibitors" && (
        <div className="space-y-6">
          <Card className="p-6 sm:p-8">
            <label className="block text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground mb-3">
              Select Event Venue
            </label>
            <Select
              className="w-full md:w-80 bg-secondary/50 border border-border text-foreground px-4 py-2.5 rounded-lg text-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary cursor-pointer"
              onChange={(e) => setSelectedExpoId(e.target.value)}
              value={selectedExpoId}
            >
              <option value="">Choose an expo...</option>
              {expos.map((expo) => (
                <option key={expo._id} value={expo._id}>{expo.title}</option>
              ))}
            </Select>
          </Card>
          {selectedExpoId ? <ExhibitorManagement expoId={selectedExpoId} /> : (
            <div className="border border-border border-dashed rounded-xl p-12 text-center bg-card/30">
              <p className="text-xs font-mono uppercase tracking-widest text-muted-foreground">Select an expo to view exhibitors</p>
            </div>
          )}
        </div>
      )}

      {/* --- TAB 4: BOOTH REQUESTS --- */}
      {activeTab === "booths" && (
        <div className="space-y-6">
          <Card className="p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <h3 className="font-display font-bold text-xl uppercase tracking-tight text-foreground flex items-center gap-2.5">
                <CheckCircle2 className="text-primary" size={20} /> Pending Booth Requests
              </h3>
              <Select value={pendingExpoFilter} onChange={(e) => { setPendingExpoFilter(e.target.value); setPendingBoothPage(1); }} className="w-full sm:w-72">
                <option value="">All Expos</option>
                {expos.map(expo => <option key={expo._id} value={expo._id}>{expo.title}</option>)}
              </Select>
            </div>
            {pendingBoothLoading ? (
              <div className="py-20 flex justify-center items-center">
                <Loader2 className="animate-spin text-primary" size={28} />
              </div>
            ) : pendingBoothError ? (
              <p className="py-12 text-center text-xs font-mono uppercase tracking-wider text-destructive">Unable to load booth requests.</p>
            ) : filteredPendingBooths.length === 0 ? (
              <div className="py-16 text-center border border-dashed border-border rounded-xl">
                <p className="text-xs font-mono uppercase tracking-widest text-muted-foreground">No pending booth requests</p>
              </div>
            ) : (
              <div className="space-y-3 sm:space-y-4">
                {visiblePendingBooths.map((booth) => (
                  <div 
                    key={booth._id} 
                    className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-5 bg-secondary/30 border border-border rounded-xl hover:border-border-strong transition-all"
                  >
                    <div className="flex-1 w-full">
                      <div className="flex items-center gap-3 sm:gap-4 mb-3">
                        <div className="w-10 h-10 rounded-lg bg-primary/15 border border-primary/30 flex items-center justify-center text-primary flex-shrink-0">
                          <Building2 size={18} />
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-bold uppercase tracking-tight text-foreground text-sm truncate">
                            Booth #{booth.boothNumber}
                          </h4>
                          <p className="text-[10px] text-muted-foreground font-mono uppercase tracking-wider truncate">
                            {booth.expoId?.title || "Event"}
                          </p>
                        </div>
                      </div>

                      <div className="space-y-1 sm:ml-14">
                        <div>
                          <span className="text-[10px] text-muted-foreground uppercase font-mono mr-2">Exhibitor:</span>
                          <span className="text-xs text-foreground font-semibold">{booth.exhibitor?.name || "Unknown"}</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-muted-foreground uppercase font-mono mr-2">Company:</span>
                          <span className="text-xs text-muted-foreground">{booth.companyName}</span>
                        </div>
                        {booth.exhibitor?.email && (
                          <div className="hidden sm:block">
                            <span className="text-[10px] text-muted-foreground uppercase font-mono mr-2">Email:</span>
                            <span className="text-xs text-muted-foreground font-mono">{booth.exhibitor.email}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex gap-2 w-full sm:w-auto flex-shrink-0">
                      <Button
                        size="sm"
                        onClick={() => handleApproveBooth(booth._id)}
                        disabled={approvingId === booth._id || rejectingId === booth._id}
                        className="bg-success hover:bg-success-hover text-success-foreground font-mono"
                      >
                        {approvingId === booth._id ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                        <span>Approve</span>
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => handleRejectBooth(booth._id)}
                        disabled={rejectingId === booth._id || approvingId === booth._id}
                        className="font-mono"
                      >
                        {rejectingId === booth._id ? <Loader2 size={14} className="animate-spin" /> : <XCircle size={14} />}
                        <span>Reject</span>
                      </Button>
                    </div>
                  </div>
                ))}
                {pendingBoothPages > 1 && (
                  <div className="flex items-center justify-center gap-3 pt-3">
                    <Button type="button" variant="outline" size="sm" disabled={pendingBoothPage === 1} onClick={() => setPendingBoothPage(page => Math.max(1, page - 1))}>Previous</Button>
                    <span className="text-xs font-mono text-muted-foreground" aria-live="polite">Page {pendingBoothPage} of {pendingBoothPages}</span>
                    <Button type="button" variant="outline" size="sm" disabled={pendingBoothPage === pendingBoothPages} onClick={() => setPendingBoothPage(page => Math.min(pendingBoothPages, page + 1))}>Next</Button>
                  </div>
                )}
              </div>
            )}
          </Card>
        </div>
      )}
      
      {/* --- TAB 5: DOCUMENT APPROVALS --- */}
      {activeTab === "approvals" && (
        <AdminApprovals />
      )}

      {/* --- TAB 6: MASTER SCHEDULE --- */}
      {activeTab === "schedule" && (
        <div className="space-y-6">
          <Card className="p-6 sm:p-8">
            <label className="block text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground mb-3">
              Select Event Venue
            </label>
            <Select
              className="w-full md:w-80 bg-secondary/50 border border-border text-foreground px-4 py-2.5 rounded-lg text-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary cursor-pointer"
              onChange={(e) => setSelectedExpoId(e.target.value)}
              value={selectedExpoId}
            >
              <option value="">Choose an expo...</option>
              {expos.map((expo) => (
                <option key={expo._id} value={expo._id}>{expo.title}</option>
              ))}
            </Select>
          </Card>
          {selectedExpoId ? <ScheduleManagementPanel expoId={selectedExpoId} /> : (
            <div className="border border-border border-dashed rounded-xl p-12 text-center bg-card/30">
              <p className="text-xs font-mono uppercase tracking-widest text-muted-foreground">Select an expo above to manage schedule</p>
            </div>
          )}
        </div>
      )}

      {/* --- TAB 7: WORKSHOP MANAGER --- */}
      {activeTab === "workshops" && (
        <div className="space-y-6">
          <Card className="p-6 sm:p-8">
            <label className="block text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground mb-3">
              Select Event Venue
            </label>
            <Select
              className="w-full md:w-80 bg-secondary/50 border border-border text-foreground px-4 py-2.5 rounded-lg text-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary cursor-pointer"
              onChange={(e) => setSelectedExpoId(e.target.value)}
              value={selectedExpoId}
            >
              <option value="">Choose an expo...</option>
              {expos.map((expo) => (
                <option key={expo._id} value={expo._id}>{expo.title}</option>
              ))}
            </Select>
          </Card>
          {selectedExpoId ? <WorkshopManagementPanel expoId={selectedExpoId} /> : (
            <div className="border border-border border-dashed rounded-xl p-12 text-center bg-card/30">
              <p className="text-xs font-mono uppercase tracking-widest text-muted-foreground">Select an expo above to manage workshops</p>
            </div>
          )}
        </div>
      )}

      {/* --- TAB 8: ANALYTICS DASHBOARD --- */}
      {activeTab === "analytics" && (
        <div className="space-y-6">
          <Card className="p-6 sm:p-8">
            <label className="block text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground mb-3">
              Select Event Venue
            </label>
            <Select
              className="w-full md:w-80 bg-secondary/50 border border-border text-foreground px-4 py-2.5 rounded-lg text-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary cursor-pointer"
              onChange={(e) => setSelectedExpoId(e.target.value)}
              value={selectedExpoId}
            >
              <option value="">Choose an expo...</option>
              {expos.map((expo) => (
                <option key={expo._id} value={expo._id}>{expo.title}</option>
              ))}
            </Select>
          </Card>
          {selectedExpoId ? <AnalyticsPanel expoId={selectedExpoId} /> : (
            <div className="border border-border border-dashed rounded-xl p-12 text-center bg-card/30">
              <p className="text-xs font-mono uppercase tracking-widest text-muted-foreground">Select an expo above to view analytics</p>
            </div>
          )}
        </div>
      )}

      {/* --- TAB 9: SPATIAL MAP / FLOOR GRAPHICS --- */}
      {activeTab === "floorplans" && (
        <div className="space-y-6 sm:space-y-8">
          <Card className="p-6 sm:p-8 flex flex-col sm:flex-row gap-6 sm:gap-8 items-start sm:items-center">
            <div className="flex-1">
              <h3 className="font-display font-bold text-xl uppercase tracking-tight text-foreground">
                Spatial Intelligence
              </h3>
              <p className="text-muted-foreground text-xs mt-1">
                Select an active venue to visualize booth distribution.
              </p>
            </div>
            <Select
              className="w-full sm:w-80 bg-secondary/50 border border-border text-foreground px-4 py-2.5 rounded-lg text-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary cursor-pointer"
              onChange={(e) => setSelectedExpoId(e.target.value)}
              value={selectedExpoId}
            >
              <option value="">Choose Venue...</option>
              {expos.map(e => <option key={e._id} value={e._id}>{e.title}</option>)}
            </Select>
          </Card>

          {selectedExpoId ? (
            <Card className="p-8 sm:p-10 overflow-hidden relative">
              {floorPlanLoading ? (
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-10 gap-3" aria-label="Loading floor plan">
                  {Array.from({ length: 20 }, (_, index) => (
                    <div key={index} className="aspect-square rounded-lg border border-border bg-secondary/40 animate-pulse" />
                  ))}
                </div>
              ) : floorPlanBooths.length > 0 ? (
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-10 gap-3">
                  {floorPlanBooths.map((booth) => (
                    <BoothBox key={booth._id} booth={booth} />
                  ))}
                </div>
              ) : (
                <p className="py-16 text-center text-xs font-mono uppercase tracking-wider text-muted-foreground">
                  No booths are configured for this expo.
                </p>
              )}
              
              {/* Legend */}
              <div className="mt-10 pt-6 border-t border-border flex flex-wrap gap-8">
                <LegendItem color="bg-success" label="Available" />
                <LegendItem color="bg-reserved" label="Reserved" />
                <LegendItem color="bg-primary" label="Occupied" />
              </div>
            </Card>
          ) : (
            <div className="py-24 flex flex-col items-center justify-center border border-dashed border-border rounded-xl">
              <Building2 className="text-muted-foreground mb-3" size={40} />
              <p className="text-xs font-mono uppercase tracking-widest text-muted-foreground">Select a venue to load the map</p>
            </div>
          )}
        </div>
      )}

      {/* --- MODAL: ALLOCATE BOOTH --- */}
      {showModal && (
        <Modal title="Allocate Booth" onClose={() => setShowModal(false)}>
          <div className="space-y-2 mb-6">
            <p className="text-xs text-muted-foreground font-mono uppercase tracking-wider mb-3">
              Select an Expo first to see available booths
            </p>
            <Select
              className="w-full bg-secondary/50 border border-border text-foreground px-4 py-2.5 rounded-lg text-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary cursor-pointer mb-4"
              onChange={(e) => setSelectedExpoId(e.target.value)}
              value={selectedExpoId}
            >
              <option value="">Choose Expo...</option>
              {expos.map((expo) => (
                <option key={expo._id} value={expo._id}>{expo.title}</option>
              ))}
            </Select>
          </div>
          <div className="max-h-80 overflow-y-auto space-y-2 mb-6 pr-2">
            {selectedExpoId ? (
              availableBooths.filter(booth => booth.expoId === selectedExpoId).length > 0 ? (
                availableBooths.filter(booth => booth.expoId === selectedExpoId).map((booth) => (
                  <button 
                    key={booth._id} 
                    onClick={() => handleAssign(booth._id)} 
                    disabled={assigning} 
                    className="w-full flex justify-between items-center p-4 bg-secondary/40 hover:bg-primary/20 border border-border hover:border-primary/40 rounded-lg transition-all disabled:opacity-50 text-foreground cursor-pointer"
                  >
                    <span className="font-mono text-xs font-semibold uppercase">
                      Booth {booth.boothNumber} - {booth.expoId ? expos.find(e => e._id === booth.expoId)?.title : "Event"}
                    </span>
                    <ArrowUpRight size={16} className="text-primary" />
                  </button>
                ))
              ) : (
                <p className="text-center text-muted-foreground py-10 text-xs font-mono">No Available Booths for this Expo</p>
              )
            ) : (
              <p className="text-center text-muted-foreground py-10 text-xs font-mono">Please select an expo above</p>
            )}
          </div>
        </Modal>
      )}

      {/* --- MODAL: CREATE / EDIT EXPO --- */}
      {showExpoModal && (
        <Modal title={editingId ? "Edit Expo Event" : "Initialize New Expo"} onClose={() => setShowExpoModal(false)}>
          <form onSubmit={handleCreateExpo} className="space-y-4">
            <Input 
              type="text" 
              placeholder="Expo Title" 
              value={newExpo.title} 
              onChange={(e) => setNewExpo({ ...newExpo, title: e.target.value })} 
              required 
            />
            <textarea 
              placeholder="Description" 
              value={newExpo.description} 
              onChange={(e) => setNewExpo({ ...newExpo, description: e.target.value })} 
              className="w-full p-3.5 bg-secondary/50 border border-border rounded-lg text-foreground placeholder:text-muted-foreground text-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary h-24" 
              required 
            />
            <Input 
              type="text" 
              placeholder="Location" 
              value={newExpo.location} 
              onChange={(e) => setNewExpo({ ...newExpo, location: e.target.value })} 
              required 
            />
            <Input 
              type="date" 
              value={newExpo.date} 
              onChange={(e) => setNewExpo({ ...newExpo, date: e.target.value })} 
              required 
            />
            <div className="grid grid-cols-2 gap-3">
              <Select
                value={newExpo.category} 
                onChange={(e) => setNewExpo({ ...newExpo, category: e.target.value })} 
                className="w-full px-3.5 py-2.5 bg-secondary/50 border border-border rounded-lg text-foreground text-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary cursor-pointer" 
                required
              >
                <option value="">Category</option>
                <option value="Tech">Tech</option>
                <option value="Medical">Medical</option>
                <option value="Education">Education</option>
                <option value="Business">Business</option>
                <option value="Other">Other</option>
              </Select>
              <Select
                value={newExpo.theme}
                onChange={(e) => setNewExpo({ ...newExpo, theme: e.target.value })} 
                className="w-full px-3.5 py-2.5 bg-secondary/50 border border-border rounded-lg text-foreground text-sm focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary cursor-pointer" 
                required
              >
                <option value="">Theme</option>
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
            <Button 
              type="submit" 
              variant="primary" 
              size="lg" 
              className="w-full font-mono mt-2"
            >
              {editingId ? "Update Expo" : "Create Expo"}
            </Button>
          </form>
        </Modal>
      )}
    </AdminLayout>
  );
};

/* ---------- SUB-COMPONENTS ---------- */

const StatCard = ({ label, value, icon: Icon }) => (
  <Card className="flex flex-col justify-between p-5 sm:p-6 transition-all duration-200 hover:border-primary/40 hover:shadow-card-hover group">
    <div className="flex justify-between items-start gap-2">
      <span className="text-xs font-mono font-semibold text-muted-foreground uppercase tracking-wider group-hover:text-primary transition-colors">
        {label}
      </span>
    </div>
    <div className="mt-4 flex items-baseline justify-between">
      <span className="font-display font-extrabold text-3xl sm:text-4xl text-foreground tracking-tight whitespace-nowrap">
        {value}
      </span>
      {Icon && (
        <div className="w-8 h-8 rounded-lg bg-secondary/80 border border-border flex items-center justify-center text-muted-foreground group-hover:text-primary group-hover:border-primary/30 transition-colors">
          <Icon size={16} />
        </div>
      )}
    </div>
  </Card>
);

const Modal = ({ children, title, onClose }) => (
  <div className="fixed inset-0 z-[100] flex items-center justify-center bg-background/80 backdrop-blur-md p-4">
    <Card className="w-full max-w-lg p-6 sm:p-8 relative bg-card border-border shadow-2xl animate-in zoom-in-95 duration-200">
      <div className="flex justify-between items-center mb-6 pb-4 border-b border-border">
        <h2 className="font-display font-bold text-xl uppercase tracking-tight text-foreground">{title}</h2>
        <button 
          onClick={onClose} 
          className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary/60 transition-colors cursor-pointer"
        >
          <X size={18} />
        </button>
      </div>
      {children}
    </Card>
  </div>
);

const BoothBox = ({ booth }) => {
  const isPending = booth.status === 'pending' || booth.status === 'reserved';
  const isOccupied = booth.status === 'approved' || booth.status === 'occupied';
  
  const exhibitorName = booth.exhibitor?.name || 
                       booth.exhibitor?.companyDetails?.name || 
                       booth.companyName;
  
  return (
    <div 
      title={exhibitorName || undefined}
      className={`relative aspect-square rounded-lg border transition-all duration-200 cursor-default group flex flex-col items-center justify-center overflow-visible
        ${isOccupied 
          ? 'border-primary/60 bg-primary/10 hover:border-primary hover:bg-primary/20'
          : isPending
          ? 'border-reserved/60 bg-reserved/10 hover:border-reserved hover:bg-reserved/20'
          : 'border-success/60 bg-success/10 hover:border-success hover:bg-success/20'
        }`}
    >
      <span className={`text-xl sm:text-2xl font-mono font-bold tracking-tight transition-colors duration-200
        ${isOccupied ? 'text-primary' : isPending ? 'text-reserved' : 'text-success'}`}>
        {booth.boothNumber}
      </span>
      
      <span className="text-[7px] font-mono font-semibold uppercase tracking-normal whitespace-nowrap leading-none text-muted-foreground mt-1">
        {isOccupied ? 'Occupied' : isPending ? 'Reserved' : 'Available'}
      </span>
      
      {exhibitorName && (isOccupied || isPending) && (
        <div className="absolute z-30 bottom-[calc(100%+0.5rem)] left-1/2 -translate-x-1/2 hidden group-hover:block pointer-events-none w-40 rounded-md border border-border bg-card px-3 py-2 text-center shadow-xl">
          <span className="text-foreground text-xs font-mono font-semibold leading-tight break-words">
            {exhibitorName}
          </span>
        </div>
      )}
    </div>
  );
};

const LegendItem = ({ color, label }) => (
  <div className="flex items-center gap-2.5">
    <div className={`w-2.5 h-2.5 ${color} rounded-full`} />
    <span className="text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground">{label}</span>
  </div>
);

export default AdminDashboard;
