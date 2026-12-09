"use client";

import { AlertCircle, Check, FileText, Loader2, X } from "lucide-react";
import { useKutkut } from "@/lib/store";
import type { DocumentFile } from "@/lib/types";
import { cn, fileExtension, formatBytes } from "@/lib/utils";

export function DocumentRow({ doc, detailed }: { doc: DocumentFile; detailed?: boolean }) {
  const { state, dispatch } = useKutkut();
  const selected = state.scope.includes(doc.id);
  const ready = doc.status === "ready";

  const meta =
    doc.status === "uploading"
      ? `Uploading · ${doc.progress}%`
      : doc.status === "processing"
        ? "Indexing passages…"
        : doc.status === "error"
          ? (doc.error ?? "Upload failed")
          : [doc.pages && `${doc.pages} pages`, formatBytes(doc.sizeBytes)].filter(Boolean).join(" · ");

  return (
    <div
      className={cn(
        "group relative flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm transition-colors",
        selected
          ? "bg-brand-500/10 text-fg dark:bg-brand-500/[0.14]"
          : "text-fg/80 hover:bg-surface-2 dark:hover:bg-white/[0.04]",
      )}
    >
      <button
        type="button"
        role="checkbox"
        aria-checked={selected}
        disabled={doc.status === "error"}
        onClick={() => dispatch({ type: "scope/toggle", id: doc.id })}
        className="absolute inset-0 rounded-lg focus-visible:outline-2 focus-visible:outline-brand-500"
        aria-label={`${selected ? "Exclude" : "Include"} ${doc.name} in search`}
      />
      <span
        className={cn(
          "relative grid size-6 shrink-0 place-items-center rounded-md text-[9px] font-bold uppercase",
          doc.status === "error"
            ? "bg-red-500/10 text-red-500"
            : selected
              ? "bg-brand-500 text-white"
              : "bg-surface-2 text-muted dark:bg-white/[0.06]",
        )}
      >
        {doc.status === "uploading" || doc.status === "processing" ? (
          <Loader2 className="size-3.5 animate-spin" />
        ) : doc.status === "error" ? (
          <AlertCircle className="size-3.5" />
        ) : selected ? (
          <Check className="size-3.5" strokeWidth={2.5} />
        ) : detailed ? (
          fileExtension(doc.name) || <FileText className="size-4" />
        ) : (
          <FileText className="size-3.5" strokeWidth={1.75} />
        )}
      </span>
      <span className="pointer-events-none relative min-w-0 flex-1">
        <span className="block truncate font-medium">{doc.name}</span>
        {(detailed || !ready) && (
          <span className={cn("block truncate text-xs", doc.status === "error" ? "text-red-500" : "text-subtle")}>
            {meta}
          </span>
        )}
        {doc.status === "uploading" && (
          <span className="mt-1.5 block h-1 overflow-hidden rounded-full bg-line">
            <span
              className="block h-full rounded-full bg-brand-500 transition-[width] duration-200"
              style={{ width: `${doc.progress}%` }}
            />
          </span>
        )}
      </span>
      {doc.status !== "uploading" && doc.status !== "processing" && (
        <button
          type="button"
          onClick={() => dispatch({ type: "doc/remove", id: doc.id })}
          aria-label={`Remove ${doc.name}`}
          title="Remove"
          className="relative grid size-7 place-items-center rounded-lg text-subtle opacity-0 transition hover:bg-surface hover:text-fg focus-visible:opacity-100 group-hover:opacity-100 dark:hover:bg-white/10"
        >
          <X className="size-3.5" />
        </button>
      )}
    </div>
  );
}
