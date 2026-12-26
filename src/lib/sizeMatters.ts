// The app's sizing helpers (used through the "react-native-size-matters" name,
// see metro.config.js). Same math as the library on phones; on tablets and
// unusually tall screens the growth is capped, so text and buttons stay
// phone-sized instead of growing 60%+ on an iPad or Android tablet.
import { Dimensions } from "react-native";

const { width, height } = Dimensions.get("window");
const [shortSide, longSide] = width < height ? [width, height] : [height, width];

const BASE_WIDTH = 350;
const BASE_HEIGHT = 680;
// past a large phone (≈430 wide, ≈930 tall) nothing grows any further
const short = Math.min(shortSide, 440);
const long = Math.min(longSide, 940);

export const scale = (size: number) => (short / BASE_WIDTH) * size;
export const verticalScale = (size: number) => (long / BASE_HEIGHT) * size;
export const moderateScale = (size: number, factor = 0.5) => size + (scale(size) - size) * factor;
export const moderateVerticalScale = (size: number, factor = 0.5) => size + (verticalScale(size) - size) * factor;

export const s = scale;
export const vs = verticalScale;
export const ms = moderateScale;
export const mvs = moderateVerticalScale;
