export type Language = 'pt-BR' | 'en-US';

export interface ResumeExperience {
  role: string;
  company: string;
  period: string;
  bullets: string[];
}

export interface ResumeProject {
  name: string;
  stack: string;
  url?: string;
  description: string;
}

export interface ResumeEducation {
  degree: string;
  institution: string;
  year: string;
}

export interface StructuredResume {
  fullName: string;
  title: string;
  contact: string;
  summary: string;
  skills: string[];
  experience: ResumeExperience[];
  projects?: ResumeProject[];
  education: ResumeEducation[];
  certifications?: string[];
}

export interface AtsScoreBreakdown {
  total: number;
  contact: number; // máx 20
  sections: number; // máx 25
  impactAndVerbs: number; // máx 30
  keywords: number; // máx 25
}

export interface AnalysisResult {
  atsScoreBefore: number;
  atsScoreAfter: number;
  breakdownBefore?: AtsScoreBreakdown;
  breakdownAfter?: AtsScoreBreakdown;
  matchedKeywords: string[];
  missingKeywords: string[];
  improvements: string[];
  coverLetter: string;
  linkedinHeadline: string;
  linkedinAbout: string;
  optimizedResume: StructuredResume;
}
