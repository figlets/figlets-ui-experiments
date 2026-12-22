// @figlets/lib1/core: shared time (clock), selection and settings stores with React hooks, and lazy data
// Resources (events, intervals, series, chunked series, multi-channel signals).
export { Clock, Ticker, fmtTime, type FrameContext, type ClockListener } from "./clock";
export { FigletsProvider, useClock, useTicker, useClockState, useTime, useClockFrame, useResource, useTheme } from "./react";
export { createStore, useStore, createSelection, type Store, type Selection } from "./store";
export { Settings, useSettings, type SettingSpec } from "./settings";
export {
  Resource, Events, Intervals, Series, ChunkedSeries, ChunkedChannels, bisectLeft, bisectRight,
  type LoadState, type LoadStatus,
} from "./data/tracks";
export { PALETTE, palette, categoricalColor, divergingRgb, sequentialRgb, rgbCss, parseRgb, toward } from "./colors";
export { THEMES, tok, tokA, tokFont, withAlpha, stageGrid, getTheme, setTheme, onTheme, installTheme, themeCss, type ThemeName, type Tokens } from "./theme";
export { BatchRun, SkipJob, StoppedError, fmtDuration, fmtBytes, errText, type BatchJob, type JobStage, type JobStatus, type JobContext, type JobOutcome, type StageHandle, type LogEntry, type LogLevel, type BatchStatus } from "./batch";
export { countNet, netStats, countedFetch, type NetCount, type NetStats } from "./net";
