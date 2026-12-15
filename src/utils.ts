export function assertNever(value: never): never {
    throw new Error(`Oväntat värde: ${JSON.stringify(value)}`);
}