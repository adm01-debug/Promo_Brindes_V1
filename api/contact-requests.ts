import type { ApiRequest, ApiResponse } from './_lib/apiTypes.js';
import { handleLeadRequest } from './_lib/leadHandler.js';

export default async function handler(request: ApiRequest, response: ApiResponse) {
  await handleLeadRequest('contact', request, response);
}
