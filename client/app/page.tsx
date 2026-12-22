import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeftRight, ArrowRight, Car, CheckCircle2, Coffee,
  History, ReceiptText, Split, Users, Wallet,
} from "lucide-react";
import SplitDemo from "@/components/LandingSplitDemo";
import styles from "./landing.module.css";

export const metadata: Metadata = {
  title: "Splitzy — More moments, less money math",
  description: "Split expenses with friends, track shared balances and settle up. From coffee runs to weekend trips.",
};

const steps = [
  { icon: Users, title: "Make a group.", description: "Add friends for a trip, shared home or dinner." },
  { icon: ReceiptText, title: "Add an expense.", description: "Choose equal, exact or percentage splits." },
  { icon: CheckCircle2, title: "Settle up.", description: "See who owes whom and record a payment." },
];

const features = [
  { icon: Wallet, title: "Live balances", description: "Know what you owe and what others owe you." },
  { icon: Users, title: "Friends and groups", description: "Keep separate spaces for each group and shared plan." },
  { icon: ArrowLeftRight, title: "Suggested settlements", description: "Simplify debts and record payments you've made." },
  { icon: History, title: "Activity timeline", description: "Find expense changes, recorded payments and group updates." },
];

export default function Home() {
  return (
    <main className={styles.landing}>
      <header className={styles["sp-nav"]}>
        <Link href="/" className={styles["sp-logo"]} aria-label="Splitzy home">
          <span className={styles["sp-logo-mark"]}><Split size={16} aria-hidden="true" /></span>splitzy.
        </Link>
        <nav className={styles["sp-nav-links"]} aria-label="Main navigation">
          <a href="#how-it-works">How it works</a>
          <a href="#features">Features</a>
        </nav>
        <div className={styles["sp-nav-right"]}>
          <Link className={styles["sp-login"]} href="/login">Sign in</Link>
          <Link className={styles["sp-cta"]} href="/signup">Get started <ArrowRight aria-hidden="true" /></Link>
        </div>
      </header>

      <section id="home" className={styles["sp-hero"]}>
        <h1>More moments.<br /><em>Less money math.</em></h1>
        <p>Split expenses with the people you share life with. From coffee runs to weekend trips.</p>
        <div className={styles["sp-actions"]}>
          <Link href="/signup" className={styles["sp-cta"]}>Get started <ArrowRight aria-hidden="true" /></Link>
          <a href="#try-a-split" className={`${styles["sp-cta"]} ${styles["sp-secondary"]}`}>Try a split</a>
        </div>
      </section>

      <div className={styles["sp-demo"]} aria-label="Example Splitzy overview with sample data">
        <div className={styles["sp-panel"]}>
          <div className={styles["sp-label"]}>Your balance</div>
          <div className={styles["sp-total"]}>+₹1,250</div>
          <div className={styles["sp-small"]}>Across 3 shared groups</div>
          <div className={styles["sp-summary"]}>
            <div><div className={styles["sp-small"]}>You owe</div><strong>₹450</strong></div>
            <div><div className={styles["sp-small"]}>You&apos;re owed</div><strong>₹1,700</strong></div>
          </div>
        </div>
        <div className={styles["sp-panel"]}>
          <h3>Goa weekend</h3>
          <div className={styles["sp-small"]}>Recent expenses · 4 friends</div>
          <div className={styles["sp-row"]}>
            <span className={styles["sp-avatar"]}><Coffee size={16} aria-hidden="true" /></span>
            <div className={styles["sp-grow"]}><strong>Morning coffee</strong><div className={styles["sp-small"]}>You paid · Equal split</div></div>
            <span className={styles["sp-price"]}>₹600</span>
          </div>
          <div className={styles["sp-row"]}>
            <span className={styles["sp-avatar"]}><Car size={16} aria-hidden="true" /></span>
            <div className={styles["sp-grow"]}><strong>Cab to the beach</strong><div className={styles["sp-small"]}>Ananya paid</div></div>
            <span className={styles["sp-price"]}>₹800</span>
          </div>
        </div>
      </div>
      <p className={styles["sp-artwork-note"]}>Example overview</p>

      <section id="how-it-works" className={styles["sp-section"]}>
        <div className={styles["sp-section-title"]}>
          <h2>Good times.<br />Simple splits.</h2>
          <p>Three steps to keep your shared expenses sorted.</p>
        </div>
        <div className={styles["sp-steps"]}>
          {steps.map(({ icon: Icon, title, description }) => (
            <article className={styles["sp-step"]} key={title}>
              <span className={styles["sp-step-icon"]}><Icon size={18} aria-hidden="true" /></span>
              <h3>{title}</h3><p>{description}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="try-a-split" className={styles["sp-play"]}>
        <div><h2>Everyone gets<br />a fair share.</h2><p>Try splitting a bill. Change the amount or number of friends and see the math instantly.</p></div>
        <SplitDemo />
      </section>

      <section id="features" className={styles["sp-section"]}>
        <div className={styles["sp-section-title"]}><h2>Everything in<br />its place.</h2></div>
        <div className={styles["sp-feature-list"]}>
          {features.map(({ icon: Icon, title, description }) => (
            <article className={styles["sp-feature"]} key={title}>
              <Icon className={styles["sp-feature-icon"]} size={23} strokeWidth={1.7} aria-hidden="true" />
              <h3>{title}</h3><p>{description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className={styles["sp-end"]}>
        <h2>Make plans, not spreadsheets.</h2>
        <Link href="/signup" className={styles["sp-cta"]}>Get started with Splitzy <ArrowRight aria-hidden="true" /></Link>
      </section>

      <footer>
        <div className={styles["sp-footer-top"]}>
          <div><Link href="/" className={styles["sp-logo"]}>splitzy.</Link><p className={styles["sp-copy"]}>© 2026 Splitzy</p></div>
          <nav className={styles["sp-footer-links"]} aria-label="Footer navigation">
            <a href="#how-it-works">How it works</a><a href="#features">Features</a><a href="#try-a-split">Try a split</a><Link href="/login">Sign in</Link><Link href="/signup">Sign up</Link>
          </nav>
        </div>
        <div className={styles["sp-wordmark"]} aria-hidden="true"><span>splitzy.</span></div>
      </footer>
    </main>
  );
}
