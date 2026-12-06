import { quiversApplyAction, quiversGet, quiversSetEnabled } from "../api/generated/sdk.gen";
import type { QuiverActionRequest } from "../api/generated/types.gen";
import { apiOptions } from "./api";

export default {
  async setEnabled(slug: string, enabled: boolean) {
    return (await quiversSetEnabled({ ...apiOptions, path: { slug }, body: { enabled } })).data;
  },
  async get(slug: string, signal?: AbortSignal) {
    return (await quiversGet({ ...apiOptions, path: { slug }, signal })).data;
  },
  async applyAction(slug: string, body: QuiverActionRequest) {
    return (await quiversApplyAction({ ...apiOptions, path: { slug }, body })).data;
  },
};
