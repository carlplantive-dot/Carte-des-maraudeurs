import type { Metadata } from "next";
import Moderation from "@/components/admin/Moderation";

export const metadata: Metadata = {
  title: "Modération",
  robots: { index: false, follow: false },
};

export default function PageAdmin() {
  return <Moderation />;
}
