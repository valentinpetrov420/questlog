import { useEffect, useRef } from "react";
import { keyCooldown } from "../constants/app";

type Options = { cooldown?: boolean };

//todo: missing cooldown import, but i also dont want a cooldown of search focus
export function useHotkey(
    match: (e: KeyboardEvent) => boolean,
    handler: () => void,
    { cooldown = false }: Options = {}
) {
    const matchRef = useRef(match);
    const handlerRef = useRef(handler);

    const lastRun = useRef(0);

    useEffect(() => {
        matchRef.current = match;
        handlerRef.current = handler;
    });

    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.repeat) {
                return;
            }
            if (!matchRef.current(e)) {
                return;
            }

            e.preventDefault();

            if (cooldown) {
                const now = Date.now();
                if (now - lastRun.current < keyCooldown) {
                    return;
                }
                lastRun.current = now;
            }
            
            handlerRef.current();
        };

        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [cooldown]);
}