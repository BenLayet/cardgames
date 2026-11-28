import {useSyncExternalStore} from "react";

// A piece of state that lives outside React: the screens and games keep theirs in a store, so that their rules,
// timers and saves run, and are tested, without drawing anything. React reads it with useStore.
export class Store<S> {
    private readonly listeners = new Set<() => void>();
    private state: S;

    constructor(state: S) {
        this.state = state;
    }

    readonly getState = (): S => this.state;

    readonly subscribe = (listener: () => void) => {
        this.listeners.add(listener);
        return () => {
            this.listeners.delete(listener);
        };
    };

    // the new state replaces the old one, which is never changed: a view drawn from it stays as it was
    protected setState(next: S | ((state: S) => S)): S {
        const state = typeof next === "function" ? (next as (state: S) => S)(this.state) : next;
        if (state !== this.state) {
            this.state = state;
            this.listeners.forEach(listener => listener());
        }
        return state;
    }
}

// the current state of a store, drawn again when it changes
export const useStore = <S, >(store: Store<S>): S => useSyncExternalStore(store.subscribe, store.getState);
