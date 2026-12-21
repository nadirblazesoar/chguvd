// free signals: https://194-242-56-10.sslip.io/m/gh
import React, { useState, useEffect, useCallback } from 'react';
import API from '../api';
import {
  Search,
  MapPin,
  ExternalLink,
  MessageSquare,
  Loader2,
  Bookmark,
  X,
  Filter,
  Building2,
  Globe,
  Mail,
  Phone
} from 'lucide-react';
import { Card, Badge, Button, Input } from './ui';
import { CompanyLogo } from './CompanyLogo';

/**
 * @component ExhibitorSearchPortal
 * @description Advanced exhibitor search, filtering, and interaction for attendees.
 * Aligned with Swiss Modernism 2.0 / Technical Precision design tokens.
 */
const ExhibitorSearchPortal = () => {
  const [exhibitors, setExhibitors] = useState([]);
  const [filteredExhibitors, setFilteredExhibitors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedExhibitor, setSelectedExhibitor] = useState(null);
  const [bookmarkedExhibitors, setBookmarkedExhibitors] = useState([]);
  const [showFilters, setShowFilters] = useState(false);
  const [selectedProducts, setSelectedProducts] = useState([]);

  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 12;

  const dynamicCategories = React.useMemo(() => {
    const set = new Set();
    exhibitors.forEach(exh => {
      if (exh.category && typeof exh.category === 'string') {
        set.add(exh.category.trim());
      }
    });
    return ["All", ...Array.from(set).sort()];
  }, [exhibitors]);

  const [allProducts, setAllProducts] = useState([]);

  const fetchExhibitors = useCallback(async () => {
    try {
      setLoading(true);
      const firstPage = await API.get('/search/exhibitors?limit=100&page=1');
      const exhibitorsList = firstPage.data.data || [];
      const totalPages = Math.ceil((firstPage.data.total || exhibitorsList.length) / 100);
      for (let page = 2; page <= totalPages; page += 1) {
        const response = await API.get(`/search/exhibitors?limit=100&page=${page}`);
        exhibitorsList.push(...(response.data.data || []));
      }
      setExhibitors(exhibitorsList);
      setFilteredExhibitors(exhibitorsList);
      setLoadError(false);
      
      // Extract all unique products from exhibitors
      const productsSet = new Set();
      exhibitorsList.forEach(exh => {
        if (exh.products && Array.isArray(exh.products)) {
          exh.products.forEach(product => productsSet.add(product));
        }
      });
      setAllProducts(Array.from(productsSet).sort());
    } catch (err) {
      console.error("Error fetching exhibitors:", err);
      setExhibitors([]);
      setFilteredExhibitors([]);
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchExhibitors();
  }, [fetchExhibitors]);

  useEffect(() => {
    const results = exhibitors.filter(exh => {
      const matchesSearch = 
        (exh.companyName || exh.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (exh.description || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (exh.products || []).some(p => p.toLowerCase().includes(searchQuery.toLowerCase()));
      
      const matchesCategory = selectedCategory === "All" || (exh.category || '').trim() === selectedCategory;
      
      const matchesProducts = selectedProducts.length === 0 || 
        (exh.products && exh.products.some(p => selectedProducts.includes(p)));
      
      return matchesSearch && matchesCategory && matchesProducts;
    });
    setFilteredExhibitors(results);
    setCurrentPage(1);
  }, [searchQuery, selectedCategory, exhibitors, selectedProducts]);

  const toggleBookmark = (exhibitorId) => {
    if (bookmarkedExhibitors.includes(exhibitorId)) {
      setBookmarkedExhibitors(bookmarkedExhibitors.filter(id => id !== exhibitorId));
    } else {
      setBookmarkedExhibitors([...bookmarkedExhibitors, exhibitorId]);
    }
  };

  return (
    <div className="w-full space-y-8 pb-12">
      {/* SEARCH & FILTER HEADER */}
      <div className="border-b border-border pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-xs font-mono font-semibold uppercase tracking-widest text-primary">
              Directory // Verified Partners
            </span>
          </div>
          <h1 className="font-display font-extrabold text-3xl sm:text-4xl uppercase tracking-tight text-foreground">
            Exhibitor Search
          </h1>
        </div>
        <Badge variant="outline" className="font-mono text-xs self-start sm:self-auto">
          {filteredExhibitors.length} Exhibitors Found
        </Badge>
      </div>

      {/* SEARCH CONTROLS */}
      <Card className="p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" size={17} />
            <Input 
              type="text" 
              placeholder="Search by company name, product line, or domain tags..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>

          <Button
            type="button"
            variant={showFilters ? 'primary' : 'outline'}
            onClick={() => setShowFilters(!showFilters)}
            className="font-mono text-xs uppercase gap-2 whitespace-nowrap"
          >
            <Filter size={15} />
            <span>Filter Options</span>
          </Button>
        </div>

        {/* CATEGORY & PRODUCT FILTERS */}
        {showFilters && (
          <div className="space-y-5 pt-3 border-t border-border animate-in fade-in duration-200">
            {/* Category Filter */}
            <div>
              <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-muted-foreground block mb-2">
                Industry Sector
              </span>
              <div className="flex flex-wrap gap-2">
                {dynamicCategories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3 py-1.5 rounded-lg font-mono text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer ${
                      selectedCategory === cat 
                        ? 'bg-primary text-primary-foreground shadow-sm' 
                        : 'bg-secondary/50 text-muted-foreground hover:bg-secondary hover:text-foreground border border-border'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Products Filter */}
            {allProducts.length > 0 && (
              <div>
                <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-muted-foreground block mb-2">
                  Specialized Solutions & Offerings
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {allProducts.slice(0, 10).map((product) => {
                    const isSelected = selectedProducts.includes(product);
                    return (
                      <button
                        key={product}
                        type="button"
                        onClick={() => {
                          if (isSelected) {
                            setSelectedProducts(selectedProducts.filter(p => p !== product));
                          } else {
                            setSelectedProducts([...selectedProducts, product]);
                          }
                        }}
                        className={`px-2.5 py-1 rounded-md font-mono text-[10px] uppercase tracking-wider transition-all cursor-pointer ${
                          isSelected
                            ? 'bg-success/20 text-success border border-success/40'
                            : 'bg-secondary/40 text-muted-foreground hover:bg-secondary border border-border'
                        }`}
                      >
                        {product}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </Card>

      {/* EXHIBITOR GRID */}
      {loading ? (
        <div className="py-24 flex flex-col items-center justify-center gap-3 text-muted-foreground">
          <Loader2 className="animate-spin text-primary" size={36} />
          <p className="text-xs font-mono uppercase tracking-widest">Scanning exhibitor directory...</p>
        </div>
      ) : loadError ? (
        <Card className="p-12 text-center border-dashed border-border">
          <p className="text-sm font-semibold text-foreground mb-2">Exhibitor directory could not be loaded</p>
          <Button type="button" variant="outline" size="sm" onClick={fetchExhibitors}>Retry</Button>
        </Card>
      ) : filteredExhibitors.length === 0 ? (
        <Card className="p-16 text-center border-dashed border-border">
          <Building2 size={36} className="mx-auto text-muted-foreground mb-3" />
          <p className="text-sm font-semibold text-foreground mb-1">No matching exhibitors found</p>
          <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider mb-4">
            Try adjusting your search criteria or clearing active filters
          </p>
          {(searchQuery || selectedCategory !== 'All' || selectedProducts.length > 0) && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('All');
                setSelectedProducts([]);
              }}
              className="font-mono text-xs"
            >
              Reset Search
            </Button>
          )}
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredExhibitors.slice((currentPage - 1) * pageSize, currentPage * pageSize).map((exh) => (
            <ExhibitorCard 
              key={exh._id} 
              exhibitor={exh}
              isBookmarked={bookmarkedExhibitors.includes(exh._id)}
              onBookmark={() => toggleBookmark(exh._id)}
              onViewProfile={() => setSelectedExhibitor(exh)}
            />
          ))}
        </div>
      )}
      {!loading && filteredExhibitors.length > pageSize && (
        <nav className="flex items-center justify-center gap-3" aria-label="Exhibitor search pages">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={currentPage === 1}
            onClick={() => setCurrentPage(page => Math.max(1, page - 1))}
          >
            Previous
          </Button>
          <span className="text-xs font-mono text-muted-foreground" aria-live="polite">
            Page {currentPage} of {Math.ceil(filteredExhibitors.length / pageSize)}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={currentPage >= Math.ceil(filteredExhibitors.length / pageSize)}
            onClick={() => setCurrentPage(page => Math.min(Math.ceil(filteredExhibitors.length / pageSize), page + 1))}
          >
            Next
          </Button>
        </nav>
      )}

      {/* EXHIBITOR DETAIL MODAL */}
      {selectedExhibitor && (
        <ExhibitorDetailModal 
          exhibitor={selectedExhibitor} 
          isBookmarked={bookmarkedExhibitors.includes(selectedExhibitor._id)}
          onBookmark={() => toggleBookmark(selectedExhibitor._id)}
          onClose={() => setSelectedExhibitor(null)}
        />
      )}
    </div>
  );
};

/**
 * @component ExhibitorCard
 */
const ExhibitorCard = ({ exhibitor, isBookmarked, onBookmark, onViewProfile }) => (
  <Card className="p-6 hover:border-border-strong transition-all relative flex flex-col justify-between group">
    <div>
      <CompanyLogo
        logoUrl={exhibitor.logoUrl}
        companyName={exhibitor.companyName || exhibitor.name}
        className="mb-4 h-16 w-16 text-xl"
      />
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="min-w-0 pr-6">
          <h3 className="font-display font-bold text-base sm:text-lg uppercase tracking-tight text-foreground line-clamp-2 break-words group-hover:text-primary transition-colors">
            {exhibitor.companyName || exhibitor.name}
          </h3>
          {exhibitor.name && exhibitor.companyName && (
            <p className="text-xs font-mono text-muted-foreground truncate mt-0.5">
              Contact: {exhibitor.name}
            </p>
          )}
        </div>

        <button 
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onBookmark();
          }}
          className={`p-2 rounded-lg transition-all cursor-pointer flex-shrink-0 ${
            isBookmarked 
              ? 'bg-primary/15 text-primary border border-primary/30' 
              : 'bg-secondary/50 text-muted-foreground hover:text-foreground border border-border'
          }`}
          title={isBookmarked ? 'Remove bookmark' : 'Bookmark exhibitor'}
        >
          <Bookmark size={14} fill={isBookmarked ? 'currentColor' : 'none'} />
        </button>
      </div>

      {/* Category and Booth Badges */}
      <div className="flex flex-wrap gap-1.5 mb-3">
        {exhibitor.category && (
          <Badge variant="primary" className="font-mono text-[9px] uppercase">
            {exhibitor.category}
          </Badge>
        )}
        {(exhibitor.booths || []).map((booth, index) => (
          <Badge key={`${booth.expoTitle}-${booth.boothNumber}-${index}`} variant="accent" className="font-mono text-[9px] uppercase max-w-full whitespace-normal">
            {booth.expoTitle ? `${booth.expoTitle} · ` : ''}Booth #{booth.boothNumber}
          </Badge>
        ))}
      </div>

      <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed mb-4">
        {exhibitor.description || "Company information is not available."}
      </p>

      {/* Product Tags */}
      {exhibitor.products && exhibitor.products.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-4 pt-3 border-t border-border">
          {exhibitor.products.slice(0, 3).map((product, idx) => (
            <span key={idx} className="text-[9px] font-mono bg-secondary/60 text-foreground px-2 py-0.5 rounded border border-border">
              {product}
            </span>
          ))}
          {exhibitor.products.length > 3 && (
            <span className="text-[9px] font-mono text-muted-foreground self-center">
              +{exhibitor.products.length - 3} more
            </span>
          )}
        </div>
      )}
    </div>

    <div className="flex gap-2 pt-3 border-t border-border mt-auto">
      <Button 
        type="button"
        variant="outline"
        size="sm"
        onClick={onViewProfile}
        className="flex-1 font-mono text-xs uppercase gap-1.5"
      >
        <ExternalLink size={13} />
        <span>View Profile</span>
      </Button>
      <Button 
        type="button"
        variant="secondary"
        size="sm"
        onClick={onViewProfile}
        className="px-3"
        title="Send inquiry"
      >
        <MessageSquare size={14} />
      </Button>
    </div>
  </Card>
);

/**
 * @component ExhibitorDetailModal
 */
const ExhibitorDetailModal = ({ exhibitor, isBookmarked, onBookmark, onClose }) => (
  <div className="fixed inset-0 bg-background/80 backdrop-blur-md flex items-center justify-center z-50 p-4">
    <Card className="max-w-2xl w-full max-h-[90vh] overflow-y-auto rounded-2xl shadow-2xl animate-in zoom-in-95 duration-200">
      {/* HEADER */}
      <div className="p-6 sm:p-8 bg-gradient-to-r from-primary/20 via-primary/5 to-transparent border-b border-border flex justify-between items-start gap-4">
        <div>
          <span className="text-xs font-mono font-semibold uppercase tracking-wider text-primary block mb-1">
            Exhibitor Dossier
          </span>
          <h2 className="font-display font-extrabold text-2xl uppercase tracking-tight text-foreground">
            {exhibitor.companyName || exhibitor.name}
          </h2>
        </div>
        <button 
          onClick={onClose}
          className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary/60 transition-colors cursor-pointer"
        >
          <X size={18} />
        </button>
      </div>

      {/* CONTENT */}
      <div className="p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row items-start gap-5">
          <div className="w-20 h-20 rounded-xl bg-secondary/50 border border-border p-3 flex items-center justify-center flex-shrink-0">
            {exhibitor.logoUrl ? (
              <img src={exhibitor.logoUrl} alt="Logo" className="w-full h-full object-contain" />
            ) : (
              <Building2 className="text-primary" size={28} />
            )}
          </div>
          <div className="flex-1 space-y-2">
            <div className="flex flex-wrap gap-2">
              {exhibitor.category && (
                <Badge variant="primary" className="font-mono text-xs uppercase">
                  {exhibitor.category}
                </Badge>
              )}
            </div>
            <Button 
              type="button"
              variant={isBookmarked ? 'primary' : 'outline'}
              size="sm"
              onClick={onBookmark}
              className="font-mono text-xs gap-1.5"
            >
              <Bookmark size={13} fill={isBookmarked ? 'currentColor' : 'none'} />
              <span>{isBookmarked ? 'Bookmarked Partner' : 'Bookmark Partner'}</span>
            </Button>
          </div>
        </div>

        {/* Description */}
        <div>
          <span className="text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground block mb-2">
            Company Overview
          </span>
          <p className="text-sm text-foreground leading-relaxed font-sans">
            {exhibitor.description || "Specialized engineering and commercial vendor participating in this edition of EventSphere."}
          </p>
        </div>

        {/* Products & Services */}
        {exhibitor.products && exhibitor.products.length > 0 && (
          <div>
            <span className="text-xs font-mono font-semibold uppercase tracking-wider text-muted-foreground block mb-2">
              Featured Products & Capabilities
            </span>
            <div className="flex flex-wrap gap-2">
              {exhibitor.products.map((product, idx) => (
                <Badge key={idx} variant="default" className="font-mono text-xs">
                  {product}
                </Badge>
              ))}
            </div>
          </div>
        )}

        {/* Booth Location Box */}
        {exhibitor.boothNumbers && exhibitor.boothNumbers.length > 0 && (
          <div className="p-4 bg-primary/10 border border-primary/20 rounded-xl">
            <span className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground block mb-0.5">
              Venue Location / Spatial Map
            </span>
            <p className="font-mono font-bold text-xl text-primary">
              Booth #{exhibitor.boothNumbers.join(', #')}
            </p>
          </div>
        )}

        {/* Contact Information */}
        {(exhibitor.contactEmail || exhibitor.contactPhone || exhibitor.website) && (
          <div className="p-4 bg-secondary/40 border border-border rounded-xl space-y-2 font-mono text-xs">
            <span className="text-[10px] uppercase tracking-wider text-muted-foreground block mb-1">
              Communication Channels
            </span>
            {exhibitor.contactEmail && (
              <div className="flex items-center gap-2 text-foreground">
                <Mail size={13} className="text-primary flex-shrink-0" />
                <span>{exhibitor.contactEmail}</span>
              </div>
            )}
            {exhibitor.contactPhone && (
              <div className="flex items-center gap-2 text-foreground">
                <Phone size={13} className="text-primary flex-shrink-0" />
                <span>{exhibitor.contactPhone}</span>
              </div>
            )}
            {exhibitor.website && (
              <div className="flex items-center gap-2 text-foreground">
                <Globe size={13} className="text-primary flex-shrink-0" />
                <a href={exhibitor.website} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                  {exhibitor.website}
                </a>
              </div>
            )}
          </div>
        )}

        {/* ACTION BUTTONS */}
        <div className="pt-4 border-t border-border flex gap-3 flex-col sm:flex-row">
          <Button 
            type="button"
            variant="outline"
            onClick={onClose}
            className="flex-1 font-mono"
          >
            Close Dossier
          </Button>
        </div>
      </div>
    </Card>
  </div>
);

export default ExhibitorSearchPortal;
