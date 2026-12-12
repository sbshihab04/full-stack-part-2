// middleware/notFoundHandler.js – registered after all routes in app.js.
// If no route matched the request, Express ends up here -> 404 JSON.
export default function notFoundHandler(req, res) {
  res.status(404).json({
    error: {
      code: "ROUTE_NOT_FOUND",
      message: "The requested route does not exist",
    },
  });
}
