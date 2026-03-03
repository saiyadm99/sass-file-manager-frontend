const KEY = "sfm_token";
const ADMIN_KEY = "sfm_admin_token";

export function getToken() {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(KEY);
}
export function setToken(token: string) {
  localStorage.setItem(KEY, token);
}
export function clearToken() {
  localStorage.removeItem(KEY);
}

export function getAdminToken() {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(ADMIN_KEY);
}
export function setAdminToken(token: string) {
  localStorage.setItem(ADMIN_KEY, token);
}
export function clearAdminToken() {
  localStorage.removeItem(ADMIN_KEY);
}