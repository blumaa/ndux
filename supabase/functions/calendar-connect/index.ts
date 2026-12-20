import { userDb } from "../_shared/client.ts";
import { functionsBaseUrl, required } from "../_shared/env.ts";
import { createConnectHandler } from "./handler.ts";

const get = (k: string) => Deno.env.get(k);

Deno.serve(createConnectHandler({
  cfg: {
    clientId: required(get, "GOOGLE_CLIENT_ID"),
    clientSecret: required(get, "GOOGLE_CLIENT_SECRET"),
    redirectUri: `${functionsBaseUrl(get)}/calendar-oauth-callback`,
    stateSecret: required(get, "OAUTH_STATE_SECRET"),
    siteOrigin: get("SITE_ORIGIN") ?? "",
  },
  nowSec: () => Math.floor(Date.now() / 1000),
  isAdmin: async (authorization) => {
    const { data, error } = await userDb(get, authorization).rpc<boolean>("is_admin");
    if (error) throw new Error(error.message);
    return data === true;
  },
}));
