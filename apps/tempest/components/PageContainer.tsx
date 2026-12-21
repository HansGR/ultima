import { cva } from "cva";

export type PageContainerProps = {
  children: React.ReactNode;
  gutters?: boolean;
};

// Fills the space between header and footer, but never shrinks below its
// content: on a short window the page scrolls instead of sliding the
// tracker's controls underneath the footer.
const pageStyles = cva(
  ["WC-page flex flex-col gap-8 items-center grow shrink-0"],
  {
    variants: {
      gutters: {
        true: ["px-4", "justify-around"],
        false: [],
      },
    },
    defaultVariants: {
      gutters: true,
    },
  },
);

export const PageContainer = ({
  children,
  gutters = true,
}: PageContainerProps) => {
  return <main className={pageStyles({ gutters })}>{children}</main>;
};
