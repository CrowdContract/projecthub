export const generateToken = (user, statusCode, message, res) => {
  const token = user.generateToken();

  const cookieOptions = {
    expires: new Date(Date.now() + process.env.COOKIE_EXPIRE * 24 * 60 * 60 * 1000),
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    secure: process.env.NODE_ENV === 'production'
  };

  res
    .status(statusCode)
    .cookie("token", token, cookieOptions)
    .json({
        success: true,
        user,
        message,
        token,
    });
};