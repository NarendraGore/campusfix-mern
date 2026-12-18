export function getApiError(error) {
  const response = error?.response;

  if (!response) {
    return {
      message: 'Unable to reach the server. Please check your connection and try again.',
      fieldErrors: {},
    };
  }

  const { message, errors } = response.data || {};

  return {
    message: message || 'Something went wrong. Please try again.',
    fieldErrors: errors || {},
  };
}
