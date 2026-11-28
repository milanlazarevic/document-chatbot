import { queryOptions } from "@tanstack/react-query";
import { getServerInfo } from "./api";

export function getServerInfoQueryOption() {
  return queryOptions({
    queryKey: ["serverInfo"],
    queryFn: getServerInfo,
  });
}
