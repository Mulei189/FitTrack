export const roleMiddleware = (roles = []) => {
    return (req, res, next) => {
        try {
            if (!req.user || !roles.includes(req.user.role)) {
                return res.status(403).json({ message: "Access denied!" });
            }
            next();
        } catch (error) {
            next(error);
        }
    };
};
