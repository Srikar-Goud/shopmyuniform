export function notFound(req, res) {
  res.status(404).json({ message: "Route not found" });
}

export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);
  if (err.code === 11000 || err.name === "VersionError") {
    return res.status(409).json({ message: "Data conflict. Refresh and try again." });
  }
  if (err.type === "entity.too.large") return res.status(413).json({ message: "Request too large" });
  if (["ValidationError", "CastError"].includes(err.name) || err.type === "entity.parse.failed") {
    return res.status(400).json({ message: "Invalid request data" });
  }
  if (err.expose && [400, 409].includes(err.status)) {
    return res.status(err.status).json({ message: err.message });
  }
  console.error(res.get("X-Request-ID"), req.method, err.name, err.code);
  res.status(500).json({ message: "Internal server error" });
}
