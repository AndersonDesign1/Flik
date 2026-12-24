import { ClaimForm } from "@/components/landing/claim-form";
import { HeroTools } from "@/components/landing/hero-tools";
import { cn } from "@/lib/utils";
import styles from "./hero.module.css";
import screen from "./screen.module.css";

export function Hero() {
  return (
    <section
      className={cn(screen.screen, styles.hero, "text-shelf-foreground -mt-16")}
      data-screen
      id="top"
    >
      <HeroTools>
        <h1 className={cn(styles.words, "font-display")}>
          Put what you make on the shelf
        </h1>
      </HeroTools>
      <div className={styles.front}>
        <div className={styles.board}>
          <p className="text-body lg:text-title-2 text-pretty">
            Flik gives your templates, presets and courses a store and a
            checkout. Share one link and get paid.
          </p>
          <ClaimForm />
        </div>
      </div>
    </section>
  );
}
