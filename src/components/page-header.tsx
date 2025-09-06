import { Icons } from "@/components/icons";

type PageHeaderProps = {
  children?: React.ReactNode;
};

export function PageHeader({ children }: PageHeaderProps) {
  return (
    <header className="sticky top-0 z-10 w-full border-b bg-background/80 backdrop-blur-sm">
      <div className="container flex h-16 items-center">
        <div className="mr-4 flex items-center">
          <Icons.logo className="mr-2 h-6 w-6" />
          <h1 className="font-headline text-xl font-semibold">
            Ephemeral Insights
          </h1>
        </div>
        <div className="flex flex-1 items-center justify-end space-x-4">
          {children}
        </div>
      </div>
    </header>
  );
}
