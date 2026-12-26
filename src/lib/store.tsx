"use client";

import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useReducer, useRef, type ReactNode } from "react";
import * as api from "./api";
import { SAMPLE_CHATS, SAMPLE_DOCUMENTS } from "./mock-data";
import type { Chat, DocumentFile, LanguageCode, Message, Notice, SourcePassage } from "./types";
import { truncate, uid } from "./utils";

const DAILY_LIMIT = 20;

interface State {
  documents: DocumentFile[];
  chats: Chat[];
  activeChatId: string | null;
  /** Documents the next question searches. Mirrors the active chat's documentIds. */
  scope: string[];
  language: LanguageCode;
  questionsUsed: number;
  /** Source panel: which assistant message, and which passage to focus */
  openSources: { messageId: string; sourceId?: string } | null;
  notices: Notice[];
}

type Action =
  | { type: "doc/load"; docs: DocumentFile[] }
  | { type: "doc/add"; doc: DocumentFile }
  | { type: "doc/update"; id: string; patch: Partial<DocumentFile> }
  | { type: "doc/remove"; id: string }
  | { type: "scope/toggle"; id: string }
  | { type: "scope/set"; ids: string[] }
  | { type: "chat/new" }
  | { type: "chat/select"; id: string }
  | { type: "chat/create"; chat: Chat }
  | { type: "chat/delete"; id: string }
  | { type: "msg/add"; chatId: string; message: Message }
  | { type: "msg/update"; chatId: string; id: string; patch: Partial<Message> }
  | { type: "language/set"; language: LanguageCode }
  | { type: "quota/use" }
  | { type: "sources/open"; messageId: string; sourceId?: string }
  | { type: "sources/close" }
  | { type: "notice/push"; notice: Notice }
  | { type: "notice/dismiss"; id: string };

// The mock starts with demo data; the real backend starts empty and loads saved documents.
const initialState: State = {
  documents: api.USING_MOCK ? SAMPLE_DOCUMENTS : [],
  chats: api.USING_MOCK ? SAMPLE_CHATS : [],
  activeChatId: null,
  scope: api.USING_MOCK ? [SAMPLE_DOCUMENTS[0].id] : [],
  language: "om",
  questionsUsed: api.USING_MOCK ? 8 : 0,
  openSources: null,
  notices: [],
};

function mapChat(state: State, chatId: string, fn: (c: Chat) => Chat): State {
  return { ...state, chats: state.chats.map((c) => (c.id === chatId ? fn(c) : c)) };
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "doc/load": {
      // Keep uploads that started before the list arrived; default the scope to every ready document.
      const local = state.documents.filter((d) => !action.docs.some((s) => s.id === d.id));
      const scope = state.scope.length ? state.scope : action.docs.filter((d) => d.status === "ready").map((d) => d.id);
      return { ...state, documents: [...local, ...action.docs], scope };
    }
    case "doc/add":
      return { ...state, documents: [action.doc, ...state.documents] };
    case "doc/update": {
      const documents = state.documents.map((d) => (d.id === action.id ? { ...d, ...action.patch } : d));
      const newId = action.patch.id;
      if (!newId || newId === action.id) return { ...state, documents };
      // The temp id was replaced by the server id: re-point scope and chats at it
      const remap = (ids: string[]) => ids.map((s) => (s === action.id ? newId : s));
      return {
        ...state,
        documents,
        scope: remap(state.scope),
        chats: state.chats.map((c) => ({ ...c, documentIds: remap(c.documentIds) })),
      };
    }
    case "doc/remove":
      return {
        ...state,
        documents: state.documents.filter((d) => d.id !== action.id),
        scope: state.scope.filter((s) => s !== action.id),
      };
    case "scope/toggle":
    case "scope/set": {
      const scope =
        action.type === "scope/set"
          ? action.ids
          : state.scope.includes(action.id)
            ? state.scope.filter((s) => s !== action.id)
            : [...state.scope, action.id];
      const next = { ...state, scope };
      return state.activeChatId ? mapChat(next, state.activeChatId, (c) => ({ ...c, documentIds: scope })) : next;
    }
    case "chat/new":
      return { ...state, activeChatId: null, openSources: null };
    case "chat/select": {
      const chat = state.chats.find((c) => c.id === action.id);
      return chat ? { ...state, activeChatId: chat.id, scope: chat.documentIds, openSources: null } : state;
    }
    case "chat/create":
      return { ...state, chats: [action.chat, ...state.chats], activeChatId: action.chat.id };
    case "chat/delete":
      return {
        ...state,
        chats: state.chats.filter((c) => c.id !== action.id),
        activeChatId: state.activeChatId === action.id ? null : state.activeChatId,
        openSources: state.activeChatId === action.id ? null : state.openSources,
      };
    case "msg/add":
      return mapChat(state, action.chatId, (c) => ({ ...c, messages: [...c.messages, action.message] }));
    case "msg/update":
      return mapChat(state, action.chatId, (c) => ({
        ...c,
        messages: c.messages.map((m) => (m.id === action.id ? { ...m, ...action.patch } : m)),
      }));
    case "language/set":
      return { ...state, language: action.language };
    case "quota/use":
      return { ...state, questionsUsed: Math.min(DAILY_LIMIT, state.questionsUsed + 1) };
    case "sources/open":
      return { ...state, openSources: { messageId: action.messageId, sourceId: action.sourceId } };
    case "sources/close":
      return { ...state, openSources: null };
    case "notice/push":
      return { ...state, notices: [...state.notices.slice(-2), action.notice] };
    case "notice/dismiss":
      return { ...state, notices: state.notices.filter((n) => n.id !== action.id) };
  }
}

function useKukuStore() {
  const [state, dispatch] = useReducer(reducer, initialState);
  const abortRef = useRef<AbortController | null>(null);
  const stateRef = useRef(state);
  useLayoutEffect(() => {
    stateRef.current = state;
  });

  const notify = useCallback((tone: Notice["tone"], text: string) => {
    const id = uid();
    dispatch({ type: "notice/push", notice: { id, tone, text } });
    setTimeout(() => dispatch({ type: "notice/dismiss", id }), 4500);
  }, []);

  const trackIndexing = useCallback(
    async (localId: string, serverId: string, name: string) => {
      try {
        const { pages } = await api.waitForIndexing(serverId);
        dispatch({ type: "doc/update", id: localId, patch: { status: "ready", id: serverId, pages } });
        notify("success", `${name} is ready. Ask away.`);
      } catch (err) {
        const message = err instanceof Error ? err.message : "Indexing failed";
        // Switch to the server id so "Remove" deletes the failed row on the server too.
        dispatch({ type: "doc/update", id: localId, patch: { status: "error", error: message, id: serverId } });
        notify("error", `${name}: ${message}`);
      }
    },
    [notify],
  );

  // Load saved documents once, and resume watching any that are still being indexed.
  const loadedRef = useRef(false);
  useEffect(() => {
    if (api.USING_MOCK || loadedRef.current) return;
    loadedRef.current = true; // React dev mode runs effects twice
    api
      .listDocuments()
      .then((docs) => {
        dispatch({ type: "doc/load", docs });
        for (const d of docs) if (d.status === "processing") trackIndexing(d.id, d.id, d.name);
      })
      .catch((err) => notify("error", err instanceof Error ? err.message : "Could not load documents"));
  }, [notify, trackIndexing]);

  const removeDocument = useCallback(
    async (id: string) => {
      dispatch({ type: "doc/remove", id });
      try {
        await api.deleteDocument(id);
      } catch (err) {
        notify("error", err instanceof Error ? err.message : "Could not remove document");
      }
    },
    [notify],
  );

  const uploadFiles = useCallback(
    async (files: FileList | File[]) => {
      for (const file of Array.from(files)) {
        const problem = api.validateFile(file);
        if (problem) {
          notify("error", problem);
          continue;
        }
        const tempId = uid();
        dispatch({
          type: "doc/add",
          doc: { id: tempId, name: file.name, sizeBytes: file.size, status: "uploading", progress: 0 },
        });
        dispatch({ type: "scope/toggle", id: tempId });
        let serverId: string;
        try {
          const { id, pages } = await api.uploadDocument(file, (progress) =>
            dispatch({ type: "doc/update", id: tempId, patch: { progress } }),
          );
          serverId = id;
          dispatch({ type: "doc/update", id: tempId, patch: { status: "processing", progress: 100, pages } });
        } catch (err) {
          const message = err instanceof Error ? err.message : "Upload failed";
          dispatch({ type: "doc/update", id: tempId, patch: { status: "error", error: message } });
          notify("error", `${file.name}: ${message}`);
          continue;
        }
        await trackIndexing(tempId, serverId, file.name);
      }
    },
    [notify, trackIndexing],
  );

  const sendQuestion = useCallback(
    async (question: string) => {
      const s = stateRef.current;
      const text = question.trim();
      if (!text) return;
      if (s.questionsUsed >= DAILY_LIMIT) {
        notify("error", "You have used all of today's questions.");
        return;
      }
      const readyScope = s.scope.filter((id) => s.documents.find((d) => d.id === id)?.status === "ready");
      if (readyScope.length === 0) {
        notify("info", "Select or upload at least one ready document first.");
        return;
      }

      let chatId = s.activeChatId;
      if (!chatId) {
        chatId = uid();
        dispatch({
          type: "chat/create",
          chat: { id: chatId, title: truncate(text, 40), documentIds: s.scope, messages: [] },
        });
      }

      const language = s.language;
      dispatch({
        type: "msg/add",
        chatId,
        message: { id: uid(), role: "user", content: text, language, status: "done" },
      });
      const answerId = uid();
      dispatch({
        type: "msg/add",
        chatId,
        message: { id: answerId, role: "assistant", content: "", language, status: "thinking" },
      });
      dispatch({ type: "quota/use" });

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      const cid = chatId;

      try {
        await api.ask(
          { question: text, language, documentIds: readyScope },
          {
            signal: controller.signal,
            onSources: (sources: SourcePassage[]) =>
              dispatch({ type: "msg/update", chatId: cid, id: answerId, patch: { sources } }),
            onText: (content) =>
              dispatch({ type: "msg/update", chatId: cid, id: answerId, patch: { content, status: "streaming" } }),
          },
        );
        dispatch({ type: "msg/update", chatId: cid, id: answerId, patch: { status: "done" } });
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          dispatch({ type: "msg/update", chatId: cid, id: answerId, patch: { status: "stopped" } });
        } else {
          const message = err instanceof Error ? err.message : "Something went wrong";
          dispatch({ type: "msg/update", chatId: cid, id: answerId, patch: { status: "error", error: message } });
        }
      } finally {
        if (abortRef.current === controller) abortRef.current = null;
      }
    },
    [notify],
  );

  const stop = useCallback(() => abortRef.current?.abort(), []);

  const activeChat = useMemo(
    () => state.chats.find((c) => c.id === state.activeChatId) ?? null,
    [state.chats, state.activeChatId],
  );

  const isAnswering = !!activeChat?.messages.some((m) => m.status === "thinking" || m.status === "streaming");

  return {
    state,
    dispatch,
    activeChat,
    isAnswering,
    questionsLeft: DAILY_LIMIT - state.questionsUsed,
    dailyLimit: DAILY_LIMIT,
    uploadFiles,
    removeDocument,
    sendQuestion,
    stop,
    notify,
  };
}

type Store = ReturnType<typeof useKukuStore>;
const StoreContext = createContext<Store | null>(null);

export function KukuProvider({ children }: { children: ReactNode }) {
  const store = useKukuStore();
  return <StoreContext.Provider value={store}>{children}</StoreContext.Provider>;
}

export function useKuku() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useKuku must be used inside <KukuProvider>");
  return ctx;
}
