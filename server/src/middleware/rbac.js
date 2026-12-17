const ROLE_ALIASES = {
  SUPER_ADMIN: 'ADMIN',
  SHOP: 'SHOWROOM',
  MASTER: 'MASTER_CUTTER',
  DELIVERY_BOY: 'DELIVERY'
};

export const normalizeRole = (role) => ROLE_ALIASES[role] || role;

export const requireRole = (roles) => {
  return (req, res, next) => {
    const userRole = normalizeRole(req.user?.role);
    const allowed = roles.map(normalizeRole);
    if (!req.user || !allowed.includes(userRole)) {
      return res.status(403).json({
        success: false,
        message: `Forbidden: Role '${req.user?.role}' is not authorized to access this resource`
      });
    }
    next();
  };
};

export const requireSuperAdmin = (req, res, next) => {
  const userRole = normalizeRole(req.user?.role);
  if (!req.user || userRole !== 'ADMIN' || !req.user.isSuperAdmin) {
    return res.status(403).json({
      success: false,
      message: 'Forbidden: Super Admin access required'
    });
  }
  next();
};
