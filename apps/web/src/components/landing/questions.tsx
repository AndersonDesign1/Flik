import { QuestionsBoard } from "@/components/landing/questions-board";

import { cn } from "@/lib/utils";
import screen from "./screen.module.css";

export function Questions() {
  return (
    <section
      className={cn(screen.screen, "bg-background overflow-x-clip")}
      data-screen
      id="questions"
    >
      <QuestionsBoard />
    </section>
  );
}
