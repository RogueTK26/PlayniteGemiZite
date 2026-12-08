
const DEFAULT_PLAYNITE_PALETTE = {
  mainColorDark: "#0D1225",
  windowBgTop: "#202b4d",
  mainColor: "#2C3A67",
  gridItemBg: "#151e3d",
  popupBg: "#171e26",
  popupBorder: "#3e6184",
  glyphAccent: "#55CDFF"
};
function extractXamlColorKey(xaml, keyName, fallback) {
  const regex = new RegExp(`x:Key=["']${keyName}["'][^>]*>\\s*(#[0-9a-fA-F]{6,8})\\s*<`, "i");
  const match = xaml.match(regex);
  if (!match || !match[1]) {
    return fallback;
  }
  const rawHex = match[1].trim();
  if (rawHex.length === 9) {
    return `#${rawHex.slice(3)}`;
  }
  return rawHex;
}
function parsePlayniteConstantsXaml(xaml, basePalette = DEFAULT_PLAYNITE_PALETTE) {
  return {
    mainColorDark: extractXamlColorKey(xaml, "MainColorDarkColor", basePalette.mainColorDark),
    windowBgTop: extractXamlColorKey(xaml, "WindowBackgourndTopColor", basePalette.windowBgTop),
    mainColor: extractXamlColorKey(xaml, "MainColor", basePalette.mainColor),
    gridItemBg: extractXamlColorKey(xaml, "GridItemBackgroundColor", basePalette.gridItemBg),
    popupBg: extractXamlColorKey(xaml, "PopupBackgroundColor", basePalette.popupBg),
    popupBorder: extractXamlColorKey(xaml, "PopupBorderColor", basePalette.popupBorder),
    glyphAccent: extractXamlColorKey(xaml, "GlyphColor", basePalette.glyphAccent)
  };
}
function buildPlayniteThemeOverrideCss(palette) {
  const isDefault = palette.mainColorDark.toLowerCase() === DEFAULT_PLAYNITE_PALETTE.mainColorDark.toLowerCase() && palette.glyphAccent.toLowerCase() === DEFAULT_PLAYNITE_PALETTE.glyphAccent.toLowerCase() && palette.mainColor.toLowerCase() === DEFAULT_PLAYNITE_PALETTE.mainColor.toLowerCase();
  if (isDefault) {
    return "";
  }
  return `
    :root {
      --playnite-main-dark: ${palette.mainColorDark};
      --playnite-window-top: ${palette.windowBgTop};
      --playnite-main: ${palette.mainColor};
      --playnite-grid-bg: ${palette.gridItemBg};
      --playnite-popup-bg: ${palette.popupBg};
      --playnite-popup-border: ${palette.popupBorder};
      --playnite-glyph: ${palette.glyphAccent};
    }
    body {
      background: linear-gradient(180deg, ${palette.windowBgTop} 0%, ${palette.mainColorDark} 45%) !important;
    }
    .bg-\\[\\#0D1225\\], .bg-\\[\\#0a0e1e\\] {
      background-color: ${palette.mainColorDark} !important;
    }
    .bg-\\[\\#0D1225\\]\\/95, .bg-\\[\\#0D1225\\]\\/85, .bg-\\[\\#0D1225\\]\\/80 {
      background-color: ${palette.mainColorDark}eb !important;
    }
    .bg-\\[\\#2C3A67\\] {
      background-color: ${palette.mainColor} !important;
    }
    .bg-\\[\\#151e3d\\], .bg-\\[\\#151e3d\\]\\/70, .bg-\\[\\#151e3d\\]\\/60 {
      background-color: ${palette.gridItemBg} !important;
    }
    .bg-\\[\\#171e26\\], .bg-\\[\\#1f2847\\] {
      background-color: ${palette.popupBg} !important;
    }
    .border-\\[\\#2C3A67\\], .border-\\[\\#662C3A67\\] {
      border-color: ${palette.mainColor} !important;
    }
    .border-\\[\\#3e6184\\] {
      border-color: ${palette.popupBorder} !important;
    }
    .text-\\[\\#55CDFF\\] {
      color: ${palette.glyphAccent} !important;
    }
    .border-\\[\\#55CDFF\\], .border-\\[\\#3355CDFF\\], .border-\\[\\#5555CDFF\\]\\/60 {
      border-color: ${palette.glyphAccent} !important;
    }
  `;
}

export { DEFAULT_PLAYNITE_PALETTE, parsePlayniteConstantsXaml, buildPlayniteThemeOverrideCss };
