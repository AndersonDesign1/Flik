import {
  FileAudioIcon as FileAudio,
  FilePdfIcon as FilePdf,
  FileZipIcon as FileZip,
} from "@phosphor-icons/react/ssr";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { IconTile } from "@/components/ui/icon-tile";

const FILES = [
  { icon: FileZip, name: "night-bus.zip", size: "214 MB", tone: "violet" },
  { icon: FileAudio, name: "preview.wav", size: "18 MB", tone: "orange" },
  { icon: FilePdf, name: "licence.pdf", size: "96 KB", tone: "pink" },
] as const;

/** A product in a buyer's library, with everything that came in it. */
export function Bought() {
  return (
    <Card className="flex flex-col gap-6">
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <p className="text-title-1 text-pretty">Night bus drum kit</p>
          <p className="text-body-sm text-muted-foreground text-pretty">
            From Low end, in your library
          </p>
        </div>
        <Badge variant="success">Paid</Badge>
      </div>
      <ul className="divide-border border-border divide-y border-t">
        {FILES.map(({ icon, name, size, tone }) => (
          <li className="flex items-center gap-4 py-4 last:pb-0" key={name}>
            <IconTile icon={icon} size="md" tone={tone} />
            <span className="text-body min-w-0 flex-1 truncate font-medium">
              {name}
            </span>
            <span className="text-body-sm text-muted-foreground tabular-nums">
              {size}
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}
