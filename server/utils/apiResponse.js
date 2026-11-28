/**
 * Standardized API Response Utilities
 */

export const sendSuccess = (res, data = null, message = 'Success', statusCode = 200) => {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
  });
};

export const sendError = (res, message = 'An error occurred', statusCode = 500, errors = null) => {
  const response = {
    success: false,
    error: message,
  };

  if (errors) {
    response.details = errors;
  }

  return res.status(statusCode).json(response);
};

export default {
  sendSuccess,
  sendError,
};
