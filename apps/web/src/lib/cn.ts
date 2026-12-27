import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

const merge = extendTailwindMerge({
  extend: { theme: { radius: ["control", "panel"], shadow: ["float"] } },
});

export function cn(...inputs: ClassValue[]): string {
  return merge(clsx(inputs));
}
