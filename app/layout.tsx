import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "The Gjakova Residence — A considered place to call home",
  description:
    "A considered digital presentation of an apartment for sale in Gjakova, Kosovo. Explore the property, its details, and its location.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
