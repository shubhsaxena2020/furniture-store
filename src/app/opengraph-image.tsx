import { ogCard, OG_SIZE } from "@/lib/og";

export const alt = "Darukala Furniture, Kanpur: furniture made to measure";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return ogCard({ title: "Furniture made to measure in Kanpur", subtitle: "Sofas, beds, wardrobes and dining sets in sheesham and mango wood" });
}
