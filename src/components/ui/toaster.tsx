import { useToast } from "@/hooks/use-toast";
import {
  Toast,
  ToastClose,
  ToastDescription,
  ToastProvider,
  ToastTitle,
  ToastViewport,
} from "@/components/ui/toast";

export function Toaster() {
  const { toasts } = useToast();
  const renderToastItem = (
    { id, title, description, action, ...props }: any,
    index: number,
  ) => {
    return (
      <Toast key={id ?? index} {...props}>
        <div className="grid gap-1">
          {title && <ToastTitle>{title}</ToastTitle>}
          {description && <ToastDescription>{description}</ToastDescription>}
        </div>
        {action}
        <ToastClose />
      </Toast>
    );
  };

  return (
    <ToastProvider>
      {toasts.map(renderToastItem)}
      <ToastViewport />
    </ToastProvider>
  );
}
