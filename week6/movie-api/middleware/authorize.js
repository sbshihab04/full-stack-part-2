// middleware/authorize.js – "Are you ALLOWED to do this?"
// authorize("admin") RETURNS a middleware function. It must run after
// authenticate, because it reads the role from req.user.
// Logged in but wrong role -> 403 Forbidden.
export default function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      // authenticate was not run before this middleware
      return res.status(401).json({
        error: { code: "AUTHENTICATION_REQUIRED", message: "A Bearer token is required" },
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: {
          code: "FORBIDDEN",
          message: `This operation requires role: ${allowedRoles.join(" or ")}`,
        },
      });
    }

    next(); // the role is allowed
  };
}
