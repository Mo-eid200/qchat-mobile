import React from "react";
import Svg, { Path } from "react-native-svg";

// أيقونة بابل شات وجواها علامة + بدل الخطوط المعتادة -- زي زرار
// "محادثة جديدة" في تطبيقات الذكاء الاصطناعي المعروفة.
export default function NewChatIcon({
  size = 20,
  color = "#e5e5e7",
}: {
  size?: number;
  color?: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M4 5.5C4 4.67157 4.67157 4 5.5 4H18.5C19.3284 4 20 4.67157 20 5.5V14.5C20 15.3284 19.3284 16 18.5 16H9L5.5 19V16H5.5C4.67157 16 4 15.3284 4 14.5V5.5Z"
        stroke={color}
        strokeWidth={1.7}
        strokeLinejoin="round"
      />
      <Path
        d="M12 7.5V12.5M9.5 10H14.5"
        stroke={color}
        strokeWidth={1.7}
        strokeLinecap="round"
      />
    </Svg>
  );
}
