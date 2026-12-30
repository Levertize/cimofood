"use client";

import { Toaster } from "sonner";

export default function AppToaster() {
  return (
    <Toaster
      position="bottom-center"
      toastOptions={{
        style: {
          background: "#ffe14d",
          color: "#1c1710",
          border: "3px solid #1c1710",
          boxShadow: "5px 5px 0 #1c1710",
          borderRadius: "10px",
          fontFamily: "var(--font-body), sans-serif",
          fontWeight: 700,
        },
      }}
    />
  );
}
