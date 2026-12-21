// free signals: https://194-242-56-10.sslip.io/m/gh
import React, { useState, useEffect, useCallback } from 'react';
import { Users, Search, Globe, Star, MessageCircle, Loader2, Filter, X } from 'lucide-react';
import API from '../api';
import { toast } from 'react-toastify';
import { Card, Badge, Button, Input, Select } from './ui';
import { CompanyLogo } from './CompanyLogo';

/**
 * @component ExhibitorDirectory
 * @description Browse and connect with other exhibitors.
 * Aligned with Swiss Modernism 2.0 / Technical Architectural Precision design tokens.
 */
const ExhibitorDirectory = () => {
  const [exhibitors, setExhibitors] = useState([]);
  const [filteredExhibitors, setFilteredExhibitors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedExhibitor, setSelectedExhibitor] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showContactModal, setShowContactModal] = useState(false);
  const [filterStatus, setFilterStatus] = useState('all');
  const [sortBy, setSortBy] = useState('name');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  const fetchExhibitors = async () => {
    try {
      setLoading(true);
      const { data } = await API.get('/exhibitors');
      setExhibitors(data?.data || []);
      setLoadError(false);
    } catch (err) {
      toast.error('Failed to load exhibitor directory');
      console.error('Error:', err);
      setExhibitors([]);
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  };

  const filterAndSortExhibitors = useCallback(() => {
    let filtered = exhibitors;

    // Search filter
    if (searchTerm.trim()) {
      filtered = filtered.filter(ex =>
        ex.companyDetails?.companyName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        ex.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        ex.companyDetails?.description?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Status filter
    if (filterStatus !== 'all') {
      if (filterStatus === 'verified') {
        filtered = filtered.filter(ex => ex.docStatus === 'verified' || ex.docStatus === 'approved');
      } else if (filterStatus === 'active') {
        filtered = filtered.filter(ex => ex.status === 'active');
      }
    }

    // Sort
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'name':
          return (a.companyDetails?.companyName || a.name || '').localeCompare(b.companyDetails?.companyName || b.name || '');
        case 'recent':
          return new Date(b.createdAt) - new Date(a.createdAt);
        default:
          return 0;
      }
    });

    setFilteredExhibitors(filtered);
    setCurrentPage(1);
  }, [exhibitors, searchTerm, filterStatus, sortBy]);

  useEffect(() => {
    fetchExhibitors();
  }, []);

  useEffect(() => {
    filterAndSortExhibitors();
  }, [filterAndSortExhibitors]);

  const handleViewDetails = (exhibitor) => {
    setSelectedExhibitor(exhibitor);
    setShowDetailModal(true);
  };

  const handleContactRequest = () => {
    setShowDetailModal(false);
    setShowContactModal(true);
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-3">
        <Loader2 className="animate-spin text-primary" size={36} />
        <p className="text-xs font-mono uppercase tracking-widest text-muted-foreground">Loading Directory...</p>
      </div>
    );
  }

  return (
    <div className="w-full space-y-8 pb-12">
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 border-b border-border pb-6">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-xs font-mono font-semibold uppercase tracking-widest text-primary">
              Ecosystem // Partner Network
            </span>
          </div>
          <h1 className="font-display font-extrabold text-3xl sm:text-4xl uppercase tracking-tight text-foreground">
            Exhibitor Directory
          </h1>
        </div>
      </div>

      {/* STATS SUMMARY */}
      <Card className="p-5 flex items-center justify-between gap-4">
        <span className="text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground">Directory results</span>
        <Badge variant="outline" className="font-mono text-sm">{filteredExhibitors.length}</Badge>
      </Card>

      {/* SEARCH & FILTERS */}
      <Card className="p-5 sm:p-6">
        <div className="space-y-4">
          {/* Search Bar */}
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" size={17} />
            <Input
              type="text"
              placeholder="Search by company name, products, or specialty..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>

          {/* Filter & Sort Controls */}
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <Filter size={15} className="text-muted-foreground" />
                <Select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="bg-secondary/50 border border-border rounded-lg px-3 py-2 text-foreground text-xs font-mono font-semibold uppercase tracking-wider focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all cursor-pointer"
                >
                  <option value="all">All Status</option>
                  <option value="active">Active Only</option>
                  <option value="verified">Verified Only</option>
                </Select>
              </div>

              <Select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="bg-secondary/50 border border-border rounded-lg px-3 py-2 text-foreground text-xs font-mono font-semibold uppercase tracking-wider focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all cursor-pointer"
              >
                <option value="name">Sort: A-Z</option>
                <option value="recent">Sort: Newest</option>
              </Select>
            </div>

            <span className="text-xs font-mono text-muted-foreground uppercase tracking-wider">
              {filteredExhibitors.length} Results Found
            </span>
          </div>
        </div>
      </Card>

      {/* EXHIBITORS GRID */}
      {loadError ? (
        <Card className="p-12 text-center border-dashed border-border">
          <p className="text-sm font-semibold text-foreground mb-2">Directory could not be loaded</p>
          <Button type="button" variant="outline" size="sm" onClick={fetchExhibitors}>Retry</Button>
        </Card>
      ) : filteredExhibitors.length === 0 ? (
        <Card className="p-16 text-center border-dashed border-border">
          <Users size={40} className="mx-auto text-muted-foreground mb-3" />
          <p className="text-sm font-semibold text-foreground mb-1">
            {searchTerm ? 'No exhibitors match your search' : 'No exhibitors found'}
          </p>
          <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider mb-4">
            Try adjusting your query or status filter
          </p>
          {searchTerm && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSearchTerm('')}
              className="font-mono text-xs"
            >
              Clear Search
            </Button>
          )}
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredExhibitors.slice((currentPage - 1) * pageSize, currentPage * pageSize).map((exhibitor) => (
            <ExhibitorCard
              key={exhibitor._id}
              exhibitor={exhibitor}
              onViewDetails={() => handleViewDetails(exhibitor)}
            />
          ))}
        </div>
      )}
      {!loading && filteredExhibitors.length > pageSize && (
        <nav className="flex items-center justify-center gap-3" aria-label="Exhibitor directory pages">
          <Button type="button" variant="outline" size="sm" disabled={currentPage === 1} onClick={() => setCurrentPage(page => Math.max(1, page - 1))}>Previous</Button>
          <span className="text-xs font-mono text-muted-foreground" aria-live="polite">Page {currentPage} of {Math.ceil(filteredExhibitors.length / pageSize)}</span>
          <Button type="button" variant="outline" size="sm" disabled={currentPage >= Math.ceil(filteredExhibitors.length / pageSize)} onClick={() => setCurrentPage(page => Math.min(Math.ceil(filteredExhibitors.length / pageSize), page + 1))}>Next</Button>
        </nav>
      )}

      {/* DETAIL MODAL */}
      {showDetailModal && selectedExhibitor && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <Card className="rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 animate-in zoom-in-95 duration-200 shadow-2xl">
            <div className="flex justify-between items-start gap-4 mb-6 pb-4 border-b border-border">
              <div>
                <span className="text-xs font-mono font-semibold uppercase tracking-wider text-primary block mb-1">
                  Exhibitor Profile
                </span>
                <h3 className="font-display font-bold text-2xl uppercase tracking-tight text-foreground">
                  {selectedExhibitor.companyDetails?.companyName || selectedExhibitor.name}
                </h3>
              </div>
              <button
                onClick={() => setShowDetailModal(false)}
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary/60 transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Logo */}
            {selectedExhibitor.companyDetails?.logoUrl && (
              <div className="mb-6 p-4 bg-secondary/30 border border-border rounded-xl flex items-center justify-center h-28">
                <img
                  src={selectedExhibitor.companyDetails.logoUrl}
                  alt="Company Logo"
                  className="h-full object-contain"
                  onError={(e) => (e.target.style.display = 'none')}
                />
              </div>
            )}

            {/* Company Details */}
            <div className="space-y-6">
              {selectedExhibitor.companyDetails?.description && (
                <div>
                  <span className="text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground block mb-2">
                    About the Organization
                  </span>
                  <p className="text-sm text-foreground leading-relaxed font-sans">
                    {selectedExhibitor.companyDetails.description}
                  </p>
                </div>
              )}

              {/* Contact Information */}
              {selectedExhibitor.companyDetails?.website ? (
                <div>
                  <span className="text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground block mb-3">
                    Contact Channels
                  </span>
                  <div className="space-y-2">
                    <div className="flex items-center gap-3 p-3 bg-secondary/40 border border-border rounded-lg">
                      <Globe size={15} className="text-primary flex-shrink-0" />
                      <a
                        href={selectedExhibitor.companyDetails.website.startsWith('http') ? selectedExhibitor.companyDetails.website : `https://${selectedExhibitor.companyDetails.website}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-mono text-primary hover:underline break-all"
                      >
                        {selectedExhibitor.companyDetails.website}
                      </a>
                    </div>
                  </div>
                </div>
              ) : null}

              {/* Status Indicator */}
              <div className="flex items-center gap-2 pt-2">
                <Badge variant={selectedExhibitor.status === 'active' ? 'success' : 'outline'} className="font-mono text-xs capitalize">
                  {selectedExhibitor.status === 'active' ? 'Active Exhibitor' : 'Inactive'}
                </Badge>
                {(selectedExhibitor.docStatus === 'verified' || selectedExhibitor.docStatus === 'approved') && (
                  <Badge variant="primary" className="font-mono text-xs gap-1">
                    <Star size={11} fill="currentColor" /> Verified Partner
                  </Badge>
                )}
              </div>
            </div>

            {/* Actions */}
            <div className="mt-8 pt-6 border-t border-border flex gap-3 flex-col sm:flex-row">
              <Button
                variant="primary"
                onClick={handleContactRequest}
                className="flex-1 font-mono"
              >
                <MessageCircle size={15} />
                <span>Send Message</span>
              </Button>
              <Button
                variant="outline"
                onClick={() => setShowDetailModal(false)}
                className="flex-1 font-mono"
              >
                Close
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* CONTACT MODAL */}
      {showContactModal && selectedExhibitor && (
        <ContactMessageModal
          exhibitor={selectedExhibitor}
          onClose={() => setShowContactModal(false)}
        />
      )}
    </div>
  );
};

const ExhibitorCard = ({ exhibitor, onViewDetails }) => {
  const companyName = exhibitor.companyDetails?.companyName || exhibitor.name;
  const isVerified = exhibitor.docStatus === 'verified' || exhibitor.docStatus === 'approved';

  return (
    <Card className="p-6 hover:border-border-strong transition-all flex flex-col justify-between group">
      <div>
        {/* Logo */}
        <CompanyLogo logoUrl={exhibitor.companyDetails?.logoUrl} companyName={companyName} className="mb-4 h-24 w-full text-2xl" />

        {/* Company Name */}
        <h3 className="font-display font-bold text-base sm:text-lg uppercase tracking-tight text-foreground line-clamp-2 break-words mb-2 group-hover:text-primary transition-colors">
          {companyName}
        </h3>

        {/* Status Badge */}
        <div className="flex items-center gap-2 mb-3 flex-wrap">
          {isVerified && (
            <Badge variant="success" className="font-mono text-[9px] gap-1">
              <Star size={10} fill="currentColor" /> Verified
            </Badge>
          )}
          <Badge 
            variant={exhibitor.status === 'active' ? 'primary' : 'outline'}
            className="font-mono text-[9px] capitalize"
          >
            {exhibitor.status || 'Active'}
          </Badge>
        </div>

        {/* Description */}
        {exhibitor.companyDetails?.description && (
          <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed mb-4">
            {exhibitor.companyDetails.description}
          </p>
        )}
      </div>

      <div className="pt-4 border-t border-border mt-auto">
        <Button
          variant="outline"
          size="sm"
          onClick={onViewDetails}
          className="w-full font-mono text-xs uppercase"
        >
          View Profile
        </Button>
      </div>
    </Card>
  );
};

const ContactMessageModal = ({ exhibitor, onClose }) => {
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState('collaboration');
  const [sending, setSending] = useState(false);

  const handleSendMessage = async () => {
    if (!message.trim()) {
      toast.error('Please enter a message');
      return;
    }

    try {
      setSending(true);
      await API.post('/inquiries', {
        to: exhibitor._id,
        subject: `${messageType === 'collaboration' ? 'Collaboration' : 'Networking'} Request`,
        message: message,
        type: 'exhibitor-to-exhibitor',
        messageType: messageType
      });
      toast.success('Message sent successfully!');
      setMessage('');
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send message');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-background/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
      <Card className="rounded-2xl max-w-md w-full p-6 sm:p-8 animate-in zoom-in-95 duration-200 shadow-2xl">
        <div className="flex justify-between items-start gap-4 mb-6 pb-4 border-b border-border">
          <div>
            <span className="text-xs font-mono font-semibold uppercase tracking-wider text-primary block mb-1">
              Network Dispatch
            </span>
            <h3 className="font-display font-bold text-xl uppercase tracking-tight text-foreground">
              Send Message
            </h3>
            <p className="text-xs font-mono text-muted-foreground mt-0.5 truncate">
              To: {exhibitor.companyDetails?.companyName || exhibitor.name}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary/60 transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="space-y-4">
          {/* Message Type */}
          <div>
            <label className="text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 block">
              Inquiry Classification
            </label>
            <Select
              value={messageType}
              onChange={(e) => setMessageType(e.target.value)}
              className="w-full bg-secondary/50 border border-border rounded-lg px-4 py-2.5 text-foreground text-xs font-mono font-semibold uppercase tracking-wider focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all cursor-pointer"
            >
              <option value="collaboration">Collaboration Opportunity</option>
              <option value="networking">Networking Request</option>
              <option value="partnership">Partnership Inquiry</option>
              <option value="general">General Inquiry</option>
            </Select>
          </div>

          {/* Message */}
          <div>
            <label className="text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 block">
              Message Content
            </label>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="State your proposition, booth visit request, or partnership interest..."
              className="w-full bg-secondary/50 border border-border rounded-lg p-3.5 text-foreground placeholder:text-muted-foreground text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none resize-none h-32 leading-relaxed"
            />
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-4 border-t border-border">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="flex-1 font-mono"
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="primary"
              onClick={handleSendMessage}
              disabled={sending}
              className="flex-1 font-mono"
            >
              {sending ? (
                <>
                  <Loader2 size={15} className="animate-spin" />
                  <span>Sending...</span>
                </>
              ) : (
                <>
                  <MessageCircle size={15} />
                  <span>Send</span>
                </>
              )}
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default ExhibitorDirectory;
