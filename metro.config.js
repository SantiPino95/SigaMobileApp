const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// expo-sqlite usa un archivo .wasm en su implementación web.
config.resolver.assetExts.push('wasm');

module.exports = config;
