"use client";
import { useEffect, useRef, useState } from "react";
import { VivaController } from "@/lib/vivaController";
import { type ViewState, initialViewState } from "@/lib/viewState";

/** React binding for the framework-free VivaController. */
export function useVivaController(): { state: ViewState; controller: VivaController | null } {
  const [state, setState] = useState<ViewState>(initialViewState);
  const [controller, setController] = useState<VivaController | null>(null);
  const ref = useRef<VivaController | null>(null);

  useEffect(() => {
    const instance = new VivaController(setState);
    ref.current = instance;
    instance.init();
    setController(instance);
    return () => {
      instance.restart();
      instance.engine.dispose();
      ref.current = null;
    };
  }, []);

  return { state, controller };
}
