module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    // react-native-worklets/plugin remplace l'ancien reanimated/plugin (Reanimated 4).
    // Il doit imperativement rester le dernier plugin de la liste.
    plugins: ['react-native-worklets/plugin'],
  };
};
