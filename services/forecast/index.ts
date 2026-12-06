// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 torrentsec

// Forecast service: a cached MET Norway proxy. Stateless; owns no tables.
export { handleForecast } from './handler';
export { CACHE_SECONDS, USER_AGENT, metnoForecast, offsetFor, parseQuery, type Deps, type Query } from './metno-proxy';
