import { useId } from "react";

import { Button } from "@/components/ui/button";

// Förberedd Swish-ruta. Knappen är avstängd tills Swish-avtalet finns och betalningar kan verifieras.
export function SwishNotice({ title, status, button }: { title: string; status: string; button: string }) {
  const statusId = useId();
  return (
    <div className="mt-12 border-y border-border py-6 text-center">
      <h2 className="text-2xl text-primary">{title}</h2>
      <p role="status" id={statusId} className="mt-3 text-muted-foreground">{status}</p>
      <Button type="button" size="lg" disabled aria-describedby={statusId} className="mt-5">
        {button}
      </Button>
    </div>
  );
}
