import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Lock, Loader2, CheckCircle2, AlertCircle, Eye, EyeOff } from 'lucide-react';
import API from '../api';
import { toast } from 'react-toastify';
import { Card, Button, Input } from '../components/ui';

const ResetPassword = () => {
  const { token } = useParams();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Validate token on mount
  useEffect(() => {
    if (!token) {
      setError('Invalid reset link. Please request a new password reset.');
    }
  }, [token]);

  const validatePassword = (pwd) => {
    if (pwd.length < 6) return 'Password must be at least 6 characters';
    if (!/[A-Z]/.test(pwd)) return 'Password must contain an uppercase letter';
    if (!/[0-9]/.test(pwd)) return 'Password must contain a number';
    return null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validation
    if (!password || !confirmPassword) {
      setError('Both fields are required');
      return;
    }

    const passwordError = validatePassword(password);
    if (passwordError) {
      setError(passwordError);
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await API.put(`/auth/resetpassword/${token}`, { 
        password 
      });

      if (response.data.success) {
        setSuccess(true);
        toast.success('Password reset successful!');
        setTimeout(() => {
          navigate('/auth');
        }, 3000);
      }
    } catch (err) {
      const errorMsg = err.response?.data?.message || 'Failed to reset password';
      setError(errorMsg);
      toast.error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-4">
        <Card className="w-full max-w-md p-8 md:p-10 text-center shadow-2xl animate-in zoom-in-95 duration-200">
          <div className="mb-6">
            <div className="w-16 h-16 mx-auto bg-success/15 border border-success/30 rounded-2xl flex items-center justify-center">
              <CheckCircle2 className="text-success" size={36} />
            </div>
          </div>

          <span className="text-xs font-mono font-semibold uppercase tracking-widest text-primary block mb-1">
            Authentication Updated
          </span>
          <h2 className="font-display font-extrabold text-2xl uppercase tracking-tight text-foreground mb-3">
            Password Reset Complete
          </h2>
          
          <p className="text-muted-foreground text-sm leading-relaxed mb-6">
            Your credentials have been securely updated. You will be redirected to the login portal momentarily.
          </p>

          <Button
            onClick={() => navigate('/auth')}
            variant="primary"
            className="w-full font-mono uppercase text-xs"
          >
            Go to Login
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-4 md:p-10 font-sans relative overflow-hidden">
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/5 blur-[120px] rounded-full pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-primary/5 blur-[120px] rounded-full pointer-events-none" />

      <Card className="w-full max-w-md p-8 md:p-10 shadow-2xl relative z-10">
        <div className="mb-8">
          <span className="text-xs font-mono font-semibold uppercase tracking-widest text-primary block mb-1.5">
            Security Clearance // Recovery
          </span>
          <h2 className="font-display font-extrabold text-2xl sm:text-3xl uppercase tracking-tight text-foreground">
            Create New Password
          </h2>
          <p className="text-muted-foreground text-xs mt-1">
            Establish new verified authentication credentials
          </p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-destructive/10 border border-destructive/30 rounded-lg flex items-start gap-3">
            <AlertCircle className="text-destructive flex-shrink-0 mt-0.5" size={18} />
            <p className="text-destructive text-xs font-mono">{error}</p>
          </div>
        )}

        <form className="space-y-5" onSubmit={handleSubmit}>
          {/* Password Input */}
          <div className="space-y-1.5">
            <label className="text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground block">
              New Password
            </label>
            <div className="relative">
              <Input
                type={showPassword ? 'text' : 'password'}
                placeholder="Enter new password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError(null);
                }}
                className="pr-10"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {/* Confirm Password Input */}
          <div className="space-y-1.5">
            <label className="text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground block">
              Confirm Password
            </label>
            <div className="relative">
              <Input
                type={showConfirmPassword ? 'text' : 'password'}
                placeholder="Re-enter new password"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  setError(null);
                }}
                className="pr-10"
                required
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              >
                {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {/* Password Requirements */}
          <div className="bg-secondary/40 border border-border rounded-lg p-4">
            <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-muted-foreground block mb-2">
              Complexity Checklist:
            </span>
            <ul className="space-y-1.5 text-xs font-mono">
              <li className={`flex items-center gap-2 ${password.length >= 6 ? 'text-success font-semibold' : 'text-muted-foreground'}`}>
                <span>{password.length >= 6 ? '✓' : '○'}</span>
                <span>Minimum 6 characters</span>
              </li>
              <li className={`flex items-center gap-2 ${/[A-Z]/.test(password) ? 'text-success font-semibold' : 'text-muted-foreground'}`}>
                <span>{/[A-Z]/.test(password) ? '✓' : '○'}</span>
                <span>One uppercase letter (A-Z)</span>
              </li>
              <li className={`flex items-center gap-2 ${/[0-9]/.test(password) ? 'text-success font-semibold' : 'text-muted-foreground'}`}>
                <span>{/[0-9]/.test(password) ? '✓' : '○'}</span>
                <span>One numeric character (0-9)</span>
              </li>
            </ul>
          </div>

          <Button
            disabled={loading}
            type="submit"
            variant="primary"
            size="lg"
            className="w-full font-mono uppercase text-xs"
          >
            {loading ? (
              <>
                <Loader2 className="animate-spin" size={16} />
                <span>Updating Credentials...</span>
              </>
            ) : (
              'Reset Password'
            )}
          </Button>

          <div className="text-center pt-2">
            <button
              type="button"
              onClick={() => navigate('/auth')}
              className="text-muted-foreground hover:text-primary text-xs font-mono font-semibold uppercase tracking-wider transition-colors cursor-pointer"
            >
              ← Back to Login
            </button>
          </div>
        </form>
      </Card>
    </div>
  );
};

export default ResetPassword;
