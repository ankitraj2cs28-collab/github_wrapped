import gsap from "gsap";

export interface ChoreographyOptions {
  /** Base delay in seconds before entrance animations begin. */
  baseDelay?: number;
  /** Skip numeric roll-up counters (useful on filter/subview switches). */
  skipCounters?: boolean;
}

/**
 * Formats an interpolated counter value back into its display string using
 * optional `data-count-*` attributes on the target element.
 */
function formatCounterValue(el: HTMLElement, raw: number): string {
  const rounded = Math.round(raw);
  const useCommas = el.dataset.countComma !== "false";
  const isSigned = el.dataset.countSign === "signed";
  const prefix = el.dataset.countPrefix ?? "";
  const suffix = el.dataset.countSuffix ?? "";

  const absFormatted = useCommas
    ? Math.abs(rounded).toLocaleString()
    : String(Math.abs(rounded));

  const signStr =
    rounded < 0 ? "-" : isSigned && rounded >= 0 ? "+" : "";

  return `${prefix}${signStr}${absFormatted}${suffix}`;
}

/**
 * Runs coordinated GSAP entrance, hairline rule draw, progress bar fill, and
 * numeric count-up choreography scoped to `root`. Returns a cleanup function
 * that reverts the GSAP context safely.
 */
export function runSlideChoreography(
  root: HTMLElement | null,
  options: ChoreographyOptions = {}
): () => void {
  if (!root) return () => {};

  const { baseDelay = 0.24, skipCounters = false } = options;

  if (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    return () => {};
  }

  const ctx = gsap.context(() => {
    const reveals = root.querySelectorAll<HTMLElement>("[data-reveal]");
    if (reveals.length > 0) {
      gsap.fromTo(
        reveals,
        { y: 16, autoAlpha: 0 },
        {
          y: 0,
          autoAlpha: 1,
          duration: 0.62,
          stagger: 0.055,
          delay: baseDelay,
          ease: "power3.out",
          clearProps: "transform,opacity,visibility",
        }
      );
    }

    const rules = root.querySelectorAll<HTMLElement>("[data-draw-rule]");
    if (rules.length > 0) {
      gsap.fromTo(
        rules,
        { scaleX: 0, transformOrigin: "left center" },
        {
          scaleX: 1,
          duration: 0.68,
          stagger: 0.07,
          delay: baseDelay + 0.08,
          ease: "power3.inOut",
          clearProps: "transform",
        }
      );
    }

    const rows = root.querySelectorAll<HTMLElement>("[data-stagger-row]");
    if (rows.length > 0) {
      gsap.fromTo(
        rows,
        { y: 10, autoAlpha: 0 },
        {
          y: 0,
          autoAlpha: 1,
          duration: 0.48,
          stagger: 0.05,
          delay: baseDelay + 0.12,
          ease: "power3.out",
          clearProps: "transform,opacity,visibility",
        }
      );
    }

    const bars = root.querySelectorAll<HTMLElement>("[data-bar-fill]");
    if (bars.length > 0) {
      gsap.fromTo(
        bars,
        { scaleX: 0, transformOrigin: "left center" },
        {
          scaleX: 1,
          duration: 0.85,
          stagger: 0.065,
          delay: baseDelay + 0.16,
          ease: "power3.out",
          clearProps: "transform",
        }
      );
    }

    const media = root.querySelectorAll<HTMLElement>("[data-float-media]");
    if (media.length > 0) {
      gsap.fromTo(
        media,
        { y: 18, scale: 0.975, autoAlpha: 0 },
        {
          y: 0,
          scale: 1,
          autoAlpha: 1,
          duration: 0.78,
          stagger: 0.1,
          delay: baseDelay + 0.1,
          ease: "power3.out",
          clearProps: "transform,opacity,visibility",
        }
      );
    }

    if (!skipCounters) {
      const counters = root.querySelectorAll<HTMLElement>("[data-count-to]");
      counters.forEach((el, idx) => {
        const target = Number(el.dataset.countTo);
        if (!Number.isFinite(target)) return;

        const state = { val: 0 };
        el.textContent = formatCounterValue(el, 0);

        gsap.to(state, {
          val: target,
          duration: Math.abs(target) > 500 ? 1.15 : 0.85,
          delay: baseDelay + 0.1 + Math.min(0.32, idx * 0.035),
          ease: "power3.out",
          onUpdate: () => {
            el.textContent = formatCounterValue(el, state.val);
          },
          onComplete: () => {
            el.textContent = formatCounterValue(el, target);
          },
        });
      });
    }
  }, root);

  return () => ctx.revert();
}
