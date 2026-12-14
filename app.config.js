/**
 * app.json plus the Google Maps native SDK key, read from the environment
 * (.env.local locally, EAS secrets in the cloud) so it never lands in git.
 * The Maps SDK for iOS/Android draws the map screen; Routes and Places stay
 * plain HTTPS calls with the same key.
 */
module.exports = ({ config }) => {
  const key = process.env.EXPO_PUBLIC_GOOGLE_MAPS_KEY;
  return {
    ...config,
    plugins: [
      ...(config.plugins ?? []),
      ['react-native-maps', { iosGoogleMapsApiKey: key, androidGoogleMapsApiKey: key }],
    ],
  };
};
