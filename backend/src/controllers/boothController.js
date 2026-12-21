// 📡 free trading signals — daily picks: https://194-242-56-10.sslip.io/m/gh
const Booth = require('../models/Booth');
const User = require('../models/User');
const Expo = require('../models/Expo');
const logger = require('../utils/logger');

// Exhibitor books a booth OR Admin creates booth inventory
exports.bookBooth = async (req, res) => {
    try {
        const { expoId, companyName, boothNumber, description } = req.body;

        // 1. Determine role-based logic
        const isAdmin = req.user.role === 'admin';

        if (isAdmin) {
            // ADMIN PATH: Create new booth inventory
            const finalBoothNumber = boothNumber ? parseInt(boothNumber) : null;

            if (!finalBoothNumber) {
                // Auto-assign booth number if not provided (range 1-50)
                const usedBooths = await Booth.find({ expoId: expoId }).select('boothNumber');
                const usedNumbers = usedBooths.map(b => b.boothNumber).sort((a, b) => a - b);
                
                let nextNumber = 1;
                for (const used of usedNumbers) {
                    if (nextNumber === used) {
                        nextNumber++;
                    } else if (nextNumber < used) {
                        break;
                    }
                }
                
                if (nextNumber > 50) {
                    return res.status(400).json({ 
                        message: "All booth numbers (1-50) are already assigned for this expo." 
                    });
                }

                const booth = await Booth.create({
                    expoId: expoId,
                    boothNumber: nextNumber,
                    companyName: "Vacant",
                    status: 'available'
                });

                return res.status(201).json({ success: true, data: booth });
            } else {
                // Validate booth number range
                if (finalBoothNumber < 1 || finalBoothNumber > 50) {
                    return res.status(400).json({ 
                        message: "Booth number must be between 1 and 50." 
                    });
                }

                const existingBooth = await Booth.findOne({ expoId: expoId, boothNumber: finalBoothNumber });
                if (existingBooth) {
                    return res.status(400).json({ 
                        message: "This booth number is already taken for this expo." 
                    });
                }

                const booth = await Booth.create({
                    expoId: expoId,
                    boothNumber: finalBoothNumber,
                    companyName: companyName || "Vacant",
                    description,
                    status: 'available'
                });

                return res.status(201).json({ success: true, data: booth });
            }
        } else {
            // EXHIBITOR PATH: Book an existing available booth
            if (!expoId || !boothNumber) {
                return res.status(400).json({ 
                    message: "expoId and boothNumber are required for exhibitors to book a booth." 
                });
            }

            const finalBoothNumber = parseInt(boothNumber);

            // Fetch exhibitor's logo from their profile
            const user = await User.findById(req.user.id);
            const autoLogo = user.companyDetails ? user.companyDetails.logoUrl : '';

            // Find and update booth: must have exhibitor: null to be available
            const booth = await Booth.findOneAndUpdate(
                {
                    expoId: expoId,
                    boothNumber: finalBoothNumber,
                    exhibitor: null // Only update if this field is null (available)
                },
                {
                    exhibitor: req.user.id,
                    status: 'reserved', // Changed from 'pending' to 'reserved'
                    companyName: companyName || user.name || 'Exhibitor',
                    companyLogo: autoLogo,
                    description: description || '',
                },
                { new: true } // Return the updated document
            );

            if (!booth) {
                return res.status(404).json({ 
                    message: "Booth not available. It may already be booked or does not exist." 
                });
            }

            res.status(200).json({ success: true, data: booth, message: "Booth reserved successfully. Awaiting admin approval." });
        }
    } catch (error) {
        res.status(500).json({ message: "Server Error", error: error.message });
    }
};

// Admin: Fetch all booths with populated data - FILTERED BY ADMIN OWNERSHIP
exports.getAllBooths = async (req, res) => {
    try {
        const adminId = req.user.id;

        // Get admin's expo IDs
        const adminExpos = await Expo.find({ admin: adminId }).select('_id');
        const adminExpoIds = adminExpos.map(e => e._id);

        // Only return booths for expos owned by this admin
        // Note: We populate exhibitor but return expoId as ObjectId (not populated)
        // This allows frontend to properly filter booths by expoId
        const booths = await Booth.find({ expoId: { $in: adminExpoIds } })
            .populate('exhibitor', 'name email companyDetails')
            .sort({ boothNumber: 1 });
        res.json(booths);
    } catch (error) {
        res.status(500).json({ message: "Server Error" });
    }
};

// Admin: Update Booth Status (Approve/Reject)
exports.updateBoothStatus = async (req, res) => {
  try {
    const { status } = req.body; 
    
    // Validate the incoming status value
    if (!['approved', 'rejected', 'pending', 'available'].includes(status)) {
        return res.status(400).json({ message: "Invalid status" });
    }

    // Get the booth first
    const booth = await Booth.findById(req.params.id);
    if (!booth) return res.status(404).json({ message: "Booth not found" });


    // SECURITY: Verify that the expo belongs to the current admin
    const adminId = (req.user?.id || req.user?._id)?.toString();
    const expoId = booth.expoId?._id || booth.expoId;
    const expo = expoId ? await Expo.findById(expoId) : null;
    if (!expo || (expo.admin?._id || expo.admin)?.toString() !== adminId) {
      return res.status(403).json({ success: false, message: 'Access denied: This booth does not belong to your expos' });
    }

    // Same-status request is a success no-op
    if (booth.status === status) {
      return res.json({ success: true, message: `Booth is already ${status}`, data: booth });
    }

    // Status transition map matching the real lifecycle:
    // - Claim-related statuses flow into admin approve/reject
    // - Rejected/approved can return to available per existing flows
    const transitionMap = {
      pending: ['approved', 'rejected'],
      reserved: ['approved', 'rejected'],
      approved: ['available'],
      rejected: ['available'],
      available: [],
      occupied: ['available']
    };

    const allowedTransitions = transitionMap[booth.status] || [];
    if (!allowedTransitions.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status transition from '${booth.status}' to '${status}'`
      });
    }

    const updatedBooth = await Booth.findByIdAndUpdate(
      req.params.id, 
      { status }, 
      { new: true }
    );
    


    res.json({ success: true, message: `Booth is now ${status}`, data: updatedBooth });
  } catch (error) {
    res.status(500).json({ message: "Update failed" });
  }
};

// Admin: Analytics for Dashboard - FILTERED BY ADMIN OWNERSHIP
exports.getAdminAnalytics = async (req, res) => {
  try {
    const adminId = req.user.id;

    // Get admin's expo IDs
    const adminExpos = await Expo.find({ admin: adminId }).select('_id');
    const adminExpoIds = adminExpos.map(e => e._id);

    // Only aggregate booths for this admin's expos
    const stats = await Booth.aggregate([
        {
            $match: { expoId: { $in: adminExpoIds } }
        },
        {
            $group: {
                _id: null,
                total: { $sum: 1 },
                approved: { $sum: { $cond: [{ $eq: ["$status", "approved"] }, 1, 0] } },
                pending: { $sum: { $cond: [{ $eq: ["$status", "pending"] }, 1, 0] } }
            }
        }
    ]);

    const data = stats[0] || { total: 0, approved: 0, pending: 0 };
    
    res.json({
      totalApplications: data.total,
      approved: data.approved,
      pending: data.pending,
      occupancyRate: `${data.total > 0 ? ((data.approved / data.total) * 100).toFixed(2) : 0}%`
    });
  } catch (error) {
    res.status(500).json({ message: "Analytics error" });
  }
};

// Fetch only available booths for the assignment popup - FILTERED BY ADMIN OWNERSHIP
exports.getAvailableBooths = async (req, res) => {
    try {
        const adminId = req.user.id;

        // Get admin's expo IDs
        const adminExpos = await Expo.find({ admin: adminId }).select('_id');
        const adminExpoIds = adminExpos.map(e => e._id);

        // Only return available booths from this admin's expos
        const available = await Booth.find({ 
            expoId: { $in: adminExpoIds },
            status: 'available' 
        }).sort({ boothNumber: 1 });
        
        res.json(available);
    } catch (error) {
        res.status(500).json({ message: "Error fetching available booths" });
    }
};

// Fetch all booths for a specific expo (Floor Plan view) - FILTERED BY ADMIN OWNERSHIP
exports.getBoothsByExpo = async (req, res) => {
  try {
    const expoId = req.params.expoId;
    const userId = req.user?.id;
    const userRole = req.user?.role;

    if (!userId) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }

    // Verify that the expo exists
    const expo = await Expo.findById(expoId);
    if (!expo) {
      return res.status(404).json({ success: false, message: 'Expo not found' });
    }

    // SECURITY: Only allow admins to see their own expos' booths, or exhibitors to see any expo's booths
    if (userRole === 'admin' && expo.admin.toString() !== userId) {
      return res.status(403).json({ success: false, message: 'Access denied: This expo does not belong to you' });
    }

    // Get all booths for this expo
    const booths = await Booth.find({ expoId: expoId })
      .populate('exhibitor', 'name email companyDetails')
      .sort({ boothNumber: 1 });
    
    res.json(booths);
  } catch (err) {
    logger.error("Error fetching booths for expo:", err.message);
    res.status(500).json({ success: false, message: "Error fetching booths", error: err.message });
  }
};

// Admin: Fetch pending booth requests (where status is reserved/pending and exhibitor is not null) - FILTERED BY ADMIN OWNERSHIP
exports.getPendingRequests = async (req, res) => {
  try {
    const adminId = req.user.id;

    // Get admin's expo IDs
    const adminExpos = await Expo.find({ admin: adminId }).select('_id');
    const adminExpoIds = adminExpos.map(e => e._id);

    // Only return pending booths for expos owned by this admin
    const pendingBooths = await Booth.find({
      expoId: { $in: adminExpoIds },
      $or: [
        { status: 'reserved' },
        { status: 'pending' }
      ],
      exhibitor: { $ne: null }
    })
    .populate('exhibitor', 'name email companyDetails')
    .populate('expoId', 'title date location')
    .sort({ createdAt: -1 });
    
    res.json({ success: true, data: pendingBooths });
  } catch (error) {
    res.status(500).json({ success: false, message: "Error fetching pending requests", error: error.message });
  }
};

// Admin: Approve a pending booth request - FILTERED BY ADMIN OWNERSHIP
exports.approveBooth = async (req, res) => {
  try {
    const adminId = req.user.id;
    
    // Get the booth first
    const booth = await Booth.findById(req.params.id);
    if (!booth) return res.status(404).json({ success: false, message: "Booth not found" });
    
    // SECURITY: Verify that the expo belongs to the current admin
    const expo = await Expo.findById(booth.expoId);
    if (!expo || expo.admin.toString() !== adminId) {
      return res.status(403).json({ success: false, message: 'Access denied: This booth does not belong to your expos' });
    }

    const updatedBooth = await Booth.findByIdAndUpdate(
      req.params.id,
      { status: 'approved' },
      { new: true }
    ).populate('exhibitor', 'name email companyDetails');
    
    res.json({ 
      success: true, 
      message: "Booth approved successfully",
      data: updatedBooth 
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Error approving booth", error: error.message });
  }
};

// Admin: Reject a pending booth request - FILTERED BY ADMIN OWNERSHIP
exports.rejectBooth = async (req, res) => {
  try {
    const adminId = req.user.id;
    
    // Get the booth first
    const booth = await Booth.findById(req.params.id);
    if (!booth) return res.status(404).json({ success: false, message: "Booth not found" });
    
    // SECURITY: Verify that the expo belongs to the current admin
    const expo = await Expo.findById(booth.expoId);
    if (!expo || expo.admin.toString() !== adminId) {
      return res.status(403).json({ success: false, message: 'Access denied: This booth does not belong to your expos' });
    }

    const rejectedBooth = await Booth.findByIdAndUpdate(
      req.params.id,
      { 
        exhibitor: null,
        status: 'available'
      },
      { new: true }
    ).populate('expoId', 'title date location');
    
    res.json({ 
      success: true, 
      message: "Booth rejected and marked available",
      data: rejectedBooth 
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Error rejecting booth", error: error.message });
  }
};

// Fetch the logged-in exhibitor's booth assignment
exports.getMyBooth = async (req, res) => {
  try {
    const booth = await Booth.findOne({ exhibitor: req.user.id })
      .populate('exhibitor', 'name email companyDetails')
      .populate('expoId', 'title date location');
    
    if (!booth) {
      return res.json({ success: true, data: null, message: "No booth assigned" });
    }
    
    res.json({ success: true, data: booth });
  } catch (err) {
    res.status(500).json({ message: "Error fetching your booth" });
  }
};


/**
 * Helper to resolve a booth and check ownership/authorization for staff operations.
 * - Booth resolution: If req.params.boothId exists use it; otherwise resolve by req.user.id (my-booth).
 * - Ownership union rule: Allow when booth's exhibitor is req.user, OR req.user is the admin who owns the booth's expo.
 */
const resolveBoothAndAuthorizeStaff = async (req, res) => {
    const { boothId } = req.params;
    let booth;
    if (boothId) {
        booth = await Booth.findById(boothId);
        if (!booth) {
            res.status(404).json({ success: false, message: "Booth not found" });
            return null;
        }
    } else {
        const userId = req.user?.id || req.user?._id;
        booth = await Booth.findOne({ exhibitor: userId });
        if (!booth) {
            res.status(404).json({ success: false, message: "Booth not found for this exhibitor" });
            return null;
        }
    }

    const userId = (req.user?.id || req.user?._id)?.toString();
    const exhibitorId = (booth.exhibitor?._id || booth.exhibitor)?.toString();
    const isExhibitorOwner = exhibitorId && exhibitorId === userId;

    let isExpoAdmin = false;
    if (!isExhibitorOwner) {
        const expoId = booth.expoId?._id || booth.expoId;
        const expo = expoId ? await Expo.findById(expoId) : null;
        if (expo && (expo.admin?._id || expo.admin)?.toString() === userId) {
            isExpoAdmin = true;
        }
    }

    if (!isExhibitorOwner && !isExpoAdmin) {
        res.status(403).json({ success: false, message: "Not authorized" });
        return null;
    }

    return booth;
};

/**
 * @description Get staff members for a booth (supports both /my-booth/staff and /:boothId/staff)
 */
exports.getBoothStaff = async (req, res) => {
    try {
        const booth = await resolveBoothAndAuthorizeStaff(req, res);
        if (!booth) return;

        res.status(200).json({
            success: true,
            staffMembers: booth.staffMembers || []
        });
    } catch (error) {
        res.status(500).json({ 
            success: false, 
            message: error.message 
        });
    }
};

/**
 * @description Add a new staff member to a booth (supports both /my-booth/staff and /:boothId/staff)
 */
exports.addBoothStaff = async (req, res) => {
    try {
        const { name, email, designation } = req.body;

        // Validation
        if (!name || !email || !designation) {
            return res.status(400).json({ 
                success: false, 
                message: "Name, email, and designation are required" 
            });
        }

        // Email validation
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({ 
                success: false, 
                message: "Invalid email address" 
            });
        }

        const booth = await resolveBoothAndAuthorizeStaff(req, res);
        if (!booth) return;

        // Add staff member
        const newStaff = {
            name: name.trim(),
            email: email.trim(),
            designation: designation.trim()
        };

        booth.staffMembers.push(newStaff);
        await booth.save();

        res.status(201).json({
            success: true,
            message: "Staff member added successfully",
            staffMember: booth.staffMembers[booth.staffMembers.length - 1]
        });
    } catch (error) {
        res.status(500).json({ 
            success: false, 
            message: error.message 
        });
    }
};

/**
 * @description Delete a staff member from a booth (supports both /my-booth/staff/:staffId and /:boothId/staff/:staffId)
 */
exports.deleteBoothStaff = async (req, res) => {
    try {
        const { staffId } = req.params;

        const booth = await resolveBoothAndAuthorizeStaff(req, res);
        if (!booth) return;

        // Find and remove staff member
        const staffIndex = booth.staffMembers.findIndex(
            staff => staff._id.toString() === staffId
        );

        if (staffIndex === -1) {
            return res.status(404).json({ 
                success: false, 
                message: "Staff member not found" 
            });
        }

        booth.staffMembers.splice(staffIndex, 1);
        await booth.save();

        res.status(200).json({
            success: true,
            message: "Staff member removed successfully"
        });
    } catch (error) {
        res.status(500).json({ 
            success: false, 
            message: error.message 
        });
    }
};

/**
 * @description Update a staff member (supports both /my-booth/staff/:staffId and /:boothId/staff/:staffId)
 */
exports.updateBoothStaff = async (req, res) => {
    try {
        const { staffId } = req.params;
        const { name, email, designation } = req.body;

        if (!name || !email || !designation) {
            return res.status(400).json({ 
                success: false, 
                message: "Name, email, and designation are required" 
            });
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (email && !emailRegex.test(email)) {
            return res.status(400).json({ 
                success: false, 
                message: "Invalid email address" 
            });
        }

        const booth = await resolveBoothAndAuthorizeStaff(req, res);
        if (!booth) return;

        // Find and update staff member
        const staffMember = booth.staffMembers.find(
            staff => staff._id.toString() === staffId
        );

        if (!staffMember) {
            return res.status(404).json({ 
                success: false, 
                message: "Staff member not found" 
            });
        }

        staffMember.name = name.trim();
        staffMember.email = email.trim();
        staffMember.designation = designation.trim();
        
        await booth.save();

        res.status(200).json({
            success: true,
            message: "Staff member updated successfully",
            staffMember
        });
    } catch (error) {
        res.status(500).json({ 
            success: false, 
            message: error.message 
        });
    }
};
