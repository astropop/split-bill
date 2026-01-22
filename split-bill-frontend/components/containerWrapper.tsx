import { cn } from "@/lib/utils";

function PageWrapper({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className='bg-background flex min-h-svh w-full items-center justify-center p-6 md:p-10'
      {...props}
    ></div>
  );
}

function ContainerWrapper({
  children,
  className,
  containerClassName,
  ...props
}: React.ComponentProps<"div"> & {
  containerClassName?: string;
}) {
  return (
    <div
      data-slot='page-wrapper'
      className={cn("w-full max-w-sm", className)}
      {...props}
    >
      {children}
    </div>
  );
}

export { PageWrapper, ContainerWrapper };
