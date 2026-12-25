import React from "react";
import {Composition, registerRoot} from "remotion";
import {CaptionsStayTogether} from "./Composition";
const Root: React.FC = () => <Composition id="CaptionsStayTogether" component={CaptionsStayTogether} durationInFrames={120} fps={30} width={1280} height={720} />;
registerRoot(Root);
