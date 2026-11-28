import { useQuery } from "@tanstack/react-query";
import { getServerInfoQueryOption } from "../api/queryOptions";

function Home() {
  const { data, isPending, error } = useQuery(getServerInfoQueryOption());

  return (
    <div>
      Home
      <h1 className="text-3xl text-red-600">Hello world</h1>
      {error ? (
        <h1>Couldn't fetch the data</h1>
      ) : isPending ? (
        <h1>Loading...</h1>
      ) : (
        <>
          <p>{data.project_name}</p>
        </>
      )}
    </div>
  );
}

export default Home;
