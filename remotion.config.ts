import { Config } from "@remotion/cli/config";

Config.setChromiumOpenGlRenderer("angle");
Config.setVideoImageFormat("jpeg");
Config.setConcurrency(4);
// the storybook scenes are slow to draw their first frame
Config.setDelayRenderTimeoutInMilliseconds(240000);
