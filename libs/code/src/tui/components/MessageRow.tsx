import { Box } from "@hermes/ink";
import type { TranscriptMessage } from "../../runtime/reducer.js";
import { Fg } from "../themed.js";
import { Markdown } from "./Markdown.js";
import { StreamCursor } from "./StreamCursor.js";
import { StreamingMarkdown } from "./StreamingMarkdown.js";

interface MessageRowProps {
  message: TranscriptMessage;
}

export function MessageRow({ message }: MessageRowProps) {
  const label = message.role === "user" ? "You" : "Agent";
  const colorKey = message.role === "user" ? "user" : "assistant";
  const useMd = message.role === "assistant" && message.content.length > 0;

  return (
    <Box flexDirection="column" marginBottom={1}>
      <Box>
        <Fg bold c={colorKey}>
          {label}
        </Fg>
        <StreamCursor streaming={message.streaming} />
      </Box>
      {useMd ? (
        message.streaming ? (
          <StreamingMarkdown text={message.content} />
        ) : (
          <Markdown text={message.content} />
        )
      ) : (
        <Fg c="text" wrap="wrap">
          {message.content || " "}
        </Fg>
      )}
    </Box>
  );
}
