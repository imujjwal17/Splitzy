"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import styles from "@/app/landing.module.css";
import flip from "./LandingSplitDemo.module.css";

const currency = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
});

function formatPaise(paise: number) {
  return currency.format(paise / 100);
}

// The preview is local only; it never creates an expense.
function parseAmount(value: string): number | null {
  const text = value.trim();
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(text)) return null;

  const [whole, fractional = ""] = text.split(".");
  const paise = Number(whole) * 100 + Number(fractional.padEnd(2, "0"));

  return Number.isSafeInteger(paise) && paise > 0 && paise <= 100_000_000
    ? paise
    : null;
}

export default function LandingSplitDemo() {
  const [amount, setAmount] = useState("1200");
  const [people, setPeople] = useState(4);
  const [flipped, setFlipped] = useState(false);
  const viewRef = useRef<HTMLButtonElement>(null);
  const editRef = useRef<HTMLButtonElement>(null);
  const moveFocus = useRef(false);
  const sceneRef = useRef<HTMLDivElement>(null);
  const introDone = useRef(false);

  const total = parseAmount(amount);
  const baseShare = total === null ? 0 : Math.floor(total / people);
  const remainder = total === null ? 0 : total % people;
  const firstShare = total === null ? null : baseShare + (remainder > 0 ? 1 : 0);
  const breakdown = remainder
    ? [
        { count: remainder, share: baseShare + 1 },
        { count: people - remainder, share: baseShare },
      ]
    : [{ count: people, share: baseShare }];

  useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    (flipped ? editRef : viewRef).current?.focus({ preventScroll: true });
  }, [flipped]);

  useEffect(() => {
    const scene = sceneRef.current;

    if (
      !scene ||
      !("IntersectionObserver" in window) ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (introDone.current) {
          observer.disconnect();
          return;
        }

        if (
          entry.isIntersecting &&
          entry.intersectionRatio >= 0.6
        ) {
          introDone.current = true;
          observer.disconnect();
          setFlipped(true);
        }
      },
      { threshold: 0.6 }
    );

    observer.observe(scene);

    return () => observer.disconnect();
  }, []);

  function showBreakdown() {
    if (total === null) return;
    viewRef.current?.blur();
    moveFocus.current = true;
    setFlipped(true);
  }

  function showEditor() {
    editRef.current?.blur();
    moveFocus.current = true;
    setFlipped(false);
  }

  return (
    <div
      ref={sceneRef}
      className={flip.scene}
      onPointerDownCapture={() => {
        introDone.current = true;
      }}
      onFocusCapture={() => {
        introDone.current = true;
      }}
    >
      <div className={flip.rotator} data-flipped={flipped}>
        <div
          className={`${styles["sp-panel"]} ${flip.face} ${flip.front}`}
          inert={flipped}
          aria-hidden={flipped}
        >
          <div className={flip.heading}>
            <h3>Split a bill</h3>
            <button
              ref={viewRef}
              type="button"
              className={flip.action}
              onClick={showBreakdown}
              disabled={total === null}
            >
              View split <ArrowRight size={15} aria-hidden="true" />
            </button>
          </div>

          <div className={styles["sp-fields"]}>
            <label htmlFor="demo-amount">
              Bill amount (â‚¹)
              <input
                id="demo-amount"
                inputMode="decimal"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                aria-invalid={total === null}
                placeholder="1200"
              />
            </label>
            <label htmlFor="demo-people">
              People
              <select
                id="demo-people"
                value={people}
                onChange={(event) => setPeople(Number(event.target.value))}
              >
                {[2, 3, 4, 5, 6].map((count) => (
                  <option key={count} value={count}>{count}</option>
                ))}
              </select>
            </label>
          </div>

          <div className={styles["sp-result"]} aria-live="polite">
            <span>
              Your share <span className={styles["sp-small"]}>Â· {people} people</span>
            </span>
            <strong>{firstShare === null ? "â€”" : formatPaise(firstShare)}</strong>
          </div>

          {total === null && (
            <p className={styles["sp-demo-message"]} role="alert">
              Enter â‚¹0.01â€“â‚¹10,00,000 with up to two decimal places.
            </p>
          )}
          {total !== null && remainder > 0 && (
            <p className={styles["sp-demo-message"]}>
              {remainder} {remainder === 1 ? "person pays" : "people pay"} one paise more.
            </p>
          )}
        </div>

        <div
          className={`${styles["sp-panel"]} ${flip.face} ${flip.back}`}
          inert={!flipped}
          aria-hidden={!flipped}
        >
          <div className={flip.heading}>
            <h3>The breakdown</h3>
            <button
              ref={editRef}
              type="button"
              className={flip.action}
              onClick={showEditor}
            >
              <ArrowLeft size={15} aria-hidden="true" /> Edit split
            </button>
          </div>
          {total !== null && (
            <>
              <dl className={flip.breakdown}>
                {breakdown.map(({ count, share }) => (
                  <div key={share} className={flip.line}>
                    <dt>{count} {count === 1 ? "person" : "people"} Ã— {formatPaise(share)}</dt>
                    <dd>{formatPaise(count * share)}</dd>
                  </div>
                ))}
                <div className={flip.total}>
                  <dt>Total bill</dt>
                  <dd>{formatPaise(total)}</dd>
                </div>
              </dl>
              <div className={flip.note}>
                {remainder === 0 ? "Split equally." : "Rounded to the nearest paise. The shares add up exactly."}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

