import { useVideoConfig } from "remotion";
import { Chapter } from "./Chapter";

export const SkillsEvaluation = () => {
  const { fps } = useVideoConfig();

  return (
    <>
      <Chapter
        name="Complete sources"
        durationInFrames={3 * fps}
        premountFor={fps}
        title="Complete sources."
        subtitle="完整原版与完整参考"
        number="01 / 03"
      />
      <Chapter
        name="Native consumers"
        from={3 * fps}
        durationInFrames={3 * fps}
        premountFor={fps}
        title="Native consumers."
        subtitle="各 Agent 原生读取与约束"
        number="02 / 03"
      />
      <Chapter
        name="Useful outcomes"
        from={6 * fps}
        durationInFrames={3 * fps}
        premountFor={fps}
        title="Useful outcomes."
        subtitle="用真实任务检验能力"
        number="03 / 03"
      />
    </>
  );
};
