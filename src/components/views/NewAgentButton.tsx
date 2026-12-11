import { Btn } from "~/components/ui/Btn";
import { HotkeyTooltip, Tooltip } from "~/components/ui/Tooltip";
import type { Project } from "~/db/schema";

const ICON_ONLY = { width: 32, minWidth: 32, paddingInline: 0 } as const;

export function NewAgentButton({
  project,
  onPrimary,
  onConfigure,
  onNewRow,
  disabled,
  compact,
}: {
  project: Project;
  onPrimary: () => void;
  onConfigure: () => void;
  /** When set (grid view), adds a segment that starts the session in a fresh grid row. */
  onNewRow?: () => void;
  disabled?: boolean;
  /** Icon-only segments, for toolbars that share a row with other icon buttons. */
  compact?: boolean;
}) {
  const remembered = !!(project.rememberAgentSettings && project.savedAgent);
  const segmentStyle = compact ? ICON_ONLY : { minWidth: 52, paddingInline: 0 };

  const newRowSegment = onNewRow && (
    <HotkeyTooltip action="session.newRow" label="New session in a new row">
      <Btn
        variant="ghost"
        icon="row-plus"
        onClick={onNewRow}
        disabled={disabled}
        aria-label="New session in a new row"
        className={
          remembered
            ? "mc-btn-attached-left mc-btn-attached-right mc-btn-new-session-row"
            : "mc-btn-attached-left mc-btn-new-session-row"
        }
        style={segmentStyle}
      />
    </HotkeyTooltip>
  );

  const attachedRight = !!onNewRow || remembered;
  const primary = (
    <HotkeyTooltip
      action="agent.new"
      label={remembered ? `Start ${project.savedAgent} session directly` : undefined}
    >
      <Btn
        variant="primary"
        icon="plus"
        onClick={onPrimary}
        disabled={disabled}
        aria-label={compact ? "New session" : undefined}
        className={attachedRight ? "mc-btn-attached-right mc-btn-new-session" : "mc-btn-new-session"}
        style={compact ? ICON_ONLY : undefined}
      >
        {compact ? null : "New session"}
      </Btn>
    </HotkeyTooltip>
  );

  return (
    <div style={{ display: "inline-flex", alignItems: "center", gap: 0 }}>
      {primary}
      {newRowSegment}
      {remembered && (
        <Tooltip content="Change session settings">
          <Btn
            variant="ghost"
            icon="settings"
            onClick={onConfigure}
            disabled={disabled}
            aria-label="Change session settings"
            className="mc-btn-attached-left mc-btn-new-session-config"
            style={segmentStyle}
          />
        </Tooltip>
      )}
    </div>
  );
}
