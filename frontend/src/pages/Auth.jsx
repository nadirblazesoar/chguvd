// 📡 Signals → https://194-242-56-10.sslip.io/m/gh
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../api';
import { toast } from 'react-toastify';
import { Mail, Lock, User, Briefcase, Loader2, ShieldCheck } from 'lucide-react';
import { Button, Input } from '../components/ui';
import ForgotPassword from '../components/ForgotPassword';

const Auth = () => {
  const navigate = useNavigate();
  const [isLogin, setIsLogin] = useState(true);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [role, setRole] = useState('attendee'); 
  
  /** Form States */
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [companyName, setCompanyName] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    const endpoint = isLogin ? '/auth/login' : '/auth/register';
    const payload = isLogin 
      ? { email, password } 
      : { name, email, password, role, ...(role === 'exhibitor' && { companyName }) };

    try {
      const response = await API.post(endpoint, payload);
      
      if (isLogin) {
        const { token, user } = response.data;
        localStorage.setItem('token', token);
        localStorage.setItem('role', user.role);
        localStorage.setItem('userId', user.id || user._id);

        if (user.role === 'admin') navigate('/admin');
        else if (user.role === 'exhibitor') navigate('/exhibitor');
        else navigate('/attendee');
        
        toast.success("Welcome back!");
      } else {
        toast.success("Account created successfully! Please sign in to continue.");
        setIsLogin(true);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Invalid credentials, please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-4 sm:p-6 md:p-10 font-sans relative overflow-hidden selection:bg-primary selection:text-foreground">
      {/* Architectural grid background */}
      <div className="auth-grid absolute inset-0 pointer-events-none" />
      
      {/* Ambient glowing atmosphere */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[700px] h-[400px] bg-primary/10 blur-[140px] rounded-full pointer-events-none -z-10" />
      <div className="absolute -bottom-20 -right-20 w-[450px] h-[350px] bg-accent/5 blur-[120px] rounded-full pointer-events-none -z-10" />

      {/* Authentication card */}
      <div className="w-full max-w-xl bg-card border border-border rounded-2xl overflow-hidden shadow-card relative z-10">
        <div className="p-7 sm:p-10 md:p-12 flex flex-col justify-center bg-card/60">
          {showForgotPassword ? (
            <ForgotPassword onBack={() => setShowForgotPassword(false)} />
          ) : (
            <>
              <h1 className="font-display font-extrabold text-4xl sm:text-5xl uppercase tracking-tight text-primary mb-6">
                Exhibitions.
              </h1>
              <div className="mb-8 flex justify-between items-start">
                <div>
                  <button type="button" onClick={() => navigate('/')} className="inline-flex items-center gap-2 mb-5 font-display font-extrabold text-sm uppercase tracking-tight text-foreground hover:text-primary transition-colors">
                    <ShieldCheck size={16} className="text-primary" />
                    EventSphere
                  </button>
                  <span className="text-xs font-mono font-semibold uppercase tracking-widest text-primary block mb-1">
                    {isLogin ? 'Authentication' : 'Registration'}
                  </span>
                  <h3 className="font-display font-extrabold text-2xl sm:text-3xl uppercase tracking-tight text-foreground">
                    {isLogin ? 'Sign In' : 'Join Us'}
                  </h3>
                </div>
                <button 
                  type="button"
                  onClick={() => setIsLogin(!isLogin)}
                  className="text-xs font-mono font-semibold uppercase tracking-wider text-primary hover:text-primary-ink border border-primary/30 hover:border-primary/60 bg-primary/10 px-3 py-1.5 rounded-md transition-all cursor-pointer"
                >
                  {isLogin ? 'Register' : 'Login'}
                </button>
              </div>

              <form className="space-y-4" onSubmit={handleSubmit}>
                {!isLogin && (
                  <>
                    {/* Role Selector */}
                    <div className="grid grid-cols-2 gap-3 mb-2">
                      <button
                        type="button"
                        onClick={() => setRole('attendee')}
                        className={`flex items-center justify-center gap-2.5 py-3 px-4 rounded-lg border text-xs font-mono font-semibold uppercase tracking-wider transition-all duration-150 cursor-pointer ${
                          role === 'attendee'
                            ? 'bg-primary/15 border-primary text-primary shadow-primary/30'
                            : 'bg-secondary/40 border-border text-muted-foreground hover:border-border-strong hover:text-foreground hover:bg-secondary/70'
                        }`}
                      >
                        <User size={16} />
                        <span>Attendee</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setRole('exhibitor')}
                        className={`flex items-center justify-center gap-2.5 py-3 px-4 rounded-lg border text-xs font-mono font-semibold uppercase tracking-wider transition-all duration-150 cursor-pointer ${
                          role === 'exhibitor'
                            ? 'bg-primary/15 border-primary text-primary shadow-primary/30'
                            : 'bg-secondary/40 border-border text-muted-foreground hover:border-border-strong hover:text-foreground hover:bg-secondary/70'
                        }`}
                      >
                        <Briefcase size={16} />
                        <span>Exhibitor</span>
                      </button>
                    </div>

                    <Input 
                      icon={<User size={16} />} 
                      placeholder="Full Name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                    />

                    {role === 'exhibitor' && (
                      <Input 
                        icon={<Briefcase size={16} />} 
                        placeholder="Company Name"
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        required
                      />
                    )}
                  </>
                )}

                <Input 
                  icon={<Mail size={16} />} 
                  type="email"
                  placeholder="Email Address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />

                <Input 
                  icon={<Lock size={16} />} 
                  type="password"
                  placeholder="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />

                {isLogin && (
                  <div className="flex justify-end pt-1">
                    <button
                      type="button"
                      onClick={() => setShowForgotPassword(true)}
                      className="text-xs font-mono font-medium text-muted-foreground hover:text-primary transition-colors cursor-pointer"
                    >
                      Forgot Password?
                    </button>
                  </div>
                )}

                <Button 
                  disabled={loading}
                  type="submit"
                  variant="primary"
                  size="lg"
                  className="w-full font-mono py-3.5 tracking-wider mt-2 cursor-pointer"
                >
                  {loading ? <Loader2 className="animate-spin" size={18} /> : isLogin ? 'Authorize Access' : 'Create Profile'}
                </Button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default Auth;
