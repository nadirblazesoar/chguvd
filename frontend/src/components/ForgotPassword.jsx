import React, { useState } from 'react';
import { Mail, Loader2, ArrowLeft, CheckCircle2 } from 'lucide-react';
import API from '../api';
import { toast } from 'react-toastify';
import { Button, Input } from './ui';

const ForgotPassword = ({ onBack }) => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!email.trim()) {
      toast.error('Please enter your email address');
      return;
    }

    setLoading(true);
    try {
      const response = await API.post('/auth/forgotpassword', { email });
      
      if (response.data.success) {
        setSubmitted(true);
        toast.success('Check your email for password reset instructions');
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to send reset email');
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center">
        <div className="mb-6">
          <div className="w-14 h-14 mx-auto bg-success/15 border border-success/30 rounded-xl flex items-center justify-center">
            <CheckCircle2 className="text-success" size={28} />
          </div>
        </div>
        
        <span className="text-xs font-mono font-semibold uppercase tracking-widest text-primary block mb-1">
          Transmission Sent
        </span>
        <h3 className="font-display font-extrabold text-2xl uppercase tracking-tight text-foreground mb-3">
          Check Your Email
        </h3>
        
        <p className="text-muted-foreground text-sm mb-6 max-w-sm leading-relaxed">
          We've sent a password reset link to <span className="text-foreground font-semibold font-mono">{email}</span>. 
          The link will expire in 10 minutes.
        </p>

        <p className="text-xs text-muted-foreground mb-8">
          Didn't receive the email? Check your spam folder or try again.
        </p>

        <Button
          type="button"
          variant="secondary"
          size="md"
          onClick={() => {
            setSubmitted(false);
            setEmail('');
          }}
          className="w-full font-mono mb-3"
        >
          Try Another Email
        </Button>

        <Button
          type="button"
          variant="outline"
          size="md"
          onClick={onBack}
          className="w-full font-mono flex items-center justify-center gap-2"
        >
          <ArrowLeft size={16} />
          Back to Login
        </Button>
      </div>
    );
  }

  return (
    <div className="w-full">
      <div className="mb-8 flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="p-2 rounded-lg bg-secondary/50 border border-border text-muted-foreground hover:text-foreground hover:border-border-strong transition-colors cursor-pointer"
          aria-label="Back to login"
        >
          <ArrowLeft size={16} />
        </button>
        <div>
          <span className="text-xs font-mono font-semibold uppercase tracking-widest text-primary block mb-1">
            Account Recovery
          </span>
          <h3 className="font-display font-extrabold text-2xl uppercase tracking-tight text-foreground">
            Reset Password
          </h3>
        </div>
      </div>

      <form className="space-y-4" onSubmit={handleSubmit}>
        <Input
          icon={<Mail size={16} />}
          type="email"
          placeholder="Email Address"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <p className="text-xs text-muted-foreground leading-relaxed">
          We'll send you an email with instructions to reset your password. The link will be valid for 10 minutes.
        </p>

        <Button
          disabled={loading}
          type="submit"
          variant="primary"
          size="lg"
          className="w-full font-mono py-3.5 tracking-wider mt-2"
        >
          {loading ? (
            <Loader2 className="animate-spin" size={18} />
          ) : (
            'Send Reset Link'
          )}
        </Button>
      </form>
    </div>
  );
};

export default ForgotPassword;
