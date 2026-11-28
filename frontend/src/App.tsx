import { QueryClientProvider } from "@tanstack/react-query";
import "./App.css";
import { queryClient } from "./api/queryClient";
import { BrowserRouter } from "react-router";
import MaxWidthWrapper from "./components/MaxWidthWrapper";
import Home from "./pages/Home";

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <MaxWidthWrapper>
          <Home />
        </MaxWidthWrapper>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
