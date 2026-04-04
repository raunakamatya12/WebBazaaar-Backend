// middlewares/roleBasedAuth.js
function roleBasedAuth(requiredRoles) {
  return (req, res, next) => {
    // Check if user exists (should be set by auth middleware)
    if (!req.user) {
      return res.status(401).json({ message: "User not authenticated." });
    }

    console.log("Required roles:", requiredRoles); // Debug log
    console.log("User roles:", req.user.roles); // Debug log

    // Check if user has roles array
    if (!req.user.roles || !Array.isArray(req.user.roles)) {
      return res
        .status(403)
        .json({ message: "Access denied. No roles assigned." });
    }

    // Convert single role to array for consistent handling
    const allowedRoles = Array.isArray(requiredRoles) ? requiredRoles : [requiredRoles];

    // Check if user has any of the required roles
    const hasRequiredRole = req.user.roles.some((role) => 
      allowedRoles.includes(role)
    );

    if (!hasRequiredRole) {
      return res.status(403).json({
        message: `Access denied. Required roles: ${allowedRoles.join(", ")}. User roles: ${req.user.roles.join(", ")}`,
      });
    }

    next();
  };
}

export default roleBasedAuth;
