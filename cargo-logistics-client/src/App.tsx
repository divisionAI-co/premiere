import "./App.css";
import "./output.css";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import ErrorPage from "./error-page";
import Layout from "./routes/Layout";
import Login from "./routes/Login";
import { ContextProvider } from "./context";
import Bancali from "./routes/Bancali";
import BancaliDetails from "./routes/Bancali/BancaliDetails";
import Magazines from "./routes/Magazines";
import MagazineDetails from "./routes/Magazines/MagazineDetails";
import Client from "./routes/Client";
import ClientDetails from "./routes/Client/ClientDetails";
import Users from "./routes/Users";
import Search from "./routes/Search";
import Objects from "./routes/Objects";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { getIsAuthenticatedUser } from "./helpers";
import "./NetworkInterceptors";
import ObjectDetails from "./routes/Objects/ObjectDetails";
import { Suspense } from "react";
import { SnackbarProvider } from "notistack";
import Activate from "./routes/Activate";
import FlaggedObjectsHandler from "./routes/FlaggedObjectsHandler";
import FirstReport from "./routes/Report";
import SecondReport from "./routes/Report/SecondReport";

function App() {
  const router = createBrowserRouter([
    {
      path: "/",
      element: <Layout />,
      errorElement: <ErrorPage />,
      children: [
        {
          path: "bancali",
          element: <Bancali />,
        },
        {
          path: "bancali/:bancaliId",
          element: <BancaliDetails />,
        },
        {
          path: "magazzini",
          element: <Magazines />,
        },
        {
          path: "magazzini/:magazziniId",
          element: <MagazineDetails />,
        },
        {
          path: "clients",
          element: <Client />,
        },
        {
          path: "clients/:clientId",
          element: <ClientDetails />,
        },
        {
          path: "users",
          element: <Users />,
        },
        {
          path: "first/report",
          element: <FirstReport />,
        },
        {
          path: "second/report",
          element: <SecondReport />,
        },
        {
          path: "search",
          element: <Search />,
        },
        {
          path: "objects",
          element: <Objects />,
        },
        {
          path: "objects/:typeId",
          element: <ObjectDetails />,
        },
        {
          path: "flaggedObjects",
          element: <FlaggedObjectsHandler />,
        },
      ],
    },
    {
      path: "activateAccount/:token",
      element: <Activate />,
    },
    {
      path: "/login",
      element: <Login setIsAuthenticated={() => {}} />,
      errorElement: <ErrorPage />,
    },
  ]);
  const queryClient = new QueryClient();

  return (
    <SnackbarProvider>
      <Suspense>
        <QueryClientProvider client={queryClient}>
          <ContextProvider preFilledUser={getIsAuthenticatedUser()}>
            <RouterProvider router={router} />
          </ContextProvider>
        </QueryClientProvider>
      </Suspense>
    </SnackbarProvider>
  );
}

export default App;
