import {
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from "react";

import { cn } from "@/lib/utils";

/**
 * A heading written by hand, then paved over by the machine.
 *
 * Two layers occupy the same box:
 *
 * **The hand** is the serif, italic, stroke only, every letter nudged off its
 * baseline by a deterministic wobble. No font swap and no cartoon — the wobble
 * is hashed from the character, so the same word is always scrawled the same
 * way and the page does not shimmer between renders. It is drawn left to right
 * (or right to left) by a clip that follows the edge of the nib.
 *
 * **The machine** is the same words in a heavier, wider, uppercase sans, a beat
 * behind. It arrives as a hard vertical edge — no feather, because a machine
 * does not bleed — and it covers the hand completely, so the paragraph is
 * legible at rest and the scrawl was only ever the draft.
 *
 * Behaviour, in order of who is in charge:
 *
 *   1. `prefers-reduced-motion` renders the finished text and nothing else.
 *   2. A pointing device paves from wherever the cursor is. Drag across the
 *      line and the machine follows you; stop moving and it finishes the job
 *      on its own after half a second.
 *   3. A touch long-press commits the whole line in one go. A scroll cancels it.
 *   4. Otherwise the scroll position decides: in the middle of the viewport the
 *      sequence plays, and it unwinds when the line leaves.
 */

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

/** Above the fold, play on mount; elsewhere, on approach. */
function useInView(ref: RefObject<HTMLElement | null>): boolean {
  // Without an observer, treat everything as already on screen.
  const [inView, setInView] = useState(
    () => typeof IntersectionObserver === "undefined",
  );

  useEffect(() => {
    const element = ref.current;
    if (!element || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) setInView(entry.isIntersecting);
      },
      { threshold: 0.35, rootMargin: "-8% 0% -8% 0%" },
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);

  return inView;
}

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  return reduced;
}

const HAND_OPACITY = 0.62;

const HAND: React.CSSProperties = {
  fontFamily: "var(--font-display)",
  fontStyle: "italic",
  fontWeight: 400,
  letterSpacing: "0.004em",
  WebkitTextFillColor: "transparent",
  WebkitTextStroke: "1.1px currentColor",
  opacity: HAND_OPACITY,
};

const MACHINE: React.CSSProperties = {
  fontFamily: "var(--font-sans)",
  fontWeight: 900,
  textTransform: "uppercase",
  letterSpacing: "-0.035em",
};

/** The scrawl: one span per letter, each a little wrong on purpose. */
function HandLine({ text, accent }: { text: string; accent?: boolean }) {
  const words = text.split(" ");

  return (
    <span className={cn("block", accent && "text-primary")}>
      {words.map((word, wordIndex) => (
        <span key={wordIndex} className="inline-block whitespace-nowrap">
          {Array.from(word).map((character, index) => {
            const seed = character.charCodeAt(0) + index * 31 + wordIndex * 17;
            const rotate = ((seed % 7) - 3) * 0.42;
            const drift = ((seed % 5) - 2) * 0.55;

            return (
              <span
                key={index}
                className="inline-block"
                style={{
                  transform: `rotate(${rotate}deg) translateY(${drift}px)`,
                }}
              >
                {character}
              </span>
            );
          })}
          {wordIndex < words.length - 1 ? "\u00A0" : null}
        </span>
      ))}
    </span>
  );
}

export type PavedLine = {
  text: string;
  /** Draw this line in the brand accent, on both layers. */
  accent?: boolean;
};

export function PavedHeading({
  level = 2,
  lines,
  from = "left",
  className,
}: {
  level?: 1 | 2 | 3;
  lines: PavedLine[];
  from?: "left" | "right";
  className?: string;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const reduced = usePrefersReducedMotion();
  const inView = useInView(ref);

  /** Where the cursor is, 0..1 across the box. Null when it is not over us. */
  const [aim, setAim] = useState<number | null>(null);
  const [pressing, setPressing] = useState(false);

  const hold = useRef<number | null>(null);
  const settle = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (hold.current) window.clearTimeout(hold.current);
      if (settle.current) window.clearTimeout(settle.current);
    },
    [],
  );

  const clearHold = () => {
    if (hold.current) window.clearTimeout(hold.current);
    hold.current = null;
  };

  const clearSettle = () => {
    if (settle.current) window.clearTimeout(settle.current);
    settle.current = null;
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "touch") {
      // A scroll or a sideways drag is not a long press.
      if (pressing) {
        clearHold();
        setPressing(false);
      }
      return;
    }

    const rect = event.currentTarget.getBoundingClientRect();
    // Progress is always measured from the edge the machine comes from, so the
    // seam stays under the cursor whichever way the line runs.
    const across = clamp01((event.clientX - rect.left) / Math.max(1, rect.width));
    const next = from === "left" ? across : 1 - across;

    setAim(next);

    // Stop moving and the machine finishes what you started.
    clearSettle();
    settle.current = window.setTimeout(() => setAim(1), 520);
  };

  const onPointerLeave = () => {
    clearHold();
    clearSettle();
    setAim(null);
    setPressing(false);
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse") return;

    clearHold();
    hold.current = window.setTimeout(() => setPressing(true), 230);
  };

  const endPress = () => {
    clearHold();
    setPressing(false);
  };

  if (reduced) {
    return (
      <div
        role="heading"
        aria-level={level}
        className={cn("text-balance", className)}
        style={MACHINE}
      >
        {lines.map((line) => (
          <span
            key={line.text}
            className={cn("block", line.accent && "text-primary")}
          >
            {line.text}
          </span>
        ))}
      </div>
    );
  }

  const interactive = aim !== null || pressing;
  const handTarget = interactive || inView ? 1 : 0;
  const machineTarget = pressing ? 1 : (aim ?? (inView ? 1 : 0));

  // Once the machine has nearly finished, the scrawl is buried rather than
  // left showing through the gaps between the heavier letters.
  const handOpacity =
    HAND_OPACITY * (1 - clamp01((machineTarget - 0.78) / 0.22));

  const clipFor = (progress: number) =>
    from === "left"
      ? `inset(-18% ${(1 - progress) * 100}% -18% 0)`
      : `inset(-18% 0 -18% ${(1 - progress) * 100}%)`;

  // Rapid on the way in, rapid back out: nothing here takes a second.
  const handTransition = interactive
    ? "clip-path 220ms cubic-bezier(0.33, 1, 0.68, 1)"
    : "clip-path 420ms cubic-bezier(0.55, 0, 0.2, 1)";

  const machineTransition = interactive
    ? `clip-path ${pressing ? 760 : 200}ms cubic-bezier(0.22, 0.61, 0.36, 1)`
    : "clip-path 520ms cubic-bezier(0.16, 1, 0.3, 1) 300ms";

  return (
    <div
      ref={ref}
      role="heading"
      aria-level={level}
      className={cn(
        "relative select-none text-balance [-webkit-touch-callout:none]",
        className,
      )}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      onPointerDown={onPointerDown}
      onPointerUp={endPress}
      onPointerCancel={endPress}
      onContextMenu={(event) => {
        if (pressing) event.preventDefault();
      }}
    >
      {/* The finished line reserves the box, so neither layer can shift it. */}
      <span aria-hidden="true" className="invisible block" style={MACHINE}>
        {lines.map((line) => (
          <span key={line.text} className="block">
            {line.text}
          </span>
        ))}
      </span>

      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 block"
        style={{
          ...HAND,
          opacity: handOpacity,
          clipPath: clipFor(handTarget),
          transition: `${handTransition}, opacity 260ms linear`,
        }}
      >
        {lines.map((line) => (
          <HandLine key={line.text} text={line.text} accent={line.accent} />
        ))}
      </span>

      <span
        className="absolute inset-0 block"
        style={{
          ...MACHINE,
          clipPath: clipFor(machineTarget),
          transition: machineTransition,
        }}
      >
        {lines.map((line) => (
          <span
            key={line.text}
            className={cn("block", line.accent && "text-primary")}
          >
            {line.text}
          </span>
        ))}
      </span>

      {/* Under the cursor only: the seam where the machine is writing. */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-0 h-full w-px bg-primary/45"
        style={{
          left: `${(from === "left" ? machineTarget : 1 - machineTarget) * 100}%`,
          opacity: aim === null ? 0 : 1,
          transition: "left 200ms cubic-bezier(0.22, 0.61, 0.36, 1), opacity 180ms linear",
        }}
      />
    </div>
  );
}
