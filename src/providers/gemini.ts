// Uwaga: brak importu "server-only" — używany także przez worker (poza bundlerem Next.js).
import { GoogleGenAI, Type } from "@google/genai";

const MODEL = "gemini-2.5-flash";

export interface ArticleDraft {
  title: string;
  lead: string;
  content: string;
  seoTitle: string;
  metaDescription: string;
  keywords: string;
  tagNames: string[];
  suggestedImageQuery: string;
  facebookPost: string;
}

const ARTICLE_DRAFT_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING },
    lead: { type: Type.STRING },
    content: { type: Type.STRING },
    seoTitle: { type: Type.STRING },
    metaDescription: { type: Type.STRING },
    keywords: { type: Type.STRING },
    tagNames: { type: Type.ARRAY, items: { type: Type.STRING } },
    suggestedImageQuery: { type: Type.STRING },
    facebookPost: { type: Type.STRING },
  },
  required: [
    "title",
    "lead",
    "content",
    "seoTitle",
    "metaDescription",
    "keywords",
    "tagNames",
    "suggestedImageQuery",
    "facebookPost",
  ],
};

export interface GenerateArticleDraftInput {
  apiKey: string;
  sourceTitle: string;
  sourceSummary: string | null;
  sourceLink: string | null;
}

export interface GenerateArticleDraftResult {
  draft: ArticleDraft;
  estimatedTokens: number;
}

/**
 * Reporter AI: tworzy własny tekst na podstawie faktów ze źródła — nigdy nie
 * kopiuje treści artykułu konkurencyjnego portalu. Autorstwo jest ustawiane
 * osobno przez wołający kod (dozwolone etykiety z prompt.md), nie przez model.
 */
export async function generateArticleDraft(input: GenerateArticleDraftInput): Promise<GenerateArticleDraftResult> {
  const ai = new GoogleGenAI({ apiKey: input.apiKey });

  const prompt = [
    "Jesteś Reporterem AI lokalnego portalu informacyjnego dla Bielska-Białej.",
    "Na podstawie poniższych faktów ze źródła napisz WŁASNYM językiem krótki artykuł informacyjny po polsku.",
    "Nie kopiuj zdań ze źródła, nie twórz fikcyjnych szczegółów, trzymaj się podanych faktów.",
    "",
    `Tytuł źródła: ${input.sourceTitle}`,
    input.sourceSummary ? `Streszczenie źródła: ${input.sourceSummary}` : "Streszczenie źródła: (brak)",
    input.sourceLink ? `Link źródła: ${input.sourceLink}` : "Link źródła: (brak)",
    "",
    "Zwróć JSON zgodny ze schematem: title (tytuł artykułu), lead (lead, 1-2 zdania),",
    "content (pełna treść, kilka akapitów), seoTitle (max 70 znaków), metaDescription (max 160 znaków),",
    "keywords (słowa kluczowe rozdzielone przecinkami), tagNames (lista 2-5 tagów),",
    "suggestedImageQuery (krótkie zapytanie do wyszukania zdjęcia), facebookPost (propozycja posta promującego artykuł).",
  ].join("\n");

  const response = await ai.models.generateContent({
    model: MODEL,
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: ARTICLE_DRAFT_SCHEMA,
    },
  });

  const text = response.text;
  if (!text) {
    throw new Error("Dostawca AI nie zwrócił treści odpowiedzi.");
  }

  const draft = JSON.parse(text) as ArticleDraft;
  const estimatedTokens = response.usageMetadata?.totalTokenCount ?? 0;

  return { draft, estimatedTokens };
}

export interface ArticleUpdateDraft {
  title: string;
  lead: string;
  content: string;
  seoTitle: string;
  metaDescription: string;
  keywords: string;
  tagNames: string[];
  updateNote: string;
}

const ARTICLE_UPDATE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING },
    lead: { type: Type.STRING },
    content: { type: Type.STRING },
    seoTitle: { type: Type.STRING },
    metaDescription: { type: Type.STRING },
    keywords: { type: Type.STRING },
    tagNames: { type: Type.ARRAY, items: { type: Type.STRING } },
    updateNote: { type: Type.STRING },
  },
  required: ["title", "lead", "content", "seoTitle", "metaDescription", "keywords", "tagNames", "updateNote"],
};

export interface GenerateArticleUpdateInput {
  apiKey: string;
  existingTitle: string;
  existingContent: string;
  newFactTitle: string;
  newFactSummary: string | null;
  newFactLink: string | null;
}

export interface GenerateArticleUpdateResult {
  draft: ArticleUpdateDraft;
  estimatedTokens: number;
}

/**
 * Reporter AI — Etap V (aktualizowanie artykułów): łączy nowy fakt z nowego
 * źródła z już istniejącym artykułem dotyczącym tego samego zdarzenia.
 * Zachowuje niesprzeczne wcześniejsze fakty, dopisuje nowe, nigdy nie usuwa
 * informacji bez powodu (historia zmian zachowywana jest osobno przez
 * wołający kod). `updateNote` ma krótko opisać co się zmieniło — trafia do
 * historii wersji.
 */
export async function generateArticleUpdate(input: GenerateArticleUpdateInput): Promise<GenerateArticleUpdateResult> {
  const ai = new GoogleGenAI({ apiKey: input.apiKey });

  const prompt = [
    "Jesteś Reporterem AI lokalnego portalu informacyjnego dla Bielska-Białej.",
    "Masz już opublikowany/przygotowany artykuł o pewnym zdarzeniu. Dotarł nowy komunikat z innego źródła,",
    "dotyczący tego samego zdarzenia. Zaktualizuj artykuł: zachowaj niesprzeczne wcześniejsze fakty,",
    "dopisz nowe informacje, nie kopiuj zdań ze źródła, pisz własnym językiem po polsku.",
    "Jeśli nowy fakt jest sprzeczny z wcześniejszą treścią (np. inna liczba ofiar/rannych), zaznacz to",
    "wprost w treści artykułu jako rozbieżność w doniesieniach, nie wybieraj samodzielnie która wersja jest prawdziwa.",
    "",
    `Dotychczasowy tytuł: ${input.existingTitle}`,
    `Dotychczasowa treść: ${input.existingContent}`,
    "",
    `Nowy fakt — tytuł źródła: ${input.newFactTitle}`,
    input.newFactSummary ? `Nowy fakt — streszczenie: ${input.newFactSummary}` : "Nowy fakt — streszczenie: (brak)",
    input.newFactLink ? `Nowy fakt — link: ${input.newFactLink}` : "Nowy fakt — link: (brak)",
    "",
    "Zwróć JSON zgodny ze schematem: title, lead, content (pełna zaktualizowana treść),",
    "seoTitle (max 70 znaków), metaDescription (max 160 znaków), keywords, tagNames (lista 2-5 tagów),",
    "updateNote (jedno krótkie zdanie po polsku opisujące co dokładnie zmieniło się w tej aktualizacji).",
  ].join("\n");

  const response = await ai.models.generateContent({
    model: MODEL,
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: ARTICLE_UPDATE_SCHEMA,
    },
  });

  const text = response.text;
  if (!text) {
    throw new Error("Dostawca AI nie zwrócił treści odpowiedzi.");
  }

  const draft = JSON.parse(text) as ArticleUpdateDraft;
  const estimatedTokens = response.usageMetadata?.totalTokenCount ?? 0;

  return { draft, estimatedTokens };
}
