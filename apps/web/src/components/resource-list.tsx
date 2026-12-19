import { Check, ExternalLink, FileText, PlayCircle } from "lucide-react";
import { toggleResourceDone } from "@/app/(app)/study-actions";
import { cn } from "@/lib/utils";
import { VideoPlayer } from "@/components/video-player";

export interface ResourceItem {
  id: string;
  title: string;
  provider: string;
  url: string;
  format: string;
  cost: string;
  estimatedMinutes: number | null;
  done: boolean;
  /** True when the app measured the viewing; false when the learner ticked it. */
  verified: boolean;
  embedYoutubeId: string | null;
  watchedPercent: number;
}

const FORMAT_LABEL: Record<string, string> = { video: "Video", playlist: "Playlist", article: "Article", documentation: "Docs", pdf: "PDF", interactive: "Interactive", practice_test: "Practice test", course: "Course", book: "Book", rfc: "RFC", other: "Link" };

/**
 * Study material. Videos that allow embedding play in place and are measured; everything else opens in a new
 * tab, where the app can't see it, so its checkbox is the learner's own record.
 */
export function ResourceList({ items }: { items: ResourceItem[] }) {
  return (
    <ul className="divide-y">
      {items.map((r) => {
        const Icon = r.format === "video" || r.format === "playlist" || r.format === "course" ? PlayCircle : FileText;
        return (
          <li key={r.id} className="flex items-start gap-3 px-5 py-3">
            <form action={toggleResourceDone} className="pt-0.5">
              <input type="hidden" name="resourceId" value={r.id} />
              <button
                type="submit"
                role="checkbox"
                aria-checked={r.done}
                aria-label={`${r.done ? "Watched" : "Not watched yet"}: ${r.title}`}
                title={r.done ? "Mark as not watched" : "Mark as watched (your own record; the app can't see other sites)"}
                className={cn(
                  "inline-flex size-5 items-center justify-center rounded-md border transition-colors",
                  r.done ? "border-accent bg-accent text-accent-text" : "border-border-strong bg-surface hover:bg-surface-2",
                )}
              >
                {r.done ? <Check className="size-3.5" strokeWidth={3} aria-hidden /> : null}
              </button>
            </form>
            <div className="min-w-0 flex-1">
              <a href={r.url} target="_blank" rel="noopener noreferrer" className={cn("group inline-flex items-start gap-1.5 font-medium hover:text-accent", r.done && "text-text-2 line-through decoration-text-3/50")}>
                <Icon className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
                <span>
                  {r.title}
                  <ExternalLink className="ml-1 inline size-3 text-text-3 group-hover:text-accent" aria-label="(opens in a new tab)" />
                </span>
              </a>
              <p className="mt-0.5 pl-5.5 text-xs text-text-3">
                {r.provider} · {FORMAT_LABEL[r.format] ?? r.format}
                {r.estimatedMinutes ? ` · ${r.estimatedMinutes} min` : ""}
                {r.cost !== "free" ? ` · ${r.cost}` : " · free"}
                {r.done ? (r.verified ? " · watched in the app" : " · marked by you") : ""}
              </p>
              {r.embedYoutubeId ? (
                <div className="pl-5.5">
                  <VideoPlayer resourceId={r.id} youtubeId={r.embedYoutubeId} title={r.title} initialPercent={r.watchedPercent} />
                </div>
              ) : null}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
