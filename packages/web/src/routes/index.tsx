import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  component: RouteComponent,
});

function RouteComponent() {
  const { rpc } = Route.useRouteContext();

  const q = useQuery(rpc.health.get.queryOptions());

  return <div>{q.data?.status}</div>;
}
