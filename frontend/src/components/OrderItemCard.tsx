import { Link } from "@tanstack/react-router";
import type { Item } from "../features/items/item.types";

type OrderItemCardProps = {
  item: Item;
};

export default function OrderItemCard({ item }: OrderItemCardProps) {
  return (
    <Link
      to="/products/$productId"
      params={{ productId: item.product.id }}
      className="flex justify-between items-center p-3 border-2 border-(--primary-clr)/30 rounded-xl bg-(--primary-clr)/5 shadow-md hover:bg-(--primary-clr)/15"
      title={`View details for ${item.product.name}`}
    >
      <div className="flex items-center gap-4">
        <img
          src={item.product.imageUrl}
          alt={item.product.name}
          className="w-14 h-14 object-cover rounded-lg border border-(--primary-clr)/30"
        />
        <div className="space-y-1">
          <h3 className="font-semibold text-(--secondary-clr)">{item.product.name}</h3>
          <div className="flex items-center gap-3 text-sm text-(--text-clr-muted)">
            <span>
              Quantity: <span className="font-bold text-(--text-clr)">{item.quantity}</span>
            </span>

            <span className="size-1 bg-(--text-clr-muted) rounded-full" />

            <span className="font-bold text-(--text-clr)">${item.product.price.toFixed(2)}</span>
          </div>
        </div>
      </div>

      <p className="font-semibold text-lg">${(item.product.price * item.quantity).toFixed(2)}</p>
    </Link>
  );
}
