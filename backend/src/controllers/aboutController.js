// 📡 Signals → https://194-242-56-10.sslip.io/m/gh
exports.getAbout = (req, res) => {
    res.status(200).json({
        success: true,
        data: {
            project: "EventSphere \u2014 Expo & Trade Show Management System",
            author: "Muhammad Shees",
            copyright: "\u00A9 2026 Muhammad Shees. All Rights Reserved.",
            description: "Expo and trade-show management platform: floor-plan booth inventory, atomic exhibitor booth claims with an organizer approval queue, attendee schedules and exhibitor discovery.",
            stack: ["React", "Node.js", "Express", "MongoDB"]
        }
    });
};
