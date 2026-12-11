export function fakeThemeRoot(attributes: Map<string, string>) {
  const dataset = new Proxy<Record<string, string>>(
    {},
    {
      set: (_target, key, value: string) => {
        attributes.set(`data-${String(key)}`, value);
        return true;
      },
      deleteProperty: (_target, key) => {
        attributes.delete(`data-${String(key)}`);
        return true;
      },
    },
  );
  return {
    dataset,
    setAttribute: (name: string, value: string) => attributes.set(name, value),
    removeAttribute: (name: string) => attributes.delete(name),
  };
}
