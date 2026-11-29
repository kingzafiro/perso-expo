const fs = require("fs");
const path = require("path");
const {
  withDangerousMod,
  withXcodeProject,
} = require("expo/config-plugins");

const ALTERNATE_ICONS = [
  { name: "PersoObsidian", file: "assets/icons/icon-obsidian.png" },
  { name: "PersoChristmas", file: "assets/icons/icon-christmas.png" },
  { name: "PersoPearl", file: "assets/icons/icon-pearl.png" },
  { name: "PersoMidnight", file: "assets/icons/icon-midnight.png" },
  { name: "PersoGold", file: "assets/icons/icon-gold.png" },
  { name: "PersoEmerald", file: "assets/icons/icon-emerald.png" },
  { name: "PersoAmethyst", file: "assets/icons/icon-amethyst.png" },
  { name: "PersoTitanium", file: "assets/icons/icon-titanium.png" },
];

function writeAppIconSet(xcassetsDir, iconName, srcPngPath) {
  const setDir = path.join(xcassetsDir, `${iconName}.appiconset`);
  fs.mkdirSync(setDir, { recursive: true });
  const targetPng = `${iconName}-1024.png`;
  fs.copyFileSync(srcPngPath, path.join(setDir, targetPng));

  const contents = {
    images: [
      {
        filename: targetPng,
        idiom: "universal",
        platform: "ios",
        size: "1024x1024",
      },
    ],
    info: {
      author: "xcode",
      version: 1,
    },
  };

  fs.writeFileSync(
    path.join(setDir, "Contents.json"),
    JSON.stringify(contents, null, 2) + "\n",
  );
}

function withAlternateAppIcons(config) {
  config = withDangerousMod(config, [
    "ios",
    async (modConfig) => {
      const projectRoot = modConfig.modRequest.projectRoot;
      const appName = modConfig.modRequest.projectName || "perso";
      const xcassetsDir = path.join(
        modConfig.modRequest.platformProjectRoot,
        appName,
        "Images.xcassets",
      );

      if (fs.existsSync(xcassetsDir)) {
        for (const icon of ALTERNATE_ICONS) {
          const srcPath = path.join(projectRoot, icon.file);
          if (fs.existsSync(srcPath)) {
            writeAppIconSet(xcassetsDir, icon.name, srcPath);
          }
        }
      }

      return modConfig;
    },
  ]);

  config = withXcodeProject(config, (modConfig) => {
    const xcodeProject = modConfig.modResults;
    const configurations = xcodeProject.pbxXCBuildConfigurationSection();
    for (const key of Object.keys(configurations)) {
      const cfg = configurations[key];
      if (
        cfg &&
        typeof cfg === "object" &&
        cfg.buildSettings &&
        cfg.buildSettings.INFOPLIST_FILE
      ) {
        cfg.buildSettings.ASSETCATALOG_COMPILER_INCLUDE_ALL_APPICON_ASSETS =
          "YES";
      }
    }
    return modConfig;
  });

  return config;
}

module.exports = withAlternateAppIcons;
