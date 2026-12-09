export type LanguageCode = "en" | "om" | "am" | "ti";

export interface Language {
  code: LanguageCode;
  /** English name, e.g. "Amharic" */
  label: string;
  /** Name in the language itself, e.g. "አማርኛ" */
  nativeLabel: string;
  placeholder: string;
  greeting: string;
}

export type DocumentStatus = "uploading" | "processing" | "ready" | "error";

export interface DocumentFile {
  id: string;
  name: string;
  sizeBytes: number;
  pages?: number;
  status: DocumentStatus;
  /** 0–100, meaningful while uploading */
  progress: number;
  error?: string;
}

export interface SourcePassage {
  id: string;
  documentId: string;
  documentName: string;
  page: number;
  text: string;
  /** Substring of `text` to highlight as the matched span */
  highlight?: string;
  /** Retrieval similarity, 0–1 */
  score: number;
}

export type MessageStatus = "thinking" | "streaming" | "done" | "stopped" | "error";

export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  language: LanguageCode;
  status: MessageStatus;
  sources?: SourcePassage[];
  error?: string;
}

export interface Chat {
  id: string;
  title: string;
  documentIds: string[];
  messages: Message[];
}

export type SidebarView = "chats" | "documents" | "history";

export interface Notice {
  id: string;
  tone: "info" | "success" | "error";
  text: string;
}
