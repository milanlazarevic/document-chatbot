import type { ReactNode } from "react";

interface MaxWidthWrapperProps {
  children: ReactNode;
}

const MaxWidthWrapper = ({ children }: MaxWidthWrapperProps) => {
  return (
    <div
      style={{
        height: "100%",
        width: "100%",
        maxWidth: "1280px",
        margin: "0 auto",
        boxSizing: "border-box",
      }}
    >
      {children}
    </div>
  );
};

export default MaxWidthWrapper;
