
export interface SectionContent {
  english: string;
  bengali: string;
}

export interface AssignmentData {
  objective: SectionContent;
  principle: SectionContent;
  apparatus: SectionContent;
  procedure: SectionContent;
  precautions: SectionContent;
  conclusion: SectionContent;
}

export type AssignmentSectionKey = keyof AssignmentData;

export const sectionTitles: Record<AssignmentSectionKey, { english: string; bengali: string }> = {
    objective: { english: "Objective", bengali: "উদ্দেশ্য" },
    principle: { english: "Principle", bengali: "মূলতত্ত্ব" },
    apparatus: { english: "Apparatus", bengali: "প্রয়োজনীয় যন্ত্রপাতি" },
    procedure: { english: "Procedure", bengali: "কাজের ধারা" },
    precautions: { english: "Precautions", bengali: "সাবধানতা" },
    conclusion: { english: "Conclusion", bengali: "মন্তব্য" },
};

export interface GroundingChunk {
  web?: {
    uri: string;
    title: string;
  };
  maps?: {
    uri: string;
    title: string;
  };
}

export interface ChatMessage {
  role: 'user' | 'model' | 'system';
  content: string;
}