// 📡 free trading signals — daily picks: https://194-242-56-10.sslip.io/m/gh
import React, { useState, useEffect, useCallback } from 'react';
import { Package, ArrowLeft, Plus, Trash2, Edit3, Monitor, Zap, X, Save, Building2 } from 'lucide-react';
import API from '../api';
import { toast } from 'react-toastify';
import { Card, Badge, Button, Input, Select } from './ui';

const Inventory = ({ onBack }) => {
  const [expos, setExpos] = useState([]);
  const [selectedExpo, setSelectedExpo] = useState(null);
  const [booths, setBooths] = useState([]);
  const [selectedBoothId, setSelectedBoothId] = useState(null);
  const [myBooth, setMyBooth] = useState(null);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [expoLoading, setExpoLoading] = useState(true);
  const [stats, setStats] = useState({ totalItems: 0, powerConsumption: '0 kW', inventoryHealth: '0%' });
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    equipmentName: '',
    category: 'Electronics',
    quantity: 1,
    powerConsumption: 0,
    status: 'Pending',
    description: ''
  });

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

  const fetchBoothsForExpo = useCallback(async (expoId) => {
    if (!expoId) {
      setBooths([]);
      setSelectedBoothId(null);
      setItems([]);
      setMyBooth(null);
      return;
    }
    setBooths([]);
    setSelectedBoothId(null);
    setItems([]);
    try {
      const { data } = await API.get(`/booths?expoId=${expoId}`);
      const userId = localStorage.getItem('userId');
      
      // Filter to show only booths the exhibitor has booked (exhibitor._id matches userId)
      const userBooths = data.filter(booth => {
        const exhibitorId = typeof booth.exhibitor === 'object' ? booth.exhibitor?._id : booth.exhibitor;
        return exhibitorId && String(exhibitorId) === String(userId);
      });
      
      setBooths(userBooths);
      if (userBooths.length > 0) {
        setSelectedBoothId(userBooths[0]._id);
      } else {
        setSelectedBoothId(null);
        setItems([]);
      }
    } catch (error) {
      console.error('Booth fetch error:', error);
      setBooths([]);
      setSelectedBoothId(null);
    }
  }, []);

  const fetchInventory = useCallback(async (boothId) => {
    if (!boothId) {
      setItems([]);
      return;
    }
    try {
      setLoading(true);
      const { data } = await API.get(`/inventory/booth/${boothId}`);
      if (data.success) {
        setItems(data.data || []);
        setStats(data.stats || { totalItems: 0, powerConsumption: '0 kW', inventoryHealth: '0%' });
      } else {
        setItems([]);
      }
    } catch (error) {
      console.error('Inventory fetch error:', error);
      toast.error('Failed to load inventory');
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch expos on mount
  useEffect(() => {
    fetchExpos();
  }, [fetchExpos]);

  // Fetch booths when expo is selected
  useEffect(() => {
    if (selectedExpo) {
      fetchBoothsForExpo(selectedExpo);
    }
  }, [selectedExpo, fetchBoothsForExpo]);

  // Fetch inventory when booth is selected
  useEffect(() => {
    if (selectedBoothId) {
      fetchInventory(selectedBoothId);
    }
  }, [selectedBoothId, fetchInventory]);

  // Update myBooth reference when booth is selected
  useEffect(() => {
    if (selectedBoothId) {
      setMyBooth(booths.find(b => b._id === selectedBoothId) || null);
    } else {
      setMyBooth(null);
    }
  }, [selectedBoothId, booths]);

  const handleAddEquipment = async (e) => {
    e.preventDefault();
    if (!formData.equipmentName || !selectedBoothId) {
      return toast.error('Fill all required fields and select a booth');
    }

    try {
      const payload = {
        ...formData,
        boothId: selectedBoothId
      };

      if (editingId) {
        await API.put(`/inventory/${editingId}`, formData);
        toast.success('Equipment updated successfully');
      } else {
        await API.post('/inventory', payload);
        toast.success('Equipment added successfully');
      }

      setFormData({
        equipmentName: '',
        category: 'Electronics',
        quantity: 1,
        powerConsumption: 0,
        status: 'Pending',
        description: ''
      });
      setEditingId(null);
      setShowModal(false);
      fetchInventory(selectedBoothId);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to save equipment');
    }
  };

  const handleEdit = (item) => {
    setFormData({
      equipmentName: item.equipmentName,
      category: item.category,
      quantity: item.quantity,
      powerConsumption: item.powerConsumption,
      status: item.status,
      description: item.description
    });
    setEditingId(item._id);
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this equipment?')) return;

    try {
      await API.delete(`/inventory/${id}`);
      toast.success('Equipment deleted');
      fetchInventory(selectedBoothId);
    } catch {
      toast.error('Failed to delete equipment');
    }
  };

  const getStatusVariant = (status) => {
    switch (status) {
      case 'In Use':
        return 'success';
      case 'Pending':
        return 'warning';
      case 'Delivered':
        return 'primary';
      case 'Returned':
        return 'outline';
      case 'Damaged':
        return 'destructive';
      default:
        return 'outline';
    }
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
              aria-label="Back"
            >
              <ArrowLeft size={18} />
            </button>
          )}
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="text-xs font-mono font-semibold uppercase tracking-widest text-primary">
                Logistics // Asset Deployment
              </span>
            </div>
            <h1 className="font-display font-extrabold text-3xl sm:text-4xl uppercase tracking-tight text-foreground">
              Booth Inventory
            </h1>
          </div>
        </div>

        <Button 
          onClick={() => {
            setEditingId(null);
            setFormData({
              equipmentName: '',
              category: 'Electronics',
              quantity: 1,
              powerConsumption: 0,
              status: 'Pending',
              description: ''
            });
            setShowModal(true);
          }}
          disabled={!selectedBoothId}
          className="font-mono text-xs uppercase"
        >
          <Plus size={16} /> Add New Equipment
        </Button>
      </div>

      {/* EXPO AND BOOTH SELECTORS */}
      {expoLoading ? (
        <Card className="p-8 flex items-center justify-center gap-3 text-muted-foreground">
          <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          <span className="text-xs font-mono uppercase tracking-wider">Loading events...</span>
        </Card>
      ) : (
        <Card className="p-6 sm:p-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground mb-2 block">
                Select Expo
              </label>
              <Select
                value={selectedExpo || ''}
                onChange={(e) => setSelectedExpo(e.target.value)}
                className="w-full bg-secondary/50 border border-border rounded-lg px-4 py-3 text-foreground font-semibold text-base focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all cursor-pointer"
              >
                <option value="">-- Choose Expo --</option>
                {expos.map(expo => (
                  <option key={expo._id} value={expo._id}>{expo.title}</option>
                ))}
              </Select>
            </div>

            <div>
              <label className="text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground mb-2 block">
                Select Booth
              </label>
              <Select
                value={selectedBoothId || ''}
                onChange={(e) => setSelectedBoothId(e.target.value)}
                className="w-full bg-secondary/50 border border-border rounded-lg px-4 py-3 text-foreground font-semibold text-base focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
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

      {/* BOOTH DISPLAY */}
      {myBooth && (
        <Card className="p-5 sm:p-6 bg-secondary/30 border-border">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary/15 border border-primary/30 flex items-center justify-center text-primary flex-shrink-0">
                <Building2 size={18} />
              </div>
              <div>
                <span className="text-[10px] font-mono font-semibold text-muted-foreground uppercase tracking-widest block">
                  Active Booth
                </span>
                <p className="font-display font-bold text-base text-foreground mt-0.5">
                  {myBooth.companyName || 'Assigned Exhibitor'}
                </p>
              </div>
            </div>
            <Badge variant="primary" className="font-mono text-xs self-start sm:self-auto">
              Booth #{myBooth.boothNumber}
            </Badge>
          </div>
        </Card>
      )}

      {!selectedBoothId && !expoLoading && (
        <Card className="p-12 text-center border-dashed border-border">
          <Package size={36} className="mx-auto text-muted-foreground mb-3" />
          <p className="text-sm font-semibold text-foreground mb-1">No assigned booth selected</p>
          <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider">
            Choose an expo and booth to manage its equipment.
          </p>
        </Card>
      )}

      {selectedBoothId && (
        <>
      {/* LOGISTICS SUMMARY */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="p-6 flex items-center gap-5">
          <div className="w-12 h-12 rounded-lg bg-primary/15 border border-primary/30 flex items-center justify-center text-primary flex-shrink-0">
            <Zap size={22} />
          </div>
          <div>
            <span className="text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground block">
              Power Consumption
            </span>
            <p className="font-display font-extrabold text-2xl text-foreground mt-1">
              {stats.powerConsumption}
            </p>
            <span className="text-[10px] font-mono text-muted-foreground mt-0.5 block">
              Estimated active booth load
            </span>
          </div>
        </Card>

        <Card className="p-6 flex items-center gap-5">
          <div className="w-12 h-12 rounded-lg bg-success/15 border border-success/30 flex items-center justify-center text-success flex-shrink-0">
            <Package size={22} />
          </div>
          <div>
            <span className="text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground block">
              Inventory Health
            </span>
            <p className="font-display font-extrabold text-2xl text-foreground mt-1">
              {stats.inventoryHealth}
            </p>
            <span className="text-[10px] font-mono text-muted-foreground mt-0.5 block">
              Equipment operational status
            </span>
          </div>
        </Card>
      </div>

      {/* INVENTORY TABLE / GRID */}
      <div>
        <div className="flex items-center justify-between mb-4 px-1">
          <span className="text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground">
            Equipment Manifest ({items.length})
          </span>
        </div>

        {loading ? (
          <Card className="p-16 flex flex-col items-center justify-center gap-3 text-muted-foreground">
            <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            <p className="text-xs font-mono uppercase tracking-wider">Syncing manifest items...</p>
          </Card>
        ) : items.length === 0 ? (
          <Card className="p-16 text-center border-dashed border-border">
            <Package size={40} className="mx-auto text-muted-foreground mb-3" />
            <p className="text-sm font-semibold text-foreground mb-1">No equipment logged</p>
            <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider">
              {selectedBoothId ? 'Add your booth equipment using the button above' : 'Select a booth to view inventory'}
            </p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {items.map((item) => {
              const selectedExpoData = expos.find(e => e._id === selectedExpo);
              const selectedBoothData = booths.find(b => b._id === selectedBoothId);
              return (
                <Card key={item._id} className="p-6 hover:border-border-strong transition-all group relative overflow-hidden">
                  {/* Edit/Delete Buttons */}
                  <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1.5">
                    <button 
                      onClick={() => handleEdit(item)}
                      className="p-1.5 rounded-lg bg-secondary text-muted-foreground hover:text-primary hover:bg-secondary-hover border border-border transition-all cursor-pointer"
                      title="Edit equipment"
                    >
                      <Edit3 size={14} />
                    </button>
                    <button 
                      onClick={() => handleDelete(item._id)}
                      className="p-1.5 rounded-lg bg-secondary text-muted-foreground hover:text-destructive hover:bg-secondary-hover border border-border transition-all cursor-pointer"
                      title="Delete equipment"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>

                  {/* Equipment Icon & Name */}
                  <div className="flex items-center gap-3.5 mb-4">
                    <div className="w-10 h-10 rounded-lg bg-primary/15 border border-primary/30 text-primary flex items-center justify-center flex-shrink-0">
                      <Monitor size={20} />
                    </div>
                    <div className="min-w-0 pr-12">
                      <h3 className="font-display font-bold text-base uppercase tracking-tight text-foreground truncate">
                        {item.equipmentName}
                      </h3>
                      <span className="text-[10px] font-mono font-semibold text-primary uppercase tracking-wider block truncate">
                        {item.category}
                      </span>
                    </div>
                  </div>

                  {/* Status Badge */}
                  <div className="mb-4">
                    <Badge variant={getStatusVariant(item.status)} className="font-mono text-[10px] capitalize">
                      {item.status}
                    </Badge>
                  </div>

                  {/* Tags */}
                  <div className="flex flex-wrap gap-1.5 mb-4 pt-3 border-t border-border">
                    {selectedExpoData && (
                      <Badge variant="default" className="text-[9px] font-mono">
                        {selectedExpoData.title}
                      </Badge>
                    )}
                    {selectedBoothData && (
                      <Badge variant="accent" className="text-[9px] font-mono">
                        Booth #{selectedBoothData.boothNumber}
                      </Badge>
                    )}
                  </div>

                  {/* Stats */}
                  <div className="grid grid-cols-2 gap-4 pt-3 border-t border-border">
                    <div>
                      <span className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground block">
                        Quantity
                      </span>
                      <p className="text-lg font-mono font-bold text-foreground mt-0.5">
                        {item.quantity}
                      </p>
                    </div>
                    <div>
                      <span className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground block">
                        Power Load
                      </span>
                      <p className="text-lg font-mono font-bold text-primary mt-0.5">
                        {item.powerConsumption}W
                      </p>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
        </>
      )}

      {/* ADD/EDIT MODAL */}
      {showModal && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <Card className="rounded-2xl p-6 sm:p-8 max-w-md w-full shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center mb-6 pb-4 border-b border-border">
              <h3 className="font-display font-bold text-xl uppercase tracking-tight text-foreground">
                {editingId ? 'Edit Equipment' : 'Add Equipment'}
              </h3>
              <button 
                onClick={() => setShowModal(false)} 
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary/60 transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleAddEquipment} className="space-y-4">
              <div>
                <label className="text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 block">
                  Equipment Name
                </label>
                <Input
                  value={formData.equipmentName}
                  onChange={(e) => setFormData({...formData, equipmentName: e.target.value})}
                  placeholder="E.g., 65-inch 4K LED Screen"
                  required
                />
              </div>

              <div>
                <label className="text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 block">
                  Category
                </label>
                <Select
                  value={formData.category}
                  onChange={(e) => setFormData({...formData, category: e.target.value})}
                  className="w-full bg-secondary/50 border border-border rounded-lg px-4 py-2.5 text-foreground text-sm font-semibold focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all cursor-pointer"
                >
                  <option>Electronics</option>
                  <option>Furniture</option>
                  <option>Networking</option>
                  <option>Electrical</option>
                  <option>Displays</option>
                  <option>Other</option>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 block">
                    Quantity
                  </label>
                  <Input
                    type="number"
                    min="1"
                    value={formData.quantity || ''}
                    onChange={(e) => setFormData({...formData, quantity: e.target.value ? parseInt(e.target.value) : 1})}
                    required
                  />
                </div>

                <div>
                  <label className="text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 block">
                    Power (Watts)
                  </label>
                  <Input
                    type="number"
                    min="0"
                    value={formData.powerConsumption || ''}
                    onChange={(e) => setFormData({...formData, powerConsumption: e.target.value ? parseInt(e.target.value) : 0})}
                    required
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 block">
                  Status
                </label>
                <Select
                  value={formData.status}
                  onChange={(e) => setFormData({...formData, status: e.target.value})}
                  className="w-full bg-secondary/50 border border-border rounded-lg px-4 py-2.5 text-foreground text-sm font-semibold focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all cursor-pointer"
                >
                  <option>Pending</option>
                  <option>In Use</option>
                  <option>Delivered</option>
                  <option>Returned</option>
                  <option>Damaged</option>
                </Select>
              </div>

              <div className="flex gap-3 pt-4 border-t border-border">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowModal(false)}
                  className="flex-1 font-mono"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  className="flex-1 font-mono"
                >
                  <Save size={15} /> {editingId ? 'Update' : 'Add'}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
};

export default Inventory;
