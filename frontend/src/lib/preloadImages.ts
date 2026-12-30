const LIMIT_MS = 500;

/** The browser forgets the images that nobody holds, and then they would appear late again. */
const loaded = new Map<string, HTMLImageElement>();

function load(address: string): Promise<void> | undefined {
  const image = loaded.get(address) ?? new Image();
  if (!loaded.has(address)) {
    image.src = address;
    loaded.set(address, image);
  }
  return image.decode?.();
}

/** Waits until the images can be drawn at once, but only for a short time. They are decoration, nothing depends on them. */
export async function preloadImages(addresses: (string | null | undefined)[]): Promise<void> {
  const images = [...new Set(addresses)].filter((address) => address != null).map(load);
  await Promise.race([Promise.allSettled(images), new Promise((resolve) => setTimeout(resolve, LIMIT_MS))]);
}
