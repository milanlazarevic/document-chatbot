import { QueryClientProvider } from "@tanstack/react-query";
import "./App.css";
import { BrowserRouter, Route, Routes } from "react-router";
import MaxWidthWrapper from "./components/MaxWidthWrapper";
import Home from "./pages/Home";
import Chat from "./pages/Chat";
import { QueryClient } from "@tanstack/react-query";

const queryClient = new QueryClient();

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <MaxWidthWrapper>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/chat" element={<Chat />} />
          </Routes>
        </MaxWidthWrapper>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
