/**
 * How to play — a short, animated walkthrough per game, shown the first time
 * and from the "?" button. Each step is a sentence plus a looping demo that
 * mimics the real screen. Reduced motion shows the demo's end frame, still.
 */
import { useEffect, useState, type ReactNode } from "react";
import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { GAME_MAP, type GameId } from "@/lib/games";
import { motion } from "@/lib/motion";
import { colors, radius } from "@/theme/tokens";
import { Button } from "@/components/ui/controls";
import { Sheet } from "@/components/ui/extra";
import { Label, Num, Text } from "@/components/ui/text";

/** Steps through 0…frames-1 on a loop. */
function useLoop(frames: number, ms = 800): number {
  const [f, setF] = useState(0);
  useEffect(() => {
    if (motion.reduced) return;
    const t = setInterval(() => setF((n) => (n + 1) % frames), ms);
    return () => clearInterval(t);
  }, [frames, ms]);
  return motion.reduced ? frames - 1 : f;
}

/** Eases a view between sizes/opacities as the demo changes frame. */
function Morph({ scale = 1, opacity = 1, children, style, ms = 300 }: { scale?: number; opacity?: number; children?: ReactNode; style?: object; ms?: number }) {
  const s = useSharedValue(scale);
  const o = useSharedValue(opacity);
  useEffect(() => {
    const duration = motion.reduced ? 0 : ms;
    s.set(withTiming(scale, { duration }));
    o.set(withTiming(opacity, { duration }));
  }, [scale, opacity, ms, s, o]);
  const anim = useAnimatedStyle(() => ({ opacity: o.get(), transform: [{ scale: s.get() }] }));
  return <Animated.View style={[style, anim]}>{children}</Animated.View>;
}

function Finger({ down }: { down: boolean }) {
  return (
    <Morph scale={down ? 0.8 : 1.1} opacity={down ? 1 : 0.35} ms={150}>
      <Ionicons name="finger-print" size={26} color={colors.textPrimary} />
    </Morph>
  );
}

const Row = ({ children }: { children: ReactNode }) => <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 }}>{children}</View>;

function Chip({ text, on, tone = colors.surfaceRaised }: { text: string; on?: boolean; tone?: string }) {
  return (
    <Morph scale={on ? 1.12 : 1} style={{ minWidth: 52, paddingHorizontal: 12, height: 40, borderRadius: radius.small, alignItems: "center", justifyContent: "center", backgroundColor: tone, borderWidth: 2, borderColor: on ? colors.textPrimary : "transparent" }}>
      <Text variant="meta">{text}</Text>
    </Morph>
  );
}

// ── demos ───────────────────────────────────────────────────────────────────
/** A 20 bar to 70: add 20, then 5. Plates go on both sides, so each counts twice. */
function LoadDemo() {
  const f = useLoop(4, 900);
  const side = f === 0 ? [] : f === 1 ? [20] : [20, 5];
  const total = 20 + side.reduce((a, b) => a + b, 0) * 2;
  return (
    <View style={{ alignItems: "center", gap: 10 }}>
      <Label>TARGET 70</Label>
      <Num size={30} style={{ color: total === 70 ? colors.lime : colors.textPrimary }}>{total}</Num>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 3, height: 56 }}>
        <View style={{ width: 12, height: 22, borderRadius: 3, backgroundColor: colors.textTertiary }} />
        <Morph opacity={side.length > 0 ? 1 : 0.1} scale={side.length > 0 ? 1 : 0.6} style={{ width: 14, height: 54, borderRadius: 4, backgroundColor: "#2F5FD0" }} />
        <Morph opacity={side.length > 1 ? 1 : 0.1} scale={side.length > 1 ? 1 : 0.6} style={{ width: 14, height: 34, borderRadius: 4, backgroundColor: "#6B6F7A" }} />
        <View style={{ width: 70, height: 8, backgroundColor: colors.textTertiary }} />
      </View>
      <Row>
        <Chip text="20" on={f === 1} tone="#2F5FD0" />
        <Chip text="5" on={f === 2} tone="#6B6F7A" />
        <Finger down={f === 1 || f === 2} />
      </Row>
    </View>
  );
}

function FixDemo() {
  const f = useLoop(3, 900);
  return (
    <View style={{ alignItems: "center", gap: 14 }}>
      <Text color={f === 0 ? "danger" : "tertiary"}>{f === 0 ? "Too heavy" : f === 1 ? "Undo…" : "Fixed"}</Text>
      <Row>
        <Chip text="Undo" on={f === 1} />
        <Chip text="Clear" />
        <Chip text="Skip −3s" />
        <Finger down={f === 1} />
      </Row>
    </View>
  );
}

function PadDemo({ early }: { early?: boolean }) {
  const f = useLoop(3, 1000);
  const green = !early && f > 0;
  const title = early ? (f === 0 ? "Wait…" : "False start") : f === 0 ? "Wait…" : f === 1 ? "TAP!" : "240 ms";
  return (
    <View style={{ alignSelf: "stretch", alignItems: "center", gap: 10 }}>
      <View style={{ alignSelf: "stretch", height: 96, borderRadius: radius.medium, alignItems: "center", justifyContent: "center", backgroundColor: green && f === 1 ? "#3FBF5A" : f === 0 ? "#7A1F2B" : colors.surfaceRaised }}>
        <Text variant="heading" style={{ color: early && f > 0 ? colors.coral : green && f === 1 ? "#0B2410" : "#fff" }}>{title}</Text>
      </View>
      <Finger down={f === 1} />
    </View>
  );
}

function QuizDemo({ missed }: { missed?: boolean }) {
  const f = useLoop(3, 1000);
  const picked = f > 0;
  return (
    <View style={{ alignItems: "center", gap: 12 }}>
      <Row>
        <Ionicons name="barbell-outline" size={30} color={colors.textSecondary} />
        <Text variant="heading">Bench press</Text>
      </Row>
      <Row>
        <Chip text={picked ? "✓ Chest" : "Chest"} on={picked && !missed} tone={picked ? "rgba(79,214,166,0.35)" : undefined} />
        <Chip text={picked && missed ? "✕ Calves" : "Calves"} on={picked && missed} tone={picked && missed ? "rgba(255,107,74,0.35)" : undefined} />
        <Finger down={f === 1} />
      </Row>
      <Text variant="meta" color="tertiary">{missed && picked ? "It shows the answer. Tap Next when ready." : picked ? "Next question comes by itself." : "Pick one"}</Text>
    </View>
  );
}

function BreathDemo() {
  const f = useLoop(4, 1500);
  const label = ["Breathe in", "Hold", "Breathe out", "Hold"][f];
  return (
    <View style={{ alignItems: "center", gap: 12 }}>
      <View style={{ width: 120, height: 120, alignItems: "center", justifyContent: "center" }}>
        <Morph ms={1500} scale={f < 2 ? 1 : 0.55} style={{ width: 120, height: 120, borderRadius: 60, backgroundColor: "rgba(131,233,244,0.22)", borderWidth: 2, borderColor: colors.cyan }} />
      </View>
      <Text variant="heading">{label}</Text>
    </View>
  );
}

function ControlsDemo() {
  const f = useLoop(4, 900);
  return (
    <Row>
      {(["refresh", "help"] as const).map((icon, i) => (
        <Morph key={icon} scale={f === i * 2 + 1 ? 1.25 : 1} style={{ width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", backgroundColor: colors.surfaceRaised }}>
          <Ionicons name={icon} size={20} color={colors.textPrimary} />
        </Morph>
      ))}
    </Row>
  );
}

// ── steps ───────────────────────────────────────────────────────────────────
type Step = { title: string; body: string; demo: () => ReactNode };

const controls: Step = { title: "Start over or ask again", body: "↻ restarts the game from the beginning. ? pauses it and brings this guide back. A rest countdown keeps running.", demo: () => <ControlsDemo /> };

const STEPS: Record<GameId, Step[]> = {
  plates: [
    { title: "Build the target weight", body: "Tap plates to load them. Each tap adds one to both ends, so it counts twice. The bar itself already weighs something.", demo: () => <LoadDemo /> },
    { title: "Fix a mistake", body: "Undo removes the last plate and Clear empties the bar. Tapping a loaded plate removes it and any outside it. Stuck? Skip costs 3 seconds.", demo: () => <FixDemo /> },
    controls,
  ],
  reflex: [
    { title: "Wait, then tap", body: "Tap once to start. The pad is red while you wait. The moment it turns green, tap as fast as you can. Five rounds; your average is the score, lower is better.", demo: () => <PadDemo /> },
    { title: "Don't jump early", body: "Tap on red and it's a false start. That round is simply replayed.", demo: () => <PadDemo early key="early" /> },
    controls,
  ],
  muscles: [
    { title: "Name the main muscle", body: "You'll see an exercise. Pick the muscle it works most. Eight questions, no clock.", demo: () => <QuizDemo /> },
    { title: "Learn from misses", body: "A wrong pick shows the right answer and waits for you.", demo: () => <QuizDemo missed key="missed" /> },
    controls,
  ],
  breathe: [
    { title: "Follow the circle", body: "Breathe in as it grows, hold, breathe out as it shrinks, hold. Four seconds each, four breaths, about a minute.", demo: () => <BreathDemo /> },
    { title: "At your pace", body: "Pause whenever you like, or tap I'm ready to finish early. Stop if you feel dizzy and breathe normally.", demo: () => <ControlsDemo /> },
  ],
};

export function HowToPlay({ id, visible, onClose }: { id: GameId; visible: boolean; onClose: () => void }) {
  const [step, setStep] = useState(0);
  const [wasVisible, setWasVisible] = useState(visible);
  // reopen from the first step
  if (wasVisible !== visible) {
    setWasVisible(visible);
    if (visible) setStep(0);
  }
  const steps = STEPS[id];
  const s = steps[Math.min(step, steps.length - 1)];
  const last = step >= steps.length - 1;
  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      eyebrow={`How to play · ${step + 1} of ${steps.length}`}
      title={GAME_MAP[id].title}
      footer={
        <View style={{ flexDirection: "row", gap: 10 }}>
          {step > 0 ? <Button label="Back" variant="secondary" onPress={() => setStep(step - 1)} style={{ flex: 1 }} /> : null}
          <Button label={last ? "Got it" : "Next"} onPress={last ? onClose : () => setStep(step + 1)} style={{ flex: 2 }} />
        </View>
      }
    >
      <View key={step} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ minHeight: 190, padding: 16, alignItems: "center", justifyContent: "center", borderRadius: radius.medium, backgroundColor: colors.surface }}>
        {s.demo()}
      </View>
      <Text variant="heading">{s.title}</Text>
      <Text color="secondary">{s.body}</Text>
    </Sheet>
  );
}
