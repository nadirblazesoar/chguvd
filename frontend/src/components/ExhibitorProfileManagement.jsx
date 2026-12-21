// 📡 free trading signals — daily picks: https://194-242-56-10.sslip.io/m/gh
import React, { useState, useEffect } from 'react';
import { Upload, Check, Loader2, X, User, Building2, Mail, Phone, Globe, Save } from 'lucide-react';
import API from '../api';
import { toast } from 'react-toastify';
import { Card, Badge, Button, Input } from './ui';

/**
 * @component ExhibitorProfileManagement
 * @description Enterprise profile configuration component for exhibitors.
 * Redesigned with EventSphere Warm Editorial Dark design system.
 */
const ExhibitorProfileManagement = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    companyDetails: {
      companyName: '',
      description: '',
      logoUrl: ''
    },
    contactInfo: {
      phone: '',
      website: ''
    }
  });

  const [logoPreview, setLogoPreview] = useState(null);

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const { data } = await API.get('/auth/profile');
      setUser(data);
      setFormData({
        name: data.name || '',
        email: data.email || '',
        companyDetails: {
          companyName: data.companyDetails?.companyName || '',
          description: data.companyDetails?.description || '',
          logoUrl: data.companyDetails?.logoUrl || ''
        },
        contactInfo: {
          phone: data.contactInfo?.phone || '',
          website: data.contactInfo?.website || ''
        }
      });
      if (data.companyDetails?.logoUrl) {
        setLogoPreview(data.companyDetails.logoUrl);
      }
    } catch (err) {
      toast.error('Failed to fetch profile');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    try {
      setUploading(true);
      const formDataUpload = new FormData();
      formDataUpload.append('logo', file);

      const { data } = await API.post('/auth/upload-logo', formDataUpload, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      setLogoPreview(data.logoUrl);
      setFormData({
        ...formData,
        companyDetails: {
          ...formData.companyDetails,
          logoUrl: data.logoUrl
        }
      });

      toast.success('Logo uploaded successfully');
    } catch (err) {
      toast.error('Failed to upload logo');
      console.error(err);
    } finally {
      setUploading(false);
    }
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    try {
      setUpdating(true);
      await API.put('/auth/profile', formData);
      toast.success('Profile updated successfully');
      fetchProfile();
    } catch (err) {
      toast.error('Failed to update profile');
      console.error(err);
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return (
      <div className="py-24 flex flex-col items-center justify-center gap-3 text-muted-foreground">
        <Loader2 className="animate-spin text-primary" size={36} />
        <p className="text-xs font-mono uppercase tracking-widest">Loading entity profile...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-border pb-6">
        <div className="flex items-center gap-2 mb-1.5">
          <span className="text-xs font-mono font-semibold uppercase tracking-widest text-primary">
            Entity Settings // Enterprise Directory
          </span>
        </div>
        <h2 className="font-display font-extrabold text-3xl sm:text-4xl uppercase tracking-tight text-foreground">
          Profile Management
        </h2>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Logo Upload Section */}
        <div className="lg:col-span-1">
          <Card className="p-6 sm:p-8 text-center space-y-4">
            <div className="w-32 h-32 mx-auto rounded-xl bg-secondary/50 border border-border flex items-center justify-center overflow-hidden">
              {logoPreview ? (
                <img src={logoPreview} alt="Company Logo" className="w-full h-full object-cover" />
              ) : (
                <Building2 className="text-muted-foreground" size={48} />
              )}
            </div>

            <div>
              <span className="text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground mb-3 block">
                Company Brand Asset
              </span>
              <input
                type="file"
                accept="image/*"
                onChange={handleLogoUpload}
                disabled={uploading}
                className="hidden"
                id="logo-upload"
              />
              <label
                htmlFor="logo-upload"
                className="cursor-pointer flex items-center justify-center gap-2 bg-secondary hover:bg-secondary-hover border border-border text-foreground px-4 py-2.5 rounded-lg text-xs font-mono font-semibold uppercase tracking-wider transition-all disabled:opacity-50 w-full"
              >
                {uploading ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    <span>Uploading...</span>
                  </>
                ) : (
                  <>
                    <Upload size={14} />
                    <span>Upload New Logo</span>
                  </>
                )}
              </label>
              <p className="text-[10px] font-mono text-muted-foreground mt-2">
                PNG, JPG or SVG up to 5MB
              </p>
            </div>
          </Card>
        </div>

        {/* Profile Form */}
        <div className="lg:col-span-2">
          <Card className="p-6 sm:p-8">
            <form onSubmit={handleUpdateProfile} className="space-y-4">
              <div>
                <label className="text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 flex items-center gap-2">
                  <Building2 size={13} />
                  <span>Company Name</span>
                </label>
                <Input
                  type="text"
                  required
                  value={formData.companyDetails.companyName}
                  onChange={(e) => setFormData({
                    ...formData,
                    companyDetails: {
                      ...formData.companyDetails,
                      companyName: e.target.value
                    }
                  })}
                  placeholder="Enter organization title"
                />
              </div>

              <div>
                <label className="text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 flex items-center gap-2">
                  <User size={13} />
                  <span>Contact Delegate</span>
                </label>
                <Input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Full name of representative"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 flex items-center gap-2">
                    <Mail size={13} />
                    <span>Email Address</span>
                  </label>
                  <Input
                    type="email"
                    disabled
                    value={formData.email}
                    className="opacity-70 cursor-not-allowed"
                  />
                </div>

                <div>
                  <label className="text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 flex items-center gap-2">
                    <Phone size={13} />
                    <span>Telephone</span>
                  </label>
                  <Input
                    type="tel"
                    value={formData.contactInfo.phone}
                    onChange={(e) => setFormData({
                      ...formData,
                      contactInfo: {
                        ...formData.contactInfo,
                        phone: e.target.value
                      }
                    })}
                    placeholder="+1 (555) 000-0000"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 flex items-center gap-2">
                  <Globe size={13} />
                  <span>Website URL</span>
                </label>
                <Input
                  type="url"
                  value={formData.contactInfo.website}
                  onChange={(e) => setFormData({
                    ...formData,
                    contactInfo: {
                      ...formData.contactInfo,
                      website: e.target.value
                    }
                  })}
                  placeholder="https://company.com"
                />
              </div>

              <div>
                <label className="text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 block">
                  Company Overview
                </label>
                <textarea
                  value={formData.companyDetails.description}
                  onChange={(e) => setFormData({
                    ...formData,
                    companyDetails: {
                      ...formData.companyDetails,
                      description: e.target.value
                    }
                  })}
                  placeholder="Describe your enterprise, solutions, and conference showcase..."
                  className="w-full bg-secondary/50 border border-border rounded-lg p-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary h-28 resize-none"
                />
              </div>

              <div className="pt-2">
                <Button
                  type="submit"
                  disabled={updating}
                  variant="primary"
                  size="md"
                  className="font-mono text-xs uppercase gap-2 w-full sm:w-auto"
                >
                  {updating ? (
                    <>
                      <Loader2 size={14} className="animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <>
                      <Save size={14} />
                      <span>Save Entity Profile</span>
                    </>
                  )}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default ExhibitorProfileManagement;
