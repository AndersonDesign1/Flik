import { QuestionsBoard } from "@/components/landing/questions-board";

export function Questions() {
  return (
    <section
      className="bg-background scroll-mt-16 overflow-x-clip"
      id="questions"
    >
      <QuestionsBoard />
    </section>
  );
}
