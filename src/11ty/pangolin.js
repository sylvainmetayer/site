// Headers that let a build through Pangolin, in front of the homelab services:
// the access token of one resource, read from <PREFIX>_ACCESS_TOKEN_ID and
// <PREFIX>_ACCESS_TOKEN. None when they are not set.
export function pangolinHeaders(prefix, env = process.env) {
  const id = env[`${prefix}_ACCESS_TOKEN_ID`];
  const token = env[`${prefix}_ACCESS_TOKEN`];
  return id && token ? { 'P-Access-Token-Id': id, 'P-Access-Token': token } : {};
}
