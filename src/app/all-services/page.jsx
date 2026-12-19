import { Loader2 } from "lucide-react";
import { Suspense } from "react";

import AllServices from "@/Components/services/AllServices";

export const metadata = {
  title: "All Services | Wedding Platform",
  description: "Explore all approved wedding services.",
};

export default function AllServicesPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[50vh] items-center justify-center">
          <Loader2 size={40} className="animate-spin text-rose-500" />
        </div>
      }
    >
      <AllServices />
    </Suspense>
  );
}
