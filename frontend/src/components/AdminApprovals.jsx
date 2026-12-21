// free signals: https://194-242-56-10.sslip.io/m/gh
import React, { useState, useEffect } from 'react';
import { CheckCircle2, XCircle, Loader2, FileCheck, Eye } from 'lucide-react';
import API from '../api';
import { toast } from 'react-toastify';
import { Card, Badge, Button } from './ui';

/**
 * @component AdminApprovals
 * @description Document verification and approval component for admin users.
 * Redesigned with EventSphere Warm Editorial Dark design system.
 */
const AdminApprovals = () => {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [approvingId, setApprovingId] = useState(null);
  const [rejectingId, setRejectingId] = useState(null);
  const [viewingId, setViewingId] = useState(null);
  const [filter, setFilter] = useState('pending');
  const [rejectionReason, setRejectionReason] = useState('');
  const [showRejectionForm, setShowRejectionForm] = useState(null);

  // Fetch documents for review
  useEffect(() => {
    const fetchDocuments = async () => {
      try {
        setLoading(true);
        const query = filter !== 'all' ? `?status=${filter}` : '';
        const res = await API.get(`/documents/admin/all${query}`);
        setDocuments(res.data.documents || []);
      } catch (err) {
        console.error('Error fetching documents:', err);
        toast.error('Failed to fetch documents');
        setDocuments([]);
      } finally {
        setLoading(false);
      }
    };

    fetchDocuments();
  }, [filter]);

  const handleApprove = async (docId) => {
    setApprovingId(docId);
    try {
      const res = await API.put(`/documents/${docId}/status`, { status: 'approved' });
      toast.success(res.data.message || 'Document approved!');
      setDocuments(documents.filter(d => d._id !== docId));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to approve document');
    } finally {
      setApprovingId(null);
    }
  };

  const handleViewDocument = async (doc) => {
    if (!doc.fileName && !doc._id) {
      toast.error('Document identifier not found');
      return;
    }
    const docKey = doc._id || doc.fileName;
    setViewingId(docKey);
    try {
      const endpoint = doc.fileName
        ? `/documents/file/${encodeURIComponent(doc.fileName)}`
        : `/documents/${doc._id}/download`;
      const response = await API.get(endpoint, { responseType: 'blob' });
      const contentType = response.headers['content-type'] || response.data?.type || 'application/pdf';
      const blob = new Blob([response.data], { type: contentType });
      const fileUrl = window.URL.createObjectURL(blob);
      window.open(fileUrl, '_blank');
    } catch (err) {
      console.error('Error viewing document:', err);
      let errorMessage = 'Failed to open document preview';
      if (err.response?.data instanceof Blob) {
        try {
          const text = await err.response.data.text();
          const json = JSON.parse(text);
          if (json.message) errorMessage = json.message;
        } catch (_) {}
      } else if (err.response?.data?.message) {
        errorMessage = err.response.data.message;
      }
      toast.error(errorMessage);
    } finally {
      setViewingId(null);
    }
  };

  const handleReject = async (docId) => {
    if (!rejectionReason.trim()) {
      toast.error('Please provide a rejection reason');
      return;
    }
    
    setRejectingId(docId);
    try {
      const res = await API.put(`/documents/${docId}/status`, {
        status: 'rejected',
        rejectionReason: rejectionReason
      });
      toast.success('Document rejected');
      setDocuments(documents.filter(d => d._id !== docId));
      setShowRejectionForm(null);
      setRejectionReason('');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to reject document');
    } finally {
      setRejectingId(null);
    }
  };

  return (
    <div className="space-y-8 pb-16">
      {/* Header and Filter */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-[10px] font-mono font-semibold uppercase tracking-widest text-primary">
              Verification Queue // Compliance
            </span>
          </div>
          <h2 className="font-display font-extrabold text-2xl sm:text-3xl uppercase tracking-tight text-foreground">
            Document Verifications
          </h2>
        </div>
        
        <div className="flex items-center gap-1.5 p-1 bg-secondary/60 rounded-lg border border-border">
          <button 
            type="button"
            onClick={() => setFilter('pending')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-mono font-semibold uppercase tracking-wider transition-all cursor-pointer ${
              filter === 'pending'
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Pending Review
          </button>
          <button 
            type="button"
            onClick={() => setFilter('all')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-mono font-semibold uppercase tracking-wider transition-all cursor-pointer ${
              filter === 'all'
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            All Documents
          </button>
        </div>
      </div>

      {/* Content List */}
      {loading ? (
        <div className="py-24 flex flex-col justify-center items-center gap-3">
          <Loader2 className="animate-spin text-primary" size={32} />
          <p className="text-xs font-mono uppercase tracking-widest text-muted-foreground">Retrieving Documents...</p>
        </div>
      ) : documents.length === 0 ? (
        <div className="border border-dashed border-border rounded-xl p-16 text-center bg-card/30 flex flex-col items-center">
          <div className="w-12 h-12 rounded-lg bg-secondary/80 border border-border flex items-center justify-center text-muted-foreground mb-4">
            <FileCheck size={24} />
          </div>
          <h3 className="font-display font-bold text-base uppercase tracking-tight text-foreground mb-1">
            No Documents Found
          </h3>
          <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider">
            {filter === 'pending' ? 'All submitted compliance documents have been processed.' : 'No uploaded documentation records present.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {documents.map(doc => (
            <DocumentCard 
              key={doc._id} 
              document={doc} 
              onView={() => handleViewDocument(doc)}
              isViewing={viewingId === (doc._id || doc.fileName)}
              onApprove={() => handleApprove(doc._id)}
              onReject={() => setShowRejectionForm(doc._id)}
              isApproving={approvingId === doc._id}
              isRejecting={rejectingId === doc._id}
              showRejectionForm={showRejectionForm === doc._id}
              rejectionReason={rejectionReason}
              setRejectionReason={setRejectionReason}
              onConfirmReject={() => handleReject(doc._id)}
              onCancelReject={() => {
                setShowRejectionForm(null);
                setRejectionReason('');
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
};

/* --- SUB-COMPONENTS --- */

const DocumentCard = ({ 
  document, 
  onView,
  isViewing,
  onApprove, 
  onReject, 
  isApproving, 
  isRejecting,
  showRejectionForm,
  rejectionReason,
  setRejectionReason,
  onConfirmReject,
  onCancelReject
}) => (
  <Card className="p-5 sm:p-6 transition-all duration-200 hover:border-border-strong">
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
      <div className="flex items-start sm:items-center gap-4 flex-1 min-w-0">
        <div className="w-12 h-12 rounded-lg bg-primary/15 border border-primary/30 flex items-center justify-center text-primary flex-shrink-0">
          <FileCheck size={22} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-1.5">
            <h4 className="font-display font-bold text-base sm:text-lg uppercase tracking-tight text-foreground">
              {document.documentType?.replace(/_/g, ' ') || 'Document'}
            </h4>
            <Badge 
              variant={
                document.status === 'approved' ? 'success' :
                document.status === 'rejected' ? 'destructive' :
                'warning'
              }
            >
              {document.status}
            </Badge>
          </div>
          
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono text-muted-foreground">
            <span className="text-foreground font-semibold">{document.userId?.name || 'Unknown User'}</span>
            <span>•</span>
            <span className="truncate">{document.userId?.email || 'No email'}</span>
            <span>•</span>
            <span className="truncate text-muted-foreground">{document.fileName}</span>
            <span>•</span>
            <span>Uploaded: {new Date(document.uploadedAt).toLocaleDateString()}</span>
          </div>
        </div>
      </div>

      {!showRejectionForm ? (
        <div className="flex flex-wrap items-center gap-2.5 flex-shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-border">
          <Button 
            type="button"
            variant="outline"
            size="sm"
            onClick={onView}
            disabled={isViewing}
            className="font-mono text-xs"
          >
            {isViewing ? <Loader2 size={13} className="animate-spin" /> : <Eye size={13} />}
            <span>View File</span>
          </Button>

          {document.status === 'pending' && (
            <>
              <Button 
                type="button"
                variant="primary"
                size="sm"
                onClick={onApprove} 
                disabled={isApproving}
                className="font-mono text-xs bg-success hover:bg-success-hover text-success-foreground"
              >
                {isApproving ? <Loader2 size={13} className="animate-spin" /> : <CheckCircle2 size={13} />}
                <span>Approve</span>
              </Button>
              <Button 
                type="button"
                variant="danger"
                size="sm"
                onClick={onReject}
                className="font-mono text-xs"
              >
                Reject
              </Button>
            </>
          )}
        </div>
      ) : (
        <div className="w-full mt-4 p-4 bg-secondary/40 border border-border rounded-lg space-y-3">
          <label className="block text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground">
            Reason for Rejection
          </label>
          <textarea
            value={rejectionReason}
            onChange={(e) => setRejectionReason(e.target.value)}
            placeholder="Specify reason for document non-compliance..."
            className="w-full bg-secondary/80 border border-border rounded-lg p-3 text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
            rows="2"
          />
          <div className="flex gap-2.5">
            <Button
              type="button"
              variant="danger"
              size="sm"
              onClick={onConfirmReject}
              disabled={isRejecting || !rejectionReason.trim()}
              className="flex-1 font-mono text-xs"
            >
              {isRejecting ? <Loader2 size={13} className="animate-spin" /> : <XCircle size={13} />}
              <span>Confirm Rejection</span>
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={onCancelReject}
              className="font-mono text-xs"
            >
              Cancel
            </Button>
          </div>
        </div>
      )}
    </div>
  </Card>
);

export default AdminApprovals;
