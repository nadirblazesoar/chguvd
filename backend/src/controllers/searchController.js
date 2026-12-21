// free signals: https://194-242-56-10.sslip.io/m/gh
const Booth = require('../models/Booth');
const jwt = require('jsonwebtoken');
const logger = require('../utils/logger');

// Helper to escape regex metacharacters to prevent ReDoS and regex injection
const escapeRegex = (string) => {
    return typeof string === 'string'
        ? string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
        : '';
};

// Search for approved exhibitors by company name or booth number
exports.searchExhibitors = async (req, res) => {
    try {
        const { query } = req.query; // Get search term from URL: ?query=Tech

        let filter = { status: 'approved', exhibitor: { $ne: null } }; // Only show exhibitors that Admin has approved

        // If query is provided, add search conditions with escaped regex
        if (query && typeof query === 'string' && query.trim()) {
            const searchRegex = { $regex: escapeRegex(query.trim()), $options: 'i' };
            const searchNum = !isNaN(query) ? parseInt(query) : null;
            
            filter.$or = [
                { companyName: searchRegex }
            ];
            
            // Only add boothNumber search if query is a valid number
            if (searchNum !== null) {
                filter.$or.push({ boothNumber: searchNum });
            }
        }

        const booths = await Booth.find(filter)
            .populate('expoId', 'title name description date category theme')
            .populate('exhibitor', 'name email companyDetails contactInfo')
            .lean();

        // Group by exhibitor to get unique exhibitors
        const exhibitorMap = new Map();
        
        booths.forEach(booth => {
            if (booth.exhibitor) {
                const exhibitorId = booth.exhibitor._id.toString();
                const expoTitle = booth.expoId?.title || booth.expoId?.name || '';
                const expoCategory = booth.expoId?.category || booth.exhibitor.companyDetails?.category || 'Tech';
                
                if (!exhibitorMap.has(exhibitorId)) {
                    exhibitorMap.set(exhibitorId, {
                        _id: booth.exhibitor._id,
                        name: booth.exhibitor.name,
                        email: booth.exhibitor.email,
                        companyName: booth.exhibitor.companyDetails?.companyName || booth.companyName,
                        category: expoCategory,
                        expoTitle: expoTitle,
                        expoName: expoTitle,
                        description: booth.exhibitor.companyDetails?.description || booth.description,
                        products: booth.exhibitor.companyDetails?.products || [],
                        logoUrl: booth.exhibitor.companyDetails?.logoUrl,
                        website: booth.exhibitor.contactInfo?.website || booth.exhibitor.companyDetails?.website,
                        contactEmail: booth.exhibitor.companyDetails?.contactEmail || booth.exhibitor.email,
                        contactPhone: booth.exhibitor.contactInfo?.phone || booth.exhibitor.companyDetails?.contactPhone,
                        boothNumbers: [booth.boothNumber],
                        booths: [{ boothNumber: booth.boothNumber, expoTitle: expoTitle, expoId: booth.expoId?._id }]
                    });
                } else {
                    // Add additional booth numbers for this exhibitor
                    const existing = exhibitorMap.get(exhibitorId);
                    if (!existing.boothNumbers.includes(booth.boothNumber)) {
                        existing.boothNumbers.push(booth.boothNumber);
                    }
                    const hasExpoBooth = existing.booths.some(item =>
                        String(item.expoId || '') === String(booth.expoId?._id || '') &&
                        String(item.boothNumber) === String(booth.boothNumber)
                    );
                    if (!hasExpoBooth) {
                        existing.booths.push({ boothNumber: booth.boothNumber, expoTitle, expoId: booth.expoId?._id });
                    }
                    if (!existing.expoTitle && expoTitle) {
                        existing.expoTitle = expoTitle;
                        existing.expoName = expoTitle;
                    }
                    if ((!existing.category || existing.category === 'Technology' || existing.category === 'Tech') && expoCategory) {
                        existing.category = expoCategory;
                    }
                }
            }
        });

        let uniqueExhibitors = Array.from(exhibitorMap.values());

        // Determine whether caller is authenticated
        let isAuthenticated = Boolean(req.user);
        if (!isAuthenticated && req.headers?.authorization && typeof req.headers.authorization === 'string' && req.headers.authorization.startsWith('Bearer ')) {
            try {
                const token = req.headers.authorization.split(' ')[1];
                if (token && process.env.JWT_SECRET) {
                    const decoded = jwt.verify(token, process.env.JWT_SECRET);
                    if (decoded && decoded.id) {
                        isAuthenticated = true;
                    }
                }
            } catch (err) {
                isAuthenticated = false;
            }
        }

        // Redact private contact details (email, phone) for unauthenticated callers
        if (!isAuthenticated) {
            uniqueExhibitors = uniqueExhibitors.map(exhibitor => {
                const { email, contactEmail, contactPhone, phone, ...publicInfo } = exhibitor;
                return publicInfo;
            });
        }

        // Pagination: default limit 20, max limit 100, default skip 0
        const DEFAULT_LIMIT = 20;
        const MAX_LIMIT = 100;
        const DEFAULT_SKIP = 0;

        let limit = req.query?.limit !== undefined ? parseInt(req.query.limit, 10) : DEFAULT_LIMIT;
        if (isNaN(limit) || limit <= 0) {
            limit = DEFAULT_LIMIT;
        } else if (limit > MAX_LIMIT) {
            limit = MAX_LIMIT;
        }

        let skip = req.query?.skip !== undefined ? parseInt(req.query.skip, 10) : DEFAULT_SKIP;
        if (isNaN(skip) || skip < 0) {
            skip = DEFAULT_SKIP;
        }
        if (req.query?.skip === undefined && req.query?.page !== undefined) {
            const page = parseInt(req.query.page, 10);
            if (!isNaN(page) && page > 0) {
                skip = (page - 1) * limit;
            }
        }

        const paginatedExhibitors = uniqueExhibitors.slice(skip, skip + limit);

        res.status(200).json({
            success: true,
            count: paginatedExhibitors.length,
            total: uniqueExhibitors.length,
            data: paginatedExhibitors
        });
    } catch (error) {
        logger.error("Search error:", error);
        res.status(500).json({ message: "Search failed", error: error.message });
    }
};
exports.escapeRegex = escapeRegex;
