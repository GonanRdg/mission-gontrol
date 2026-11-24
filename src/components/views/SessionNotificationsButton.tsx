import { useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { useRouter } from "@tanstack/react-router";
import { Btn } from "~/components/ui/Btn";
import { CardFrame } from "~/components/ui/CardFrame";
import { Icon, type IconName } from "~/components/ui/Icon";
import {
  requestDiagramNotificationOpen,
  requestSessionNotificationOpen,
  type AppNotification,
  type GitRemoteActionNotification,
} from "~/lib/session-notification-store";
import { isRovingKey, nextRovingIndex } from "~/lib/focus-zones";
import { useHideableMenu } from "~/lib/hideable-elements";
import { useHotkey } from "~/lib/use-hotkey";
import { useSettings } from "~/queries";
import { DEFAULT_HEADER_BUTTON_VISIBILITY } from "~/shared/header-buttons";
import { useSuspendAppDragRegion } from "~/lib/use-dismissable-menu";

export function SessionNotificationsButton({
  notifications,
  onClearNotification,
  onClearNotifications,
}: {
  notifications: AppNotification[];
  onClearNotification: (notification: AppNotification) => void;
  onClearNotifications: () => void;
}) {
  const router = useRouter();
  const { data: settings } = useSettings();
  const visible =
    settings?.headerButtons?.notifications ?? DEFAULT_HEADER_BUTTON_VISIBILITY.notifications;
  const { hideElementContextMenu, hideableMenu } = useHideableMenu();
  const [open, setOpen] = useState(false);
  useSuspendAppDragRegion(open);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLElement | null>(null);
  // Where Escape sends focus back: the element focused when the panel opened
  // (a terminal, for the shortcut), else the bell.
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const sorted = useMemo(
    () =>
      [...notifications].sort((a, b) => {
        const aTime = a.kind === "session-finished" ? a.finishedAt : a.createdAt;
        const bTime = b.kind === "session-finished" ? b.finishedAt : b.createdAt;
        return bTime - aTime;
      }),
    [notifications],
  );
  const visibleCount = Math.min(sorted.length, 9);
  const hasNotifications = sorted.length > 0;

  const openPanel = () => {
    const active = document.activeElement;
    returnFocusRef.current =
      active instanceof HTMLElement && active !== document.body ? active : null;
    setOpen(true);
  };

  const closeAndRestoreFocus = () => {
    setOpen(false);
    const target = returnFocusRef.current;
    requestAnimationFrame(() => {
      if (target?.isConnected) target.focus();
      else triggerRef.current?.focus();
    });
  };

  useHotkey(
    "notifications.open",
    (event) => {
      if (event.repeat) return;
      if (open) closeAndRestoreFocus();
      else openPanel();
    },
    { capture: true, enabled: visible },
  );

  // Opening moves focus onto the newest entry (or the panel when empty) so the
  // arrows work at once.
  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() => {
      const panel = panelRef.current;
      (panel?.querySelector<HTMLElement>("[data-notification-item]") ?? panel)?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [open]);

  const onListKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    if (!isRovingKey(event.key)) return;
    event.preventDefault();
    const items = Array.from(
      event.currentTarget.querySelectorAll<HTMLElement>("[data-notification-item]"),
    );
    const from = (event.target as HTMLElement).closest<HTMLElement>("[data-notification-item]");
    const next = nextRovingIndex(from ? items.indexOf(from) : -1, items.length, event.key);
    if (next != null) items[next]!.focus();
  };

  useEffect(() => {
    if (!open) return;
    const onDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeAndRestoreFocus();
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const openNotification = (notification: AppNotification) => {
    if (notification.kind === "session-finished") {
      requestSessionNotificationOpen(notification);
    } else if (notification.kind === "diagram-ready") {
      requestDiagramNotificationOpen(notification);
    }
    // git-remote-action rows have no Open button — nothing to navigate to.
    setOpen(false);
    void router.navigate({
      to: "/projects/$id",
      params: { id: notification.projectId },
    });
  };

  const clearNotifications = () => {
    onClearNotifications();
    setOpen(false);
    requestAnimationFrame(() => triggerRef.current?.focus());
  };

  const clearNotification = (notification: AppNotification) => {
    onClearNotification(notification);
    if (sorted.length <= 1) {
      setOpen(false);
      requestAnimationFrame(() => triggerRef.current?.focus());
    }
  };

  // Hidden from Settings → Interface (or right-click → Hide). Finish toasts and
  // OS notifications are separate settings and keep firing.
  if (!visible) return null;

  return (
    <div ref={rootRef} style={{ position: "relative", display: "inline-flex" }}>
      <button
        ref={triggerRef}
        type="button"
        className="mc-btn mc-btn-ghost mc-btn-md"
        onClick={() => (open ? setOpen(false) : openPanel())}
        onContextMenu={hideElementContextMenu("header-button:notifications")}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={
          hasNotifications
            ? `${sorted.length} notification${sorted.length === 1 ? "" : "s"}`
            : "Notifications"
        }
        title="Notifications"
        style={{ width: 42, padding: 0 }}
      >
        <span className="mc-btn-content">
          <Icon name="bell" size={13} />
        </span>
      </button>
      {hasNotifications && (
        <span
          aria-hidden
          style={{
            position: "absolute",
            top: 4,
            right: 4,
            minWidth: 16,
            height: 16,
            paddingInline: 4,
            borderRadius: 999,
            background: "var(--accent)",
            color: "#fff",
            boxShadow: "0 0 8px var(--accent-glow)",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: "var(--mono)",
            fontSize: 9,
            fontWeight: 800,
            lineHeight: 1,
            boxSizing: "border-box",
            pointerEvents: "none",
          }}
        >
          {visibleCount}
        </span>
      )}
      {open && (
        <CardFrame
          ref={panelRef}
          role="dialog"
          aria-label="Notifications"
          tabIndex={-1}
          solid
          style={{
            position: "absolute",
            top: "calc(100% + 8px)",
            right: 0,
            width: 380,
            maxWidth: "calc(100vw - 32px)",
            padding: 10,
            display: "flex",
            flexDirection: "column",
            gap: 8,
            boxShadow: "0 16px 36px rgba(0,0,0,0.46)",
            zIndex: 200,
            outline: "none",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              padding: "2px 2px 4px",
            }}
          >
            <div
              style={{
                color: "var(--text)",
                fontFamily: "var(--mono)",
                fontSize: 11,
                fontWeight: 800,
                letterSpacing: "0.08em",
                textTransform: "uppercase",
              }}
            >
              Notifications
            </div>
            <div style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
              <div
                style={{
                  color: "var(--text-faint)",
                  fontFamily: "var(--mono)",
                  fontSize: 10,
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {sorted.length}
              </div>
              {hasNotifications && (
                <Btn
                  type="button"
                  variant="ghost"
                  size="sm"
                  icon="trash"
                  onClick={clearNotifications}
                  aria-label="Clear all notifications"
                  title="Clear all notifications"
                >
                  Clear all
                </Btn>
              )}
            </div>
          </div>
          <div
            onKeyDown={onListKeyDown}
            style={{
              maxHeight: 320,
              overflowY: "auto",
              display: "flex",
              flexDirection: "column",
              gap: 6,
              paddingRight: 2,
            }}
          >
            {hasNotifications ? (
              sorted.map((notification) => (
                <NotificationRow
                  key={notificationKey(notification)}
                  notification={notification}
                  onOpen={() => openNotification(notification)}
                  onClear={() => clearNotification(notification)}
                />
              ))
            ) : (
              <div
                style={{
                  padding: "18px 8px",
                  color: "var(--text-dim)",
                  fontSize: 12,
                  textAlign: "center",
                }}
              >
                Finished sessions, ready diagrams, and git actions will appear here.
              </div>
            )}
          </div>
        </CardFrame>
      )}
      {hideableMenu}
    </div>
  );
}

function NotificationRow({
  notification,
  onOpen,
  onClear,
}: {
  notification: AppNotification;
  onOpen: () => void;
  onClear: () => void;
}) {
  const isDiagram = notification.kind === "diagram-ready";
  const isGit = notification.kind === "git-remote-action";
  const headline = isGit
    ? `${notification.title} — ${notification.projectName}`
    : isDiagram
      ? `Diagram ready — ${notification.projectName}`
      : `Session finished — ${notification.projectName}`;
  // Rows are single-line clipped, so a git entry's stderr only fits in the
  // native tooltip — the sticky toast is where it is meant to be read.
  const subtitle = isGit
    ? notification.detail.split("\n").find((line) => line.trim()) ?? ""
    : isDiagram
      ? notification.diagramTitle?.trim() || notification.taskTitle
      : notification.taskTitle;
  const detailTitle = isGit ? notification.detail || headline : subtitle;
  const timestamp = isGit || isDiagram ? notification.createdAt : notification.finishedAt;
  const openLabel = isDiagram ? `Open diagram ${subtitle}` : `Open ${subtitle}`;
  const isGitFailure = isGit && notification.tone === "error";
  const clearLabel = subtitle.trim() || headline;
  const accent = isGitFailure
    ? "color-mix(in srgb, var(--status-failed) 82%, white)"
    : "color-mix(in srgb, var(--accent) 76%, white)";

  return (
    <div
      role="none"
      data-notification-item=""
      className="mc-notification-row"
      tabIndex={-1}
      onKeyDown={(event) => {
        // Enter on the row itself opens it; Enter on its buttons stays their click.
        if (event.key !== "Enter" || event.target !== event.currentTarget || isGit) return;
        event.preventDefault();
        onOpen();
      }}
      style={{
        display: "grid",
        gridTemplateColumns: "minmax(0, 1fr) auto auto",
        gap: 8,
        alignItems: "center",
        padding: "10px 8px",
        border: "1px solid var(--border)",
        borderRadius: 8,
        background: isGitFailure
          ? "color-mix(in srgb, var(--status-failed) 8%, rgba(255,255,255,0.03))"
          : isDiagram
            ? "color-mix(in srgb, var(--accent) 6%, rgba(255,255,255,0.03))"
            : "rgba(255,255,255,0.03)",
      }}
    >
      <div style={{ minWidth: 0 }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            minWidth: 0,
          }}
        >
          {isDiagram && (
            <Icon
              name="chart"
              size={12}
              style={{
                color: "color-mix(in srgb, var(--accent) 76%, white)",
                flexShrink: 0,
              }}
            />
          )}
          {isGit && (
            <Icon
              name={GIT_ACTION_ICON[notification.action]}
              size={12}
              style={{ color: accent, flexShrink: 0 }}
            />
          )}
          <div
            style={{
              color: accent,
              fontSize: 12,
              fontWeight: 700,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
            title={headline}
          >
            {headline}
          </div>
        </div>
        <div
          style={{
            color: "var(--text-dim)",
            fontSize: 11,
            marginTop: 3,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
          title={detailTitle}
        >
          {subtitle}
        </div>
        <div
          style={{
            color: "var(--text-faint)",
            fontFamily: "var(--mono)",
            fontSize: 10,
            marginTop: 5,
          }}
        >
          {formatTimestamp(timestamp)}
        </div>
      </div>
      {isGit ? (
        // Nothing to open: a git action has no session or diagram behind it.
        <span />
      ) : (
        <Btn
          type="button"
          variant="primary"
          size="sm"
          onClick={onOpen}
          aria-label={openLabel}
        >
          Open
        </Btn>
      )}
      <Btn
        type="button"
        variant="ghost"
        size="sm"
        icon="x"
        onClick={onClear}
        aria-label={`Clear ${clearLabel}`}
        title={`Clear ${clearLabel}`}
        style={{ width: 28, padding: 0 }}
      />
    </div>
  );
}

const GIT_ACTION_ICON: Record<GitRemoteActionNotification["action"], IconName> = {
  fetch: "refresh",
  pull: "download",
  push: "upload",
  commit: "check",
};

function notificationKey(notification: AppNotification) {
  if (notification.kind === "diagram-ready") {
    return `diagram:${notification.projectId}:${notification.diagramId}`;
  }
  if (notification.kind === "git-remote-action") {
    return `git:${notification.projectId}:${notification.id}`;
  }
  return `session:${notification.projectId}:${notification.id}`;
}

function formatTimestamp(value: number) {
  try {
    return new Intl.DateTimeFormat(undefined, {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(value));
  } catch {
    return "Just now";
  }
}
