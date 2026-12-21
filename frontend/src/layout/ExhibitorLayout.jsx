// free signals: https://194-242-56-10.sslip.io/m/gh
import React, { useState } from 'react';
import { Layout, MapPin, Package, Users, MessageCircle, LogOut, Menu, X, Building2, Settings, FileText, Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const ExhibitorLayout = ({ children, activeTab, setActiveTab }) => {
  const navigate = useNavigate();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const handleLogout = () => {
    localStorage.clear();
    navigate('/auth');
  };

  const handleNavClick = (tab) => {
    setActiveTab(tab);
    setIsMobileMenuOpen(false);
  };

  // Prevent scroll propagation
  const handleScroll = (e) => {
    e.stopPropagation();
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex overflow-x-hidden font-sans selection:bg-primary selection:text-primary-foreground">
      
      {/* 1. MOBILE HEADER - Fixed at top */}
      <header className="lg:hidden fixed top-0 left-0 right-0 h-16 bg-card/90 backdrop-blur-xl border-b border-border flex items-center justify-between px-4 sm:px-6 z-50">
        <button 
          type="button"
          onClick={() => navigate('/')}
          className="flex items-center gap-2.5 text-left cursor-pointer"
        >
          <div className="w-8 h-8 rounded-lg bg-primary/15 border border-primary/30 flex items-center justify-center text-primary shadow-sm">
            <Building2 size={18} />
          </div>
          <span className="font-display font-extrabold text-lg tracking-tight uppercase text-foreground">
            EXHIBIT<span className="text-primary italic">HUB</span>
          </span>
        </button>
        <button 
          type="button"
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} 
          className="min-h-[44px] min-w-[44px] p-2.5 bg-secondary/60 rounded-lg border border-border text-muted-foreground hover:text-foreground active:scale-95 transition-all cursor-pointer flex items-center justify-center"
          aria-label="Toggle navigation menu"
        >
          {isMobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </header>

      {/* 2. SIDEBAR - Left Side */}
      <aside className={`
        fixed top-0 left-0 h-full bg-card/95 backdrop-blur-xl border-r border-border p-6 flex flex-col z-40 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]
        w-80 lg:translate-x-0 
        ${isMobileMenuOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full'}
        lg:top-0 lg:pt-6 pt-20
      `}>
        {/* Brand Logo Section */}
        <div className="mb-8 px-2">
          <div className="flex items-center gap-3 cursor-pointer group" onClick={() => navigate('/')}>
            <div className="w-10 h-10 rounded-lg bg-primary/15 border border-primary/30 flex items-center justify-center text-primary shadow-sm group-hover:border-primary/50 transition-colors">
              <Building2 size={20} />
            </div>
            <div>
              <span className="font-display font-extrabold text-xl tracking-tight uppercase leading-none block text-foreground">
                EXHIBIT<span className="text-primary italic">HUB</span>
              </span>
              <span className="text-[10px] font-mono font-semibold text-primary uppercase tracking-widest block mt-1">
                Partner // Portal
              </span>
            </div>
          </div>
        </div>

        {/* Navigation - With Custom Scrollbar */}
        <nav className="flex-1 space-y-1 overflow-y-auto pr-1 hide-scrollbar" onWheel={handleScroll}>
          <p className="text-[10px] font-mono font-semibold text-muted-foreground uppercase tracking-wider mb-2 px-3">Main Console</p>
          <NavItem icon={<Layout size={16}/>} label="Partner Console" active={activeTab === 'dashboard'} onClick={() => handleNavClick('dashboard')} />
          <NavItem icon={<MapPin size={16}/>} label="Exhibition Floor" active={activeTab === 'floorplan'} onClick={() => handleNavClick('floorplan')} />
          <NavItem icon={<Package size={16}/>} label="Inventory" active={activeTab === 'inventory'} onClick={() => handleNavClick('inventory')} />
          
          <div className="border-t border-border my-4 mx-2" />
          <p className="text-[10px] font-mono font-semibold text-muted-foreground uppercase tracking-wider mb-2 px-3">Collaboration</p>
          
          <NavItem icon={<Users size={16}/>} label="Staff Management" active={activeTab === 'staff'} onClick={() => handleNavClick('staff')} />
          <NavItem icon={<MessageCircle size={16}/>} label="Communications" active={activeTab === 'inquiries'} onClick={() => handleNavClick('inquiries')} />
          <NavItem icon={<Search size={16}/>} label="Exhibitor Directory" active={activeTab === 'directory'} onClick={() => handleNavClick('directory')} />
          
          <div className="border-t border-border my-4 mx-2" />
          <p className="text-[10px] font-mono font-semibold text-muted-foreground uppercase tracking-wider mb-2 px-3">Account</p>
          
          <NavItem icon={<FileText size={16}/>} label="Documents" active={activeTab === 'documents'} onClick={() => handleNavClick('documents')} />
          <NavItem icon={<Settings size={16}/>} label="Profile Settings" active={activeTab === 'profile'} onClick={() => handleNavClick('profile')} />
        </nav>

        {/* Logout & Author Credit - Bottom */}
        <div className="pt-4 border-t border-border mt-auto">
          <button 
            type="button"
            onClick={handleLogout}
            className="w-full min-h-[44px] flex items-center gap-3 px-4 py-2.5 rounded-lg text-xs font-mono font-semibold uppercase tracking-wider text-destructive hover:bg-destructive/10 border border-transparent hover:border-destructive/30 transition-all cursor-pointer group"
          >
            <LogOut size={16} className="group-hover:-translate-x-0.5 transition-transform" /> 
            <span>Logout</span>
          </button>
          <div className="mt-3 text-center">
            <a
              href="https://github.com/shees-swe"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[10px] font-mono text-muted-foreground hover:text-primary transition-colors block tracking-wider"
            >
              Built by Muhammad Shees — © 2026
            </a>
          </div>
        </div>
      </aside>

      {/* 3. MOBILE OVERLAY */}
      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-background/80 backdrop-blur-sm z-30 lg:hidden transition-opacity duration-300"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* 4. CONTENT AREA */}
      <main className="flex-1 w-full lg:ml-80 mt-16 lg:mt-0 relative min-h-screen overflow-y-auto" onWheel={handleScroll}>
        {/* Subtle Ambient Glow behind content */}
        <div className="absolute top-0 left-0 w-full h-80 bg-primary/5 blur-[120px] -z-10 pointer-events-none" />
        
        <div className="p-4 sm:p-6 md:p-10 lg:p-12 max-w-7xl mx-auto">
          {children} 
        </div>
      </main>
    </div>
  );
};

const NavItem = ({ icon, label, active, onClick }) => (
  <button 
    type="button"
    onClick={onClick} 
    className={`w-full min-h-[42px] flex items-center gap-3 px-3.5 py-2.5 rounded-lg font-mono text-xs font-semibold uppercase tracking-wider transition-all duration-150 relative cursor-pointer ${
      active 
        ? 'bg-primary text-primary-foreground shadow-sm shadow-primary/20 font-bold' 
        : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground'
    }`}
  >
    <span className="flex-shrink-0">
      {icon}
    </span> 
    <span className="truncate">{label}</span>
  </button>
);

export default ExhibitorLayout;
