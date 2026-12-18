import { PersonaMediaConfig } from "@/types/wrapped";

const img = (filename: string) => `/images/${encodeURIComponent(filename)}`;

/**
 * Curated media manifest wired directly to the images in /public/images.
 * Boy ("Atelier") and Girl ("Muse") editions each pair the user's artwork
 * with chapter-specific audio tracks.
 */
export const DEFAULT_MEDIA_MANIFEST: PersonaMediaConfig = {
  boy: [
    {
      id: "hero",
      label: "01 · Overture",
      chapter: "Chapter I — The Overture",
      imageUrl: img("!_ Cat !.jpeg"),
      audioUrl: null,
      audioTitle: "Midnight Terminal (Side A)",
      audioArtist: "Nocturne Tape · 92 BPM",
      caption: "Late-night builds, warm coffee, CRT glow.",
    },
    {
      id: "velocity",
      label: "02 · Cadence",
      chapter: "Chapter II — The Cadence",
      imageUrl: img("_ (51).jpeg"),
      audioUrl: null,
      audioTitle: "3AM Compiler Hum",
      audioArtist: "Nocturne Tape · 118 BPM",
      caption: "Headphones on, world muted, diff growing.",
    },
    {
      id: "tracklist",
      label: "03 · Heavy Rotation",
      chapter: "Chapter III — Top Repositories",
      imageUrl: img("_ (54).jpeg"),
      audioUrl: null,
      audioTitle: "Lo-Fi Picnic Waveform",
      audioArtist: "Nocturne Tape · 124 BPM",
      caption: "Every repository pressed like a limited 12-inch.",
    },
    {
      id: "moodboard-a",
      label: "04 · The Grind",
      chapter: "Chapter IV — The Persona",
      imageUrl: img("!_ Cat !.jpeg"),
      audioUrl: null,
      audioTitle: "Afterhours Static",
      audioArtist: "Nocturne Tape · 86 BPM",
      caption: "Minimal setup, maximum output.",
    },
    {
      id: "moodboard-b",
      label: "05 · Unbroken",
      chapter: "Chapter IV — The Persona",
      imageUrl: img("#aesthetic.jpeg"),
      audioUrl: null,
      audioTitle: "Highland Encore",
      audioArtist: "Nocturne Tape · 86 BPM",
      caption: "Standing guard over production on Friday night.",
    },
  ],
  girl: [
    {
      id: "hero",
      label: "01 · Overture",
      chapter: "Chapter I — The Overture",
      imageUrl: img("shadow girl infp black cat.jpeg"),
      audioUrl: null,
      audioTitle: "Midnight Desk & Black Cat",
      audioArtist: "Muse Editions · 96 BPM",
      caption: "Quiet focus, headphones on, shipping with soul.",
    },
    {
      id: "velocity",
      label: "02 · Cadence",
      chapter: "Chapter II — The Cadence",
      imageUrl: img("_ (52).jpeg"),
      audioUrl: null,
      audioTitle: "Syntax & Midnight Coffee",
      audioArtist: "Muse Editions · 110 BPM",
      caption: "Locked into the terminal until every bug bends.",
    },
    {
      id: "tracklist",
      label: "03 · Heavy Rotation",
      chapter: "Chapter III — Top Repositories",
      imageUrl: img("_ (53).jpeg"),
      audioUrl: null,
      audioTitle: "Velvet Headphones",
      audioArtist: "Muse Editions · 120 BPM",
      caption: "Curated releases with unmistakable signature.",
    },
    {
      id: "moodboard-a",
      label: "04 · Golden Hour",
      chapter: "Chapter IV — The Persona",
      imageUrl: img("_ (54).jpeg"),
      audioUrl: null,
      audioTitle: "iPod Afternoon",
      audioArtist: "Muse Editions · 88 BPM",
      caption: "Soft energy on the surface, relentless underneath.",
    },
    {
      id: "moodboard-b",
      label: "05 · Unbroken",
      chapter: "Chapter IV — The Persona",
      imageUrl: img("#aesthetic.jpeg"),
      audioUrl: null,
      audioTitle: "Armored & Unbothered",
      audioArtist: "Muse Editions · 88 BPM",
      caption: "Cute ribbon, giant sword, zero regressions.",
    },
  ],
};
