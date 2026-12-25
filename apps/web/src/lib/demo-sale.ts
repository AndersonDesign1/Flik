const EVENT = "flik:demo-sale";

/** Plays a made-up sale: the first ever, then every next one, in turns. */
let isFirst = true;

export function playDemoSale() {
  window.dispatchEvent(new CustomEvent(EVENT, { detail: isFirst }));
  isFirst = !isFirst;
}

export function onDemoSale(ring: (first: boolean) => void) {
  const listen = (event: Event) => ring((event as CustomEvent).detail);
  window.addEventListener(EVENT, listen);
  return () => window.removeEventListener(EVENT, listen);
}
