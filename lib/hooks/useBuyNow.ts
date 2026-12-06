import { useRouter } from "next/navigation";
import { useCart, type CartItem } from "@/lib/cart/store";

/**
 * «Приобрести»: предмет в корзину и сразу на оформление. Количество всегда 1 —
 * повторный клик позицию не дублирует. Общий для BuyButton и липкой панели.
 */
export function useBuyNow(item: CartItem): () => void {
  const router = useRouter();
  const add = useCart((s) => s.add);
  return () => {
    add(item);
    router.push("/cart");
  };
}
