import { queryOptions } from "@tanstack/react-query";
import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { toast } from "react-toastify";
import Footer from "../../components/Footer";
import Header from "../../components/Header";
import { usersApi } from "../../features/users/users.api";
import { usersKeys } from "../../features/users/users.keys";

const findMeQuery = queryOptions({
  queryKey: usersKeys.me,
  queryFn: () => usersApi.findMe(),
});

export const Route = createFileRoute("/(protected)")({
  component: ProtectedRouteLayout,
  beforeLoad: async ({ context, location }) => {
    try {
      const user = await context.queryClient.ensureQueryData(findMeQuery);

      if (!user) {
        throw new Error();
      }
    } catch {
      toast.info("You must be logged in to access this page");
      throw redirect({
        to: "/login",
        search: { redirect: location.href },
      });
    }
  },
});

function ProtectedRouteLayout() {
  return (
    <>
      <Header />

      <main className="min-h-screen mt-26 px-4">
        <Outlet />
      </main>

      <Footer />
    </>
  );
}
