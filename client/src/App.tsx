import { Route, Router as BaseRouter, Switch } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import NotFound from "@/pages/not-found";
import Home from "@/pages/Home";

// The demo answers at its own address and under the website's path, so the base depends on the address.
const sitePath = import.meta.env.BASE_URL.replace(/\/$/, "");
const { pathname } = window.location;
const routerBase = pathname === sitePath || pathname.startsWith(`${sitePath}/`) ? sitePath : "";

function Router() {
  return (
    <BaseRouter base={routerBase}>
      <Switch>
        <Route path="/" component={Home} />
        <Route component={NotFound} />
      </Switch>
    </BaseRouter>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Router />
      <Toaster />
    </QueryClientProvider>
  );
}

export default App;
