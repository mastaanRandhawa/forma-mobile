/**
 * Reflex — wait for the pad to turn green, then tap. Five clean rounds; a tap
 * before green (or faster than a human can react) is a false start, and a tap
 * far too late is a miss; both re-run the round. Score is the
 * average reaction time in milliseconds (lower is better). ~20 seconds.
 */
import { useEffect, useRef, useState } from "react";
import { Pressable, View } from "react-native";
import * as Haptics from "expo-haptics";
import { useTheme } from "@/theme/theme-provider";
import { colors, radius } from "@/theme/tokens";
import { Label, Num, Text } from "@/components/ui/text";
import type { GameProps } from "./host";

const ROUNDS = 5;
/** below this the tap was a guess; above the other, attention was elsewhere */
const MIN_MS = 100;
const MAX_MS = 2000;
/** ignore a stray second tap right after a result */
const SETTLE_MS = 350;
type Phase = "ready" | "wait" | "go" | "hit" | "early" | "slow";

export function Reflex({ onDone, paused }: GameProps) {
  useTheme();
  const [phase, setPhaseState] = useState<Phase>("ready");
  // read by tap(): two taps can land before a re-render
  const phaseRef = useRef<Phase>("ready");
  const settledAt = useRef(0);
  const setPhase = (p: Phase) => {
    phaseRef.current = p;
    settledAt.current = performance.now();
    setPhaseState(p);
  };
  const [times, setTimes] = useState<number[]>([]);
  const [falseStarts, setFalseStarts] = useState(0);
  const goAt = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clear = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };
  useEffect(() => clear, []);

  // pausing mid-round abandons that round, not the run
  useEffect(() => {
    if (paused && (phaseRef.current === "wait" || phaseRef.current === "go")) {
      clear();
      setPhase("ready");
    }
  }, [paused]);

  const arm = () => {
    clear();
    setPhase("wait");
    timer.current = setTimeout(() => {
      goAt.current = performance.now();
      setPhase("go");
    }, 1200 + Math.random() * 2300);
  };

  const tap = () => {
    if (paused) return;
    const phase = phaseRef.current;
    if (phase === "hit" || phase === "early" || phase === "slow") return performance.now() - settledAt.current < SETTLE_MS ? undefined : arm();
    if (phase === "ready") return arm();
    if (phase === "wait") {
      clear();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      setFalseStarts((n) => n + 1);
      return setPhase("early");
    }
    const ms = Math.round(performance.now() - goAt.current);
    if (ms < MIN_MS || ms > MAX_MS) {
      if (ms < MIN_MS) setFalseStarts((n) => n + 1);
      return setPhase(ms < MIN_MS ? "early" : "slow");
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    const next = [...times, ms];
    setTimes(next);
    if (next.length < ROUNDS) return setPhase("hit");
    const avg = Math.round(next.reduce((s, t) => s + t, 0) / next.length);
    onDone(avg, `Rounds: ${next.join(" · ")} ms${falseStarts ? ` · ${falseStarts} false start${falseStarts > 1 ? "s" : ""}` : ""}`);
  };

  const avg = times.length ? Math.round(times.reduce((s, t) => s + t, 0) / times.length) : 0;
  const last = times[times.length - 1];
  const pad: Record<Phase, { bg: string; title: string; sub: string; ink: string }> = {
    ready: { bg: colors.surfaceRaised, title: times.length ? "Tap to continue" : "Tap to begin", sub: `Round ${times.length + 1} of ${ROUNDS}`, ink: colors.textPrimary },
    wait: { bg: "#7A1F2B", title: "Wait for green…", sub: "Don't jump the gun", ink: "#fff" },
    go: { bg: "#3FBF5A", title: "TAP!", sub: "", ink: "#0B2410" },
    hit: { bg: colors.surfaceRaised, title: `${last ?? 0} ms`, sub: `Tap for round ${times.length + 1} of ${ROUNDS}`, ink: colors.textPrimary },
    early: { bg: colors.surfaceRaised, title: "False start", sub: "Too soon — tap to retry this round", ink: colors.coral },
    slow: { bg: colors.surfaceRaised, title: "Missed it", sub: "Too slow to count — tap to retry", ink: colors.coral },
  };

  return (
    <View style={{ flex: 1, gap: 14 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
        <View>
          <Label>ROUND</Label>
          <Num size={24}>{Math.min(times.length + 1, ROUNDS)}/{ROUNDS}</Num>
        </View>
        <View style={{ alignItems: "flex-end" }}>
          <Label>AVERAGE</Label>
          <Num size={24}>{times.length ? `${avg} ms` : "—"}</Num>
        </View>
      </View>
      <Pressable
        onPressIn={tap}
        accessibilityRole="button"
        accessibilityLabel={pad[phase].title}
        style={{ flex: 1, minHeight: 260, borderRadius: radius.large, backgroundColor: pad[phase].bg, alignItems: "center", justifyContent: "center", gap: 8 }}
      >
        <Text variant="display" style={{ color: pad[phase].ink, textAlign: "center" }}>{pad[phase].title}</Text>
        {pad[phase].sub ? <Text style={{ color: pad[phase].ink, opacity: 0.75 }}>{pad[phase].sub}</Text> : null}
      </Pressable>
    </View>
  );
}
