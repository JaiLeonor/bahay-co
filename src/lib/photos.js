import { getImage } from 'astro:assets'

// Smaller WebP copies of a listing photo, made at build time: 640, 960 and 1280 px wide plus the
// photo's own width (at most 1920), never wider than the original. The browser picks one from
// srcSet using the img's sizes; 960 suits phones with 2x screens, which would otherwise jump from
// 640 to 1280. Returns plain values, so they can be passed to a React island.
export async function photo(src) {
  const largest = Math.min(src.width, 1920)
  const widths = [...new Set([640, 960, 1280, largest])].filter((w) => w <= src.width)
  // width: the img's own src is the largest copy, one already in srcSet, not an extra full-size file.
  const img = await getImage({ src, width: largest, widths, format: 'webp', quality: 75 })
  return { src: img.src, srcSet: img.srcSet.attribute, width: src.width, height: src.height }
}
