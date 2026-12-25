import type React from "react";
import {
  AbsoluteFill,
  Easing,
  Interactive,
  interpolate,
  type InteractivitySchema,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

type ChapterProps = {
  readonly title: string;
  readonly subtitle: string;
  readonly number: string;
  readonly style?: React.CSSProperties;
};

const ChapterInner: React.FC<ChapterProps> = ({
  title,
  subtitle,
  number,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#f4f1e9",
        color: "#202a29",
        fontFamily: '"Helvetica Neue", "PingFang SC", Arial, sans-serif',
        ...style,
      }}
    >
      <Interactive.Div
        name="Edition label"
        premountFor={fps}
        style={{
          position: "absolute",
          left: 160,
          top: 132,
          fontSize: 28,
          letterSpacing: 5,
          color: "#666c63",
        }}
      >
        SKILLS / LOCAL PRODUCTION EVALUATION
      </Interactive.Div>
      <Interactive.Div
        name="Chapter number"
        premountFor={fps}
        style={{
          position: "absolute",
          right: 160,
          top: 116,
          fontSize: 44,
          fontWeight: 400,
          color: "#9b493c",
        }}
      >
        {number}
      </Interactive.Div>
      <Interactive.Div
        name="Headline"
        premountFor={fps}
        style={{
          position: "absolute",
          left: 160,
          right: 160,
          top: 310,
          fontSize: 144,
          fontWeight: 500,
          lineHeight: 1.05,
          letterSpacing: -6,
          opacity: interpolate(frame, [0, 0.4 * fps], [0.82, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          translate: interpolate(
            frame,
            [0, 0.4 * fps],
            ["0px 18px", "0px 0px"],
            {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: Easing.bezier(0.16, 1, 0.3, 1),
            },
          ),
        }}
      >
        {title}
      </Interactive.Div>
      <Interactive.Div
        name="Bilingual supporting text"
        premountFor={fps}
        style={{
          position: "absolute",
          left: 166,
          right: 160,
          top: 560,
          fontSize: 66,
          lineHeight: 1.5,
          fontWeight: 400,
          color: "#60675f",
          opacity: interpolate(frame, [0, 0.5 * fps], [0.82, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      >
        {subtitle}
      </Interactive.Div>
      <Interactive.Div
        name="Editorial accent"
        premountFor={fps}
        style={{
          position: "absolute",
          left: 166,
          top: 742,
          width: 98,
          height: 6,
          backgroundColor: "#9b493c",
        }}
      />
      <Interactive.Div
        name="Truthful evaluation scope"
        premountFor={fps}
        style={{
          position: "absolute",
          left: 166,
          bottom: 136,
          fontSize: 26,
          letterSpacing: 1,
          color: "#72776d",
        }}
      >
        LOCAL RENDER ONLY · NO COMPANY-PRODUCTION LICENSE CLAIM
      </Interactive.Div>
    </AbsoluteFill>
  );
};

const chapterSchema = {
  title: {
    type: "text-content",
    default: "Complete sources.",
    description: "Headline",
  },
  subtitle: {
    type: "text-content",
    default: "完整原版与完整参考",
    description: "Bilingual supporting text",
  },
  number: {
    type: "text-content",
    default: "01 / 03",
    description: "Chapter number",
  },
} as const satisfies InteractivitySchema;

export const Chapter = Interactive.withSchema({
  Component: ChapterInner,
  componentName: "<Chapter>",
  schema: chapterSchema,
  wrapInSequence: true,
});
