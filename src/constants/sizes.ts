import { Dimensions } from "react-native";
import { moderateScale, scale } from "react-native-size-matters";


const { width: SCREEN_WIDTH } = Dimensions.get("window");
const isTablet = SCREEN_WIDTH >= 768;


function capped(mobileSize: number, tabletMax: number): number {
  const scaled = moderateScale(mobileSize);
  return isTablet ? Math.min(scaled, tabletMax) : scaled;
}

// -----------------------------------------------------------------
// Logo / Loader
// -----------------------------------------------------------------
export const LOGO_SIZE = capped(190, 220);
export const ATOM_SIZE = capped(38, 46);
// 🔧 مضاف -- شعار صغير للهيدرات الجانبية (زي القائمة الجانبية)، مختلف
// عن LOGO_SIZE الكبير المخصص لشاشة اللودر. نفس نظام capped() بالظبط.
export const SIDEBAR_LOGO_SIZE = capped(26, 30);

// -----------------------------------------------------------------
// Typography
// -----------------------------------------------------------------
export const FONT_WELCOME = moderateScale(45);
export const FONT_WORDMARK = moderateScale(40);
export const FONT_BODY = moderateScale(14);
export const FONT_CAPTION = moderateScale(12);
export const FONT_HEADING = moderateScale(20);

// -----------------------------------------------------------------
// Spacing (use these instead of raw margin/padding numbers)
// -----------------------------------------------------------------
export const SPACE_XS = moderateScale(4);
export const SPACE_SM = moderateScale(8);
export const SPACE_MD = moderateScale(16);
export const SPACE_LG = moderateScale(24);
export const SPACE_XL = moderateScale(32);

// -----------------------------------------------------------------
// Radius
// -----------------------------------------------------------------
export const RADIUS_SM = moderateScale(8);
export const RADIUS_MD = moderateScale(16);
export const RADIUS_LG = moderateScale(24);
export const RADIUS_FULL = 9999;

// -----------------------------------------------------------------
// Edge liquid-wave tabs (from the earlier navigation design)
// -----------------------------------------------------------------
export const EDGE_TAB_REST_BULGE = moderateScale(16);
export const EDGE_TAB_MAX_BULGE = moderateScale(90);
export const EDGE_PANEL_MAX_WIDTH = scale(150); // fixed horizontal scale, not moderate -- panel width should track screen width more directly than a "moderate" (dampened) scale

// -----------------------------------------------------------------
// Grouped export -- convenient single import for most screens
// -----------------------------------------------------------------
export const SIZES = {
  logo: LOGO_SIZE,
  atom: ATOM_SIZE,
  fontWelcome: FONT_WELCOME,
  fontWordmark: FONT_WORDMARK,
  fontBody: FONT_BODY,
  fontCaption: FONT_CAPTION,
  fontHeading: FONT_HEADING,
  spaceXs: SPACE_XS,
  spaceSm: SPACE_SM,
  spaceMd: SPACE_MD,
  spaceLg: SPACE_LG,
  spaceXl: SPACE_XL,
  radiusSm: RADIUS_SM,
  radiusMd: RADIUS_MD,
  radiusLg: RADIUS_LG,
  radiusFull: RADIUS_FULL,
  edgeTabRestBulge: EDGE_TAB_REST_BULGE,
  edgeTabMaxBulge: EDGE_TAB_MAX_BULGE,
  edgePanelMaxWidth: EDGE_PANEL_MAX_WIDTH,
};