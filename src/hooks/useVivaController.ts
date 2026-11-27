"use client";
import { useEffect, useState } from "react";
import { VivaController } from "@/lib/vivaController";
import { type ViewState, initialViewState } from "@/lib/viewState";

/** React binding for the framework-free VivaController. */
export function useVivaController(): { state: ViewState; controller: VivaController } {
  const [state, setState] = useState<ViewState>(initialViewState);
  const [controller] = useState(() => new VivaController(setState));

  useEffect(() => {
    controller.init();
    return () => {
      controller.restart();
      controller.engine.dispose();
    };
  }, [controller]);

  return { state, controller };
}
