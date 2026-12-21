// 📡 Signals → https://194-242-56-10.sslip.io/m/gh
import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLenis } from 'lenis/react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import {
  ArrowDown, ArrowRight, ArrowUpRight, Building2, Calendar, ChevronRight,
  Globe, MapPin, Plus, Search, Trash2, X, Zap, Edit2
} from 'lucide-react';
import { toast } from 'react-toastify';
import { Button, Input, Badge } from '../components/ui';
import { API_BASE_URL } from '../config/api';
import './Landing.css';

const EMPTY_FORM = { title: '', description: '', location: '', date: '', category: 'Tech' };
const SphereField = lazy(() => import('../components/SphereField'));

const formatStat = (value) => {
  if (value === null || value === undefined || value === '') return '—';
  const numericValue = Number(value);
  return Number.isFinite(numericValue) ? numericValue.toLocaleString() : String(value);
};

const Landing = () => {
  const navigate = useNavigate();
  const lenis = useLenis();
  const control = useRef({ progress: 0, started: false });
  const splashReleased = useRef(false);
  const [expos, setExpos] = useState([]);
  const [stats, setStats] = useState({ totalExpos: null, totalBooths: null, industryPartners: null });
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [user, setUser] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [backgroundStage, setBackgroundStage] = useState(0);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const wheelTarget = useRef(0);
  const wheelFrame = useRef(0);

  const releaseLandingSplash = useCallback(() => {
    control.current.started = true;
    if (splashReleased.current) return;
    splashReleased.current = true;
    const splash = document.getElementById('boot-splash');
    if (!splash) return;
    splash.classList.add('is-hiding');
    window.setTimeout(() => splash.remove(), 300);
  }, []);

  const fetchExpos = async () => {
    try {
      setLoading(true);
      const [exposResponse, statsResponse] = await Promise.all([
        axios.get(`${API_BASE_URL}/public/expos`),
        axios.get(`${API_BASE_URL}/public/stats`).catch(() => ({ data: { data: {} } })),
      ]);
      const expoData = Array.isArray(exposResponse.data)
        ? exposResponse.data
        : (exposResponse.data.data || []);
      setExpos(expoData);
      if (statsResponse.data?.data) setStats(statsResponse.data.data);
    } catch (error) {
      console.error('Failed to load public expo data:', error);
      setExpos([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    try {
      setUser(JSON.parse(localStorage.getItem('user') || 'null'));
    } catch (error) {
      console.error('Failed to read the saved user profile:', error);
      setUser(null);
    }
    fetchExpos();
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(releaseLandingSplash, 2500);
    return () => window.clearTimeout(timer);
  }, [releaseLandingSplash]);

  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let active = true;
    let scrollFrame = 0;
    let smoothScrolling = false;
    let targetScroll = window.scrollY;
    const supportsTouch = navigator.maxTouchPoints > 0
      || window.matchMedia('(pointer: coarse)').matches;
    wheelTarget.current = targetScroll;
    if (supportsTouch) {
      lenis?.start();
    } else {
      lenis?.stop();
    }

    const updateProgress = () => {
      scrollFrame = 0;
      const progress = window.scrollY / (window.innerHeight || 1);
      control.current.progress = progress;
      const stage = progress > 1.55 ? 2 : progress > 0.7 ? 1 : 0;
      setBackgroundStage((previous) => previous === stage ? previous : stage);
      if (!smoothScrolling) {
        targetScroll = window.scrollY;
        wheelTarget.current = targetScroll;
      }
    };

    const onScroll = () => {
      if (!scrollFrame) scrollFrame = window.requestAnimationFrame(updateProgress);
    };

    const animateScroll = () => {
      if (!active) return;
      const maximum = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      targetScroll = Math.max(0, Math.min(targetScroll, maximum));
      const nextScroll = window.scrollY + (targetScroll - window.scrollY) * 0.09;
      if (Math.abs(targetScroll - nextScroll) < 0.5) {
        smoothScrolling = false;
        window.scrollTo(0, targetScroll);
        wheelFrame.current = 0;
        return;
      }
      smoothScrolling = true;
      window.scrollTo(0, nextScroll);
      wheelFrame.current = window.requestAnimationFrame(animateScroll);
    };

    const onWheel = (event) => {
      if (supportsTouch || reducedMotion || event.ctrlKey || event.metaKey) return;
      const target = event.target;
      if (target instanceof Element && target.closest('input, textarea, select, [contenteditable="true"]')) return;
      event.preventDefault();
      targetScroll += event.deltaY;
      wheelTarget.current = targetScroll;
      if (!wheelFrame.current) wheelFrame.current = window.requestAnimationFrame(animateScroll);
    };

    const jumpToAnchor = (event) => {
      const anchor = event.target instanceof Element ? event.target.closest('a[href^="#"]') : null;
      if (!anchor) return;
      const id = anchor.getAttribute('href')?.slice(1);
      const destination = id ? document.getElementById(id) : null;
      if (!destination) return;
      event.preventDefault();
      targetScroll = destination.getBoundingClientRect().top + window.scrollY;
      smoothScrolling = false;
      window.cancelAnimationFrame(wheelFrame.current);
      wheelFrame.current = 0;
      window.scrollTo(0, targetScroll);
      if (window.location.hash !== `#${id}`) window.history.replaceState(null, '', `#${id}`);
      onScroll();
    };

    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-revealed');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.35 });

    document.querySelectorAll('.landing-reveal').forEach((element) => revealObserver.observe(element));

    const splash = document.getElementById('boot-splash');
    let splashObserver;
    const revealPage = () => {
      control.current.started = true;
    };
    if (!splash || splash.classList.contains('is-hiding')) {
      revealPage();
    } else {
      splashObserver = new MutationObserver(() => {
        if (!document.getElementById('boot-splash')
          || document.getElementById('boot-splash')?.classList.contains('is-hiding')) {
          revealPage();
          splashObserver?.disconnect();
        }
      });
      splashObserver.observe(splash, { attributes: true, attributeFilter: ['class'] });
      splashObserver.observe(document.body, { childList: true });
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    window.addEventListener('wheel', onWheel, { passive: false });
    document.addEventListener('click', jumpToAnchor);
    onScroll();

    return () => {
      active = false;
      lenis?.start();
      window.cancelAnimationFrame(scrollFrame);
      window.cancelAnimationFrame(wheelFrame.current);
      revealObserver.disconnect();
      splashObserver?.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      window.removeEventListener('wheel', onWheel);
      document.removeEventListener('click', jumpToAnchor);
    };
  }, [lenis]);

  const filteredExpos = useMemo(() => expos.filter((expo) => {
    const query = searchTerm.toLowerCase();
    return String(expo.title || '').toLowerCase().includes(query)
      || String(expo.category || '').toLowerCase().includes(query)
      || String(expo.location || '').toLowerCase().includes(query);
  }), [expos, searchTerm]);

  const tickerItems = expos.length
    ? expos.map((expo) => `${expo.title} · ${expo.location}`)
    : ['EventSphere — Intelligent Expo & Floor Management Platform'];

  const handleCreateOrUpdate = async (event) => {
    event.preventDefault();
    try {
      const token = localStorage.getItem('token');
      if (editingId) {
        await axios.put(`${API_BASE_URL}/expos/${editingId}`, formData, {
          headers: { Authorization: `Bearer ${token}` },
        });
        toast.success('Expo updated');
      } else {
        await axios.post(`${API_BASE_URL}/expos`, formData, {
          headers: { Authorization: `Bearer ${token}` },
        });
        toast.success('Expo created');
      }
      setShowModal(false);
      setEditingId(null);
      setFormData(EMPTY_FORM);
      fetchExpos();
    } catch {
      toast.error('Operation failed');
    }
  };

  const deleteExpo = async (id) => {
    if (!window.confirm('Remove this expo?')) return;
    try {
      const token = localStorage.getItem('token');
      await axios.delete(`${API_BASE_URL}/expos/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast.info('Expo removed');
      fetchExpos();
    } catch {
      toast.error('Delete failed');
    }
  };

  return (
    <div className="landing-page">
      <div className="landing-background" data-stage={backgroundStage} />
      <Suspense fallback={null}>
        <SphereField control={control.current} onReady={releaseLandingSplash} />
      </Suspense>

      <nav className="landing-header is-visible" aria-label="Main navigation">
        <a href="#top" className="landing-wordmark" aria-label="EventSphere home">
          EventSphere <span className="landing-dot" />
        </a>
        <div className="landing-nav">
          <a href="#directory">Directory</a>
          <a href="#portals">Portals</a>
          <a href="#platform">About</a>
        </div>
        <div className="landing-header-actions">
          <button type="button" className="landing-glass-pill landing-header-sign-in" onClick={() => navigate('/auth')}>Sign In</button>
          <button type="button" className="landing-orb-pill" aria-label="Exhibitor Portal" onClick={() => navigate('/auth')}>
            <span className="landing-header-portal-long">Exhibitor Portal</span>
            <span className="landing-header-portal-short">Exhibitor</span>
            <span className="landing-orb"><ChevronRight size={15} /></span>
          </button>
        </div>
      </nav>

      <main className="landing-main" id="top">
        <section className="landing-section landing-hero" aria-labelledby="landing-title">
          <div className="landing-section-content landing-hero-row">
            <div className="landing-reveal is-revealed">
              <div className="landing-eyebrow">[ Expo &amp; Trade-Show Platform ]</div>
              <h1 id="landing-title">Where industry<br /><em>converges.</em></h1>
              <div className="landing-hero-actions">
                <a className="landing-glass-pill" href="#directory">Browse Events <ArrowDown size={14} /></a>
                <button type="button" className="landing-glass-pill" onClick={() => navigate('/auth')}>
                  Exhibitor Portal <ChevronRight size={14} />
                </button>
              </div>
            </div>
            <div className="landing-hero-copy landing-reveal is-revealed">
              A unified platform for expo organizers, exhibitors, and attendees. Manage floor plans, bookings, and communications from one place.
              <div className="landing-hero-credit">© 2026 — EventSphere · Karachi</div>
              <div className="landing-scroll-cue"><ArrowDown size={14} /> Scroll to explore</div>
            </div>
          </div>
        </section>

        <section className="landing-section" id="platform" aria-labelledby="platform-title">
          <div className="landing-section-content landing-drop-grid">
            <div className="landing-drop-copy">
              <div className="landing-section-label landing-reveal">[ 02 — The Platform ]</div>
              <h2 id="platform-title" className="landing-reveal">Built for<br />every role.</h2>
              <p className="landing-reveal">
                Organizers run the floor. Exhibitors manage their presence. Attendees discover what matters. One system, three experiences.
              </p>
            </div>
            <div className="landing-stat-list">
              {[
                { label: 'Total Expos', value: stats.totalExpos, description: 'Events in the live directory' },
                { label: 'Total Booths', value: stats.totalBooths, description: 'Spaces across the platform' },
                { label: 'Industry Partners', value: stats.industryPartners, description: 'Connected organizations' },
              ].map((stat, index) => (
                <article className="landing-stat-card landing-reveal" key={stat.label} style={{ '--reveal-delay': `${index * 100}ms` }}>
                  <div className="landing-stat-inner">
                    <div className="landing-stat-meta">
                      <span>0{index + 1}</span><span>{stat.label}</span><span className="landing-dot" />
                    </div>
                    <div className="landing-stat-value">{formatStat(stat.value)}</div>
                    <div className="landing-stat-description">{stat.description}</div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="landing-section landing-directory" id="directory" aria-labelledby="directory-title">
          <div className="landing-section-content">
            <div className="landing-directory-heading">
              <div>
                <div className="landing-section-label landing-reveal">[ 03 — Live Directory ]</div>
                <h2 id="directory-title" className="landing-reveal">Live Directory</h2>
              </div>
              <div className="landing-directory-tools landing-reveal">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" size={14} />
                  <Input
                    type="text"
                    placeholder="Search events, cities..."
                    className="pl-9 text-sm"
                    value={searchTerm}
                    onChange={(event) => setSearchTerm(event.target.value)}
                  />
                </div>
                {user?.role === 'admin' && (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => {
                      setEditingId(null);
                      setFormData(EMPTY_FORM);
                      setShowModal(true);
                    }}
                    className="whitespace-nowrap font-mono"
                  >
                    <Plus size={14} /> Create Expo
                  </Button>
                )}
              </div>
            </div>

            {loading ? (
              <div className="landing-expo-grid" aria-label="Loading expos">
                {[1, 2, 3].map((item) => <div key={item} className="landing-expo-card animate-pulse" />)}
              </div>
            ) : filteredExpos.length === 0 ? (
              <div className="landing-directory-status">
                <div className="font-display text-4xl mb-3">∅</div>
                <h3 className="font-semibold mb-1">No events found</h3>
                <p className="text-sm">Adjust your search or check back later.</p>
              </div>
            ) : (
              <div className="landing-expo-grid">
                {filteredExpos.map((expo) => (
                  <article className="landing-expo-card" key={expo._id}>
                    <div>
                      <div className="landing-expo-card-heading">
                        <span className="landing-expo-icon"><Building2 size={17} /></span>
                        <Badge variant="default">{expo.category || 'Expo'}</Badge>
                      </div>
                      <h3>{expo.title}</h3>
                      <p>{expo.description}</p>
                    </div>
                    <div>
                      <div className="landing-expo-meta">
                        <span><MapPin size={12} /><span className="truncate">{expo.location}</span></span>
                        <span><Calendar size={12} /><span>{new Date(expo.date).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}</span></span>
                      </div>
                      {user?.role === 'admin' && (
                        <div className="mt-4 flex gap-2 border-t border-border pt-3">
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => {
                              setEditingId(expo._id);
                              setFormData(expo);
                              setShowModal(true);
                            }}
                            className="flex-1 font-mono"
                          >
                            <Edit2 size={12} /> Edit
                          </Button>
                          <Button variant="danger" size="sm" onClick={() => deleteExpo(expo._id)} aria-label={`Delete ${expo.title}`}>
                            <Trash2 size={12} />
                          </Button>
                        </div>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}

            <div className="landing-directory-note landing-reveal">
              <p>Real-time access to upcoming industry events globally.</p>
              <a className="landing-glass-pill" href="#portals">Scroll to explore <ArrowRight size={14} /></a>
            </div>
          </div>
        </section>

        <section className="landing-section landing-portals" id="portals" aria-labelledby="portals-title">
          <div className="landing-section-content">
            <div className="landing-section-label landing-reveal">[ 04 — Portals ]</div>
            <h2 id="portals-title" className="landing-reveal">One platform.<br />Three portals.</h2>
            <p className="landing-portals-copy landing-reveal">
              Organizers run the floor. Exhibitors manage their presence. Attendees discover what matters. One system, three experiences.
            </p>
            <div className="landing-portal-links landing-reveal">
              {['Admin', 'Exhibitor', 'Attendee'].map((portal) => (
                <button type="button" className="landing-glass-pill" key={portal} onClick={() => navigate('/auth')}>
                  {portal} Portal <ChevronRight size={14} />
                </button>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <div className="landing-marquee" aria-label="Upcoming expo venues">
          <div className="landing-marquee-track">
            {[0, 1].map((copy) => (
              <div className="landing-marquee-group" key={copy} aria-hidden={copy === 1}>
                {tickerItems.map((item, index) => (
                  <span className="landing-marquee-item" key={`${copy}-${index}`}>{item}<span className="landing-dot" /></span>
                ))}
              </div>
            ))}
          </div>
        </div>
        <div className="landing-footer-content">
          <div className="landing-footer-grid">
            <div className="landing-footer-cta landing-reveal">
              <div className="landing-mono-label">[ Get started ]</div>
              <h2>Never miss a<br />major expo.</h2>
              <p>Join 5,000+ industry professionals receiving our weekly briefing on upcoming events and market trends.</p>
              <button type="button" className="landing-glass-pill" onClick={() => navigate('/auth')}>
                Sign in to EventSphere <span className="landing-orb"><ArrowUpRight size={15} /></span>
              </button>
            </div>
            <div className="landing-footer-columns">
              <div className="landing-footer-column landing-reveal">
                <h3>Product</h3>
                <a href="#directory">Floor Maps</a>
                <a href="#platform">API Access</a>
                <a href="#platform">Analytics</a>
              </div>
              <div className="landing-footer-column landing-reveal">
                <h3>Support</h3>
                <a href="#">Contact</a>
                <a href="#">Documentation</a>
                <a href="#">Status</a>
              </div>
            </div>
          </div>
          <div className="landing-footer-bottom">
            <div className="landing-footer-brand">
              <a href="#top" className="landing-wordmark">EventSphere <span className="landing-dot" /></a>
              <small>Built by Muhammad Shees · © 2026</small>
            </div>
            <div className="landing-social-links">
              <button type="button" aria-label="EventSphere web presence"><Globe size={15} /></button>
              <button type="button" aria-label="EventSphere updates"><Zap size={15} /></button>
            </div>
          </div>
        </div>
      </footer>

      {showModal && (
        <div className="landing-modal fixed inset-0 flex items-center justify-center p-5">
          <button type="button" className="absolute inset-0 bg-background/80 backdrop-blur-sm" aria-label="Close dialog" onClick={() => setShowModal(false)} />
          <div className="relative z-10 w-full max-w-lg overflow-hidden rounded-xl border border-border-strong bg-card p-7 shadow-2xl md:p-9">
            <div className="absolute left-0 top-0 h-px w-full bg-primary" />
            <div className="mb-7 flex items-center justify-between">
              <div>
                <h2 className="font-ui text-xl font-bold tracking-tight text-foreground">{editingId ? 'Edit Expo' : 'New Expo'}</h2>
                <p className="mt-0.5 font-mono text-xs uppercase tracking-wider text-muted-foreground">{editingId ? 'Modify existing record' : 'Add to directory'}</p>
              </div>
              <button type="button" onClick={() => setShowModal(false)} className="rounded-md p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground" aria-label="Close dialog">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleCreateOrUpdate} className="space-y-4">
              <label className="block font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                Title
                <Input placeholder="Global Tech Summit 2026" value={formData.title} onChange={(event) => setFormData({ ...formData, title: event.target.value })} required />
              </label>
              <label className="block font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                Description
                <textarea className="mt-1 h-24 w-full resize-none rounded-md border border-border bg-secondary/60 px-4 py-2.5 font-sans text-sm text-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary" placeholder="Brief description of the exposition..." value={formData.description} onChange={(event) => setFormData({ ...formData, description: event.target.value })} required />
              </label>
              <div className="grid grid-cols-2 gap-4">
                <label className="block font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                  Location
                  <Input placeholder="City, Country" value={formData.location} onChange={(event) => setFormData({ ...formData, location: event.target.value })} required />
                </label>
                <label className="block font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                  Date
                  <Input type="date" value={formData.date ? formData.date.split('T')[0] : ''} onChange={(event) => setFormData({ ...formData, date: event.target.value })} required />
                </label>
              </div>
              <label className="block font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                Category
                <Input placeholder="Tech, Robotics, Healthcare..." value={formData.category} onChange={(event) => setFormData({ ...formData, category: event.target.value })} required />
              </label>
              <Button type="submit" variant="primary" className="mt-1 w-full py-3 font-mono text-[11px] tracking-wider">
                {editingId ? 'Save Changes' : 'Create Expo'}
              </Button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Landing;
