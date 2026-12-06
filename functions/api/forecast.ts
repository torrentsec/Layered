// SPDX-License-Identifier: AGPL-3.0-or-later
// Copyright (c) 2026 torrentsec

// Gateway route only: the forecast service does the work.
import { handleForecast } from '../../services/forecast';

export const onRequestGet: PagesFunction = ({ request }) => handleForecast(request);
