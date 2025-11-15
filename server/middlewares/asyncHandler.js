export const asyncHandler = (theFunction) => (req, res, next) => {
  console.log(`AsyncHandler: ${req.method} ${req.path}`);
  Promise.resolve(theFunction(req, res, next)).catch((error) => {
    console.error('AsyncHandler error:', error);
    next(error);
  });
};
