import { Leaf } from "lucide-react";

export function Brand() {
  return (
    <div className="flex items-center gap-2.5 font-semibold tracking-tight">
      <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
        <Leaf className="size-5" />
      </span>
      <span className="text-lg">
        PocketSales <span className="text-primary">AI</span>
      </span>
    </div>
  );
}
