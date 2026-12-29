import biography from "./content/biography.json";
import experience from "./content/experience.json";
import leadership from "./content/leadership.json";
import philosophy from "./content/philosophy.json";
import research from "./content/research.json";
import skills from "./content/skills.json";
import profile from "./content/profile.json";
import contact from "./content/contact.json";
import cv from "./content/cv.json";
type Bilingual = string[];
interface Experience {
  id: string;
  name: string;
  suffix?: string;
  start: string;
  end: string;
  art: string;
  lesson: Bilingual;
  cv: Bilingual;
  role: Bilingual;
  department?: Bilingual;
  focus?: Bilingual;
  summary: Bilingual;
  post?: string;
  practice?: Bilingual;
  notes?: {
    title: Bilingual;
    body: Bilingual;
    more?: Bilingual;
    result?: { label: Bilingual; metric: string; before: number; after: number };
  }[];
}
type Chapter = { title: Bilingual; text: Bilingual[] };
type Photo = { project?: string; file: string; alt: Bilingual; caption: Bilingual };
export const content = {
  biography,
  experience,
  leadership,
  philosophy,
  research,
  skills,
  profile,
  contact,
  cv,
} satisfies {
  biography: {
    story: Bilingual;
    home: Bilingual;
    intro: Chapter;
    move: Chapter;
    scholarship: Chapter & { note: Bilingual };
    work: Chapter;
    practice: Chapter;
    graduationStory: Chapter;
    degree: Bilingual;
    graduation: Bilingual;
    photos: Record<string, Photo>;
    album: string[];
    homeAlbum: string[];
    education: Bilingual;
    award: Bilingual;
    rank: Bilingual;
    journey: string[][];
    languages: string[];
  };
  experience: Experience[];
  leadership: {
    program: string;
    cohort: Bilingual;
    completion: Bilingual;
    duration: Bilingual;
    title: Bilingual;
    intro: Bilingual;
    takeaway: Bilingual;
    direction: Bilingual;
    homeTitle: Bilingual;
    preview: Bilingual;
    action: Bilingual;
    lessons: {
      title: Bilingual;
      reflection: Bilingual;
      practice: Bilingual;
    }[];
  };
  philosophy: {
    home: {belief: Bilingual; closing: Bilingual};
    title: Bilingual;
    belief: Bilingual;
    closing: Bilingual;
    milestones: { title: Bilingual; detail: Bilingual; x: number; y: number }[];
  };
  research: {
    title: string;
    year: number;
    doi: string;
    url: string;
    project: string;
    journal: string;
    programme: string;
    authors: string[];
    volume: number;
    issue: number;
    pages: string;
    number: string;
  };
  skills: { name: Bilingual; value: string; valueTr?: string }[];
  profile: {
    name: string;
    role: Bilingual;
    intro: Bilingual;
    headline: Bilingual;
    displayName: string[];
    home: Record<"personalLabel" | "signalHint" | "lab" | "shop" | "shopIntro" | "practice" | "practiceIntro" | "people", Bilingual>;
    availability: Bilingual;
    universityWork: {
      school: Bilingual;
      title: Bilingual;
      intro: Bilingual;
      topics: { art: string; title: Bilingual }[];
    };
    experienceIntro: Bilingual;
    experienceBeyond: {title: Bilingual; research: Bilingual; leadership: Bilingual};
    aircraft: {title:Bilingual;body:Bilingual}[];
    showPlaceholders: boolean;
    meta: Record<"projects" | "experience" | "cv", Bilingual>;
  };
  contact: {
    github: string;
    email: string;
    linkedin: string;
    heading: Bilingual;
    location: string;
    intro: Bilingual;
    availability: Bilingual;
  };
  cv: {
    pdf: Bilingual;
    summary: Bilingual;
    start: Bilingual;
    gpa: Bilingual;
    languages: Bilingual;
    leadership: Bilingual;
    projects: { slug: string; title: Bilingual; body: Bilingual }[];
    skills: { label: Bilingual; items: Bilingual }[];
    targets: Record<string, { role: Bilingual; summary: Bilingual }>;
  };
};

import type { Project } from "./project";
import record1 from "./content/projects/femtosecond-laser-research.json";
import record2 from "./content/projects/fourier-transform-visualizer.json";
import record3 from "./content/projects/ms5611-jetson-i2c.json";
import record4 from "./content/projects/orderlens.json";
import record5 from "./content/projects/pic-led-animation.json";
import record6 from "./content/projects/pid-boost-converter.json";
import record7 from "./content/projects/rc522-jetson-spi.json";
import record8 from "./content/projects/search-rescue-uav.json";
import record9 from "./content/projects/sellerlens.json";
import record10 from "./content/projects/yolo26-jetson-deepstream.json";
// JSON imports widen enum values to string. The build validates those values.
export const projectRecords = [
  record1,
  record2,
  record3,
  record4,
  record5,
  record6,
  record7,
  record8,
  record9,
  record10,
] satisfies (Omit<Project, "template" | "contentStatus" | "mediaMode" | "home"> & {
  home?: {
    group: string; title?: Bilingual; text?: Bilingual; study?: string;
    points?: {label: Bilingual; section: string; text: Bilingual}[];
  };
  template: string;
  contentStatus: string;
  mediaMode?: string;
})[];

import uav from "./content/cases/search-rescue-uav.json";
import laser from "./content/cases/femtosecond-laser-research.json";
export const researchEvidence = laser satisfies {
  models: { name: string; original: number[][]; augmented: number[][]; note?: Bilingual }[];
  materials: { name: Bilingual; file: string; panel: string; density: number; conductivity: number; heat: number; note: Bilingual }[];
  metrics: Bilingual[];
  folds: number;
  train: number;
  test: number;
  augmented: number;
  fluence: { reference: number; means: number[]; reductions: number[] };
  stages: { name: Bilingual; note: Bilingual }[];
  sections: Record<string, Bilingual>;
  copy: Record<string, Bilingual>;
};
interface CaseImage {
  file: string;
  width: number;
  height: number;
  caption: string[];
}
export const uavEvidence = uav satisfies {
  chapters: (string | string[])[][];
  labels: Record<string, string[]>;
  paths: Record<"flight" | "vision" | "prepare" | "runtime", string[][]>;
  metricLabels: string[][];
  splitNames: string[][];
  comparison: string[];
  overlap: Record<string, string[]>;
  deployText: string[];
  runtimeText: string[];
  challenge: string[];
  fieldText: string[];
  preparation: string[];
  hero: CaseImage;
  hardware: CaseImage[];
  field: CaseImage[];
  datasets: CaseImage[];
  counts: number[];
  models: { name: string; values: number[] }[];
  metrics: string[];
  video: string[];
  poster: string;
  pdf: string;
  documentation: string;
  resources: string[][];
};

import boost from "./content/cases/pid-boost-converter.json";
export const boostEvidence = boost satisfies {
  vin: number;
  frequency: number;
  inductance: number;
  capacitance: number;
  duty: {min: number; max: number; limit: number};
  tests: {target: number; mean: number; seconds: number; duty: number[]; trace: string; supply: string; fig: number}[];
  loads: {ohms: number; volts: number; meter: string}[];
  recovery: number[];
  stages: {name: Bilingual; body: Bilingual; images: string[]; fig: string}[];
  media: Record<string, {file: string; width: number; height: number; alt: Bilingual}>;
  copy: Record<string, Bilingual>;
};
import seller from "./content/cases/sellerlens.json";
import order from "./content/cases/orderlens.json";
import labels from "./content/cases/products.json";
type ProductTour = {
  intro:Bilingual; description:Bilingual; action:Bilingual; title:Bilingual;
  brief:Bilingual; note:Bilingual; tech:Bilingual; next:Bilingual;
  tour:{key:string;name:Bilingual;caption:Bilingual}[];
};
export const tourLabels = labels satisfies Record<string,Bilingual>;
export const pricingDemo = seller satisfies ProductTour & {
  groups:Bilingual[];fields:{key:string;value:number;label:Bilingual}[];
};
export const inventoryDemo = order satisfies ProductTour & {
  initial:number;quantity:number;returnQty:number;steps:Bilingual[];
  states:Record<string,{stage:number;title:Bilingual;body:Bilingual}>;
  actions:Record<string,Bilingual>;
};
import signal from "./content/cases/fourier-transform-visualizer.json";
import ms from "./content/cases/ms5611-jetson-i2c.json";
import rc from "./content/cases/rc522-jetson-spi.json";
type Wiring = {
  pins:{pin:number;signal:string;label:string;hint:Bilingual}[];
  selected:number; module:string; open:string; sequence:string[][]; steps:Bilingual[];
  copy:Record<string,Bilingual>;
};
export const sensorLab=ms satisfies Wiring & {coefficients:number[];ranges:number[][];datasheet:string};
export const tagLab=rc satisfies Wiring & {uid:string;message:string;blocks:number[]};
export const signalLab=signal satisfies {screen:string;controls:(string|number)[][];shapes:string[][];copy:Record<string,Bilingual>};
