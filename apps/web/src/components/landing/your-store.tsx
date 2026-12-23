import { StorePicker } from "@/components/landing/store-picker";

export function YourStore() {
  return (
    <section
      className="bg-background scroll-mt-16 px-4 py-20 sm:px-5 lg:py-28"
      id="store"
    >
      <div className="mx-auto grid max-w-7xl gap-4 lg:grid-cols-[20rem_minmax(0,1fr)] lg:grid-rows-[auto_1fr] lg:gap-x-14 lg:gap-y-8">
        <div className="flex flex-col gap-4 lg:col-start-1 lg:row-start-1">
          <h2 className="font-display text-display-md md:text-display-lg text-balance">
            Your store looks like you, not like us
          </h2>
          <p className="text-body-lg text-muted-foreground text-pretty">
            Pick a theme, then change the type and corners. Try it on this one.
          </p>
        </div>
        <StorePicker />
      </div>
    </section>
  );
}
