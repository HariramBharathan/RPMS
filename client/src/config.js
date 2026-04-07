const trimTrailingSlash = (value = "") => value.replace(/\/+$/, "");

const apiUrlFromEnv = trimTrailingSlash(process.env.REACT_APP_API_URL || "");
const serverUrlFromEnv = trimTrailingSlash(process.env.REACT_APP_SERVER_URL || "");
const isBrowser = typeof window !== "undefined";
const isLocalhost =
  isBrowser &&
  ["localhost", "127.0.0.1"].includes(window.location.hostname);

const inferServerBaseUrl = (apiUrl) =>
  apiUrl.endsWith("/api") ? apiUrl.slice(0, -4) : apiUrl;

export const API_BASE_URL =
  apiUrlFromEnv || (isLocalhost ? "http://localhost:4000/api" : "/api");

export const SERVER_BASE_URL =
  serverUrlFromEnv ||
  (apiUrlFromEnv ? inferServerBaseUrl(apiUrlFromEnv) : "") ||
  (isLocalhost ? "http://localhost:4000" : "");

export const buildUploadUrl = (filename) =>
  `${SERVER_BASE_URL}/uploads/${encodeURIComponent(filename)}`;
