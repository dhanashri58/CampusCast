const userService = require('../services/userService');

async function getUsers(req, res, next) {
  try {
    const users = await userService.fetchUsers(req.query);
    return res.status(200).json({
      success: true,
      count: users.length,
      users
    });
  } catch (error) {
    next(error);
  }
}

async function getOnlineUsers(req, res, next) {
  try {
    const onlineUsers = await userService.fetchOnlineUsers();
    return res.status(200).json({
      success: true,
      count: onlineUsers.length,
      onlineUsers
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getUsers,
  getOnlineUsers
};
