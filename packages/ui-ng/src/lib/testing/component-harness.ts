import '@angular/compiler';
import {
  ApplicationRef,
  createEnvironmentInjector,
  ElementRef,
  Injector,
  isSignal,
  provideZonelessChangeDetection,
  runInInjectionContext,
  signal,
  type Provider,
  ɵINJECTOR_SCOPE,
  ɵSIGNAL,
  type EnvironmentInjector,
  type InputSignalWithTransform,
} from '@angular/core';

export interface HarnessOptions {
  readonly providers?: readonly Provider[];
  readonly host?: Partial<HTMLElement>;
}

const environments = new WeakMap<object, Injector>();

export function createComponent<T extends object>(
  type: new () => T,
  inputs: Record<string, unknown> = {},
  options: HarnessOptions = {},
): T {
  const environment = createEnvironmentInjector(
    [{ provide: ɵINJECTOR_SCOPE, useValue: 'root' }, provideZonelessChangeDetection()],
    Injector.NULL as never,
  );
  const host = { contains: () => false, ...options.host } as unknown as HTMLElement;
  const injector = Injector.create({
    providers: [
      { provide: ElementRef, useValue: new ElementRef(host) },
      ...(options.providers ?? []),
    ],
    parent: environment,
  });
  const instance = runInInjectionContext(injector, () => new type());
  environments.set(instance, environment);
  setInputs(instance, inputs);
  return instance;
}

export function setInputs(instance: object, inputs: Record<string, unknown>): void {
  const target = instance as Record<string, unknown>;
  for (const [name, value] of Object.entries(inputs)) {
    target[name] = isSignal(value) ? value : signal(value);
  }
}

export function flushEffects(instance: object): void {
  environments.get(instance)?.get(ApplicationRef).tick();
}

export interface InjectionHarness {
  readonly injector: EnvironmentInjector;
  create<T>(factory: () => T): T;
  flush(): void;
}

interface InputNode<T, U> {
  transformFn?: (value: U) => T;
  applyValueToInputSignal(node: InputNode<T, U>, value: T): void;
}

export function createHarness(providers: readonly Provider[] = []): InjectionHarness {
  const root = createEnvironmentInjector([], null as unknown as EnvironmentInjector);
  const injector = createEnvironmentInjector(
    [
      { provide: ɵINJECTOR_SCOPE, useValue: 'root' },
      provideZonelessChangeDetection(),
      ...providers,
    ],
    root,
  );
  return {
    injector,
    create: (factory) => runInInjectionContext(injector, factory),
    flush: () => injector.get(ApplicationRef).tick(),
  };
}

export function setInput<T, U>(input: InputSignalWithTransform<T, U>, value: U): void {
  const node = (input as unknown as Record<symbol, InputNode<T, U>>)[ɵSIGNAL];
  node.applyValueToInputSignal(node, node.transformFn ? node.transformFn(value) : (value as never));
}
