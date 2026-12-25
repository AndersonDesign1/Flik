import Image from "next/image";
import type { PropName } from "@/components/landing/prop-sizes";
import { PROP_SIZES } from "@/components/landing/prop-sizes";

/**
 * One of the objects from the photo studio (scripts/assets), cut out and cropped
 * to its edges, so its feet are the bottom of the picture.
 */
export function Prop({
  alt = "",
  className,
  name,
  preload,
  sizes,
}: {
  alt?: string;
  className?: string;
  name: PropName;
  preload?: boolean;
  sizes: string;
}) {
  const [width, height] = PROP_SIZES[name];
  return (
    <Image
      alt={alt}
      className={className}
      data-prop={name}
      draggable={false}
      height={height}
      loading={preload ? "eager" : undefined}
      sizes={sizes}
      src={`/landing/props/${name}.webp`}
      width={width}
    />
  );
}
