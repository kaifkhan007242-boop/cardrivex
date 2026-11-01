// Global Error Handling Middleware
export const errorHandler = (err, req, res, next) => {
  console.error('[API Error]', err.stack || err.message);

  const statusCode = err.statusCode || 500;
  return res.status(statusCode).json({
    success: false,
    error: err.message || 'Internal Server Error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
};

// 404 Not Found Middleware
export const notFoundHandler = (req, res) => {
  return res.status(404).json({
    success: false,
    error: `Cannot ${req.method} ${req.originalUrl}`
  });
};

