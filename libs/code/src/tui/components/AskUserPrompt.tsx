import { Box } from "@hermes/ink";
import type { UserQuestionState } from "../../runtime/reducer.js";
import { useTheme } from "../ThemeContext.js";
import { Fg } from "../themed.js";

interface AskUserPromptProps {
  question: UserQuestionState;
}

export function AskUserPrompt({ question }: AskUserPromptProps) {
  const { color } = useTheme();
  return (
    <Box
      flexDirection="column"
      borderStyle="double"
      borderColor={color.accent as `#${string}`}
      paddingX={1}
      marginBottom={1}
    >
      <Fg bold c="accent">
        Agent question
      </Fg>
      <Fg c="text" wrap="wrap">
        {question.question}
      </Fg>
      {question.options?.length ? (
        <Box marginTop={1} flexDirection="column">
          {question.options.map((opt, i) => (
            <Fg key={opt} c="muted">
              [{i + 1}] {opt}
            </Fg>
          ))}
        </Box>
      ) : null}
      <Box marginTop={1}>
        <Fg c="text">Type your answer and press Enter · Esc cancel</Fg>
      </Box>
    </Box>
  );
}
