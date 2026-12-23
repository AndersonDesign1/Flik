import { QuestionsBoard } from "@/components/landing/questions-board";

export function Questions() {
  return (
    <section
      className="bg-background scroll-mt-16 px-5 py-20 lg:py-28"
      id="questions"
    >
      {/* With no script the cards can't turn, so both faces are laid out. */}
      <noscript>
        <style>
          {
            "#questions li{height:auto!important}#questions h3{position:static}#questions h3 button{display:none}#questions h3+div{position:static;transform:none!important}#questions [data-front]{display:none}#questions [data-back]{position:static;visibility:visible;opacity:1;transform:none;padding-bottom:1.25rem}#questions [data-back]>p:first-child{opacity:1}#questions [data-back]>div{display:none}"
          }
        </style>
      </noscript>
      <QuestionsBoard />
    </section>
  );
}
