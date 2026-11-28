import { api } from "./axios";
import { END_POINTS } from "./paths";

const url = (path: string, id?: string) =>
  id ? path.replace(":id", id) : path;

export const getServerInfo = () =>
  api.get(url(END_POINTS.serverInfo)).then((response) => response.data);
