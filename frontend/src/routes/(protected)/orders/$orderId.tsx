import { queryOptions, useMutation, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import type { HttpStatusCode } from "axios";
import {
  ArrowLeft,
  Calendar,
  CheckCircle,
  Hash,
  MapPin,
  Package,
  ShoppingBag,
  User as UserIcon,
  XCircle,
} from "lucide-react";
import { toast } from "react-toastify";
import LoadingSpinner from "../../../components/LoadingSpinner";
import PageTitle from "../../../components/PageTitle";
import type { Status } from "../../../features/orders/order.types";
import { ordersApi } from "../../../features/orders/orders.api";
import { ordersKeys } from "../../../features/orders/orders.keys";
import { usersApi } from "../../../features/users/users.api";
import { usersKeys } from "../../../features/users/users.keys";
import { handleError } from "../../../lib/utils/utils";
import OrderItemCard from "../../../components/OrderItemCard";

const orderStatuses: {
  label: string;
  value: Status | "ALL";
  color: string;
  bgColor: string;
  Icon: React.ElementType;
}[] = [
  {
    label: "All",
    value: "ALL",
    color: "text-(--text-clr)",
    bgColor: "bg-(--text-clr)/10",
    Icon: ShoppingBag,
  },
  {
    label: "Pending",
    value: "PENDING",
    color: "text-amber-500",
    bgColor: "bg-amber-500/15",
    Icon: ShoppingBag,
  },
  {
    label: "Packaging",
    value: "PACKAGING",
    color: "text-blue-500",
    bgColor: "bg-blue-500/15",
    Icon: Package,
  },
  {
    label: "Delivered",
    value: "DELIVERED",
    color: "text-emerald-500",
    bgColor: "bg-emerald-500/15",
    Icon: CheckCircle,
  },
  {
    label: "Cancelled",
    value: "CANCELED",
    color: "text-red-500",
    bgColor: "bg-red-500/15",
    Icon: XCircle,
  },
];

const findMeQuery = queryOptions({
  queryKey: usersKeys.me,
  queryFn: () => usersApi.findMe(),
});

const findOneOrderQuery = (orderId: string) =>
  queryOptions({
    queryKey: ordersKeys.details(orderId),
    queryFn: () => ordersApi.findOne(orderId),
  });

export const Route = createFileRoute("/(protected)/orders/$orderId")({
  loader: async ({ params, context }) => {
    const { orderId } = params;

    try {
      const order = await context.queryClient.ensureQueryData(findOneOrderQuery(orderId));

      if (!order) {
        throw new Error();
      }
    } catch (err) {
      handleError(err);
      throw notFound();
    }
  },
  component: OrderDetailsPage,
});

function OrderDetailsPage() {
  const { orderId } = Route.useParams();

  const { data: user, isLoading: isUserLoading, error: userError } = useSuspenseQuery(findMeQuery);

  const {
    data: order,
    isLoading: isOrderLoading,
    error: orderError,
  } = useSuspenseQuery(findOneOrderQuery(orderId));

  const cancelOrderMutation = useMutation({
    mutationFn: ({ orderId }: { orderId: string }) => ordersApi.cancelOrder(orderId),
    onSuccess: () => {},
    onError: (err) => handleError(err),
  });

  const getStatusInfo = (status: Status) => {
    return orderStatuses.find((s) => s.value === status);
  };

  const handleCancelOrder = () => {
    if (!order) {
      toast.error("No order found to cancel.");
      return;
    }

    if (!confirm("Are you sure you want to cancel this order?")) {
      return;
    }

    cancelOrderMutation.mutate(
      { orderId: order.id },
      {
        onSuccess: (data: { status: HttpStatusCode; message: string }) => {
          toast.success(data.message);
        },
      },
    );
  };

  if (isOrderLoading || isUserLoading) {
    return <LoadingSpinner />;
  }

  if (orderError || userError) {
    handleError(orderError || userError);
    return;
  }

  return (
    <main className="max-w-5xl mx-auto p-4 md:p-8">
      <PageTitle title="Order Details" />

      <Link
        to="/orders"
        className="inline-flex items-center gap-2 mb-6 text-(--text-clr-muted) hover:text-(--primary-clr) font-semibold"
      >
        <ArrowLeft className="size-5" />
        Back to Orders
      </Link>
      <section className="bg-(--bg-clr) text-(--text-clr) rounded-2xl shadow-2xl border-2 border-(--primary-clr)/30 overflow-hidden">
        <div className="flex items-center justify-between p-6 border-b border-(--primary-clr)/30 bg-(--primary-clr)/5">
          <div className="flex items-center gap-4">
            <Hash
              className={`size-10 p-2.5 rounded-lg ${getStatusInfo(order?.status)?.bgColor} ${getStatusInfo(order.status)?.color}`}
            />

            <div>
              <h1 className="text-2xl font-bold">Order Details</h1>
              <p className="text-(--text-clr-muted) text-sm">Order #{order.id}</p>
            </div>
          </div>
        </div>

        <div className="p-6 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="flex items-center gap-4 p-4 bg-(--primary-clr)/10 rounded-xl">
              <Package
                className={`size-9 p-2 rounded-lg ${getStatusInfo(order.status)?.bgColor} ${getStatusInfo(order.status)?.color}`}
              />

              <div className="flex flex-col gap-0.5">
                <span className="text-xs text-(--text-clr-muted) uppercase tracking-wider font-bold">
                  Status
                </span>
                <span className="font-bold">{order.status}</span>
              </div>
            </div>

            <div className="flex items-center gap-4 p-4 bg-(--primary-clr)/10 rounded-xl">
              <Calendar className="size-9 p-2 rounded-lg bg-indigo-500/15 text-indigo-500" />

              <div className="flex flex-col gap-0.5">
                <span className="text-xs text-(--text-clr-muted) uppercase tracking-wider font-bold">
                  Placed On
                </span>
                <span className="font-bold">
                  {new Date(order.createdAt).toLocaleDateString("en-US", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-4 p-4 bg-(--primary-clr)/10 rounded-xl">
              <MapPin className="size-9 p-2 rounded-lg bg-orange-500/15 text-orange-500" />

              <div className="flex flex-col gap-0.5 min-w-0">
                <span className="text-xs text-(--text-clr-muted) uppercase tracking-wider font-bold">
                  Shipping Address
                </span>
                <span className="font-bold truncate" title={user?.address}>
                  {user.address}
                </span>
              </div>
            </div>

            {user.role !== "ADMIN" && (
              <div className="flex items-center gap-4 p-4 bg-(--primary-clr)/10 rounded-xl">
                <div className="p-2 rounded-lg bg-blue-500/15 text-blue-500">
                  <UserIcon className="size-5" />
                </div>
                <div>
                  <p className="text-xs text-(--text-clr-muted) uppercase tracking-wider font-bold">
                    Customer
                  </p>
                  <p className="font-bold">@{user.email.split("@")[0]}</p>
                </div>
              </div>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between px-1">
              <h2 className="font-bold text-xl flex items-center gap-2">
                <ShoppingBag className="size-5" />
                Order Items
              </h2>
              <span className="text-(--text-clr-muted)">
                {order.items.length} {order.items.length === 1 ? "item" : "items"}
              </span>
            </div>

            <div className="space-y-3 mt-4">
              {order.items.map((item, i) => (
                <OrderItemCard key={`order-item-${i}`} item={item} />
              ))}
            </div>
          </div>
        </div>

        <hr className="border-(--text-clr-muted)/30" />

        <div className="p-4 bg-(--primary-clr)/5 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className="text-xl font-bold">Total Cost:</span>
            <span className="text-3xl font-bold text-(--secondary-clr) bg-(--secondary-clr)/10 py-1.5 px-6 rounded-xl">
              ${order.totalCost.toFixed(2)}
            </span>
          </div>

          {order.status === "PENDING" && (
            <button
              type="button"
              className="cursor-pointer flex items-center justify-center gap-2 bg-red-500/10 text-red-500 py-3 px-8 rounded-xl font-bold border-2 border-red-500/20 hover:bg-red-500 hover:text-(--text-clr) active:scale-[97%] disabled:opacity-50"
              onClick={handleCancelOrder}
              disabled={cancelOrderMutation.isPending}
            >
              <XCircle className="size-5" />
              {cancelOrderMutation.isPending ? "Cancelling..." : "Cancel Order"}
            </button>
          )}
        </div>
      </section>
    </main>
  );
}
