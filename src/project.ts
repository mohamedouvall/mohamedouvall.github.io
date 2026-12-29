export interface Media {
  src: string;
  alt: string;
  caption: string;
}
export interface Project {
  id: number;
  slug: string;
  title: string;
  category: string[];
  template: "case" | "compact" | "interactive";
  featured: boolean;
  listing?: { title: string[]; text?: string[] };
  home?: { group: "hero" } | {
    group: "lab" | "shop";
    study?: "thermal" | "converter" | "pricing" | "stock";
    points?: { label: string[]; section: string; scenario?: string; text: string[] }[];
    title?: string[];
    text: string[];
  };
  locked?: boolean;
  contentStatus: "draft" | "placeholder" | "ready";
  repository: string | null;
  summary: string;
  cover?: string;
  cardCover?: string;
  gallery: Media[];
  videos: Media[];
  sections: { title: string; body: string }[];
  technologies?: string[];
  contribution?: string;
  results?: string[];
  year?: number;
  team?: string[];
  mediaMode?: "split" | "landscape" | "video";
  focalPoint?: string;
  heroVideo?: string;
  translations?: { tr: { title?: string; summary: string; category?: string[]; cover?: string; contribution?: string } };
}
