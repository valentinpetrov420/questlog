import { useEffect, useRef } from "react";

//todo: missing cooldown import, but i also dont want a cooldown of search focus
export function useHotkey(
    match: (e: KeyboardEvent) => boolean,
    handler: () => void
) {
    const matchRef = useRef(match);
    const handlerRef = useRef(handler);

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
            handlerRef.current();
        };

        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, []);
}