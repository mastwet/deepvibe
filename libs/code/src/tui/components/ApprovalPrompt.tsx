import { Box } from "@hermes/ink";
import type { ApprovalState } from "../../runtime/reducer.js";
import { useTheme } from "../ThemeContext.js";
import { Fg } from "../themed.js";
import { DiffPreview } from "./DiffPreview.js";

interface ApprovalPromptProps {
  approval: ApprovalState;
}

export function ApprovalPrompt({ approval }: ApprovalPromptProps) {
  const { color } = useTheme();
  return (
    <Box
      flexDirection="column"
      borderStyle="double"
      borderColor={color.approval as `#${string}`}
      paddingX={1}
      marginBottom={1}
    >
      <Fg bold c="approval">
        Approval required — {approval.toolName} ({approval.riskLevel} risk)
      </Fg>
      <Fg c="text" wrap="wrap">
        {approval.description}
      </Fg>
      {approval.diffLines?.length ? (
        <DiffPreview
          summary={approval.diffSummary}
          lines={approval.diffLines}
        />
      ) : approval.diffPreview ? (
        <Box marginTop={1} flexDirection="column">
          <Fg c="muted">Diff preview:</Fg>
          <Fg c="tool">{approval.diffPreview}</Fg>
        </Box>
      ) : null}
      <Box marginTop={1}>
        <Fg c="ok">[a]</Fg>
        <Fg c="text"> approve </Fg>
        <Fg c="muted">· </Fg>
        <Fg c="error">[r]</Fg>
        <Fg c="text"> reject </Fg>
        <Fg c="muted">· </Fg>
        <Fg c="warn">[A]</Fg>
        <Fg c="text"> always allow </Fg>
        <Fg c="muted">· Esc cancel overlay</Fg>
      </Box>
    </Box>
  );
}
