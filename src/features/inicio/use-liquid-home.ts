import { useEffect, type RefObject } from "react";

export function useLiquidHome(root: RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    if (!root.current || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let active = true;
    let dispose: (() => void) | undefined;
    const idle = requestIdleCallback(() => {
      void import("./liquid-home-engine").then(({ createLiquidHome}) => {
        if (active && root.current) dispose = createLiquidHome(root.current);
});
});
    return () => {
      active = false;
      cancelIdleCallback(idle);
      dispose?.();
};
  }, [root]);
}
