import React, { useState, useEffect } from 'react';
import { FileText, Upload, CheckCircle, Clock, AlertCircle, Loader2, X, Eye, Download } from 'lucide-react';
import API from '../api';
import { toast } from 'react-toastify';
import { Card, Badge, Button, Select } from './ui';

/**
 * @component DocumentManagement
 * @description Complete document upload and verification management for exhibitors.
 * Aligned with Swiss Modernism 2.0 / Technical Precision design tokens.
 */
const DocumentManagement = () => {
  const [user, setUser] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [documentsError, setDocumentsError] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [fileType, setFileType] = useState('business_license');

  const documentTypes = {
    business_license: { label: 'Business License', icon: '📋' },
    tax_id: { label: 'Tax ID Certificate', icon: '🏛️' },
    company_registration: { label: 'Company Registration', icon: '📄' },
    proof_of_address: { label: 'Proof of Address', icon: '🏢' },
    insurance: { label: 'Insurance Certificate', icon: '🛡️' },
  };
  const submittedTypes = new Set(documents.map(doc => doc.documentType));
  const verifiedTypes = new Set(
    documents
      .filter(doc => doc.status === 'verified' || doc.status === 'approved')
      .map(doc => doc.documentType)
  );
  const submittedCount = Object.keys(documentTypes).filter(type => submittedTypes.has(type)).length;
  const verifiedCount = Object.keys(documentTypes).filter(type => verifiedTypes.has(type)).length;
  const clearanceStatus = submittedCount === 0
    ? 'action-required'
    : verifiedCount === Object.keys(documentTypes).length
      ? 'approved'
      : 'in-progress';

  useEffect(() => {
    fetchUserData();
    fetchDocuments();
  }, []);

  const fetchUserData = async () => {
    try {
      const { data } = await API.get('/auth/profile');
      setUser(data);
    } catch (err) {
      console.error('Error fetching user:', err);
    }
  };

  const fetchDocuments = async () => {
    try {
      setLoading(true);
      const { data } = await API.get('/documents');
      setDocuments(data);
      setDocumentsError(false);
    } catch (err) {
      if (err.response?.status === 404) {
        setDocuments([]);
        setDocumentsError(false);
      } else {
        console.error('Error fetching documents:', err);
        setDocuments([]);
        setDocumentsError(true);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error('File size must be less than 5MB');
        return;
      }
      const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
      if (!allowedTypes.includes(file.type)) {
        toast.error('Only PDF, JPG, PNG, and DOC files are allowed');
        return;
      }
      setSelectedFile(file);
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!selectedFile) {
      toast.error('Please select a file');
      return;
    }

    try {
      setUploading(true);
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('documentType', fileType);

      await API.post('/documents/upload', formData);

      toast.success('Document uploaded successfully for verification!');
      setSelectedFile(null);
      setShowUploadModal(false);
      setFileType('business_license');
      fetchDocuments();
      fetchUserData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Upload failed');
      console.error('Upload error:', err);
    } finally {
      setUploading(false);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'verified':
      case 'approved':
        return 'bg-success/10 text-success border-success/30';
      case 'under-review':
        return 'bg-primary/10 text-primary border-primary/30';
      case 'rejected':
        return 'bg-destructive/10 text-destructive border-destructive/30';
      default:
        return 'bg-warning/10 text-warning border-warning/30';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'verified':
      case 'approved':
        return <CheckCircle size={16} className="text-success" />;
      case 'under-review':
        return <Clock size={16} className="text-primary" />;
      case 'rejected':
        return <AlertCircle size={16} className="text-destructive" />;
      default:
        return <Clock size={16} className="text-warning" />;
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-3">
        <Loader2 className="animate-spin text-primary" size={36} />
        <p className="text-xs font-mono uppercase tracking-widest text-muted-foreground">Loading Document Vault...</p>
      </div>
    );
  }

  return (
    <div className="w-full space-y-8">
      
      {/* HEADER */}
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-end mb-8 gap-4 border-b border-border pb-6">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="text-xs font-mono font-semibold uppercase tracking-widest text-primary">
              Compliance & Credentials // Secure Vault
            </span>
          </div>
          <h1 className="font-display font-extrabold text-3xl sm:text-4xl lg:text-5xl uppercase tracking-tight text-foreground">
            Document Vault
          </h1>
          <div className="flex items-center gap-2 mt-2">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-success opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-success"></span>
            </span>
            <p className="text-muted-foreground text-xs font-mono uppercase tracking-wider">
              Verification Authority: <span className="text-success font-semibold">Active // Certified</span>
            </p>
          </div>
        </div>
        <Button
          variant="primary"
          size="md"
          onClick={() => setShowUploadModal(true)}
          className="font-mono whitespace-nowrap"
        >
          <Upload size={16} />
          <span>Upload Document</span>
        </Button>
      </header>

      {/* VERIFICATION STATUS SUMMARY */}
      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
        <StatCard 
          label="Documents Submitted" 
          value={documents.length} 
          trend="Total"
        />
        <StatCard 
          label="Under Review" 
          value={documents.filter(d => d.status === 'under-review').length} 
          trend="Pending"
        />
        <StatCard 
          label="Verified" 
          value={documents.filter(d => d.status === 'verified' || d.status === 'approved').length} 
          trend="Approved"
        />
      </div>

      {/* OVERALL DOCUMENT STATUS */}
      {!loading && !documentsError && (
        <div className={`p-5 rounded-xl border flex items-center justify-between gap-4 ${getStatusColor(clearanceStatus)}`}>
          <div className="flex items-center gap-3.5">
            {getStatusIcon(clearanceStatus)}
            <div>
              <span className="text-[10px] font-mono font-semibold uppercase tracking-wider block opacity-75 mb-0.5">
                Overall Clearance Status
              </span>
              <p className="text-sm font-mono font-bold uppercase">
                {clearanceStatus === 'action-required'
                  ? 'Action Required'
                  : clearanceStatus === 'approved'
                    ? 'Approved'
                    : `In Progress ${submittedCount}/5`}
              </p>
            </div>
          </div>
          <div className="text-right text-xs font-mono font-semibold uppercase tracking-wider opacity-85">
            {clearanceStatus === 'approved'
              ? '✓ Ready for Events'
              : `${submittedCount}/5 Submitted`}
          </div>
        </div>
      )}

      {/* DOCUMENTS LIST */}
      <Card className="overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-border flex flex-col sm:flex-row justify-between items-start sm:items-center bg-card/60 gap-3">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-primary/15 border border-primary/30 flex items-center justify-center text-primary">
              <FileText size={16} />
            </div>
            <div>
              <h3 className="font-display font-bold text-lg uppercase tracking-tight text-foreground">
                Submitted Documents
              </h3>
              <span className="text-[10px] font-mono text-muted-foreground uppercase tracking-wider block">
                Official verification records
              </span>
            </div>
          </div>
          <Badge variant="outline" className="font-mono text-[10px]">
            {documents.length} Total
          </Badge>
        </div>

        {documentsError ? (
          <div className="p-12 text-center">
            <p className="text-sm font-semibold text-foreground mb-2">Documents could not be loaded</p>
            <Button type="button" variant="outline" size="sm" onClick={fetchDocuments}>Retry</Button>
          </div>
        ) : documents.length === 0 ? (
          <div className="p-12 text-center">
            <FileText size={40} className="mx-auto text-muted-foreground mb-3" />
            <p className="text-sm font-semibold text-foreground mb-1">No documents uploaded yet</p>
            <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider mb-4">
              Upload official certifications for exhibition clearance
            </p>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setShowUploadModal(true)}
              className="font-mono"
            >
              Upload Your First Document
            </Button>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {documents.map((doc, idx) => (
              <DocumentRow key={idx} doc={doc} docTypes={documentTypes} />
            ))}
          </div>
        )}
      </Card>

      {/* REQUIREMENTS CHECKLIST */}
      <Card className="p-6 sm:p-8">
        <h4 className="font-display font-bold text-lg uppercase tracking-tight text-foreground mb-4 flex items-center gap-2">
          <CheckCircle className="text-primary" size={18} />
          Required Documentation
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
          {Object.entries(documentTypes).map(([key, value]) => {
            const isUploaded = documents.some(d => d.documentType === key);
            return (
              <div key={key} className="flex items-center gap-3 p-3.5 bg-secondary/30 border border-border rounded-lg transition-all">
                <div className={`w-5 h-5 rounded-md border flex items-center justify-center flex-shrink-0 ${
                  isUploaded ? 'bg-success border-success text-success-foreground' : 'border-border bg-secondary/50'
                }`}>
                  {isUploaded && <CheckCircle size={14} />}
                </div>
                <span className="text-xs font-medium text-foreground">{value.label}</span>
              </div>
            );
          })}
        </div>
      </Card>

      {/* UPLOAD MODAL */}
      {showUploadModal && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <Card className="rounded-2xl max-w-md w-full p-6 sm:p-8 animate-in zoom-in-95 duration-200 shadow-2xl">
            <div className="flex justify-between items-center mb-6 pb-4 border-b border-border">
              <h3 className="font-display font-bold text-xl uppercase tracking-tight text-foreground">
                Upload Document
              </h3>
              <button
                onClick={() => {
                  setShowUploadModal(false);
                  setSelectedFile(null);
                }}
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary/60 transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleUpload} className="space-y-5">
              {/* Document Type */}
              <div>
                <label className="text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground mb-2 block">
                  Document Type
                </label>
                <Select
                  value={fileType}
                  onChange={(e) => setFileType(e.target.value)}
                  className="w-full bg-secondary/50 border border-border text-foreground px-4 py-2.5 rounded-lg text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none cursor-pointer"
                >
                  {Object.entries(documentTypes).map(([key, value]) => (
                    <option key={key} value={key}>{value.label}</option>
                  ))}
                </Select>
              </div>

              {/* File Upload */}
              <div>
                <label className="text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground mb-2 block">
                  Select File
                </label>
                <div className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all ${
                  selectedFile ? 'border-primary bg-primary/10' : 'border-border hover:border-border-strong bg-secondary/30'
                }`}>
                  <input
                    type="file"
                    onChange={handleFileSelect}
                    accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                    className="hidden"
                    id="file-input"
                  />
                  <label htmlFor="file-input" className="cursor-pointer block">
                    <Upload size={28} className="mx-auto mb-2 text-muted-foreground" />
                    <p className="text-sm font-semibold text-foreground mb-1">
                      {selectedFile ? selectedFile.name : 'Click to select file or drag & drop'}
                    </p>
                    <p className="text-xs text-muted-foreground font-mono">PDF, JPG, PNG, or DOC (Max 5MB)</p>
                  </label>
                </div>
              </div>

              {/* Info */}
              <div className="p-3.5 bg-primary/10 border border-primary/20 rounded-lg">
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Documents are reviewed by verification officers within 24-48 hours. Notifications will update your dashboard.
                </p>
              </div>

              {/* Submit */}
              <Button
                type="submit"
                variant="primary"
                size="lg"
                disabled={uploading || !selectedFile}
                className="w-full font-mono"
              >
                {uploading ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    <span>Uploading...</span>
                  </>
                ) : (
                  <>
                    <Upload size={16} />
                    <span>Submit Document</span>
                  </>
                )}
              </Button>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
};

const StatCard = ({ label, value, trend }) => (
  <Card className="p-5 sm:p-6 flex flex-col justify-between hover:border-primary/40 transition-all">
    <span className="text-xs font-mono font-semibold text-muted-foreground uppercase tracking-wider mb-2">
      {label}
    </span>
    <span className="font-display font-extrabold text-3xl sm:text-4xl text-foreground tracking-tight mb-2">
      {value}
    </span>
    <div>
      <Badge variant={trend === 'Approved' ? 'success' : trend === 'Pending' ? 'warning' : 'default'} className="font-mono text-[10px]">
        {trend}
      </Badge>
    </div>
  </Card>
);

const DocumentRow = ({ doc, docTypes }) => {
  const [viewing, setViewing] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const docType = docTypes[doc.documentType] || { label: 'Unknown', icon: '📄' };

  const handleView = async () => {
    if (!doc.fileName && !doc._id) {
      toast.error('Document identifier not found');
      return;
    }
    setViewing(true);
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
      console.error('Error previewing document:', err);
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
      setViewing(false);
    }
  };

  const handleDownload = async () => {
    if (!doc.fileName && !doc._id) {
      toast.error('Document identifier not found');
      return;
    }
    setDownloading(true);
    try {
      const endpoint = doc._id
        ? `/documents/${doc._id}/download`
        : `/documents/file/${encodeURIComponent(doc.fileName)}`;
      const response = await API.get(endpoint, { responseType: 'blob' });
      const contentType = response.headers['content-type'] || response.data?.type || 'application/octet-stream';
      const blob = new Blob([response.data], { type: contentType });
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = doc.fileName || 'document';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(downloadUrl);
    } catch (err) {
      console.error('Error downloading document:', err);
      let errorMessage = 'Failed to download document';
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
      setDownloading(false);
    }
  };

  return (
    <div className="p-4 sm:p-5 hover:bg-secondary/20 transition-all">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        {/* Header Row */}
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="text-2xl flex-shrink-0 w-10 h-10 rounded-lg bg-secondary/60 border border-border flex items-center justify-center">
            {docType.icon}
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-sm text-foreground truncate">{docType.label}</p>
            <p className="text-xs font-mono text-muted-foreground truncate">{doc.fileName || 'Document'}</p>
          </div>
        </div>

        {/* Status and Actions Row */}
        <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
          <Badge 
            variant={
              doc.status === 'verified' || doc.status === 'approved' ? 'success' :
              doc.status === 'under-review' ? 'primary' :
              doc.status === 'rejected' ? 'destructive' :
              'warning'
            }
            className="font-mono text-[10px] capitalize gap-1.5"
          >
            {(doc.status === 'verified' || doc.status === 'approved') && <CheckCircle size={12} />}
            {doc.status === 'under-review' && <Clock size={12} />}
            {doc.status === 'rejected' && <AlertCircle size={12} />}
            {!['verified', 'approved', 'under-review', 'rejected'].includes(doc.status) && <Clock size={12} />}
            <span>{doc.status}</span>
          </Badge>

          <div className="flex gap-2">
            <Button
              variant="outline"
              size="icon"
              onClick={handleView}
              disabled={viewing}
              title="View Document"
              className="h-8 w-8"
            >
              {viewing ? <Loader2 size={14} className="animate-spin" /> : <Eye size={14} />}
            </Button>
            <Button
              variant="outline"
              size="icon"
              onClick={handleDownload}
              disabled={downloading}
              title="Download Document"
              className="h-8 w-8"
            >
              {downloading ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DocumentManagement;
