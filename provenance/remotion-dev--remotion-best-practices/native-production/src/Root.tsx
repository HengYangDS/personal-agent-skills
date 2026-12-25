import { Composition, Folder } from "remotion";
import { Chapter } from "./Chapter";
import { SkillsEvaluation } from "./Composition";

export const RemotionRoot = () => (
  <>
    <Composition
      id="SkillsEvaluation"
      component={SkillsEvaluation}
      durationInFrames={270}
      fps={30}
      width={1920}
      height={1080}
    />
    <Folder name="Scenes">
      <Composition
        id="Chapter"
        component={Chapter}
        durationInFrames={90}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{
          title: "Complete sources.",
          subtitle: "完整原版与完整参考",
          number: "01 / 03",
        }}
      />
    </Folder>
  </>
);
