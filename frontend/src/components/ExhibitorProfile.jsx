import React, { useState, useEffect } from 'react';
import API from '../api';
import { Building2, Save, Globe, Loader2, Image as ImageIcon, Info, Upload } from 'lucide-react';
import { toast } from 'react-toastify';
import { Card, Button, Input } from './ui';
import { API_BASE_URL } from '../config/api';

const ExhibitorProfile = () => {
  const [profile, setProfile] = useState({
    companyName: '',
    companyDescription: '',
    logoUrl: '',
    website: ''
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);

  // Fetch profile on component mount
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await API.get('/auth/profile');
        if (res.data) {
          setProfile({
            companyName: res.data.companyDetails?.companyName || '',
            companyDescription: res.data.companyDetails?.description || '',
            logoUrl: res.data.companyDetails?.logoUrl || '',
            website: res.data.companyDetails?.website || ''
          });
        }
      } catch (err) {
        console.error("Error fetching profile", err);
        toast.error("Failed to load profile");
      } finally {
        setIsLoading(false);
      }
    };
    fetchProfile();
  }, []);

  const handleLogoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error('Logo size must be less than 5MB');
      return;
    }

    const formData = new FormData();
    formData.append('logo', file);

    setIsUploadingLogo(true);
    try {
      const res = await API.post('/auth/upload-logo', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setProfile(prev => ({
        ...prev,
        logoUrl: res.data.logoUrl
      }));
      toast.success('Logo uploaded successfully!');
    } catch (err) {
      console.error('Upload error:', err);
      toast.error('Failed to upload logo');
    } finally {
      setIsUploadingLogo(false);
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await API.put('/auth/profile', {
        companyName: profile.companyName,
        description: profile.companyDescription,
        website: profile.website
      });
      toast.success("Company profile updated successfully!");
    } catch (err) {
      console.error('Update error:', err);
      toast.error(err.response?.data?.message || "Update failed!");
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) return (
    <div className="flex flex-col items-center justify-center min-h-[400px] gap-3">
      <Loader2 className="animate-spin text-primary" size={36} />
      <p className="text-xs font-mono uppercase tracking-widest text-muted-foreground">Loading Profile...</p>
    </div>
  );

  return (
    <div className="w-full space-y-8">
      <Card className="p-6 sm:p-10 relative overflow-hidden">
        <header className="mb-8 border-b border-border pb-6">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-xs font-mono font-semibold uppercase tracking-widest text-primary">
              Brand Architecture // Entity Directory
            </span>
          </div>
          <h2 className="font-display font-extrabold text-2xl sm:text-3xl uppercase tracking-tight text-foreground flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-primary/15 border border-primary/30 flex items-center justify-center text-primary">
              <Building2 size={20} /> 
            </div>
            Company Profile
          </h2>
          <p className="text-muted-foreground text-xs font-mono uppercase tracking-wider mt-2">
            Manage enterprise identity, assets, and directory presence
          </p>
        </header>

        <form onSubmit={handleUpdate} className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* LEFT: LOGO PREVIEW & UPLOAD */}
          <div className="lg:col-span-1 space-y-4">
            {/* Logo Preview */}
            <div className="aspect-square bg-secondary/30 border-2 border-dashed border-border rounded-xl flex flex-col items-center justify-center overflow-hidden relative group hover:border-primary/50 transition-all">
              {profile.logoUrl ? (
                <>
                  <img 
                    src={profile.logoUrl.startsWith('http') ? profile.logoUrl : `${API_BASE_URL.replace(/\/api\/?$/, '')}${profile.logoUrl}`}
                    alt="Logo Preview" 
                    className="w-full h-full object-contain p-6 transition-transform group-hover:scale-105"
                    onError={(e) => {
                      e.target.src = 'https://via.placeholder.com/150?text=Invalid+Logo';
                    }}
                  />
                  <div className="absolute inset-0 bg-background/60 transition-all flex items-center justify-center opacity-0 group-hover:opacity-100">
                    <Upload className="text-foreground" size={28} />
                  </div>
                </>
              ) : (
                <div className="text-center p-6">
                  <ImageIcon className="mx-auto text-muted-foreground mb-2" size={36} />
                  <p className="text-xs font-mono font-semibold text-muted-foreground uppercase tracking-wider">
                    Logo Preview
                  </p>
                </div>
              )}
              <input 
                type="file" 
                accept="image/*" 
                onChange={handleLogoUpload}
                disabled={isUploadingLogo}
                className="absolute inset-0 opacity-0 cursor-pointer disabled:cursor-not-allowed"
                aria-label="Upload company logo"
              />
            </div>

            {/* Upload Button */}
            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={() => document.querySelector('input[type="file"]').click()}
              disabled={isUploadingLogo}
              className="w-full font-mono"
            >
              {isUploadingLogo ? (
                <>
                  <Loader2 className="animate-spin" size={16} />
                  <span>Uploading...</span>
                </>
              ) : (
                <>
                  <Upload size={16} />
                  <span>Upload Logo</span>
                </>
              )}
            </Button>

            <div className="p-3.5 bg-primary/10 border border-primary/20 rounded-lg">
              <p className="text-xs text-muted-foreground leading-relaxed flex items-start gap-2">
                <Info size={14} className="shrink-0 mt-0.5 text-primary" />
                <span>Your badge logo is displayed on the spatial floor plan and public directory.</span>
              </p>
            </div>
          </div>

          {/* RIGHT: FORM INPUTS */}
          <div className="lg:col-span-2 space-y-5">
            {/* Company Name */}
            <div>
              <label className="text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 flex items-center gap-2">
                <Building2 size={13} />
                <span>Company Name</span>
              </label>
              <Input 
                type="text"
                value={profile.companyName}
                placeholder="Your Company Name"
                onChange={(e) => setProfile({...profile, companyName: e.target.value})}
                required
              />
            </div>

            {/* Website */}
            <div>
              <label className="text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 flex items-center gap-2">
                <Globe size={13} />
                <span>Company Website</span>
              </label>
              <Input 
                type="url"
                value={profile.website}
                placeholder="https://www.yourcompany.com"
                onChange={(e) => setProfile({...profile, website: e.target.value})}
              />
            </div>

            {/* Company Description */}
            <div className="space-y-1.5">
              <label className="text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground block">
                Company Description
              </label>
              <textarea 
                className="w-full bg-secondary/50 border border-border rounded-lg p-4 h-36 focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all text-sm leading-relaxed text-foreground placeholder:text-muted-foreground resize-none"
                placeholder="Brief summary of your products, engineering specialties, and exhibit focus..."
                value={profile.companyDescription}
                onChange={(e) => setProfile({...profile, companyDescription: e.target.value})}
                required
                maxLength={500}
              />
              <p className="text-xs font-mono text-muted-foreground">
                Character count: {profile.companyDescription.length} / 500
              </p>
            </div>

            {/* Update Button */}
            <Button 
              type="submit"
              variant="primary"
              size="lg"
              disabled={isSaving}
              className="w-full font-mono mt-2"
            >
              {isSaving ? (
                <>
                  <Loader2 className="animate-spin" size={18} />
                  <span>Saving Changes...</span>
                </>
              ) : (
                <>
                  <Save size={18} />
                  <span>Save Profile Changes</span>
                </>
              )}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
};

export default ExhibitorProfile;
