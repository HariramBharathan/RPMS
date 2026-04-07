const trimTrailingSlash = (value = "") => value.replace(/\/+$/, "");

const DEFAULT_SERVER_URL =
  "https://research-project-management-system.onrender.com";
const apiUrlFromEnv = trimTrailingSlash(process.env.REACT_APP_API_URL || "");
const serverUrlFromEnv = trimTrailingSlash(process.env.REACT_APP_SERVER_URL || "");

const inferServerBaseUrl = (apiUrl) =>
  apiUrl.endsWith("/api") ? apiUrl.slice(0, -4) : apiUrl;

export const API_BASE_URL =
  apiUrlFromEnv || `${DEFAULT_SERVER_URL}/api`;

export const SERVER_BASE_URL =
  serverUrlFromEnv ||
  (apiUrlFromEnv ? inferServerBaseUrl(apiUrlFromEnv) : DEFAULT_SERVER_URL);

export const buildUploadUrl = (filename) =>
  `${SERVER_BASE_URL}/uploads/${encodeURIComponent(filename)}`;
