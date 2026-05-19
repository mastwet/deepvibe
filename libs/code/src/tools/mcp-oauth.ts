import { createServer } from "node:http";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { URL } from "node:url";
import type { OAuthClientProvider } from "@modelcontextprotocol/sdk/client/auth.js";
import { auth } from "@modelcontextprotocol/sdk/client/auth.js";
import type {
  OAuthClientInformationMixed,
  OAuthClientMetadata,
  OAuthTokens,
} from "@modelcontextprotocol/sdk/shared/auth.js";
import type { McpOAuthConfig } from "../config/mcp.js";
import { openUrlInBrowser } from "../terminal/open-url.js";
import { CLI_NAME, OAUTH_CLIENT_NAME } from "../cli/constants.js";
import { defaultMcpOAuthDir } from "../config/paths.js";

export async function mcpOAuthDir(): Promise<string> {
  return defaultMcpOAuthDir();
}

interface StoredOAuthSession {
  clientInformation?: OAuthClientInformationMixed;
  tokens?: OAuthTokens;
  codeVerifier?: string;
}

async function loadSession(path: string): Promise<StoredOAuthSession> {
  try {
    const raw = await readFile(path, "utf8");
    return JSON.parse(raw) as StoredOAuthSession;
  } catch {
    return {};
  }
}

async function saveSession(
  path: string,
  session: StoredOAuthSession,
): Promise<void> {
  await mkdir(await mcpOAuthDir(), { recursive: true });
  await writeFile(path, JSON.stringify(session, null, 2), "utf8");
}

export class FileOAuthClientProvider implements OAuthClientProvider {
  private session: StoredOAuthSession;

  private constructor(
    private readonly sessionPath: string,
    private readonly oauth: McpOAuthConfig,
    private readonly onRedirect: (url: URL) => void,
  ) {
    this.session = {};
  }

  static async create(
    serverName: string,
    oauth: McpOAuthConfig,
    onRedirect: (url: URL) => void = (url) => {
      void openUrlInBrowser(url.toString());
      console.log(`Open in browser: ${url.toString()}`);
    },
  ): Promise<FileOAuthClientProvider> {
    const sessionPath = join(await mcpOAuthDir(), `${serverName}.json`);
    const provider = new FileOAuthClientProvider(sessionPath, oauth, onRedirect);
    provider.session = await loadSession(sessionPath);
    return provider;
  }

  get redirectUrl(): string {
    const port = this.oauth.redirectPort ?? 3333;
    return `http://127.0.0.1:${port}/callback`;
  }

  get clientMetadata(): OAuthClientMetadata {
    return {
      client_name: this.oauth.clientName ?? OAUTH_CLIENT_NAME,
      redirect_uris: [this.redirectUrl],
      grant_types: ["authorization_code", "refresh_token"],
      response_types: ["code"],
      token_endpoint_auth_method: "none",
      ...(this.oauth.clientId ? { client_id: this.oauth.clientId } : {}),
    };
  }

  clientInformation(): OAuthClientInformationMixed | undefined {
    return this.session.clientInformation;
  }

  async saveClientInformation(
    clientInformation: OAuthClientInformationMixed,
  ): Promise<void> {
    this.session.clientInformation = clientInformation;
    await saveSession(this.sessionPath, this.session);
  }

  tokens(): OAuthTokens | undefined {
    return this.session.tokens;
  }

  async saveTokens(tokens: OAuthTokens): Promise<void> {
    this.session.tokens = tokens;
    await saveSession(this.sessionPath, this.session);
  }

  redirectToAuthorization(authorizationUrl: URL): void {
    this.onRedirect(authorizationUrl);
  }

  async saveCodeVerifier(codeVerifier: string): Promise<void> {
    this.session.codeVerifier = codeVerifier;
    await saveSession(this.sessionPath, this.session);
  }

  codeVerifier(): string {
    if (!this.session.codeVerifier) {
      throw new Error(`OAuth code verifier missing — restart \`${CLI_NAME} mcp auth\``);
    }
    return this.session.codeVerifier;
  }
}

function startOAuthCallbackServer(
  port: number,
  timeoutMs: number,
): { waitForCode: () => Promise<string>; close: () => void } {
  let server: ReturnType<typeof createServer> | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const waitForCode = () =>
    new Promise<string>((resolve, reject) => {
    server = createServer((req, res) => {
      try {
        const url = new URL(req.url ?? "/", `http://127.0.0.1:${port}`);
        if (url.pathname !== "/callback") {
          res.writeHead(404);
          res.end("Not found");
          return;
        }
        const code = url.searchParams.get("code");
        const error = url.searchParams.get("error");
        if (error) {
          res.writeHead(400, { "Content-Type": "text/plain" });
          res.end(`Authorization failed: ${error}`);
          reject(new Error(error));
          return;
        }
        if (!code) {
          res.writeHead(400, { "Content-Type": "text/plain" });
          res.end("Missing authorization code");
          reject(new Error("Missing authorization code"));
          return;
        }
        res.writeHead(200, { "Content-Type": "text/html" });
        res.end(
          "<html><body><p>Authorization complete. You can close this tab and return to the terminal.</p></body></html>",
        );
        resolve(code);
      } catch (err) {
        reject(err);
      }
    });

    server!.listen(port, "127.0.0.1", () => {
      console.log(`OAuth callback listening on http://127.0.0.1:${port}/callback`);
    });

    server!.on("error", reject);
    timer = setTimeout(() => {
      reject(new Error(`OAuth callback timed out after ${timeoutMs}ms`));
    }, timeoutMs);
  });

  return {
    waitForCode,
    close: () => {
      if (timer) clearTimeout(timer);
      server?.close();
    },
  };
}

export async function runMcpOAuthLogin(
  serverName: string,
  serverUrl: string,
  oauth: McpOAuthConfig,
): Promise<void> {
  const provider = await FileOAuthClientProvider.create(serverName, oauth);
  const port = oauth.redirectPort ?? 3333;

  const { waitForCode, close } = startOAuthCallbackServer(
    port,
    oauth.timeoutMs ?? 120_000,
  );

  try {
    let result = await auth(provider, { serverUrl });

    if (result === "AUTHORIZED") {
      console.log(`MCP server "${serverName}" is already authorized.`);
      return;
    }

    if (result !== "REDIRECT") {
      throw new Error(`Unexpected OAuth state for "${serverName}": ${result}`);
    }

    const code = await waitForCode();
  result = await auth(provider, { serverUrl, authorizationCode: code });

    if (result !== "AUTHORIZED") {
      throw new Error(`OAuth failed for "${serverName}" (result: ${result})`);
    }

    console.log(
      `Authorized MCP server "${serverName}". Tokens saved under ${await mcpOAuthDir()}`,
    );
  } finally {
    close();
  }
}

export async function createMcpOAuthProvider(
  serverName: string,
  oauth: McpOAuthConfig,
): Promise<FileOAuthClientProvider> {
  return FileOAuthClientProvider.create(serverName, oauth, (url) => {
    void openUrlInBrowser(url.toString());
  });
}
