// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 torrentsec

// The slice of D1 the services use. Narrow on purpose, so tests can stand
// in an in-memory fake and the real D1Database still satisfies it. Each
// service owns its own tables and SQL; nothing here knows about any of them.
export interface Statement {
  bind(...values: unknown[]): Statement;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  run(): Promise<unknown>;
}

export interface Database {
  prepare(sql: string): Statement;
}
