import {useMemo, useSyncExternalStore} from "react";
import {type Draft, produce} from "immer";

// A piece of state that lives outside React: each screen and each game keeps its own in a store, so that its rules,
// timers and saves run, and are tested, without drawing anything. React reads it with useStore or useValues.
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

    // the new state is the old one changed by the recipe, which may change its draft in place
    protected update(recipe: (draft: Draft<S>) => void): S {
        return this.setState(state => produce(state, recipe));
    }
}

// the current state of a store, drawn again when it changes
export const useStore = <S, >(store: Store<S>): S => useSyncExternalStore(store.subscribe, store.getState);

// What a view shows, each value computed from the state by a pure function
export type Selectors<S> = Record<string, (state: S) => unknown>;
export type Values<T> = { readonly [K in keyof T]: T[K] extends (state: never) => infer R ? R : never };

// the values of a state, each computed the first time it is read
export const valuesOf = <S, T extends Selectors<S>>(selectors: T, state: S): Values<T> => {
    const values = {} as Record<string, unknown>;
    const cache = new Map<string, unknown>();
    Object.entries(selectors).forEach(([name, selector]) => Object.defineProperty(values, name, {
        get: () => {
            if (!cache.has(name)) cache.set(name, selector(state));
            return cache.get(name);
        },
        enumerable: true,
    }));
    return values as Values<T>;
};

// the values of the current state of a store, drawn again when it changes
export const useValues = <S, T extends Selectors<S>>(store: Store<S>, selectors: T): Values<T> => {
    const state = useStore(store);
    return useMemo(() => valuesOf(selectors, state), [selectors, state]);
};
