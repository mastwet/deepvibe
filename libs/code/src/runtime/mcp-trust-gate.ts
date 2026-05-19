export class McpTrustGate {
  private pendingTrustId?: string;
  private resolver?: (trusted: boolean) => void;

  async request(trustId: string): Promise<boolean> {
    this.pendingTrustId = trustId;
    return new Promise((resolve) => {
      this.resolver = resolve;
    });
  }

  resolve(trustId: string, trusted: boolean): boolean {
    if (this.pendingTrustId !== trustId) return false;
    this.resolver?.(trusted);
    this.pendingTrustId = undefined;
    this.resolver = undefined;
    return true;
  }
}
