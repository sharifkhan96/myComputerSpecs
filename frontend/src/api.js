import axios from "axios";

const client = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000/api",
});

export const fetchSpecs = () => client.get("/specs/").then((r) => r.data);
export const fetchStatus = () => client.get("/status/").then((r) => r.data);
export const fetchProcesses = (limit = 10, sortBy = "cpu") =>
  client.get("/processes/", { params: { limit, sort_by: sortBy } }).then((r) => r.data);
export const fetchProcessDetail = (pid) => client.get(`/processes/${pid}/`).then((r) => r.data);
export const terminateProcess = (pid) => client.post(`/processes/${pid}/terminate/`).then((r) => r.data);
export const fetchHistory = (params) => client.get("/history/", { params }).then((r) => r.data);
export const fetchSettings = () => client.get("/settings/").then((r) => r.data);
export const updateSettings = (historyEnabled) =>
  client.post("/settings/", { history_enabled: historyEnabled }).then((r) => r.data);
