// The auditory-cortex study view (@figlets/lib1/study's StudyPage). All units are in auditory cortex (no
// locations in the files), so there's no brain view; the study's questions are how many units pass
// each test, and how that varies between sessions (e.g. frequency tuning at low, middle and high arousal).
import { StudyPage } from "@figlets/lib1/study";
import { tok } from "@figlets/lib1/core";
import { AC_STUDY } from "./study";
import { AROUSAL_COLORS } from "./analysis";

export function StudyApp() {
  return (
    <StudyPage config={AC_STUDY} unitsNote="Units (every sorted unit)"
      testColors={{ evoked: tok("accent"), tuning: tok("data-5"), "tuning-low": AROUSAL_COLORS.low, "tuning-mid": AROUSAL_COLORS.mid, "tuning-high": AROUSAL_COLORS.high, arousal: tok("data-2"), "arousal-spont": tok("data-8"), running: tok("good"), "running-spont": tok("data-7") }}
      defaultSplit={{ evoked: "freq", tuning: "freq", "tuning-low": "freq", "tuning-mid": "freq", "tuning-high": "freq", arousal: "pupil", "arousal-spont": "pupil", running: "running", "running-spont": "running" }}
      about={<>Per-unit tests on each tone's firing 0–50 ms after it (or the 200 ms before it): tone-evoked (against the 50 ms just before it, signed-rank), frequency tuning across the five frequencies (Kruskal–Wallis), on all tones and within each third of the pupil, and high vs low arousal and running vs still (Mann–Whitney). The paper (Papadopoulos et al. 2024) finds tones best told apart at middle arousal with population decoding; the Population tab tests it the same way, with a decoder per session and arousal level (each session a line from low to high arousal), with a second decoder on the still tones only to separate arousal from running, and the three "Tuning" fractions are a per-unit view of it. Arousal and running go together (running dilates the pupil), and these tests don't separate them.</>} />
  );
}
