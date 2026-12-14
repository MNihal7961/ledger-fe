import { QueryClientProvider } from "@tanstack/react-query";
import React from "react";
import { BrowserRouter } from "react-router";
import { ToastContainer } from "react-toastify";
import AuthProvider from "./context/auth/AuthProvider.tsx";
import AppRoutes from "./routes/AppRoutes.tsx";
import { queryClient } from "./services/api/queryClient.ts";
import "./styles/toast.scss";

const App: React.FC = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
        <ToastContainer
          position="top-right"
          autoClose={4000}
          newestOnTop
          theme="light"
        />
      </BrowserRouter>
    </QueryClientProvider>
  );
};

export default App;
