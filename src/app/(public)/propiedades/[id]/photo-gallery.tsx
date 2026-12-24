import Image from "next/image";
import { cn } from "@/lib/utils";

/** Cover photo plus up to three more, stacked beside it on larger screens. */
export function PhotoGallery({ photos, title }: { photos: string[]; title: string }) {
  const [cover, ...others] = photos.slice(0, 4);

  return (
    <div className={cn("mb-6 grid gap-2", others.length > 0 && "sm:h-96 sm:grid-cols-[2fr_1fr]")}>
      <div className="relative h-72 overflow-hidden rounded-lg bg-surface sm:h-full sm:min-h-72">
        <Image src={cover} alt={`${title}, foto 1`} fill preload sizes="(min-width: 1024px) 660px, 100vw" className="object-cover" />
      </div>
      {others.length > 0 && (
        <div className="grid auto-cols-fr grid-flow-col gap-2 sm:auto-rows-fr sm:grid-flow-row">
          {others.map((src, i) => (
            <div key={src} className="relative h-24 overflow-hidden rounded-lg bg-surface sm:h-full">
              <Image src={src} alt={`${title}, foto ${i + 2}`} fill sizes="(min-width: 640px) 330px, 50vw" className="object-cover" />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
