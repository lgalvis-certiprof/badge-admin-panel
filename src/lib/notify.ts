import { toast } from "sonner";
import { CheckCircle, AlertTriangle, Info, XCircle, Loader2 } from "lucide-react";
import { createElement } from "react";

interface NotifyOptions {
  description?: string;
  duration?: number;
  position?: "top-left" | "top-center" | "top-right" | "bottom-left" | "bottom-center" | "bottom-right";
}

export const notify = {
  success: (message: string, options?: NotifyOptions) => {
    return toast.success(message, {
      description: options?.description,
      duration: options?.duration || 4000,
      icon: createElement(CheckCircle, { className: "h-4 w-4 text-green-600" }),
      style: {
        background: "hsl(var(--success-light))",
        border: "1px solid hsl(var(--success) / 0.2)",
        color: "hsl(var(--success))",
      }
    });
  },

  error: (message: string, options?: NotifyOptions) => {
    return toast.error(message, {
      description: options?.description,
      duration: options?.duration || 5000,
      icon: createElement(XCircle, { className: "h-4 w-4 text-red-600" }),
      style: {
        background: "hsl(var(--destructive-light))",
        border: "1px solid hsl(var(--destructive) / 0.2)",
        color: "hsl(var(--destructive))",
      }
    });
  },

  warning: (message: string, options?: NotifyOptions) => {
    return toast.warning(message, {
      description: options?.description,
      duration: options?.duration || 4000,
      icon: createElement(AlertTriangle, { className: "h-4 w-4 text-yellow-600" }),
      style: {
        background: "hsl(var(--warning-light))",
        border: "1px solid hsl(var(--warning) / 0.2)",
        color: "hsl(var(--warning-foreground))",
      }
    });
  },

  info: (message: string, options?: NotifyOptions) => {
    return toast.info(message, {
      description: options?.description,
      duration: options?.duration || 4000,
      icon: createElement(Info, { className: "h-4 w-4 text-blue-600" }),
      style: {
        background: "hsl(var(--info-light))",
        border: "1px solid hsl(var(--info) / 0.2)",
        color: "hsl(var(--info))",
      }
    });
  },

  loading: (message: string, options?: NotifyOptions) => {
    return toast.loading(message, {
      description: options?.description,
      icon: createElement(Loader2, { className: "h-4 w-4 animate-spin text-blue-600" }),
      duration: Infinity,
    });
  },

  promise: <T>(
    promise: Promise<T>,
    messages: {
      loading: string;
      success: string | ((data: T) => string);
      error: string | ((error: any) => string);
    },
    options?: NotifyOptions
  ) => {
    return toast.promise(promise, {
      loading: messages.loading,
      success: (data) => {
        const successMessage = typeof messages.success === 'function' 
          ? messages.success(data) 
          : messages.success;
        return successMessage;
      },
      error: (error) => {
        const errorMessage = typeof messages.error === 'function' 
          ? messages.error(error) 
          : messages.error;
        return errorMessage;
      },
      duration: options?.duration || 4000,
      style: {
        background: "hsl(var(--background))",
        border: "1px solid hsl(var(--border))",
        color: "hsl(var(--foreground))",
      }
    });
  },

  dismiss: (toastId?: string | number) => {
    toast.dismiss(toastId);
  },

  // Update an existing toast
  update: (toastId: string | number, options: {
    title?: string;
    description?: string;
    variant?: 'success' | 'error' | 'warning' | 'info';
  }) => {
    // Note: Sonner doesn't have a direct update method, so we'll dismiss and create new
    toast.dismiss(toastId);
    
    switch (options.variant) {
      case 'success':
        return notify.success(options.title || '', { description: options.description });
      case 'error':
        return notify.error(options.title || '', { description: options.description });
      case 'warning':
        return notify.warning(options.title || '', { description: options.description });
      case 'info':
        return notify.info(options.title || '', { description: options.description });
      default:
        return toast(options.title, { description: options.description });
    }
  }
};