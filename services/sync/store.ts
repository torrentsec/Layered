// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 torrentsec

/** The sync service owns `sync_blobs`; no other service reads or writes it. */
export const SYNC_SQL = {
  getBlob: 'SELECT data, updated_at FROM sync_blobs WHERE code = ?1',
  putBlob:
    'INSERT INTO sync_blobs (code, data, updated_at) VALUES (?1, ?2, ?3) ' +
    'ON CONFLICT (code) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at',
  deleteBlob: 'DELETE FROM sync_blobs WHERE code = ?1',
} as const;
