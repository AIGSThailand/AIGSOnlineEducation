import type { ReactNode } from "react";
import { Alert } from "@/components/ui/alert";

type AdminErrorStateProps = {
  title: string;
  description?: string;
  action?: ReactNode;
};

export function AdminErrorState({ title, description, action }: AdminErrorStateProps) {
  return (
    <Alert variant="error" title={title} role="alert" className="rounded-sm">
      {description ? <p>{description}</p> : null}
      {action ? <div className="mt-3">{action}</div> : null}
    </Alert>
  );
}
