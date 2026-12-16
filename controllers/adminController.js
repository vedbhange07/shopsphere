
const getAdminDashboard = async (req, res) => {
    try {
        res.status(200).json({
            success: true,
            message: "Welcome to the ShopSphere Admin Dashboard",
            admin: {
                id: req.user._id,
                name: req.user.name,
                email: req.user.email,
                role: req.user.role
            }
        });

    } catch (error) {
        console.error("Admin Dashboard Error:", error.message);

        res.status(500).json({
            success: false,
            message: "Unable to load admin dashboard"
        });
    }
};

module.exports = {
    getAdminDashboard
};
