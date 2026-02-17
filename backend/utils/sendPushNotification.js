const User = require('../models/User');

/**
 * Envoie une notification push via Expo Push API
 * @param {string} userId - ID de l'utilisateur cible
 * @param {string} title - Titre de la notification
 * @param {string} body - Corps du message
 * @param {object} data - Données supplémentaires
 */
async function sendPushNotification(userId, title, body, data = {}) {
  try {
    const user = await User.findById(userId).select('pushToken');
    if (!user?.pushToken) return;

    const message = {
      to: user.pushToken,
      sound: 'default',
      title,
      body,
      data,
    };

    await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(message),
    });
  } catch (err) {
    console.log('Push notification error:', err.message);
  }
}

/**
 * Envoie une notification à plusieurs utilisateurs
 */
async function sendPushToMany(userIds, title, body, data = {}) {
  const users = await User.find({ _id: { $in: userIds }, pushToken: { $ne: null } }).select('pushToken');
  if (!users.length) return;

  const messages = users.map((u) => ({
    to: u.pushToken,
    sound: 'default',
    title,
    body,
    data,
  }));

  try {
    await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(messages),
    });
  } catch (err) {
    console.log('Push notification error:', err.message);
  }
}

module.exports = { sendPushNotification, sendPushToMany };
