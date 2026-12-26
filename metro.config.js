// Learn more https://docs.expo.dev/guides/customizing-metro
const { getDefaultConfig } = require("expo/metro-config");
const path = require("path");

const config = getDefaultConfig(__dirname);

// "react-native-size-matters" → our capped version (src/lib/sizeMatters.ts),
// so tablets don't blow every size up
const sizeMatters = path.resolve(__dirname, "src/lib/sizeMatters.ts");
const upstream = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === "react-native-size-matters") {
    return { type: "sourceFile", filePath: sizeMatters };
  }
  return upstream ? upstream(context, moduleName, platform) : context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
