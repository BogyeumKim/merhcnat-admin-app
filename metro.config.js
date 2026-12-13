// Sentry Metro 설정(릴리스 번들에 Debug ID를 넣어 소스맵과 짝짓는다). https://docs.sentry.io/platforms/react-native/manual-setup/expo/
const { getSentryExpoConfig } = require('@sentry/react-native/metro');

module.exports = getSentryExpoConfig(__dirname);
