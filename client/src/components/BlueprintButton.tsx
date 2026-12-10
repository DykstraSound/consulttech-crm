/*
  Primary call to action. Deliberately a plain <a>, not a wouter <Link>: /blueprint/ is a static
  page outside the React app, so it needs a full page load (a client-side route would 404).
*/
import { ArrowRight } from "lucide-react";
import { Button, type ButtonProps } from "@/components/ui/button";
import { BLUEPRINT_PATH } from "@/lib/site";
import { cn } from "@/lib/utils";

interface BlueprintButtonProps {
  size?: ButtonProps["size"];
  className?: string;
  label?: string;
}

export default function BlueprintButton({
  size = "default",
  className,
  label = "Get Your Free Blueprint",
}: BlueprintButtonProps) {
  return (
    <Button asChild size={size} className={cn("font-semibold", className)}>
      <a href={BLUEPRINT_PATH} data-testid="button-blueprint">
        {label}
        <ArrowRight className="w-4 h-4 ml-2" />
      </a>
    </Button>
  );
}
