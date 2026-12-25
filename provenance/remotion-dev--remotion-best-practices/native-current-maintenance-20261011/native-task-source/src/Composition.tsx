import React from "react";
import { AbsoluteFill, interpolate, Series, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Audio, Video } from "@remotion/media";
import { BasicCaptions } from "./basic-captions";

const EvidenceLabel: React.FC<{name: string; note: string}> = ({name, note}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return <AbsoluteFill style={{padding: "68px 80px", fontFamily: "Arial, sans-serif", color: "#f3f6ff"}}>
    <div style={{fontSize: 19, letterSpacing: 5, color: "#aac1e5"}}>COMPLETE SKILLS · REAL NATIVE OUTPUT</div>
    <div style={{marginTop: 28, fontSize: 68, fontWeight: 700, lineHeight: 1.06, letterSpacing: -2}}>One clip.<br/>One shared clock.</div>
    <div style={{marginTop: 26, fontSize: 27, color: "#c8d9f4"}}>{name}</div>
    <div style={{position: "absolute", left: 80, bottom: 44, fontSize: 18, color: "#a2b9dc"}}>{note}</div>
    <div style={{position: "absolute", right: 80, bottom: 44, fontFamily: "monospace", fontSize: 18, color: "#a2b9dc"}}>source frame {frame.toFixed(0)} · {(frame / fps).toFixed(2)} s</div>
  </AbsoluteFill>;
};

export const CaptionsStayTogether: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return <AbsoluteFill style={{backgroundColor: "#111e34"}}>
    <Series>
      <Series.Sequence name="Trimmed and accelerated clip" trimBefore={4 * fps} durationInFrames={2 * fps} playbackRate={2} premountFor={fps}>
        <Video name="Opening footage" src={staticFile("opening.mp4")} muted premountFor={fps} objectFit="cover" style={{width: "100%", height: "100%"}} />
        <EvidenceLabel name="01 / TRIM 4 s · PLAY 2×" note="Video, subtitles and overlays share timing once." />
        <BasicCaptions name="Opening captions" premountFor={fps} width={1000} style={{position: "absolute", bottom: 145, translate: "140px 0px"}} captions={[
          {text: "Clips and captions", startMs: 4000, endMs: 4500, timestampMs: 4250, confidence: null, pageBreakAfter: true},
          {text: "move together.", startMs: 4500, endMs: 6000, timestampMs: 5000, confidence: null},
        ]} />
      </Series.Sequence>
      <Series.Sequence name="Consecutive independent clip" trimBefore={2 * fps} durationInFrames={3 * fps} premountFor={fps}>
        <Video name="Next footage" src={staticFile("next.mp4")} muted premountFor={fps} objectFit="cover" style={{width: "100%", height: "100%"}} />
        <EvidenceLabel name="02 / TRIM 2 s · PLAY 1×" note="Each clip keeps its own original-source caption array." />
        <BasicCaptions name="Next captions" premountFor={fps} width={1000} style={{position: "absolute", bottom: 145, translate: "140px 0px"}} captions={[
          {text: "No caption drift.", startMs: 2000, endMs: 3200, timestampMs: 2600, confidence: null, pageBreakAfter: true},
          {text: "Complete sources. Useful results.", startMs: 3200, endMs: 5000, timestampMs: 4000, confidence: null},
        ]} />
      </Series.Sequence>
    </Series>
    <Audio name="Local evaluation tone" src={staticFile("tone.wav")} volume={interpolate(frame, [0, 15, 105, 119], [0, 0.06, 0.06, 0], {extrapolateLeft: "clamp", extrapolateRight: "clamp"})} />
  </AbsoluteFill>;
};
