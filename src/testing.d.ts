export declare const TEST_KEY: string;

export type MockReply = unknown | { status: number; body?: unknown; headers?: Record<string, string> };
export type MockRoute = MockReply | ((url: URL) => MockReply | Promise<MockReply>);

export interface MockCall {
  url: string;
  path: string;
  query: Record<string, string>;
  headers: Record<string, string>;
}

export declare function mockFetch(routes?: Record<string, MockRoute>): typeof fetch & { calls: MockCall[] };
