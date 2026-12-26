const { withEntitlementsPlist } = require('expo/config-plugins');

/**
 * Removes the aps-environment Push Notifications entitlement that
 * expo-notifications auto-injects during iOS prebuild. Save My Plants only
 * schedules local care/follow-up reminders, so APNs push capability is not needed
 * and keeping it unset avoids iOS App Store provisioning rejections.
 */
module.exports = function withLocalNotificationsOnly(config) {
  return withEntitlementsPlist(config, (cfg) => {
    delete cfg.modResults['aps-environment'];
    return cfg;
  });
};
